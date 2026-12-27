import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve} from "node:path";
import {mkdir} from "node:fs/promises";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
const [url,out]=process.argv.slice(2);
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
const waitSaved=p=>p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");
async function equalRow(locator,expected){
 const rects=await locator.evaluateAll(nodes=>nodes.filter(e=>e.getClientRects().length).map(e=>{
  const b=e.getBoundingClientRect();return {x:b.x,y:b.y,w:b.width,h:b.height};
 }));
 assert.equal(rects.length,expected,JSON.stringify(rects));
 for(const box of rects){
  assert.ok(Math.abs(box.w-rects[0].w)<1.1,JSON.stringify(rects));
  assert.ok(Math.abs(box.h-rects[0].h)<1.1,JSON.stringify(rects));
  assert.ok(Math.abs(box.y-rects[0].y)<1.1,JSON.stringify(rects));
  assert.ok(box.w>32&&box.h>=32,JSON.stringify(rects));
 }
 return rects;
}
async function checkClose(dialog){
 const control=dialog.locator(".dossier-close");assert.equal(await control.count(),1);
 const style=await control.evaluate(e=>{const b=e.getBoundingClientRect(),s=getComputedStyle(e);return {width:b.width,height:b.height,color:s.color,background:s.backgroundColor,radius:s.borderRadius,icon:e.querySelector("svg")!==null,top:b.y,right:b.right};});
 assert.equal(style.width,44);assert.equal(style.height,44);assert.equal(style.background,"rgb(193, 0, 7)");assert.equal(style.color,"rgb(255, 255, 255)");assert.equal(style.radius,"50%");assert.equal(style.icon,true);
 const d=await dialog.boundingBox();assert.ok(style.top>=d.y&&style.right<=d.x+d.width);
 return style;
}
try{
 if(out)await mkdir(out,{recursive:true});
 for(const width of [320,390,768,1280]){
  const p=await browser.newPage({viewport:{width,height:850},hasTouch:width<768});p.setDefaultTimeout(15000);
  const f=modernQaFixture();f.cover.data.vorname="Lea";f.cover.data.nachname="Müller";f.cover.data.beruf="Informatikerin EFZ";f.cover.data.lehrbetrieb="Muster AG";
  await p.goto(url);await waitSaved(p);
  await p.locator("#load").setInputFiles({name:"original.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});
  await p.locator('#preview [data-document="cover"]').waitFor({state:"attached"});await waitSaved(p);
  const home=await equalRow(p.locator(".dossier-home-controls button"),2);
  await p.locator("#home-new").click();const fresh=p.locator("#new-dossier-dialog");await fresh.waitFor();
  const confirm=await equalRow(fresh.locator("footer button"),2);
  const closeNew=await checkClose(fresh);
  assert.equal(await fresh.locator("#new-dossier-save").isVisible(),false);
  assert.doesNotMatch(await fresh.innerText(),/JSON|ZIP/);
  if(out){await p.mouse.move(1,1);await p.screenshot({path:out+"/new-"+width+".png"});}
  await fresh.locator(".dossier-close").click();await fresh.waitFor({state:"hidden"});
  assert.equal(await p.locator("#cover-vorname").inputValue(),"Lea");
  await p.locator("#home-new").click();await fresh.waitFor();
  await fresh.getByRole("button",{name:"Erstellen",exact:true}).click();
  await p.waitForFunction(()=>document.querySelector("#cover-vorname")?.value==="");await waitSaved(p);
  await p.locator("#editor-home").click();await p.locator("#home-library").click();
  const library=p.locator("#dossier-library-dialog");await library.waitFor();
  const labels=await library.locator(".library-row strong").allTextContents();
  assert.ok(labels.includes("Muster AG"),labels.join(","));
  assert.equal(await library.locator(".library-row").filter({hasText:"Muster AG"}).locator(".library-identity").innerText(),"Informatikerin EFZ");
  assert.ok(await library.getByRole("button",{name:"Öffnen: Informatikerin EFZ · Muster AG"}).isVisible());
  assert.ok(labels.some(t=>/^Dossier \d+$/.test(t)),labels.join(","));
  assert.doesNotMatch(await library.innerText(),/Unbenanntes Dossier|JSON|ZIP/);
  const footer=await equalRow(library.locator("footer button"),3);
  const closeLibrary=await checkClose(library);
  await library.locator(".library-row").first().locator(".library-pencil").click();
  const actions=await equalRow(library.locator(".library-row").first().locator(".library-actions button"),3);
  assert.equal(await library.getByRole("button",{name:"Dossier öffnen",exact:true}).count(),1);
  assert.equal(await p.locator("#load").evaluate(e=>e.multiple&&e.accept.includes(".json")&&e.accept.includes(".zip")),true);
  if(out){await p.mouse.move(1,1);await p.screenshot({path:out+"/library-"+width+".png"});}
  const row=library.locator(".library-row").first();
  await row.getByRole("button",{name:"Name ändern"}).click();const rename=await equalRow(row.locator(".library-rename-actions button"),2);
  await row.getByRole("textbox",{name:"Dossiername"}).fill("Eigener Titel");await row.getByRole("button",{name:"Speichern",exact:true}).click();
  await row.getByText("Eigener Titel",{exact:true}).waitFor();
  await row.locator(".library-pencil").click();
  await row.getByRole("button",{name:"Name ändern"}).click();await row.getByRole("textbox",{name:"Dossiername"}).fill("");await row.getByRole("button",{name:"Speichern",exact:true}).click();
  await row.locator("strong").getByText(/^Dossier \d+$/).waitFor();
  await row.locator(".library-pencil").click();
  await row.getByRole("button",{name:"Löschen",exact:true}).click();const del=p.locator("#delete-dossier-dialog");
  await del.waitFor();const destructive=await equalRow(del.locator("footer button"),2);const closeDelete=await checkClose(del);
  await del.locator(".dossier-close").click();await del.waitFor({state:"hidden"});
  await row.getByRole("button",{name:"Löschen",exact:true}).click();await del.waitFor();await del.getByRole("button",{name:"Abbrechen",exact:true}).click();
  assert.equal(await library.locator(".library-row").count(),2);
  await library.locator("#library-close").click();
  const homeDownload=p.locator("#home-download");await p.waitForFunction(()=>!document.querySelector("#home-download").disabled);
  await homeDownload.click();const exportDialog=p.locator("#export-dialog");await exportDialog.waitFor();
  const closeExport=await checkClose(exportDialog);await exportDialog.locator(".dossier-close").click();await exportDialog.waitFor({state:"hidden"});
  await p.locator("#load").setInputFiles({name:"kaputte-datei.json",mimeType:"application/json",buffer:Buffer.from("{")});
  const err=p.locator("#import-error-dialog");await err.waitFor();
  const errors=await equalRow(err.locator("footer button"),2);const closeError=await checkClose(err);
  assert.match(await err.innerText(),/nicht verändert/);assert.doesNotMatch(await err.innerText(),/gültiges JSON|CVCC-JSON|ZIP/);
  await err.locator(".dossier-close").click();await err.waitFor({state:"hidden"});
  const body=await p.evaluate(()=>({viewport:innerWidth,scroll:document.documentElement.scrollWidth}));
  assert.equal(body.viewport,body.scroll);
  console.log(JSON.stringify({width,home,confirm,footer,actions,rename,destructive,errors,closes:[closeNew,closeLibrary,closeDelete,closeExport,closeError],titles:labels,pass:true}));
  await p.close();
 }
}finally{await browser.close()}
