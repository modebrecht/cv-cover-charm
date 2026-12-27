import {clickHomeLibrary,clickSaveDraft} from "./editor-action-paths.mjs";
import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve,join} from "node:path";
import {mkdir,readFile,writeFile} from "node:fs/promises";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
import {savedDossier,waitForPersisted} from "./persisted-dossier.mjs";
const [url,out,widthArg="390",letterPath]=process.argv.slice(2),width=Number(widthArg);
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
const fields=s=>s?.letter?.design?.freeElements?.items??[];
const styles=s=>s.letter.design.freeElements.styles;
const snapshots=s=>({cover:s.cover,cv:s.cv,letter:s.letter,fieldTypography:s.fieldTypography??{version:1,cv:{},letter:{}}});
try{
 await mkdir(out,{recursive:true});
 const p=await browser.newPage({viewport:{width,height:950},hasTouch:width===390});
 const errors=[];p.on("pageerror",e=>errors.push(e.message));
 const f=modernQaFixture();f.cover.customs=[];f.cover.layout={};f.cv.elements=[];f.cv.elementStyles={};f.cv.design.useElements=false;
 if(letterPath){const c=JSON.parse(await readFile(letterPath,"utf8"));f.letter=c.letter;}
 const photo=await p.evaluate(()=>{const c=document.createElement("canvas");c.width=90;c.height=60;const g=c.getContext("2d");g.fillStyle="#55bdef";g.fillRect(0,0,90,60);g.fillStyle="#ffc38e";g.fillRect(45,0,45,60);return c.toDataURL().split(",")[1];});
 const load=async(page,fixture,name="audit.json")=>{await page.locator("#load").setInputFiles({name,mimeType:"application/json",buffer:Buffer.from(JSON.stringify(fixture))});await page.waitForFunction(()=>!document.querySelector("#native-docx").disabled)};
 await p.goto(url);await load(p,f);
 async function select(part){
  if(await p.locator("#work-area").getAttribute("data-editor-part")!==part){
   if(await p.locator("#editor-menu").isVisible()){await p.locator("#editor-menu").click();await p.locator('[data-editor-open="'+part+'"]').click();}
   else await p.locator('[data-open-part="'+part+'"]').click();
  }
  await p.locator("#"+part+"-tab-design").click();
  const root=p.locator("#"+part+"-element-tools");await root.waitFor({state:"attached"});
  if(await p.locator("#editor-form-toggle").getAttribute("aria-expanded")==="false")await p.locator("#editor-form-toggle").click();
  const d=root.locator("xpath=ancestor::details[1]");if(!await d.evaluate(e=>e.open))await d.locator(":scope > summary").click();
  return root;
 }
 const base=await savedDossier(p),ids={};
 for(const part of ["letter"]){
  const root=await select(part),el=k=>p.locator("#"+part+"-element-"+k);
  const num=async(k,v)=>{await el(k).fill(String(v));await el(k).dispatchEvent("change")};
  const n=fields(await savedDossier(p),part)?.length??0;
  await el("add").click();assert.equal(await root.locator("[data-free-add]").count(),8);await root.locator('[data-free-add="text"]').click();
  const initial=await waitForPersisted(p,v=>fields(v,part).length===n+1),id=fields(initial,part).at(-1).id;ids[part]=id;
  assert.equal(await el("font").locator("option").count(),8);assert.equal(await el("list").locator("option").count(),4);assert.equal(await el("align").locator("option").count(),4);
  await num("text","Bild und Text "+part);await waitForPersisted(p,s=>fields(s,part).at(-1).text==="Bild und Text "+part);
  for(const [k,v] of [["w",38],["x",145],["y",246]]){await num(k,v);await waitForPersisted(p,s=>styles(s,part)[id][k]===v);}
  assert.equal(await el("size").getAttribute("max"),"72");assert.equal(await el("tracking").getAttribute("max"),"0.6");
  const size=Number(await el("size").inputValue());await root.getByRole("button",{name:"Grösser",exact:true}).click();await waitForPersisted(p,s=>styles(s,part)[id].size!==undefined);assert.ok(Number(await el("size").inputValue())>size);
  await root.getByRole("button",{name:"Kleiner",exact:true}).click();
  for(const [k,v] of [["tracking",.6],["lineHeight",1.3]]){await num(k,v);await waitForPersisted(p,s=>styles(s,part)[id][k]===v);}
  await num("tracking",.02);await waitForPersisted(p,s=>styles(s,part)[id].tracking===.02);
  await el("font").selectOption("times");await waitForPersisted(p,s=>styles(s,part)[id].font==="times");
  await el("image-file").setInputFiles({name:"synthetic.png",mimeType:"image/png",buffer:Buffer.from(photo,"base64")});
  await waitForPersisted(p,s=>fields(s,part).at(-1).src?.startsWith("data:image/"));
  await num("ratio",.6);await waitForPersisted(p,s=>styles(s,part)[id].ratio===.6);
  await el("lockRatio").click();await waitForPersisted(p,s=>styles(s,part)[id].lockRatio===true);
  const block=p.locator('#preview [data-free-element="'+id+'"]');await block.locator("img").waitFor({state:"attached"});
  await block.getByText("Bild und Text "+part,{exact:true}).waitFor({state:"attached"});
  // Independently editable native paragraph and separate image in the actual document.
  for(const fmt of ["pdf","docx"]){
   await p.locator("#editor-download").click();await p.locator("#export-part").click();await p.locator('[data-export-format="'+fmt+'"]').click();
   await p.waitForFunction(()=>!document.querySelector("#export-submit").disabled,{},{timeout:15000}).catch(async e=>{throw Error(part+" "+fmt+": "+await p.locator("#export-check-items").textContent())});
   const dl=p.waitForEvent("download",{timeout:45000});await p.locator("#export-submit").click();await (await dl).saveAs(join(out,part+"."+fmt));await p.locator("#export-dialog").waitFor({state:"hidden"});
  }
  await num("text","");await waitForPersisted(p,s=>fields(s).find(x=>x.id===id).text==="");
  await block.locator("img").waitFor({state:"attached"});
  for(const fmt of ["pdf","docx"]){
   await p.locator("#editor-download").click();await p.locator("#export-part").click();await p.locator('[data-export-format="'+fmt+'"]').click();
   await p.waitForFunction(()=>!document.querySelector("#export-submit").disabled);
   const dl=p.waitForEvent("download",{timeout:45000});await p.locator("#export-submit").click();await (await dl).saveAs(join(out,"letter-image-only."+fmt));await p.locator("#export-dialog").waitFor({state:"hidden"});
  }
  await num("text","Bild und Text "+part);await waitForPersisted(p,s=>fields(s).find(x=>x.id===id).text==="Bild und Text "+part);
  const uploaded=fields(await savedDossier(p)).find(x=>x.id===id).src;
  await root.getByRole("button",{name:"Bild leeren",exact:true}).click();
  await waitForPersisted(p,s=>fields(s).find(x=>x.id===id).src===null);
  await block.locator("img").waitFor({state:"detached"});
  await el("image-file").setInputFiles({name:"synthetic-again.png",mimeType:"image/png",buffer:Buffer.from(photo,"base64")});
  await waitForPersisted(p,s=>fields(s).find(x=>x.id===id).src===uploaded);
  await block.locator("img").waitFor({state:"attached"});
  if(part==="letter"){
   for(const [k,v] of [["x",30],["y",117]]){await num(k,v);await waitForPersisted(p,s=>styles(s,part)[id][k]===v);}
   await p.locator("#editor-download").click();await p.locator("#export-part").click();await p.locator('[data-export-format="docx"]').click();
   // Word-specific overlap no longer forbids a normal editable download.
   // When native placement is unsafe, an advisory explains the flow fallback.
   await p.waitForFunction(()=>!document.querySelector("#export-submit").disabled);
   assert.equal(await p.locator('[data-export-format="docx"]').isDisabled(),false);
   const advisory=await p.locator("#export-check-items").innerText();
   assert.match(advisory,/Word.*Bearbeitbare Word-Datei vorbereitet/);
   const wordDownload=p.waitForEvent("download",{timeout:45000});await p.locator("#export-submit").click();await (await wordDownload).saveAs(join(out,"letter-overlap.docx"));await p.locator("#export-dialog").waitFor({state:"hidden"});
   assert.equal((await readFile(join(out,"letter-overlap.docx"))).subarray(0,2).toString(),"PK");
   await p.locator("#editor-download").click();await p.locator("#export-part").click();
   await p.locator('[data-export-format="pdf"]').click();await p.waitForFunction(()=>!document.querySelector("#export-submit").disabled);
   const dl=p.waitForEvent("download",{timeout:45000});await p.locator("#export-submit").click();await (await dl).saveAs(join(out,"letter-overlap.pdf"));await p.locator("#export-dialog").waitFor({state:"hidden"});
   for(const [k,v] of [["x",145],["y",246]]){await num(k,v);await waitForPersisted(p,s=>styles(s,part)[id][k]===v);}
  }
  // Existing extra photo: four shapes and crop reset, without changing its bytes.
  const images=fields(await savedDossier(p),part).filter(x=>x.kind==="image");
  if(images.length){
   const image=images[0];await root.locator('[data-free-choice="'+image.id+'"]').click();
   for(const [shape,ratio,radius] of [["rect",.75,1.5],["square",1,1.5],["portrait",1.25,1.5],["circle",1,999]]){
    await el("photo-shape-"+shape).click();await waitForPersisted(p,s=>styles(s,part)[image.id].ratio===ratio&&styles(s,part)[image.id].radius===radius);
   }
   await num("imgZoom",2);await waitForPersisted(p,s=>styles(s,part)[image.id].imgZoom===2);
   await root.getByRole("button",{name:"Ausschnitt zurücksetzen",exact:true}).click();await waitForPersisted(p,s=>styles(s,part)[image.id].imgZoom===1);
   assert.equal(fields(await savedDossier(p),part).find(x=>x.id===image.id).src,image.src);
  }
  // The real version history restores a removed element, its uploaded
  // background and every parameter without modifying the other document.
  await root.locator('[data-free-choice="'+id+'"]').click();
  const prior=await savedDossier(p);
  await el("remove").click();await waitForPersisted(p,s=>!fields(s,part).some(x=>x.id===id));await savedDossier(p);
  const history=p.locator("#editor-history");if(!await history.evaluate(e=>e.open))await history.locator("summary").click();
  const version=history.locator("[data-history-version]").first();await version.waitFor({state:"visible"});assert.match(await version.innerText(),/Eigenes Feld 1 gelöscht/);
  await version.click();await waitForPersisted(p,s=>fields(s,part).some(x=>x.id===id));
  assert.deepEqual(snapshots(await savedDossier(p)),snapshots(prior));
  if(await history.evaluate(e=>e.open))await history.locator("summary").click();
  assert.deepEqual((await savedDossier(p)).cover,base.cover);assert.deepEqual((await savedDossier(p)).cv,base.cv);
 }
 const before=await savedDossier(p);
 await writeFile(join(out,"fixture.json"),JSON.stringify(before));
 await p.locator("#editor-menu").click();const jsonEvent=p.waitForEvent("download");await clickSaveDraft(p);
 const json=await jsonEvent,jsonBytes=[];for await(const c of await json.createReadStream())jsonBytes.push(c);
 const jsonFresh=await browser.newPage();await jsonFresh.goto(url);await jsonFresh.locator("#load").setInputFiles({name:"letter-roundtrip.json",mimeType:"application/json",buffer:Buffer.concat(jsonBytes)});
 await waitForPersisted(jsonFresh,s=>fields(s).some(x=>x.id===ids.letter));assert.deepEqual(snapshots(await savedDossier(jsonFresh)),snapshots(before));await jsonFresh.close();
 await p.reload();await p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");assert.deepEqual(snapshots(await savedDossier(p)),snapshots(before));
 for(const part of ["letter"])await p.locator('#preview [data-free-element="'+ids[part]+'"] img').waitFor({state:"attached"});
 const library=async()=>{if(await p.locator("#editor-menu").isVisible()){await clickHomeLibrary(p);}else await p.locator("#home-library").click();await p.locator("#dossier-library-dialog").waitFor();};
 await library();const row=p.locator("[data-dossier-id]").filter({has:p.getByRole("button",{name:/^(?:Öffnen|Weiterbearbeiten):/})}).first(),original=await row.getAttribute("data-dossier-id");assert.ok(original);await p.locator("#library-close").click();
 const other=modernQaFixture();other.cover.data.lehrbetrieb="ANDERES DOSSIER";other.cover.customs=[];other.cv.elements=[];other.cv.elementStyles={};other.cv.design.useElements=false;
 await load(p,other,"other.json");await waitForPersisted(p,s=>s.cover.data.lehrbetrieb==="ANDERES DOSSIER");assert.equal(fields(await savedDossier(p)).length,0);
 await library();await p.locator('[data-dossier-id="'+original+'"]').getByRole("button",{name:/^Öffnen:/}).click();await waitForPersisted(p,s=>fields(s).some(x=>x.id===ids.letter));assert.deepEqual(snapshots(await savedDossier(p)),snapshots(before));
 await library();const backupEvent=p.waitForEvent("download");await p.locator("#library-backup").click();const backup=await backupEvent,bytes=[];for await(const c of await backup.createReadStream())bytes.push(c);
 const fresh=await browser.newPage();await fresh.goto(url);await fresh.locator("#load").setInputFiles({name:"backup.zip",mimeType:"application/zip",buffer:Buffer.concat(bytes)});await fresh.locator("#dossier-library-dialog").waitFor();
 const rows=fresh.locator("[data-dossier-id]");let matched=false;
 for(let i=0;i<await rows.count();i++){await rows.nth(i).getByRole("button",{name:/^(?:Öffnen|Weiterbearbeiten):/}).click();const s=await savedDossier(fresh);if(fields(s).some(x=>x.id===ids.letter)){assert.deepEqual(snapshots(s),snapshots(before));matched=true;break;}await fresh.locator("#home-library").click();await fresh.locator("#dossier-library-dialog").waitFor();}
 assert.ok(matched,"ZIP contains the full styled original");
 assert.deepEqual(errors,[]);console.log("PASS",width,"Letter font/paragraph controls, photo presets, text backgrounds, reload, history, dossier switching, JSON and ZIP restore");
}finally{await browser.close()}
