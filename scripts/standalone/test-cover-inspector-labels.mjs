import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve,join} from "node:path";
import {mkdir} from "node:fs/promises";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
import {waitForPersisted} from "./persisted-dossier.mjs";
const [url,out,widthArg="1280"]=process.argv.slice(2),width=Number(widthArg);
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
try{
 const p=await browser.newPage({viewport:{width,height:900},hasTouch:width<768});
 const f=modernQaFixture();f.cover.customs=[];f.cover.layout={};Object.assign(f.cover.data,{showBetriebOnCover:true,lehrbetrieb:"Beispiel AG",ansprechperson:"Frau Beispiel",betriebAdresse:"Teststrasse 1"});
 await p.goto(url);await p.locator("#load").setInputFiles({name:"audit.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});
 await p.waitForFunction(()=>!document.querySelector("#native-docx").disabled);
 await p.locator('[data-open-part="cover"]').click();await p.locator("#cover-tab-design").click();
 const root=p.locator("#cover-element-tools");await root.waitFor({state:"attached"});
 const el=k=>p.locator("#cover-element-"+k);
 const open=async()=>{if(await p.locator("#editor-form-toggle").getAttribute("aria-expanded")==="false")await p.locator("#editor-form-toggle").click();const d=root.locator("xpath=ancestor::details[1]");if(!await d.evaluate(e=>e.open))await d.locator(":scope > summary").click();};
 const choose=async(id)=>{await open();const element=root.locator('[data-free-choice="'+id+'"]');const d=element.locator("xpath=ancestor::details[1]");if(await d.count()&&!await d.evaluate(e=>e.open))await d.locator(":scope > summary").click();await element.click();};
 const set=async(k,value)=>{await el(k).fill(String(value));await el(k).dispatchEvent("change")};
 for(const [id,key,value] of [["kontaktTitel","labelKontakt","Direktkontakt"],["anTitel","labelEmpfaenger","Bewerbungsbetrieb"]]){
  await choose(id);await set("stock-label",value);await waitForPersisted(p,v=>v.cover.data[key]===value);
  await p.locator('#preview [data-cover-block="'+id+'"]').getByText(value,{exact:true}).waitFor({state:"attached"});
  await root.getByRole("button",{name:"Standard",exact:true}).click();await waitForPersisted(p,v=>v.cover.data[key]==="");
  await set("stock-label",value);await waitForPersisted(p,v=>v.cover.data[key]===value);
 }
 await choose("kontaktTitel");await set("tracking",.6);await waitForPersisted(p,v=>v.cover.layout.modern.kontaktTitel.tracking===.6);
 await set("tracking",.15);await waitForPersisted(p,v=>v.cover.layout.modern.kontaktTitel.tracking===.15);
 await p.reload();await p.locator("#cover-tab-design").click();await choose("kontaktTitel");assert.equal(await el("stock-label").inputValue(),"Direktkontakt");
 assert.equal(await el("tracking").getAttribute("max"),"0.6");assert.ok(Math.abs(Number(await el("size").getAttribute("max"))/Number(await el("size").getAttribute("data-size-factor"))-72)<.01);
 await mkdir(out,{recursive:true});
 for(const fmt of ["pdf","docx"]){
  await p.locator("#editor-download").click();await p.locator("#export-part").click();await p.locator('[data-export-format="'+fmt+'"]').click();
  await p.waitForFunction(()=>!document.querySelector("#export-submit").disabled,{},{timeout:20000});
  const dl=p.waitForEvent("download",{timeout:30000});await p.locator("#export-submit").click();await (await dl).saveAs(join(out,"cover."+fmt));await p.locator("#export-dialog").waitFor({state:"hidden"});
 }
 console.log("PASS",width,"stock labels, original label reset, tracking range, reload, PDF and DOCX");
}finally{await browser.close()}
