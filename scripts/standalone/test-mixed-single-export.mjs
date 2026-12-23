import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve,join} from "node:path";
import {mkdir} from "node:fs/promises";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
import {savedDossier} from "./persisted-dossier.mjs";
const [url,out]=process.argv.slice(2);
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
try{
 await mkdir(out,{recursive:true});
 const p=await browser.newPage({viewport:{width:1280,height:900}});
 const errs=[];p.on("pageerror",e=>errs.push(e.message));
 const f=modernQaFixture("long");
 f.cover.data.beruf="MIXED COVER";
 f.letter.data.betreff="MIXED LETTER";
 f.cv.data.erfahrung[0].titel="MIXED CV";
 await p.goto(url);await p.locator("#load").setInputFiles({name:"full.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});
 await p.waitForFunction(()=>!document.querySelector("#native-docx").disabled);
 async function nav(part){
  if(await p.locator("#work-area").getAttribute("data-editor-part")===part)return;
  if(await p.locator("#editor-menu").isVisible()){await p.locator("#editor-menu").click();await p.locator(`[data-editor-open="${part}"]`).click();}
  else await p.locator(`[data-open-part="${part}"]`).click();
 }
 for(const [part,label,id] of [["cover","Studio 3","studio3"],["letter","Violet Pulse","violetPulse"],["cv","Forest Flow","forestFlow"]]){
  await nav(part);
  const section=p.locator(`#documents [data-editor-part="${part}"]`);await section.getByRole("tab",{name:"Gestalten"}).click();
  await section.getByRole("button",{name:label,exact:true}).click();
  await p.locator(`#preview [data-document="${part}"][data-template="${id}"]`).first().waitFor({state:"attached"});
  await p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");
 }
 const data=await savedDossier(p);
 async function dl(scope,format,name){
  await p.locator("#editor-download").click();
  if(scope==="part")await p.locator("#export-part").click();
  else await p.locator("#export-all").click();
  await p.locator(`[data-export-format="${format}"]`).click();
  const pending=p.waitForEvent("download",{timeout:90000});await p.locator("#export-submit").click();
  const file=await pending;await file.saveAs(join(out,name+"."+format));await p.locator("#export-dialog").waitFor({state:"hidden"});
 }
 for(const format of ["pdf","docx"])await dl("all",format,"mixed-full");
 for(const part of ["cover","letter","cv"]){
  await nav(part);for(const format of ["pdf","docx"])await dl("part",format,"mixed-"+part);
 }
 for(const part of ["cover","letter","cv"]){
  const partial={kind:data.kind,version:data.version,savedAt:data.savedAt,[part]:data[part],chrome:data.chrome,pageMargins:data.pageMargins};
  await p.locator("#load").setInputFiles({name:"part.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(partial))});
  await p.waitForFunction(part=>document.querySelectorAll("#documents section").length===1&&document.querySelector(`#documents [data-editor-part="${part}"]`),part);
  await nav(part);
  for(const format of ["pdf","docx"])await dl("part",format,"partial-"+part);
 }
 assert.deepEqual(errs,[]);
 console.log("PASS: mixed independent templates and individual-only imports for all three formats (PDF/native Word).");
}finally{await browser.close()}
