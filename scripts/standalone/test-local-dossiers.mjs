import {clickHomeLibrary,clickSaveDraft} from "./editor-action-paths.mjs";
import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve} from "node:path";
import {mkdir} from "node:fs/promises";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
import {writeZipEntries} from "../../standalone/zip.mjs";
import {savedDossier} from "./persisted-dossier.mjs";
const [url,out]=process.argv.slice(2);
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
const info=async page=>page.evaluate(async()=>{
 const key="cvcc-standalone:v1:"+new URL("./",location.href).pathname;
 const {openDossierStore,databaseName}=await import(new URL("./local-dossiers.mjs",location.href).href);
 const s=await openDossierStore(key);
 const list=await s.list(),active=await s.readActive();s.close();
 const db=await new Promise((ok,no)=>{const r=indexedDB.open(databaseName(key));r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
 const tx=db.transaction(["dossiers","photos"],"readonly");
 const get=r=>new Promise(ok=>r.onsuccess=()=>ok(r.result));
 const [records,photos]=await Promise.all([get(tx.objectStore("dossiers").getAll()),get(tx.objectStore("photos").getAll())]);
 db.close();
 return {list,active:active?.id,records:records.map(r=>({id:r.id,refs:r.photoRefs,cover:r.model.cover?.data?.foto,cv:r.model.cv?.data?.person?.foto})),photos:photos.map(p=>({id:p.id,size:p.blob?.size??p.bytes?.byteLength,type:p.blob?.type??p.type})),legacy:localStorage.getItem(key)};
});
const flush=p=>p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");
async function select(p,part){
 if(await p.locator("#work-area").getAttribute("data-editor-part")===part)return;
 if(await p.locator("#editor-menu").isVisible()){
  await p.locator("#editor-menu").click();await p.locator(`[data-editor-open="${part}"]`).click();
 }else await p.locator(`[data-open-part="${part}"]`).click();
}
async function openLibrary(p){
 if(await p.locator("#editor-menu").isVisible()){
  await clickHomeLibrary(p);
 }else await p.locator("#home-library").click();
 await p.locator("#dossier-library-dialog").waitFor();
}
try{
 for(const width of [390,1280]){
  const p=await browser.newPage({viewport:{width,height:850},hasTouch:width===390});
  p.setDefaultTimeout(15000);
  const errors=[],outside=[];p.on("pageerror",e=>errors.push(e.message));
  p.on("request",r=>{if(!r.url().startsWith(url)&&!/^(blob|data):/.test(r.url()))outside.push(r.url())});
  // Generate a real synthetic portrait, seed the exact legacy key before first app load.
  await p.goto("about:blank");
  const photo=await p.evaluate(()=>{const c=document.createElement("canvas");c.width=60;c.height=80;const ctx=c.getContext("2d");ctx.fillStyle="#c06";ctx.fillRect(0,0,60,80);return c.toDataURL("image/jpeg",.88)});
  const fixture=modernQaFixture();fixture.cover.data.vorname="Alt";fixture.cover.data.foto=photo;fixture.cv.data.person.foto=photo;
  await p.addInitScript(f=>{const k="cvcc-standalone:v1:"+new URL("./",location.href).pathname;try{if(!localStorage.getItem(k+":indexeddb")&&!localStorage.getItem(k))localStorage.setItem(k,JSON.stringify(f));}catch{}},fixture);
  await p.goto(url);await flush(p);
  await p.locator("#cover-vorname").waitFor({state:"attached"});
  assert.equal(await p.locator("#cover-vorname").inputValue(),"Alt");
  let state=await info(p);assert.equal(state.list.length,1);assert.equal(state.photos.length,1);
  assert.equal(state.records[0].cover,null);assert.equal(state.records[0].cv,null);
  assert.equal((await savedDossier(p)).cover.data.foto,photo);
  const original=state.active;
  assert.equal(JSON.parse(state.legacy).cover.data.foto,photo);
  await p.reload();await flush(p);assert.equal((await info(p)).list.length,1);
  await p.locator("#home-new").click();await p.locator("#new-dossier-confirm").click();
  await p.waitForFunction(()=>document.querySelector("#cover-vorname")?.value==="");
  await flush(p);state=await info(p);assert.equal(state.list.length,2);assert.equal(state.photos.length,1);
  const second=state.active;assert.notEqual(second,original);
  let current=await savedDossier(p);assert.equal(current.cover.data.foto,photo);assert.equal(current.cv.data.person.foto,photo);
  assert.equal(current.cover.data.vorname,"");
  const group=p.locator("#cover-vorname").locator("xpath=ancestor::details[1]");
  if(!(await group.evaluate(e=>e.open)))await group.locator("summary").click();
  await p.locator("#cover-vorname").fill("Neu");await flush(p);
  await openLibrary(p);
  const oldRow=p.locator(`[data-dossier-id="${original}"]`);
  await oldRow.getByRole("button",{name:/^Öffnen:/}).click();
  await p.waitForFunction(()=>document.querySelector("#cover-vorname")?.value==="Alt");
  await openLibrary(p);const newRow=p.locator(`[data-dossier-id="${second}"]`);
  await newRow.locator(".library-pencil").click();
  await newRow.getByRole("button",{name:"Name ändern"}).click();
  await newRow.getByRole("textbox",{name:"Dossiername"}).fill("Meine Bewerbung 2");
  await newRow.getByRole("button",{name:"Speichern",exact:true}).click();
  await newRow.getByText("Meine Bewerbung 2",{exact:true}).waitFor();
  await newRow.getByRole("button",{name:/^Öffnen:/}).click();
  await p.waitForFunction(()=>document.querySelector("#cover-vorname")?.value==="Neu");
  // Remove from CV and replace cover image; only the active dossier changes.
  await select(p,"cv");
  const photoGroup=p.locator("#cv-photo").locator("xpath=ancestor::details[1]");
  if(!(await photoGroup.evaluate(e=>e.open)))await photoGroup.locator("summary").click();
  await p.locator("#cv-photo").locator("..").getByRole("button",{name:"Foto entfernen"}).click();await flush(p);
  await select(p,"cover");
  const replacement=await p.evaluate(()=>{const c=document.createElement("canvas");c.width=70;c.height=90;const ctx=c.getContext("2d");ctx.fillStyle="#0c6";ctx.fillRect(0,0,70,90);return c.toDataURL("image/png").split(",")[1]});
  await p.locator("#cover-photo").setInputFiles({name:"photo.png",mimeType:"image/png",buffer:Buffer.from(replacement,"base64")});
  await p.waitForFunction(old=>{const v=document.querySelector('#preview [data-document="cover"] img')?.getAttribute("src");return v&&v!==old},photo);
  await flush(p);state=await info(p);assert.equal(state.photos.length,2);assert.equal(state.list.length,2);
  current=await savedDossier(p);assert.notEqual(current.cover.data.foto,photo);assert.equal(current.cv.data.person.foto,null);
  // JSON download is unchanged: no internal reference IDs, complete portrait.
  await p.locator("#editor-menu").click();
  const dl=p.waitForEvent("download");await clickSaveDraft(p);const file=await dl;
  const stream=await file.createReadStream();const chunks=[];for await(const c of stream)chunks.push(c);
  const exported=JSON.parse(Buffer.concat(chunks).toString());assert.equal(exported.cover.data.foto,current.cover.data.foto);
  assert.equal(exported.cv.data.person.foto,null);assert.equal(exported.kind,fixture.kind);
  await p.keyboard.press("Escape");
  // Import creates a third, independent dossier, and the existing photo is deduplicated.
  const thirdFixture=structuredClone(fixture);thirdFixture.cover.data.vorname="Mira";thirdFixture.cover.data.nachname="Muster";thirdFixture.cover.data.lehrbetrieb="Testwerk AG";
  thirdFixture.cv.data.person.vorname="Mira";thirdFixture.cv.data.person.nachname="Muster";
  await p.locator("#load").setInputFiles({name:"third.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(thirdFixture))});
  await p.waitForFunction(()=>document.querySelector("#cover-vorname")?.value==="Mira");await flush(p);
  state=await info(p);assert.equal(state.list.length,3);assert.equal(state.photos.length,2);
  const third=state.active;assert.notEqual(third,original);assert.notEqual(third,second);
  // Deleting the second releases only its now-unreferenced portrait.
  await openLibrary(p);await p.locator(`[data-dossier-id="${second}"]`).locator(".library-pencil").click();await p.locator(`[data-dossier-id="${second}"]`).getByRole("button",{name:"Löschen"}).click();
  await p.locator("#delete-dossier-confirm").click();
  await p.locator(`[data-dossier-id="${second}"]`).waitFor({state:"detached"});
  assert.equal((await info(p)).photos.length,1);
  if(out){await mkdir(out,{recursive:true});await p.mouse.move(1,1);await p.screenshot({path:out+"/library-"+width+".png",animations:"disabled"});}
  // Bulk backup of ordinary JSONs and reimport into a separate browser profile.
  const archiveDownload=p.waitForEvent("download");
  await p.locator("#library-backup").click();const archive=await archiveDownload;
  const chunks2=[];for await(const b of await archive.createReadStream())chunks2.push(b);const zip=Buffer.concat(chunks2);
  assert.equal(zip.subarray(0,4).toString("hex"),"504b0304");
  const other=await browser.newPage({viewport:{width,height:850}});await other.goto(url);await flush(other);
  await other.locator("#load").setInputFiles({name:"backup.zip",mimeType:"application/zip",buffer:zip});
  await other.locator("#dossier-library-dialog").waitFor();
  let restored=await info(other);assert.equal(restored.list.length,2);assert.equal(restored.photos.length,1);assert.equal(restored.legacy,null);
  assert.equal((await savedDossier(other)).cover.data.foto,photo);
  // Mixed valid/invalid batch must not add anything.
  await other.locator("#load").setInputFiles([{name:"valid.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(fixture))},{name:"broken.json",mimeType:"application/json",buffer:Buffer.from("not json")}]);
  await other.locator("#library-status").getByText(/Datei ist beschädigt/).waitFor();
  assert.equal((await info(other)).list.length,2);
  await other.locator("#load").setInputFiles([{name:"A.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(fixture))},{name:"B.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(fixture))}]);
  await other.locator("#library-status").getByText("2 Dossiers hinzugefügt.",{exact:false}).waitFor();
  restored=await info(other);assert.equal(restored.list.length,4);assert.equal(restored.photos.length,1);
  await other.locator("#library-close").click();
  // Corrupt JSON and an unrelated but structurally valid ZIP each produce a
  // clear modal; the existing four dossiers remain unchanged.
  await other.locator("#load").setInputFiles({name:"kaputt.json",mimeType:"application/json",buffer:Buffer.from("{")});
  const error=other.locator("#import-error-dialog");await error.waitFor();
  assert.match(await error.innerText(),/kaputt.json/);assert.match(await error.innerText(),/nicht verändert/);
  await error.getByRole("button",{name:"OK",exact:true}).click();
  const unrelated=Buffer.from(writeZipEntries([{name:"hello.txt",bytes:new TextEncoder().encode("not CVCC")}]));
  await other.locator("#load").setInputFiles({name:"fremd.zip",mimeType:"application/zip",buffer:unrelated});
  await error.waitFor();assert.match(await error.innerText(),/fremd.zip/);assert.match(await error.innerText(),/nicht verändert/);
  assert.equal((await info(other)).list.length,4);
  await error.getByRole("button",{name:"OK",exact:true}).click();
  await other.close();
  await p.locator("#library-close").click();await p.reload();await flush(p);
  assert.equal((await info(p)).list.length,2);assert.equal((await savedDossier(p)).cover.data.foto,photo);
  assert.deepEqual(errors,[]);assert.deepEqual(outside,[]);
  console.log(JSON.stringify({width,legacyMigrated:true,newRetainsPhoto:true,independentPhotoChanges:true,dedup:true,importThird:true,deleteGarbageCollection:true,reload:true,jsonCompatible:true,zipRoundtrip:true,multiJson:true,invalidBatchAtomic:true,corruptJsonAndUnrelatedZip:true,noExternalRequests:true}));
  await p.close();
 }
}finally{await browser.close()}
