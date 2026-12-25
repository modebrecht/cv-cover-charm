import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve,join} from "node:path";
import {mkdir,writeFile} from "node:fs/promises";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
import {createBlankModernProject} from "../../standalone/project.mjs";
import {savedDossier,waitForPersisted} from "./persisted-dossier.mjs";
const [url,out]=process.argv.slice(2);
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
await mkdir(out,{recursive:true});
try{
 for(const width of [390,1280]){
  const p=await browser.newPage({viewport:{width,height:900},hasTouch:width===390});
  const upload=async(f)=>{await p.locator("#load").setInputFiles({name:"fixture.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});await p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");};
  const modal=p.locator("#export-dialog"),notice=modal.locator("#export-advisory-text");
  const download=async(fmt,file)=>{
   await modal.locator('[data-export-format="'+fmt+'"]').click();
   try{await p.waitForFunction(()=>!document.querySelector("#export-submit").disabled,undefined,{timeout:30000});}catch(e){console.log(await modal.locator("#export-check-items").textContent());throw e;}
   const waiting=p.waitForEvent("download",{timeout:90000});await modal.locator("#export-submit").click();await(await waiting).saveAs(join(out,width+"-"+file+"."+fmt));
   await modal.waitFor({state:"hidden"});
  };
  await p.goto(url);
  // Blank documents can be downloaded if they can be rendered safely.
  await upload(createBlankModernProject());
  await p.locator("#home-download").click();await notice.waitFor({state:"visible"});
  assert.match(await notice.innerText(),/verhindern den Download nicht/);
  await download("pdf","blank");
  await p.locator("#home-download").click();await download("docx","blank");
  // Real draft: ready-looking content but date deliberately absent.
  const f=modernQaFixture();Object.assign(f.letter.data,{bodyMode:"unified-v1",text:"Dies ist mein unvollständiger Entwurf.",richTextHtml:"",datum:""});
  await upload(f);await waitForPersisted(p,j=>j?.letter?.data?.text==="Dies ist mein unvollständiger Entwurf.");
  await p.locator("#home-download").click();await notice.waitFor({state:"visible"});
  assert.match(await modal.locator("#export-check-items").textContent(),/Datum/);
  assert.equal(await modal.locator("#export-advisory-consent").count(),0);
  await download("pdf","dossier");
  await p.locator("#home-download").click();await download("docx","dossier");
  await p.locator('[data-open-part="letter"]').click();await p.locator("#editor-download").click();
  assert.equal(await modal.locator("#export-part").getAttribute("aria-pressed"),"true");
  await download("pdf","letter");
  await p.locator("#editor-download").click();await download("docx","letter");
  const saved=await savedDossier(p);assert.equal(saved.letter.data.datum,"");assert.equal(saved.letter.data.text,f.letter.data.text);
  await p.locator("#editor-download").click();await p.evaluate(()=>window.print=()=>document.body.dataset.printRequested="yes");
  const check=modal.locator(".export-check");if(!await check.evaluate(el=>el.open))await check.locator("summary").click();
  await modal.locator("#export-print").click();await p.waitForFunction(()=>document.body.dataset.printRequested==="yes");
  await p.pdf({path:join(out,width+"-letter-print.pdf"),preferCSSPageSize:true,printBackground:true});
  console.log("PASS draft PDF, DOCX, print",width);await p.close();
 }
}finally{await browser.close();}
