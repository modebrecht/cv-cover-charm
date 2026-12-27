import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve,join} from "node:path";
import {mkdir,readFile,stat,writeFile} from "node:fs/promises";
import {createHash} from "node:crypto";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
const [url,targetUrl,sourceBackup,scan,out]=process.argv.slice(2);
await mkdir(out,{recursive:true});
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const browser=await chromium.launch(process.env.CHROMIUM_BIN?{executablePath:process.env.CHROMIUM_BIN}:{});
const saved=p=>p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");
async function snapshot(p){
 return p.evaluate(async()=>{
  const m=await import(new URL("./device-backup.mjs",location.href)),s=await m.captureDeviceSnapshot("cvcc-standalone:v1:"+new URL("./",location.href).pathname);
  return {dossiers:s.dossiers,active:s.active,attachments:s.attachments.map(({bytes,...meta})=>meta),selections:s.selections,settings:s.settings};
 });
}
async function oldHostContext(path){
 const c=await browser.newContext({viewport:{width:390,height:844},hasTouch:true});
 await c.addInitScript(()=>{Object.defineProperty(navigator,"locks",{value:undefined,configurable:true});});
 const p=await c.newPage();p.setDefaultTimeout(60000);await p.goto(path);await saved(p);return {c,p};
}
async function open(p,file){
 await p.locator("#home-device-backup").click();const dialog=p.locator("#device-backup-dialog");await dialog.waitFor();
 await dialog.locator("#device-backup-input").setInputFiles(resolve(file));await dialog.locator("#device-backup-preview").waitFor();return dialog;
}
async function apply(p,dialog){
 const load=p.waitForEvent("load");await dialog.locator("#device-backup-merge").click();await load;await saved(p);
}
async function check(p,name){
 const l=p.locator("#dossier-library-dialog");await p.locator("#home-library").click();await l.locator(".library-row").filter({hasText:name}).locator(".library-open").click();
 await p.locator("#editor-home").click();await p.locator("#home-download").click();const d=p.locator("#export-dialog");await d.waitFor();await d.locator('[data-export-format="pdf-with-attachments"]').click();
 await p.waitForFunction(()=>!document.querySelector("#pdf-attachments-manage").disabled);
 const names=await d.locator("#pdf-attachments-list input:checked").evaluateAll(es=>es.map(e=>e.getAttribute("aria-label")));await d.locator("#export-close").click();return names;
}
try{
 const {c,p}=await oldHostContext(url);assert.equal(await p.evaluate(()=>navigator.locks),undefined);
 const f=modernQaFixture();f.cover.data.lehrbetrieb="Firma C";f.letter.data.empfaengerFirma="Firma C";f.dossierTitle="Lokales Dossier C";
 await p.locator("#load").setInputFiles({name:"Firma C.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});await p.waitForFunction(()=>!document.querySelector("#native-docx").disabled);
 await p.locator("#home-attachments").click();const manager=p.locator("#pdf-attachment-manager-dialog");await manager.waitFor();
 await p.waitForFunction(()=>!document.querySelector("#pdf-attachments-add").disabled);await manager.locator("#pdf-attachments-input").setInputFiles(resolve(scan));await p.waitForFunction(()=>document.querySelectorAll("#pdf-attachments-list li").length===1&&!document.querySelector("#pdf-attachments-add").disabled);
 const scanName=await manager.locator("#pdf-attachments-list strong").innerText();await manager.locator("#pdf-attachment-manager-close").click();
 const sourceHash=createHash("sha256").update(await readFile(scan)).digest("hex"),before=await snapshot(p);assert.equal(before.attachments[0].sha256,sourceHash);
 await p.evaluate(()=>{localStorage.setItem("unrelated:safe","untouched");localStorage.setItem("cvcc-standalone:v1:/standalone/:theme","dark");});
 const dialog=await open(p,sourceBackup);await apply(p,dialog);
 const combined=await snapshot(p);assert.equal(combined.dossiers.length,3);assert.equal(combined.attachments.length,4);assert.equal(combined.active,before.active);
 assert.deepEqual(await check(p,"Lokales Dossier C"),[scanName+" anhängen"]);
 assert.deepEqual(await check(p,"Firma A"),["Zeugnis.pdf anhängen","Firma A Bericht.pdf anhängen"]);
 assert.deepEqual(await check(p,"Firma B"),["Firma B Bericht.pdf anhängen","Zeugnis.pdf anhängen"]);
 assert.equal(await p.evaluate(()=>localStorage.getItem("unrelated:safe")), "untouched");
 assert.equal(await p.evaluate(()=>localStorage.getItem("cvcc-standalone:v1:/standalone/:theme")),"dark");
 await p.locator("#home-device-backup").click();const transfer=p.locator("#device-backup-dialog");
 const pending=p.waitForEvent("download",{timeout:120000});await transfer.locator("#device-backup-save").click();const download=await pending,backup=join(out,"large-complete.zip");
 await download.saveAs(backup);await transfer.getByText(/Sicherung erstellt:/).waitFor();
 const originalBytes=(await stat(scan)).size,archiveBytes=(await stat(backup)).size;assert.ok(originalBytes>20*1024*1024&&archiveBytes>originalBytes);
 const {c:cc,p:q}=await oldHostContext(targetUrl);await apply(q,await open(q,backup));
 const restored=await snapshot(q);const source=await snapshot(p);assert.deepEqual(restored,source);
 const actual=await q.evaluate(async id=>{
   const {openPdfAttachmentLibrary}=await import(new URL("./pdf-attachment-library.mjs",location.href)),store=await openPdfAttachmentLibrary("cvcc-standalone:v1:"+new URL("./",location.href).pathname);
   const bytes=await store.read(id);return [...new Uint8Array(await crypto.subtle.digest("SHA-256",bytes))].map(b=>b.toString(16).padStart(2,"0")).join("");
 },source.attachments.find(a=>a.name===scanName).id);
 assert.equal(actual,sourceHash);
 // A suspended HTTP tab (no Web Locks) cannot resume writes after another
 // tab has claimed its stale journal and finished rollback.
 const suspended=await cc.newPage();await suspended.goto(targetUrl);await saved(suspended);
 const restoration=suspended.evaluate(async ()=>{
   const m=await import(new URL("./device-backup.mjs",location.href)),key="cvcc-standalone:v1:"+new URL("./",location.href).pathname;
   const current=await m.captureDeviceSnapshot(key),empty={dossiers:[],photos:[],attachments:[],selections:[],active:null,settings:{theme:null,autoSortExperience:null,panelWidth:null},legacy:null};
   const signature=m.snapshotSignature(current);
   const nativeInterval=globalThis.setInterval;globalThis.setInterval=()=>0; // simulate suspended heartbeat
   try{
     await m.restoreDeviceBackup(key,empty,"replace",signature,{failureHook:stage=>{
       if(stage!=="dossiers")return;
       const marker=JSON.parse(localStorage.getItem(key+":device-import"));marker.at=Date.now()-20000;localStorage.setItem(key+":device-import",JSON.stringify(marker));
       return new Promise(resolve=>{globalThis.qaResumeTransfer=resolve;});
     }});
     return "unexpected success";
   }catch(e){return e.message;}finally{globalThis.setInterval=nativeInterval;}
 });
 await suspended.waitForFunction(()=>typeof globalThis.qaResumeTransfer==="function");
 const recovering=await cc.newPage();await recovering.addInitScript(()=>{Object.defineProperty(navigator,"locks",{value:undefined,configurable:true});});
 await recovering.goto(targetUrl);await saved(recovering);assert.deepEqual(await snapshot(recovering),restored);
 await suspended.evaluate(()=>globalThis.qaResumeTransfer());assert.match(await restoration,/anderer Tab.*übernommen/);
 assert.deepEqual(await snapshot(recovering),restored);await recovering.close();await suspended.close();
 const result={staleLeaseOwnerFenced:true,webLocks:false,existingDossierAndImportedSelectionsIsolated:true,unrelatedLocalStorageAndStableNamespaceUntouched:true,originalScanBytes:originalBytes,completeZIPBytes:archiveBytes,sha256:sourceHash,restoredOriginalHash:actual,allRecordsEqual:true};
 // Simulate a browser in which only PDF IndexedDB is denied. The temporary
 // file library cannot silently claim it has safely exported complete data.
 const bad=await browser.newContext({viewport:{width:390,height:844}});
 await bad.addInitScript(()=>{const original=IDBFactory.prototype.open;IDBFactory.prototype.open=function(name,...args){if(name.endsWith(":pdf-attachments"))throw new DOMException("QA storage denied","SecurityError");return original.call(this,name,...args);};});
 const b=await bad.newPage();await b.goto(url);await saved(b);await b.locator("#home-attachments").click();await b.locator("#pdf-attachment-manager-dialog").waitFor();
 await b.locator("#pdf-attachment-manager-close").click();await b.locator("#home-device-backup").click();await b.locator("#device-backup-save").click();await b.locator("#device-backup-status[data-error]").getByText(/vorübergehend/).waitFor();
 result.temporaryLibraryExplicitFailure=true;
 await writeFile(join(out,"result.json"),JSON.stringify(result,null,2));console.log(JSON.stringify(result));
 await c.close();await cc.close();await bad.close();
}finally{await browser.close();}
