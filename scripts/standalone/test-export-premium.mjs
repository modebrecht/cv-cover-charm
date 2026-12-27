import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve,join} from "node:path";
import {mkdir,readFile,writeFile} from "node:fs/promises";
import {createRequire} from "node:module";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
import {savedDossier} from "./persisted-dossier.mjs";
const {PDFDocument,StandardFonts}=createRequire(import.meta.url)("pdf-lib");
const [url,out]=process.argv.slice(2),baseline=process.env.BASELINE==="1";
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);const b=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});await mkdir(out,{recursive:true});
async function attachment(name,pages){const pdf=await PDFDocument.create(),font=await pdf.embedFont(StandardFonts.Helvetica);for(let i=0;i<pages;i++){const p=pdf.addPage();p.drawText(name+" "+(i+1),{x:30,y:750,size:18,font});}return{name:name+".pdf",mimeType:"application/pdf",buffer:Buffer.from(await pdf.save())};}
const docs=[await attachment("QA ZEUGNIS",2),await attachment("QA PRAKTIKUM",1)],records=[];
try{for(const [width,height] of [[320,640],[390,844],[768,1024],[1280,850]]){
 const p=await b.newPage({viewport:{width,height},hasTouch:width<768});const errors=[],outside=[];p.on("pageerror",e=>errors.push(e.message));p.on("request",req=>{if(!req.url().startsWith(url)&&!/^(blob|data):/.test(req.url()))outside.push(req.url());});
 const f=modernQaFixture();await p.goto(url);await p.locator("#load").setInputFiles({name:"fixture.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});await p.waitForFunction(()=>!document.querySelector("#native-docx").disabled);
 const before=await savedDossier(p),dialog=p.locator("#export-dialog"),submit=dialog.locator("#export-submit"),trigger=p.locator("#home-download");
 const show=async choice=>{await trigger.click();await dialog.waitFor({state:"visible"});if(choice!=="pdf")await dialog.locator('[data-export-format="'+choice+'"]').click();await p.waitForFunction(()=>!document.querySelector("#export-submit").disabled);};
 await show("pdf");const cards=await dialog.locator(".export-formats button:visible").evaluateAll(es=>es.map(e=>{const r=e.getBoundingClientRect();return {w:r.width,h:r.height,x:r.x,y:r.y,label:e.querySelector("strong").textContent}}));
 assert.deepEqual(cards.map(x=>x.label),["PDF","PDF mit Beilagen","Word (DOCX)"]);assert.ok(cards.every(c=>Math.abs(c.w-cards[0].w)<=1));
 if(!baseline&&width>=768)assert.ok(cards.every(c=>c.y===cards[0].y));
 await p.screenshot({path:join(out,"formats-"+width+".png")});
 await dialog.locator("#export-close").click();
 await p.locator("#home-attachments").click();const manager=p.locator("#pdf-attachment-manager-dialog");await manager.waitFor();await p.waitForFunction(()=>!document.querySelector("#pdf-attachments-add").disabled);
 await manager.locator("#pdf-attachments-input").setInputFiles(docs);await p.waitForFunction(()=>document.querySelectorAll("#pdf-attachments-list li").length===2&&!document.querySelector("#pdf-attachments-add").disabled);
 await manager.locator("#pdf-attachment-manager-close").click();await manager.waitFor({state:"hidden"});
 await show("pdf-with-attachments");await p.waitForFunction(()=>document.querySelectorAll("#pdf-attachments-list input:checked").length===2&&!document.querySelector("#export-submit").disabled);
 await p.screenshot({path:join(out,"with-attachments-"+width+".png")});
 const dl=async(format,name)=>{const pending=p.waitForEvent("download",{timeout:90000});await submit.click();const file=await pending;await file.saveAs(join(out,name+"."+format));await dialog.waitFor({state:"hidden"});return file;};
 if(!baseline&&(width===390||width===1280)){
  await dl("pdf","with-"+width);await show("pdf");await dl("pdf","plain-"+width);
  const withPages=(await PDFDocument.load(await readFile(join(out,"with-"+width+".pdf")))).getPageCount(),plainPages=(await PDFDocument.load(await readFile(join(out,"plain-"+width+".pdf")))).getPageCount();
  assert.equal(withPages,plainPages+3);
  await show("docx");await dl("docx","word-"+width);
  await show("pdf");const draft=p.waitForEvent("download");await dialog.locator("#export-save-draft").click();const saved=await draft;await saved.saveAs(join(out,"draft-"+width+".json"));
  const portable=JSON.parse(await readFile(join(out,"draft-"+width+".json"),"utf8"));assert.deepEqual(portable.cover,before.cover);assert.deepEqual(portable.cv,before.cv);assert.deepEqual(portable.letter,before.letter);
  assert.ok(!JSON.stringify(portable).includes("QA ZEUGNIS.pdf"),"Attachments are distinct browser documents, not the editable JSON");
 }else await dialog.locator("#export-close").click();
 // Individual documents keep only applicable options; no fake third choice.
 await p.locator('[data-open-part="cv"]').click();await p.locator("#editor-download").click();await dialog.locator("#export-part").click();await p.waitForFunction(()=>!document.querySelector("#export-submit").disabled);
 assert.equal(await dialog.locator('[data-export-format="pdf-with-attachments"]').isVisible(),false);
 await p.screenshot({path:join(out,"individual-"+width+".png")});await dialog.locator("#export-close").click();
 assert.deepEqual(await savedDossier(p),before);assert.deepEqual(errors,[]);assert.deepEqual(outside,[]);
 records.push({width,cards,threeChoices:true,individual:true,local:true});console.log("PASS",width);await p.close();
}await writeFile(join(out,"inventory.json"),JSON.stringify(records,null,2));}finally{await b.close()}
