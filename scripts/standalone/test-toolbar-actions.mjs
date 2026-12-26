import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve,join} from "node:path";
import {mkdir} from "node:fs/promises";
import {createRequire} from "node:module";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
const {PDFDocument}=createRequire(import.meta.url)("pdf-lib");
const [url,out]=process.argv.slice(2);
await mkdir(out,{recursive:true});
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE?pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href:"playwright");
const browser=await chromium.launch(process.env.CHROMIUM_BIN?{executablePath:process.env.CHROMIUM_BIN}:{});
const pdf=await PDFDocument.create();pdf.addPage();const bytes=Buffer.from(await pdf.save());
try{
 for(const width of [320,390,768,1280]){
  const p=await browser.newPage({viewport:{width,height:850},hasTouch:width<768});
  const errors=[];p.on("pageerror",e=>errors.push(e.message));
  await p.goto(url);
  await p.locator("#load").setInputFiles({name:"qa.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(modernQaFixture()))});
  await p.waitForFunction(()=>!document.querySelector("#home-download").disabled);
  async function sameSize(selectors){
   const dims=await p.evaluate(selectors=>selectors.flatMap(sel=>{const e=document.querySelector(sel),r=e.getBoundingClientRect();return r.width&&r.height?[{sel,w:r.width,h:r.height,x:r.x,right:r.right,top:r.top}]:[]}),selectors);
   for(const box of dims){assert.equal(box.w,44,JSON.stringify(box));assert.equal(box.h,44,JSON.stringify(box));assert.ok(box.x>=0&&box.right<=width,JSON.stringify(box));assert.equal(box.top,dims[0].top);}
   return dims;
  }
  await sameSize(["#home-attachments","#home-download","#home-theme"]);
  assert.ok(await p.locator("#home-open").evaluate(e=>e.getBoundingClientRect().right<=document.querySelector("#home-attachments").getBoundingClientRect().left));
  await p.screenshot({path:join(out,"home-"+width+".png")});
  await p.locator("#home-attachments").click();
  const manager=p.locator("#pdf-attachment-manager-dialog");await manager.waitFor();
  await p.waitForFunction(()=>!document.querySelector("#pdf-attachments-add").disabled);
  await manager.locator("#pdf-attachments-input").setInputFiles({name:"Zeugnis.pdf",mimeType:"application/pdf",buffer:bytes});
  await p.waitForFunction(()=>document.querySelectorAll("#pdf-attachments-list li").length===1&&!document.querySelector("#pdf-attachments-add").disabled);
  await manager.locator("#pdf-attachment-manager-close").click();await manager.waitFor({state:"hidden"});
  await p.waitForFunction(()=>document.activeElement?.id==="home-attachments");
  await p.locator("#home-download").click();await p.locator('[data-export-format="pdf-with-attachments"]').click();
  await p.waitForFunction(()=>document.querySelectorAll("#export-dialog #pdf-attachments-list input:checked").length===1);
  await p.locator("#export-close").click();
  for(const part of ["cover","cv","letter"]){
   await p.locator('[data-open-part="'+part+'"]').click();
   assert.equal(await p.locator("#home-attachments").isVisible(),false);
   const dims=await sameSize(["#editor-history > summary","#editor-download","#editor-menu","#editor-theme-slot #home-theme"]);
   assert.ok(dims.length>=3);
   await p.screenshot({path:join(out,part+"-"+width+".png")});
   await p.locator("#editor-menu").click();await p.locator("#standalone-actions").waitFor({state:"visible"});
   assert.ok(await p.locator("#standalone-actions").evaluate(e=>e.getBoundingClientRect().top>=document.querySelector(".editor-bar").getBoundingClientRect().bottom));
   await p.keyboard.press("Escape");
   await p.locator("#editor-home").click();
  }
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({width,homeEqual:true,editorsEqual:true,homeAttachmentManager:true,sharedSelection:true}));
  await p.close();
 }
}finally{await browser.close();}
