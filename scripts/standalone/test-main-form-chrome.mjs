import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve,join} from "node:path";
import {mkdir} from "node:fs/promises";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
import {savedDossier,readPersistedDossier} from "./persisted-dossier.mjs";
const [url,out]=process.argv.slice(2);await mkdir(out,{recursive:true});
const engines=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const engine=process.env.CV_BROWSER_ENGINE??"chromium",binary=engine==="webkit"?process.env.WEBKIT_BIN:process.env.CHROMIUM_BIN;
const browser=await engines[engine].launch(binary?{executablePath:binary}:{});
try{for(const width of [320,390,768,1440]){
 const p=await browser.newPage({viewport:{width,height:920},hasTouch:width<768});const errors=[];p.on("pageerror",e=>errors.push(e.message));
 const f=modernQaFixture();await p.goto(url);await p.locator("#load").setInputFiles({name:"audit.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});
 await p.waitForFunction(()=>!document.querySelector("#native-docx").disabled);
 await p.locator('[data-open-part="cover"]').click();
 const indicator=p.locator("#editor-save-status");await p.waitForFunction(()=>document.querySelector("#editor-save-status").dataset.state==="saved");
 assert.equal(await indicator.getAttribute("title"),"Automatisch gespeichert");
 const testLayout=async(part)=>{
  await p.waitForFunction(()=>[...document.querySelectorAll("[data-editor-form-scroll] .editor-form-card")].some(e=>e.getClientRects().length));
  const v=await p.evaluate(()=>{
   const c=[...document.querySelectorAll("[data-editor-form-scroll] .editor-form-card")].find(e=>e.getClientRects().length),box=c.getBoundingClientRect(),hint=c.querySelector(".cover-form-hint"),h=hint?.getBoundingClientRect();
   const indicator=document.querySelector("#editor-save-status"),i=indicator.getBoundingClientRect(),header=document.querySelector(".editor-bar").getBoundingClientRect();
   const buttons=[...document.querySelectorAll(".editor-bar button,.editor-bar summary")].filter(e=>e.getClientRects().length).map(e=>{const b=e.getBoundingClientRect();return [b.left,b.right]});
   const card=document.querySelector("#cover-transfer-card"),transfer=card?.getBoundingClientRect();const title=card?.querySelector("strong")?.getBoundingClientRect(),button=card?.querySelector("button")?.getBoundingClientRect();
   return {x:box.left,right:box.right,outer:document.documentElement.scrollWidth,headerWidth:header.width,statusWidth:i.width,statusRight:i.right,statusLeft:i.left,buttons,hint:h?[h.left,h.right,h.width]:null,transfer:transfer&&transfer.width?{left:transfer.left,right:transfer.right,title:[title.left,title.right,title.top,title.bottom],button:[button.left,button.right,button.top,button.bottom]}:null};
  });
  assert.equal(v.outer,width);assert.ok(v.buttons.every(([l,r])=>l>=0&&r<=width+1));assert.ok(v.statusWidth>0&&v.statusRight<=width);
  if(width<640)assert.ok(v.x>=20&&v.x<=24,JSON.stringify(v));
  if(v.transfer&&part==="cover"){assert.ok(v.transfer.title[1]<=v.transfer.button[0]+1);assert.ok(v.transfer.title[2]<v.transfer.button[3]&&v.transfer.button[2]<v.transfer.title[3]);}
  await p.screenshot({path:join(out,width+"-"+part+".png"),animations:"disabled"});console.log(width,part,JSON.stringify(v));
 };
 await testLayout("cover");
 const field=p.locator("#cover-vorname"),group=field.locator("xpath=ancestor::details[1]");if(!await group.evaluate(e=>e.open))await group.locator("summary").click();
 await p.evaluate(()=>{window.saveSeen=[];new MutationObserver(()=>window.saveSeen.push(document.querySelector("#editor-save-status").dataset.state)).observe(document.querySelector("#editor-save-status"),{attributes:true,attributeFilter:["data-state"]});});
 await field.fill("Neue Lea");await p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");assert.equal((await savedDossier(p)).cover.data.vorname,"Neue Lea");assert.ok((await p.evaluate(()=>window.saveSeen)).includes("saving"));
 await p.evaluate(()=>{const put=IDBObjectStore.prototype.put;window.restorePut=()=>IDBObjectStore.prototype.put=put;IDBObjectStore.prototype.put=function(...args){if(this.name==="dossiers")throw new DOMException("Quota test","QuotaExceededError");return put.apply(this,args);}});
 await field.fill("Noch nicht gespeichert");await p.waitForFunction(()=>document.querySelector("#editor-save-status").dataset.state==="error");
 assert.equal(await indicator.getAttribute("title"),"Nicht automatisch gespeichert");assert.equal((await p.evaluate(readPersistedDossier)).cover.data.vorname,"Neue Lea");
 await p.evaluate(()=>window.restorePut());await field.fill("Gespeichert");await p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");assert.equal(await indicator.getAttribute("title"),"Automatisch gespeichert");
 for(const part of ["cv","letter"]){await p.locator("#editor-home").click();await p.locator('[data-open-part="'+part+'"]').click();await testLayout(part);}
 assert.deepEqual(errors,[]);await p.close();
}}finally{await browser.close();}
