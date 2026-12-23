import assert from "node:assert/strict";import {pathToFileURL} from "node:url";import {resolve,join} from "node:path";import {mkdir,writeFile} from "node:fs/promises";
import {modernQaFixture} from "./modern-qa-fixture.mjs";import {citrusQaFixture} from "./citrus-qa-fixture.mjs";import {savedDossier,waitForPersisted} from "./persisted-dossier.mjs";
const [url,out]=process.argv.slice(2),{chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href),browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
try{
 await mkdir(out,{recursive:true});
 for(const [width,template] of [[390,"modern"],[768,"citrus"],[1280,"human"]]){
  const p=await browser.newPage({viewport:{width,height:850},hasTouch:width===390});const errors=[];p.on("pageerror",e=>errors.push(e.message));
  const f=template==="citrus"?citrusQaFixture():modernQaFixture();f.letter.design.template=template;
  await p.goto(url);await p.locator("#load").setInputFiles({name:"qa.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});
  await p.waitForFunction(()=>!document.querySelector("#native-docx").disabled);const initial=await savedDossier(p);
  await p.locator('[data-open-part="letter"]').click();const panel=p.locator('#editor-panel [data-editor-part="letter"]');await panel.getByRole("tab",{name:"Gestalten"}).click();
  const open=async()=>{const box=panel.locator("#letter-document-colors").locator("..");await box.waitFor({state:"attached"});if(!await box.evaluate(e=>e.open))await box.locator("summary").click();};
  await open();await panel.locator("#letter-document-color-paperColor").fill("#f7efd8");await panel.locator("#letter-document-color-textColor").fill("#134b64");
  let d=await waitForPersisted(p,j=>j?.letter.design.paperColor==="#f7efd8"&&j?.letter.design.textColor==="#134b64");
  const read=()=>p.evaluate(()=>{const el=document.querySelector('#preview [data-document="letter"]'),body=el.querySelector('[data-letter-block="body"]');return {paper:getComputedStyle(el).backgroundColor,ink:getComputedStyle(body).color}});
  await p.waitForFunction(()=>getComputedStyle(document.querySelector('#preview [data-document="letter"] [data-letter-block="body"]')).color==="rgb(19, 75, 100)");
  assert.deepEqual(await read(),{paper:"rgb(247, 239, 216)",ink:"rgb(19, 75, 100)"});
  assert.deepEqual(d.cover,initial.cover);assert.deepEqual(d.cv,initial.cv);assert.deepEqual(d.letter.data,initial.letter.data);
  const motif=panel.locator("#letter-motif-opacity");await motif.fill("75");await waitForPersisted(p,j=>j?.letter.design.bgOpacity===.75);
  const returnName=template==="modern"?"Modern":template==="citrus"?"Citrus":"Human";
  await panel.locator('[data-template-choice="'+(template==="modern"?"brief":"modern")+'"]').click();await waitForPersisted(p,j=>j?.letter.design.template!==template);
  d=await savedDossier(p);assert.equal(d.letter.design.paperColor,"#f7efd8");assert.equal(d.letter.design.textColor,"#134b64");assert.equal(d.letter.design.bgOpacity,.75);
  await panel.getByRole("button",{name:returnName,exact:true}).click();await waitForPersisted(p,j=>j?.letter.design.template===template);await open();
  const palette=panel.locator("#letter-palette .palette-preset").first();if(await palette.count())await palette.click();
  d=await savedDossier(p);assert.equal(d.letter.design.paperColor,"#f7efd8");assert.equal(d.letter.design.textColor,"#134b64");
  await writeFile(join(out,template+".json"),JSON.stringify(d));
  for(const format of ["pdf","docx"]){await p.locator("#editor-download").click();await p.locator("#export-part").click();await p.locator('[data-export-format="'+format+'"]').click();const dl=p.waitForEvent("download",{timeout:30000});await p.locator("#export-submit").click();const downloaded=await Promise.race([dl,p.locator("#export-dialog [role=alert]").waitFor({state:"visible",timeout:30000}).then(async()=>{throw Error(await p.locator("#export-dialog [role=alert]").innerText());})]);await downloaded.saveAs(join(out,template+"."+format));await p.locator("#export-dialog").waitFor({state:"hidden"});}
  await p.reload();await p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");await panel.getByRole("tab",{name:"Gestalten"}).click();await open();
  assert.equal(await panel.locator("#letter-document-color-paperColor").inputValue(),"#f7efd8");assert.equal(await panel.locator("#letter-document-color-textColor").inputValue(),"#134b64");
  await panel.locator("#letter-document-colors").getByRole("button",{name:"Automatisch",exact:true}).nth(0).click();await panel.locator("#letter-document-colors").getByRole("button",{name:"Automatisch",exact:true}).nth(1).click();await waitForPersisted(p,j=>j?.letter.design.paperColor===null&&j?.letter.design.textColor===null);
  await motif.locator("..").getByRole("button",{name:"25 % (Standard)"}).click();await waitForPersisted(p,j=>j?.letter.design.bgOpacity===.25);
  assert.deepEqual(errors,[]);console.log("PASS",width,template);await p.close();
 }
}finally{await browser.close();}
