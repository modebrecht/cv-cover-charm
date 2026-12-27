import {clickSaveDraft} from "./editor-action-paths.mjs";
import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve,join} from "node:path";
import {mkdir} from "node:fs/promises";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
import {savedDossier,waitForPersisted} from "./persisted-dossier.mjs";
const [url,out]=process.argv.slice(2);
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
const choices=[["classic","classic"],["sidebar-right","modern","right"],["sidebar-left","modern","left"],["minimal","minimal"],["timeline","timeline"],["editorial","editorial"]];
try{
 await mkdir(out,{recursive:true});
 for(const width of [390,1280]){
  const p=await browser.newPage({viewport:{width,height:900},hasTouch:width===390});const errors=[];p.on("pageerror",e=>errors.push(e.message));
  const f=modernQaFixture();await p.goto(url);await p.locator("#load").setInputFiles({name:"layout.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});
  await p.waitForFunction(()=>!document.querySelector("#native-docx").disabled);await p.locator('[data-open-part="cv"]').click();await p.locator("#cv-tab-design").click();
  const buttons=p.locator("[data-cv-layout-choice]");await buttons.first().waitFor();assert.equal(await buttons.count(),6);
  assert.equal(await p.locator('[data-cv-layout-choice="sidebar-left"]').getAttribute("aria-pressed"),"true");
  const before=await savedDossier(p);
  for(const [key,layout,side] of choices){
   const button=p.locator('[data-cv-layout-choice="'+key+'"]');await button.evaluate(e=>e.scrollIntoView({block:"center"}));
   const pos=await button.evaluate(e=>({top:e.closest("[data-editor-form-scroll]").scrollTop,y:e.getBoundingClientRect().y}));
   await button.click();
   const state=await waitForPersisted(p,v=>v?.cv?.portableState?.layout===layout&&(!side||(v.cv.portableState.infoPosition===(side==="right"?"mirrored":"standard"))));
   await p.waitForFunction(({layout,side})=>{const s=document.querySelector('#preview [data-document="cv"]');return s&&s.dataset.cvPagination!=="pending"&&(side?s.dataset.cvSide===side:layout==="classic"?!s.dataset.cvSide&&!s.dataset.cvVariant:s.dataset.cvVariant===layout);},{layout,side});
   await button.waitFor();assert.equal(await button.getAttribute("aria-pressed"),"true");
   await p.waitForTimeout(200);
   const after=await button.evaluate(e=>({top:e.closest("[data-editor-form-scroll]").scrollTop,y:e.getBoundingClientRect().y,focus:e===document.activeElement}));
   assert.ok(Math.abs(pos.top-after.top)<=2&&Math.abs(pos.y-after.y)<=2,JSON.stringify({key,pos,after}));assert.equal(after.focus,true);
   assert.equal(await p.locator('[data-cv-layout-choice][aria-pressed="true"]').count(),1);
   assert.deepEqual(state.cv.data,before.cv.data);assert.deepEqual(state.cv.design,before.cv.design);assert.deepEqual(state.cover,before.cover);assert.deepEqual(state.letter,before.letter);
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width);
   if(width===1280){
    for(const fmt of ["pdf","docx"]){
      await p.locator("#editor-download").click();await p.locator("#export-all").click();await p.locator('[data-export-format="'+fmt+'"]').click();
      const dl=p.waitForEvent("download",{timeout:45000});await p.locator("#export-submit").click();await (await dl).saveAs(join(out,key+"."+fmt));await p.locator("#export-dialog").waitFor({state:"hidden"});
    }
   }
   console.log(width,key,"OK");
  }
  await p.reload();await p.locator("#cv-tab-design").click();assert.equal(await p.locator('[data-cv-layout-choice="editorial"]').getAttribute("aria-pressed"),"true");
  if(width===1280){
    const state=await savedDossier(p);await p.locator("#editor-menu").click();const dl=p.waitForEvent("download");await clickSaveDraft(p);const file=await dl,bytes=[];for await(const c of await file.createReadStream())bytes.push(c);
    const fresh=await browser.newPage();await fresh.goto(url);await fresh.locator("#load").setInputFiles({name:"roundtrip.json",mimeType:"application/json",buffer:Buffer.concat(bytes)});
    const imported=await waitForPersisted(fresh,v=>v?.cv?.portableState?.layout==="editorial");assert.deepEqual(imported.cv,state.cv);await fresh.close();
  }
  assert.deepEqual(errors,[]);await p.close();
 }
}finally{await browser.close();}
