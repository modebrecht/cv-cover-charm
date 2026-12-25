import assert from "node:assert/strict";
import {resolve,join} from "node:path";
import {pathToFileURL} from "node:url";
import {mkdir,writeFile} from "node:fs/promises";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
import {savedDossier,waitForPersisted} from "./persisted-dossier.mjs";
const [url,out]=process.argv.slice(2);
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
await mkdir(out,{recursive:true});
try{
 const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true});
 const f=modernQaFixture();
 const body=Array.from({length:140},(_,i)=>"Absatz "+(i+1)+": Ich interessiere mich für Informatik und arbeite konzentriert.").join("\n\n");
 Object.assign(f.letter.data,{bodyMode:"unified-v1",text:body,richTextHtml:"",anrede:"",gruss:"",unterschrift:"",datum:"25.12.2026"});
 await p.goto(url);await p.locator("#load").setInputFiles({name:"long.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});
 await waitForPersisted(p,j=>j?.letter.data.text===body);await p.locator('[data-open-part="letter"]').click();
 await p.waitForFunction(()=>{const pages=[...document.querySelectorAll('#preview [data-document="letter"]')];return pages.length>5&&pages.every(x=>x.dataset.letterPagination==="ready");},undefined,{timeout:30000});
 const pages=await p.locator('#preview [data-document="letter"]').count();
 assert.equal(await p.locator("#letter-form-page-error").isVisible(),false);
 assert.match(await p.locator("#letter-text").innerText(),/Absatz 140/);
 assert.equal((await savedDossier(p)).letter.data.text,body);
 for(const fmt of ["pdf","docx"]){
  await p.locator("#editor-download").click();await p.locator("#export-part").click();await p.locator('[data-export-format="'+fmt+'"]').click();
  if(await p.locator("#export-advisory-consent").isVisible())await p.locator("#export-advisory-consent").check();
  try{await p.waitForFunction(()=>!document.querySelector("#export-submit").disabled,undefined,{timeout:30000});}catch(e){console.log(await p.locator("#export-check-items").textContent());throw e;}
  const dl=p.waitForEvent("download",{timeout:120000});await p.locator("#export-submit").click();await(await dl).saveAs(join(out,"letter."+fmt));await p.locator("#export-dialog").waitFor({state:"hidden"});
 }
 await p.locator("#editor-download").click();await p.locator("#export-part").click();
 if(await p.locator("#export-advisory-consent").isVisible())await p.locator("#export-advisory-consent").check();
 await p.evaluate(()=>window.print=()=>document.body.dataset.printRequested="yes");
 const check=p.locator("#export-dialog .export-check");if(!await check.evaluate(el=>el.open))await check.locator("summary").click();
 await p.locator("#export-print").click();
 await p.waitForFunction(()=>document.body.dataset.printRequested==="yes");
 await p.pdf({path:join(out,"letter-print.pdf"),preferCSSPageSize:true,printBackground:true});
 assert.equal((await savedDossier(p)).letter.data.text,body);
 await writeFile(join(out,"result.json"),JSON.stringify({pages,paragraphs:140}));
 console.log("PASS long letter PDF, DOCX, print",pages);
}finally{await browser.close();}
