import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve,join} from "node:path";
import {mkdir,writeFile} from "node:fs/promises";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
import {savedDossier,waitForPersisted} from "./persisted-dossier.mjs";
const [url,out]=process.argv.slice(2);
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
await mkdir(out,{recursive:true});
try{
 for(const [template,layout,positioning] of [["citrus","classic","free"],["modern","modern","free"],["citrus","classic","flow"],["modern","modern","flow"]]){
  const suffix=template+"-"+positioning;
  const p=await browser.newPage({viewport:{width:1280,height:900}});
  const f=modernQaFixture();f.cover.template=f.cv.design.template=f.letter.design.template=template;f.cv.portableState.layout=layout;f.cv.design.colors={};f.letter.design.colors={};f.cover.layout={};
  f.cv.data.sectionLayouts={...f.cv.data.sectionLayouts,person:{page:2,width:"full",positioning,...(positioning==="free"?{x:30,y:45,widthMm:145,heightMm:60}:{})}};
  f.cv.portableState.photoPlacement={mode:"auto",xMm:150,yMm:20,widthMm:34,frameColor:null};
  f.cv.data.person.foto=await p.evaluate(()=>{const c=document.createElement("canvas");c.width=80;c.height=120;const x=c.getContext("2d");x.fillStyle="#dc2218";x.fillRect(0,0,80,120);return c.toDataURL()});
  await p.goto(url);await p.locator("#load").setInputFiles({name:"photo.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});
  await waitForPersisted(p,j=>j?.cv.data.sectionLayouts.person.page===2);
  await p.locator('[data-open-part="cv"]').click();
  const photo=p.locator('#editor-sheets [data-cv-photo-interactive]');
  await photo.waitFor({state:"visible",timeout:20000});
  const before=await photo.evaluate(el=>el.closest('[data-document="cv"]').dataset.cvPage);assert.equal(before,"2");
  if(await p.locator("#editor-form-toggle").getAttribute("aria-expanded")==="true")await p.locator("#editor-form-toggle").click();
  await photo.scrollIntoViewIfNeeded();await photo.click();await p.waitForTimeout(200);
  const r=await photo.boundingBox(),b=await photo.locator('xpath=ancestor::*[@data-document="cv"][1]').boundingBox(),k=b.width/210;
  await p.mouse.move(r.x+r.width/2,r.y+r.height/2);await p.mouse.down();await p.mouse.move(r.x+r.width/2+6*k,r.y+r.height/2+3*k,{steps:5});await p.mouse.up();
  const saved=await waitForPersisted(p,j=>j?.cv.portableState.photoPlacement?.page===2);
  await p.waitForFunction(()=>document.querySelector('#preview [data-cv-page="2"] [data-cv-photo-free]'));
  assert.equal(await p.locator('#preview [data-document="cv"] img[alt="Bewerbungsfoto"]').count(),1);
  assert.deepEqual(saved.cv.data.sectionLayouts.person,f.cv.data.sectionLayouts.person);
  const handle=photo.locator(".photo-resize-handle");await handle.waitFor({state:"visible"});await handle.focus();await p.keyboard.press("ArrowRight");
  await waitForPersisted(p,j=>j?.cv.portableState.photoPlacement?.widthMm>saved.cv.portableState.photoPlacement.widthMm);
  const state=await savedDossier(p);assert.equal(state.cv.portableState.photoPlacement.page,2);
  console.log(template,JSON.stringify(state.cv.portableState.photoPlacement));
  await writeFile(join(out,suffix+".json"),JSON.stringify(state));
  for(const fmt of ["pdf","docx"]){
   await p.locator("#editor-download").click();await p.locator("#export-part").click();await p.locator('[data-export-format="'+fmt+'"]').click();
   try{await p.waitForFunction(()=>!document.querySelector("#export-submit").disabled,undefined,{timeout:20000});}
   catch(e){console.error(await p.locator("#export-check-items").innerText());throw e;}
   const dl=p.waitForEvent("download",{timeout:60000});await p.locator("#export-submit").click();await(await dl).saveAs(join(out,suffix+"."+fmt));await p.locator("#export-dialog").waitFor({state:"hidden"});
  }
  await p.reload();await p.waitForFunction(()=>document.querySelector('#preview [data-cv-page="2"] [data-cv-photo-free]'));assert.equal((await savedDossier(p)).cv.portableState.photoPlacement.page,2);
  await p.close();console.log("PASS",suffix);
 }
}finally{await browser.close();}
