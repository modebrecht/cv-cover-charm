import {openCvRubricSettings} from "./open-cv-rubric-settings.mjs";
import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve} from "node:path";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
import {savedDossier} from "./persisted-dossier.mjs";
const [url]=process.argv.slice(2);
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
try{
 for(const key of ["person","hobbys"]){
  const p=await browser.newPage({viewport:{width:1280,height:900}});
  const f=modernQaFixture();f.cv.portableState.layout=key==="person"?"classic":"modern";
  f.cv.data.sectionLayouts={...f.cv.data.sectionLayouts,[key]:{page:2,width:"half",positioning:"free",x:35,y:50,widthMm:70,heightMm:25}};
  await p.goto(url);await p.locator("#load").setInputFiles({name:"legacy.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});
  await p.waitForFunction(()=>document.querySelector("#cv-form-page-error")?.textContent.includes("importierte freie Rubriklayout"));
  assert.equal(await p.locator("#native-docx").isDisabled(),true);
  await p.locator('[data-open-part="cv"]').click();
  if(await p.locator("#editor-form-toggle").getAttribute("aria-expanded")==="false")await p.locator("#editor-form-toggle").click();
  const raw=await savedDossier(p);assert.deepEqual(raw.cv.data.sectionLayouts[key],f.cv.data.sectionLayouts[key]);
  if(key==="person")await p.getByRole("button",{name:"Persönliche Angaben automatisch platzieren"}).click();
  else {
    const card=p.locator('[data-cv-rubric="hobbys"]');await openCvRubricSettings(card);
    await card.getByRole("button",{name:"Automatische Positionierung"}).click();
  }
  await p.waitForFunction(()=>!document.querySelector("#native-docx").disabled);
  const next=await savedDossier(p);assert.equal(next.cv.data.sectionLayouts[key].positioning,"flow");assert.deepEqual(next.cv.data[key],raw.cv.data[key]);
  assert.deepEqual(next.cover,raw.cover);assert.deepEqual(next.letter,raw.letter);await p.close();
  console.log(JSON.stringify({key,passed:true}));
 }
}finally{await browser.close()}
