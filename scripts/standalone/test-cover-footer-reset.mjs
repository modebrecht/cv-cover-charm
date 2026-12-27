import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve,join} from "node:path";
import {readFile,mkdir,writeFile} from "node:fs/promises";
import {savedDossier,waitForPersisted} from "./persisted-dossier.mjs";
const [url,out,fixtureRoot]=process.argv.slice(2);
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
try{
 await mkdir(out,{recursive:true});
 for(const [width,template] of [[390,"modern"],[768,"citrus"],[1280,"studio3"]]){
  const p=await browser.newPage({viewport:{width,height:850},hasTouch:width===390});const errors=[];p.on("pageerror",e=>errors.push(e.message));
  const fixture=JSON.parse(await readFile(join(fixtureRoot,"issue287-all-compact","standalone",template,"fixture.json")));
  await p.goto(url);
  const load=async f=>{await p.locator("#load").setInputFiles({name:"qa.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});await p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved"&&!document.querySelector("#native-docx").disabled);};
  await load(fixture);
  const bounds=()=>p.evaluate(()=>{const page=document.querySelector('#preview [data-document="cover"]'),r=page.getBoundingClientRect(),f=210/r.width;return Object.fromEntries(["kontaktTitel","kontakt","beilagenTitel","beilagen","name"].map(id=>{const b=page.querySelector('[data-cover-block="'+id+'"]')?.getBoundingClientRect();return [id,b?[(b.x-r.x)*f,(b.y-r.y)*f,b.width*f]:null];}));});
  const base=await bounds();
  const changed=structuredClone(fixture);
  changed.cover.layout={...changed.cover.layout,[template]:{kontakt:{x:base.kontakt[0]+5,y:base.kontakt[1]-8,w:base.kontakt[2]-3,color:"#234567"},beilagen:{x:base.beilagen[0]-6,y:base.beilagen[1]-10,w:base.beilagen[2]+3},beilagenTitel:{hidden:false},name:{x:base.name[0]+1}},[template==="modern"?"citrus":"modern"]:{name:{x:19}}};
  await load(changed);const before=await savedDossier(p),moved=await bounds();assert.ok(Math.abs(moved.kontakt[0]-base.kontakt[0])>3);
  await p.locator('[data-open-part="cover"]').click();if(await p.locator("#editor-form-toggle").getAttribute("aria-expanded")==="false")await p.locator("#editor-form-toggle").click();
  const btn=p.locator("#cover-realign-footer"),card=btn.locator("xpath=ancestor::details[1]");if(!await card.evaluate(e=>e.open))await card.locator("summary").click();
  await btn.click();await p.waitForFunction(async()=>document.body.dataset.dossierSaveState==="saved"&&document.querySelector("#status")?.textContent?.includes("neu ausgerichtet"));
  const after=await savedDossier(p),restored=await bounds();const override=after.cover.layout[template];
  assert.deepEqual(override.kontakt,{color:"#234567"});assert.deepEqual(override.beilagen,{});assert.deepEqual(override.beilagenTitel,{hidden:false});assert.deepEqual(override.name,before.cover.layout[template].name);
  for(const k of ["kontakt","beilagen"])for(let i=0;i<3;i++)assert.ok(Math.abs(restored[k][i]-base[k][i])<.15,JSON.stringify({template,k,restored:restored[k],base:base[k]}));
  assert.deepEqual(after.cover.data,before.cover.data);assert.deepEqual(after.cover.colors,before.cover.colors);assert.deepEqual(after.cv,before.cv);assert.deepEqual(after.letter,before.letter);
  assert.deepEqual(after.cover.layout[template==="modern"?"citrus":"modern"],before.cover.layout[template==="modern"?"citrus":"modern"]);
  await mkdir(join(out,template),{recursive:true});await writeFile(join(out,template,"fixture.json"),JSON.stringify(after));
  for(const format of ["pdf","docx"]){await p.locator("#editor-download").click();await p.locator("#export-part").click();await p.locator('[data-export-format="'+format+'"]').click();const dl=p.waitForEvent("download",{timeout:90000});await p.locator("#export-submit").click();await(await dl).saveAs(join(out,template+"."+format));await p.locator("#export-dialog").waitFor({state:"hidden"});}
  await p.reload();await p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");assert.deepEqual((await savedDossier(p)).cover.layout,after.cover.layout);
  const history=p.locator("#editor-history");if(!await history.evaluate(e=>e.open))await history.locator("summary").click();
  const undo=history.locator("[data-history-version]").filter({hasText:"Vor dem Ausrichten von Kontakt und Beilagen"}).first();
  await undo.waitFor({state:"visible"});await undo.click();await waitForPersisted(p,v=>JSON.stringify(v.cover.layout)===JSON.stringify(before.cover.layout));
  assert.deepEqual((await savedDossier(p)).cover.layout,before.cover.layout);assert.deepEqual(errors,[]);
  console.log(JSON.stringify({template,width,base,moved,restored}));await p.close();
 }
}finally{await browser.close();}
