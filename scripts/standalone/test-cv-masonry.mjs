import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve,join} from "node:path";
import {readFile,mkdir,writeFile} from "node:fs/promises";
import {savedDossier} from "./persisted-dossier.mjs";
const [url,out,...templates]=process.argv.slice(2);
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
try{
 await mkdir(out,{recursive:true});
 for(const [i,t] of templates.entries()){
  const width=[390,768,1280][i%3],p=await browser.newPage({viewport:{width,height:900},hasTouch:width===390});
  const keys=(process.env.HALF_KEYS??"sprachen,hobbys,staerken,referenzen").split(",");const errors=[];p.on("pageerror",e=>errors.push(e.message));
  try{
   const f=JSON.parse(await readFile(join(process.env.CV_FIXTURE_DIR??"../fixtures/compact",t,"fixture.json"),"utf8"));
   if(process.env.HALF_REFERENCES==="1"){
     const ref=f.cv.data.referenzen[0];f.cv.data.referenzen=[ref,{...ref,id:"qa-ref2",name:"Frau Anna Muster",funktion:"Ausbildungsleitung",telefon:"079 222 33 44"}];f.cv.data.referencesSideBySide=true;
   }
   if(process.env.HALF_PRECEDING_LONG==="1"){const sample=f.cv.data.erfahrung[0];f.cv.data.erfahrung=Array.from({length:14},(_,i)=>({...sample,id:"half-practice-"+i,titel:"Praxisstation "+(i+1)}));}
   if(process.env.HALF_MARGINS==="1")f.pageMargins={...f.pageMargins,cv:{top:24,left:24,right:24,bottom:18}};
   if(process.env.HALF_LONG==="1"){f.cv.data.hobbys=Array.from({length:35},(_,i)=>"Interesse "+(i+1)+" – Programmieren kleiner Spiele");f.cv.data.staerken=Array.from({length:17},(_,i)=>"Stärke "+(i+1)+" – Zuverlässig im Team");}
   await p.goto(url);await p.locator("#load").setInputFiles({name:"qa.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});
   await p.waitForFunction(()=>!document.querySelector("#native-docx").disabled);
   await p.locator('[data-open-part="cv"]').click();
   if(await p.locator("#editor-form-toggle").getAttribute("aria-expanded")==="false")await p.locator("#editor-form-toggle").click();
   const initial=await savedDossier(p);
   for(const key of keys){
    const card=p.locator('[data-cv-rubric="'+key+'"]');if(!await card.evaluate(e=>e.open))await card.locator(":scope > summary").click();
    if(process.env.HALF_COMPARE_ROWS==="1")await card.locator("[data-rubric-width]").selectOption("half");
    else{
      await card.locator("[data-rubric-position]").selectOption("masonry");
      assert.equal(await card.locator("[data-rubric-width]").inputValue(),"half");
      assert.equal(await card.locator("[data-rubric-position]").inputValue(),"masonry");
    }
    if(process.env.HALF_PAGE2==="1")await card.locator("[data-rubric-page]").selectOption("2");
   }
   let rowBaseline;
   const layoutExtent=()=>p.evaluate(()=>[...document.querySelectorAll('#preview [data-document="cv"]')].map(page=>{const b=page.getBoundingClientRect(),k=210/b.width;return Math.max(0,...[...page.querySelectorAll('[data-cv-half-row]')].map(r=>(r.getBoundingClientRect().bottom-b.y)*k));}));
   if(process.env.HALF_COMPARE_ROWS==="1"){
     await p.waitForFunction(()=>[...document.querySelectorAll('#preview [data-document="cv"]')].every(p=>p.dataset.cvPagination==="ready"));
     rowBaseline=await layoutExtent();
     for(const key of keys){
       const card=p.locator('[data-cv-rubric="'+key+'"]');if(!await card.evaluate(e=>e.open))await card.locator(":scope > summary").click();
       await card.locator("[data-rubric-position]").selectOption("masonry");
     }
   }
   await p.waitForFunction(()=>[...document.querySelectorAll('#preview [data-document="cv"]')].every(p=>p.dataset.cvPagination==="ready")&&!!document.querySelector('#preview [data-cv-masonry-balanced]'));
   const before=await p.evaluate(()=>[...document.querySelectorAll('#preview [data-document="cv"]')].flatMap((page,index)=>{
    const b=page.getBoundingClientRect(),k=210/b.width;
    return [...page.querySelectorAll('[data-cv-masonry-lane]')].flatMap(lane=>[...lane.children].map(el=>{const r=el.getBoundingClientRect();return {key:el.dataset.cvSection,lane:lane.dataset.cvMasonryLane,page:index,x:(r.x-b.x)*k,y:(r.y-b.y)*k,w:r.width*k,h:r.height*k};}));
   }));
   assert.equal(new Set(before.map(v=>v.key)).size,keys.length);
   assert.equal(new Set(before.map(v=>v.lane)).size,2);
   for(const r of before)for(const other of before)if(r!==other&&r.page===other.page&&r.lane===other.lane&&r.y<other.y)assert.ok(r.y+r.h<=other.y+.1,JSON.stringify({r,other}));
   const masonryExtent=await layoutExtent();
   const d=await savedDossier(p);assert.deepEqual(d.cover,initial.cover);assert.deepEqual(d.letter,initial.letter);assert.deepEqual(d.cv.data.hobbys,initial.cv.data.hobbys);for(const key of keys){assert.equal(d.cv.data.sectionLayouts[key].width,"half");assert.equal(d.cv.data.sectionLayouts[key].packing,"masonry");}
   for(const ext of ["pdf","docx"]){
    await p.locator("#editor-download").click();await p.locator("#export-part").click();await p.locator('[data-export-format="'+ext+'"]').click();
    await p.waitForFunction(()=>!document.querySelector("#export-submit").disabled,{},{timeout:6000}).catch(async e=>{throw Error(await p.locator("#export-dialog").innerText())});
    const dl=p.waitForEvent("download",{timeout:30000});await p.locator("#export-submit").click();await (await dl).saveAs(join(out,t+"."+ext));
    await p.locator("#export-dialog").waitFor({state:"hidden"});
   }
   const anchors=await p.evaluate(()=>[...document.querySelectorAll('#preview [data-document="cv"]')].flatMap((page,index)=>{
    const b=page.getBoundingClientRect(),k=210/b.width;
    return [...page.querySelectorAll('[data-dossier-field-id]')].flatMap(e=>{
      if(!e.textContent.trim())return [];
      const range=document.createRange();range.selectNodeContents(e);
      const r=range.getClientRects()[0];return r?[{id:e.dataset.dossierFieldId,text:e.textContent,page:index,x:(r.x-b.x)*k,y:(r.y-b.y)*k}]:[];
    })
   }));
   const pages=await p.locator('#preview [data-document="cv"]').count();
   if(process.env.HALF_ROUNDTRIP==="1"){
      await p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");await p.reload();
      await p.waitForFunction(()=>!document.querySelector("#native-docx").disabled);
      if(!await p.locator("#editor-form-toggle").isVisible())await p.locator('[data-open-part="cv"]').click();
      if(await p.locator("#editor-form-toggle").getAttribute("aria-expanded")==="false")await p.locator("#editor-form-toggle").click();
      const check=await savedDossier(p);
      for(const key of keys){assert.equal(check.cv.data.sectionLayouts[key].width,"half");assert.equal(check.cv.data.sectionLayouts[key].packing,"masonry");}
      await p.locator("#editor-download").click();const dl=p.waitForEvent("download");await p.locator("#export-save-draft").click();const file=await dl;
      const draftPath=join(out,t+"-draft.json");await file.saveAs(draftPath);
      const draft=JSON.parse(await readFile(draftPath,"utf8"));
      for(const key of keys){assert.equal(draft.cv.data.sectionLayouts[key].width,"half");assert.equal(draft.cv.data.sectionLayouts[key].packing,"masonry");}
      await p.locator("#export-dialog").waitFor({state:"hidden"});await p.locator("#load").setInputFiles(draftPath);
      await p.waitForFunction(()=>!document.querySelector("#native-docx").disabled);
      if(!await p.locator("#editor-form-toggle").isVisible())await p.locator('[data-open-part="cv"]').click();
      if(await p.locator("#editor-form-toggle").getAttribute("aria-expanded")==="false")await p.locator("#editor-form-toggle").click();
      for(const key of keys){
        const card=p.locator('[data-cv-rubric="'+key+'"]');if(!await card.evaluate(e=>e.open))await card.locator(":scope > summary").click();
        assert.equal(await card.locator("[data-rubric-width]").inputValue(),"half");
        assert.equal(await card.locator("[data-rubric-position]").inputValue(),"masonry");
        await card.locator("[data-rubric-width]").selectOption("full");
      }
      await p.waitForFunction(()=>!document.querySelector('#preview [data-cv-half-row]'));
      const reset=await savedDossier(p);
      assert.deepEqual(reset.cover,initial.cover);assert.deepEqual(reset.letter,initial.letter);
      for(const key of keys)assert.equal(reset.cv.data.sectionLayouts[key].width,"full");
      for(const key of ["hobbys","staerken","schule","erfahrung","sprachen","referenzen","customSections"])assert.deepEqual(reset.cv.data[key],initial.cv.data[key]);
      // fixture is output separately, not an anchor score input
      await import("node:fs/promises").then(fs=>fs.rm(draftPath));
   }
   await writeFile(join(out,t+".json"),JSON.stringify({template:t,width,before,pages,anchors,rowBaseline,masonryExtent},null,2));console.log(JSON.stringify({template:t,width,passed:true,before}));
  }catch(e){console.log(JSON.stringify({template:t,error:String(e),errors}));await p.screenshot({path:join(out,t+"-error.png")}).catch(()=>{});}
  finally{await p.close()}
 }
}finally{await browser.close()}
