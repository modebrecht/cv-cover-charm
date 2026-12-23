import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve} from "node:path";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
const [url,mode="assert"]=process.argv.slice(2);
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
try{
 for(const width of [390,768,1280]){
  const p=await browser.newPage({viewport:{width,height:800},hasTouch:width<768});
  const errs=[];p.on("pageerror",e=>errs.push(e.message));
  await p.goto(url);const f=modernQaFixture();
  await p.locator("#load").setInputFiles({name:"fixture.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});
  await p.waitForFunction(()=>!document.querySelector("#native-docx").disabled);
  await p.locator('[data-open-part="cover"]').click();
  for(const part of ["cover","cv","letter"]){
   if(part!=="cover"){await p.locator("#editor-menu").click();await p.locator(`[data-editor-open="${part}"]`).click();}
   const panel=p.locator(`#documents [data-editor-part="${part}"]`);
   await panel.getByRole("tab",{name:"Gestalten"}).click();
   const grid=panel.locator("[data-cover-template-grid]");
   await grid.locator("button").last().waitFor();
   for(const name of ["Studio 3","Violet Pulse"]){
    const choice=grid.getByRole("button",{name,exact:true});await choice.waitFor();
    await choice.evaluate(el=>el.scrollIntoView({block:"center",inline:"nearest"}));
    await p.waitForTimeout(50);
    const before=await choice.evaluate(e=>({scroll:e.closest("[data-editor-form-scroll]").scrollTop,x:e.getBoundingClientRect().x,y:e.getBoundingClientRect().y}));
    await choice.click();
    await choice.waitFor();
    await p.waitForTimeout(220);
    const after=await choice.evaluate(e=>({scroll:e.closest("[data-editor-form-scroll]").scrollTop,x:e.getBoundingClientRect().x,y:e.getBoundingClientRect().y,active:e.getAttribute("aria-pressed"),focus:e===document.activeElement}));
    console.log(JSON.stringify({width,part,name,before,after}));
    assert.equal(after.active,"true");
    if(mode!=="observe"){
      assert.ok(Math.abs(before.scroll-after.scroll)<=2,JSON.stringify({width,part,name,before,after}));
      assert.ok(Math.abs(before.y-after.y)<=2,JSON.stringify({width,part,name,before,after}));
      assert.equal(after.focus,true);
    }
   }
  }
  assert.deepEqual(errs,[]);await p.close();
 }
}finally{await browser.close()}
