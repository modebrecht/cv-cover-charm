import {clickSaveDraft} from "./editor-action-paths.mjs";
import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve,join} from "node:path";
import {mkdir,writeFile} from "node:fs/promises";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
import {savedDossier,waitForPersisted} from "./persisted-dossier.mjs";
const [url,out,only]=process.argv.slice(2);
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href),browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
async function exportFile(p,fmt,dest){
 await p.locator("#editor-download").click();await p.locator("#export-all").click();await p.locator('[data-export-format="'+fmt+'"]').click();
 const dl=p.waitForEvent("download",{timeout:30000});await p.locator("#export-submit").click();
 const f=await Promise.race([dl,p.locator("#export-dialog [role=alert]").waitFor({state:"visible",timeout:30000}).then(async()=>{throw Error(await p.locator("#export-dialog [role=alert]").innerText())})]);
 await f.saveAs(dest);await p.locator("#export-dialog").waitFor({state:"hidden"});
}
try{
 await mkdir(out,{recursive:true});
 for(const [w,template,shape] of [[390,"modern","circle"],[768,"citrus","square"],[1280,"human","rect"],[1280,"human","portrait"]]){
  if(only&&(only==="1280-portrait"?shape!=="portrait":String(w)!==only||shape==="portrait"))continue;
  const p=await browser.newPage({viewport:{width:w,height:900},hasTouch:w===390}),errors=[],outbound=[];p.on("pageerror",e=>errors.push(e.message));p.on("request",r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith(url))outbound.push(r.url())});p.setDefaultTimeout(15000);
  const f=modernQaFixture();f.cover.template=f.cv.design.template=f.letter.design.template=template;f.cover.layout={[template]:{foto:{hidden:true}}};f.cv.portableState.layout=template==="modern"?"modern":"classic";
  await p.goto(url);await p.locator("#load").setInputFiles({name:"fixture.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});await p.waitForFunction(()=>!document.querySelector("#native-docx").disabled);
  const png=await p.evaluate(()=>{const c=document.createElement("canvas");c.width=160;c.height=200;const x=c.getContext("2d");x.fillStyle="#de534e";x.fillRect(0,0,80,100);x.fillStyle="#1f75af";x.fillRect(80,0,80,100);x.fillStyle="#68bd52";x.fillRect(0,100,80,100);x.fillStyle="#f1c53e";x.fillRect(80,100,80,100);return c.toDataURL().split(",")[1]});
  const bytes=Buffer.from(png,"base64");
  await p.locator('[data-open-part="cover"]').click();
  const open=async(part)=>{const input=p.locator("#"+part+"-photo"),details=input.locator("xpath=ancestor::details[1]");if(await details.count()&&!await details.evaluate(e=>e.open))await details.locator("summary").click();await p.locator("#"+part+"-photo-style").waitFor({state:"visible"});return input;};
  for(const part of ["cover","cv"]){
   if(part==="cv"){await p.locator("#editor-menu").click();await p.locator('[data-editor-open="cv"]').click();}
   const input=await open(part),root=p.locator("#"+part+"-photo-style");
   await input.setInputFiles({name:"photo.png",mimeType:"image/png",buffer:bytes});const getPhoto=j=>part==="cover"?j?.cover?.data?.foto:j?.cv?.data?.person?.foto;
   const uploaded=await waitForPersisted(p,j=>getPhoto(j)?.startsWith("data:image/jpeg"));
   if(part==="cover")assert.equal(uploaded.cover.layout[template].foto.hidden,false);
   await input.setInputFiles({name:"broken.png",mimeType:"image/png",buffer:Buffer.from("broken")});await p.waitForTimeout(250);
   assert.equal(getPhoto(await savedDossier(p)),getPhoto(uploaded));
   await root.locator("#"+part+"-photo-shape-"+shape).click();
   await root.locator("#"+part+"-photo-frame-on").click();await root.locator("#"+part+"-photo-frame-width").fill("1.2");await root.locator("#"+part+"-photo-frame-color").fill("#702b85");
   await root.locator("#"+part+"-photo-zoom").fill("1.5");await root.locator("#"+part+"-photo-crop-x").fill("65");await root.locator("#"+part+"-photo-crop-y").fill("35");await root.locator("#"+part+"-photo-crop-x-plus").click();
   const state=await savedDossier(p);
   const style=part==="cover"?state.cover.layout[template].foto:state.cv.portableState.photoStyle;
   assert.equal(part==="cover"?style.imgZoom:style.zoom,1.5);assert.equal(part==="cover"?style.imgX:style.x,70);assert.equal(part==="cover"?style.imgY:style.y,35);
   assert.equal(style.borderWidth,1.2);assert.equal(part==="cover"?style.borderColor:state.cv.portableState.photoPlacement.frameColor,"#702b85");
   if(part==="cover")assert.equal(style.ratio,{circle:1,square:1,rect:.75,portrait:1.25}[shape]);else assert.equal(style.shape,shape);
   assert.ok(await root.evaluate(e=>e.scrollWidth<=e.clientWidth+1));await root.screenshot({path:join(out,w+"-"+part+".png")});
  }
  const state=await savedDossier(p);await writeFile(join(out,w+".json"),JSON.stringify(state));
  await p.waitForTimeout(250);
  const web=await p.evaluate(()=>Object.fromEntries(["cover","cv"].map(part=>{
    const page=document.querySelector('#preview [data-document="'+part+'"]'),frame=page.querySelector('img[alt="Bewerbungsfoto"]').parentElement;
    const b=page.getBoundingClientRect(),r=frame.getBoundingClientRect(),k=210/b.width;
    return [part,{x:(r.x-b.x)*k,y:(r.y-b.y)*k,w:r.width*k,h:r.height*k,shadow:getComputedStyle(frame).boxShadow,radius:getComputedStyle(frame).borderRadius,crop:frame.firstElementChild.style.cssText}];
  })));
  await writeFile(join(out,w+"-web.json"),JSON.stringify(web,null,2));
  for(const fmt of ["pdf","docx"])await exportFile(p,fmt,join(out,w+"."+fmt));
  await p.locator("#editor-menu").click();const download=p.waitForEvent("download");await clickSaveDraft(p);const file=await download,buffers=[];for await(const c of await file.createReadStream())buffers.push(c);
  const fresh=await browser.newPage();await fresh.goto(url);await fresh.locator("#load").setInputFiles({name:"photo-roundtrip.json",mimeType:"application/json",buffer:Buffer.concat(buffers)});
  const imported=await waitForPersisted(fresh,j=>j?.cv.portableState?.photoStyle?.shape===shape);
  assert.deepEqual(imported.cover.layout,state.cover.layout);assert.deepEqual(imported.cv.portableState,state.cv.portableState);assert.equal(imported.cover.data.foto,state.cover.data.foto);assert.equal(imported.cv.data.person.foto,state.cv.data.person.foto);await fresh.close();
  await p.reload();await p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");const restored=await savedDossier(p);assert.deepEqual(restored.cover.layout,state.cover.layout);assert.deepEqual(restored.cv.portableState,state.cv.portableState);
  if(!await p.locator("#editor-menu").isVisible())await p.locator('[data-open-part="cv"]').click();
  await open("cv");await p.locator("#cv-photo-crop-reset").click();let reset=await savedDossier(p);assert.deepEqual([reset.cv.portableState.photoStyle.zoom,reset.cv.portableState.photoStyle.x,reset.cv.portableState.photoStyle.y],[1,50,50]);
  await p.locator("#cv-photo-style-reset").click();reset=await savedDossier(p);assert.equal(reset.cv.portableState.photoStyle,undefined);assert.equal(reset.cv.portableState.photoPlacement.frameColor,null);assert.deepEqual(reset.cover,state.cover);
  await p.locator("#editor-menu").click();await p.locator('[data-editor-open="cover"]').click();await open("cover");await p.locator("#cover-photo-style-reset").click();reset=await savedDossier(p);
  assert.equal(reset.cover.layout[template].foto.hidden,false);assert.equal(reset.cover.layout[template].foto.borderWidth,undefined);assert.equal(reset.cover.data.foto,state.cover.data.foto);assert.equal(reset.cv.data.person.foto,state.cv.data.person.foto);
  assert.deepEqual(errors,[]);assert.deepEqual(outbound,[]);console.log("PASS",w,template,shape);await p.close();
 }
}finally{await browser.close()}
