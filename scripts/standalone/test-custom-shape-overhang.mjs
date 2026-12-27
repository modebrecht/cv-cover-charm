import {clickSaveDraft} from "./editor-action-paths.mjs";
import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve,join} from "node:path";
import {mkdir,readFile,writeFile} from "node:fs/promises";
import {createRequire} from "node:module";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
import {savedDossier,waitForPersisted} from "./persisted-dossier.mjs";
const [url,out]=process.argv.slice(2);
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const {PDFDocument}=createRequire(import.meta.url)("pdf-lib");
const b=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});await mkdir(out,{recursive:true});
const fields=(v,s)=>s==="cover"?v.cover.customs:s==="cv"?v.cv.elements:v.letter.design.freeElements?.items;
const styles=(v,s)=>s==="cover"?v.cover.layout[v.cover.template]:s==="cv"?v.cv.elementStyles:v.letter.design.freeElements.styles;
try{
 const p=await b.newPage({viewport:{width:1280,height:900}});p.setDefaultTimeout(25000);const errors=[];p.on("pageerror",e=>errors.push(e.message));
 const f=modernQaFixture();f.cover.layout={};f.cover.customs=[];f.cv.elements=[];delete f.letter.design.freeElements;
 await p.goto(url);await p.locator("#load").setInputFiles({name:"forms.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});await p.waitForFunction(()=>!document.querySelector("#native-docx").disabled);
 const ids={};
 for(const [scope,kind,x,y,w] of [["cover","circle",-30,-20,45],["cv","rect",190,278,55],["letter","line",-15,145,55]]){
  if(await p.locator("#editor-menu").isVisible()){await p.locator("#editor-menu").click();await p.locator('[data-editor-open="'+scope+'"]').click();}
  else await p.locator('[data-open-part="'+scope+'"]').click();
  await p.locator("#"+scope+"-tab-design").click();
  const tools=p.locator("#"+scope+"-element-tools"),details=tools.locator("xpath=ancestor::details[1]");
  if(!await details.evaluate(e=>e.open))await details.locator(":scope > summary").click();
  await p.locator("#"+scope+"-element-add").click();await tools.locator('[data-free-add="'+kind+'"]').click();
  const state=await waitForPersisted(p,v=>fields(v,scope)?.length===1),id=fields(state,scope)[0].id;ids[scope]=id;
  const field=async(key,val)=>{const i=p.locator("#"+scope+"-element-"+key);await i.fill(String(val));await i.dispatchEvent("change");await waitForPersisted(p,v=>styles(v,scope)[id][key]===val);};
  if(kind!=="line"){await field("w",w);}else await field("w",w);
  await field("x",x);await field("y",y);
  await p.locator("#"+scope+"-element-layer").selectOption("back");await waitForPersisted(p,v=>styles(v,scope)[id].layer==="back");
  const saved=await savedDossier(p);assert.equal(styles(saved,scope)[id].x,x);assert.equal(styles(saved,scope)[id].y,y);
  const shape=p.locator('#editor-sheets [data-free-element="'+id+'"]');await shape.waitFor({state:"visible"});
  await p.locator("#editor-form-toggle").click();const page=p.locator('#editor-sheets [data-document="'+scope+'"]').first();
  const r=await page.boundingBox(),wrapper=await page.locator("xpath=ancestor::*[contains(@class,'editor-scaled-page')]").boundingBox();
  assert.ok(Math.abs(r.height-wrapper.height)<2,JSON.stringify({scope,r,wrapper}));
  // Keyboard move beyond the paper followed by a history restore.
  await shape.focus();await p.keyboard.press("ArrowRight");await waitForPersisted(p,v=>Math.abs(styles(v,scope)[id].x-(x+2))<.1);
  await p.locator("#editor-history summary").click();const first=p.locator("#history-entries [data-history-version]").first();await first.click();await waitForPersisted(p,v=>styles(v,scope)[id].x===x);
  const dismiss=p.locator("#status-dismiss");if(await dismiss.isVisible())await dismiss.click();
  await p.screenshot({path:join(out,scope+"-overhang.png"),animations:"disabled"});
 }
 const final=await savedDossier(p);await writeFile(join(out,"fixture.json"),JSON.stringify(final,null,2));
 // Save through the normal UI, then read the real exported file in a new context.
 await p.locator("#editor-menu").click();const json=p.waitForEvent("download");await clickSaveDraft(p);await(await json).saveAs(join(out,"dossier.json"));await p.keyboard.press("Escape");
 const q=await b.newPage({viewport:{width:390,height:844}});await q.goto(url);await q.locator("#load").setInputFiles({name:"dossier.json",mimeType:"application/json",buffer:await readFile(join(out,"dossier.json"))});await q.waitForFunction(()=>!document.querySelector("#native-docx").disabled);
 const restored=await savedDossier(q);for(const scope of Object.keys(ids))assert.deepEqual(styles(restored,scope)[ids[scope]],styles(final,scope)[ids[scope]]);
 await q.close();
 for(const fmt of ["pdf","docx"]){
  await p.locator("#editor-download").click();await p.locator("#export-all").click();await p.locator('[data-export-format="'+fmt+'"]').click();
  await p.waitForFunction(()=>!document.querySelector("#export-submit").disabled,{timeout:60000});
  const dl=p.waitForEvent("download",{timeout:60000});await p.locator("#export-submit").click();await(await dl).saveAs(join(out,"dossier."+fmt));await p.locator("#export-dialog").waitFor({state:"hidden"});
 }
 assert.equal((await PDFDocument.load(await readFile(join(out,"dossier.pdf")))).getPageCount(),3);
 assert.deepEqual(errors,[]);
 console.log("PASS: 3 scopes custom overhang, keyboard/history, exact JSON restore, 3-page PDF and native DOCX.");
}finally{await b.close()}
