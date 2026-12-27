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
 for(const width of [390,768,1280]){
  if(only&&String(width)!==only)continue;
  const p=await browser.newPage({viewport:{width,height:900},hasTouch:width===390}),errors=[],outside=[];
  p.on("pageerror",e=>errors.push(e.message));p.on("request",r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith(url))outside.push(r.url())});
  const f=modernQaFixture();f.letter.data.images=[];f.letter.data.bodyMode="unified-v1";f.letter.data.richTextHtml="";f.letter.data.text="Guten Tag\n\n"+("Die Informatik interessiert mich sehr. Ich möchte mich in Ihrem Betrieb weiterentwickeln. ").repeat(5)+"\n\nFreundliche Grüsse\nLea Müller";
  if(process.env.LETTER_LONG==="1"){
    f.letter.design.bodyFontSizePt=15;
    f.letter.data.text="Guten Tag\n\n"+Array.from({length:7},()=>("Die Informatik interessiert mich sehr. Ich möchte mich in Ihrem Betrieb weiterentwickeln. ").repeat(5)).join("\n\n")+"\n\nFreundliche Grüsse\nLea Müller";
  }
  await p.goto(url);await p.locator("#load").setInputFiles({name:"letter.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});await p.waitForFunction(()=>!document.querySelector("#native-docx").disabled);await p.locator('[data-open-part="letter"]').click();
  const open=async()=>{if(await p.locator("#editor-form-toggle").getAttribute("aria-expanded")==="false")await p.locator("#editor-form-toggle").click();const d=p.locator("#letter-image-tools").locator("xpath=ancestor::details[1]");if(!await d.evaluate(e=>e.open))await d.locator("summary").click();await p.locator("#letter-image-add").waitFor({state:"visible"});};
  await open();const before=await savedDossier(p);
  const physical=async()=>{
    await p.waitForFunction(()=>[...document.querySelectorAll('#preview [data-document="letter"]')].every(n=>n.dataset.letterPagination==="ready"));
    return p.evaluate(()=>{const pages=[...document.querySelectorAll('#preview [data-document="letter"]')];return {pages:pages.length,images:pages.flatMap((page,i)=>[...page.querySelectorAll("[data-letter-flow-image]")].map(el=>{const b=page.getBoundingClientRect(),r=el.getBoundingClientRect(),k=210/b.width;return {id:el.dataset.letterFlowImage,page:i,x:(r.x-b.x)*k,y:(r.y-b.y)*k,w:r.width*k,h:r.height*k}}))}});
  };
  async function image(color){const base64=await p.evaluate(color=>{const c=document.createElement("canvas");c.width=150;c.height=100;const x=c.getContext("2d");x.fillStyle=color;x.fillRect(0,0,150,100);return c.toDataURL().split(",")[1]},color);return {name:"image.png",mimeType:"image/png",buffer:Buffer.from(base64,"base64")}}
  await p.locator("#letter-image-file").setInputFiles(await image("#c52e4d"));let state=await waitForPersisted(p,v=>v?.letter.data.images?.length===1);const first=state.letter.data.images[0];
  await p.locator("#letter-image-0-left").click();await waitForPersisted(p,v=>v.letter.data.images[0].placement==="left");
  for(const [key,value] of [["widthMm",40],["topMm",12],["gapMm",0],["gapMm",6]]){const x=p.locator("#letter-image-0-"+key);await x.fill(String(value));await x.press("Enter");await waitForPersisted(p,v=>v.letter.data.images[0][key]===value);}
  const picker=p.locator('[data-letter-image-card]').first().locator('input[type=file]');
  await picker.setInputFiles({name:"broken.png",mimeType:"image/png",buffer:Buffer.from("broken")});await p.waitForTimeout(200);assert.equal((await savedDossier(p)).letter.data.images[0].src,first.src);
  await picker.setInputFiles(await image("#276eb5"));state=await waitForPersisted(p,v=>v.letter.data.images[0].src!==first.src);assert.equal(state.letter.data.images[0].id,first.id);
  assert.equal(state.letter.data.images[0].gapMm,6);assert.deepEqual(state.cover,before.cover);assert.deepEqual(state.cv,before.cv);
  await writeFile(join(out,width+"-left.json"),JSON.stringify(state));await writeFile(join(out,width+"-left-web.json"),JSON.stringify(await physical()));
  if(process.env.EXPORT_IMAGES==="1")for(const fmt of ["pdf","docx"])await download(p,fmt,join(out,width+"-left."+fmt));
  await p.locator("#letter-image-0-free").click();await waitForPersisted(p,v=>v.letter.data.images[0].placement==="free");const coord=p.locator("#letter-image-0-xMm");await coord.fill("80");await coord.press("Enter");await waitForPersisted(p,v=>v.letter.data.images[0].xMm===80);
  if(process.env.TEST_DRAG==="1"){
    if(await p.locator("#editor-form-toggle").getAttribute("aria-expanded")==="true")await p.locator("#editor-form-toggle").click();
    const target=p.locator('#editor-sheets [data-letter-image-editor]').first();await target.waitFor({state:"visible"});
    const touch=width===390?await p.context().newCDPSession(p):null;
    const drag=async(x,y,dx,dy)=>{
      if(!touch){await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+dx,y+dy,{steps:5});await p.mouse.up();return;}
      const point=(x,y)=>[{x:Math.round(x),y:Math.round(y),id:0}];await touch.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:point(x,y)});
      for(let i=1;i<=5;i++)await touch.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:point(x+dx*i/5,y+dy*i/5)});
      await touch.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
    };
    const page=target.locator('xpath=ancestor::*[@data-document="letter"][1]'),b=await target.boundingBox(),pb=await page.boundingBox(),k=pb.width/210;
    await drag(b.x+b.width/2,b.y+b.height/2,5*k,3*k);const moved=await waitForPersisted(p,v=>Math.abs(v.letter.data.images[0].xMm-85)<1.1&&Math.abs(v.letter.data.images[0].topMm-15)<1.1);
    const handle=target.locator(".letter-image-resize");const h=await handle.boundingBox();await drag(h.x+h.width/2,h.y+h.height/2,4*k,0);
    await waitForPersisted(p,v=>Math.abs(v.letter.data.images[0].widthMm-44)<1.1);
    await open();
  }
  await p.locator("#letter-image-file").setInputFiles(await image("#68b53c"));state=await waitForPersisted(p,v=>v.letter.data.images.length===2);assert.equal(state.letter.data.images[0].id,first.id);
  await writeFile(join(out,width+"-mixed.json"),JSON.stringify(state));await writeFile(join(out,width+"-mixed-web.json"),JSON.stringify(await physical()));
  if(process.env.EXPORT_IMAGES==="1")for(const fmt of ["pdf","docx"])await download(p,fmt,join(out,width+"-mixed."+fmt));
  await p.locator("#editor-menu").click();const dl=p.waitForEvent("download");await clickSaveDraft(p);const file=await dl,bytes=[];for await(const c of await file.createReadStream())bytes.push(c);
  const fresh=await browser.newPage();await fresh.goto(url);await fresh.locator("#load").setInputFiles({name:"letter-images.json",mimeType:"application/json",buffer:Buffer.concat(bytes)});
  const imported=await waitForPersisted(fresh,v=>v?.letter.data.images?.length===2);assert.deepEqual(imported.letter.data.images,state.letter.data.images);await fresh.close();
  await p.reload();await p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");assert.deepEqual((await savedDossier(p)).letter.data.images,state.letter.data.images);
  if(!await p.locator("#editor-menu").isVisible())await p.locator('[data-open-part="letter"]').click();await open();await p.locator("#letter-image-remove-1").click();await waitForPersisted(p,v=>v.letter.data.images.length===1);
  assert.deepEqual(errors,[]);assert.deepEqual(outside,[]);console.log("PASS",width,"insert/replace/remove and geometry, invalid file, save/reload");await p.close();
 }
}finally{await browser.close()}
