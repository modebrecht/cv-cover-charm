import {clickSaveDraft} from "./editor-action-paths.mjs";
import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve,join} from "node:path";
import {mkdir,writeFile} from "node:fs/promises";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
import {citrusQaFixture} from "./citrus-qa-fixture.mjs";
import {savedDossier,waitForPersisted} from "./persisted-dossier.mjs";
const [url,out,only]=process.argv.slice(2);
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
const save=async(page,format,path)=>{
 await page.locator("#editor-download").click();await page.locator("#export-all").click();await page.locator('[data-export-format="'+format+'"]').click();
 const dl=page.waitForEvent("download",{timeout:30000});await page.locator("#export-submit").click();
 const file=await Promise.race([dl,page.locator("#export-dialog [role=alert]").waitFor({state:"visible",timeout:30000}).then(async()=>{throw Error(await page.locator("#export-dialog [role=alert]").innerText());})]);
 await file.saveAs(path);await page.locator("#export-dialog").waitFor({state:"hidden"});
};
try{
 await mkdir(out,{recursive:true});
 for(const [width,template] of [[390,"modern"],[768,"citrus"],[1280,"human"]]){
  if(only&&String(width)!==only)continue;
  const p=await browser.newPage({viewport:{width,height:900},hasTouch:width===390});p.setDefaultTimeout(12000);
  const errors=[];p.on("pageerror",e=>errors.push(e.message));
  const f=template==="citrus"?citrusQaFixture():modernQaFixture();f.cover.template=f.cv.design.template=f.letter.design.template=template;
  if(template!=="modern"){f.cover.layout={};f.cv.portableState.layout="classic";if(template==="human"){f.cv.design.colors={};f.letter.design.colors={};}}
  f.chrome.sync=true;Object.assign(f.chrome.shared,{headerMode:"contact",headerHeightMm:32,headerGapMm:12,headerFontSizePt:14,headerDifferentFirstPage:false,headerTextLayout:"stacked"});
  await p.goto(url);await p.locator("#load").setInputFiles({name:"qa.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});await p.waitForFunction(()=>!document.querySelector("#native-docx").disabled);
  const initial=await savedDossier(p);await p.locator('[data-open-part="letter"]').click();
  const panel=part=>p.locator('#documents [data-editor-part="'+part+'"]'),card=part=>panel(part).locator('#'+part+'-dossier-chrome'),field=(part,key)=>card(part).locator("#"+part+"-chrome-"+key);
  const open=async(part,navigate=false)=>{if(navigate){await p.locator("#editor-menu").click();await p.locator('[data-editor-open="'+part+'"]').click();}await panel(part).getByRole("tab",{name:"Gestalten"}).click();await card(part).waitFor({state:"attached"});const d=card(part).locator("..");if(!await d.evaluate(e=>e.open))await d.locator("summary").click();};
  const read=()=>p.evaluate(()=>Object.fromEntries(["cv","letter"].map(part=>{
    const page=document.querySelector('#preview [data-document="'+part+'"]'),rect=page.getBoundingClientRect(),h=page.querySelector(".letter-authored-header"),s=getComputedStyle(h),text=h.querySelector('[data-letter-block="header"]'),ts=getComputedStyle(text);
    return [part,{background:s.backgroundColor,gradient:s.backgroundImage,color:ts.color,fontSize:parseFloat(ts.fontSize)*210/rect.width*72/25.4,height:h.getBoundingClientRect().height*210/rect.width}];
  })));
  const phase=async(name,doExport=true)=>{
    await p.waitForTimeout(200);const state=await savedDossier(p),web=await read(),prefix=join(out,width+"-"+name);
    for(const part of ["cv","letter"]){const c=card(part);if(await c.isVisible())assert.ok(await c.evaluate(el=>el.scrollWidth<=el.clientWidth+1),"Header controls overflow "+width+"px");}
    await writeFile(prefix+".json",JSON.stringify(state));await writeFile(prefix+"-web.json",JSON.stringify(web));if(doExport)for(const fmt of ["pdf","docx"])await save(p,fmt,prefix+"."+fmt);
    console.log(width,name,JSON.stringify(web));return {state,web};
  };
  await open("letter");
  await field("letter","header-background-mode").selectOption("custom");
  await field("letter","header-color").fill("#16455d");
  await field("letter","header-text-mode").selectOption("custom");
  await field("letter","header-text-color").fill("#f5e6a0");
  await field("letter","header-font-size").fill("12.5");
  const solid=await phase("solid");
  for(const part of ["cv","letter"]){assert.equal(solid.web[part].background,"rgb(22, 69, 93)");assert.equal(solid.web[part].gradient,"none");assert.equal(solid.web[part].color,"rgb(245, 230, 160)");assert.ok(Math.abs(solid.web[part].fontSize-12.5)<.05);}
  await field("letter","header-gradient").check();
  await field("letter","header-gradient-color").fill("#23877e");
  const gradient=await phase("gradient");
  for(const part of ["cv","letter"]){assert.match(gradient.web[part].gradient,/rgb\(22, 69, 93\).*rgb\(35, 135, 126\)/);assert.equal(gradient.web[part].color,"rgb(245, 230, 160)");}
  // Turn off sync, change just CV and reset its text/font. Letter keeps its gradient.
  await open("cv",true);await card("cv").locator("#dossier-chrome-sync-cv").uncheck();
  await field("cv","header-color").fill("#f4d7b0");await field("cv","header-gradient").uncheck();
  await field("cv","header-text-mode").selectOption("automatic");
  await field("cv","header-font-size").locator("..").getByRole("button",{name:"Wie Vorlage"}).click();
  const mixed=await phase("mixed");
  assert.equal(mixed.web.cv.background,"rgb(244, 215, 176)");assert.equal(mixed.web.cv.gradient,"none");assert.notEqual(mixed.web.cv.color,"rgb(245, 230, 160)");assert.equal(mixed.state.chrome.cv.headerFontSizePt,null);
  assert.deepEqual(mixed.state.chrome.letter,gradient.state.chrome.shared);
  // Reset only CV's visual colours, then persist and re-import the unchanged portable file.
  await field("cv","header-background-mode").selectOption("template");
  const reset=await phase("reset",false);assert.equal(reset.state.chrome.cv.headerBackgroundColor,null);assert.equal(reset.state.chrome.cv.headerGradientColor,null);
  assert.deepEqual(reset.state.chrome.letter,mixed.state.chrome.letter);
  assert.deepEqual(reset.state.cover,initial.cover);assert.deepEqual(reset.state.cv,initial.cv);assert.deepEqual(reset.state.letter,initial.letter);
  await p.locator("#editor-menu").click();const dl=p.waitForEvent("download");await clickSaveDraft(p);const file=await dl,bytes=[];for await(const chunk of await file.createReadStream())bytes.push(chunk);
  const fresh=await browser.newPage();await fresh.goto(url);await fresh.locator("#load").setInputFiles({name:"roundtrip.json",mimeType:"application/json",buffer:Buffer.concat(bytes)});
  const imported=await waitForPersisted(fresh,j=>j?.chrome.sync===false&&j?.chrome.letter.headerGradientColor==="#23877e");assert.deepEqual(imported.chrome,reset.state.chrome);await fresh.close();
  await p.reload();await p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");assert.deepEqual((await savedDossier(p)).chrome,reset.state.chrome);assert.deepEqual(errors,[]);
  console.log("PASS",width,template);await p.close();
 }
}finally{await browser.close();}
