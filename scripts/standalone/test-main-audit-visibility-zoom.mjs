import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve,join} from "node:path";
import {mkdir} from "node:fs/promises";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
import {savedDossier,waitForPersisted} from "./persisted-dossier.mjs";
const [url,out]=process.argv.slice(2);
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
try{
 await mkdir(out,{recursive:true});
 for(const width of [390,1280]){
  const page=await browser.newPage({viewport:{width,height:900},hasTouch:width===390});
  const errors=[];page.on("pageerror",e=>errors.push(e.message));
  const f=modernQaFixture();f.cv.elements=[];f.cv.elementStyles={};f.cv.design.useElements=false;
  await page.goto(url);await page.locator("#load").setInputFiles({name:"base.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});
  await page.waitForFunction(()=>!document.querySelector("#native-docx").disabled);
  await page.locator('[data-open-part="cv"]').click();await page.locator("#cv-tab-design").click();
  const visibility=page.locator("#cv-free-visibility");
  await visibility.waitFor({state:"attached"});assert.equal(await visibility.isVisible(),false);
  const tools=page.locator("#cv-element-tools");await tools.waitFor({state:"attached"});
  const details=tools.locator("xpath=ancestor::details[1]");if(!await details.evaluate(e=>e.open))await details.locator("summary").click();
  await page.locator("#cv-element-add").click();await page.locator('[data-free-add="text"]').click();
  const added=await waitForPersisted(page,v=>v.cv.elements.length===1&&v.cv.design.useElements);
  const id=added.cv.elements[0].id;
  await page.locator("#cv-element-text").fill("Sichtbarkeitstest");
  await page.locator("#cv-element-text").dispatchEvent("change");
  const original=await waitForPersisted(page,v=>v.cv.elements[0].text==="Sichtbarkeitstest");
  const box=page.locator('#editor-sheets [data-free-element="'+id+'"]');
  await box.waitFor({state:"attached"});
  await visibility.uncheck();await waitForPersisted(page,v=>v.cv.design.useElements===false);
  await box.waitFor({state:"detached"});
  const hidden=await savedDossier(page);assert.deepEqual(hidden.cv.elements,original.cv.elements);assert.deepEqual(hidden.cv.elementStyles,original.cv.elementStyles);
  await page.reload();await page.locator("#cv-tab-design").click();await visibility.waitFor({state:"visible"});assert.equal(await visibility.isChecked(),false);
  assert.equal(await box.count(),0);await visibility.check();await waitForPersisted(page,v=>v.cv.design.useElements===true);await box.waitFor({state:"attached"});
  const restored=await savedDossier(page);assert.deepEqual(restored.cv.elements,original.cv.elements);assert.deepEqual(restored.cv.elementStyles,original.cv.elementStyles);
  const exportBoth=async(tag)=>{for(const fmt of ["pdf","docx"]){
    await page.locator("#editor-download").click();await page.locator("#export-all").click();await page.locator('[data-export-format="'+fmt+'"]').click();
    const dl=page.waitForEvent("download",{timeout:45000});await page.locator("#export-submit").click();await (await dl).saveAs(join(out,tag+"-"+fmt+"."+fmt));
    await page.locator("#export-dialog").waitFor({state:"hidden"});
  }};
  if(width===1280){await exportBoth("visible");await visibility.uncheck();await waitForPersisted(page,v=>v.cv.design.useElements===false);await box.waitFor({state:"detached"});await exportBoth("hidden");}
  if(width===390){await page.locator("#editor-menu").click();}
  const zoom=page.locator("#editor-zoom");
  for(const factor of [.25,.9,1.75,3,4]){
    const val=String(factor).replace(/^0\./,".");await zoom.selectOption(val);
    await page.waitForFunction(v=>Math.abs(Number(document.querySelector(".editor-preview").style.getPropertyValue("--editor-scale"))-v)<.00001,factor);
    const actual=await page.locator(".editor-scaled-page").first().evaluate(e=>e.getBoundingClientRect().width);
    assert.ok(Math.abs(actual-factor*794)<2,`zoom ${factor}: ${actual}`);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
  }
  await zoom.selectOption("auto");assert.deepEqual(errors,[]);await page.close();console.log(width+": visibility, persistence, 5 zoom levels passed");
 }
}finally{await browser.close();}
