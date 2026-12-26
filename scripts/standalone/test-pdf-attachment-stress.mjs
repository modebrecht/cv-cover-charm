import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {pathToFileURL} from "node:url";
import {resolve,join} from "node:path";
import {mkdir,readFile} from "node:fs/promises";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
const {PDFDocument,PDFName,PDFBool,PDFDict}=createRequire(import.meta.url)("pdf-lib");
const [url,fixtures,out]=process.argv.slice(2);
await mkdir(out,{recursive:true});
const file=async name=>({name,mimeType:"application/pdf",buffer:await readFile(join(fixtures,name))});
const scan=await file("Mehrseitiger Scan.pdf"),encrypted=await file("Passwort.pdf"),broken=await file("Kaputt.pdf");
const formDoc=await PDFDocument.create(),formPage=formDoc.addPage([400,250]),form=formDoc.getForm();
const field=form.createTextField("Test");field.addToPage(formPage,{x:20,y:120,width:300,height:30});
field.setText("MISSING APPEARANCE CONTENT");
// Real PDF forms may rely on the reader to generate their appearance.
for(const widget of field.acroField.getWidgets())widget.dict.delete(PDFName.of("AP"));
formDoc.catalog.lookup(PDFName.of("AcroForm"),PDFDict).set(PDFName.of("NeedAppearances"),PDFBool.True);
const unrendered={name:"Formular ohne Darstellung.pdf",mimeType:"application/pdf",buffer:Buffer.from(await formDoc.save({updateFieldAppearances:false}))};
const dynamic=await PDFDocument.create();dynamic.addPage();dynamic.getForm();dynamic.catalog.lookup(PDFName.of("AcroForm"),PDFDict).set(PDFName.of("XFA"),dynamic.context.obj([]));
const xfa={name:"Dynamisches Formular.pdf",mimeType:"application/pdf",buffer:Buffer.from(await dynamic.save({updateFieldAppearances:false}))};
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
const orig=await PDFDocument.load(scan.buffer);
try{
 const p=await browser.newPage({viewport:{width:390,height:720},hasTouch:true,isMobile:true});
 const errors=[],outbound=[];p.on("pageerror",e=>errors.push(e.message));p.on("request",r=>{if(!r.url().startsWith(url)&&!/^(blob|data):/.test(r.url()))outbound.push(r.url())});
 await p.goto(url);await p.locator("#load").setInputFiles({name:"qa.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(modernQaFixture()))});
 const open=p.locator("#home-download"),dialog=p.locator("#export-dialog"),submit=dialog.locator("#export-submit"),manager=p.locator("#pdf-attachment-manager-dialog"),status=manager.locator("#pdf-attachments-status"),input=manager.locator("#pdf-attachments-input");
 const manage=async()=>{await dialog.locator("#pdf-attachments-manage").click();await manager.waitFor();await p.waitForFunction(()=>!document.querySelector("#pdf-attachments-add").disabled);};
 const closeManager=async()=>{await manager.locator("#pdf-attachment-manager-close").click();await manager.waitFor({state:"hidden"});};
 await open.click();await p.locator('[data-export-format="pdf-with-attachments"]').click();if(!await dialog.locator("#pdf-attachments").evaluate(e=>e.open))await dialog.locator("#pdf-attachments summary").click();
 await manage();const start=Date.now();await input.setInputFiles([scan,encrypted,broken,xfa,unrendered]);
 await p.waitForFunction(()=>!document.querySelector("#pdf-attachments-add").disabled&&document.querySelectorAll("#pdf-attachments-list li").length===2,{},{timeout:120000});
 const importMs=Date.now()-start;
 const backupDl=p.waitForEvent("download",{timeout:90000});await manager.getByRole("button",{name:"Alle Beilagen als ZIP-Archiv herunterladen"}).click();await(await backupDl).saveAs(join(out,"stress-backup.zip"));
 await p.waitForFunction(()=>!document.querySelector("#pdf-attachments-add").disabled);
 const statusText=await status.innerText();assert.match(statusText,/Passwort.pdf.*passwortgeschützt/);assert.match(statusText,/Kaputt.pdf/);assert.match(statusText,/Dynamisches Formular.pdf/);
 assert.equal(await manager.locator("#pdf-attachments-summary").textContent(),"2 von 2 Beilagen · 13 Seiten · 3 Hinweise");
 await p.screenshot({path:join(out,"stress-mobile-errors.png")});
 await manager.getByRole("button",{name:"Beilagenhinweise schliessen"}).click();
 assert.equal(await status.isVisible(),false);await closeManager();
 assert.equal(await dialog.locator("#pdf-attachments-summary").innerText(),"2 von 2 Beilagen · 13 Seiten");
 // Select the big scan alone; corrupted files must not block a good export.
 await dialog.getByRole("checkbox",{name:"Formular ohne Darstellung.pdf anhängen"}).uncheck();
 const t=Date.now();const download=Promise.race([p.waitForEvent("download",{timeout:90000}),dialog.locator("#export-error").waitFor({state:"visible",timeout:90000}).then(async()=>{throw Error(await dialog.locator("#export-error").innerText())})]);
 await p.waitForFunction(()=>!document.querySelector("#export-submit").disabled);await submit.click();await(await download).saveAs(join(out,"scan-merged.pdf"));const exportMs=Date.now()-t;
 await dialog.waitFor({state:"hidden"});
 const combined=await PDFDocument.load(await readFile(join(out,"scan-merged.pdf")));
 assert.equal(combined.getPageCount(),15);
 assert.deepEqual(combined.getPages().slice(-12).map(p=>[p.getWidth(),p.getHeight(),p.getRotation().angle]),orig.getPages().map(p=>[p.getWidth(),p.getHeight(),p.getRotation().angle]));
 // Duplicate copies under a different filename are not appended twice.
 await p.reload();await open.click();await p.locator('[data-export-format="pdf-with-attachments"]').click();await p.waitForFunction(()=>document.querySelectorAll("#pdf-attachments-list li").length===2&&!document.querySelector("#pdf-attachments-manage").disabled);
 await manage();await input.setInputFiles([{...scan,name:"Scan-Kopie.pdf"}]);await p.waitForFunction(()=>!document.querySelector("#pdf-attachments-add").disabled&&document.querySelectorAll("#pdf-attachments-list li").length===2);
 assert.match(await status.innerText(),/bereits in deiner Sammlung/);await manager.getByRole("button",{name:"Beilagenhinweise schliessen"}).click();await closeManager();
 assert.equal(await dialog.locator("#pdf-attachments-summary").innerText(),"1 von 2 Beilagen · 12 Seiten");
 await dialog.getByRole("checkbox",{name:"Formular ohne Darstellung.pdf anhängen"}).check();
 await dialog.getByRole("checkbox",{name:"Mehrseitiger Scan.pdf anhängen"}).uncheck();
 assert.equal(await dialog.locator("#pdf-attachments-summary").innerText(),"1 von 2 Beilagen · 1 Seite");
 const formDl=Promise.race([p.waitForEvent("download",{timeout:90000}),dialog.locator("#export-error").waitFor({state:"visible",timeout:90000}).then(async()=>{throw Error(await dialog.locator("#export-error").innerText())})]);await p.waitForFunction(()=>!document.querySelector("#export-submit").disabled);await submit.click();
 await(await formDl).saveAs(join(out,"form-no-appearance.pdf"));await dialog.waitFor({state:"hidden"});
 const formResult=await PDFDocument.load(await readFile(join(out,"form-no-appearance.pdf")));assert.equal(formResult.getPageCount(),4);
 // A browser denying IndexedDB should still allow a session-only export.
 const q=await browser.newPage({viewport:{width:320,height:640},hasTouch:true,isMobile:true});
 await q.addInitScript(()=>{
   const open=IDBFactory.prototype.open;
   IDBFactory.prototype.open=function(name,...args){
     if(name.endsWith(":pdf-attachments"))throw new DOMException("Blocked storage","SecurityError");
     return open.call(this,name,...args);
   };
 });
 await q.goto(url);
 await q.locator("#load").setInputFiles({name:"qa.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(modernQaFixture()))});
 await q.locator("#home-download").click();await q.locator('[data-export-format="pdf-with-attachments"]').click();
 const qd=q.locator("#export-dialog");if(!await qd.locator("#pdf-attachments").evaluate(e=>e.open))await qd.locator("#pdf-attachments summary").click();
 const qm=q.locator("#pdf-attachment-manager-dialog");await qd.locator("#pdf-attachments-manage").click();await qm.waitFor();await q.waitForFunction(()=>!document.querySelector("#pdf-attachments-add").disabled);
 await qm.locator("#pdf-attachments-input").setInputFiles([unrendered]);
 await q.waitForFunction(()=>document.querySelectorAll("#pdf-attachments-list li").length===1&&!document.querySelector("#pdf-attachments-add").disabled);
 assert.match(await qm.locator(".pdf-attachment-privacy").innerText(),/nur in diesem Tab/);await qm.locator("#pdf-attachment-manager-close").click();await qm.waitFor({state:"hidden"});
 const tempDownload=q.waitForEvent("download",{timeout:90000});await qd.locator("#export-submit").click();
 await(await tempDownload).saveAs(join(out,"session-only.pdf"));
 await qd.waitFor({state:"hidden"});
 assert.equal((await PDFDocument.load(await readFile(join(out,"session-only.pdf")))).getPageCount(),4);
 await q.reload();await q.locator("#home-download").click();await q.locator('[data-export-format="pdf-with-attachments"]').click();await q.waitForFunction(()=>!document.querySelector("#pdf-attachments-manage").disabled);
 assert.equal(await qd.locator("#pdf-attachments-list li").count(),0);
 await qd.locator("#export-close").click();await q.close();
 assert.deepEqual(errors,[]);assert.deepEqual(outbound,[]);
 console.log(JSON.stringify({scanBytes:scan.buffer.length,scanPages:12,mergedPages:15,importMs,exportMs,encryptedRejected:true,corruptRejected:true,xfaRejected:true,noDuplicates:true,persisted:true,missingAppearanceForm:true,sessionOnlyFallback:true,externalRequests:0}));
}finally{await browser.close();}
