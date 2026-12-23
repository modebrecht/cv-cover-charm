import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve,join} from "node:path";
import {mkdir,readFile} from "node:fs/promises";
import {savedDossier} from "./persisted-dossier.mjs";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
const [url,out]=process.argv.slice(2);
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
try{
 await mkdir(out,{recursive:true});
 for(const width of [390,768,1280]){
  const p=await browser.newPage({viewport:{width,height:850},hasTouch:width===390});const errors=[];p.on("pageerror",e=>errors.push(e.message));
  await p.goto(url);await p.locator("#load").setInputFiles({name:"qa.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(modernQaFixture()))});
  await p.waitForFunction(()=>!document.querySelector("#native-docx").disabled);
  const initial=await savedDossier(p);
  await p.locator('[data-open-part="cover"]').click();
  if(await p.locator("#editor-form-toggle").getAttribute("aria-expanded")==="false")await p.locator("#editor-form-toggle").click();
  const panel=p.locator('#editor-panel [data-editor-part="cover"]'), profession=panel.locator("#cover-beruf");
  await p.waitForFunction(()=>document.querySelectorAll("#lehrberufe option").length===17);
  assert.equal(await profession.getAttribute("list"),"lehrberufe");assert.equal(await profession.getAttribute("placeholder"),"z. B. Kaufmann/-frau EFZ");
  await profession.fill("Eigener Beruf "+width);await profession.blur();
  await panel.getByRole("tab",{name:"Gestalten"}).click();
  const card=panel.locator("#cover-pdf-meta").locator("..");await card.waitFor({state:"attached"});
  assert.equal(await card.evaluate(e=>e.open),false);await card.locator("summary").click();
  assert.match(await panel.locator("#cover-pdf-meta-title").getAttribute("placeholder"),new RegExp("Eigener Beruf "+width));
  for(const [key,value] of Object.entries({title:"Testtitel "+width,author:"Lea Müller",subject:"Bewerbung Test",keywords:"CVCC, Abnahme"}))await panel.locator("#cover-pdf-meta-"+key).fill(value);
  await p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");
  const d=await savedDossier(p);assert.equal(d.cover.data.beruf,"Eigener Beruf "+width);assert.equal(d.cover.data.meta.title,"Testtitel "+width);assert.deepEqual(d.cv,initial.cv);assert.deepEqual(d.letter,initial.letter);
  for(const [part,action] of [["cover","cover"],["dossier","all"]]){
    await p.locator("#editor-download").click();
    await p.locator(part==="dossier"?"#export-all":"#export-part").click();
    await p.locator('[data-export-format="pdf"]').click();const dl=p.waitForEvent("download",{timeout:90000});await p.locator("#export-submit").click();await(await dl).saveAs(join(out,width+"-"+part+".pdf"));await p.locator("#export-dialog").waitFor({state:"hidden"});
  }
  await p.reload();await p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");
  assert.equal((await savedDossier(p)).cover.data.meta.title,"Testtitel "+width);
  assert.deepEqual(errors,[]);console.log("PASS",width);await p.close();
 }
}finally{await browser.close();}
