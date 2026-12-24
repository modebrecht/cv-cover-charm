import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve,join} from "node:path";
import {mkdir} from "node:fs/promises";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
const [url,out]=process.argv.slice(2);
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
const f=modernQaFixture("long");
f.cover.data.beruf="QA Einzel Titelblatt";
f.letter.data.betreff="QA Einzel Motivationsschreiben";
f.cv.data.erfahrung[0].titel="QA Einzel Lebenslauf";
try{
 await mkdir(out,{recursive:true});
 for(const width of [390,1280]){
  const p=await browser.newPage({viewport:{width,height:850},hasTouch:width===390});
  const errors=[],outside=[];p.on("pageerror",e=>errors.push(e.message));p.on("request",r=>{if(!r.url().startsWith(url)&&!/^(blob|data):/.test(r.url()))outside.push(r.url())});
  await p.goto(url);await p.locator("#load").setInputFiles({name:"full.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});
  await p.waitForFunction(()=>!document.querySelector("#native-docx").disabled&&[...document.querySelectorAll('#preview [data-document="cv"]')].every(e=>e.dataset.cvPagination==="ready"));
  const counts=await p.locator("#preview > [data-document]").evaluateAll(es=>Object.fromEntries(["cover","cv","letter"].map(k=>[k,es.filter(e=>e.dataset.document===k).length])));
  const dl=async(format,part)=>{
    const download=p.waitForEvent("download",{timeout:90000});
    const dialog=p.locator("#export-dialog");
    await dialog.locator(`[data-export-format="${format}"]`).click();
    await dialog.locator("#export-submit").click();
    const file=await download;await file.saveAs(join(out,width+"-"+part+"."+format));await dialog.waitFor({state:"hidden"});
    return file.suggestedFilename();
  };
  if(width===1280){
   await p.locator("#home-download").click();await dl("pdf","full");
   await p.locator("#home-download").click();await dl("docx","full");
  }
  for(const part of ["cover","letter","cv"]){
   if(!(await p.locator("#editor-menu").isVisible()))await p.locator(`[data-open-part="${part}"]`).click();
   else {await p.locator("#editor-menu").click();await p.locator(`[data-editor-open="${part}"]`).click();}
   await p.locator("#editor-download").click();await p.locator("#export-part").click();
   assert.equal(await p.locator("#export-part").getAttribute("aria-pressed"),"true");
   if(width===390)await p.screenshot({path:join(out,"scope-"+part+".png"),animations:"disabled"});
   assert.match(await dl("pdf",part),/^(titelblatt|motivationsschreiben|lebenslauf)\.pdf$/);
   await p.locator("#editor-download").click();await p.locator("#export-part").click();
   assert.match(await dl("docx",part),/^(titelblatt|motivationsschreiben|lebenslauf)\.docx$/);
  }
  await p.locator("#editor-download").click();await p.locator("#export-part").click();
  await p.evaluate(()=>window.print=()=>document.body.dataset.printRequested="yes");
  await p.locator(".export-check summary").click();await p.locator("#export-print").click();
  await p.waitForFunction(()=>document.body.dataset.printRequested==="yes");
  await p.pdf({path:join(out,width+"-cv-print.pdf"),printBackground:true,preferCSSPageSize:true});
  assert.ok(await p.locator('#preview [data-document="cover"]').count()===1);
  await p.locator("#editor-download").click();const interim=p.waitForEvent("download");await p.locator("#export-save-draft").click();assert.equal((await interim).suggestedFilename(),"cvcc-dossier.json");
  // Import an individual document, then export PDF + Word even though other
  // parts are absent. The native model prepares only private blank siblings.
  const partial={kind:f.kind,version:f.version,savedAt:f.savedAt,cv:f.cv,chrome:f.chrome,pageMargins:f.pageMargins};
  await p.locator("#load").setInputFiles({name:"cv-only.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(partial))});
  await p.waitForFunction(()=>document.querySelectorAll("#documents section").length===1&&!document.querySelector("#editor-download").disabled);
  await p.locator("#editor-download").click();assert.equal(await p.locator("#export-part").getAttribute("aria-pressed"),"true");await p.locator("#export-all").click();assert.equal(await p.locator("#export-submit").isDisabled(),true);
  await p.locator("#export-check-items").getByText(/Titelblatt: noch nicht ausgefüllt/).waitFor();await p.locator("#export-part").click();
  await dl("pdf","partial-cv");
  await p.locator("#editor-download").click();await dl("docx","partial-cv");
  assert.deepEqual(errors,[]);assert.deepEqual(outside,[]);
  console.log(JSON.stringify({width,counts,individualPdf:true,individualDocx:true,partial:true,print:true,draft:true,noExternalRequests:true}));
  await p.close();
 }
}finally{await browser.close()}
