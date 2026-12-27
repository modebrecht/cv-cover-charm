import {clickSaveDraft} from "./editor-action-paths.mjs";
import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve,join} from "node:path";
import {mkdir,writeFile} from "node:fs/promises";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
import {savedDossier,waitForPersisted} from "./persisted-dossier.mjs";
const [url,out,only]=process.argv.slice(2);
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
async function download(p,fmt,dest){
 await p.locator("#editor-download").click();await p.locator("#export-all").click();await p.locator('[data-export-format="'+fmt+'"]').click();
 const dl=p.waitForEvent("download",{timeout:45000});await p.locator("#export-submit").click();
 const f=await Promise.race([dl,p.locator("#export-dialog [role=alert]").waitFor({state:"visible",timeout:45000}).then(async()=>{throw Error(await p.locator("#export-dialog [role=alert]").innerText())})]);await f.saveAs(dest);await p.locator("#export-dialog").waitFor({state:"hidden"});
}
try{
 await mkdir(out,{recursive:true});
 for(const [width,t,layout] of [[390,"modern","modern"],[768,"citrus","classic"],[1280,"human","classic"]]){
  if(only&&String(width)!==only)continue;
  const p=await browser.newPage({viewport:{width,height:900},hasTouch:width===390}),errors=[],outside=[];
  const touch=width===390?await p.context().newCDPSession(p):null;
  const drag=async(x,y,dx,dy)=>{
    if(!touch){await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+dx,y+dy,{steps:5});await p.mouse.up();return;}
    const point=(xx,yy)=>[{x:Math.round(xx),y:Math.round(yy),id:0}];
    await touch.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:point(x,y)});
    for(let i=1;i<=5;i++)await touch.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:point(x+dx*i/5,y+dy*i/5)});
    await touch.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
  };
  p.on("pageerror",e=>errors.push(e.message));p.on("request",r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith(url))outside.push(r.url())});
  const f=modernQaFixture("long");f.cover.template=f.cv.design.template=f.letter.design.template=t;f.cv.portableState.layout=layout;f.cover.layout={};
  if(t!=="modern"){f.cv.design.colors={};f.letter.design.colors={};}
  f.cv.portableState.photoPlacement={mode:"auto",xMm:150,yMm:20,widthMm:34,frameColor:"#702b85"};
  f.cv.portableState.photoStyle={shape:"portrait",zoom:1,x:50,y:50,borderWidth:.5};
  f.chrome.shared.headerMode="contact";f.chrome.shared.headerHeightMm=32;f.chrome.shared.headerGapMm=12;
  const png=await p.evaluate(()=>{const c=document.createElement("canvas");c.width=120;c.height=180;const x=c.getContext("2d");x.fillStyle="#de534e";x.fillRect(0,0,60,90);x.fillStyle="#1f75af";x.fillRect(60,0,60,90);x.fillStyle="#68bd52";x.fillRect(0,90,60,90);x.fillStyle="#f1c53e";x.fillRect(60,90,60,90);return c.toDataURL()});f.cv.data.person.foto=png;f.cover.data.foto=png;
  await p.goto(url);await p.locator("#load").setInputFiles({name:"photo.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});await p.waitForFunction(()=>!document.querySelector("#native-docx").disabled);await p.locator('[data-open-part="cv"]').click();
  const open=async()=>{if(await p.locator("#editor-form-toggle").getAttribute("aria-expanded")==="false")await p.locator("#editor-form-toggle").click();const d=p.locator("#cv-photo").locator("xpath=ancestor::details[1]");if(await d.count()&&!await d.evaluate(e=>e.open))await d.locator("summary").click();await p.locator("#cv-photo-position-width").waitFor({state:"visible"});assert.equal(await p.locator("#cv-photo-position-free,#cv-photo-position-auto,#cv-photo-position-mirrored,#cv-photo-position-standard").count(),0);};
  await open();const state0=await savedDossier(p);
  const settle=()=>p.waitForFunction(()=>[...document.querySelectorAll('#preview [data-document="cv"]')].every(x=>x.dataset.cvPagination==="ready"));
  const physical=async()=>{await settle();return p.evaluate(()=>{const page=document.querySelector('#preview [data-document="cv"]'),photo=page.querySelector('img[alt="Bewerbungsfoto"]').parentElement,b=page.getBoundingClientRect(),r=photo.getBoundingClientRect(),k=210/b.width;return {x:(r.x-b.x)*k,y:(r.y-b.y)*k,w:r.width*k,h:r.height*k,pages:document.querySelectorAll('#preview [data-document="cv"]').length,photos:document.querySelectorAll('#preview [data-document="cv"] img[alt="Bewerbungsfoto"]').length}});};
  async function mirrorLayout(value){
    if(await p.locator("#editor-form-toggle").getAttribute("aria-expanded")==="false")await p.locator("#editor-form-toggle").click();
    await p.locator("#cv-tab-design").click();const control=p.locator("#cv-layout-mirror");const group=control.locator("xpath=ancestor::details[1]");if(await group.count()&&!await group.evaluate(e=>e.open))await group.locator(":scope > summary").click();await control.selectOption(value);await settle();
    await p.getByRole("tab",{name:"Ausfüllen",exact:true}).click();await open();
  }
  const baseline=await physical();await mirrorLayout("mirrored");const mirror=await physical();assert.ok(Math.abs(mirror.x-baseline.x)>30);
  const mirroredState=await savedDossier(p);await writeFile(join(out,width+"-auto-mirror.json"),JSON.stringify(mirroredState));
  for(const fmt of ["pdf","docx"])await download(p,fmt,join(out,width+"-auto-mirror."+fmt));
  await mirrorLayout("standard");await settle();
  // Direct drag from the untouched template location, without a mode switch.
  if(await p.locator("#editor-form-toggle").getAttribute("aria-expanded")==="true")await p.locator("#editor-form-toggle").click();
  const original=p.locator('#editor-sheets [data-cv-photo-interactive]');await original.waitFor({state:"visible"});await original.scrollIntoViewIfNeeded();
  const orig=await original.boundingBox(),origPage=await original.locator('xpath=ancestor::*[@data-document="cv"][1]').boundingBox(),origScale=origPage.width/210;
  await original.click();
  assert.equal((await savedDossier(p)).cv.portableState.photoPlacement.mode,"auto","selection alone must not change template geometry");
  await drag(orig.x+orig.width/2,orig.y+orig.height/2,4*origScale,3*origScale);
  await waitForPersisted(p,v=>v.cv.portableState.photoPlacement.mode==="frei");
  const seeded=await physical();console.log("direct",JSON.stringify({baseline,mirror,seeded,place:(await savedDossier(p)).cv.portableState.photoPlacement}));assert.ok(Math.abs(seeded.x-baseline.x-4)<1&&Math.abs(seeded.y-baseline.y-3)<1,"first drag must use actual template position");
  await open();
  for(const [key,value] of [["x",layout==="modern"?55:145],["y",34],["width",30]]){
   const i=p.locator("#cv-photo-position-"+key);await i.fill(String(value));await i.press("Enter");await settle();
  }
  const free=await physical();assert.ok(Math.abs(free.x-(layout==="modern"?55:145))<.2&&Math.abs(free.y-34)<.2&&Math.abs(free.w-30)<.2);assert.equal(free.photos,1);
  // Visible preview drag and keyboard, not the off-screen export DOM.
  if(await p.locator("#editor-form-toggle").getAttribute("aria-expanded")==="true")await p.locator("#editor-form-toggle").click();
  await p.waitForTimeout(300);const el=p.locator('#editor-sheets [data-cv-photo-free]');await el.waitFor({state:"visible"});const r=await el.boundingBox(),page=el.locator('xpath=ancestor::*[@data-document="cv"][1]'),pageBox=await page.boundingBox(),scale=pageBox.width/210;
  await drag(r.x+r.width/2,r.y+r.height/2,5*scale,3*scale);
  await p.waitForFunction(()=>document.querySelector('#preview [data-cv-photo-free]').style.left!=="");await p.waitForTimeout(300);
  const dragged=await physical();console.log("drag",width,JSON.stringify({free,dragged}));assert.ok(Math.abs(dragged.x-free.x-5)<.55&&Math.abs(dragged.y-free.y-3)<.55);
  await el.focus();await p.keyboard.press("ArrowRight");await p.waitForTimeout(250);const nudged=await physical();assert.ok(Math.abs(nudged.x-dragged.x-2)<.55);
  const handle=el.locator(".photo-resize-handle");await handle.waitFor({state:"visible"});const hb=await handle.boundingBox(),pb=await page.boundingBox(),sizeFactor=pb.width/210;
  await drag(hb.x+hb.width/2,hb.y+hb.height/2,4*sizeFactor,0);
  await p.waitForTimeout(300);const resized=await physical();assert.ok(Math.abs(resized.w-nudged.w-4)<.6&&Math.abs(resized.x-nudged.x)<.6);
  await open();await mirrorLayout("mirrored");const final=await physical();
  assert.equal(final.photos,1);
  if(layout==="modern")assert.ok(Math.abs(final.x-(210-resized.x-resized.w))<.3);
  else assert.ok(Math.abs(final.x-resized.x)<.3);
  const state=await savedDossier(p);assert.deepEqual(state.cover,state0.cover);assert.deepEqual(state.letter,state0.letter);
  await writeFile(join(out,width+".json"),JSON.stringify(state));await writeFile(join(out,width+"-web.json"),JSON.stringify({baseline,mirror,seeded,free,dragged,nudged,resized,final},null,2));
  for(const fmt of ["pdf","docx"])await download(p,fmt,join(out,width+"."+fmt));
  await p.locator("#editor-menu").click();const dl=p.waitForEvent("download");await clickSaveDraft(p);const file=await dl,bytes=[];for await(const c of await file.createReadStream())bytes.push(c);
  const fresh=await browser.newPage();await fresh.goto(url);await fresh.locator("#load").setInputFiles({name:"free-photo.json",mimeType:"application/json",buffer:Buffer.concat(bytes)});
  const imported=await waitForPersisted(fresh,j=>j?.cv.portableState?.photoPlacement?.mode==="frei");assert.deepEqual(imported.cv.portableState,state.cv.portableState);assert.equal(imported.cv.data.person.foto,state.cv.data.person.foto);await fresh.close();
  await p.reload();await p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");assert.deepEqual((await savedDossier(p)).cv.portableState,state.cv.portableState);
  if(!await p.locator("#editor-menu").isVisible())await p.locator('[data-open-part="cv"]').click();await open();await p.locator("#cv-photo-position-reset").click();
  const reset=await waitForPersisted(p,v=>v.cv.portableState.photoPlacement.mode==="auto");assert.equal(reset.cv.portableState.photoPlacement.xMm,150);assert.equal(reset.cv.portableState.photoPlacement.yMm,20);assert.equal(reset.cv.portableState.photoPlacement.widthMm,34);assert.equal(reset.cv.portableState.photoPlacement.frameColor,"#702b85");
  assert.equal(reset.cv.portableState.photoPlacement.mode,"auto");assert.equal(await p.locator("#cv-photo-position-auto,#cv-photo-position-free").count(),0);
  // Resizing must also work as the very first gesture from the template pose.
  if(await p.locator("#editor-form-toggle").getAttribute("aria-expanded")==="true")await p.locator("#editor-form-toggle").click();
  const resetPhysical=await physical(),resetPhoto=p.locator('#editor-sheets [data-cv-photo-interactive]');await resetPhoto.waitFor({state:"visible"});await resetPhoto.scrollIntoViewIfNeeded();await resetPhoto.click();
  const resetHandle=resetPhoto.locator(".photo-resize-handle");await resetHandle.waitFor({state:"visible"});await p.waitForTimeout(250);const rh=await resetHandle.boundingBox(),rp=await resetPhoto.locator('xpath=ancestor::*[@data-document="cv"][1]').boundingBox();
  await drag(rh.x+rh.width/2,rh.y+rh.height/2,3*rp.width/210,0);
  await waitForPersisted(p,v=>v.cv.portableState.photoPlacement.mode==="frei");const firstResize=await physical();
  assert.ok(Math.abs(firstResize.w-resetPhysical.w-3)<1&&Math.abs(firstResize.x-resetPhysical.x)<1,"first resize retains the actual template anchor");

  assert.deepEqual(errors,[]);assert.deepEqual(outside,[]);console.log("PASS",width,t,layout,JSON.stringify(final));await p.close();
 }
}finally{await browser.close()}
