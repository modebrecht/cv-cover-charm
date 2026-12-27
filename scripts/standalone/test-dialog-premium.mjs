import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve,join} from "node:path";
import {mkdir,writeFile} from "node:fs/promises";
import {createRequire} from "node:module";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
import {savedDossier,waitForPersisted} from "./persisted-dossier.mjs";
const [url,out]=process.argv.slice(2),baseline=process.env.BASELINE==="1";
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const {PDFDocument}=createRequire(import.meta.url)("pdf-lib");
const pdf=await PDFDocument.create();pdf.addPage();const pdfBytes=Buffer.from(await pdf.save());
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});await mkdir(out,{recursive:true});
const inventory=[];
try{for(const [width,height] of [[320,640],[390,844],[768,1024],[1280,850]]){
 const p=await browser.newPage({viewport:{width,height},hasTouch:width<768});const errors=[];p.on("pageerror",e=>errors.push(e.message));p.setDefaultTimeout(20000);
 const f=modernQaFixture();f.cover.customs=[];f.cover.layout={};await p.goto(url);await p.locator("#load").setInputFiles({name:"fixture.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});await p.waitForFunction(()=>!document.querySelector("#native-docx").disabled);
 const before=await savedDossier(p);
 const state=[];
 const inspect=async id=>{
  const d=p.locator("#"+id);await d.waitFor({state:"visible"});const close=d.locator(".dossier-close");await close.waitFor({state:"visible"});
  await p.waitForFunction(id=>document.getElementById(id).contains(document.activeElement),id);
  const geo=await d.evaluate(el=>{const r=el.getBoundingClientRect(),x=el.querySelector(".dossier-close"),b=x.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,right:r.right,bottom:r.bottom,close:{x:b.x,y:b.y,w:b.width,h:b.height,right:b.right,bottom:b.bottom,label:x.getAttribute("aria-label"),color:getComputedStyle(x).color,bg:getComputedStyle(x).backgroundColor,icon:x.querySelector("svg")!==null},title:el.getAttribute("aria-labelledby"),focus:el.contains(document.activeElement)};});
  assert.ok(geo.x>=-1&&geo.y>=-1&&geo.right<=width+1&&geo.bottom<=height+1,JSON.stringify(geo));
  assert.equal(geo.close.w,44);assert.equal(geo.close.h,44);assert.ok(geo.close.label&&geo.title&&geo.focus);
  if(!baseline)assert.equal(geo.close.icon,true);
  await p.screenshot({path:join(out,id+"-"+width+".png")});state.push({id,...geo});
  // Check in-modal keyboard trap by cycling focus; no active page control.
  for(let i=0;i<4;i++){await p.keyboard.press("Tab");assert.ok(await d.evaluate((el,b)=>el.contains(document.activeElement)||(b&&document.activeElement===document.body),baseline));}
  return d;
 };
 const close=async d=>{await d.locator(".dossier-close").click();await d.waitFor({state:"hidden"});};
 await p.locator("#home-new").click();let d=await inspect("new-dossier-dialog");await close(d);assert.equal(await p.evaluate(()=>document.activeElement.id),"home-new");
 await p.locator("#home-download").click();d=await inspect("export-dialog");await close(d);
 await p.locator("#home-library").click();d=await inspect("dossier-library-dialog");const row=d.locator(".library-row").first();await row.locator(".library-pencil").click();await row.getByRole("button",{name:"Löschen",exact:true}).click();
 let nested=await inspect("delete-dossier-dialog");await close(nested);assert.equal(await d.isVisible(),true);
 await close(d);assert.equal(await p.evaluate(()=>document.activeElement.id),"home-library");
 await p.locator("#home-open").focus();await p.locator("#load").setInputFiles({name:"kaputt.json",mimeType:"application/json",buffer:Buffer.from("{ kaputt")});d=await inspect("import-error-dialog");await close(d);
 await p.locator("#home-attachments").click();await p.waitForFunction(()=>!document.querySelector("#pdf-attachments-add").disabled);d=await inspect("pdf-attachment-manager-dialog");
 await d.locator("#pdf-attachments-input").setInputFiles({name:"Zeugnis.pdf",mimeType:"application/pdf",buffer:pdfBytes});
 await p.waitForFunction(()=>document.querySelectorAll("#pdf-attachments-list li").length===1&&!document.querySelector("#pdf-attachments-add").disabled);
 const preview=d.locator("#pdf-attachments-list").getByRole("button",{name:/ansehen/}).first();await preview.click();
 nested=await inspect("pdf-attachment-preview-dialog");await close(nested);assert.equal(await d.isVisible(),true);
 await close(d);assert.equal(await p.evaluate(()=>document.activeElement.id),"home-attachments");
 // Cancel and Escape must not replace or modify the editable dossier.
 assert.deepEqual(await savedDossier(p),before);
 await p.locator('[data-open-part="cover"]').click();await p.locator("#cover-tab-design").click();const tools=p.locator("#cover-element-tools"),toolsDetails=tools.locator("xpath=ancestor::details[1]");if(!await toolsDetails.evaluate(e=>e.open))await toolsDetails.locator(":scope > summary").click();
 await p.locator("#cover-element-add").click();await tools.locator('[data-free-add="rect"]').click();await waitForPersisted(p,v=>v.cover.customs.length===1);
 await p.locator("#editor-menu").click();await p.locator('[data-editor-open="cv"]').click();await p.locator("#cv-copy-cover-fill").click();d=await inspect("cv-copy-dialog");await close(d);assert.equal(await p.evaluate(()=>document.activeElement.id),"cv-copy-cover-fill");
 await p.locator("#editor-menu").click();await p.locator('[data-editor-open="letter"]').click();await p.locator("#letter-copy-cover-fill").click();d=await inspect("letter-copy-dialog");await p.keyboard.press("Escape");await d.waitFor({state:"hidden"});assert.equal(await p.evaluate(()=>document.activeElement.id),"letter-copy-cover-fill");
 inventory.push({width,state});assert.deepEqual(errors,[]);console.log("PASS",width,state.length);await p.close();
}
await writeFile(join(out,"inventory.json"),JSON.stringify(inventory,null,2));}finally{await browser.close()}
