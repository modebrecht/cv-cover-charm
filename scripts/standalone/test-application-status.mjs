import {clickHomeLibrary,clickSaveDraft} from "./editor-action-paths.mjs";
import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve} from "node:path";
import {mkdir} from "node:fs/promises";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
const [url,out]=process.argv.slice(2);
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
const flush=p=>p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");
async function openLibrary(p){
 if(await p.locator("#editor-menu").isVisible()){
  await clickHomeLibrary(p);
 }else await p.locator("#home-library").click();
 await p.locator("#dossier-library-dialog").waitFor();
}
async function state(p){
 return p.evaluate(async()=>{
  const {openDossierStore}=await import(new URL("./local-dossiers.mjs",location.href).href);
  const s=await openDossierStore("cvcc-standalone:v1:"+new URL("./",location.href).pathname);
  const list=await s.list(),active=await s.readActive();
  const histories=await Promise.all(list.map(x=>s.listHistory(x.id,"cover")));
  s.close();return {list,active:active?.id,histories};
 });
}
const row=(p,id)=>p.locator(`[data-dossier-id="${id}"]`);
const download=async(p,sel)=>{
 const event=p.waitForEvent("download");if(sel==="#download")await clickSaveDraft(p);else await p.locator(sel).click();
 const file=await event;const chunks=[];for await(const c of await file.createReadStream())chunks.push(c);
 return Buffer.concat(chunks);
};
try{
 for(const width of [390,1280]){
  const p=await browser.newPage({viewport:{width,height:850},hasTouch:width===390});
  p.setDefaultTimeout(15000);
  const errors=[],outside=[];p.on("pageerror",e=>errors.push(e.message));
  p.on("request",r=>{if(!r.url().startsWith(url)&&!/^(blob|data):/.test(r.url()))outside.push(r.url())});
  await p.goto(url);await flush(p);
  const fixture=modernQaFixture(),second=structuredClone(fixture);
  fixture.cover.data.lehrbetrieb="Firma A";second.cover.data.lehrbetrieb="Firma B";
  const json=(name,project)=>({name,mimeType:"application/json",buffer:Buffer.from(JSON.stringify(project))});
  await p.locator("#load").setInputFiles([json("Firma A.json",fixture),json("Firma B.json",second)]);
  await p.locator("#dossier-library-dialog").waitFor();
  await p.locator("#library-status").getByText("2 Dossiers hinzugefügt.",{exact:false}).waitFor();
  let s=await state(p);
  const a=s.list.find(x=>x.title.includes("Firma A")).id,b=s.list.find(x=>x.title.includes("Firma B")).id;
  const before=s.histories;
  for(const id of [a,b]){
   assert.equal(await row(p,id).locator(".library-pencil").getAttribute("aria-expanded"),"false");
   assert.equal(await row(p,id).locator("select").isVisible(),false);
   assert.equal(await row(p,id).getByRole("button",{name:"Kopie"}).count(),0);
   assert.equal(await row(p,id).locator(".library-status-readonly").innerText(),"Entwurf");
   assert.match(await row(p,id).locator("small").innerText(),/^(Aktiv|Zuletzt bearbeitet) · .*\d{1,2}:\d{2}/);
  }
  await row(p,a).locator(".library-pencil").click();
  await row(p,a).getByRole("button",{name:"Kopie"}).waitFor();
  assert.equal(await row(p,a).locator(".library-pencil").getAttribute("aria-expanded"),"true");
  assert.equal(await row(p,a).locator(".library-status-readonly").isVisible(),false);
  assert.equal(await row(p,b).locator("select").isVisible(),false);
  assert.equal((await state(p)).active,s.active);
  await row(p,a).locator("select").selectOption("sent");await p.getByText("Bewerbungsstatus gespeichert.",{exact:true}).waitFor();
  await row(p,a).locator(".library-pencil").click();
  assert.equal(await row(p,a).locator("select").isVisible(),false);
  assert.equal(await row(p,a).locator(".library-status-readonly").innerText(),"Versendet");
  await row(p,b).locator(".library-pencil").click();
  await row(p,b).locator("select").selectOption("custom-edit");
  const custom=row(p,b).getByRole("textbox",{name:/Eigener Bewerbungsstatus/});
  await custom.fill("Schnuppertag vereinbart");
  await row(p,b).getByRole("button",{name:"Speichern",exact:true}).click();
  await row(p,b).locator("select[data-status=custom]").waitFor();
  if(out){await mkdir(out,{recursive:true});await p.screenshot({path:out+"/application-status-edit-"+width+".png",animations:"disabled"});}
  await row(p,b).locator(".library-pencil").click();
  assert.equal(await row(p,b).locator(".library-status-readonly").innerText(),"Schnuppertag vereinbart");
  assert.equal(await row(p,b).locator("select").isVisible(),false);
  s=await state(p);
  assert.equal(s.list.find(x=>x.id===a).applicationStatus.code,"sent");
  assert.equal(s.list.find(x=>x.id===b).applicationStatus.label,"Schnuppertag vereinbart");
  assert.deepEqual(s.histories,before);
  if(out){await mkdir(out,{recursive:true});await p.screenshot({path:out+"/application-status-"+width+".png",animations:"disabled"});}
  await p.reload();await flush(p);await openLibrary(p);
  assert.equal(await row(p,a).locator(".library-status-readonly").innerText(),"Versendet");
  assert.equal(await row(p,a).locator(".library-pencil").getAttribute("aria-expanded"),"false");
  await row(p,a).locator(".library-pencil").click();
  assert.equal(await row(p,a).locator("select").inputValue(),"sent");
  await row(p,a).locator(".library-pencil").click();
  await row(p,b).locator(".library-pencil").click();
  assert.equal(await row(p,b).locator("select").inputValue(),"custom");
  await row(p,b).locator(".library-pencil").click();
  const active=s.active===a?a:b;
  await row(p,active).getByRole("button",{name:/^Weiterbearbeiten:/}).click();
  await p.locator("#cover-vorname").waitFor({state:"attached"});
  const group=p.locator("#cover-vorname").locator("xpath=ancestor::details[1]");
  if(!(await group.evaluate(e=>e.open)))await group.locator("summary").click();
  await p.locator("#cover-vorname").fill("Geändert");await flush(p);
  await p.locator("#editor-menu").click();
  const single=JSON.parse((await download(p,"#download")).toString());
  assert.equal(single.applicationStatus.code,active===a?"sent":"custom");
  await p.keyboard.press("Escape");
  await openLibrary(p);
  const zip=await download(p,"#library-backup");
  await row(p,b).locator(".library-pencil").click();
  await row(p,b).getByRole("button",{name:"Kopie"}).click();
  await p.getByText("Firma B (Kopie)",{exact:false}).waitFor();
  s=await state(p);assert.equal(s.list.find(x=>x.title.includes("(Kopie)")).applicationStatus.code,"draft");
  const other=await browser.newPage({viewport:{width,height:850}});
  await other.goto(url);await flush(other);
  await other.locator("#load").setInputFiles({name:"backup.zip",mimeType:"application/zip",buffer:zip});
  await other.locator("#dossier-library-dialog").waitFor();
  const restored=await state(other);
  assert.equal(restored.list.find(x=>x.title.includes("Firma A")).applicationStatus.code,"sent");
  assert.equal(restored.list.find(x=>x.title.includes("Firma B")).applicationStatus.label,"Schnuppertag vereinbart");
  assert.deepEqual(errors,[]);assert.deepEqual(outside,[]);
  console.log(JSON.stringify({width,collapsedReadOnly:true,pencilToggle:true,status:true,custom:true,reload:true,documentHistoryUnchanged:true,activeDocumentEdit:true,json:true,zipRestore:true,copyDraft:true,noExternalRequests:true}));
  await other.close();await p.close();
 }
}finally{await browser.close()}
