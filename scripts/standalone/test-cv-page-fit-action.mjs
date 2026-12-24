import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve,join} from "node:path";
import {mkdir,writeFile,readFile} from "node:fs/promises";
import {citrusQaFixture} from "./citrus-qa-fixture.mjs";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
import {savedDossier} from "./persisted-dossier.mjs";
const [url,out]=process.argv.slice(2),{chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const b=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
try{
 await mkdir(out,{recursive:true});
 for(const [width,fixture] of [[390,citrusQaFixture()],[768,modernQaFixture()],[1280,modernQaFixture("long")]]){
  const p=await b.newPage({viewport:{width,height:850},hasTouch:width<768}),errors=[],outbound=[];
  p.on("pageerror",e=>errors.push(e.message));p.on("request",r=>{if(!r.url().startsWith(url)&&!/^(blob|data):/.test(r.url()))outbound.push(r.url())});
  await p.goto(url);const upload=async(f)=>{await p.locator("#load").setInputFiles({name:"qa.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});await p.waitForFunction(()=>!document.querySelector("#native-docx").disabled&&document.body.dataset.dossierSaveState==="saved");};
  await upload(fixture);
  assert.equal(await p.locator("#cv-page-fit-control").getAttribute("hidden"),"");
  await p.locator('[data-open-part="cv"]').click();
  const pages=()=>p.locator('#preview > [data-document="cv"]').count();
  const act=async(mode)=>{
   await p.locator("#editor-menu").click();
   const control=p.locator("[data-cv-fit="+mode+"]");await control.click();
   assert.equal(await p.locator("#editor-menu").getAttribute("aria-expanded"),"false");
   assert.ok(await p.locator("#editor-menu").evaluate(e=>document.activeElement===e));
   await p.waitForFunction(()=>!document.querySelector("[data-cv-fit]").disabled&&document.body.dataset.dossierSaveState==="saved",{},{timeout:60000});
   await p.waitForFunction(()=>Array.from(document.querySelectorAll('#preview > [data-document="cv"]')).every(e=>e.dataset.cvPagination==="ready"));
   return pages();
  };
  const baseline=await savedDossier(p);const oldPages=await pages();
  const rendered=async(label,n)=>{
   await p.waitForFunction(()=>!document.querySelector("#editor-download").disabled);
   const anchors=await p.evaluate(()=>[...document.querySelectorAll('#preview > [data-document="cv"]')].flatMap((page,index)=>{
    const box=page.getBoundingClientRect(),factor=210/box.width;
    return [...page.querySelectorAll('[data-dossier-field-id]')].flatMap(e=>{
      const text=e.textContent.trim();if(!text||text.length>60||text.includes("\n")||e.querySelector('[data-dossier-field-id]'))return [];
      const r=document.createRange();r.selectNodeContents(e);const rects=[...r.getClientRects()].filter(q=>q.width&&q.height);if(rects.length!==1)return [];
      const q=rects[0];return [{id:e.dataset.dossierFieldId,text,page:index,x:(q.left-box.left)*factor,y:(q.top-box.top)*factor}];
    });
   }));
   for(const fmt of ["pdf","docx"]){
    await p.locator("#editor-download").click();await p.locator("#export-part").click();await p.locator('[data-export-format="'+fmt+'"]').click();
    const dl=p.waitForEvent("download",{timeout:90000});await p.locator("#export-submit").click();await(await dl).saveAs(join(out,width+"-"+label+"."+fmt));await p.locator("#export-dialog").waitFor({state:"hidden"});
   }await writeFile(join(out,width+"-"+label+".json"),JSON.stringify({pages:n,anchors,dossier:await savedDossier(p)}));
  };
  assert.equal(await act("two"),2);await rendered("two",2);
  if(oldPages===1){assert.equal(await act("one"),1);await rendered("one",1);assert.equal(await act("auto"),1);}
  else{const n=await act("auto");assert.ok(n===1||n===2);await rendered("auto",n);}
  const after=await savedDossier(p);for(const k of ["schule","erfahrung","sprachen","referenzen","person"])assert.deepEqual(after.cv.data[k],baseline.cv.data[k]);assert.deepEqual(after.cover,baseline.cover);assert.deepEqual(after.letter,baseline.letter);
  await p.reload();await p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");assert.deepEqual((await savedDossier(p)).cv,after.cv);
  if(width===1280){
   const tooLong=modernQaFixture("long");const row=tooLong.cv.data.erfahrung[0];tooLong.cv.data.erfahrung=Array.from({length:40},(_,i)=>({...row,id:"qa-"+i,titel:"Praxisstation "+i}));
   await upload(tooLong);if(!await p.locator("#editor-menu").isVisible())await p.locator('[data-open-part="cv"]').click();
   const preserved=await savedDossier(p),n=await pages();assert.ok(n>2);assert.equal(await act("one"),n);assert.deepEqual((await savedDossier(p)).cv,preserved.cv);
   const boundary=modernQaFixture();const exemplar=boundary.cv.data.erfahrung[0];
   boundary.cv.data.erfahrung=Array.from({length:9},(_,i)=>({...exemplar,id:"fit-nine-"+i,titel:"Praxisstation "+(i+1)}));
   await upload(boundary);const boundaryBefore=await savedDossier(p);assert.equal(await pages(),2);
   if(!await p.locator("#editor-menu").isVisible())await p.locator('[data-open-part="cv"]').click();
   const fitted=await act("one");assert.equal(fitted,1);await rendered("reduced-one",1);
   const compact=await savedDossier(p);assert.ok(compact.cv.design.bodyScale>=.82&&compact.cv.design.bodyScale<1);assert.deepEqual(compact.cv.data.erfahrung,boundaryBefore.cv.data.erfahrung);
   const fixed=JSON.parse(await readFile(new URL("../../tests/fixtures/standalone/combined-long-images.json",import.meta.url),"utf8"));
   await upload(fixed);if(!await p.locator("#editor-menu").isVisible())await p.locator('[data-open-part="cv"]').click();
   const original=await savedDossier(p),fixedCount=await pages();assert.equal(await act("one"),fixedCount);
   assert.deepEqual((await savedDossier(p)).cv,original.cv);assert.match(await p.locator("#status").innerText(),/Frei platzierte Inhalte/);
  }
  assert.deepEqual(errors,[]);assert.deepEqual(outbound,[]);console.log(JSON.stringify({width,oldPages,two:true,one:oldPages===1,auto:true,preserved:true,reload:true}));await p.close();
 }
}finally{await b.close()}
