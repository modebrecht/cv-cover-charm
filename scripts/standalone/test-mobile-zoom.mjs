import assert from "node:assert/strict";import {pathToFileURL} from "node:url";import {resolve} from "node:path";import {modernQaFixture} from "./modern-qa-fixture.mjs";
const [url]=process.argv.slice(2),{chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href),browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
try{
 for(const width of [320,390,767,768,1280]){
  const p=await browser.newPage({viewport:{width,height:850},hasTouch:width<768}),errors=[];p.on("pageerror",e=>errors.push(e.message));
  await p.goto(url);await p.locator("#load").setInputFiles({name:"qa.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(modernQaFixture()))});await p.waitForFunction(()=>!document.querySelector("#native-docx").disabled);await p.locator('[data-open-part="cv"]').click();
  const zoom=p.locator("#editor-zoom");assert.equal(await zoom.count(),1);
  if(width<768){assert.equal(await zoom.isVisible(),false);await p.locator("#editor-menu").click();assert.equal(await zoom.isVisible(),true);assert.equal(await zoom.evaluate(e=>e.closest("#editor-zoom-slot")!==null),true);}
  else assert.equal(await zoom.isVisible(),true);
  assert.deepEqual(await zoom.locator("option").evaluateAll(options=>options.map(o=>o.value)),["auto",".5",".65",".8","1","1.25","1.5","2"]);
  await zoom.selectOption("1.25");
  await p.waitForFunction(()=>document.querySelector(".editor-preview").style.getPropertyValue("--editor-scale")==="1.25");
  if(width<768){await p.keyboard.press("Escape");assert.equal(await zoom.isVisible(),false);assert.equal(await p.locator("#editor-menu").evaluate(e=>document.activeElement===e),true);}
  await p.setViewportSize({width:width<768?1280:390,height:850});await p.waitForFunction(v=>!!document.querySelector("#editor-zoom").closest("#editor-zoom-slot")===v,width>=768);
  if(width>=768)await p.locator("#editor-menu").click();
  assert.equal(await zoom.isVisible(),true);assert.equal(await zoom.inputValue(),"1.25");
  await zoom.selectOption("auto");await p.waitForFunction(()=>document.querySelector(".editor-preview").style.getPropertyValue("--editor-scale")!=="1.25");
  assert.equal(await zoom.inputValue(),"auto");assert.ok(await p.locator(".editor-bar").evaluate(e=>e.scrollWidth<=e.clientWidth+1));assert.deepEqual(errors,[]);
  console.log("PASS",width);await p.close();
 }
}finally{await browser.close();}
