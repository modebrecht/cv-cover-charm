import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {pathToFileURL} from "node:url";
import {resolve,join} from "node:path";
import {mkdir,readFile,writeFile} from "node:fs/promises";
import {execFileSync} from "node:child_process";
import {createHash} from "node:crypto";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
import {writeZipEntries} from "../../standalone/zip.mjs";
const {PDFDocument,StandardFonts}=createRequire(import.meta.url)("pdf-lib");
const [url,targetUrl,out]=process.argv.slice(2),engine=process.env.BROWSER_ENGINE??"chromium";
const playwright=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const browser=await playwright[engine].launch(engine==="chromium"&&process.env.CHROMIUM_BIN?{executablePath:process.env.CHROMIUM_BIN}:{});await mkdir(out,{recursive:true});
const json=(name,project)=>({name:name+".json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(project))});
const zip=(buffer,name="CVCC-Geraetesicherung.zip")=>({name,mimeType:"application/zip",buffer:Buffer.from(buffer)});
const saved=p=>p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");
const home=async p=>{if(await p.locator("#editor-home").isVisible())await p.locator("#editor-home").click();};
const sha=b=>createHash("sha256").update(b).digest("hex");
async function pdf(name,words,dimensions=[[595,842]]){
  const doc=await PDFDocument.create(),font=await doc.embedFont(StandardFonts.Helvetica);
  for(const [i,size] of dimensions.entries())doc.addPage(size).drawText(words+" "+(i+1),{x:40,y:size[1]-80,font,size:18});
  return {name:name+".pdf",mimeType:"application/pdf",buffer:Buffer.from(await doc.save())};
}
const files=[await pdf("Zeugnis","SHARED CERTIFICATE",[[595,842],[612,792]]),await pdf("Firma A Bericht","ONLY COMPANY A"),await pdf("Firma B Bericht","ONLY COMPANY B",[[842,595]])];
async function snap(p){
 return p.evaluate(async()=>{
   const module=await import(new URL("./device-backup.mjs",location.href)),key="cvcc-standalone:v1:"+new URL("./",location.href).pathname;
   const s=await module.captureDeviceSnapshot(key);
   return {active:s.active,dossiers:s.dossiers,photos:s.photos.map(({bytes,...v})=>v),attachments:s.attachments.map(({bytes,...v})=>v),selections:s.selections,settings:s.settings,legacy:s.legacy};
 });
}
async function fill(p,selector,value){
 const f=p.locator(selector),d=f.locator("xpath=ancestor::details[1]");
 if(await d.count()&&!await d.evaluate(e=>e.open))await d.locator("summary").click();
 await f.fill(value);await saved(p);
}
async function openOptions(p,format){
 await home(p);await p.locator("#home-download").click();
 const dialog=p.locator("#export-dialog");await dialog.waitFor();if(format!=="pdf")await dialog.locator('[data-export-format="'+format+'"]').click();
 await p.waitForFunction(()=>!document.querySelector("#export-submit").disabled);
 if(format==="pdf-with-attachments")await p.waitForFunction(()=>!document.querySelector("#pdf-attachments-manage").disabled);
 return dialog;
}
async function receiveDownload(p,selector,name){
 const pending=p.waitForEvent("download",{timeout:90000});await p.locator(selector).click();const file=await pending;const path=join(out,name);
 await file.saveAs(path);return Buffer.from(await readFile(path));
}
async function importDossier(p,name,extra={}){
 const f=modernQaFixture();f.cover.data.lehrbetrieb=name;f.letter.data.empfaengerFirma=name;Object.assign(f,extra);
 await p.locator("#load").setInputFiles(json(name,f));await p.waitForFunction(name=>document.querySelector("#cover-lehrbetrieb")?.value===name&&!document.querySelector("#native-docx").disabled,name);await saved(p);
 return f;
}
async function transferOpen(p){
 await home(p);await p.locator("#home-device-backup").click();const modal=p.locator("#device-backup-dialog");await modal.waitFor();
 return modal;
}
async function addAttachments(p,files){
 await home(p);await p.locator("#home-attachments").click();const m=p.locator("#pdf-attachment-manager-dialog");
 await m.waitFor();await p.waitForFunction(()=>!document.querySelector("#pdf-attachments-add").disabled);
 await m.locator("#pdf-attachments-input").setInputFiles(files);await p.waitForFunction(n=>document.querySelectorAll("#pdf-attachments-list li").length===n&&!document.querySelector("#pdf-attachments-add").disabled,files.length);
 return m;
}
async function observe(context,url,viewport={width:1280,height:850}){
 const p=await context.newPage({viewport}); // context viewport controls actual size
 await p.setViewportSize(viewport);
 p.setDefaultTimeout(25000);const outside=[],errors=[];
 p.on("request",r=>{if(!r.url().startsWith(url)&&!/^(blob|data):/.test(r.url()))outside.push(r.url());});
 p.on("pageerror",e=>errors.push(e.message));
 await p.goto(url);await saved(p);return {p,errors,outside};
}
const result={engine,tests:[]};
try{
 const context=await browser.newContext({viewport:{width:1280,height:850}}),{p,errors,outside}=await observe(context,url);
 const photo=await p.evaluate(()=>{const c=document.createElement("canvas");c.width=90;c.height=120;const x=c.getContext("2d");x.fillStyle="#0c8";x.fillRect(0,0,90,120);x.fillStyle="#123";x.fillRect(15,15,60,60);return c.toDataURL("image/png");});
 const a=modernQaFixture();a.cover.data.lehrbetrieb="Firma A";a.letter.data.empfaengerFirma="Firma A";a.cover.data.foto=photo;a.cv.data.person.foto=photo;a.dossierTitle="Informatik Firma A";a.applicationStatus={code:"sent"};
 await p.locator("#load").setInputFiles(json("Firma A",a));await p.waitForFunction(()=>!document.querySelector("#native-docx").disabled);await saved(p);
 await p.locator('[data-open-part="cover"]').click();await fill(p,"#cover-vorname","Neuer Vorname");
 await home(p);const manager=await addAttachments(p,files);
 // Change order in the real UI; restore must retain names and positions.
 await manager.getByRole("button",{name:"Position ändern: Firma B Bericht.pdf",exact:true}).click();await manager.locator(".pdf-attachment-position-input").fill("1");await manager.locator(".pdf-attachment-position-input").press("Enter");
 await p.waitForFunction(()=>!document.querySelector("#pdf-attachments-add").disabled&&document.querySelector("#pdf-attachments-list strong").textContent==="Firma B Bericht.pdf");
 await manager.locator("#pdf-attachment-manager-close").click();
 let d=await openOptions(p,"pdf-with-attachments");await d.getByRole("checkbox",{name:"Firma B Bericht.pdf anhängen",exact:true}).uncheck();await d.locator("#export-close").click();
 await importDossier(p,"Firma B",{dossierTitle:"Bewerbung Firma B",applicationStatus:{code:"custom",label:"Schnuppertag vereinbart"}});
 d=await openOptions(p,"pdf-with-attachments");await d.getByRole("checkbox",{name:"Firma A Bericht.pdf anhängen",exact:true}).uncheck();await d.locator("#export-close").click();
 // Theme through UI; panel width and auto-order are existing saved settings.
 await p.locator("#home-theme").click();await p.locator("#home-theme").click();
 await p.evaluate(()=>{const key="cvcc-standalone:v1:"+new URL("./",location.href).pathname;localStorage.setItem(key+":auto-sort-experience","false");localStorage.setItem(key+":editor-panel-width","420");});
 const source=await snap(p);assert.equal(source.dossiers.length,2);assert.equal(source.attachments.length,3);assert.ok(source.photos.length>=1);assert.ok(source.dossiers.some(d=>d.history?.cover?.length>=1));
 assert.equal(source.settings.theme,"dark");assert.deepEqual(source.attachments.map(a=>a.name),["Firma B Bericht.pdf","Zeugnis.pdf","Firma A Bericht.pdf"]);
 assert.deepEqual(source.attachments.map(a=>a.sha256),[sha(files[2].buffer),sha(files[0].buffer),sha(files[1].buffer)]);
 await p.screenshot({path:join(out,"after-home-desktop.png")});
 let modal=await transferOpen(p);await p.screenshot({path:join(out,"after-backup-desktop.png")});
 const backup=await receiveDownload(p,"#device-backup-save","complete-device.zip");
 await modal.getByText(/Sicherung erstellt:/).waitFor();assert.ok(backup.length>files.reduce((n,f)=>n+f.buffer.length,0));
 await modal.locator("#device-backup-close").click();assert.deepEqual(await snap(p),source);
 // Same app deployed at a different host path, separate browser profile.
 const fresh=await browser.newContext({viewport:{width:390,height:844},hasTouch:true});
 const {p:q,errors:errorsQ,outside:outsideQ}=await observe(fresh,targetUrl,{width:390,height:844});
 modal=await transferOpen(q);await q.screenshot({path:join(out,"after-backup-mobile.png")});
 await modal.locator("#device-backup-input").setInputFiles(zip(backup));await modal.locator("#device-backup-preview").waitFor();
 assert.match(await modal.locator("#device-backup-details").innerText(),/2 Dossiers · 3 PDF-Beilagen/);
 await q.screenshot({path:join(out,"restore-preview-mobile.png")});
 const load=q.waitForEvent("load");await modal.locator("#device-backup-merge").click();await load;await saved(q);
 const restored=await snap(q);assert.equal(restored.active,source.active);assert.deepEqual(restored.dossiers,source.dossiers);assert.deepEqual(restored.photos,source.photos);
 assert.deepEqual(restored.attachments,source.attachments);assert.deepEqual(restored.selections,source.selections);assert.deepEqual(restored.settings,source.settings);
 assert.equal(await q.locator("html").getAttribute("data-home-theme"),"dark");
 await q.locator("#home-library").click();const library=q.locator("#dossier-library-dialog");
 await library.waitFor();await library.locator(".library-row").first().waitFor();assert.equal(await library.locator(".library-row").count(),2);
 assert.match(await library.locator(".library-row").filter({hasText:"Firma A"}).innerText(),/Versendet/);
 assert.match(await library.locator(".library-row").filter({hasText:"Firma B"}).innerText(),/Schnuppertag vereinbart/);
 await q.screenshot({path:join(out,"restored-overview-mobile.png")});await library.locator("#library-close").click();
 d=await openOptions(q,"pdf-with-attachments");
 assert.deepEqual(await d.locator("#pdf-attachments-list input:checked").evaluateAll(es=>es.map(e=>e.getAttribute("aria-label"))),["Firma B Bericht.pdf anhängen","Zeugnis.pdf anhängen"]);
 const output=await receiveDownload(q,"#export-submit","restored.pdf");
 const pages=(await PDFDocument.load(output)).getPageCount();assert.equal(pages,6);
 const words=execFileSync("pdftotext",[join(out,"restored.pdf"),"-"],{encoding:"utf8"});assert.ok(words.includes("ONLY COMPANY B")&&words.includes("SHARED CERTIFICATE")&&!words.includes("ONLY COMPANY A"));
 assert.ok(words.indexOf("ONLY COMPANY B")<words.indexOf("SHARED CERTIFICATE"));
 d=await openOptions(q,"docx");const word=await receiveDownload(q,"#export-submit","restored.docx");assert.equal(word.subarray(0,2).toString(),"PK");
 const wordXml=execFileSync("unzip",["-p",join(out,"restored.docx"),"word/document.xml"],{encoding:"utf8",maxBuffer:10*1024*1024});assert.match(wordXml,/<w:t[ >]/);assert.match(wordXml,/Firma B/);
 // Actual UI history is still accessible in the restored first dossier.
 await q.locator("#home-library").click();await library.waitFor();await library.locator(".library-row").filter({hasText:"Firma A"}).locator(".library-open").click();
 await q.locator("#editor-history summary").click();await q.locator("#history-entries [data-history-version]").first().waitFor();
 await q.screenshot({path:join(out,"restored-history-mobile.png")});
 await q.locator("#history-entries [data-history-version]").first().click();await q.waitForFunction(value=>document.querySelector("#cover-vorname")?.value===value,a.cover.data.vorname);await saved(q);
 const hydrated=await q.evaluate(async()=>{
   const {openDossierStore}=await import(new URL("./local-dossiers.mjs",location.href)),store=await openDossierStore("cvcc-standalone:v1:"+new URL("./",location.href).pathname);
   const record=await store.readActive();store.close();return record.project;
 });
 assert.equal(hydrated.cover.data.vorname,a.cover.data.vorname);assert.equal(hydrated.cover.data.foto,photo);assert.equal(hydrated.cv.data.person.foto,photo);await home(q);
 result.tests.push("fresh context/different host path; 2 dossiers/status/title/active, photos, usable history, all original PDF hashes and selected order, settings; actual searchable six-page PDF with right text and editable DOCX content");
 // Ordinary and corrupted ZIPs are rejected with no writes.
 const beforeInvalid=await snap(q);modal=await transferOpen(q);
 const damaged=Buffer.from(backup);damaged[70]^=1;
 await modal.locator("#device-backup-input").setInputFiles(zip(damaged,"defekt.zip"));await modal.getByText(/beschädigt/).waitFor();assert.deepEqual(await snap(q),beforeInvalid);
 await modal.locator("#device-backup-input").setInputFiles(zip(writeZipEntries([{name:"fremd.json",bytes:new TextEncoder().encode("{}") }]),"andere.zip"));await modal.locator("#device-backup-status[data-error]").waitFor();assert.deepEqual(await snap(q),beforeInvalid);
 // Recomputed CRC does not make a falsified manifest, duplicate path or
 // wrong actual PDF metadata valid.
 const listing=execFileSync("unzip",["-Z1",join(out,"complete-device.zip")],{encoding:"utf8"}).trim().split("\n");
 const entries=listing.map(name=>({name,bytes:new Uint8Array(execFileSync("unzip",["-p",join(out,"complete-device.zip"),name]))}));
 const forge=change=>{const m=JSON.parse(Buffer.from(entries[0].bytes));change(m);return writeZipEntries([{name:"manifest.json",bytes:new TextEncoder().encode(JSON.stringify(m))},...entries.slice(1)]);};
 for(const malformed of [forge(m=>m.version=99),forge(m=>m.attachments[0].pages+=1),writeZipEntries([...entries,entries[1]]),writeZipEntries([...entries,{name:"../escape.pdf",bytes:new Uint8Array([1])}])]){
   await modal.locator("#device-backup-input").setInputFiles(zip(malformed,"verfaelscht.zip"));await modal.locator("#device-backup-status[data-error]").waitFor();assert.deepEqual(await snap(q),beforeInvalid);
 }
 await modal.locator("#device-backup-close").click();
 // Existing ordinary Dossier Open should not silently consume a full backup.
 await q.locator("#load").setInputFiles(zip(backup));await q.locator("#import-error-detail").getByText(/Gerätewechsel/).waitFor();await q.locator("#import-error-close").click();assert.deepEqual(await snap(q),beforeInvalid);
 result.tests.push("corrupted/foreign ZIP and wrong entry point leave all data unchanged");
 // Existing dossier conflict: keep changed local one and import untouched
 // source as a copy. Existing original PDF bytes are never duplicated.
 await q.locator('[data-open-part="cover"]').click();await fill(q,"#cover-vorname","Lokal verändert");await home(q);
 const beforeMerge=await snap(q);modal=await transferOpen(q);await modal.locator("#device-backup-input").setInputFiles(zip(backup));await modal.locator("#device-backup-preview").waitFor();
 assert.match(await modal.locator("#device-backup-advice").innerText(),/zusätzliche Kopien/);await q.screenshot({path:join(out,"merge-conflict-mobile.png")});
 await receiveDownload(q,"#device-backup-protect","before-replace.zip");assert.deepEqual(await snap(q),beforeMerge);
 // Cancel destructive replace before merge.
 await modal.locator("#device-backup-replace").click();await modal.locator("#device-backup-replace-cancel").click();assert.deepEqual(await snap(q),beforeMerge);
 let reload=q.waitForEvent("load");await modal.locator("#device-backup-merge").click();await reload;await saved(q);
 const merged=await snap(q);assert.equal(merged.dossiers.length,3);assert.equal(merged.attachments.length,3);assert.ok(merged.dossiers.some(r=>r.model.cover.data.vorname==="Lokal verändert"));assert.ok(merged.dossiers.some(r=>r.model.cover.data.vorname==="Neuer Vorname"));
 result.tests.push("merge preserves local conflicting dossier and creates incoming copy, deduplicates PDF; backup before replace and cancel");
 // A failed replacement after writing dossier, attachments or settings
 // must revert prior state. Inject failures via internal transfer API, not
 // a mocked successful UI. Then verify same prior snapshot and no marker.
 for(const phase of ["dossiers","attachments","settings"]){
   const attempt=await q.evaluate(async ({buffer,phase})=>{
    const m=await import(new URL("./device-backup.mjs",location.href)),key="cvcc-standalone:v1:"+new URL("./",location.href).pathname;
    const old=await m.captureDeviceSnapshot(key),source=await m.readDeviceBackup(new File([Uint8Array.from(buffer)],"restore.zip"));
    try{await m.restoreDeviceBackup(key,source,"replace",m.snapshotSignature(old),{failureHook:p=>{if(p===phase)throw p==="settings"?new DOMException("QA quota exhausted","QuotaExceededError"):new Error("QA simulated write failure");}});return {error:false};}
    catch(e){const now=await m.captureDeviceSnapshot(key);return {error:true,restored:m.snapshotSignature(old)===m.snapshotSignature(now),marker:localStorage.getItem(key+":device-import"),message:e.message};}
   },{buffer:[...backup],phase});
   assert.equal(attempt.error,true);assert.equal(attempt.restored,true,phase+": "+attempt.message);assert.equal(attempt.marker,null);
 }
 assert.deepEqual(await snap(q),merged);result.tests.push("transaction failures after each store and settings rolled back without marker");
 // Unexpected tab close after an actual committed IDB stage, with marker
 // and durable journal deliberately left behind. New page must rollback.
 for(const phase of ["dossiers","settings"]){
   const crash=await fresh.newPage();await crash.goto(targetUrl);await saved(crash);
   const work=crash.evaluate(async ({buffer,phase})=>{
     const m=await import(new URL("./device-backup.mjs",location.href)),key="cvcc-standalone:v1:"+new URL("./",location.href).pathname;
     const old=await m.captureDeviceSnapshot(key),source=await m.readDeviceBackup(new File([Uint8Array.from(buffer)],"restore.zip"));
     await m.restoreDeviceBackup(key,source,"replace",m.snapshotSignature(old),{failureHook:p=>{if(p===phase){globalThis.qaTransferInterrupted=true;return new Promise(()=>{});}}});
   },{buffer:[...backup],phase}).catch(()=>{});
   await crash.waitForFunction(()=>globalThis.qaTransferInterrupted===true);await crash.close();await work;
   const recovery=await fresh.newPage();await recovery.goto(targetUrl);await saved(recovery);
   assert.deepEqual(await snap(recovery),merged,phase+" crash recovery");
   assert.equal(await recovery.evaluate(()=>localStorage.getItem("cvcc-standalone:v1:"+new URL("./",location.href).pathname+":device-import")),null);
   await recovery.close();
 }
 result.tests.push("actual tab interruption after dossier write and final LS write is rolled back on the next launch");
 // Keep a stale tab open while confirmed replace is performed in first tab.
 const stale=await fresh.newPage();await stale.goto(targetUrl);await saved(stale);
 modal=await transferOpen(q);await modal.locator("#device-backup-input").setInputFiles(zip(backup));await modal.locator("#device-backup-preview").waitFor();
 await modal.locator("#device-backup-replace").click();await q.screenshot({path:join(out,"replace-confirm-mobile.png")});
 reload=q.waitForEvent("load");await modal.locator("#device-backup-replace-confirm").click();await reload;await saved(q);
 const replaced=await snap(q);assert.equal(replaced.dossiers.length,2);assert.deepEqual(replaced.dossiers.map(r=>r.model),source.dossiers.map(r=>r.model));
 // Stale tab cannot overwrite replaced metadata or settings.
 await stale.locator("#home-theme").click();assert.deepEqual((await snap(q)).settings,replaced.settings);
 await stale.locator('[data-open-part="cover"]').click();
 const field=stale.locator("#cover-vorname"),group=field.locator("xpath=ancestor::details[1]");if(!await group.evaluate(e=>e.open))await group.locator("summary").click();await field.fill("Stale write");
 await stale.waitForFunction(()=>document.body.dataset.dossierSaveState==="error");assert.deepEqual(await snap(q),replaced);
 await stale.close();result.tests.push("explicit replace restores original; stale tab cannot modify transferred settings or dossiers");
 assert.deepEqual(errors,[]);assert.deepEqual(errorsQ,[]);assert.deepEqual(outside,[]);assert.deepEqual(outsideQ,[]);
 result.tests.push("no page errors or network requests outside original host path");
 await writeFile(join(out,"result.json"),JSON.stringify(result,null,2));console.log(JSON.stringify(result));
 await context.close();await fresh.close();
}finally{await browser.close();}
