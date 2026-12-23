import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve,join} from "node:path";
import {mkdir,writeFile} from "node:fs/promises";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
import {savedDossier} from "./persisted-dossier.mjs";
const [url,out]=process.argv.slice(2),{chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href),browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
try{
 if(out)await mkdir(out,{recursive:true});
 for(const width of [390,768,1280]){
  const p=await browser.newPage({viewport:{width,height:850},hasTouch:width<768});const errors=[];p.on("pageerror",e=>errors.push(e.message));
  const f=modernQaFixture();f.cover.template="citrus";f.cover.data.vorname="Mira";f.cover.data.adresse="Neue Strasse 7";f.cover.data.foto=f.cv.data.person.foto;
  f.cover.fontScale=1.32;f.cover.font="freundlich";f.cover.colors.citrus={primary:"#205f58",accent:"#875633",bg:"#fffafa"};f.cover.layout={citrus:{foto:{ratio:1,radius:999,imgZoom:1.2,imgX:35,imgY:60,borderWidth:1}}};
  f.cv.data.person.vorname="Alt";f.cv.data.person.nationalitaet="Schweiz";f.cv.data.person.untertitel="3. Sek";
  await p.goto(url);await p.locator("#load").setInputFiles({name:"qa.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});
  await p.waitForFunction(()=>!document.querySelector("#native-docx").disabled);const before=await savedDossier(p);
  await p.locator('[data-open-part="cv"]').click();
  if(await p.locator("#editor-form-toggle").getAttribute("aria-expanded")==="false")await p.locator("#editor-form-toggle").click();
  const card=p.locator('details:visible').filter({has:p.locator('summary').getByText("Vom Dossier übernehmen",{exact:true})}).last();
  const open=async()=>{if(!await card.evaluate(e=>e.open))await card.locator(":scope>summary").click();await card.locator(".cv-transfer-options").waitFor();};await open();
  await card.getByRole("button",{name:"Alles übernehmen"}).click();await card.getByRole("button",{name:"Abbrechen",exact:true}).click();assert.deepEqual((await savedDossier(p)).cv,before.cv);
  for(const k of ["template","colors","typography","photo"])await card.locator('input[value="'+k+'"]').uncheck();
  await card.getByRole("button",{name:"Auswahl übernehmen"}).click();await card.getByRole("button",{name:"Übernehmen",exact:true}).click();
  await p.waitForFunction(()=>document.querySelector("#cv-person-vorname")?.value==="Mira"&&document.body.dataset.dossierSaveState==="saved");
  let after=await savedDossier(p);assert.deepEqual(after.cv.design,before.cv.design);assert.equal(after.cv.data.person.adresse,"Neue Strasse 7");assert.equal(after.cv.data.person.nationalitaet,"Schweiz");assert.equal(after.cv.data.person.untertitel,"3. Sek");assert.deepEqual(after.cv.data.schule,before.cv.data.schule);assert.deepEqual(after.letter,before.letter);
  await open();await card.getByRole("button",{name:"Alles übernehmen"}).click();await card.getByRole("button",{name:"Übernehmen",exact:true}).click();
  await p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");await p.waitForTimeout(350);
  after=await savedDossier(p);assert.equal(after.cv.design.template,"citrus");assert.equal(after.cv.design.font,"freundlich");assert.equal(after.cv.design.titleScale,1.1);assert.equal(after.cv.design.colors.primary,"#205f58");assert.equal(after.cv.portableState.photoStyle.shape,"circle");assert.equal(after.cv.portableState.photoStyle.zoom,1.2);assert.deepEqual(after.cv.data.erfahrung,before.cv.data.erfahrung);assert.deepEqual(after.cover,before.cover);assert.deepEqual(after.letter,before.letter);assert.deepEqual(after.chrome,before.chrome);
  if(width===1280&&out){
   await writeFile(join(out,"dossier.json"),JSON.stringify(after));
   for(const format of ["pdf","docx"]){
    await p.locator("#editor-download").click();await p.locator("#export-all").click();await p.locator(`[data-export-format="${format}"]`).click();const dl=p.waitForEvent("download",{timeout:90000});await p.locator("#export-submit").click();await (await dl).saveAs(join(out,"dossier."+format));await p.locator("#export-dialog").waitFor({state:"hidden"});
   }
  }
  await p.locator("#editor-history summary").click();const hist=p.locator("#history-entries [data-history-version]").first();await hist.waitFor();assert.match(await hist.innerText(),/Titelblatt-Übernahme/);
  await hist.click();await p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");await p.waitForTimeout(200);
  const restored=await savedDossier(p);assert.deepEqual(restored.cv.design,before.cv.design);assert.equal(restored.cv.data.person.vorname,"Mira");assert.deepEqual(errors,[]);console.log(JSON.stringify({width,selective:true,all:true,cancel:true,history:true,siblingsPreserved:true}));await p.close();
 }
}finally{await browser.close()}
