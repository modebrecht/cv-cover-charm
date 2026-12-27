import {clickSaveDraft} from "./editor-action-paths.mjs";
import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve,join} from "node:path";
import {mkdir} from "node:fs/promises";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
import {waitForPersisted,savedDossier} from "./persisted-dossier.mjs";
const [url,out,widthArg="1280"]=process.argv.slice(2),width=Number(widthArg);
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
try{
 const p=await browser.newPage({viewport:{width,height:1000},hasTouch:width===390});
 const f=modernQaFixture();f.cv.elements=[];f.cv.elementStyles={};f.cv.design.useElements=false;
 await p.goto(url);await p.locator("#load").setInputFiles({name:"audit.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});
 await p.waitForFunction(()=>!document.querySelector("#native-docx").disabled);await p.locator('[data-open-part="cv"]').click();await p.locator("#cv-tab-design").click();
 const tools=p.locator("#cv-element-tools");await tools.waitFor({state:"attached"});
 if(await p.locator("#editor-form-toggle").getAttribute("aria-expanded")==="false")await p.locator("#editor-form-toggle").click();
 const panel=tools.locator("xpath=ancestor::details[1]");if(!await panel.evaluate(e=>e.open))await panel.locator(":scope > summary").click();
 const el=k=>p.locator("#cv-element-"+k);
 await el("add").click();await tools.locator('[data-free-add="text"]').click();
 const initial=await waitForPersisted(p,v=>v.cv.elements.length===1),id=initial.cv.elements[0].id;
 const set=async(k,v)=>{await el(k).fill(String(v));await el(k).dispatchEvent("change")};
 await set("text","Bild und Text");await waitForPersisted(p,v=>v.cv.elements[0].text==="Bild und Text");
 for(const [k,v] of [["w",38],["x",145],["y",246]]){await set(k,v);await waitForPersisted(p,s=>s.cv.elementStyles[id][k]===v);}
 const photo=await p.evaluate(()=>{const c=document.createElement("canvas");c.width=90;c.height=60;const g=c.getContext("2d");g.fillStyle="#55bdef";g.fillRect(0,0,90,60);g.fillStyle="#ffc38e";g.fillRect(45,0,45,60);return c.toDataURL().split(",")[1];});
 await el("image-file").setInputFiles({name:"synthetic.png",mimeType:"image/png",buffer:Buffer.from(photo,"base64")});
 await waitForPersisted(p,s=>s.cv.elements[0].src?.startsWith("data:image/"));
 await set("ratio",.75);await waitForPersisted(p,s=>s.cv.elementStyles[id].ratio===.75);
 await el("lockRatio").click();await waitForPersisted(p,s=>s.cv.elementStyles[id].lockRatio===true);
 await set("w",48);await waitForPersisted(p,s=>s.cv.elementStyles[id].w===48&&s.cv.elementStyles[id].ratio===.75);
 await set("w",38);await waitForPersisted(p,s=>s.cv.elementStyles[id].w===38&&s.cv.elementStyles[id].ratio===.75);
 const field=p.locator('#preview [data-free-element="'+id+'"]');await field.locator("img").waitFor({state:"attached"});
 await field.getByText("Bild und Text",{exact:true}).waitFor({state:"attached"});
 await mkdir(out,{recursive:true});
 async function downloads(tag){
  for(const fmt of ["pdf","docx"]){
   await p.locator("#editor-download").click();await p.locator("#export-part").click();await p.locator('[data-export-format="'+fmt+'"]').click();
   await p.waitForFunction(()=>!document.querySelector("#export-submit").disabled,{},{timeout:20000});
   const dl=p.waitForEvent("download",{timeout:40000});await p.locator("#export-submit").click();await (await dl).saveAs(join(out,tag+"."+fmt));await p.locator("#export-dialog").waitFor({state:"hidden"});
  }
 }
 await downloads("image-text");
 const before=await savedDossier(p);
 await p.locator("#editor-menu").click();const jsonDownload=p.waitForEvent("download");await clickSaveDraft(p);
 const exported=await jsonDownload,bytes=[];for await(const c of await exported.createReadStream())bytes.push(c);
 const fresh=await browser.newPage();await fresh.goto(url);await fresh.locator("#load").setInputFiles({name:"image-roundtrip.json",mimeType:"application/json",buffer:Buffer.concat(bytes)});
 const imported=await waitForPersisted(fresh,v=>v?.cv?.elements?.some(c=>c.id===id&&c.src));assert.deepEqual(imported.cv.elements,before.cv.elements);assert.deepEqual(imported.cv.elementStyles,before.cv.elementStyles);
 await fresh.locator('#preview [data-free-element="'+id+'"] img').waitFor({state:"attached"});await fresh.close();
 await set("text","");await waitForPersisted(p,s=>s.cv.elements[0].text==="");
 await field.locator("img").waitFor({state:"attached"});await downloads("image-only");
 // An intentionally foreground image covering stock text must never be
 // silently sent behind it in Word. PDF remains available.
 await set("x",75);await waitForPersisted(p,v=>v.cv.elementStyles[id].x===75);await set("y",64);await waitForPersisted(p,v=>v.cv.elementStyles[id].y===64);
 await p.locator("#editor-download").click();await p.locator("#export-part").click();await p.locator('[data-export-format="docx"]').click();
 await p.waitForFunction(()=>document.querySelector("#export-check-items")?.textContent.includes("überdeckt anderen Text")&&document.querySelector('[data-export-format="docx"]')?.disabled===true);
 await p.locator('[data-export-format="pdf"]').click();await p.waitForFunction(()=>!document.querySelector("#export-submit").disabled);
 const pdf=p.waitForEvent("download",{timeout:40000});await p.locator("#export-submit").click();await (await pdf).saveAs(join(out,"overlap.pdf"));await p.locator("#export-dialog").waitFor({state:"hidden"});
 await set("x",145);await waitForPersisted(p,v=>v.cv.elementStyles[id].x===145);await set("y",246);await waitForPersisted(p,v=>v.cv.elementStyles[id].y===246);
 await tools.getByRole("button",{name:"Bild leeren",exact:true}).click();await waitForPersisted(p,s=>s.cv.elements[0].src===null);
 assert.equal((await savedDossier(p)).cv.elements[0].id,id);
 console.log("PASS",width,"text background image upload, editable Word, PDF, image-only, clear preserves identity");
}finally{await browser.close()}
