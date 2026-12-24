import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve,join} from "node:path";
import {mkdir,writeFile,readFile} from "node:fs/promises";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
import {savedDossier} from "./persisted-dossier.mjs";
const [url,out,fixtures,...templates]=process.argv.slice(2),{chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href),browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
try{
 await mkdir(out,{recursive:true});
 for(const [i,template] of templates.entries()){const width=[390,768,1280][i%3];
  const p=await browser.newPage({viewport:{width,height:850},hasTouch:width===390});const errors=[];p.on("pageerror",e=>errors.push(e.message));
  const f=JSON.parse(await readFile(join(fixtures,template,"fixture.json"),"utf8"));f.cv.data.erfahrung[0].beschreibung="In der Informatik habe ich einfache Automatisierungen programmiert und gemeinsam mit der Betreuung verschiedene Computer eingerichtet.";
  await p.goto(url);await p.locator("#load").setInputFiles({name:"qa.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});
  await p.waitForFunction(()=>!document.querySelector("#native-docx").disabled);const initial=await savedDossier(p);
  await p.locator('[data-open-part="cv"]').click();if(await p.locator("#editor-form-toggle").getAttribute("aria-expanded")==="false")await p.locator("#editor-form-toggle").click();
  const panel=p.locator('#editor-panel [data-editor-part="cv"]');await panel.getByRole("tab",{name:"Gestalten"}).click();
  const geometry=()=>p.evaluate(()=>{
    const p=document.querySelector('#preview [data-document="cv"]'),r=p.getBoundingClientRect(),rail=p.querySelector(".cv-authored-rail").getBoundingClientRect(),side=p.querySelector('[data-cv-story="side"]').getBoundingClientRect(),main=p.querySelector('[data-cv-story="main"]').getBoundingClientRect();
    return {railX:(rail.x-r.x)*210/r.width,railWidth:rail.width*210/r.width,sideX:(side.x-r.x)*210/r.width,mainX:(main.x-r.x)*210/r.width,dir:p.dataset.cvSide};
  });
  const before=await geometry();assert.equal(before.dir,"left");
  await panel.locator("#cv-layout-sidebar-width").fill("36");await p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");
  await p.waitForFunction(()=>{const p=document.querySelector('#preview [data-document="cv"]');return p.querySelector(".cv-authored-rail").getBoundingClientRect().width/p.getBoundingClientRect().width>.34;});
  const wider=await geometry();assert.ok(wider.railWidth>before.railWidth+5);assert.ok(Math.abs(wider.railWidth-76)<.3,JSON.stringify(wider));
  await panel.locator("#cv-layout-mirror").selectOption("mirrored");await p.waitForFunction(()=>document.querySelector('#preview [data-document="cv"]').dataset.cvSide==="right");
  const mirrored=await geometry();assert.ok(mirrored.sideX>mirrored.mainX);assert.ok(mirrored.railX>100);
  await panel.locator(".cv-column-placements > summary").click();
  await panel.locator("#cv-placement-sprachen").selectOption("main");
  await panel.locator("#cv-placement-referenzen").selectOption("side");
  await p.waitForFunction(()=>document.querySelector('#preview [data-cv-story="main"] [data-cv-section="sprachen"]')&&document.querySelector('#preview [data-cv-story="side"] [data-cv-section="referenzen"]'));
  await panel.locator("#cv-layout-alignment").selectOption("justify");
  await p.waitForFunction(()=>getComputedStyle(document.querySelector('#preview [data-cv-story="main"] [data-cv-entry="description"]')).textAlign==="justify");
  await p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");
  const after=await savedDossier(p);assert.equal(after.cv.design.sidebarPct,.36);assert.equal(after.cv.portableState.mirrored,true);assert.equal(after.cv.portableState.infoPosition,"mirrored");assert.equal(after.cv.portableState.textAlign,"justify");assert.equal(after.cv.portableState.placements.sprachen,"main");assert.equal(after.cv.portableState.placements.referenzen,"side");
  assert.deepEqual(after.cv.data,initial.cv.data);assert.deepEqual(after.cover,initial.cover);assert.deepEqual(after.letter,initial.letter);
  if(width===1280){
   await writeFile(join(out,template+".json"),JSON.stringify(after));
   for(const format of ["pdf","docx"]){await p.locator("#editor-download").click();await p.locator("#export-all").click();await p.locator(`[data-export-format="${format}"]`).click();const dl=p.waitForEvent("download",{timeout:90000});await p.locator("#export-submit").click();await(await dl).saveAs(join(out,template+"."+format));await p.locator("#export-dialog").waitFor({state:"hidden"});}
  }
  await p.reload();await p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");await panel.getByRole("tab",{name:"Gestalten"}).click();
  assert.equal(await panel.locator("#cv-layout-sidebar-width").inputValue(),"36");assert.equal(await panel.locator("#cv-layout-mirror").inputValue(),"mirrored");
  if(!await panel.locator(".cv-column-placements").evaluate(e=>e.open))await panel.locator(".cv-column-placements > summary").click();
  await panel.getByRole("button",{name:"Spalten zurücksetzen"}).click();await p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");const reset=await savedDossier(p);assert.equal(reset.cv.design.sidebarPct,undefined);assert.equal(reset.cv.portableState.mirrored,undefined);assert.equal(reset.cv.portableState.placements,undefined);assert.deepEqual(errors,[]);
  console.log(JSON.stringify({template,width,before,wider,mirrored,placement:true,alignment:true,reset:true}));await p.close();
 }
}finally{await browser.close()}
