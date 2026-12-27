import {clickSaveDraft} from "./editor-action-paths.mjs";
import {openCvRubricSettings} from "./open-cv-rubric-settings.mjs";
import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve} from "node:path";
import {readFile} from "node:fs/promises";
import {waitForPersisted,savedDossier} from "./persisted-dossier.mjs";
const [url,fixture]=process.argv.slice(2);
const source=JSON.parse(await readFile(fixture,"utf8"));
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
const keys=["schule","erfahrung","hobbys","staerken"];
try{
 for(const [width,keysToTest] of [[390,keys],[768,keys],[1280,keys]]){
  const p=await browser.newPage({viewport:{width,height:900},hasTouch:width===390,acceptDownloads:true});
  const errors=[],outside=[];p.on("pageerror",e=>errors.push(e.message));p.on("request",r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith(url))outside.push(r.url())});
  await p.goto(url);await p.locator("#load").setInputFiles({name:"sidebar.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(source))});
  const initial=await waitForPersisted(p,j=>j?.cv.portableState.layout==="modern");
  await p.locator('[data-open-part="cv"]').click();
  if(await p.locator("#editor-form-toggle").getAttribute("aria-expanded")==="false")await p.locator("#editor-form-toggle").click();
  for(const key of keysToTest){
   const card=p.locator('[data-editor-part="cv"] [data-cv-rubric="'+key+'"]');
   await openCvRubricSettings(card);
   const select=card.locator('[data-rubric-width]');
   if(!await select.isVisible()){
    const options=card.locator(".cv-rubric-options");
    if(await options.count()&&!await options.isVisible()){
     const toggle=card.getByRole("button",{name:/Optionen|Einstellungen/});
     if(await toggle.count())await toggle.first().click();
    }
   }
   await select.selectOption("half");
   await waitForPersisted(p,j=>j?.cv.data.sectionLayouts?.[key]?.width==="half");
  }
  await p.waitForFunction(()=>Array.from(document.querySelectorAll('#preview [data-document="cv"] [data-cv-half-row]')).filter(e=>e.children.length===2).length===2);
  assert.equal(await p.locator("#native-docx").isDisabled(),false);
  const edited=await savedDossier(p);assert.deepEqual(edited.cover,initial.cover);assert.deepEqual(edited.letter,initial.letter);
  for(const key of keys)assert.equal(edited.cv.data.sectionLayouts[key].width,"half");
  await p.reload();await p.waitForFunction(()=>document.querySelectorAll('#preview [data-document="cv"] [data-cv-half-row]').length===2);
  assert.deepEqual((await savedDossier(p)).cv,edited.cv);
  if(!await p.locator("#editor-menu").isVisible())await p.locator('[data-open-part="cv"]').click();
  await p.locator("#editor-menu").click();const dl=p.waitForEvent("download");await clickSaveDraft(p);const file=await dl,chunks=[];for await(const c of await file.createReadStream())chunks.push(c);
  const fresh=await browser.newPage();await fresh.goto(url);await fresh.locator("#load").setInputFiles({name:"sidebar-roundtrip.json",mimeType:"application/json",buffer:Buffer.concat(chunks)});
  const imported=await waitForPersisted(fresh,j=>keys.every(k=>j?.cv.data.sectionLayouts?.[k]?.width==="half"));
  assert.deepEqual(imported.cv,edited.cv);assert.deepEqual(imported.cover,edited.cover);assert.deepEqual(imported.letter,edited.letter);
  await fresh.close();assert.deepEqual(errors,[]);assert.deepEqual(outside,[]);
  console.log("PASS",width,"main and side half pairs, reload, JSON roundtrip, siblings, no network");await p.close();
 }
 // Modern Sidebar now supports Masonry: imported arrangement should be
 // rendered and exportable, and can explicitly return to ordinary rows.
 for(const width of [390,768,1280]){
  const p=await browser.newPage({viewport:{width,height:900},hasTouch:width===390});
  const f=structuredClone(source);f.cv.data.sectionLayouts={schule:{width:"half",page:1,positioning:"flow",packing:"masonry"}};
  await p.goto(url);await p.locator("#load").setInputFiles({name:"masonry.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});
  await waitForPersisted(p,j=>j?.cv.data.sectionLayouts?.schule?.packing==="masonry");
  await p.waitForFunction(()=>!document.querySelector("#native-docx").disabled&&!document.querySelector("#browser-pdf").disabled);
  await p.waitForFunction(()=>!!document.querySelector('#preview [data-cv-masonry-balanced] [data-cv-section="schule"]'));
  await p.locator('[data-open-part="cv"]').click();if(await p.locator("#editor-form-toggle").getAttribute("aria-expanded")==="false")await p.locator("#editor-form-toggle").click();
  const card=p.locator('[data-editor-part="cv"] [data-cv-rubric="schule"]');await openCvRubricSettings(card);
  const packing=card.locator("[data-rubric-packing]");assert.equal(await packing.inputValue(),"masonry");await packing.selectOption("rows");
  await waitForPersisted(p,j=>j?.cv.data.sectionLayouts?.schule?.packing==="rows");
  await p.waitForFunction(()=>!document.querySelector("#native-docx").disabled&&!document.querySelector("#browser-pdf").disabled);
  console.log("PASS",width,"supported Masonry preserved, explicit row selection stays exportable");await p.close();
 }
}finally{await browser.close()}
