import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {createHash} from "node:crypto";
import {pathToFileURL} from "node:url";
import {resolve,join} from "node:path";
import {mkdir,readFile} from "node:fs/promises";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
import {importDossierFiles} from "../../standalone/dossier-archive.mjs";
const {PDFDocument,StandardFonts}=createRequire(import.meta.url)("pdf-lib");
const [url,out]=process.argv.slice(2);await mkdir(out,{recursive:true});
async function pdf(name,text){const d=await PDFDocument.create(),font=await d.embedFont(StandardFonts.Helvetica);d.addPage().drawText(text,{x:40,y:600,font});return {name,mimeType:"application/pdf",buffer:Buffer.from(await d.save())};}
const a=await pdf("Firma A.pdf","ONLY PORTABLE A REPORT"),b=await pdf("Firma B.pdf","ONLY PORTABLE B REPORT"),common=await pdf("Zeugnis.pdf","PORTABLE SHARED CERTIFICATE");
const hash=file=>createHash("sha256").update(file.buffer).digest("hex");
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
const state=p=>p.evaluate(async()=>{const {openDossierStore}=await import(new URL("./local-dossiers.mjs",location.href));const s=await openDossierStore("cvcc-standalone:v1:"+new URL("./",location.href).pathname);try{return {list:await s.list(),active:(await s.readActive())?.id};}finally{s.close();}});
const library=p=>p.locator("#dossier-library-dialog"),dialog=p=>p.locator("#export-dialog"),manager=p=>p.locator("#pdf-attachment-manager-dialog");
const waitReady=p=>p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved"&&document.querySelector("#load").files.length===0);
const save=async(p,control,path)=>{const [dl]=await Promise.all([p.waitForEvent("download",{timeout:90000}),control.click()]);await dl.saveAs(path);return dl.suggestedFilename();};
async function home(p){if(await p.locator("#editor-home").isVisible())await p.locator("#editor-home").click();}
async function openLibrary(p){await home(p);await p.locator("#home-library").click();await library(p).waitFor();}
async function openExport(p){await home(p);await p.locator("#home-download").click();await p.locator('[data-export-format="pdf-with-attachments"]').click();await dialog(p).waitFor();await p.waitForFunction(()=>!document.querySelector("#pdf-attachments-manage").disabled);}
async function openManager(p,fromExport=false){
 if(fromExport){
  if(!await dialog(p).locator("#pdf-attachments").evaluate(e=>e.open))await dialog(p).locator("#pdf-attachments summary").click();
  await dialog(p).locator("#pdf-attachments-manage").click();
 }else{await openLibrary(p);await library(p).locator("#library-attachments").click();}
 await manager(p).waitFor();await p.waitForFunction(()=>!document.querySelector("#pdf-attachments-add").disabled);
}
async function add(p,files,n){await manager(p).locator("#pdf-attachments-input").setInputFiles(files);await p.waitForFunction(n=>document.querySelectorAll("#pdf-attachments-list li").length===n&&!document.querySelector("#pdf-attachments-add").disabled,n);}
async function closeManager(p,fromExport=false){await manager(p).locator("#pdf-attachment-manager-close").click();await manager(p).waitFor({state:"hidden"});if(!fromExport)await library(p).locator("#library-close").click();else await dialog(p).locator("#pdf-attachments-list").waitFor();}
const checked=p=>dialog(p).locator("#pdf-attachments-list input:checked").evaluateAll(es=>es.map(e=>e.getAttribute("aria-label")));
async function selectDossier(p,name){
 if(!await library(p).isVisible())await openLibrary(p);
 const row=library(p).locator(".library-row").filter({hasText:name});await row.locator(".library-open").click();await library(p).waitFor({state:"hidden"});await home(p);
}
async function exported(p,path,n){await save(p,dialog(p).locator("#export-submit"),path);await dialog(p).waitFor({state:"hidden"});assert.equal((await PDFDocument.load(await readFile(path))).getPageCount(),n);}
try{
 const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true});await p.goto(url);await waitReady(p);
 const f=name=>{const a=modernQaFixture();a.cover.data.lehrbetrieb=name;a.dossierTitle="Meine Bewerbung "+name;return {name:name+".json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(a))};};
 await p.locator("#load").setInputFiles([f("Firma A"),f("Firma B")]);await library(p).waitFor();await p.waitForFunction(()=>document.querySelectorAll(".library-row").length===2);
 await selectDossier(p,"Meine Bewerbung Firma A");
 await openExport(p);await openManager(p,true);await add(p,[common,a,b],3);
 const attachmentZip=join(out,"Beilagen.zip");await save(p,manager(p).locator("#pdf-attachments-backup"),attachmentZip);
 await closeManager(p,true);await dialog(p).getByRole("checkbox",{name:"Firma B.pdf anhängen"}).uncheck();
 assert.deepEqual(await checked(p),["Zeugnis.pdf anhängen","Firma A.pdf anhängen"]);
 // Simulate the older app's local-ID-only selection. The single backup must
 // translate it from metadata and preserve the custom name after a reload.
 const active=(await state(p)).active;
 await p.evaluate(async id=>{
   const k="cvcc-standalone:v1:"+new URL("./",location.href).pathname;
   const {openPdfAttachmentLibrary}=await import(new URL("./pdf-attachment-library.mjs",location.href));
   const list=await(await openPdfAttachmentLibrary(k)).list();const b=list.find(x=>x.name==="Firma B.pdf");
   localStorage.setItem(k+":attachment-exclusions:"+id,JSON.stringify([b.id]));
   // Very old HTTP collections could also have no content fingerprint.
   const db=await new Promise((ok,no)=>{const r=indexedDB.open(k+":pdf-attachments",1);r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);});
   await new Promise((ok,no)=>{const tx=db.transaction("entries","readwrite");tx.oncomplete=ok;tx.onerror=no;tx.objectStore("entries").put({...b,fingerprint:null});});db.close();
 },active);
 await dialog(p).locator("#export-close").click();await p.reload();await waitReady(p);await openExport(p);
 const upgraded=await p.evaluate(async()=>{const {openPdfAttachmentLibrary}=await import(new URL("./pdf-attachment-library.mjs",location.href));const lib=await openPdfAttachmentLibrary("cvcc-standalone:v1:"+new URL("./",location.href).pathname);return (await lib.list()).find(x=>x.name==="Firma B.pdf").fingerprint;});assert.equal(upgraded,hash(b));
 const singleA=join(out,"Firma-A.json");assert.equal(await save(p,dialog(p).locator("#export-save-draft"),singleA),"Meine Bewerbung Firma A.json");
 const jsonA=JSON.parse(await readFile(singleA));assert.deepEqual(jsonA.pdfAttachmentSelection,{version:1,excludedSha256:[hash(b)]});assert.equal(jsonA.dossierTitle,"Meine Bewerbung Firma A");assert.equal(jsonA.pdfAttachments,undefined);
 await selectDossier(p,"Meine Bewerbung Firma B");
 await openExport(p);await dialog(p).getByRole("checkbox",{name:"Firma A.pdf anhängen"}).uncheck();
 const singleB=join(out,"Firma-B.json");await save(p,dialog(p).locator("#export-save-draft"),singleB);
 assert.deepEqual(JSON.parse(await readFile(singleB)).pdfAttachmentSelection.excludedSha256,[hash(a)]);
 await openLibrary(p);const zip=join(out,"Dossiers.zip");await save(p,library(p).locator("#library-backup"),zip);
 const zipped=await importDossierFiles([new File([await readFile(zip)],"Dossiers.zip")]);
 assert.deepEqual(zipped.find(x=>x.project.dossierTitle==="Meine Bewerbung Firma A").project.pdfAttachmentSelection.excludedSha256,[hash(b)]);
 assert.deepEqual(zipped.find(x=>x.project.dossierTitle==="Meine Bewerbung Firma B").project.pdfAttachmentSelection.excludedSha256,[hash(a)]);
 await library(p).locator("#library-close").click();
 // Restore JSON/ZIP first, then attach the separately saved PDF collection.
 const q=await browser.newPage({viewport:{width:320,height:740},hasTouch:true});await q.goto(url);await q.locator("#load").setInputFiles({name:"Dossiers.zip",mimeType:"application/zip",buffer:await readFile(zip)});await library(q).waitFor();await selectDossier(q,"Meine Bewerbung Firma A");
 await openExport(q);await openManager(q,true);
 await add(q,[{name:"Beilagen.zip",mimeType:"application/zip",buffer:await readFile(attachmentZip)}],3);
 await closeManager(q,true);
 assert.deepEqual(await checked(q),["Zeugnis.pdf anhängen","Firma A.pdf anhängen"]);
 await exported(q,join(out,"restored-A.pdf"),5);
 await selectDossier(q,"Meine Bewerbung Firma B");await openExport(q);assert.deepEqual(await checked(q),["Zeugnis.pdf anhängen","Firma B.pdf anhängen"]);await exported(q,join(out,"restored-B.pdf"),5);
 // Selecting all explicitly must persist even if the imported model still
 // has old metadata and the browser is reloaded.
 await openExport(q);await dialog(q).getByRole("button",{name:"Alle auswählen"}).click();await dialog(q).locator("#export-close").click();await q.reload();await waitReady(q);await openExport(q);
 assert.equal((await checked(q)).length,3);const cleared=join(out,"cleared.json");await save(q,dialog(q).locator("#export-save-draft"),cleared);assert.equal(JSON.parse(await readFile(cleared)).pdfAttachmentSelection,undefined);
 // Reverse order: add PDFs first, renamed, with native digest unavailable.
 const r=await browser.newPage({viewport:{width:390,height:844}});await r.addInitScript(()=>Object.defineProperty(crypto,"subtle",{value:undefined,configurable:true}));
 await r.goto(url);await openManager(r);await add(r,[{...a,name:"Umbenannt A.pdf"},{...b,name:"Umbenannt B.pdf"},common],3);
 await closeManager(r);await r.locator("#load").setInputFiles({name:"Firma-A.json",mimeType:"application/json",buffer:await readFile(singleA)});await waitReady(r);
 await openExport(r);assert.deepEqual(await checked(r),["Umbenannt A.pdf anhängen","Zeugnis.pdf anhängen"]);
 await exported(r,join(out,"renamed-A.pdf"),5);
 // Failed localStorage write: imported references are still effective in
 // the current tab; exporting JSON preserves them as system metadata.
 const t=await browser.newPage({viewport:{width:390,height:844}});
 await t.addInitScript(()=>{const save=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k.includes(":attachment-exclusions:"))throw new DOMException("Blocked","QuotaExceededError");return save.call(this,k,v);};});
 await t.goto(url);await t.locator("#load").setInputFiles({name:"Firma-A.json",mimeType:"application/json",buffer:await readFile(singleA)});await waitReady(t);
 await openExport(t);await openManager(t,true);await add(t,[a,b,common],3);await closeManager(t,true);
 assert.deepEqual(await checked(t),["Firma A.pdf anhängen","Zeugnis.pdf anhängen"]);
 assert.match(await dialog(t).locator(".pdf-attachment-privacy").innerText(),/nur in diesem Tab/);
 const temp=join(out,"temporary.json");await save(t,dialog(t).locator("#export-save-draft"),temp);assert.deepEqual(JSON.parse(await readFile(temp)).pdfAttachmentSelection.excludedSha256,[hash(b)]);
 console.log("PASS: legacy ID, JSON/ZIP portable hashes, both restore orders, different file names, HTTP fallback, select all, reload and quota fallback; three real 5-page PDFs.");
}finally{await browser.close();}
