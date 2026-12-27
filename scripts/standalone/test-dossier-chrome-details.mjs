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
async function download(p,format,dest){
 await p.locator("#editor-download").click();await p.locator("#export-all").click();await p.locator('[data-export-format="'+format+'"]').click();
 const dl=p.waitForEvent("download",{timeout:45000});await p.locator("#export-submit").click();
 const file=await Promise.race([dl,p.locator("#export-dialog [role=alert]").waitFor({state:"visible",timeout:45000}).then(async()=>{throw Error(await p.locator("#export-dialog [role=alert]").innerText());})]);
 await file.saveAs(dest);await p.locator("#export-dialog").waitFor({state:"hidden"});
}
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
  f.letter.data.beilagen=["Zeugnis der Sekundarschule","Schnupperbericht Informatik"];f.letter.data.showBeilagen=true;
  f.chrome.sync=true;Object.assign(f.chrome.shared,{headerMode:"contact",headerHeightMm:42,headerGapMm:12,headerFontSizePt:10,headerDifferentFirstPage:false,headerTextLayout:"stacked",footerMode:"details",footerHeightMm:24,footerFontSizePt:10});
  delete f.cv.design.chromeContent;delete f.letter.design.chromeContent;
  await p.goto(url);await p.locator("#load").setInputFiles({name:"qa.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});await p.waitForFunction(()=>!document.querySelector("#native-docx").disabled);
  const initial=await savedDossier(p);await p.locator('[data-open-part="letter"]').click();
  const panel=part=>p.locator('#documents [data-editor-part="'+part+'"]'),card=part=>panel(part).locator('#'+part+'-dossier-chrome'),field=(part,key)=>card(part).locator("#"+part+"-chrome-"+key);
  const open=async(part,navigate=false)=>{if(navigate){await p.locator("#editor-menu").click();await p.locator('[data-editor-open="'+part+'"]').click();}await panel(part).getByRole("tab",{name:"Gestalten"}).click();await card(part).waitFor({state:"attached"});const d=card(part).locator("..");if(!await d.evaluate(e=>e.open))await d.locator("summary").click();};
  const settle=async()=>{await p.waitForFunction(()=>[...document.querySelectorAll('#preview [data-document="letter"],#preview [data-document="cv"]')].every(e=>e.dataset[e.dataset.document+"Pagination"]!=="pending"));await p.waitForTimeout(180);};
  const phase=async(name)=>{
   await settle();const state=await savedDossier(p);
   const web=await p.evaluate(()=>Object.fromEntries(["cv","letter"].map(part=>[part,[...document.querySelectorAll('#preview [data-document="'+part+'"]')].map(page=>{
    const b=page.getBoundingClientRect(),k=210/b.width;
    const rect=r=>({x:(r.x-b.x)*k,y:(r.y-b.y)*k,w:r.width*k,h:r.height*k});
    const field=e=>{let range=document.createRange();range.selectNodeContents(e);const c=getComputedStyle(e);return {text:e.textContent,box:rect(range.getBoundingClientRect()),font:c.fontFamily,pt:parseFloat(c.fontSize)*k*72/25.4,bold:Number(c.fontWeight)>=600}};
    const band=(name,side)=>{const e=page.querySelector(".letter-authored-"+name);if(!e)return null;const c=getComputedStyle(e);const fields=name==="header"?[...e.querySelectorAll("[data-header-field]"),...[...e.querySelectorAll('[data-letter-block="header"] *')].filter(x=>!x.childElementCount&&x.textContent.trim())]:[...e.querySelectorAll("[data-footer-field]")];const edge=e.querySelector("[data-chrome-edge]");return {box:rect(e.getBoundingClientRect()),width:edge?rect(edge.getBoundingClientRect()).h:0,color:edge?getComputedStyle(edge).backgroundColor:null,fields:fields.map(field)};};
    return {header:band("header","borderBottom"),footer:band("footer","borderTop"),ready:page.dataset[part+"Pagination"]};
   })])));
   const prefix=join(out,width+"-"+name);await writeFile(prefix+".json",JSON.stringify(state));await writeFile(prefix+"-web.json",JSON.stringify(web,null,2));
   console.log(width,name,JSON.stringify(Object.fromEntries(Object.entries(web).map(([part,pages])=>[part,pages.map(x=>({header:x.header?.fields.map(f=>f.text),footer:x.footer?.fields.map(f=>f.text),edge:[x.header?.width,x.footer?.width]}))]))));
   for(const part of ["cv","letter"])if(await card(part).isVisible())assert.ok(await card(part).evaluate(e=>e.scrollWidth<=e.clientWidth+1));
   for(const fmt of ["pdf","docx"])await download(p,fmt,prefix+"."+fmt);
   return {state,web};
  };
  await open("letter");
  await field("letter","shared-font").selectOption("times");await field("letter","border-enabled").check();await field("letter","border-color").fill("#a04317");await field("letter","border-width").fill("1.6");
  for(const [key,text] of [["header-title","Briefkopf"],["header-text","Eigener Briefkopf"],["footer-title","Briefende"],["footer-text","Eigener Fusstext"]]){
    await field("letter",key+"-enabled").check();await field("letter",key).fill(text);
  }
  await open("cv",true);
  assert.equal(await field("cv","shared-font").inputValue(),"times");
  assert.equal(await field("cv","header-title-enabled").isChecked(),false);
  await field("cv","header-title-enabled").check(); // actual document title fallback
  await field("cv","header-text-enabled").check();await field("cv","header-text").fill("Eigener CV Kopf");
  await field("cv","footer-title-enabled").check();await field("cv","footer-title").fill("CV Ende");
  await field("cv","footer-text-enabled").check();await field("cv","footer-text").fill("Eigener CV Fuss");
  const full=await phase("details");
  for(const part of ["cv","letter"])for(const page of full.web[part]){
    assert.ok(Math.abs(page.header.width-1.6)<.15&&Math.abs(page.footer.width-1.6)<.15);
    assert.ok(page.header.fields.every(x=>/Times/.test(x.font)));assert.ok(page.footer.fields.every(x=>/Times/.test(x.font)));
  }
  assert.equal(full.state.letter.design.chromeContent.headerTitle,"Briefkopf");assert.equal(full.state.cv.design.chromeContent.headerTitle??"","");
  assert.equal(full.state.chrome.shared.textFont,"times");
  // Integrated acceptance of the shared chrome, local physical margins and
  // per-document content together, not just each control in isolation.
  const marginCard=part=>panel(part).locator("#"+part+"-page-margins");
  for(const part of ["cv","letter"]){
    if(part==="letter")await open("letter",true);
    const card=marginCard(part),details=card.locator("..");
    if(!await details.evaluate(e=>e.open))await details.locator("summary").click();
    for(const side of ["left","top"]){
      const input=card.locator("#"+part+"-page-margin-"+side);
      await input.fill(String(Number(await input.inputValue())+2));await input.press("Enter");
    }
  }
  const combined=await phase("combined-margins");
  assert.deepEqual(combined.state.chrome,full.state.chrome);
  assert.deepEqual(combined.state.cv.design.chromeContent,full.state.cv.design.chromeContent);
  assert.deepEqual(combined.state.letter.design.chromeContent,full.state.letter.design.chromeContent);
  assert.ok(combined.state.pageMargins.cv&&combined.state.pageMargins.letter);
  for(const part of ["cv","letter"])for(const page of combined.web[part]){
    assert.ok(Math.abs(page.header.width-1.6)<.15&&Math.abs(page.footer.width-1.6)<.15);
    assert.ok(page.header.fields.every(x=>/Times/.test(x.font)));assert.ok(page.footer.fields.every(x=>/Times/.test(x.font)));
  }
  await marginCard("letter").locator("#letter-page-margin-reset").click();
  await open("cv",true);
  const cvMargins=marginCard("cv");if(!await cvMargins.locator("..").evaluate(e=>e.open))await cvMargins.locator("..").locator("summary").click();
  await cvMargins.locator("#cv-page-margin-reset").click();
  assert.ok(!(await savedDossier(p)).pageMargins.cv&&!(await savedDossier(p)).pageMargins.letter);
  await field("cv","header-mode").selectOption("compact");await field("cv","footer-mode").selectOption("compact");await field("cv","footer-height").fill("10");
  const compact=await phase("compact");
  for(const part of ["cv","letter"])assert.ok(compact.web[part].every(x=>x.header.fields.length===2&&x.footer.fields.length===3&&Math.abs(x.header.width-1.6)<.15&&Math.abs(x.footer.width-1.6)<.15));
  await field("cv","border-color-reset").click();await field("cv","border-width").locator("..").getByRole("button",{name:"Standard"}).click();
  const auto=await phase("automatic");
  for(const part of ["cv","letter"])assert.ok(auto.web[part].every(x=>Math.abs(x.header.width-.6)<.15&&Math.abs(x.footer.width-.6)<.15&&x.header.color===x.footer.color));
  assert.equal(auto.state.chrome.shared.borderColor,null);
  await field("cv","shared-font").selectOption("template");await field("cv","border-enabled").uncheck();
  for(const key of ["header-title","header-text","footer-title","footer-text"])await field("cv",key+"-enabled").uncheck();
  await settle();
  assert.ok(await p.locator('#preview [data-chrome-edge]').count()===0,"frame disabled in preview");
  assert.ok(await p.locator('#preview .letter-authored-header').evaluateAll(nodes=>nodes.every(e=>parseFloat(getComputedStyle(e).borderBottomWidth)===0)),"old template edge disabled");
  const off=await phase("off");const reset=off.state;assert.equal(reset.chrome.shared.borderEnabled,false);assert.equal(reset.chrome.shared.borderColor,null);assert.equal(reset.chrome.shared.borderWidthMm,.6);assert.equal(reset.chrome.shared.textFont,null);
  assert.equal(reset.cv.design.chromeContent.headerText,"Eigener CV Kopf");assert.equal(reset.letter.design.chromeContent.headerText,"Eigener Briefkopf");
  assert.deepEqual(reset.cv.data,initial.cv.data);assert.deepEqual(reset.letter.data,initial.letter.data);assert.deepEqual(reset.cover,initial.cover);
  await field("cv","header-text-enabled").check();const long="Sehr langer Kopfzeilentext ".repeat(9).slice(0,240);
  await field("cv","header-text").fill(long);await settle();
  assert.equal((await savedDossier(p)).cv.design.chromeContent.headerText,long);
  // The authored Web/PDF clips a long label like Main; do not silently
  // produce a wrapping Word label which overlaps the contact/body.
  await download(p,"pdf",join(out,width+"-long-text.pdf"));
  await p.locator("#editor-download").click();await p.locator("#export-all").click();await p.locator('[data-export-format="docx"]').click();await p.locator("#export-submit").click();
  const alert=p.locator("#export-dialog [role=alert]");await alert.waitFor({state:"visible"});assert.match(await alert.innerText(),/Kopfzeilentext ist zu lang/);await p.locator("#export-close").click();
  await field("cv","header-text").fill("Eigener CV Kopf");await field("cv","header-text-enabled").uncheck();
  await card("cv").locator("#dossier-chrome-sync-cv").uncheck();await field("cv","shared-font").selectOption("humanist");
  const independent=await savedDossier(p);assert.equal(independent.chrome.cv.textFont,"humanist");assert.equal(independent.chrome.letter.textFont,null);
  assert.deepEqual(independent.cv.design.chromeContent,reset.cv.design.chromeContent);assert.deepEqual(independent.letter.design.chromeContent,reset.letter.design.chromeContent);
  await field("cv","header-text-enabled").check();
  const separated=await phase("independent");
  assert.equal(separated.state.chrome.sync,false);assert.equal(separated.state.chrome.cv.textFont,"humanist");assert.equal(separated.state.chrome.letter.textFont,null);
  assert.ok(separated.web.cv.every(p=>p.header.fields.some(x=>x.text==="Eigener CV Kopf"&&/Verdana/.test(x.font))));
  assert.ok(separated.web.letter.every(p=>p.header.fields.every(x=>x.text!=="Eigener CV Kopf")));
  await field("cv","header-text-enabled").uncheck();
  await field("cv","shared-font").selectOption("template");await card("cv").locator("#dossier-chrome-sync-cv").check();
  await p.locator("#editor-menu").click();const dl=p.waitForEvent("download");await clickSaveDraft(p);const file=await dl,bytes=[];for await(const chunk of await file.createReadStream())bytes.push(chunk);
  const fresh=await browser.newPage();await fresh.goto(url);await fresh.locator("#load").setInputFiles({name:"roundtrip.json",mimeType:"application/json",buffer:Buffer.concat(bytes)});
  const imported=await waitForPersisted(fresh,j=>j?.cv.design.chromeContent?.headerText==="Eigener CV Kopf");
  assert.deepEqual(imported.cv.design.chromeContent,reset.cv.design.chromeContent);assert.deepEqual(imported.letter.design.chromeContent,reset.letter.design.chromeContent);await fresh.close();
  await p.reload();await p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");assert.deepEqual((await savedDossier(p)).chrome.shared,reset.chrome.shared);assert.deepEqual(errors,[]);
  console.log("PASS",width,template);await p.close();
 }
}finally{await browser.close();}
