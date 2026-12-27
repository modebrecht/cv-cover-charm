import {clickHomeLibrary,clickHomeNew} from "./editor-action-paths.mjs";
import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve,join} from "node:path";
import {mkdir} from "node:fs/promises";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
import {savedDossier} from "./persisted-dossier.mjs";
const [url,out]=process.argv.slice(2);
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
const saved=p=>p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");
async function showPart(p,part){
 if(await p.locator("#editor-menu").isVisible()){
  await p.locator("#editor-menu").click();await p.locator(`[data-editor-open="${part}"]`).click();
 }else await p.locator(`[data-open-part="${part}"]`).click();
}
async function fill(p,selector,text){
 const field=p.locator(selector),group=field.locator("xpath=ancestor::details[1]");
 if(await group.count()&&!(await group.evaluate(e=>e.open)))await group.locator("summary").click();
 await field.fill(text);await saved(p);
}
async function history(p){
 const panel=p.locator("#editor-history");assert.equal(await panel.evaluate(e=>e.open),false);
 await panel.locator("summary").click();await p.waitForFunction(()=>document.querySelector("#history-entries p")&&!document.querySelector("#history-entries").textContent.includes("wird geladen"));
 assert.equal(await panel.evaluate(e=>e.open),true);
 assert.equal(await p.locator("dialog[open]").count(),0);
 assert.equal(await p.locator("#editor-menu").getAttribute("aria-expanded"),"false");
 assert.equal(await panel.evaluate(e=>e.closest(".editor-toolbar")!==null),true);
 assert.ok(await p.locator("#history-entries").evaluate(e=>{const r=e.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight;}));
 return panel;
}
try{
 if(out)await mkdir(out,{recursive:true});
 for(const width of [320,390,768,1280]){
  const p=await browser.newPage({viewport:{width,height:850},hasTouch:width<768});
  const errors=[],outside=[];p.on("pageerror",e=>errors.push(e.message));p.on("request",r=>{if(!r.url().startsWith(url)&&!/^(blob|data):/.test(r.url()))outside.push(r.url())});
  const f=modernQaFixture(),original=f.cv.data.person;
  await p.goto(url);await p.locator("#load").setInputFiles({name:"history.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});
  await p.waitForFunction(()=>!document.querySelector("#native-docx").disabled);await showPart(p,"cv");
  await fill(p,"#cv-person-vorname","Neu");await fill(p,"#cv-person-nachname","Testperson");
  const photo=await p.evaluate(()=>{const c=document.createElement("canvas");c.width=60;c.height=80;const x=c.getContext("2d");x.fillStyle="#0c8";x.fillRect(0,0,60,80);return c.toDataURL("image/png").split(",")[1]});
  await p.locator("#cv-photo").setInputFiles({name:"new.png",mimeType:"image/png",buffer:Buffer.from(photo,"base64")});
  await p.waitForFunction(old=>{const image=document.querySelector('#preview [data-document="cv"] img');return image?.getAttribute("src")&&image.getAttribute("src")!==old;},original.foto);
  await saved(p);
  let current=await savedDossier(p);const newPhoto=current.cv.data.person.foto;assert.notEqual(newPhoto,original.foto);
  const beforeCover=current.cover,beforeLetter=current.letter;
  await p.reload();await saved(p);await p.locator("#editor-menu").waitFor();
  let panel=await history(p);
  assert.equal(await panel.locator("[data-history-version]").count(),2);
  assert.equal(await panel.locator("h2").textContent(),"Verlauf (2/30)");
  if(out){await p.mouse.move(1,1);await p.screenshot({path:join(out,"history-"+width+".png"),animations:"disabled"});}
  await panel.locator("[data-history-version]").last().click();await saved(p);
  await p.waitForFunction(value=>document.querySelector("#cv-person-vorname")?.value===value,original.vorname);
  current=await savedDossier(p);
  assert.equal(current.cv.data.person.vorname,original.vorname);assert.equal(current.cv.data.person.nachname,original.nachname);assert.equal(current.cv.data.person.foto,newPhoto);
  assert.deepEqual(current.cover,beforeCover);assert.deepEqual(current.letter,beforeLetter);
  assert.equal(await panel.evaluate(e=>e.open),false);
  panel=await history(p);
  const undo=panel.locator("[data-history-version]").first();assert.match(await undo.textContent(),/Vor Wiederherstellung/);
  await undo.click();await saved(p);await p.waitForFunction(()=>document.querySelector("#cv-person-vorname")?.value==="Neu");
  current=await savedDossier(p);assert.equal(current.cv.data.person.nachname,"Testperson");assert.equal(current.cv.data.person.foto,newPhoto);
  // History is local to this particular document, not shared across parts.
  await showPart(p,"letter");panel=await history(p);assert.equal(await panel.locator("[data-history-version]").count(),0);
  await panel.locator("summary").click();await fill(p,"#letter-betreff","Neue Betreffzeile");
  panel=await history(p);assert.equal(await panel.locator("[data-history-version]").count(),1);await panel.locator("summary").click();
  // A new dossier starts with an empty history even with inherited portrait.
  await p.locator("#editor-menu").click();await clickHomeNew(p);await p.locator("#new-dossier-confirm").click();
  await p.waitForFunction(()=>document.querySelector("#cover-vorname")?.value==="");await saved(p);
  await showPart(p,"cv");panel=await history(p);assert.equal(await panel.locator("[data-history-version]").count(),0);
  await clickHomeLibrary(p);
  const old=p.locator("#library-list .library-row:not([data-active])").first();
  await old.locator(".library-open").click();await p.waitForFunction(()=>document.querySelector("#cv-person-vorname")?.value==="Neu");
  await showPart(p,"cv");panel=await history(p);assert.ok(await panel.locator("[data-history-version]").count()>=3);
  assert.deepEqual(errors,[]);assert.deepEqual(outside,[]);
  console.log(JSON.stringify({width,closed:true,noModal:true,restore:true,undoRestore:true,photoPreserved:true,siblingsPreserved:true,persistence:true,dossierIsolation:true,partIsolation:true}));
  await p.close();
 }
}finally{await browser.close()}
