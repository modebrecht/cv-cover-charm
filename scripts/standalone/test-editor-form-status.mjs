import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve} from "node:path";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
import {createBlankModernProject} from "../../standalone/project.mjs";
import {savedDossier} from "./persisted-dossier.mjs";
const [url]=process.argv.slice(2),{chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
try{
 for(const width of [390,768,1280]){
  const p=await browser.newPage({viewport:{width,height:850},hasTouch:width===390}),errors=[],outside=[];
  p.on("pageerror",e=>errors.push(e.message));p.on("request",r=>{if(!r.url().startsWith(url)&&!/^(blob|data):/.test(r.url()))outside.push(r.url())});
  await p.goto(url);const upload=async f=>{await p.locator("#load").setInputFiles({name:"fixture.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});await p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");};
  await upload(createBlankModernProject());
  await p.locator('[data-open-part="letter"]').click();
  assert.equal(await p.locator("#letter-form-readiness").isVisible(),false);
  assert.equal(await p.locator('[data-letter-form-hint="brief"]').innerText(),"0 / 3");
  await p.locator("#editor-menu").click();await p.locator('[data-editor-open="cover"]').click();
  assert.equal(await p.locator('[data-cover-form-hint="application"]').innerText(),"0 / 2");
  await p.locator("#cover-beruf").fill("Testberuf");assert.equal(await p.locator('[data-cover-form-hint="application"]').innerText(),"1 / 2");
  const f=modernQaFixture();await upload(f);
  const choose=async part=>{if(await p.locator("#editor-menu").isVisible()){await p.locator("#editor-menu").click();await p.locator('[data-editor-open="'+part+'"]').click()}else await p.locator('[data-open-part="'+part+'"]').click();};
  await choose("cv");
  const person=p.locator('[data-cv-form-hint="person"]');assert.match(await person.innerText(),/\/ 10 · gesetzt/);
  const group=p.locator("#cv-list-erfahrung").locator("xpath=ancestor::details[1]");
  if(!await group.evaluate(e=>e.open))await group.locator("summary").click();
  const count=await group.locator("summary small").innerText();
  await group.locator('input[type="checkbox"]').first().uncheck();
  assert.match(await group.locator("summary small").innerText(),/ausgeblendet/);
  await group.locator('input[type="checkbox"]').first().check();
  assert.equal(await group.locator("summary small").innerText(),count);
  const card=p.locator('details:visible').filter({has:p.locator('summary').getByText("Vom Dossier übernehmen",{exact:true})}).last();
  if(!await card.evaluate(e=>e.open))await card.locator(":scope>summary").click();
  await card.getByRole("button",{name:"Alles übernehmen"}).click();await card.getByRole("button",{name:"Übernehmen",exact:true}).click();
  await p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");await p.waitForTimeout(200);
  const transferred=await savedDossier(p);assert.ok(transferred.cv.coverFingerprint);
  await choose("cover");
  const field=p.locator("#cover-vorname"),parent=field.locator("xpath=ancestor::details[1]");
  if(!await parent.evaluate(e=>e.open))await parent.locator("summary").click();
  await field.fill("Mira");await field.blur();
  await p.locator("#editor-download").click();
  const modal=p.locator("#export-dialog");await modal.locator("#export-all").click();
  if(!await modal.locator("details").evaluate(e=>e.open))await modal.locator("summary").click();
  await modal.locator("#export-check-items").getByText(/Titelblatt seit der letzten Übernahme/).waitFor();
  await modal.locator("#export-close").click();
  await choose("letter");
  assert.equal(await p.locator('[data-letter-form-hint="brief"]').innerText(),"3 / 3");
  assert.equal(await p.locator("#letter-form-readiness").isVisible(),false);
  // Each document has its own form/design tabs and responsive accessible groups.
  for(const part of ["cover","cv","letter"]){
   await choose(part);const section=p.locator('#documents [data-editor-part="'+part+'"]');
   await section.getByRole("tab",{name:"Gestalten"}).click();
   await section.locator("[data-cover-template-grid] button").last().waitFor();
   assert.equal(await section.getByRole("tab",{name:"Gestalten"}).getAttribute("aria-selected"),"true");
   await section.getByRole("tab",{name:"Ausfüllen"}).click();
   assert.equal(await section.getByRole("tab",{name:"Ausfüllen"}).getAttribute("aria-selected"),"true");
  }
  const long=modernQaFixture("long");const row=long.cv.data.erfahrung[0];
  long.cv.data.erfahrung=Array.from({length:40},(_,i)=>({...row,id:"qa-long-"+i,titel:"Praxisstation "+i}));
  await upload(long);await choose("cv");
  await p.locator("#cv-form-layout-warnings").waitFor({state:"visible",timeout:30000});
  const warning=await p.locator("#cv-form-layout-warnings").innerText();assert.match(warning,/aktuell [3-5] Seiten/);
  await p.locator("#editor-download").click();await modal.locator("#export-part").click();
  if(!await modal.locator("details").evaluate(e=>e.open))await modal.locator("summary").click();
  await modal.locator("#export-check-items").getByText(/aktuell [3-5] Seiten/).waitFor();
  assert.deepEqual(errors,[]);assert.deepEqual(outside,[]);console.log(JSON.stringify({width,blankQuiet:true,fieldCounts:true,hiddenStatus:true,coverChanged:true,groups:true,warning,noExternalRequests:true}));
  await p.close();
 }
}finally{await browser.close();}
