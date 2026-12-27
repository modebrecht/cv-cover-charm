import {openCvRubricSettings} from "./open-cv-rubric-settings.mjs";
import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve,join} from "node:path";
import {mkdir} from "node:fs/promises";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
import {savedDossier} from "./persisted-dossier.mjs";
const [url,out]=process.argv.slice(2);
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
await mkdir(out,{recursive:true});
try{
 for(const width of [320,390,768,1280]){
  const p=await browser.newPage({viewport:{width,height:900},hasTouch:width<768}),errors=[];
  p.on("pageerror",e=>errors.push(e.message));
  const f=modernQaFixture();await p.goto(url);await p.locator("#load").setInputFiles({name:"test.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});await p.waitForFunction(()=>!document.querySelector("#native-docx").disabled);
  await p.locator('[data-open-part="cv"]').click();
  const contact=p.locator('[data-cv-column-toggle="kontakt"]');
  await contact.locator('[data-cv-column-value="main"]').click();
  await p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");
  assert.equal((await savedDossier(p)).cv.portableState.placements.kontakt,"main");
  await contact.locator('[data-cv-column-value="side"]').click();
  await p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");
  assert.equal((await savedDossier(p)).cv.portableState.placements.kontakt,"side");
  const before=await savedDossier(p),card=p.locator('[data-cv-rubric="sprachen"]');await openCvRubricSettings(card);
  const toggle=card.locator('[data-cv-column-toggle="sprachen"]');assert.equal(await toggle.locator('[data-cv-column-value="side"]').getAttribute("aria-pressed"),"true");
  const btn=toggle.locator('[data-cv-column-value="main"]');await btn.scrollIntoViewIfNeeded();const top=await p.locator("[data-editor-form-scroll]").evaluate(e=>e.scrollTop);await btn.click();
  await p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");
  assert.equal(await toggle.locator('[data-cv-column-value="main"]').getAttribute("aria-pressed"),"true");
  assert.equal(await p.locator("[data-editor-form-scroll]").evaluate(e=>e.scrollTop),top);
  await p.waitForFunction(()=>!!document.querySelector('#preview [data-cv-story="main"] [data-cv-section="sprachen"]'));
  const moved=await savedDossier(p);assert.equal(moved.cv.portableState.placements.sprachen,"main");assert.deepEqual(moved.cover,before.cover);assert.deepEqual(moved.letter,before.letter);
  await p.locator("#cv-tab-design").click();const sel=p.locator("#cv-placement-sprachen");await sel.waitFor({state:"attached"});assert.equal(await sel.inputValue(),"main");
  await sel.evaluate(e=>{for(let n=e.parentElement;n;n=n.parentElement)if(n.tagName==="DETAILS")n.open=true;});await sel.selectOption("side");
  await p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");await p.locator("#cv-tab-fill").click();assert.equal(await toggle.locator('[data-cv-column-value="side"]').getAttribute("aria-pressed"),"true");
  await toggle.locator('[data-cv-column-value="main"]').click();await p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");await p.reload();await p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");
  assert.equal((await savedDossier(p)).cv.portableState.placements.sprachen,"main");
  for(const ext of ["pdf","docx"]){const pending=p.waitForEvent("download",{timeout:60000});await p.locator(ext==="pdf"?"#browser-pdf":"#native-docx").evaluate(e=>e.click());await (await pending).saveAs(join(out,width+"."+ext));}
  assert.deepEqual(errors,[]);console.log(width,"placement, actual rendering, scroll, design sync, reload and exports passed");await p.close();
 }
}finally{await browser.close();}
