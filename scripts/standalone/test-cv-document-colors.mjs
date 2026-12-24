import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve,join} from "node:path";
import {mkdir,writeFile} from "node:fs/promises";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
import {citrusQaFixture} from "./citrus-qa-fixture.mjs";
import {savedDossier} from "./persisted-dossier.mjs";
const [url,out]=process.argv.slice(2),{chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href),browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
try{
 await mkdir(out,{recursive:true});
 for(const [width,template] of [[390,"modern"],[768,"citrus"],[1280,"studio3"]]){
  const p=await browser.newPage({viewport:{width,height:850},hasTouch:width===390});const errors=[];p.on("pageerror",e=>errors.push(e.message));
  const f=template==="citrus"?citrusQaFixture():modernQaFixture();
  if(template==="studio3"){f.cv.design.template=template;f.cv.portableState.layout="classic";} 
  await p.goto(url);await p.locator("#load").setInputFiles({name:"qa.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});
  await p.waitForFunction(()=>!document.querySelector("#native-docx").disabled);const initial=await savedDossier(p);
  await p.locator('[data-open-part="cv"]').click();if(await p.locator("#editor-form-toggle").getAttribute("aria-expanded")==="false")await p.locator("#editor-form-toggle").click();
  const panel=p.locator('#editor-panel [data-editor-part="cv"]');await panel.getByRole("tab",{name:"Gestalten"}).click(); 
  const open=async()=>{const box=panel.locator("#cv-document-colors").locator("..");await box.waitFor({state:"attached"});if(!await box.evaluate(e=>e.open))await box.locator("summary").click();};
  await open();
  const roles={paperColor:"#f7efd8",cvInk:"#134b64",cvMuted:"#6b5530",cvHeading:"#893443"};
  for(const [k,v] of Object.entries(roles))await panel.locator("#cv-document-color-"+k).fill(v);
  await p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");
  const card=panel.locator("#cv-document-colors"),hex=card.getByRole("textbox",{name:"Textfarbe des Lebenslaufs als Hex-Code"});
  const warning=card.getByRole("status"),picker=card.locator("#cv-document-color-cvInk");
  assert.equal(await hex.inputValue(),roles.cvInk.toUpperCase());
  await hex.fill("F7EFD8");await warning.waitFor({state:"visible"});
  await p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");
  assert.equal((await savedDossier(p)).cv.design.colors.cvInk,roles.paperColor);
  assert.equal(await picker.inputValue(),roles.paperColor);
  // Partial/invalid input must not persist or change the active colour.
  await hex.fill("#12XYZ");await hex.blur();
  assert.equal(await hex.inputValue(),roles.paperColor.toUpperCase());
  assert.equal((await savedDossier(p)).cv.design.colors.cvInk,roles.paperColor);
  // Paper changes update the warning independently of the explicit text.
  await card.locator("#cv-document-color-paperColor").fill("#111111");await warning.waitFor({state:"hidden"});
  await card.locator("#cv-document-color-paperColor").fill(roles.paperColor);await warning.waitFor({state:"visible"});
  await hex.fill("134b64");await hex.blur();await warning.waitFor({state:"hidden"});
  assert.equal(await picker.inputValue(),roles.cvInk);assert.equal(await hex.inputValue(),roles.cvInk.toUpperCase());
  await p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");
  const read=()=>p.evaluate(()=>{
    const p=document.querySelector('#preview [data-document="cv"]');
    const s=selector=>getComputedStyle(p.querySelector(selector)).color;
    return {paper:getComputedStyle(p.querySelector(".citrus-cv-surface")??p).backgroundColor,ink:s('[data-cv-entry="title"]'),muted:s('[data-cv-entry="date"]'),heading:s('[data-cv-section="schule"] .paper-label')};
  });
  await p.waitForFunction(()=>getComputedStyle(document.querySelector('#preview [data-document="cv"] [data-cv-section="schule"] .paper-label')).color==="rgb(137, 52, 67)");
  assert.deepEqual(await read(),{paper:"rgb(247, 239, 216)",ink:"rgb(19, 75, 100)",muted:"rgb(107, 85, 48)",heading:"rgb(137, 52, 67)"});
  let d=await savedDossier(p);assert.equal(d.cv.design.paperColor,roles.paperColor);
  for(const k of ["cvInk","cvMuted","cvHeading"])assert.equal(d.cv.design.colors[k],roles[k]);assert.deepEqual(d.cover,initial.cover);assert.deepEqual(d.letter,initial.letter);
  // Switching templates is not a reset of document-specific colour roles.
  const target=template==="modern"?"Brief":"Modern";
  await panel.getByRole("button",{name:target,exact:true}).click();await p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");
  d=await savedDossier(p);assert.equal(d.cv.design.paperColor,roles.paperColor);for(const k of ["cvInk","cvMuted","cvHeading"])assert.equal(d.cv.design.colors[k],roles[k]);
  const returnName=template==="modern"?"Modern":template==="citrus"?"Citrus":"Studio 3";
  await panel.getByRole("button",{name:returnName,exact:true}).click();await p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");
  d=await savedDossier(p);assert.equal(d.cv.design.template,template);assert.equal(d.cv.design.paperColor,roles.paperColor);
  await writeFile(join(out,template+".json"),JSON.stringify(d));
  for(const format of ["pdf","docx"]){await p.locator("#editor-download").click();await p.locator("#export-all").click();await p.locator(`[data-export-format="${format}"]`).click();const dl=p.waitForEvent("download",{timeout:90000});await p.locator("#export-submit").click();await(await dl).saveAs(join(out,template+"."+format));await p.locator("#export-dialog").waitFor({state:"hidden"});}
  await p.reload();await p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");await panel.getByRole("tab",{name:"Gestalten"}).click();await open();
  assert.equal(await panel.locator("#cv-document-color-paperColor").inputValue(),roles.paperColor);
  assert.equal(await hex.inputValue(),roles.cvInk.toUpperCase());await warning.waitFor({state:"hidden"});
  await picker.locator("..").getByRole("button",{name:"Automatisch"}).click();await p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");
  assert.equal((await savedDossier(p)).cv.design.colors.cvInk,undefined);assert.equal(await hex.inputValue(),(await picker.inputValue()).toUpperCase());await warning.waitFor({state:"hidden"});
  await panel.getByRole("button",{name:"Dokumentfarben zurücksetzen"}).click();await p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");d=await savedDossier(p);assert.equal(d.cv.design.paperColor,null);for(const k of ["cvInk","cvMuted","cvHeading"])assert.equal(d.cv.design.colors[k],undefined);assert.deepEqual(errors,[]);
  console.log(JSON.stringify({width,template,roles,hex:true,invalidSafe:true,contrast:true,persistence:true,automatic:true,templateSwitch:true,reset:true}));await p.close();
 }
}finally{await browser.close()}
