import {clickHomeNew,clickPrint} from "./editor-action-paths.mjs";
import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve,join} from "node:path";
import {mkdir} from "node:fs/promises";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
const [url,out]=process.argv.slice(2),baseline=process.env.BASELINE==="1";
await mkdir(out,{recursive:true});
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
const sizes=[[320,640],[390,844],[667,375],[768,1024],[1280,850]];
const title={cover:"Titelblatt",cv:"Lebenslauf",letter:"Motivationsschreiben"};
const press=async(p,id)=>p.viewportSize().width<768?p.locator(id).tap():p.locator(id).click();
const openMenu=p=>press(p,"#editor-menu");
const snap=(p,n)=>p.screenshot({path:join(out,n+".png"),animations:"disabled"});
async function toolbar(p){
 return p.evaluate(()=>{
  const r=e=>{const b=e.getBoundingClientRect();return{x:b.x,y:b.y,w:b.width,h:b.height,right:b.right,bottom:b.bottom};};
  const bar=document.querySelector(".editor-bar"),h=document.querySelector("#editor-title");
  const iconIds=["#editor-home","#editor-form-toggle","#editor-history > summary","#editor-download","#editor-menu","#editor-theme-slot #home-theme"];
  const icons=iconIds.map(s=>[s,document.querySelector(s)]).filter(([,e])=>e&&e.getClientRects().length).map(([id,e])=>({id,...r(e),name:e.getAttribute("aria-label"),glyph:e.querySelector("svg")?.getBoundingClientRect().width}));
  return {bar:r(bar),title:r(h),saveClipped:document.querySelector("#editor-save-text").scrollWidth>document.querySelector("#editor-save-text").clientWidth+1,titleText:h.textContent,titleClipped:h.scrollWidth>h.clientWidth+1,icons,overflow:document.documentElement.scrollWidth>innerWidth};
 });
}
try{
for(const [width,height] of sizes){
 const p=await browser.newPage({viewport:{width,height},hasTouch:width<768});p.setDefaultTimeout(15000);
 const errors=[];p.on("pageerror",e=>errors.push(e.message));
 await p.goto(url);
 await p.locator("#load").setInputFiles({name:"qa.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(modernQaFixture()))});
 await p.waitForFunction(()=>!document.querySelector("#home-download").disabled);
 await p.locator('[data-open-part="letter"]').click();
 await p.waitForFunction(()=>document.querySelector("#editor-title").textContent==="Motivationsschreiben");
 await press(p,"#editor-form-toggle");
 await p.waitForFunction(()=>document.querySelector(".editor-preview").style.getPropertyValue("--editor-scale")!=="");
 await p.mouse.move(0,0);
 await snap(p,"letter-preview-"+width);
 const initial=await toolbar(p);
 if(!baseline){
  assert.equal(initial.titleClipped,false,JSON.stringify(initial));if(width<480)assert.equal(initial.saveClipped,false);assert.equal(initial.overflow,false);for(const i of initial.icons){assert.equal(i.h,44);if(i.id!=="#editor-home"||width<900)assert.equal(i.w,44);assert.equal(i.glyph,20);assert.ok(i.x>=0&&i.right<=width&&i.y>=0&&i.bottom<=height);assert.ok(i.name);}
 }
 // Popovers must never overlap the title bar or exceed the viewport.
 const pop=async sel=>p.locator(sel).evaluate(e=>{const r=e.getBoundingClientRect(),bar=document.querySelector(".editor-bar").getBoundingClientRect();return{top:r.top,bottom:r.bottom,bar:bar.bottom,innerHeight};});
 await openMenu(p);await snap(p,"menu-light-"+width);let m=await pop("#standalone-actions");
 if(!baseline){assert.ok(m.top>=m.bar&&m.bottom<=m.innerHeight+1,JSON.stringify(m));assert.equal(await p.locator("#editor-menu").getAttribute("aria-expanded"),"true");}
 // Every view setting is available at each width, with actual selection.
 const zoom=p.locator("#editor-zoom");assert.ok(await zoom.isVisible());assert.equal(await zoom.locator("option").count(),13);
 await zoom.selectOption("1.25");await p.waitForFunction(()=>document.querySelector(".editor-preview").style.getPropertyValue("--editor-scale")==="1.25");
 if(width<1024){await p.locator("#editor-theme-menu").click();await p.locator("#editor-theme-menu").click();}
 else{await p.keyboard.press("Escape");await p.locator("#home-theme").click();await p.locator("#home-theme").click();await openMenu(p);}
 assert.equal(await p.locator("html").getAttribute("data-home-theme"),"dark");await snap(p,"menu-dark-"+width);
 await p.keyboard.press("Escape");assert.equal(await p.locator("#editor-menu").getAttribute("aria-expanded"),"false");
 if(!baseline)assert.equal(await p.evaluate(()=>document.activeElement.id),"editor-menu");
 // Manual zoom must remain stable while opening/closing menus and history.
 const sc=p.locator(".editor-preview");await sc.evaluate(e=>{e.scrollTop=150;e.scrollLeft=40;});const point=await sc.evaluate(e=>[e.scrollTop,e.scrollLeft]);
 await p.locator("#editor-history summary").click();await snap(p,"history-dark-"+width);
 let h=await pop("#history-entries");if(!baseline)assert.ok(h.top>=h.bar&&h.bottom<=h.innerHeight+1,JSON.stringify(h));
 await p.keyboard.press("Escape");assert.equal(await p.locator("#editor-history").evaluate(e=>e.open),false);
 assert.deepEqual(await sc.evaluate(e=>[e.scrollTop,e.scrollLeft]),point);
 // Form visibility and focus; change section using the menu, with no clipped titles.
 for(const part of ["cover","cv","letter"]){
  await openMenu(p);
  await p.locator('[data-editor-open="'+part+'"]').click();
  await p.waitForFunction(t=>document.querySelector("#editor-title").textContent===t,title[part]);
  if(!baseline){let a=await toolbar(p);assert.equal(a.titleClipped,false,JSON.stringify(a));assert.equal(await p.evaluate(()=>document.activeElement.id),"editor-title");}
  await press(p,"#editor-form-toggle");let panel=await p.locator("#editor-form-toggle").getAttribute("aria-expanded");
  assert.equal(panel,"false");
  await openMenu(p);assert.equal(await p.locator('[data-editor-open="'+part+'"]').getAttribute("aria-current"),"page");
  await p.keyboard.press("Escape");
  await press(p,"#editor-form-toggle");assert.equal(await p.locator("#editor-form-toggle").getAttribute("aria-expanded"),"true");
 }
 if(!baseline&&width===768){
  await p.locator("#editor-zoom").focus();await p.setViewportSize({width:390,height:844});
  await p.waitForFunction(()=>document.activeElement.id==="editor-menu");
  assert.equal(await p.locator("#editor-zoom").inputValue(),"1.25");
  await p.setViewportSize({width,height});
 }
 // Keyboard disclosure enters list and Escape restores trigger without scrolling.
 await p.locator("#editor-menu").focus();await p.keyboard.press("Enter");
 if(!baseline){assert.equal(await p.evaluate(()=>document.activeElement.dataset.editorOpen),"cover");}
 await p.keyboard.press("Escape");
 assert.equal(await p.evaluate(()=>document.activeElement.id),"editor-menu");
 if(!baseline){
  await clickHomeNew(p);await p.locator("#new-dossier-dialog").waitFor();await p.locator("#new-dossier-cancel").click();
  await p.waitForFunction(()=>document.activeElement.id==="home-new");
  await p.locator('[data-open-part="letter"]').click();
  await p.evaluate(()=>window.print=()=>{document.body.dataset.navPrinted="true";});await clickPrint(p);
  await p.waitForFunction(()=>document.body.dataset.navPrinted==="true");assert.equal(await p.evaluate(()=>document.activeElement.id),"editor-download");
 }
 // At narrow widths, header and scrollable menu also remain usable in landscape.
 await p.locator("#editor-download").click();await p.locator("#export-dialog").waitFor();await p.locator("#export-close").click();
 await p.locator("#editor-home").click();await p.locator(".home-bar").waitFor();
 assert.equal(await p.evaluate(()=>document.activeElement.dataset.openPart),"letter");
 assert.deepEqual(errors,[]);
 console.log(JSON.stringify({width,height,baseline,titleClipped:initial.titleClipped,toolbar:initial.icons,zoom:true,theme:true,history:true,menu:true,scrollStable:true}));
 await p.close();
}
}finally{await browser.close();}
