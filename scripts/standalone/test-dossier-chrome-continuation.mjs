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
  const f=template==="citrus"?citrusQaFixture():modernQaFixture("long");f.cover.template=f.cv.design.template=f.letter.design.template=template;
  if(template!=="modern"){f.cover.layout={};f.cv.portableState.layout="classic";if(template==="human"){f.cv.design.colors={};f.letter.design.colors={};}}
  const sample=f.cv.data.erfahrung[0];f.cv.data.erfahrung=Array.from({length:18},(_,i)=>({...sample,id:"qa-practice-"+(i+1),titel:"Praxisstation "+(i+1)}));
  f.letter.data.richTextHtml="";f.letter.data.text=Array.from({length:17},(_,i)=>"Abschnitt "+(i+1)+". Ich freue mich auf eine vielseitige Lehrstelle und arbeite gerne mit anderen zusammen. In der Schule entwickle ich selbstständig Lösungen für neue Aufgaben.").join("\n\n");
  f.chrome.sync=true;Object.assign(f.chrome.shared,{headerMode:"contact",headerHeightMm:32,headerGapMm:12,headerFontSizePt:14,headerDifferentFirstPage:false,headerTextLayout:"stacked",headerBackgroundColor:"#16455d",headerTextColor:"#ffffff"});
  await p.goto(url);await p.locator("#load").setInputFiles({name:"qa.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});await p.waitForFunction(()=>!document.querySelector("#native-docx").disabled);
  const initial=await savedDossier(p);await p.locator('[data-open-part="letter"]').click();
  const panel=part=>p.locator('#documents [data-editor-part="'+part+'"]'),card=part=>panel(part).locator('#'+part+'-dossier-chrome'),field=(part,key)=>card(part).locator("#"+part+"-chrome-"+key);
  const open=async(part,navigate=false)=>{if(navigate){await p.locator("#editor-menu").click();await p.locator('[data-editor-open="'+part+'"]').click();}await panel(part).getByRole("tab",{name:"Gestalten"}).click();await card(part).waitFor({state:"attached"});const d=card(part).locator("..");if(!await d.evaluate(e=>e.open))await d.locator("summary").click();};
  const read=()=>p.evaluate(()=>Object.fromEntries(["cv","letter"].map(part=>[part,[...document.querySelectorAll('#preview [data-document="'+part+'"]')].map(page=>{
    const rect=page.getBoundingClientRect(),h=page.querySelector(".letter-authored-header"),text=h?.querySelector('[data-letter-block="header"]'),region=page.querySelector('[data-letter-region="text"]')??page.querySelector('[data-cv-story="main"]')??page.querySelector('.cv-classic-main');
    const box=el=>{if(!el)return null;const r=el.getBoundingClientRect(),scale=210/rect.width;return {x:(r.x-rect.x)*scale,y:(r.y-rect.y)*scale,w:r.width*scale,h:r.height*scale}};
    return {header:box(h),contact:box(text),text:text?.innerText.replace(/\s+/g," ").trim()??"",region:box(region),contentTop:region?((region.getBoundingClientRect().y-rect.y)+parseFloat(getComputedStyle(region).paddingTop||"0"))*210/rect.width:null,ready:page.dataset[part+"Pagination"],background:h?getComputedStyle(h).backgroundColor:null};
  })])));
  const phase=async(name,doExport=true)=>{
    await p.waitForFunction(()=>[...document.querySelectorAll('#preview [data-document="letter"],#preview [data-document="cv"]')].every(e=>e.dataset[e.dataset.document+"Pagination"]!=="pending"));await p.waitForTimeout(200);const state=await savedDossier(p),web=await read(),prefix=join(out,width+"-"+name);
    for(const part of ["cv","letter"]){const c=card(part);if(await c.isVisible())assert.ok(await c.evaluate(el=>el.scrollWidth<=el.clientWidth+1),"Header controls overflow "+width+"px");}
    await writeFile(prefix+".json",JSON.stringify(state));await writeFile(prefix+"-web.json",JSON.stringify(web));if(doExport&&(process.env.CV_STOCK_CONTINUATION!=="1"||name.startsWith("stock")))for(const fmt of ["pdf","docx"])await save(p,fmt,prefix+"."+fmt);
    console.log(width,name,JSON.stringify(web));return {state,web};
  };
  await open("letter");
  await field("letter","different-first-page").check();
  await field("letter","continuation-mode").selectOption("none");
  const settle=async()=>{await p.waitForFunction(()=>[...document.querySelectorAll('#preview [data-document="letter"],#preview [data-document="cv"]')].every(e=>e.dataset[e.dataset.document+"Pagination"]!=="pending"));await p.waitForTimeout(100);return read();};
  await field("letter","header-height").fill("40");
  const beforeGap=await settle();
  await field("letter","header-gap").fill("16");
  const beforeOffset=await settle();
  for(const part of ["cv","letter"])assert.ok(Math.abs(beforeOffset[part][0].contentTop-beforeGap[part][0].contentTop-4)<.2,part+" body gap");
  await field("letter","header-content-offset").fill("3");
  const shifted=await settle();
  for(const part of ["cv","letter"])assert.ok(Math.abs(shifted[part][0].contact.y-beforeOffset[part][0].contact.y-3)<.2,part+" header offset");
  const none=await phase("none");
  for(const part of ["cv","letter"]){assert.ok(none.web[part].length>=2,part+" must be multipage");assert.ok(none.web[part].every(x=>x.ready==="ready"));assert.match(none.web[part][0].text,/Lea Müller/);assert.ok(Math.abs(none.web[part][0].header.h-40)<.15);assert.ok(none.web[part].slice(1).every(x=>!x.header));}
  await field("letter","continuation-mode").selectOption("legacy");
  const reduced=await phase("reduced");
  for(const part of ["cv","letter"]){assert.match(reduced.web[part][1].text,/Lea Müller/);assert.doesNotMatch(reduced.web[part][1].text,/Dorfstrasse|Hubersdorf/);}
  await field("letter","continuation-mode").selectOption("compact");
  const compact=await phase("compact");for(const part of ["cv","letter"]){assert.ok(compact.web[part][1].header);assert.equal(compact.web[part][1].text,"");}
  await field("letter","continuation-mode").selectOption("contact");
  const full=await phase("full");for(const part of ["cv","letter"]){assert.match(full.web[part][1].text,/Dorfstrasse/);}
  await field("letter","different-first-page").uncheck();
  const same=await phase("same");assert.equal(same.state.chrome.shared.headerContinuationMode,"contact");
  for(const part of ["cv","letter"]){assert.ok(same.web[part].every(x=>x.text===same.web[part][0].text));}
  for(const key of ["header-height","header-gap","header-content-offset"])await field("letter",key).locator("..").getByRole("button",{name:"Standard"}).click();
  const reset=await phase("reset",false);assert.equal(reset.state.chrome.shared.headerHeightMm,null);assert.equal(reset.state.chrome.shared.headerGapMm,12);assert.equal(reset.state.chrome.shared.headerContentOffsetYMm,0);
  assert.deepEqual(reset.state.cover,initial.cover);assert.deepEqual(reset.state.cv,initial.cv);assert.deepEqual(reset.state.letter,initial.letter);
  await p.locator("#editor-menu").click();const dl=p.waitForEvent("download");await clickSaveDraft(p);const file=await dl,bytes=[];for await(const chunk of await file.createReadStream())bytes.push(chunk);
  const fresh=await browser.newPage();await fresh.goto(url);await fresh.locator("#load").setInputFiles({name:"roundtrip.json",mimeType:"application/json",buffer:Buffer.concat(bytes)});
  const imported=await waitForPersisted(fresh,j=>j?.chrome.shared.headerContinuationMode==="contact");assert.deepEqual(imported.chrome,reset.state.chrome);await fresh.close();
  await p.reload();await p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");assert.deepEqual((await savedDossier(p)).chrome,reset.state.chrome);assert.deepEqual(errors,[]);
  if(process.env.CV_STOCK_CONTINUATION){
    await open("letter");
    await field("letter","header-background-mode").selectOption("template");
    await field("letter","header-text-mode").selectOption("automatic");
    await field("letter","different-first-page").check();
    await field("letter","continuation-mode").selectOption("none");
    const stockNone=await phase("stock-none");
    assert.ok(stockNone.web.letter.slice(1).every(x=>!x.header));
    await field("letter","continuation-mode").selectOption("legacy");
    const stockReduced=await phase("stock-reduced");
    assert.doesNotMatch(stockReduced.web.letter[1].text,/Dorfstrasse|Hubersdorf/);
    if(process.env.CV_REVERSE_LIMIT==="1"){
      await field("letter","header-mode").selectOption("compact");
      await field("letter","continuation-mode").selectOption("contact");
      const reverse=await phase("reverse",false);
      assert.match(reverse.web.letter[1].text,/Dorfstrasse/);
      await save(p,"pdf",join(out,width+"-reverse.pdf"));
      await p.locator("#editor-download").click();await p.locator("#export-all").click();await p.locator('[data-export-format="docx"]').click();await p.locator("#export-submit").click();
      const alert=p.locator("#export-dialog [role=alert]");await alert.waitFor({state:"visible"});assert.match(await alert.innerText(),/grössere Kontakt-Kopfzeile ab Seite 2/);
    }
  }
  console.log("PASS",width,template);await p.close();
 }
}finally{await browser.close();}
