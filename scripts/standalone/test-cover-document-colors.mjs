import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve,join} from "node:path";
import {readFile,mkdir,writeFile} from "node:fs/promises";
import {savedDossier} from "./persisted-dossier.mjs";
const [url,out,fixtureRoot]=process.argv.slice(2);
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
try{
 await mkdir(out,{recursive:true});
 for(const [width,template,label,nextLabel,nextId] of [[390,"modern","Modern","Citrus","citrus"],[768,"citrus","Citrus","Studio 3","studio3"],[1280,"studio3","Studio 3","Modern","modern"]]){
  const p=await browser.newPage({viewport:{width,height:900},hasTouch:width===390});const errors=[];p.on("pageerror",e=>errors.push(e.message));
  const fixture=JSON.parse(await readFile(join(fixtureRoot,"issue287-all-compact","standalone",template,"fixture.json")));
  await p.goto(url);await p.locator("#load").setInputFiles({name:"qa.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(fixture))});await p.waitForFunction(()=>!document.querySelector("#native-docx").disabled);
  const initial=await savedDossier(p);
  await p.locator('[data-open-part="cover"]').click();if(await p.locator("#editor-form-toggle").getAttribute("aria-expanded")==="false")await p.locator("#editor-form-toggle").click();
  const panel=p.locator('#editor-panel [data-editor-part="cover"]');await panel.getByRole("tab",{name:"Gestalten"}).click();
  const card=panel.locator("#cover-document-colors").locator("..");await card.waitFor({state:"attached"});
  assert.equal(await card.evaluate(e=>e.open),false);await card.locator("summary").click();
  const paper=panel.locator("#cover-document-color-coverPaper"),ink=panel.locator("#cover-document-color-coverInk");
  await paper.fill("#dfeadf");await ink.fill("#25345b");
  await p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");let d=await savedDossier(p);
  assert.equal(d.cover.colors[template].coverPaper,"#dfeadf");assert.equal(d.cover.colors[template].coverInk,"#25345b");
  const actual=()=>p.evaluate(()=>{const page=document.querySelector('#preview [data-document="cover"]');const text=page.querySelector('[data-cover-block="kontakt"]');return {paper:getComputedStyle(page).backgroundColor,ink:getComputedStyle(text.querySelector("span")??text).color};});
  await p.waitForFunction(()=>getComputedStyle(document.querySelector('#preview [data-document="cover"]')).backgroundColor==="rgb(223, 234, 223)");
  assert.equal((await actual()).paper,"rgb(223, 234, 223)");
  // Explicit low contrast is a warning, not a destructive fallback.
  await ink.fill("#dfeadf");await card.getByRole("status").waitFor({state:"visible"});
  await card.getByRole("textbox",{name:"Textfarbe des Titelblatts als Hex-Code"}).fill("25345b");await card.locator("summary").focus();
  await card.getByRole("status").waitFor({state:"hidden"});
  const set=panel.locator(".palette-preset").first();await set.click();
  await p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");d=await savedDossier(p);assert.equal(d.cover.colors[template].coverInk,"#25345b");assert.equal(d.cover.colors[template].coverPaper,"#dfeadf");
  await panel.getByRole("button",{name:nextLabel,exact:true}).click();await p.waitForFunction(id=>document.querySelector('#preview [data-document="cover"]')?.dataset.template===id,nextId);
  await p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");d=await savedDossier(p);assert.equal(d.cover.colors[nextId].coverInk,"#25345b");assert.equal(d.cover.colors[nextId].coverPaper,"#dfeadf");
  await panel.getByRole("button",{name:label,exact:true}).click();await p.waitForFunction(id=>document.querySelector('#preview [data-document="cover"]')?.dataset.template===id,template);
  await p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");d=await savedDossier(p);assert.deepEqual(d.cv,initial.cv);assert.deepEqual(d.letter,initial.letter);assert.deepEqual(d.cover.data,initial.cover.data);assert.equal(d.cover.colors[template].coverInk,"#25345b");
  await p.reload();await p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");assert.equal((await savedDossier(p)).cover.colors[template].coverPaper,"#dfeadf");
  await panel.getByRole("tab",{name:"Gestalten"}).click();await card.waitFor({state:"attached"});if(!await card.evaluate(e=>e.open))await card.locator("summary").click();
  await card.getByRole("button",{name:"Dokumentfarben zurücksetzen"}).click();await p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");d=await savedDossier(p);assert.equal(d.cover.colors[template].coverInk,undefined);assert.equal(d.cover.colors[template].coverPaper,undefined);
  await panel.getByRole("button",{name:nextLabel,exact:true}).click();await p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");d=await savedDossier(p);assert.equal(d.cover.colors[nextId].coverInk,undefined);assert.equal(d.cover.colors[nextId].coverPaper,undefined);
  assert.deepEqual(errors,[]);console.log("PASS",width,template);await p.close();
 }
}finally{await browser.close();}
