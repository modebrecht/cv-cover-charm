import assert from "node:assert/strict";import {pathToFileURL} from "node:url";import {resolve,join} from "node:path";import {mkdir} from "node:fs/promises";
import {modernQaFixture} from "./modern-qa-fixture.mjs";import {savedDossier} from "./persisted-dossier.mjs";
const [url,out]=process.argv.slice(2),{chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href),browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
try{
 await mkdir(out,{recursive:true});
 for(const width of [390,768,1280]){
  const p=await browser.newPage({viewport:{width,height:850},hasTouch:width===390}),errors=[];p.on("pageerror",e=>errors.push(e.message));
  const f=modernQaFixture();await p.goto(url);await p.locator("#load").setInputFiles({name:"qa.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});
  await p.waitForFunction(()=>!document.querySelector("#native-docx").disabled);const initial=await savedDossier(p);
  async function show(part){
   if(await p.locator("#editor-menu").isVisible()){await p.locator("#editor-menu").click();await p.locator('[data-editor-open="'+part+'"]').click();}
   else await p.locator('[data-open-part="'+part+'"]').click();
   if(await p.locator("#editor-form-toggle").getAttribute("aria-expanded")==="false")await p.locator("#editor-form-toggle").click();
   return p.locator('#editor-panel [data-editor-part="'+part+'"]');
  }
  const cover=await show("cover");await cover.getByRole("tab",{name:"Gestalten"}).click();
  await cover.locator("#cover-design-font").waitFor({state:"attached"});const ty=cover.locator("#cover-typography").locator("..");if(!await ty.evaluate(e=>e.open))await ty.locator("summary").click();
  await cover.locator("#cover-design-font").selectOption("times");
  const range=cover.locator("#cover-design-fontScale");await range.fill("110");await p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");
  let d=await savedDossier(p);assert.equal(d.cover.font,"times");assert.ok(Math.abs(d.cover.fontScale-1.32)<1e-9);assert.deepEqual(d.cv,initial.cv);assert.deepEqual(d.letter,initial.letter);
  await cover.locator("#cover-typography").getByRole("button",{name:"100 %"}).click();await p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");d=await savedDossier(p);assert.equal(d.cover.fontScale,1.2);assert.deepEqual(d.cover.data,initial.cover.data);
  const cv=await show("cv");await cv.getByRole("tab",{name:"Ausfüllen"}).click();
  const transfer=cv.locator("details").filter({has:p.locator("summary").getByText("Vom Dossier übernehmen",{exact:true})}).last();
  if(!await transfer.evaluate(e=>e.open))await transfer.locator("summary").click();await transfer.locator(".cv-transfer-options").waitFor();
  for(const k of ["template","colors","photo","person"])await transfer.locator('input[value="'+k+'"]').uncheck();
  await transfer.getByRole("button",{name:"Auswahl übernehmen"}).click();await transfer.getByRole("button",{name:"Übernehmen",exact:true}).click();await p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");d=await savedDossier(p);
  assert.equal(d.cv.design.font,"times");assert.deepEqual(d.letter,initial.letter);assert.deepEqual(d.cv.data,initial.cv.data);
  await cv.getByRole("tab",{name:"Gestalten"}).click();await cv.locator("#cv-design-font").waitFor({state:"attached"});const cvTy=cv.locator("#cv-typography").locator("..");if(!await cvTy.evaluate(e=>e.open))await cvTy.locator("summary").click();await cv.locator("#cv-design-font").selectOption("freundlich");
  await p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");d=await savedDossier(p);assert.equal(d.cv.design.font,"freundlich");assert.equal(d.letter.design.font,"freundlich");assert.equal(d.letter.design.fontOverride,"freundlich");assert.equal(d.cover.font,"times");assert.deepEqual(d.letter.data,initial.letter.data);
  for(const format of ["pdf","docx"]){await p.locator("#editor-download").click();await p.locator("#export-all").click();await p.locator('[data-export-format="'+format+'"]').click();const dl=p.waitForEvent("download",{timeout:90000});await p.locator("#export-submit").click();await(await dl).saveAs(join(out,width+"."+format));await p.locator("#export-dialog").waitFor({state:"hidden"});}
  await p.reload();await p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");assert.equal((await savedDossier(p)).letter.design.fontOverride,"freundlich");assert.deepEqual(errors,[]);console.log("PASS",width);await p.close();
 }
}finally{await browser.close();}
