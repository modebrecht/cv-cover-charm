import {clickSaveDraft,clickHomeNew,clickPrint} from "./editor-action-paths.mjs";
import {openCvRubricSettings} from "./open-cv-rubric-settings.mjs";
import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve} from "node:path";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
const [url,mode="assert"]=process.argv.slice(2);
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
const scroll=()=>{const el=document.querySelector("[data-editor-form-scroll]"),v=document.querySelector(".editor-preview");return {top:el.scrollTop,max:el.scrollHeight-el.clientHeight,body:window.scrollY,preview:v.scrollTop,focus:document.activeElement?.tagName};};
try{
 for(const width of [390,768,1280]){
  const p=await browser.newPage({viewport:{width,height:800},hasTouch:width<768});
  p.setDefaultTimeout(12000);
  const errors=[];p.on("pageerror",e=>errors.push(e.message));
  await p.goto(url);const f=modernQaFixture("long");
  f.cover.data.beilagen=["Lebenslauf","Zeugnisse","Schnupperberichte","Diplome"];
  await p.locator("#load").setInputFiles({name:"fixture.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});
  await p.waitForFunction(()=>!document.querySelector("#native-docx").disabled);
  await p.locator('[data-open-part="cover"]').click();
  const section=part=>p.locator(`#documents [data-editor-part="${part}"]`);
  async function select(part){await p.locator("#editor-menu").click();await p.locator(`[data-editor-open="${part}"]`).click();}
  async function check(name,control,action=()=>control.click(),{keyboard=false,setup=true,expected}={}){
   if(setup)await control.evaluate(e=>e.scrollIntoView({block:"center",inline:"nearest"}));
   await p.waitForTimeout(100);const before=await p.evaluate(scroll);
   await action();await p.waitForTimeout(220);const after=await p.evaluate(scroll);
   const target=expected??Math.min(before.top,after.max);
   const pass=Math.abs(after.top-target)<=2&&Math.abs(after.body-before.body)<=2&&(!keyboard||!["INPUT","TEXTAREA"].includes(after.focus));
   console.log(JSON.stringify({width,name,before,after,expected:target,pass}));
   if(mode!=="observe")assert.ok(pass,name+" "+JSON.stringify({before,after,target}));
  }
  const cover=section("cover");
  const attachments=cover.locator("#cover-attachments");
  const attDetails=attachments.locator("xpath=ancestor::details[1]");
  if(await attDetails.count()&&!(await attDetails.evaluate(e=>e.open)))await attDetails.locator("summary").click();
  await check("attachment move",attachments.locator(".cover-attachment-row").nth(1).getByRole("button",{name:/Nach oben/}),undefined,{keyboard:true});
  await check("attachment remove",attachments.locator(".cover-attachment-row").nth(1).getByRole("button",{name:/Entfernen/}),undefined,{keyboard:true});
  await attachments.locator("[data-add]").click();
  assert.match(await p.evaluate(()=>document.activeElement?.id),/^cover-beilage-/);
  await check("cover transfer",p.locator("#cover-transfer"));
  const checkbox=cover.locator('input[type="checkbox"]:visible').first();
  if(await checkbox.count())await check("cover visibility",checkbox,()=>checkbox.click());
  await select("cv");
  const cv=section("cv"),list=cv.locator("#cv-list-erfahrung"),details=list.locator("xpath=ancestor::details[1]");
  await openCvRubricSettings(details);
  await p.locator("#cv-experience-auto-sort").uncheck();
  await check("CV move",list.locator("[data-row]").nth(5).getByRole("button",{name:"Nach oben"}),undefined,{keyboard:true});
  await check("CV delete",list.locator("[data-row]").nth(5).getByRole("button",{name:"Entfernen"}),undefined,{keyboard:true});
  const field=list.locator("[data-row]").nth(5).locator("input").first();
  await check("CV field edit",field,()=>field.fill("QA geändert"));
  await check("theme cycle",p.locator("#home-theme"),async()=>{if(width<1024){await p.locator("#editor-menu").click();await p.locator("#editor-theme-menu").click();await p.keyboard.press("Escape");}else await p.locator("#home-theme").click();},{setup:false});
  await check("history open/escape",p.locator("#editor-history summary"),async()=>{await p.locator("#editor-history summary").click();await p.keyboard.press("Escape");assert.equal(await p.locator("#editor-history").evaluate(e=>e.open),false);},{setup:false});
  await check("content confirmation cancel",p.locator("#editor-menu"),async()=>{await p.locator("#editor-menu").click();await p.locator("#editor-clear").click();await p.locator("#editor-content-cancel").click();await p.keyboard.press("Escape");},{setup:false});
  await check("menu open/escape",p.locator("#editor-menu"),async()=>{await p.locator("#editor-menu").click();await p.keyboard.press("Escape")},{setup:false});
  await check("panel hide/show",p.locator("#editor-form-toggle"),async()=>{await p.locator("#editor-form-toggle").click();await p.locator("#editor-form-toggle").click();},{setup:false});
  await check("editor menu file actions hidden",p.locator("#editor-menu"),async()=>{await p.locator("#editor-menu").click();assert.equal(await p.locator("#new").isVisible(),false);assert.equal(await p.locator("#editor-library").isVisible(),false);await p.keyboard.press("Escape");},{setup:false});
  await check("JSON download",p.locator("#editor-menu"),async()=>{await p.locator("#editor-menu").click();const downloaded=p.waitForEvent("download");await clickSaveDraft(p);await downloaded;await p.keyboard.press("Escape");},{setup:false});
  await check("menu same document",p.locator("#editor-menu"),()=>select("cv"),{setup:false});
  await check("download modal cancel",p.locator("#editor-download"),async()=>{
   await p.locator("#editor-download").click();await p.locator('[data-export-format="docx"]').click();await p.locator("#export-close").click();
  },{setup:false});
  await check("print",p.locator("#editor-menu"),async()=>{
   await p.evaluate(()=>window.print=()=>document.body.dataset.printed="yes");await clickPrint(p);await p.waitForFunction(()=>document.body.dataset.printed==="yes");
  },{setup:false});
  const fill=cv.getByRole("tab",{name:"Ausfüllen"}),design=cv.getByRole("tab",{name:"Gestalten"});
  await check("active tab",fill,()=>fill.click(),{setup:false});
  const beforeTab=await p.evaluate(scroll);
  await design.click();await cv.locator("[data-cover-template-grid] button").last().waitFor();
  const font=cv.locator("#cv-design-font");
  await check("font choice",font,()=>font.selectOption({index:1}));
  await check("design reset",cv.getByRole("button",{name:"Gestaltung zurücksetzen",exact:true}),()=>cv.getByRole("button",{name:"Gestaltung zurücksetzen",exact:true}).click());
  const beforeDesign=await p.evaluate(scroll);
  await check("return fill tab",fill,()=>fill.click(),{setup:false,expected:beforeTab.top});
  await check("return design tab",design,()=>design.click(),{setup:false,expected:beforeDesign.top});
  await check("menu design reset",p.locator("#editor-menu"),async()=>{await p.locator("#editor-menu").click();await p.locator("#editor-menu-reset").click();},{setup:false});
  const marginCard=cv.locator("#cv-page-margins");
  const marginDetails=marginCard.locator("xpath=ancestor::details[1]");
  if(!await marginDetails.evaluate(e=>e.open))await marginDetails.locator("summary").click();
  const left=marginCard.locator("#cv-page-margin-left");
  await check("CV page margin",left,async()=>{await left.fill(String(Number(await left.inputValue())+3));await left.press("Enter");});
  await check("CV continuation margin",marginCard.locator("#cv-continuation-top"),async()=>{
    const r=marginCard.locator("#cv-continuation-top");await r.fill(String(Number(await r.inputValue())+5));
  });
  await check("CV margin reset",marginCard.locator("#cv-page-margin-reset"));
  await check("CV continuation reset",marginCard.locator("#cv-continuation-top-reset"));
  await fill.click();
  await list.locator("[data-add]").click();
  assert.match(await p.evaluate(()=>document.activeElement?.id),/^cv-erfahrung-/);
  await check("accordion collapse",details.locator(":scope > summary"));
  await check("accordion reopen",details.locator(":scope > summary"));
  await select("letter");
  const letter=section("letter");
  const rich=letter.locator(".letter-rich-input");
  if(!(await rich.count()))await letter.getByRole("button",{name:"Text formatieren"}).click();
  await rich.waitFor();
  await check("letter formatting",letter.getByRole("button",{name:"Fett"}));
  assert.deepEqual(errors,[]);await p.close();
 }
}finally{await browser.close()}
