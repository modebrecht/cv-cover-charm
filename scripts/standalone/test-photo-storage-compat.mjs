import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve} from "node:path";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
import {savedDossier} from "./persisted-dossier.mjs";
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href),browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
try{
 const ctx=await browser.newContext(),p=await ctx.newPage(),q=await ctx.newPage();await p.goto(process.argv[2]);await p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");
 const generate=async(color)=>p.evaluate(color=>{const c=document.createElement("canvas");c.width=60;c.height=80;const x=c.getContext("2d");x.fillStyle=color;x.fillRect(0,0,60,80);return c.toDataURL("image/jpeg",.9)},color);
 const a=modernQaFixture(),b=structuredClone(a);a.cover.data.vorname="Altes Blob";b.cover.data.vorname="Neue Bytes";
 a.cover.data.foto=a.cv.data.person.foto=await generate("#123456");b.cover.data.foto=b.cv.data.person.foto=await generate("#654321");
 const importFile=(page,data)=>page.locator("#load").setInputFiles({name:"photo.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(data))});
 await importFile(p,a);await p.waitForFunction(()=>document.querySelector("#cover-vorname")?.value==="Altes Blob");
 // Same origin, fresh store instance: emulate the exact WebKit error
 // found in a real WPE browser for Blob persistence (not a UA check).
 await q.addInitScript(()=>{const original=IDBObjectStore.prototype.add;IDBObjectStore.prototype.add=function(obj,...args){if(this.name==="photos"&&obj?.blob instanceof Blob)throw new DOMException("Blob storage unavailable","UnknownError");return original.call(this,obj,...args);};});
 await q.goto(process.argv[2]);await q.waitForFunction(()=>document.querySelector("#cover-vorname")?.value==="Altes Blob");
 await importFile(q,b);await q.waitForFunction(()=>document.querySelector("#cover-vorname")?.value==="Neue Bytes");
 assert.equal((await savedDossier(q)).cover.data.foto,b.cover.data.foto);
 await importFile(q,b);await q.waitForFunction(()=>document.querySelector("#dossier-count").textContent==="3");
 const stored=await q.evaluate(async()=>{
  const key="cvcc-standalone:v1:"+new URL("./",location.href).pathname;const {openDossierStore,databaseName}=await import(new URL("./local-dossiers.mjs",location.href).href);const s=await openDossierStore(key);
  try{
   const list=await s.list(),records=await Promise.all(list.map(x=>s.read(x.id)));const db=await new Promise((ok,no)=>{const req=indexedDB.open(databaseName(key));req.onsuccess=()=>ok(req.result);req.onerror=()=>no(req.error)});
   const pics=await new Promise(ok=>{const req=db.transaction("photos","readonly").objectStore("photos").getAll();req.onsuccess=()=>ok(req.result)});db.close();
   return {records:records.map(r=>({name:r.project.cover.data.vorname,cover:r.project.cover.data.foto,cv:r.project.cv.data.person.foto})),pics:pics.map(z=>({id:z.id,blob:!!z.blob,bytes:!!z.bytes,size:z.blob?.size??z.bytes?.byteLength,type:z.blob?.type??z.type}))};
  }finally{s.close();}
 });
 assert.equal(stored.records.length,3);assert.equal(stored.pics.length,2);assert.equal(stored.pics.filter(p=>p.blob).length,1);assert.equal(stored.pics.filter(p=>p.bytes).length,1);
 assert.ok(stored.pics.every(p=>!p.id.startsWith("cvcc-probe:")&&p.size>0&&p.type==="image/jpeg"));
 for(const r of stored.records){const expected=r.name==="Altes Blob"?a.cover.data.foto:b.cover.data.foto;assert.equal(r.cover,expected);assert.equal(r.cv,expected);}
 await q.reload();await q.waitForFunction(()=>document.querySelector("#cover-vorname")?.value==="Neue Bytes");assert.equal((await savedDossier(q)).cover.data.foto,b.cover.data.foto);
 console.log("Mixed old Blob/new binary records, dedupe, both slots, reload and no probe residue passed");await ctx.close();
}finally{await browser.close()}
