import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve} from "node:path";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
try{for(const width of [390,768,1440]){
 const p=await browser.newPage({viewport:{width,height:920},hasTouch:width===390});
 const f=modernQaFixture();f.cover.data.foto="";await p.goto(process.argv[2]);
 await p.locator("#load").setInputFiles({name:"cover-initials.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});
 await p.waitForFunction(()=>!document.querySelector("#native-docx").disabled);await p.locator('[data-open-part="cover"]').click();if(width===390)await p.locator("#editor-form-toggle").click();
 const box=p.locator('#editor-sheets [data-cover-block="foto"]');await box.waitFor();const r=await box.evaluate(e=>{
  const clip=e.querySelector(".free-preview-clip"),range=document.createRange();range.selectNodeContents(clip);const text=range.getBoundingClientRect(),b=clip.getBoundingClientRect();
  return {dx:text.x+text.width/2-b.x-b.width/2,dy:text.y+text.height/2-b.y-b.height/2,text:clip.textContent,overflow:text.left<b.left||text.right>b.right};
 });assert.equal(r.text,"LM");assert.ok(Math.abs(r.dx)<1&&Math.abs(r.dy)<3&&!r.overflow,JSON.stringify(r));console.log(width,JSON.stringify(r));await p.close();
}}finally{await browser.close();}
