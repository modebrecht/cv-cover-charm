import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve,join} from "node:path";
import {mkdir,writeFile} from "node:fs/promises";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
import {savedDossier,waitForPersisted} from "./persisted-dossier.mjs";
const [url,out]=process.argv.slice(2),baseline=process.env.BASELINE==="1";
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);const b=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});await mkdir(out,{recursive:true});
const stock=async(p)=>p.evaluate(()=>{const page=document.querySelector('#editor-sheets [data-document="cover"]'),r=page.getBoundingClientRect(),k=210/r.width;return [...page.querySelectorAll("[data-stock-element]")].map(e=>{const x=e.getBoundingClientRect();return {id:e.dataset.freeElement,kind:e.dataset.freeKind,shape:e.dataset.freeShape,x:(x.x-r.x)*k,y:(x.y-r.y)*k,w:x.width*k,h:x.height*k}})});
const near=(a,b,t=1.2)=>Math.abs(a-b)<=t;
async function load(p,template="freundlich"){
 const f=modernQaFixture();f.cover.template=template;f.cover.layout={};f.cover.customs=[];f.cover.data.beruf="Informatikerin EFZ";await p.goto(url);await p.locator("#load").setInputFiles({name:"warm.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});await p.waitForFunction(()=>!document.querySelector("#native-docx").disabled);await p.locator('[data-open-part="cover"]').click();await p.locator("#editor-form-toggle").click();await p.locator("#editor-sheets [data-stock-element]").first().waitFor({state:"visible"});
 await p.waitForFunction(()=>Number(document.querySelector(".editor-preview").style.getPropertyValue("--editor-scale"))>0);
}
async function draw(p,from,to,touch){
 if(touch){const c=await p.context().newCDPSession(p),pt=([x,y])=>[{x:Math.round(x),y:Math.round(y),id:0}];await c.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:pt(from)});await c.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:pt(to)});await c.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});await c.detach();}
 else{await p.mouse.move(...from);await p.mouse.down();await p.mouse.move(...to,{steps:8});await p.mouse.up();}
}
const snap=async(p,name)=>{const dismiss=p.locator("#status-dismiss");if(await dismiss.isVisible())await dismiss.click();await p.screenshot({path:join(out,name+".png"),animations:"disabled"});};
try{
for(const [width,height] of [[390,844],[1280,900]]){
 const p=await b.newPage({viewport:{width,height},hasTouch:width===390});p.setDefaultTimeout(18000);
 await load(p);let all=await stock(p);const circle=all.find(x=>x.kind==="shape"&&x.shape==="circle"&&x.x+x.w>210.1&&x.y<40);
 assert.ok(circle,JSON.stringify(all));console.log("Warm",width,JSON.stringify(circle));
 const shape=p.locator('#editor-sheets [data-free-element="'+circle.id+'"]');
 const page=p.locator('#editor-sheets [data-document="cover"]');
 const start=await page.boundingBox(),k=start.width/210;
 const original=await savedDossier(p);
 await snap(p,"warm-initial-"+width);
 // Use the visible circle centre offset, not the part clipped outside the A4.
 const point=[start.x+(Math.max(0,circle.x)+Math.min(210,circle.x+circle.w))/2*k,start.y+(Math.max(0,circle.y)+Math.min(297,circle.y+circle.h))/2*k];
 const inX=Math.min(210-circle.w-6,circle.x-20),inY=Math.max(5,circle.y+20),dx=(inX-circle.x)*k,dy=(inY-circle.y)*k;
 await draw(p,point,[point[0]+dx,point[1]+dy],width===390);
 const moved=await waitForPersisted(p,v=>v.cover.layout.freundlich?.[circle.id]?.x!==undefined);
 const a=moved.cover.layout.freundlich[circle.id];assert.ok(near(a.x,inX)&&near(a.y,inY),JSON.stringify(a));
 await snap(p,"warm-inside-"+width);
 // Move from visible area back past the right/top edges of the paper.
 const movedPage=await page.boundingBox(),px=movedPage.x+(a.x+circle.w/2)*k,py=movedPage.y+(a.y+circle.h/2)*k;
 await draw(p,[px,py],[px+(circle.x-a.x)*k,py+(circle.y-a.y)*k],width===390);
 const ret=await waitForPersisted(p,v=>v.cover.layout.freundlich?.[circle.id]?.x!==a.x);
 const r=ret.cover.layout.freundlich[circle.id];console.log("Returned",width,JSON.stringify(r));await snap(p,"warm-return-"+width);
 if(!baseline){
  assert.ok(near(r.x,circle.x)&&near(r.y,circle.y),JSON.stringify({r,circle}));assert.deepEqual(ret.cv,original.cv);assert.deepEqual(ret.letter,original.letter);
  const handle=shape.locator(".free-element-resize");const hb=await handle.boundingBox(),paper=await page.boundingBox();
  assert.ok(hb.x>=paper.x&&hb.x+hb.width<=paper.x+paper.width+1&&hb.y+hb.height<=paper.y+paper.height+1,JSON.stringify({hb,paper}));
  assert.equal(await handle.evaluate(e=>{const r=e.getBoundingClientRect();return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===e}),true);
  const hp=[hb.x+hb.width/2,hb.y+hb.height/2];await draw(p,hp,[hp[0]-10*k,hp[1]-10*k],width===390);
  const resized=await waitForPersisted(p,v=>near(v.cover.layout.freundlich?.[circle.id]?.w,150));
  assert.ok(near(resized.cover.layout.freundlich[circle.id].x,circle.x)&&near(resized.cover.layout.freundlich[circle.id].y,circle.y));
  // Precise inspector entry must permit negative values and restore exact default.
  await p.locator("#edit-selected-element").click();const tools=p.locator("#cover-element-tools");await tools.waitFor({state:"visible"});
  const y=p.locator("#cover-element-y"),x=p.locator("#cover-element-x"),w=p.locator("#cover-element-w");
  assert.ok(Number(await y.getAttribute("min"))< -40);assert.ok(Number(await x.getAttribute("max"))>90);
  const set=async(el,val)=>{await el.fill(String(val));await el.dispatchEvent("change");};
  await set(w,160);await waitForPersisted(p,v=>v.cover.layout.freundlich[circle.id].w===160);
  await set(x,90);await waitForPersisted(p,v=>v.cover.layout.freundlich[circle.id].x===90);
  await set(y,-40);await waitForPersisted(p,v=>v.cover.layout.freundlich[circle.id].y===-40);
  await snap(p,"warm-numeric-"+width);
  await p.reload();await p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");const reopened=await savedDossier(p);
  assert.equal(reopened.cover.layout.freundlich[circle.id].x,90);assert.equal(reopened.cover.layout.freundlich[circle.id].y,-40);
  if(width===1280){
   for(const fmt of ["pdf","docx"]){
    await p.waitForFunction(()=>!document.querySelector("#editor-download").disabled);
    await p.locator("#editor-download").click();await p.locator("#export-all").click();await p.locator('[data-export-format="'+fmt+'"]').click();
    await p.waitForFunction(()=>!document.querySelector("#export-submit").disabled);
    const dl=p.waitForEvent("download",{timeout:90000});await p.locator("#export-submit").click();await(await dl).saveAs(join(out,"warm-restored."+fmt));await p.locator("#export-dialog").waitFor({state:"hidden"});
   }
  }
 }
 await p.close();
}
}finally{await b.close();}
