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
  const p=await browser.newPage({viewport:{width,height:900},hasTouch:width===390});p.setDefaultTimeout(15000);
  const errors=[];p.on("pageerror",e=>errors.push(e.message));
  const f=template==="citrus"?citrusQaFixture():modernQaFixture("long");
  f.cover.template=f.cv.design.template=f.letter.design.template=template;
  if(template!=="modern"){f.cover.layout={};f.cv.portableState.layout="classic";if(template==="human"){f.cv.design.colors={};f.letter.design.colors={};}}
  const sample=f.cv.data.erfahrung[0];f.cv.data.erfahrung=Array.from({length:12},(_,i)=>({...sample,id:"qa-practice-"+(i+1),titel:"Praxisstation "+(i+1)}));
  f.letter.data.richTextHtml="";f.letter.data.text=Array.from({length:17},(_,i)=>"Abschnitt "+(i+1)+". Ich freue mich auf eine vielseitige Lehrstelle und arbeite gerne mit anderen zusammen. In der Schule entwickle ich selbstständig Lösungen für neue Aufgaben.").join("\n\n");
  f.letter.data.beilagen=["Zeugnis der Sekundarschule","Schnupperbericht Informatik"];
  f.letter.data.showBeilagen=true;
  f.chrome.sync=true;Object.assign(f.chrome.shared,{headerMode:"contact",headerHeightMm:32,headerGapMm:12,headerFontSizePt:14,headerDifferentFirstPage:false,headerTextLayout:"stacked",footerMode:"compact",footerHeightMm:null});
  await p.goto(url);await p.locator("#load").setInputFiles({name:"qa.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});await p.waitForFunction(()=>!document.querySelector("#native-docx").disabled);
  const initial=await savedDossier(p);await p.locator('[data-open-part="letter"]').click();
  const panel=part=>p.locator('#documents [data-editor-part="'+part+'"]'),card=part=>panel(part).locator('#'+part+'-dossier-chrome'),field=(part,key)=>card(part).locator("#"+part+"-chrome-"+key);
  const open=async(part,navigate=false)=>{if(navigate){await p.locator("#editor-menu").click();await p.locator('[data-editor-open="'+part+'"]').click();}await panel(part).getByRole("tab",{name:"Gestalten"}).click();await card(part).waitFor({state:"attached"});const d=card(part).locator("..");if(!await d.evaluate(e=>e.open))await d.locator("summary").click();};
  const read=()=>p.evaluate(()=>Object.fromEntries(["cv","letter"].map(part=>[part,[...document.querySelectorAll('#preview [data-document="'+part+'"]')].map(page=>{
    const rect=page.getBoundingClientRect(),h=page.querySelector(".letter-authored-footer"),region=page.querySelector('[data-letter-region="text"]')??page.querySelector('[data-cv-story="main"]');
    const box=el=>{if(!el)return null;const r=el.getBoundingClientRect(),scale=210/rect.width;return {x:(r.x-rect.x)*scale,y:(r.y-rect.y)*scale,w:r.width*scale,h:r.height*scale}};
    const fields=[...h?.querySelectorAll("[data-footer-field]")??[]].map(e=>({text:e.textContent,box:box(e),fontSize:parseFloat(getComputedStyle(e).fontSize)*210/rect.width*72/25.4,color:getComputedStyle(e).color}));
    return {footer:box(h),mode:h?.dataset.footerMode,fields,ready:page.dataset[part+"Pagination"],background:h?getComputedStyle(h).backgroundColor:null,gradient:h?getComputedStyle(h).backgroundImage:null,
      bodyBottom:region?parseFloat(getComputedStyle(region)[part==="letter"?"marginBottom":"paddingBottom"])*210/rect.width:null,bodyAttachments:!!page.querySelector('[data-letter-region] [data-letter-block="attachments"]')};
  })])));
  const settle=async()=>{await p.waitForFunction(()=>[...document.querySelectorAll('#preview [data-document="letter"],#preview [data-document="cv"]')].every(e=>e.dataset[e.dataset.document+"Pagination"]!=="pending"));await p.waitForTimeout(180);return read();};
  const phase=async(name,doExport=true)=>{
    const web=await settle(),state=await savedDossier(p),prefix=join(out,width+"-"+name);
    for(const part of ["cv","letter"])assert.ok(web[part].every(e=>e.ready==="ready"),part+" page ready "+name);
    for(const part of ["cv","letter"])if(await card(part).isVisible())assert.ok(await card(part).evaluate(el=>el.scrollWidth<=el.clientWidth+1),"Footer controls overflow");
    await writeFile(prefix+".json",JSON.stringify(state));await writeFile(prefix+"-web.json",JSON.stringify(web,null,2));
    console.log(width,name,JSON.stringify(Object.fromEntries(Object.entries(web).map(([part,pages])=>[part,pages.map(r=>({footer:r.footer,mode:r.mode,fields:r.fields.map(f=>f.text),bodyBottom:r.bodyBottom,ready:r.ready,bodyAttachments:r.bodyAttachments}))]))));
    if(doExport)for(const fmt of ["pdf","docx"])await save(p,fmt,prefix+"."+fmt);
    return {state,web};
  };
  await open("letter");await field("letter","footer-mode").selectOption("details");
  await field("letter","footer-height").fill("24");
  await field("letter","footer-layout").selectOption("inline");
  await field("letter","footer-background-mode").selectOption("custom");
  await field("letter","footer-color").fill("#16455d");await field("letter","footer-gradient").check();await field("letter","footer-gradient-color").fill("#23877e");
  await field("letter","footer-text-mode").selectOption("custom");await field("letter","footer-text-color").fill("#f5e6a0");
  await field("letter","footer-font-size").fill("10");
  const before=await settle();await field("letter","footer-content-offset").fill("1");const after=await settle();
  for(const part of ["cv","letter"])assert.ok(Math.abs(after[part].at(-1).fields[0].box.y-before[part].at(-1).fields[0].box.y-1)<.2);
  const inline=await phase("inline");
  for(const part of ["cv","letter"]){assert.ok(Math.abs(inline.web[part].at(-1).footer.h-24)<.15);assert.equal(inline.web[part].at(-1).background,"rgb(22, 69, 93)");assert.match(inline.web[part].at(-1).gradient,/rgb\(22, 69, 93\).*rgb\(35, 135, 126\)/);assert.ok(inline.web[part].at(-1).fields.every(x=>x.color==="rgb(245, 230, 160)"&&Math.abs(x.fontSize-10)<.05));}
  assert.ok(inline.web.letter.length>=2);assert.ok(inline.web.letter.slice(0,-1).every(x=>x.mode==="compact"&&!x.fields.length&&!x.bodyAttachments));assert.equal(inline.web.letter.at(-1).fields.map(f=>f.text).join("|"),"Beilagen|Zeugnis der Sekundarschule · Schnupperbericht Informatik");
  await field("letter","footer-layout").selectOption("stacked");
  await field("letter","footer-content-offset").fill("-1");
  const stacked=await phase("stacked");assert.equal(stacked.web.letter.at(-1).fields.map(f=>f.text).join("|"),"Beilagen|Zeugnis der Sekundarschule|Schnupperbericht Informatik");
  await field("letter","footer-mode").selectOption("compact");await field("letter","footer-height").fill("8");
  const compact=await phase("compact");for(const part of ["cv","letter"])assert.ok(compact.web[part].every(x=>Math.abs(x.footer.h-8)<.15&&!x.fields.length));assert.ok(compact.web.letter.at(-1).bodyAttachments);
  await field("letter","footer-mode").selectOption("none");const none=await phase("none");for(const part of ["cv","letter"])assert.ok(none.web[part].every(x=>!x.footer));assert.ok(none.web.letter.at(-1).bodyAttachments);
  // Separate scopes: CV keeps no footer while letter preserves its own settings.
  await card("letter").locator("#dossier-chrome-sync-letter").uncheck();
  await field("letter","footer-mode").selectOption("details");await field("letter","footer-height").fill("24");
  const mixed=await phase("mixed");assert.ok(mixed.web.cv.every(x=>!x.footer));assert.ok(mixed.web.letter.at(-1).fields.length>=2);assert.equal(mixed.state.chrome.cv.footerMode,"none");
  await field("letter","footer-background-mode").selectOption("template");await field("letter","footer-text-mode").selectOption("automatic");
  await field("letter","footer-font-size").locator("..").getByRole("button",{name:"Wie Vorlage"}).click();
  await field("letter","footer-height").locator("..").getByRole("button",{name:"Standard"}).click();
  await field("letter","footer-content-offset").locator("..").getByRole("button",{name:"Standard"}).click();
  const reset=await phase("reset");assert.equal(reset.state.chrome.letter.footerHeightMm,null);assert.equal(reset.state.chrome.letter.footerContentOffsetYMm,0);assert.equal(reset.state.chrome.letter.footerTextColor,null);
  assert.deepEqual(reset.state.cover,initial.cover);assert.deepEqual(reset.state.cv,initial.cv);assert.deepEqual(reset.state.letter,initial.letter);
  await p.locator("#editor-menu").click();const dl=p.waitForEvent("download");await clickSaveDraft(p);const file=await dl,bytes=[];for await(const chunk of await file.createReadStream())bytes.push(chunk);
  const fresh=await browser.newPage();await fresh.goto(url);await fresh.locator("#load").setInputFiles({name:"roundtrip.json",mimeType:"application/json",buffer:Buffer.concat(bytes)});
  const imported=await waitForPersisted(fresh,j=>j?.chrome.sync===false&&j?.chrome.letter.footerMode==="details");assert.deepEqual(imported.chrome,reset.state.chrome);await fresh.close();
  await p.reload();await p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");assert.deepEqual((await savedDossier(p)).chrome,reset.state.chrome);assert.deepEqual(errors,[]);
  console.log("PASS",width,template);await p.close();
 }
}finally{await browser.close();}
