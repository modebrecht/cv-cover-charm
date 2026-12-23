import assert from "node:assert/strict";import {pathToFileURL} from "node:url";import {resolve,join} from "node:path";import {mkdir,readFile} from "node:fs/promises";import {savedDossier} from "./persisted-dossier.mjs";
const [url,out,root]=process.argv.slice(2),{chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href),browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
try{
 await mkdir(out,{recursive:true});
 for(const [width,template] of [[390,"modern"],[768,"citrus"],[1280,"studio3"]]){
  const p=await browser.newPage({viewport:{width,height:900},hasTouch:width===390}),errors=[];p.on("pageerror",e=>errors.push(e.message));
  const f=JSON.parse(await readFile(join(root,"issue287-all-compact","standalone",template,"fixture.json")));
  f.cover.layout={...f.cover.layout,[template]:{kontakt:{hidden:true,color:"#234567"},beilagen:{hidden:true},foto:{hidden:true},name:{color:"#173456"}}};
  await p.goto(url);await p.locator("#load").setInputFiles({name:"qa.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});await p.waitForFunction(()=>!document.querySelector("#native-docx").disabled);const initial=await savedDossier(p);
  await p.locator('[data-open-part="cover"]').click();if(await p.locator("#editor-form-toggle").getAttribute("aria-expanded")==="false")await p.locator("#editor-form-toggle").click();
  const panel=p.locator('#editor-panel [data-editor-part="cover"]');await panel.getByRole("tab",{name:"Gestalten"}).click();
  for(const key of ["kontakt","beilagen","foto"]){
   const b=panel.locator('[data-cover-show-block="'+key+'"]');await b.waitFor({state:"visible"});
   assert.equal(await p.locator('#preview [data-document="cover"] [data-cover-block="'+key+'"]').count(),0);
   await b.click();await b.waitFor({state:"detached"});
   await p.locator('#preview [data-document="cover"] [data-cover-block="'+key+'"]').waitFor({state:"attached"});
  }
  await p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");const d=await savedDossier(p);assert.deepEqual(d.cover.layout[template].kontakt,{hidden:false,color:"#234567"});assert.deepEqual(d.cover.layout[template].name,initial.cover.layout[template].name);assert.deepEqual(d.cover.data,initial.cover.data);assert.deepEqual(d.cv,initial.cv);assert.deepEqual(d.letter,initial.letter);
  for(const format of ["pdf","docx"]){await p.locator("#editor-download").click();await p.locator("#export-part").click();await p.locator('[data-export-format="'+format+'"]').click();const dl=p.waitForEvent("download",{timeout:90000});await p.locator("#export-submit").click();await(await dl).saveAs(join(out,template+"."+format));await p.locator("#export-dialog").waitFor({state:"hidden"});}
  await p.reload();await p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");assert.deepEqual((await savedDossier(p)).cover.layout,d.cover.layout);assert.deepEqual(errors,[]);console.log("PASS",width,template);await p.close();
 }
}finally{await browser.close();}
