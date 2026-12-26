import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {pathToFileURL} from "node:url";
import {resolve,join} from "node:path";
import {mkdir} from "node:fs/promises";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
const {PDFDocument}=createRequire(import.meta.url)("pdf-lib");
const [url,out]=process.argv.slice(2);
await mkdir(out,{recursive:true});
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE?pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href:"playwright");
const browser=await chromium.launch(process.env.CHROMIUM_BIN?{executablePath:process.env.CHROMIUM_BIN}:{});
const pdf=await PDFDocument.create();pdf.addPage();
const bytes=Buffer.from(await pdf.save());
const file=(name,project)=>({name,mimeType:"application/json",buffer:Buffer.from(JSON.stringify(project))});
async function checkLayout(dialog){
  const result=await dialog.evaluate(d=>{
    const rect=d.getBoundingClientRect(),scrollers=[d,...d.querySelectorAll("#library-list,.export-scroll,#pdf-attachments-list,.library-row,.library-edit-panel,.pdf-attachment-detail,.pdf-attachment-actions")].filter(e=>e.getClientRects().length);
    return {inside:rect.left>=0&&rect.right<=innerWidth+1&&rect.top>=0&&rect.bottom<=innerHeight+1,overflow:scrollers.filter(e=>e.scrollWidth>e.clientWidth+2).map(e=>e.id||e.className),badTargets:[...d.querySelectorAll(".library-pencil,.library-actions button,.pdf-attachment-actions button,#pdf-attachments-add")].filter(e=>e.getClientRects().length&&(e.getBoundingClientRect().height<43||e.getBoundingClientRect().width<35)).map(e=>e.getAttribute("aria-label")||e.textContent)};
  });
  assert.equal(result.inside,true);assert.deepEqual(result.overflow,[]);assert.deepEqual(result.badTargets,[]);
}
try{
 for(const [width,height] of [[320,640],[390,844],[768,1024],[1280,850]]){
  const p=await browser.newPage({viewport:{width,height},hasTouch:width<800});
  await p.goto(url);
  const a=modernQaFixture(),b=structuredClone(a);
  a.cover.data.lehrbetrieb="Firma mit einem besonders langen Namen und mehreren Standorten";
  b.cover.data.lehrbetrieb="Firma B";
  await p.locator("#load").setInputFiles([file("A.json",a),file("B.json",b)]);
  const library=p.locator("#dossier-library-dialog");
  await library.locator(".library-row").nth(1).waitFor();
  await library.locator(".library-pencil").first().click();
  const select=library.locator("select").first();
  await select.selectOption("custom-edit");
  await library.locator(".library-custom-status input").fill("Schnuppertag in der nächsten Woche vereinbart");
  await library.locator(".library-custom-status").getByRole("button",{name:"Speichern"}).click();
  await library.locator("select[data-status=custom]").waitFor();
  await checkLayout(library);
  await library.locator(".library-pencil").first().click();
  await checkLayout(library);
  await p.screenshot({path:join(out,"premium-library-light-"+width+".png")});
  await library.locator("#library-close").click();
  await p.locator("#home-theme").click();await p.locator("#home-theme").click();
  await p.locator("#home-library").click();await library.waitFor();
  await checkLayout(library);
  await p.screenshot({path:join(out,"premium-library-dark-"+width+".png")});
  await library.locator("#library-close").click();
  const d=p.locator("#export-dialog");
  await p.locator("#home-download").click();await p.locator('[data-export-format="pdf-with-attachments"]').click();
  if(!await d.locator("#pdf-attachments").evaluate(e=>e.open))await d.locator("#pdf-attachments summary").click();
  const manager=p.locator("#pdf-attachment-manager-dialog");await d.locator("#pdf-attachments-manage").click();await manager.waitFor();await p.waitForFunction(()=>!document.querySelector("#pdf-attachments-add").disabled);
  const secondPdf=await PDFDocument.create();secondPdf.addPage();secondPdf.addPage();
  await manager.locator("#pdf-attachments-input").setInputFiles([{name:"Schnupperbericht.pdf",mimeType:"application/pdf",buffer:bytes},{name:"Semesterzeugnis_mit_einem_besonders_langen_Dateinamen.pdf",mimeType:"application/pdf",buffer:Buffer.from(await secondPdf.save())}]);
  await p.waitForFunction(()=>document.querySelectorAll("#pdf-attachments-list li").length===2&&!document.querySelector("#pdf-attachments-add").disabled);
  assert.equal(await manager.locator("#pdf-attachments-instruction").isVisible(),false);
  assert.deepEqual(await manager.locator(".pdf-attachment-order").allTextContents(),["1","2"]);
  assert.equal(await manager.locator("#pdf-attachments-controls").evaluate(e=>e.lastElementChild.id),"pdf-attachments-backup");
  assert.equal(await manager.locator("#pdf-attachments-backup svg").count(),1);
  await manager.getByRole("button",{name:"Semesterzeugnis_mit_einem_besonders_langen_Dateinamen.pdf nach oben"}).click();
  await p.waitForFunction(()=>document.querySelector("#pdf-attachments-list li strong")?.textContent==="Semesterzeugnis_mit_einem_besonders_langen_Dateinamen.pdf"&&!document.querySelector("#pdf-attachments-add").disabled);
  assert.deepEqual(await manager.locator(".pdf-attachment-order").allTextContents(),["1","2"]);
  await manager.getByRole("button",{name:"Semesterzeugnis_mit_einem_besonders_langen_Dateinamen.pdf nach unten"}).click();
  await p.waitForFunction(()=>document.querySelector("#pdf-attachments-list li strong")?.textContent==="Schnupperbericht.pdf"&&!document.querySelector("#pdf-attachments-add").disabled);
  await checkLayout(manager);await p.screenshot({path:join(out,"premium-management-dark-"+width+".png")});
  await manager.locator("#pdf-attachment-manager-close").click();await manager.waitFor({state:"hidden"});
  // The dialog close event moves the attachment list back into the exporter.
  await d.locator("#pdf-attachments-list").waitFor({state:"visible"});
  assert.equal(await d.locator(".pdf-attachment-actions").count(),0);
  assert.equal(await d.locator("#pdf-attachments-list input:checked").count(),2);
  await checkLayout(d);
  assert.equal(await d.locator("#export-submit").evaluate(e=>{const r=e.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight&&document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===e;}),true);
  await p.screenshot({path:join(out,"premium-attachments-dark-"+width+".png")});
  await d.locator("#export-close").click();await p.locator("#home-theme").click();
  await p.locator("#home-download").click();await p.locator('[data-export-format="pdf-with-attachments"]').click();
  await p.waitForFunction(()=>document.querySelectorAll("#pdf-attachments-list input:checked").length===2&&!document.querySelector("#pdf-attachments-manage").disabled);
  await checkLayout(d);
  assert.equal(await d.locator("#export-submit").evaluate(e=>{const r=e.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight&&document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===e;}),true);
  await p.screenshot({path:join(out,"premium-attachments-light-"+width+".png")});
  console.log(JSON.stringify({width,height,light:true,dark:true,noOverflow:true,touchTargets:true,retainedSelection:true}));
  await p.close();
 }
}finally{await browser.close()}
