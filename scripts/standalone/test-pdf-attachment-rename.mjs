import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {pathToFileURL} from "node:url";
import {resolve,join} from "node:path";
import {mkdir,readFile} from "node:fs/promises";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
const {PDFDocument,StandardFonts}=createRequire(import.meta.url)("pdf-lib");
const [url,out]=process.argv.slice(2);
await mkdir(out,{recursive:true});
const pdf=await PDFDocument.create(),font=await pdf.embedFont(StandardFonts.Helvetica);pdf.addPage().drawText("ORIGINAL ATTACHMENT TEXT",{x:30,y:500,font});
const file={name:"SCAN_001.pdf",mimeType:"application/pdf",buffer:Buffer.from(await pdf.save())};
const second=await PDFDocument.create();second.addPage([200,300]);const other={name:"Zeugnis.pdf",mimeType:"application/pdf",buffer:Buffer.from(await second.save())};
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const browser=await chromium.launch(process.env.CHROMIUM_BIN?{executablePath:process.env.CHROMIUM_BIN}:{});
const pageFile=(name,project)=>({name,mimeType:"application/json",buffer:Buffer.from(JSON.stringify(project))});
try{
 for(const [width,height,temporary] of [[320,640,false],[390,844,false],[768,1024,false],[1280,850,false],[390,844,true]]){
   const p=await browser.newPage({viewport:{width,height},hasTouch:width<800});
   const errors=[],outbound=[];p.on("pageerror",e=>errors.push(e.message));p.on("request",r=>{if(!r.url().startsWith(url)&&!/^(blob|data):/.test(r.url()))outbound.push(r.url())});
   if(temporary)await p.addInitScript(()=>{const open=IDBFactory.prototype.open;IDBFactory.prototype.open=function(name,...a){if(name.endsWith(":pdf-attachments"))throw new DOMException("Storage blocked","SecurityError");return open.call(this,name,...a);};});
   await p.goto(url);
   const project=modernQaFixture();await p.locator("#load").setInputFiles(pageFile("test.json",project));const dialog=p.locator("#export-dialog"),manager=p.locator("#pdf-attachment-manager-dialog"),library=p.locator("#dossier-library-dialog");
   await p.waitForFunction(()=>document.querySelector("#load").files.length===0&&!document.querySelector("#native-docx").disabled);
   await p.locator("#home-library").click();await library.locator("#library-attachments").click();await manager.waitFor();await p.waitForFunction(()=>!document.querySelector("#pdf-attachments-add").disabled);
   const input=manager.locator("#pdf-attachments-input");await input.setInputFiles([file,other]);
   await p.waitForFunction(()=>document.querySelectorAll("#pdf-attachments-list li").length===2&&!document.querySelector("#pdf-attachments-add").disabled);
   const first=p.locator("#pdf-attachments-list li").first(),id=await first.getAttribute("data-attachment-id");
   if(!temporary){
      var readHash=()=>p.evaluate(async id=>{
        const dbName=(await indexedDB.databases()).find(x=>x.name.endsWith(":pdf-attachments")).name;
        const db=await new Promise((resolve,reject)=>{const r=indexedDB.open(dbName);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
        const entry=await new Promise((resolve,reject)=>{const r=db.transaction("files","readonly").objectStore("files").get(id);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
        db.close();return [...new Uint8Array(await crypto.subtle.digest("SHA-256",await entry.blob.arrayBuffer()))].map(x=>x.toString(16).padStart(2,"0")).join("");
      },id);
      var shaBefore=await readHash();
   }
   await manager.locator("#pdf-attachment-manager-close").click();await manager.waitFor({state:"hidden"});await library.locator("#library-close").click();
   await p.locator("#home-download").click();await p.locator('[data-export-format="pdf-with-attachments"]').click();await p.waitForFunction(()=>document.querySelectorAll("#pdf-attachments-list input:checked").length===2);
   assert.equal(await dialog.locator(".pdf-attachment-actions").count(),0);
   await dialog.getByRole("checkbox",{name:"SCAN_001.pdf anhängen",exact:true}).uncheck();
   await dialog.locator("#pdf-attachments-manage").click();await manager.waitFor();await p.waitForFunction(()=>!document.querySelector("#pdf-attachments-add").disabled);
   assert.equal(await manager.locator("#pdf-attachments-list input[type=checkbox]").count(),0);
   await manager.getByRole("button",{name:"SCAN_001.pdf umbenennen",exact:true}).click();
   const field=manager.getByRole("textbox",{name:"Name der Beilage",exact:true});assert.equal(await field.inputValue(),"SCAN_001");assert.equal(await manager.locator(".pdf-attachment-fixed-extension").textContent(),".pdf");assert.equal(await manager.locator(".pdf-attachment-fixed-extension").evaluate(e=>e.matches("input,[contenteditable=true]")),false);
   await field.fill("  ");await field.press("Enter");assert.equal(await field.evaluate(e=>e.validity.valid),false);
   await field.fill("Nicht speichern");await field.press("Escape");assert.equal(await manager.isVisible(),true);
   assert.equal(await first.locator("strong").innerText(),"SCAN_001.pdf");
   await manager.getByRole("button",{name:"SCAN_001.pdf umbenennen",exact:true}).click();
   await field.fill("Schnupperbericht – Informatik.pdf");assert.equal(await field.inputValue(),"Schnupperbericht – Informatik");
   await p.screenshot({path:join(out,"rename-"+width+(temporary?"-temp":"")+".png")});
   await manager.getByRole("button",{name:"Beilage umbenennen speichern",exact:true}).click();
   await p.waitForFunction(()=>document.querySelector("#pdf-attachments-list li strong")?.textContent==="Schnupperbericht – Informatik.pdf"&&!document.querySelector("#pdf-attachments-add").disabled);
   assert.equal(await first.getAttribute("data-attachment-id"),id);

   assert.match(await first.locator("small").textContent(),/^\(1 Seite, [0-9]+ KB\)$/);

   if(!temporary)assert.equal(await readHash(),shaBefore);
   await manager.locator("#pdf-attachment-manager-close").click();await manager.waitFor({state:"hidden"});
   assert.equal(await first.locator("input[type=checkbox]").isChecked(),false);
   assert.equal(await dialog.locator("#pdf-attachments-summary").innerText(),"1 von 2 Beilagen · 1 Seite");
   assert.equal(await dialog.locator(".pdf-attachment-actions").count(),0);
   await dialog.locator("#pdf-attachments-manage").click();await manager.waitFor();await p.waitForFunction(()=>!document.querySelector("#pdf-attachments-add").disabled);
   // Importing the same bytes must keep the chosen name and the original ID.
   await input.setInputFiles([{...file,name:"copy.pdf"}]);
   await p.waitForFunction(()=>!document.querySelector("#pdf-attachments-add").disabled&&document.querySelectorAll("#pdf-attachments-list li").length===2);
   assert.equal(await first.locator("strong").textContent(),"Schnupperbericht – Informatik.pdf");
   assert.equal(await first.getAttribute("data-attachment-id"),id);
   assert.match(await manager.locator("#pdf-attachments-status").innerText(),/bereits in deiner Sammlung/);
   await manager.getByRole("button",{name:"Beilagenhinweise schliessen"}).click();
   await manager.locator("#pdf-attachment-manager-close").click();await manager.waitFor({state:"hidden"});
   await dialog.getByRole("checkbox",{name:"Zeugnis.pdf anhängen",exact:true}).uncheck();
   await dialog.getByRole("checkbox",{name:"Schnupperbericht – Informatik.pdf anhängen",exact:true}).check();
   const download=p.waitForEvent("download",{timeout:90000});await p.waitForFunction(()=>!document.querySelector("#export-submit").disabled);
   await dialog.locator("#export-submit").click();const path=join(out,"renamed-"+width+(temporary?"-temp":"")+".pdf");await(await download).saveAs(path);await dialog.waitFor({state:"hidden"});
   assert.equal((await PDFDocument.load(await readFile(path))).getPageCount(),4);
   if(!temporary){
     await p.reload();await p.locator("#home-download").click();await p.locator('[data-export-format="pdf-with-attachments"]').click();await p.waitForFunction(()=>document.querySelectorAll("#pdf-attachments-list li").length===2);
     assert.equal(await first.locator("strong").textContent(),"Schnupperbericht – Informatik.pdf");assert.equal(await first.getAttribute("data-attachment-id"),id);
     await dialog.locator("#export-close").click();
     const next=structuredClone(project);next.cover.data.lehrbetrieb="Firma B";await p.locator("#load").setInputFiles(pageFile("next.json",next));await p.locator("#home-download").click();await p.locator('[data-export-format="pdf-with-attachments"]').click();
     await p.waitForFunction(()=>document.querySelectorAll("#pdf-attachments-list li").length===2);
     assert.equal(await first.locator("strong").textContent(),"Schnupperbericht – Informatik.pdf");
   }else{
     await p.locator("#home-download").click();await p.locator('[data-export-format="pdf-with-attachments"]').click();await p.waitForFunction(()=>document.querySelectorAll("#pdf-attachments-list li").length===2);
     assert.equal(await first.locator("strong").textContent(),"Schnupperbericht – Informatik.pdf");
   }
   const overflow=await dialog.evaluate(d=>[...d.querySelectorAll("#pdf-attachments-list,.pdf-attachment-actions,.pdf-attachment-detail")].some(e=>e.scrollWidth>e.clientWidth+2));
   assert.equal(overflow,false);assert.deepEqual(errors,[]);assert.deepEqual(outbound,[]);
   console.log(JSON.stringify({width,temporary,cancel:true,validation:true,rename:true,selection:true,contentHash:!temporary,duplicate:true,retained:true,exportPages:4,overflow:false}));
   await p.close();
 }
}finally{await browser.close();}
