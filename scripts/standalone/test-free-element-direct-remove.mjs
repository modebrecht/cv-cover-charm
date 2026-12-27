import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve,join} from "node:path";
import {mkdir} from "node:fs/promises";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
import {savedDossier,waitForPersisted} from "./persisted-dossier.mjs";
const [url,out]=process.argv.slice(2),baseline=process.env.BASELINE==="1";
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const b=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});await mkdir(out,{recursive:true});
const fields=(v,s)=>s==="cover"?v.cover.customs:s==="cv"?v.cv.elements:v.letter.design.freeElements?.items;
try{
 for(const width of [390,1280]){
  const p=await b.newPage({viewport:{width,height:900},hasTouch:width===390}),errors=[];
  p.on("pageerror",e=>errors.push(e.message));p.setDefaultTimeout(20000);
  const f=modernQaFixture();f.cover.template="freundlich";f.cover.customs=[];f.cover.layout={};f.cv.elements=[];delete f.letter.design.freeElements;
  await p.goto(url);await p.locator("#load").setInputFiles({name:"test.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});
  await p.waitForFunction(()=>!document.querySelector("#native-docx").disabled);
  for(const scope of ["cover","cv","letter"]){
   if(await p.locator("#editor-menu").isVisible()){await p.locator("#editor-menu").click();await p.locator('[data-editor-open="'+scope+'"]').click();}
   else await p.locator('[data-open-part="'+scope+'"]').click();
   if(await p.locator("#editor-form-toggle").getAttribute("aria-expanded")==="false")await p.locator("#editor-form-toggle").click();
   await p.locator("#"+scope+"-tab-design").click();
   const tools=p.locator("#"+scope+"-element-tools"),details=tools.locator("xpath=ancestor::details[1]");
   if(!await details.evaluate(e=>e.open))await details.locator(":scope > summary").click();
   await p.locator("#"+scope+"-element-add").click();await tools.locator('[data-free-add="rect"]').click();
   const before=await waitForPersisted(p,v=>fields(v,scope)?.length===1);
   const id=fields(before,scope)[0].id;
   // Select from the page, not the inspector.
   if(await p.locator("#editor-form-toggle").getAttribute("aria-expanded")==="true")await p.locator("#editor-form-toggle").click();
   const shape=p.locator('#editor-sheets [data-free-element="'+id+'"]');await shape.waitFor({state:"visible"});
   if(width===390)await shape.tap();else await shape.click();
   await shape.locator(".free-element-resize").waitFor({state:"visible"});
   const remove=p.locator("#remove-selected-element"),dismiss=p.locator("#status-dismiss");if(await dismiss.isVisible())await dismiss.click();
   await p.screenshot({path:join(out,scope+"-"+width+".png"),animations:"disabled"});
   if(baseline){await p.close();break;}
   assert.equal(await remove.getAttribute("aria-label"),"Element löschen");
   const rect=await remove.boundingBox();assert.ok(rect.width>=29&&rect.height>=29&&rect.height<=30);
   if(width===1280&&scope==="cv"){await shape.focus();await p.keyboard.press("Delete");}else if(width===390)await remove.tap();else await remove.click();
   const after=await waitForPersisted(p,v=>(fields(v,scope)?.length??0)===0);
   for(const other of ["cover","cv","letter"].filter(x=>x!==scope))assert.deepEqual(after[other],before[other]);
   await shape.waitFor({state:"detached"});await remove.waitFor({state:"hidden"});
   await p.locator("#editor-history summary").click();const entry=p.locator("#history-entries [data-history-version]").first();assert.match(await entry.innerText(),/gelöscht/i);await entry.click();
   await waitForPersisted(p,v=>fields(v,scope)?.some(x=>x.id===id));await shape.waitFor({state:"visible"});
   if(scope==="cover"){
    // Stock elements are hidden, not removed from the template.
    if(await p.locator("#editor-form-toggle").getAttribute("aria-expanded")==="true")await p.locator("#editor-form-toggle").click();
    const stock=p.locator('#editor-sheets [data-free-element="decor-large-circle"]');
    await stock.waitFor({state:"visible"});
    const point=await stock.evaluate(e=>{const r=e.getBoundingClientRect(),p=e.closest("[data-document]").getBoundingClientRect();for(let y=Math.max(r.top,p.top)+20;y<Math.min(r.bottom,p.bottom,innerHeight)-10;y+=20)for(let x=Math.max(r.left,p.left)+20;x<Math.min(r.right,p.right,innerWidth)-10;x+=20)if(document.elementFromPoint(x,y)===e)return {x,y};return null;});
    assert.ok(point,"visible part of the stock circle");if(width===390)await p.touchscreen.tap(point.x,point.y);else await p.mouse.click(point.x,point.y);
    await remove.waitFor({state:"visible"});assert.equal(await remove.getAttribute("aria-label"),"Element ausblenden");
    if(await dismiss.isVisible())await dismiss.click();await p.screenshot({path:join(out,"stock-"+width+".png"),animations:"disabled"});await remove.click();
    await waitForPersisted(p,v=>v.cover.layout.freundlich["decor-large-circle"]?.hidden===true);
    await stock.waitFor({state:"detached"});
    await p.locator("#editor-history summary").click();const recovery=p.locator("#history-entries [data-history-version]").first();await recovery.click();
    await waitForPersisted(p,v=>!v.cover.layout.freundlich?.["decor-large-circle"]?.hidden);await stock.waitFor({state:"visible"});
   }
   await p.reload();await p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");assert.ok(fields(await savedDossier(p),scope).some(x=>x.id===id));
   console.log("PASS",width,scope,"select, remove/hide, history, reload");
  }
  if(!baseline){assert.deepEqual(errors,[]);await p.close();}
 }
}finally{await b.close()}
