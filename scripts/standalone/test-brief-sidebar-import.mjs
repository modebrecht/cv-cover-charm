import {clickSaveDraft} from "./editor-action-paths.mjs";
import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve,join} from "node:path";
import {readFile} from "node:fs/promises";
import {savedDossier,waitForPersisted} from "./persisted-dossier.mjs";
const [url,fixtures,ids="brief"]=process.argv.slice(2);
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
try{
 for(const template of ids.split(","))for(const [width,variant] of [[390,"modern"],[768,"executive"],[1280,"modern"]]){
  const p=await browser.newPage({viewport:{width,height:900},hasTouch:width===390,acceptDownloads:true});
  const errors=[],outside=[];p.on("pageerror",e=>errors.push(e.message));p.on("request",r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith(url))outside.push(r.url())});
  const initial=JSON.parse(await readFile(join(fixtures,"compact",variant,template,"fixture.json"),"utf8"));
  await p.goto(url);await p.locator("#load").setInputFiles({name:"legacy.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(initial))});
  await p.waitForFunction(v=>document.querySelector('#preview [data-document="cv"]')?.dataset.cvLayout===v,variant);
  assert.equal(await p.locator('#preview [data-document="cv"] [data-cv-story="side"]').count(),1);
  const state=await waitForPersisted(p,j=>j?.cv.portableState.layout===variant);
  assert.deepEqual(state.cv.portableState,initial.cv.portableState);
  await p.locator('[data-open-part="cv"]').click();
  if(await p.locator("#editor-form-toggle").getAttribute("aria-expanded")==="false")await p.locator("#editor-form-toggle").click();
  // A normal CV form edit must not migrate the imported layout or mutate
  // either sibling document.
  const field=p.locator('[data-editor-part="cv"] [data-cv-personal-field="vorname"] input');
  if(!await field.isVisible()){
    const detail=field.locator("xpath=ancestor::details[1]");
    if(await detail.count()&&!await detail.evaluate(e=>e.open))await detail.locator("summary").click();
  }
  await field.fill("Mira");await field.press("Tab");
  const edited=await waitForPersisted(p,j=>j?.cv.data.person.vorname==="Mira");
  assert.equal(edited.cv.portableState.layout,variant);assert.deepEqual(edited.cover,state.cover);assert.deepEqual(edited.letter,state.letter);
  await p.reload();const reloaded=await savedDossier(p);assert.deepEqual(reloaded.cv,edited.cv);
  await p.waitForFunction(v=>document.querySelector('#preview [data-document="cv"]')?.dataset.cvLayout===v,variant);
  if(!await p.locator("#editor-menu").isVisible())await p.locator('[data-open-part="cv"]').click();
  await p.locator("#editor-menu").click();const dl=p.waitForEvent("download");await clickSaveDraft(p);const file=await dl,chunks=[];for await(const c of await file.createReadStream())chunks.push(c);
  const fresh=await browser.newPage();await fresh.goto(url);await fresh.locator("#load").setInputFiles({name:"legacy-roundtrip.json",mimeType:"application/json",buffer:Buffer.concat(chunks)});
  const imported=await waitForPersisted(fresh,j=>j?.cv.portableState.layout===variant&&j.cv.data.person.vorname==="Mira");
  assert.deepEqual(imported.cv,edited.cv);assert.deepEqual(imported.cover,edited.cover);assert.deepEqual(imported.letter,edited.letter);
  await fresh.close();assert.deepEqual(errors,[]);assert.deepEqual(outside,[]);console.log("PASS",template,width,variant,"edit, reload, JSON roundtrip, siblings, no network");await p.close();
 }
}finally{await browser.close();}
