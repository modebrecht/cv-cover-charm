import {clickHomeLibrary} from "./editor-action-paths.mjs";
import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve} from "node:path";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
import {writeZipEntries} from "../../standalone/zip.mjs";
import {savedDossier} from "./persisted-dossier.mjs";
const [url]=process.argv.slice(2);
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
const saved=p=>p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");
const state=p=>p.evaluate(async()=>{
 const {openDossierStore}=await import(new URL("./local-dossiers.mjs",location.href).href);
 const s=await openDossierStore("cvcc-standalone:v1:"+new URL("./",location.href).pathname);
 try{const list=await s.list(),active=await s.readActive();return {list,active:active?.id,project:active?.project};}finally{s.close();}
});
const input=(name,project)=>({name,mimeType:"application/json",buffer:Buffer.from(JSON.stringify(project))});
try{
 for(const width of [390,1280]){
  const p=await browser.newPage({viewport:{width,height:850},hasTouch:width===390});
  const errors=[];p.on("pageerror",e=>errors.push(e.message));
  const good=modernQaFixture(),bad=structuredClone(good);
  bad.cv.data.schule="defekt";
  const badSettings=structuredClone(good);badSettings.chrome.sync="falsch";
  await p.goto(url);await saved(p);
  await p.locator("#load").setInputFiles(input("gut.json",good));await p.locator("#cover-vorname").waitFor({state:"attached"});await saved(p);
  const before=await state(p);
  const dialog=p.locator("#import-error-dialog");const verify=async re=>{
   await dialog.waitFor();assert.match(await dialog.innerText(),re);assert.match(await dialog.innerText(),/nicht verändert/);
   assert.deepEqual(await state(p),before);await p.locator("#import-error-close").click();
  };
  await p.locator("#load").setInputFiles(input("kaputt.json",bad));await verify(/kaputt\.json.*Lebenslauf/s);
  await p.locator("#load").setInputFiles(input("falsche-einstellungen.json",badSettings));await verify(/Gestaltungseinstellungen.*ungültig/s);
  await p.locator("#load").setInputFiles([input("gültig.json",good),input("kaputt.json",bad)]);await verify(/Kaputt|kaputt\.json.*Lebenslauf/s);
  const zip=Buffer.from(writeZipEntries([{name:"Gut.json",bytes:new TextEncoder().encode(JSON.stringify(good))},{name:"Kaputt.json",bytes:new TextEncoder().encode(JSON.stringify(bad))}]));
  await p.locator("#load").setInputFiles({name:"gemischt.zip",mimeType:"application/zip",buffer:zip});await verify(/Kaputt\.json.*Lebenslauf/s);
  // Simulate an already-persisted record from the earlier shallow-validation build.
  const brokenId=await p.evaluate(async f=>{
   const {openDossierStore,newDossierId}=await import(new URL("./local-dossiers.mjs",location.href).href);
   const s=await openDossierStore("cvcc-standalone:v1:"+new URL("./",location.href).pathname);
   try{const id=newDossierId();await s.save(id,f,0,{select:true});await s.rename(id,"Alter beschädigter Stand");return id;}finally{s.close();}
  },bad);
  await p.evaluate(()=>location.hash="#lebenslauf");await p.reload();await saved(p);
  await p.locator("#dossier-storage-recovery").waitFor();assert.equal(await p.locator("#editor-menu").isVisible(),false);
  assert.match(await p.locator("#dossier-storage-note").textContent(),/Lebenslauf.*beschädigte Daten/);
  let after=await state(p);assert.equal(after.active,brokenId);assert.equal(after.list.length,2);assert.equal(after.project.cv.data.schule,"defekt");
  const dl=p.waitForEvent("download");await p.locator("#recovery-save").click();const file=await dl;
  const chunks=[];for await(const c of await file.createReadStream())chunks.push(c);
  const raw=JSON.parse(Buffer.concat(chunks).toString());assert.equal(raw.cv.data.schule,"defekt");
  await p.locator("#recovery-retry").click();await p.locator("#dossier-storage-recovery").waitFor();await saved(p);
  assert.equal((await state(p)).active,brokenId);
  // Other good dossier stays available; an invalid selection never changes it.
  await p.locator("#home-library").click();await p.locator("#dossier-library-dialog").waitFor();
  await p.locator(`[data-dossier-id="${before.active}"] .library-open`).click();await saved(p);
  await p.waitForFunction(()=>document.querySelector("#cover-vorname")?.value==="Lea");
  assert.equal(await p.locator("#dossier-storage-recovery").isVisible(),false);
  const goodActive=await state(p);assert.equal(goodActive.active,before.active);
  await clickHomeLibrary(p);
  await p.locator(`[data-dossier-id="${brokenId}"] .library-open`).click();
  await p.locator("#library-status").getByText(/beschädigte Daten/).waitFor();
  assert.deepEqual(await state(p),goodActive);
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({width,invalidNestedSingle:true,invalidSettings:true,multiAndZipAtomic:true,oldCorruptRecordPreserved:true,recoveryBackup:true,retry:true,validSiblingAccessible:true,invalidSelectionAtomic:true}));
  await p.close();
 }
 const p=await browser.newPage();
 await p.addInitScript(()=>{const k="cvcc-standalone:v1:"+new URL("./",location.href).pathname;localStorage.setItem(k,"{unlesbarer älterer Stand");});
 await p.goto(url);await p.locator("#dossier-storage-recovery").waitFor();
 const dl=p.waitForEvent("download");await p.locator("#recovery-save").click();const file=await dl;
 const chunks=[];for await(const b of await file.createReadStream())chunks.push(b);
 assert.equal(Buffer.concat(chunks).toString(),"{unlesbarer älterer Stand");
 const legacy=await p.evaluate(()=>{const k="cvcc-standalone:v1:"+new URL("./",location.href).pathname;return {raw:localStorage.getItem(k),migrated:localStorage.getItem(k+":indexeddb")};});
 assert.deepEqual(legacy,{raw:"{unlesbarer älterer Stand",migrated:null});
 await p.close();console.log("PASS: unrecoverable legacy JSON exported byte-for-byte, no migration marker or replacement.");
}finally{await browser.close()}
