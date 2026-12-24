import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve,join} from "node:path";
import {mkdir,readFile} from "node:fs/promises";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
import {createBlankModernProject} from "../../standalone/project.mjs";
import {savedDossier} from "./persisted-dossier.mjs";
const [url,out]=process.argv.slice(2);
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
const key="bewerbungsdossier:editor-panel-width";
try {
 await mkdir(out,{recursive:true});
 for(const width of [390,768,1280]){
  const p=await browser.newPage({viewport:{width,height:850},hasTouch:width===390});
  p.setDefaultTimeout(25000);
  const errors=[],outside=[];p.on("pageerror",e=>errors.push(e.message));p.on("request",r=>{if(!r.url().startsWith(url)&&!/^(blob|data):/.test(r.url()))outside.push(r.url())});
  await p.goto(url);
  const upload=async(f)=>{await p.locator("#load").setInputFiles({name:"fixture.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});await p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");};
  const modal=p.locator("#export-dialog"),check=modal.locator("#export-check-items"),submit=modal.locator("#export-submit"),close=modal.locator("#export-close");
  const letterWarning=p.locator("#home-letter-missing");
  const open=()=>p.locator("#home-download").click();
  await upload(createBlankModernProject());
  await open();await check.getByText(/Titelblatt: noch nicht ausgefüllt/).waitFor();
  assert.equal(await submit.isDisabled(),true);assert.equal(await check.locator('[data-severity="blocked"]').count(),3);
  const savedBlank=p.waitForEvent("download");await modal.locator("#export-save-draft").click();assert.equal((await savedBlank).suggestedFilename(),"cvcc-dossier.json");
  assert.equal(await letterWarning.isVisible(),false);
  const f=modernQaFixture();
  const d=f.letter.data;d.bodyMode="unified-v1";d.text="Guten Tag\n\nIch bewerbe mich für eine Lehrstelle.\n\nFreundliche Grüsse\nLea Müller";d.richTextHtml="";d.datum="";d.betreff="";
  await upload(f);await letterWarning.waitFor();assert.match(await letterWarning.innerText(),/Datum/);assert.match(await letterWarning.innerText(),/Betreff/);
  assert.equal(await p.locator('[data-open-part="letter"]').getAttribute("aria-describedby"),"home-letter-missing");
  await open();await check.getByText(/Motivationsschreiben noch nicht versandbereit/).waitFor();assert.equal(await submit.isDisabled(),true);assert.equal(await modal.locator("#export-save-draft").isEnabled(),true);
  await close.click();
  await p.locator('[data-open-part="cover"]').click();
  await p.locator("#editor-download").click();
  assert.equal(await modal.locator("#export-part").getAttribute("aria-pressed"),"true");
  const download=async(format,label)=>{await modal.locator('[data-export-format="'+format+'"]').click();const promise=p.waitForEvent("download",{timeout:90000});await submit.click({timeout:90000});const file=await promise;await file.saveAs(join(out,width+"-"+label+"."+format));await modal.waitFor({state:"hidden"});return file.suggestedFilename();};
  assert.equal(await download("pdf","cover"),"titelblatt.pdf");
  await p.locator("#editor-download").click();assert.equal(await download("docx","cover"),"titelblatt.docx");
  await p.locator("#editor-menu").click();await p.locator('[data-editor-open="letter"]').click();
  const grip=p.locator("[data-editor-panel-resize-handle]"),panel=p.locator("#editor-panel");
  const panelWidth=async()=>Math.round((await panel.boundingBox()).width),near=(actual,expected)=>assert.ok(Math.abs(actual-expected)<=1,actual+" vs "+expected),scroll=p.locator("[data-editor-form-scroll]");
  if(width===390){assert.equal(await grip.isVisible(),false);near(await panelWidth(),390);}
  else{
   await grip.waitFor();const start=await panelWidth(),bounds=await grip.boundingBox();
   const before=await savedDossier(p);
   await scroll.evaluate(el=>el.scrollTop=80);const scrollBefore=await scroll.evaluate(el=>el.scrollTop);
   await p.mouse.move(bounds.x+bounds.width/2,bounds.y+50);await p.mouse.down();await p.mouse.move(bounds.x+bounds.width/2+100,bounds.y+50,{steps:8});await p.mouse.up();
   near(await panelWidth(),start+100);near(Number(await p.evaluate(k=>localStorage.getItem(k),key)),start+100);
   assert.equal(await scroll.evaluate(el=>el.scrollTop),scrollBefore);
   await grip.press("ArrowLeft");near(await panelWidth(),start+80);
   await grip.press("Shift+ArrowRight");near(await panelWidth(),start+130);
   near(Number(await grip.getAttribute("aria-valuenow")),start+130);
   await grip.press("Home");near(await panelWidth(),start);assert.equal(await p.evaluate(k=>localStorage.getItem(k),key),null);
   await grip.press("Shift+ArrowRight");const custom=await panelWidth();
   await p.setViewportSize({width:390,height:850});await grip.waitFor({state:"hidden"});near(await panelWidth(),390);
   await p.setViewportSize({width,height:850});await grip.waitFor();near(await panelWidth(),custom);
   assert.deepEqual(await savedDossier(p),before);
   await p.reload();await p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");
   if(!(await p.locator("#editor-menu").isVisible()))await p.locator('[data-open-part="letter"]').click();
   if(await p.locator("#editor-form-toggle").getAttribute("aria-expanded")==="false")await p.locator("#editor-form-toggle").click();
   near(await panelWidth(),custom);
   await grip.dblclick();near(await panelWidth(),start);
   for(let i=0;i<20;i++)await grip.press("Shift+ArrowLeft");
   near(await panelWidth(),220);
   for(let i=0;i<25;i++)await grip.press("Shift+ArrowRight");
   near(await panelWidth(),Math.min(1100,width-220));
   await grip.press("Home");near(await panelWidth(),start);
  }
  // An explicitly requested incomplete single letter is a draft, not a full dossier.
  await p.locator("#editor-download").click();
  const consent=modal.locator("#export-advisory-consent");await consent.waitFor();
  assert.equal(await submit.isDisabled(),true);
  await consent.check();await close.click();
  await p.locator("#editor-download").click();assert.equal(await consent.isChecked(),false);assert.equal(await submit.isDisabled(),true);
  await consent.check();assert.equal(await download("pdf","draft-letter"),"motivationsschreiben.pdf");
  // Complete the two mandatory fields through their actual form controls.
  for(const [id,value] of [["#letter-datum","24.12.2026"],["#letter-betreff","Bewerbung als Informatikerin"]]){
   const input=p.locator(id),group=input.locator("xpath=ancestor::details[1]");
   if(await group.count()&&!await group.evaluate(e=>e.open))await group.locator("summary").click();
   await input.fill(value);
  }
  await p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");
  await p.locator("#editor-download").click();await modal.locator("#export-all").click();
  await submit.waitFor();await p.waitForFunction(()=>!document.querySelector("#export-submit").disabled);assert.equal(await consent.isVisible(),false);
  await close.click();
  const edited=await savedDossier(p);assert.equal(edited.letter.data.betreff,"Bewerbung als Informatikerin");
  await upload(edited);assert.equal(await letterWarning.isVisible(),false);
  assert.deepEqual(errors,[]);assert.deepEqual(outside,[]);
  console.log(JSON.stringify({width,blankDraft:true,missingFields:true,independentCover:true,letterConsent:true,completion:true,resize:width>=768?"drag/keyboard/bounds/reset/reload/responsive":"hidden",noExternalRequests:true}));
  await p.close();
 }
}finally{await browser.close();}
