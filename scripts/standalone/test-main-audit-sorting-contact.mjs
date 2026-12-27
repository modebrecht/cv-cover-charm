import {clickSaveDraft} from "./editor-action-paths.mjs";
import {openCvRubricSettings} from "./open-cv-rubric-settings.mjs";
import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve,join} from "node:path";
import {mkdir} from "node:fs/promises";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
import {savedDossier,waitForPersisted} from "./persisted-dossier.mjs";
import {experienceDateKey,sortExperienceNewestFirst} from "../../standalone/cv-rubrics.mjs";
const [url,out]=process.argv.slice(2),{chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
assert.equal(experienceDateKey("Sept. 2026"),2026*12+9);assert.equal(experienceDateKey("2017 – 2023"),2023*12);assert.equal(experienceDateKey("2023 – heute"),Number.MAX_SAFE_INTEGER);assert.equal(experienceDateKey("unbekannt"),null);
try{
 await mkdir(out,{recursive:true});
 for(const width of [390,1280]){
  const p=await browser.newPage({viewport:{width,height:900},hasTouch:width===390});
  const errors=[];p.on("pageerror",e=>errors.push(e.message));
  const f=modernQaFixture();f.cv.data.erfahrung=[
   ["old","März 2024","Praxis Alt"],["unknown","unbekannt","Praxis Offen"],["new","Sept. 2026","Praxis Neu"],["current","2025 – heute","Praxis Aktuell"]
  ].map(([id,zeit,titel])=>({id,zeit,titel,ort:"QA AG",beschreibung:""}));
  f.cv.data.person.geburtsort="Bern";f.cv.data.person.nationalitaet="Schweiz";
  const ids=v=>v.cv.data.erfahrung.map(e=>e.id);
  assert.deepEqual(ids(sortExperienceNewestFirst(f)),["current","new","old","unknown"]);
  await p.goto(url);await p.locator("#load").setInputFiles({name:"dates.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});
  await p.waitForFunction(()=>!document.querySelector("#native-docx").disabled);
  assert.deepEqual(ids(await savedDossier(p)),ids(f),"home import must preserve order");
  await p.locator('[data-open-part="cv"]').click();
  const practice=p.locator('[data-cv-rubric="erfahrung"]');await openCvRubricSettings(practice);
  const auto=p.locator("#cv-experience-auto-sort");assert.equal(await auto.isChecked(),true);
  await waitForPersisted(p,v=>ids(v).join(",")==="current,new,old,unknown");
  assert.equal(await practice.getByRole("button",{name:"Nach oben",exact:true}).count(),0);
  const date=p.locator('input[data-dossier-field-id="cv.entry.erfahrung:old.date"]');
  await date.fill("Dez. 2026");await date.press("Tab");
  await waitForPersisted(p,v=>ids(v).join(",")==="current,old,new,unknown");
  await auto.uncheck();
  await practice.locator('[data-row="1"]').getByRole("button",{name:"Nach oben",exact:true}).click();
  await waitForPersisted(p,v=>ids(v).join(",")==="old,current,new,unknown");
  await p.reload();await openCvRubricSettings(practice);assert.equal(await auto.isChecked(),false);
  assert.deepEqual(ids(await savedDossier(p)),["old","current","new","unknown"]);
  await auto.check();await waitForPersisted(p,v=>ids(v).join(",")==="current,old,new,unknown");
  await p.locator("#cv-person-display summary").click();
  const heading=p.locator("#cv-contact-heading");await heading.fill("Meine Kontaktdaten");
  await p.locator("#cv-person-personalInfoColons").uncheck();
  assert.equal(await p.locator("#cv-person-personalInfoAligned").isVisible(),true);
  await p.locator("#cv-person-personalInfoAligned").uncheck();
  const state=await waitForPersisted(p,v=>v.cv.data.labels.kontakt==="Meine Kontaktdaten"&&v.cv.design.personalInfoColons===false&&v.cv.design.personalInfoAligned===false);
  await p.locator("#editor-sheets").getByText("Meine Kontaktdaten",{exact:true}).waitFor();
  assert.match(await p.locator("#editor-sheets").innerText(),/Geburtsort Bern/);
  assert.doesNotMatch(await p.locator("#editor-sheets").innerText(),/Geburtsort:/);
  await p.reload();if(!await p.locator("#cv-person-display").evaluate(e=>e.open))await p.locator("#cv-person-display summary").click();
  assert.equal(await heading.inputValue(),"Meine Kontaktdaten");assert.equal(await p.locator("#cv-person-personalInfoColons").isChecked(),false);

  if(width===1280){
    for(const fmt of ["pdf","docx"]){
      await p.locator("#editor-download").click();await p.locator("#export-all").click();await p.locator('[data-export-format="'+fmt+'"]').click();
      const dl=p.waitForEvent("download",{timeout:45000});await p.locator("#export-submit").click();await (await dl).saveAs(join(out,"contact."+fmt));await p.locator("#export-dialog").waitFor({state:"hidden"});
    }
    await p.locator("#editor-menu").click();const dl=p.waitForEvent("download");await clickSaveDraft(p);const file=await dl,bytes=[];for await(const c of await file.createReadStream())bytes.push(c);
    const fresh=await browser.newPage();await fresh.goto(url);await fresh.locator("#load").setInputFiles({name:"roundtrip.json",mimeType:"application/json",buffer:Buffer.concat(bytes)});
    const imported=await waitForPersisted(fresh,v=>v?.cv?.data?.labels?.kontakt==="Meine Kontaktdaten");assert.deepEqual(imported.cv,state.cv);await fresh.close();
  }
  const classic=structuredClone(f);classic.cv.portableState.layout="classic";classic.cv.data.erfahrung=f.cv.data.erfahrung.slice(0,2);
  const c=await browser.newPage({viewport:{width,height:900},hasTouch:width===390});c.on("pageerror",e=>errors.push(e.message));await c.goto(url);
  await c.locator("#load").setInputFiles({name:"classic.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(classic))});
  await c.waitForFunction(()=>!document.querySelector("#native-docx").disabled);await c.locator('[data-open-part="cv"]').click();await c.locator("#cv-person-display summary").click();
  const align=c.locator("#cv-person-personalInfoAligned");assert.equal(await align.isChecked(),true);
  const label=c.locator('#editor-sheets .brief-cv-contact-grid');
  await label.waitFor({state:"attached"});await align.uncheck();await waitForPersisted(c,v=>v.cv.design.personalInfoAligned===false);await label.waitFor({state:"detached"});
  await align.check();await waitForPersisted(c,v=>v.cv.design.personalInfoAligned===true);await label.waitFor({state:"attached"});await c.close();
  assert.deepEqual(errors,[]);await p.close();console.log(width+": automatic/manual sorting, contact heading/colons and Classic alignment passed");
 }
}finally{await browser.close();}
