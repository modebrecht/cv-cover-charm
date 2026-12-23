import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve,join} from "node:path";
import {mkdir,readFile,writeFile} from "node:fs/promises";
import {savedDossier} from "./persisted-dossier.mjs";
const [url,out,fixtureRoot]=process.argv.slice(2),{chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href),browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
try{
 await mkdir(out,{recursive:true});
 for(const [width,id,path] of [[390,"modern-classic","issue287-all-compact/standalone/modern"],[768,"modern-sidebar","issue287-final-all-contact/standalone/modern"],[1280,"citrus","issue287-all-compact/standalone/citrus"]]){
  const p=await browser.newPage({viewport:{width,height:850},hasTouch:width===390});const errors=[];p.on("pageerror",e=>errors.push(e.message));
  const f=JSON.parse(await readFile(join(fixtureRoot,path,"fixture.json")));
  await p.goto(url);await p.locator("#load").setInputFiles({name:"qa.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});
  await p.waitForFunction(()=>!document.querySelector("#native-docx").disabled);const initial=await savedDossier(p);
  await p.locator('[data-open-part="cv"]').click();if(await p.locator("#editor-form-toggle").getAttribute("aria-expanded")==="false")await p.locator("#editor-form-toggle").click();
  for(const key of ["staerken","referenzen"]){
    const card=p.locator('[data-cv-rubric="'+key+'"]');if(!await card.evaluate(e=>e.open))await card.locator(":scope>summary").click();await card.locator("select").selectOption("2");
  }
  await p.waitForFunction(()=>document.querySelectorAll('#preview [data-document="cv"]').length===2&&!!document.querySelector('#preview [data-cv-page="2"] [data-cv-section="referenzen"]'));
  await p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");const d=await savedDossier(p);assert.equal(d.cv.data.sectionLayouts.staerken.page,2);assert.equal(d.cv.data.sectionLayouts.referenzen.page,2);
  assert.deepEqual(d.cover,initial.cover);assert.deepEqual(d.letter,initial.letter);
  assert.equal(await p.locator('#preview [data-cv-page="1"] [data-cv-section="referenzen"]').count(),0);
  await writeFile(join(out,id+".json"),JSON.stringify(d));
  for(const format of ["pdf","docx"]){await p.locator("#editor-download").click();await p.locator("#export-all").click();await p.locator(`[data-export-format="${format}"]`).click();const dl=p.waitForEvent("download",{timeout:90000});await p.locator("#export-submit").click();await(await dl).saveAs(join(out,id+"."+format));await p.locator("#export-dialog").waitFor({state:"hidden"});}
  await p.reload();await p.waitForFunction(()=>document.querySelectorAll('#preview [data-document="cv"]').length===2);if(!await p.locator("#editor-menu").isVisible())await p.locator('[data-open-part="cv"]').click();
  if(await p.locator("#editor-form-toggle").getAttribute("aria-expanded")==="false")await p.locator("#editor-form-toggle").click();
  for(const key of ["staerken","referenzen"]){const card=p.locator('[data-cv-rubric="'+key+'"]');if(!await card.evaluate(e=>e.open))await card.locator(":scope>summary").click();await card.locator("select").selectOption("1");}
  await p.waitForFunction(()=>document.querySelectorAll('#preview [data-document="cv"]').length===1);
  assert.deepEqual(errors,[]);console.log(id,width,"2 pages assigned, reset to original flow");await p.close();
 }
}finally{await browser.close()}
