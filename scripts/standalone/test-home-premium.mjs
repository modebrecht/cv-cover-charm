import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve,join} from "node:path";
import {mkdir} from "node:fs/promises";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
const [url,out,mode="assert"]=process.argv.slice(2);
await mkdir(out,{recursive:true});
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE?pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href:"playwright");
const browser=await chromium.launch(process.env.CHROMIUM_BIN?{executablePath:process.env.CHROMIUM_BIN}:{});
const windows=[[320,640],[390,844],[768,1024],[1280,850],[1280,720],[844,390]];
try{
 for(const [width,height] of windows){
  const touch=width<900,p=await browser.newPage({viewport:{width,height},hasTouch:touch});
  const scene=p.locator("[data-dossier-sheet-stack]"),nav=p.locator(".home-nav"),errors=[];
  p.on("pageerror",e=>errors.push(e.message));await p.goto(url);
  await scene.locator('[data-stack-source="example"]').first().waitFor();await p.waitForFunction(()=>[...document.querySelectorAll(".home-paper img")].every(img=>img.complete&&img.naturalWidth>0));await p.evaluate(()=>document.fonts.ready);
  async function capture(state,theme){
   await p.evaluate(()=>window.scrollTo(0,0));await p.waitForTimeout(100);
   const measure=await p.evaluate(()=>{
    const r=e=>{const b=e.getBoundingClientRect();return {x:b.x,y:b.y,width:b.width,height:b.height,bottom:b.bottom,right:b.right}};
    return {scene:r(document.querySelector(".home-scene")),nav:r(document.querySelector(".home-nav")),buttons:[...document.querySelectorAll(".home-nav button")].map(e=>({text:e.innerText,overflow:e.scrollWidth>e.clientWidth+1,...r(e)})),documentWidth:document.documentElement.scrollWidth,viewWidth:innerWidth,viewHeight:innerHeight};
   });
   console.log(JSON.stringify({width,height,state,theme,...measure}));
   if(mode!=="observe"){
    assert.equal(measure.documentWidth,width);
    assert.ok(measure.buttons.every(b=>!b.overflow&&b.height>=44&&b.x>=0&&b.right<=width),JSON.stringify(measure));
    assert.equal(new Set(measure.buttons.map(b=>b.height)).size,1);
    assert.ok(measure.buttons[2].text.replace(/\u00ad/g,"").includes("Motivationsschreiben"));
    if(height>=640)assert.ok(measure.nav.bottom<=height+1,JSON.stringify(measure));
    assert.ok(measure.scene.height>180);
   }
   await p.screenshot({path:join(out,"home-"+width+"x"+height+"-"+state+"-"+theme+".png"),animations:"disabled"});
  }
  await capture("empty","light");assert.equal(await p.locator("#home-download").isDisabled(),true);
  await p.locator("#home-theme").click();await p.locator("#home-theme").click();await capture("empty","dark");
  const fixture=modernQaFixture();
  await p.locator("#load").setInputFiles({name:"Dossier.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(fixture))});
  await p.waitForFunction(()=>document.querySelectorAll('[data-stack-source="saved"]').length===3&&!document.querySelector("#home-download").disabled);
  await capture("populated","dark");await p.locator("#home-theme").click();await capture("populated","light");
  if(mode!=="observe"){
   for(const part of ["cover","cv","letter"]){
    // Keyboard fallback, including the full accessible name on mobile.
    await nav.locator('[data-open-part="'+part+'"]').focus();await p.keyboard.press("Enter");
    assert.equal(await p.locator("#work-area").getAttribute("data-editor-part"),part);
    await p.locator("#editor-home").click();
    await scene.scrollIntoViewIfNeeded();await p.waitForTimeout(170);
    // Pick a point visibly belonging to this actual sheet, not a hidden
    // or overlapped hit box. Use the real pointer/touch API.
    const point=await scene.evaluate((el,part)=>{
     const paper=el.querySelector('[data-stack-part="'+part+'"]'),r=paper.getBoundingClientRect();
     for(const fy of [.42,.62,.22,.82])for(const fx of [.5,.22,.78,.09,.91]){
      const x=r.x+r.width*fx,y=r.y+r.height*fy;if(x<0||x>=innerWidth||y<0||y>=innerHeight)continue;
      const top=document.elementsFromPoint(x,y).map(e=>e.closest("[data-stack-part]")).find(e=>e&&el.contains(e));if(top?.dataset.stackPart===part)return{x,y};
     }
     return null;
    },part);
    assert.ok(point,"No exposed click target for "+part+" at "+width+"x"+height);
    if(touch)await p.touchscreen.tap(point.x,point.y);else{await p.mouse.move(point.x,point.y);await p.mouse.click(point.x,point.y);}
    await p.waitForFunction(part=>document.querySelector("#work-area").dataset.editorPart===part&&document.body.hasAttribute("data-editor-active"),part);
    await p.locator("#editor-home").click();
   }
   assert.deepEqual(errors,[]);
  }
  await p.close();
 }
}finally{await browser.close();}
