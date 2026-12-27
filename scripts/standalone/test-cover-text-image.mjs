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
 const f=modernQaFixture();f.cover.customs=[];f.cover.layout={};
 await p.goto(url);await p.locator("#load").setInputFiles({name:"audit.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});
 await p.waitForFunction(()=>!document.querySelector("#native-docx").disabled);await p.locator('[data-open-part="cover"]').click();await p.locator("#cover-tab-design").click();
 const tools=p.locator("#cover-element-tools");await tools.waitFor({state:"attached"});
 if(await p.locator("#editor-form-toggle").getAttribute("aria-expanded")==="false")await p.locator("#editor-form-toggle").click();
 const panel=tools.locator("xpath=ancestor::details[1]");if(!await panel.evaluate(e=>e.open))await panel.locator(":scope > summary").click();
 const el=k=>p.locator("#cover-element-"+k);
 await el("add").click();await tools.locator('[data-free-add="text"]').click();
 const initial=await waitForPersisted(p,v=>v.cover.customs.length===1),id=initial.cover.customs[0].id;
 const set=async(k,v)=>{await el(k).fill(String(v));await el(k).dispatchEvent("change")};
 await set("text","Bild und Text");await waitForPersisted(p,v=>v.cover.customs[0].text==="Bild und Text");
 for(const [k,v] of [["x",25],["y",40],["w",45]]){await set(k,v);await waitForPersisted(p,s=>s.cover.layout.modern[id][k]===v);}
 const photo=await p.evaluate(()=>{const c=document.createElement("canvas");c.width=90;c.height=60;const g=c.getContext("2d");g.fillStyle="#55bdef";g.fillRect(0,0,90,60);g.fillStyle="#ffc38e";g.fillRect(45,0,45,60);return c.toDataURL().split(",")[1];});
 await el("image-file").setInputFiles({name:"synthetic.png",mimeType:"image/png",buffer:Buffer.from(photo,"base64")});
 await waitForPersisted(p,s=>s.cover.customs[0].src?.startsWith("data:image/"));
 await set("ratio",.75);await waitForPersisted(p,s=>s.cover.layout.modern[id].ratio===.75);
 await el("lockRatio").click();await waitForPersisted(p,s=>s.cover.layout.modern[id].lockRatio===true);
 await set("w",50);await waitForPersisted(p,s=>s.cover.layout.modern[id].w===50&&s.cover.layout.modern[id].ratio===.75);
 await set("w",45);await waitForPersisted(p,s=>s.cover.layout.modern[id].w===45&&s.cover.layout.modern[id].ratio===.75);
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
 const imported=await waitForPersisted(fresh,v=>v?.cover?.customs?.some(c=>c.id===id&&c.src));assert.deepEqual(imported.cover.customs,before.cover.customs);assert.deepEqual(imported.cover.layout,before.cover.layout);
 await fresh.locator('#preview [data-free-element="'+id+'"] img').waitFor({state:"attached"});await fresh.close();
 await set("text","");await waitForPersisted(p,s=>s.cover.customs[0].text==="");
 await field.locator("img").waitFor({state:"attached"});await downloads("image-only");
 // A foreground image overlapping stock text must not block Word export.
 // A compatibility note in the UI explains the simpler Word layout.
 await set("y",135);await waitForPersisted(p,v=>v.cover.layout.modern[id].y===135);
 await p.locator("#editor-download").click();await p.locator("#export-part").click();await p.locator('[data-export-format="docx"]').click();
 await p.waitForFunction(()=>!document.querySelector("#export-submit").disabled);
 const check=p.locator("#export-check-items");assert.match(await check.textContent(),/einfacheren Layout|überdeckt anderen Text/);
 assert.equal(await p.locator('[data-export-format="docx"]').isDisabled(),false);
 const word=p.waitForEvent("download",{timeout:40000});await p.locator("#export-submit").click();await(await word).saveAs(join(out,"overlap.docx"));await p.locator("#export-dialog").waitFor({state:"hidden"});
 await p.locator("#editor-download").click();await p.locator("#export-part").click();await p.locator('[data-export-format="pdf"]').click();await p.waitForFunction(()=>!document.querySelector("#export-submit").disabled);
 const pdf=p.waitForEvent("download",{timeout:40000});await p.locator("#export-submit").click();await (await pdf).saveAs(join(out,"overlap.pdf"));await p.locator("#export-dialog").waitFor({state:"hidden"});
 await set("y",40);await waitForPersisted(p,v=>v.cover.layout.modern[id].y===40);
 await tools.getByRole("button",{name:"Bild leeren",exact:true}).click();await waitForPersisted(p,s=>s.cover.customs[0].src===null);
 assert.equal((await savedDossier(p)).cover.customs[0].id,id);
 console.log("PASS",width,"text background image upload, editable Word, PDF, image-only, clear preserves identity");
}finally{await browser.close()}
