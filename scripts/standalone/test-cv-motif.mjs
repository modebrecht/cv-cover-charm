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
 for(const template of ["citrus","human"]){
  const p=await browser.newPage({viewport:{width:1280,height:850}});const errors=[];p.on("pageerror",e=>errors.push(e.message));
  const f=template==="citrus"?citrusQaFixture():modernQaFixture();
  if(template==="human"){f.cv.design.template="human";f.cv.portableState.layout="classic";}
  await p.goto(url);await p.locator("#load").setInputFiles({name:"qa.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});
  await p.waitForFunction(()=>!document.querySelector("#native-docx").disabled);const initial=await savedDossier(p);
  await p.locator('[data-open-part="cv"]').click();
  const panel=p.locator('#editor-panel [data-editor-part="cv"]');await panel.getByRole("tab",{name:"Gestalten"}).click();const range=panel.locator("#cv-motif-opacity");await range.waitFor();
  for(const v of [0,75]){
   await range.fill(String(v));await p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");const d=await savedDossier(p);assert.equal(d.cv.design.bgOpacity,v/100);assert.deepEqual(d.cv.data,initial.cv.data);assert.deepEqual(d.cover,initial.cover);assert.deepEqual(d.letter,initial.letter);
   if(template==="citrus")await p.waitForFunction(v=>Math.abs(Number(getComputedStyle(document.querySelector('#preview [data-document="cv"]')).getPropertyValue("--citrus-rose-strength"))-.64*v/100)<.0001,v);
   else await p.waitForFunction(v=>{const el=document.querySelector('#preview [data-document="cv"] .human-cv-paper > div');return el&&(v===0?Number(getComputedStyle(el).opacity)===0:Number(getComputedStyle(el).opacity)>0);},v);
   for(const format of ["pdf","docx"]){await p.locator("#editor-download").click();await p.locator("#export-all").click();await p.locator(`[data-export-format="${format}"]`).click();const dl=p.waitForEvent("download",{timeout:90000});await p.locator("#export-submit").click();await(await dl).saveAs(join(out,template+"-"+v+"."+format));await p.locator("#export-dialog").waitFor({state:"hidden"});}
  }
  await panel.getByRole("button",{name:"25 % (Standard)"}).click();await p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");assert.equal((await savedDossier(p)).cv.design.bgOpacity,.25);assert.deepEqual(errors,[]);
  console.log(template,"0/75% rendered and exported, reset to 25%");await p.close();
 }
}finally{await browser.close()}
