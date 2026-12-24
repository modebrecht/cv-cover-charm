import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve} from "node:path";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
import {waitForPersisted} from "./persisted-dossier.mjs";
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const b=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
try{
 const p=await b.newPage({viewport:{width:768,height:1000}});
 const f=modernQaFixture();f.cover.customs=[];f.cover.layout={};
 f.cover.data.foto=await p.evaluate(()=>{const c=document.createElement("canvas");c.width=80;c.height=120;const g=c.getContext("2d");g.fillStyle="#b0dbe9";g.fillRect(0,0,80,120);return c.toDataURL()});
 await p.goto(process.argv[2]);await p.locator("#load").setInputFiles({name:"photo.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});await p.waitForFunction(()=>!document.querySelector("#native-docx").disabled);
 await p.locator('[data-open-part="cover"]').click();await p.locator("#cover-tab-design").click();
 const tools=p.locator("#cover-element-tools");await tools.waitFor({state:"attached"});
 if(await p.locator("#editor-form-toggle").getAttribute("aria-expanded")==="false")await p.locator("#editor-form-toggle").click();
 const d=tools.locator("xpath=ancestor::details[1]");if(!await d.evaluate(e=>e.open))await d.locator(":scope > summary").click();
 const photo=tools.locator('[data-free-choice="foto"]'),stock=photo.locator("xpath=ancestor::details[1]");if(!await stock.evaluate(e=>e.open))await stock.locator(":scope > summary").click();
 await photo.click();const original=await waitForPersisted(p,v=>!!v.cover.data.foto);
 for(const [shape,ratio,radius] of [["rect",.75,1.5],["square",1,1.5],["portrait",1.25,1.5],["circle",1,999]]){
  const button=p.locator("#cover-element-photo-shape-"+shape);await button.click();
  const saved=await waitForPersisted(p,v=>v.cover.layout.modern.foto.ratio===ratio&&v.cover.layout.modern.foto.radius===radius);
  assert.equal(saved.cover.data.foto,original.cover.data.foto);assert.deepEqual(saved.cv,original.cv);assert.equal(await button.getAttribute("aria-pressed"),"true");
 }
 const frame=tools.getByRole("group",{name:"Fotorahmen"});await frame.getByRole("button",{name:"Ohne",exact:true}).click();await waitForPersisted(p,v=>v.cover.layout.modern.foto.borderWidth===0);
 await frame.getByRole("button",{name:"Mit",exact:true}).click();await waitForPersisted(p,v=>v.cover.layout.modern.foto.borderWidth===.3);
 const zoom=p.locator("#cover-element-imgZoom");await zoom.fill("2");await zoom.dispatchEvent("change");await waitForPersisted(p,v=>v.cover.layout.modern.foto.imgZoom===2);
 await tools.getByRole("button",{name:"Ausschnitt zurücksetzen",exact:true}).click();await waitForPersisted(p,v=>v.cover.layout.modern.foto.imgZoom===1&&v.cover.layout.modern.foto.imgX===50&&v.cover.layout.modern.foto.imgY===50);
 console.log("PASS cover inspector photo presets, frame toggle, crop reset, original photo and CV unchanged");
}finally{await b.close()}
