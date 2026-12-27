import {clickSaveDraft} from "./editor-action-paths.mjs";
import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve} from "node:path";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
import {savedDossier} from "./persisted-dossier.mjs";
const [url]=process.argv.slice(2);
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
try{
 const context=await browser.newContext();
 const a=await context.newPage(),b=await context.newPage();
 await a.goto(url);
 await a.locator("#home-new").click();await a.locator("#cover-vorname").waitFor({state:"attached"});
 await a.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");
 const first=await a.evaluate(async()=>{
  const k="cvcc-standalone:v1:"+new URL("./",location.href).pathname;const {openDossierStore}=await import(new URL("./local-dossiers.mjs",location.href));
  const s=await openDossierStore(k);try{return await s.readActive()}finally{s.close()}
 });
 assert.ok(first.id);
 // Competing tab loads same dossier, then commits an independent change.
 await b.goto(url);await b.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");
 await b.locator('[data-open-part="cover"]').click();
 const field=b.locator("#cover-vorname"),group=field.locator("xpath=ancestor::details[1]");
 if(!(await group.evaluate(e=>e.open)))await group.locator("summary").click();
 await field.fill("Anderer Tab");await b.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");
 const fieldA=a.locator("#cover-vorname"),groupA=fieldA.locator("xpath=ancestor::details[1]");
 if(!(await groupA.evaluate(e=>e.open)))await groupA.locator("summary").click();
 await fieldA.fill("Nicht überschreiben");await a.waitForFunction(()=>document.body.dataset.dossierSaveState==="error");
 assert.equal((await savedDossier(b)).cover.data.vorname,"Anderer Tab");
 assert.equal(await fieldA.inputValue(),"Nicht überschreiben");
 await a.locator("#editor-menu").click();assert.equal(await a.locator("#download").isEnabled(),true);
 const download=a.waitForEvent("download");await clickSaveDraft(a);
 const stream=await (await download).createReadStream();const chunks=[];for await(const c of stream)chunks.push(c);
 assert.equal(JSON.parse(Buffer.concat(chunks).toString()).cover.data.vorname,"Nicht überschreiben");
 await context.close();
 // Legacy-only fallback still opens an old draft (no destructive migration).
 const p=await browser.newPage();
 const fixture=modernQaFixture();fixture.cover.data.vorname="Altdossier";
 await p.addInitScript(f=>{
  const k="cvcc-standalone:v1:"+new URL("./",location.href).pathname;
  localStorage.setItem(k,JSON.stringify(f));
  Object.defineProperty(window,"indexedDB",{value:undefined,configurable:true});
 },fixture);
 await p.goto(url);await p.locator("#cover-vorname").waitFor({state:"attached"});
 assert.equal(await p.locator("#cover-vorname").inputValue(),"Altdossier");
 assert.equal(await p.locator("#home-library").isDisabled(),true);
 assert.match(await p.locator("#dossier-storage-note").textContent(),/nicht verfügbar/);
 await p.locator('[data-open-part="cover"]').click();
 const f=p.locator("#cover-vorname"),g=f.locator("xpath=ancestor::details[1]");if(!(await g.evaluate(e=>e.open)))await g.locator("summary").click();
 await f.fill("Weiter nutzbar");
 assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem("cvcc-standalone:v1:"+new URL("./",location.href).pathname)).cover.data.vorname),"Weiter nutzbar");
 await p.close();
 // Failed save keeps the durable record unchanged and the working copy exportable.
 const q=await browser.newPage();await q.goto(url);await q.locator("#home-new").click();await q.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");
 const qf=q.locator("#cover-vorname");await qf.waitFor({state:"attached"});const qg=qf.locator("xpath=ancestor::details[1]");if(!(await qg.evaluate(e=>e.open)))await qg.locator("summary").click();
 await qf.fill("Gespeichert");await q.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");
 await q.evaluate(()=>{const put=IDBObjectStore.prototype.put;window.restorePut=()=>IDBObjectStore.prototype.put=put;IDBObjectStore.prototype.put=function(...args){if(this.name==="dossiers")throw new DOMException("Quota test","QuotaExceededError");return put.apply(this,args);}});
 await qf.fill("Nicht gespeichert");await q.waitForFunction(()=>document.body.dataset.dossierSaveState==="error");assert.equal(await qf.inputValue(),"Nicht gespeichert");
 await q.evaluate(()=>window.restorePut());await qf.fill("Erneut gespeichert");await q.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");
 assert.equal((await savedDossier(q)).cover.data.vorname,"Erneut gespeichert");
 console.log("PASS: concurrent tab conflict, unsaved JSON recovery, IndexedDB unavailable fallback, quota error recovery.");
 await q.close();
 // Simulate IndexedDB eviction while an old Local Storage backup remains.
 const r=await browser.newPage();
 await r.addInitScript(f=>{const k="cvcc-standalone:v1:"+new URL("./",location.href).pathname;
   localStorage.setItem(k,JSON.stringify(f));localStorage.setItem(k+":indexeddb","1");
 },fixture);
 await r.goto(url);await r.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");
 assert.match(await r.locator("#dossier-storage-note").textContent(),/ältere lokale Sicherung/);
 assert.equal((await savedDossier(r)).cover.data.vorname,"Altdossier");
 await r.close();
 console.log("PASS: detected missing previous IndexedDB and explicitly identified restored older backup.");
}finally{await browser.close()}
