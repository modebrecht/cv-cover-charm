import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve,join} from "node:path";
import {mkdir} from "node:fs/promises";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
import {savedDossier,waitForPersisted} from "./persisted-dossier.mjs";
const [url,out]=process.argv.slice(2);
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
if(out)await mkdir(out,{recursive:true});
try{
 for(const scope of ["cover","cv","letter"]){
  const p=await browser.newPage({viewport:{width:390,height:850},hasTouch:true});
  const errors=[];p.on("pageerror",e=>errors.push(e.message));
  const f=modernQaFixture();f.cover.customs=[];f.cover.layout={};f.cv.elements=[];f.cv.elementStyles={};delete f.letter.design.freeElements;
  const fields=v=>scope==="cover"?v.cover.customs:v[scope].elements??v.letter.design.freeElements?.items??[];
  const style=(v,id)=>scope==="cover"?v.cover.layout.modern?.[id]:scope==="cv"?v.cv.elementStyles?.[id]:v.letter.design.freeElements?.styles?.[id];
  const el=key=>"#"+scope+"-element-"+key;
  await p.goto(url);await p.locator("#load").setInputFiles({name:"history.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});
  await p.waitForFunction(()=>!document.querySelector("#native-docx").disabled);
  await p.locator('[data-open-part="'+scope+'"]').click();await p.locator("#"+scope+"-tab-design").click();
  const tools=p.locator(el("tools"));await tools.waitFor({state:"attached"});
  const open=async()=>{if(await p.locator("#editor-form-toggle").getAttribute("aria-expanded")==="false")await p.locator("#editor-form-toggle").click();
    const d=tools.locator("xpath=ancestor::details[1]");if(!await d.evaluate(el=>el.open))await d.locator(":scope > summary").click();await p.locator(el("add")).waitFor({state:"visible"});};
  const add=async kind=>{await p.locator(el("add")).click();await p.locator('[data-free-add="'+kind+'"]').click();};
  const change=async(key,value)=>{const input=p.locator(el(key));await input.fill(String(value));await input.dispatchEvent("change");};
  const histories=()=>p.evaluate(async scope=>{
    const key="cvcc-standalone:v1:"+new URL("./",location.href).pathname;
    const {openDossierStore}=await import(new URL("./local-dossiers.mjs",location.href).href);
    const store=await openDossierStore(key);try{const active=await store.readActive();return store.listHistory(active.id,scope);}finally{store.close();}
  },scope);
  await open();const before=await savedDossier(p);
  await add("rect");let current=await waitForPersisted(p,v=>fields(v).length===1),id=fields(current)[0].id;
  assert.equal(fields(current)[0].label,"Rechteck 1");
  // Real touch drag and resize are one committed history action each,
  // even when the gesture includes many pointer moves.
  if(await p.locator("#editor-form-toggle").getAttribute("aria-expanded")==="true")await p.locator("#editor-form-toggle").click();
  const target=p.locator('#editor-sheets [data-free-element="'+id+'"]');await target.waitFor();await target.scrollIntoViewIfNeeded();await p.waitForTimeout(150);
  const paper=target.locator('xpath=ancestor::*[@data-document="'+scope+'"][1]'),pb=await paper.boundingBox(),scale=pb.width/210;
  const touch=await p.context().newCDPSession(p);
  const gesture=async(points)=>{const point=([x,y])=>[{x:Math.round(x),y:Math.round(y),id:0}];
    await touch.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:point(points[0])});
    for(const xy of points.slice(1))await touch.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:point(xy)});
    await touch.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});};
  let r=await target.boundingBox(),cx=r.x+r.width/2,cy=r.y+r.height/2;
  let h0=(await histories()).length;
  await gesture([[cx,cy],[cx+scale,cy+scale],[cx+3*scale,cy-2*scale],[cx+5*scale,cy-4*scale]]);
  current=await waitForPersisted(p,v=>Number.isFinite(style(v,id)?.x));
  let history=await histories();assert.equal(history.length,h0+1);assert.equal(history[0].label,"Rechteck 1 verschoben");
  const handle=target.locator(".free-element-resize");await handle.waitFor();await p.waitForTimeout(100);
  r=await target.boundingBox();const h=await handle.boundingBox();cx=h.x+h.width/2;cy=h.y+h.height/2;
  h0=history.length;const oldW=style(current,id)?.w??r.width/scale;
  await gesture([[cx,cy],[cx+scale,cy+scale],[cx+3*scale,cy+2*scale],[cx+7*scale,cy+4*scale]]);
  current=await waitForPersisted(p,v=>style(v,id)?.w>oldW+3);
  history=await histories();assert.equal(history.length,h0+1);assert.equal(history[0].label,"Rechteck 1 vergrössert");
  await open();const smaller=Math.round((style(current,id).w-3)*2)/2;
  await change("w",smaller);current=await waitForPersisted(p,v=>style(v,id)?.w===smaller);
  await change("opacity",70);await waitForPersisted(p,v=>style(v,id)?.opacity===.7);
  await change("label","Akzentform");await waitForPersisted(p,v=>fields(v)[0]?.label==="Akzentform");
  await p.locator(el("remove")).click();await waitForPersisted(p,v=>fields(v).length===0);
  const panel=p.locator("#editor-history");await panel.locator("summary").click();
  await p.waitForFunction(()=>document.querySelectorAll("#history-entries [data-history-version]").length===7);
  const actual=await panel.locator("[data-history-version] > span").allTextContents();
  assert.deepEqual(actual,["Akzentform gelöscht","Rechteck 1 umbenannt in «Akzentform»","Rechteck 1: Deckkraft geändert","Rechteck 1 verkleinert","Rechteck 1 vergrössert","Rechteck 1 verschoben","Rechteck 1 hinzugefügt"]);
  if(out)await p.screenshot({path:join(out,scope+"-history.png"),animations:"disabled"});
  await panel.locator("[data-history-version]").first().click();const restored=await waitForPersisted(p,v=>fields(v).length===1);
  assert.equal(fields(restored)[0].label,"Akzentform");assert.equal(style(restored,id).w,smaller);assert.equal(style(restored,id).opacity,.7);
  for(const other of ["cover","cv","letter"])if(other!==scope)assert.deepEqual(restored[other],before[other]);
  // Verify content is separately identified and survives reload.
  await open();await add("text");await waitForPersisted(p,v=>fields(v).length===2);
  await change("text","Geänderter Inhalt");await waitForPersisted(p,v=>fields(v)[1]?.text==="Geänderter Inhalt");
  await p.reload();await savedDossier(p);history=await histories();
  assert.equal(history[0].label,"Eigenes Feld 1: Text geändert");assert.equal(history[1].label,"Eigenes Feld 1 hinzugefügt");
  assert.ok(history.some(e=>e.label==="Akzentform gelöscht"));assert.deepEqual(errors,[]);
  console.log(JSON.stringify({scope,width:390,actual,restore:true,touchDragSnapshots:1,touchResizeSnapshots:1,content:true,reload:true}));
  await p.close();
 }
}finally{await browser.close();}
