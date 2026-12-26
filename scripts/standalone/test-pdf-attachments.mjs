import assert from "node:assert/strict";
import { createRequire } from "node:module";
import {pathToFileURL} from "node:url";
import {resolve,join} from "node:path";
import {mkdir,readFile} from "node:fs/promises";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
const require=createRequire(import.meta.url);
const {PDFDocument,StandardFonts,degrees}=require("pdf-lib");
const [url,out]=process.argv.slice(2);
if(!url?.endsWith("/"))throw Error("Pass static package URL.");
await mkdir(out,{recursive:true});
async function fixture(name,sizes,rotation=0){
 const pdf=await PDFDocument.create(),font=await pdf.embedFont(StandardFonts.Helvetica);
 sizes.forEach(([w,h],i)=>{const p=pdf.addPage([w,h]);if(rotation)p.setRotation(degrees(rotation));p.drawText(name+" PAGE "+(i+1),{x:24,y:h-45,size:16,font});});
 return {name:name+".pdf",mimeType:"application/pdf",buffer:Buffer.from(await pdf.save())};
}
const z=await fixture("Zeugnis",[[300,400],[400,300]]),s=await fixture("Schnupperbericht",[[500,350]],90);
const broken={name:"kaputt.pdf",mimeType:"application/pdf",buffer:Buffer.from("%PDF invalid")};
const formDoc=await PDFDocument.create(),formPage=formDoc.addPage([400,250]),form=formDoc.getForm();
const formField=form.createTextField("Test");formField.setText("Formularinhalt bleibt sichtbar");
formField.addToPage(formPage,{x:20,y:120,width:300,height:30});form.updateFieldAppearances();
const filled={name:"Formular.pdf",mimeType:"application/pdf",buffer:Buffer.from(await formDoc.save())};
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE?pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href:"playwright");
const browser=await chromium.launch(process.env.CHROMIUM_BIN?{executablePath:process.env.CHROMIUM_BIN}:{});
try{
 for(const width of [390,1280]){
  const p=await browser.newPage({viewport:{width,height:width===390?844:950},hasTouch:width===390});
  const errors=[],outbound=[];p.on("pageerror",e=>errors.push(e.message));p.on("request",req=>{if(!req.url().startsWith(url)&&!/^(blob|data):/.test(req.url()))outbound.push(req.url())});
  await p.goto(url);
  const f=modernQaFixture();await p.locator("#load").setInputFiles({name:"qa.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});
  const open=p.locator("#home-download");await open.click();
  const dialog=p.getByRole("dialog",{name:"Dossier herunterladen"}),submit=dialog.locator("#export-submit");
  await submit.waitFor();await p.waitForFunction(()=>!document.querySelector("#export-submit").disabled);
  const [plain]=await Promise.all([p.waitForEvent("download"),submit.click()]);
  const original=join(out,"plain-"+width+".pdf");await plain.saveAs(original);await dialog.waitFor({state:"hidden"});
  const base=await PDFDocument.load(await readFile(original));assert.ok(base.getPageCount()>=3);
  await open.click();await dialog.locator("#pdf-attachments summary").click();
  const files=dialog.locator("#pdf-attachments-input");
  await files.setInputFiles([z,broken,s]);
  await p.waitForFunction(()=>document.querySelectorAll("#pdf-attachments-list li").length===2&&!document.querySelector("#pdf-attachments-add").disabled);
  assert.match(await dialog.locator("#pdf-attachments-status").innerText(),/kaputt\.pdf.*nicht gelesen werden/);
  assert.equal(await dialog.locator("#pdf-attachments-summary").innerText(),"2 von 2 Beilagen · 3 Seiten · 1 Hinweis");
  await dialog.getByRole("button",{name:"Beilagenhinweise schliessen"}).click();
  assert.equal(await dialog.locator("#pdf-attachments-status").isVisible(),false);
  assert.equal(await dialog.locator("#pdf-attachments-summary").innerText(),"2 von 2 Beilagen · 3 Seiten");
  assert.doesNotMatch(await dialog.innerText(),/kein upload/i);
  if(width===390)await dialog.getByRole("button",{name:"Schnupperbericht.pdf nach oben"}).click();
  else await dialog.locator("#pdf-attachments-list li").nth(1).dragTo(dialog.locator("#pdf-attachments-list li").first());
  await p.waitForFunction(()=>document.querySelector(".pdf-attachment-detail strong")?.textContent==="Schnupperbericht.pdf"&&!document.querySelector("#pdf-attachments-add").disabled);
  assert.deepEqual(await dialog.locator(".pdf-attachment-detail strong").allTextContents(),["Schnupperbericht.pdf","Zeugnis.pdf"]);
  await dialog.getByRole("button",{name:"Zeugnis.pdf aus Sammlung entfernen",exact:true}).click();await dialog.getByRole("button",{name:"Zeugnis.pdf endgültig aus Sammlung entfernen",exact:true}).click();await p.waitForFunction(()=>document.querySelectorAll("#pdf-attachments-list li").length===1&&!document.querySelector("#pdf-attachments-add").disabled);
  await files.setInputFiles([z]);await p.waitForFunction(()=>document.querySelectorAll("#pdf-attachments-list li").length===2&&!document.querySelector("#pdf-attachments-add").disabled);
  assert.deepEqual(await dialog.locator(".pdf-attachment-detail strong").allTextContents(),["Schnupperbericht.pdf","Zeugnis.pdf"]);
  await dialog.locator('[data-export-format="docx"]').click();
  assert.equal(await dialog.locator("#pdf-attachments-other-format").isVisible(),true);
  assert.equal(await dialog.locator("#pdf-attachments-controls").isVisible(),false);
  await dialog.locator('[data-export-format="pdf"]').click();
  await p.waitForFunction(()=>!document.querySelector("#export-submit").disabled);
  assert.equal(await dialog.locator("#export-print").textContent(),"Drucken ohne Beilagen");
  assert.equal(await submit.innerText(),"PDF mit Beilagen herunterladen");
  await dialog.screenshot({path:join(out,"attachments-"+width+".png"),animations:"disabled"});
  const [merged]=await Promise.all([p.waitForEvent("download",{timeout:90000}),submit.click()]);
  const target=join(out,"merged-"+width+".pdf");await merged.saveAs(target);await dialog.waitFor({state:"hidden"});
  const result=await PDFDocument.load(await readFile(target));
  assert.equal(result.getPageCount(),base.getPageCount()+3);
  assert.deepEqual(result.getPages().slice(0,base.getPageCount()).map(x=>x.getSize()),base.getPages().map(x=>x.getSize()));
  assert.deepEqual(result.getPages().slice(-3).map(p=>[p.getWidth(),p.getHeight(),p.getRotation().angle]),[[500,350,90],[300,400,0],[400,300,0]]);
  // Reopen/reload, select fewer attachments without deleting them, then
  // open a different application dossier: the same collection is available.
  await p.reload();await open.click();
  await p.waitForFunction(()=>document.querySelectorAll("#pdf-attachments-list input:checked").length===2&&!document.querySelector("#export-submit").disabled);
  assert.deepEqual(await dialog.locator(".pdf-attachment-detail strong").allTextContents(),["Schnupperbericht.pdf","Zeugnis.pdf"]);
  await dialog.getByRole("checkbox",{name:"Zeugnis.pdf anhängen",exact:true}).uncheck();
  assert.equal(await dialog.locator("#pdf-attachments-summary").innerText(),"1 von 2 Beilagen · 1 Seite");
  const [chosenDownload]=await Promise.all([p.waitForEvent("download"),submit.click()]);
  const chosenPath=join(out,"chosen-"+width+".pdf");await chosenDownload.saveAs(chosenPath);await dialog.waitFor({state:"hidden"});
  const chosenResult=await PDFDocument.load(await readFile(chosenPath));assert.equal(chosenResult.getPageCount(),base.getPageCount()+1);
  assert.equal(chosenResult.getPages().at(-1).getRotation().angle,90);
  const second=structuredClone(f);second.cover.data.lehrbetrieb="Andere Lehrfirma";
  await p.locator("#load").setInputFiles({name:"second.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(second))});
  await open.click();
  await p.waitForFunction(()=>document.querySelectorAll("#pdf-attachments-list input:checked").length===2&&!document.querySelector("#export-submit").disabled);
  if(width===390){
    await files.setInputFiles([filled]);
    await p.waitForFunction(()=>document.querySelectorAll("#pdf-attachments-list input:checked").length===3&&!document.querySelector("#export-submit").disabled);
    await dialog.getByRole("checkbox",{name:"Zeugnis.pdf anhängen",exact:true}).uncheck();
    await dialog.getByRole("checkbox",{name:"Schnupperbericht.pdf anhängen",exact:true}).uncheck();
    const [filledDownload]=await Promise.all([p.waitForEvent("download"),submit.click()]);
    const filledPath=join(out,"merged-filled-form.pdf");await filledDownload.saveAs(filledPath);await dialog.waitFor({state:"hidden"});
    const filledResult=await PDFDocument.load(await readFile(filledPath));
    assert.equal(filledResult.getPageCount(),base.getPageCount()+1);
    const page=filledResult.getPages().at(-1),annotations=page.node.Annots();
    if(annotations)for(let i=0;i<annotations.size();i++)assert.ok(filledResult.context.lookup(annotations.get(i)),"Dangling PDF annotation");
    assert.ok(page.node.Resources().lookup(require("pdf-lib").PDFName.of("XObject")),"Flattened form appearance missing");
    await open.click();
    await p.waitForFunction(()=>document.querySelectorAll("#pdf-attachments-list input:checked").length===3);
    await dialog.getByRole("button",{name:"Formular.pdf aus Sammlung entfernen",exact:true}).click();
    await dialog.getByRole("button",{name:"Formular.pdf endgültig aus Sammlung entfernen",exact:true}).click();
    await p.waitForFunction(()=>document.querySelectorAll("#pdf-attachments-list li").length===2&&!document.querySelector("#pdf-attachments-add").disabled);
  }
  await dialog.locator("#export-close").click();
  await p.locator('[data-open-part="cover"]').click();await p.locator("#editor-download").click();
  await dialog.locator("#export-part").click();assert.equal(await dialog.locator("#pdf-attachments").isVisible(),false);
  await dialog.locator("#export-close").click();
  assert.deepEqual(errors,[]);assert.deepEqual(outbound,[]);
  console.log(JSON.stringify({width,basePages:base.getPageCount(),mergedPages:result.getPageCount(),orientation:true,invalidRejected:true,reorder:true,remove:true,persistent:true,defaultSelection:true,uncheckedExcluded:true,sharedCollection:true,externalRequests:0}));
  await p.close();
 }
}finally{await browser.close();}
