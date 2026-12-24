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
  const width=Number(process.env.UI_WIDTH??[390,768,1280][i%3]),p=await browser.newPage({viewport:{width,height:900},hasTouch:width===390});
  const errors=[];p.on("pageerror",e=>errors.push(e.message));
  try{
   const f=JSON.parse(await readFile(join(process.env.CV_FIXTURE_DIR??"../fixtures/compact",t,"fixture.json"),"utf8"));
   if(process.env.FREE_TWO_REFS==="1"){
     const ref=f.cv.data.referenzen[0];f.cv.data.referenzen=[ref,{...ref,id:"qa-ref2",name:"Frau Anna Muster",funktion:"Ausbildungsleitung",telefon:"079 222 33 44"}];f.cv.data.referencesSideBySide=true;
   }
   await p.goto(url);await p.locator("#load").setInputFiles({name:"qa.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});
   await p.waitForFunction(()=>!document.querySelector("#native-docx").disabled);
   await p.locator('[data-open-part="cv"]').click();
   if(await p.locator("#editor-form-toggle").getAttribute("aria-expanded")==="false")await p.locator("#editor-form-toggle").click();
   const initial=await savedDossier(p);
   const key=process.env.FREE_KEY??"hobbys";
   const card=p.locator('[data-cv-rubric="'+key+'"]');
   if(!await card.evaluate(e=>e.open))await card.locator(":scope > summary").click();
   await card.locator("[data-rubric-width]").selectOption(process.env.FREE_PRESET??"half");
   await card.locator("[data-rubric-position]").selectOption("free");
   const set=async(k,value)=>{const n=card.locator('[data-rubric-free-field="'+k+'"]');await n.fill(String(value));await n.press("Tab");};
   const requested={x:35,y:Number(process.env.FREE_Y??50),widthMm:Number(process.env.FREE_WIDTH??70),heightMm:18};
   for(const [k,v] of Object.entries(requested))await set(k,v);
   const pageNo=process.env.FREE_PAGE??"2";await card.locator("[data-rubric-page]").selectOption(pageNo);
   if(process.env.FREE_MULTI==="1"){
     const other=p.locator('[data-cv-rubric="staerken"]');if(!await other.evaluate(e=>e.open))await other.locator(":scope > summary").click();
     await other.locator("[data-rubric-width]").selectOption("half");await other.locator("[data-rubric-position]").selectOption("free");
     for(const [k,v] of Object.entries({x:110,y:90,widthMm:70,heightMm:22})){
       const n=other.locator('[data-rubric-free-field="'+k+'"]');await n.fill(String(v));await n.press("Tab");
     }
     await other.locator("[data-rubric-page]").selectOption("2");
   }
   await p.waitForFunction(()=>[...document.querySelectorAll('#preview [data-document="cv"]')].every(p=>p.dataset.cvPagination==="ready")&&!document.querySelector('#preview [data-cv-pagination="pending"]')&&!!document.querySelector('#preview [data-cv-free-section][data-cv-free-box]'));
   const box=await p.locator('#preview [data-cv-free-section="'+key+'"]').evaluate(e=>JSON.parse(e.dataset.cvFreeBox));
   assert.ok(Math.abs(box.x-Math.max(box.minX,Math.min(box.maxX,requested.x)))<.1&&Math.abs(box.y-Math.max(box.minY,Math.min(box.maxY,requested.y)))<.1,JSON.stringify(box));
   const d=await savedDossier(p);assert.deepEqual(d.cover,initial.cover);assert.deepEqual(d.letter,initial.letter);
   assert.equal(d.cv.data.sectionLayouts[key].positioning,"free");
   assert.equal(d.cv.data.sectionLayouts[key].page,Number(pageNo));
   const anchors=await p.evaluate(()=>[...document.querySelectorAll('#preview [data-document="cv"]')].flatMap((page,index)=>{
    const b=page.getBoundingClientRect(),k=210/b.width;
    return [...page.querySelectorAll('[data-dossier-field-id]')].flatMap(e=>{
      if(!e.textContent.trim())return [];
      const range=document.createRange();range.selectNodeContents(e);
      const r=range.getClientRects()[0];return r?[{id:e.dataset.dossierFieldId,text:e.textContent,page:index,x:(r.x-b.x)*k,y:(r.y-b.y)*k,w:r.width*k,h:r.height*k,free:!!e.closest("[data-cv-free-section]")}]:[];
    })
   }));
   const pages=await p.locator('#preview [data-document="cv"]').count();
   await p.setViewportSize({width:1280,height:1200});
   const oldStyle=await p.locator("#preview").evaluate(el=>{const old=el.getAttribute("style");for(const [k,v] of Object.entries({position:"relative",inset:"auto",left:"auto",top:"auto",width:"794px",visibility:"visible",opacity:"1",display:"block","pointer-events":"auto"}))el.style.setProperty(k,v,"important");return old;});
   const sheets=p.locator('#preview [data-document="cv"]');
   for(let k=0;k<pages;k++)await sheets.nth(k).screenshot({path:join(out,t+"-"+k+".png"),animations:"disabled"});
   await p.locator("#preview").evaluate((el,old)=>old===null?el.removeAttribute("style"):el.setAttribute("style",old),oldStyle);
   await p.setViewportSize({width,height:900});
   await writeFile(join(out,t+"-project.json"),JSON.stringify(d));
   await writeFile(join(out,t+".json"),JSON.stringify({template:t,width,box,pages,anchors},null,2));
   for(const ext of ["pdf","docx"]){
    await p.locator("#editor-download").click();await p.locator("#export-part").click();await p.locator('[data-export-format="'+ext+'"]').click();
    await p.waitForFunction(()=>!document.querySelector("#export-submit").disabled,{},{timeout:6000}).catch(async e=>{throw Error(await p.locator("#export-dialog").innerText())});
    const dl=p.waitForEvent("download",{timeout:30000});await p.locator("#export-submit").click();await (await dl).saveAs(join(out,t+"."+ext));
    await p.locator("#export-dialog").waitFor({state:"hidden"});
   }
   if(process.env.FREE_INTERACTIVE==="1"){
      // Touch/keyboard geometry persists without mutating semantic content.
      if(width===390&&await p.locator("#editor-form-toggle").getAttribute("aria-expanded")==="true")await p.locator("#editor-form-toggle").click();
      const el=p.locator('#editor-sheets [data-cv-free-section="'+key+'"]');
      await el.scrollIntoViewIfNeeded();await el.focus();
      const scrollBefore=await p.locator(".editor-preview").evaluate(e=>e.scrollTop);
      await el.press("ArrowDown");
      await p.waitForFunction(([key,y])=>Math.abs(JSON.parse(document.querySelector('#preview [data-cv-free-section="'+key+'"]').dataset.cvFreeBox).y-y)<.1,[key,box.y+2]);
      await p.waitForFunction(([key,y])=>Math.abs(JSON.parse(document.querySelector('#editor-sheets [data-cv-free-section="'+key+'"]').dataset.cvFreeBox).y-y)<.1,[key,box.y+2]);
      assert.ok(Math.abs(await p.locator(".editor-preview").evaluate(e=>e.scrollTop)-scrollBefore)<=2,"Rubrik verschiebt die Dokumentvorschau");
      const current=await el.evaluate(e=>JSON.parse(e.dataset.cvFreeBox));
      const bounds=await el.boundingBox(),paper=await el.locator("xpath=ancestor::*[@data-document='cv']").boundingBox();
      const dx=10*paper.width/210,dy=5*paper.width/210;
      await p.mouse.move(bounds.x+bounds.width/2,bounds.y+bounds.height/2);await p.mouse.down();await p.mouse.move(bounds.x+bounds.width/2+dx,bounds.y+bounds.height/2+dy,{steps:5});await p.mouse.up();
      await p.waitForFunction(([key,x,y])=>{const b=JSON.parse(document.querySelector('#preview [data-cv-free-section="'+key+'"]').dataset.cvFreeBox);return Math.abs(b.x-x)<.3&&Math.abs(b.y-y)<.3;},[key,Math.min(current.maxX,current.x+10),Math.min(current.maxY,current.y+5)]);
      await p.waitForFunction(([key,x])=>{const e=document.querySelector('#editor-sheets [data-cv-free-section="'+key+'"]');return e?.dataset.cvFreeBox&&Math.abs(JSON.parse(e.dataset.cvFreeBox).x-x)<.3;},[key,Math.min(current.maxX,current.x+10)]);
      await el.locator(".free-rubric-resize").focus();await el.locator(".free-rubric-resize").press("ArrowRight");
      await p.waitForFunction(key=>JSON.parse(document.querySelector('#preview [data-cv-free-section="'+key+'"]').dataset.cvFreeBox).widthMm>71,key);
      await p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");await p.reload();
      await p.waitForFunction(()=>document.querySelector('#preview [data-cv-free-section]')?.dataset.cvFreeBox);
      const restored=await savedDossier(p);
      assert.ok(restored.cv.data.sectionLayouts[key].y>box.y);
      assert.deepEqual(restored.cv.data[key],initial.cv.data[key]);
      if(!await p.locator("#editor-form-toggle").isVisible())await p.locator('[data-open-part="cv"]').click();
      if(await p.locator("#editor-form-toggle").getAttribute("aria-expanded")==="false")await p.locator("#editor-form-toggle").click();
      const second=p.locator('[data-cv-rubric="staerken"]');
      if(!await second.evaluate(e=>e.open))await second.locator(":scope > summary").click();
      await second.locator("[data-rubric-width]").selectOption("half");await second.locator("[data-rubric-position]").selectOption("free");
      for(const [k,v] of Object.entries({x:restored.cv.data.sectionLayouts[key].x,y:restored.cv.data.sectionLayouts[key].y,widthMm:70,heightMm:18})){
        const n=second.locator('[data-rubric-free-field="'+k+'"]');await n.fill(String(v));await n.press("Tab");
      }
      await second.locator("[data-rubric-page]").selectOption("2");
      await p.waitForFunction(()=>document.querySelector("#cv-form-layout-warnings").textContent.includes("überlappen sich deutlich"));
      await p.locator("#editor-download").click();await p.locator("#export-part").click();await p.locator('[data-export-format="docx"]').click();
      await p.waitForFunction(()=>/Rubrik(?:position)? lässt sich in Word nicht sicher abbilden/.test(document.querySelector("#export-dialog").textContent));
      assert.equal(await p.locator("#export-submit").isDisabled(),true);
      await p.locator('[data-export-format="pdf"]').click();await p.waitForFunction(()=>!document.querySelector("#export-submit").disabled);
      await p.locator("#export-close").click();
      await second.locator("[data-rubric-position]").selectOption("flow");
      await p.waitForFunction(()=>!document.querySelector('#preview [data-cv-free-section="staerken"]'));
      assert.equal(await p.locator('#preview [data-cv-section="staerken"]').count(),1);
   }
   console.log(JSON.stringify({template:t,width,passed:true,box,pages}));
  }catch(e){console.log(JSON.stringify({template:t,error:String(e),errors}));await p.screenshot({path:join(out,t+"-error.png")}).catch(()=>{});}
  finally{await p.close()}
 }
}finally{await browser.close()}
