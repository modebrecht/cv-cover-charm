import {clickSaveDraft} from "./editor-action-paths.mjs";
import {openCvRubricSettings} from "./open-cv-rubric-settings.mjs";
import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve,join} from "node:path";
import {mkdir,writeFile} from "node:fs/promises";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
import {savedDossier} from "./persisted-dossier.mjs";
const [url,out]=process.argv.slice(2);
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
try{
 await mkdir(out,{recursive:true});
 for(const width of process.env.QA_WIDTH?[Number(process.env.QA_WIDTH)]:[390,768,1280]){
  const p=await browser.newPage({viewport:{width,height:850},hasTouch:width<768});const errors=[];p.on("pageerror",e=>errors.push(e.message));
  const f=modernQaFixture();
  await p.goto(url);await p.locator("#load").setInputFiles({name:"qa.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});
  await p.waitForFunction(()=>!document.querySelector("#native-docx").disabled);
  const initial=await savedDossier(p);
  await p.locator('[data-open-part="cv"]').click();
  if(await p.locator("#editor-form-toggle").getAttribute("aria-expanded")==="false")await p.locator("#editor-form-toggle").click();
  const saved=()=>p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");
  const card=key=>p.locator('[data-cv-rubric="'+key+'"]');
  const open=async c=>{if(!await c.evaluate(e=>e.open))await c.locator(":scope>summary").click();};
  let family=card("custom:familie");await open(family);
  await family.locator('[id="cv-custom:familie-0-titel"]').fill("Mutter");await family.locator('[id="cv-custom:familie-0-ort"]').fill("Anna Muster, Kauffrau");
  await family.locator('[id="cv-custom:familie-0-beschreibung"]').fill("Zusatz zur Mutter");await saved();
  await family.getByRole("button",{name:"Familienmitglied hinzufügen"}).click();
  await family.locator('[id="cv-custom:familie-1-titel"]').fill("Vater");await family.locator('[id="cv-custom:familie-1-ort"]').fill("Peter Muster");
  if(width===390){
    const handle=family.getByRole("button",{name:"Eintrag 1 ziehen"});
    await handle.evaluate(e=>e.scrollIntoView({block:"center",inline:"nearest"}));
    const points=await p.evaluate(()=>{
      const source=document.querySelector('[data-cv-rubric="custom:familie"] [data-row="0"] .cv-drag-handle').getBoundingClientRect();
      const target=document.querySelector('[data-cv-rubric="custom:familie"] [data-row="1"]').getBoundingClientRect();
      const x=source.x+source.width/2, y=source.y+source.height/2, toY=target.top+25;
      return {x,y,toY};
    });
    assert.ok(points.toY<850&&points.toY>points.y+12);
    const cdp=await p.context().newCDPSession(p);
    await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x:points.x,y:points.y}]});
    await cdp.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[{x:points.x,y:points.toY}]});
    await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
    await p.waitForFunction(()=>document.querySelector('[id="cv-custom:familie-0-titel"]')?.value==="Vater",{},{timeout:7000});await saved();
    await family.locator('[data-row="0"]').getByRole("button",{name:"Nach unten"}).click();await saved();
  }
  if(width===1280){
    await family.getByRole("button",{name:"Eintrag 2 ziehen"}).dragTo(family.locator('[data-row="0"] .cv-row-actions'),{force:true});
    await p.waitForFunction(()=>document.querySelector('[id="cv-custom:familie-0-titel"]')?.value==="Vater",{},{timeout:7000});await saved();assert.equal((await savedDossier(p)).cv.data.customSections.find(s=>s.id==="familie").entries[0].titel,"Vater");
    // Restore the desired order using the arrow buttons.
    await family.locator('[data-row="0"]').getByRole("button",{name:"Nach unten"}).click();await saved();
  }

  await openCvRubricSettings(family);await family.locator('.cv-rubric-options details>summary').click();
  await family.getByRole("checkbox",{name:"Gemeinsamer Abstand"}).uncheck();await saved();
  assert.equal((await savedDossier(p)).cv.data.customSections.find(s=>s.id==="familie").rowLayout.aligned,false);
  await family.getByRole("checkbox",{name:"Gemeinsamer Abstand"}).check();await saved();
  await family.getByRole("checkbox",{name:"Doppelpunkte anzeigen"}).uncheck();
  await family.getByRole("slider",{name:"Abstand zwischen Bezug und Name"}).fill("4");
  await family.getByRole("slider",{name:"Abstand zwischen Personen"}).fill("3");await saved();
  await p.getByRole("button",{name:"Digitale Kenntnisse hinzufügen"}).click();await saved();
  let d=await savedDossier(p),key="custom:"+d.cv.data.customSections.at(-1).id;
  const custom=card(key);await openCvRubricSettings(custom);
  await custom.locator(".cv-rubric-options input").first().fill("IT-Kenntnisse");
  await custom.locator('[id="cv-'+key+'-0-titel"]').fill("HTML");
  await custom.locator('[id="cv-'+key+'-0-beschreibung"]').fill("Eigene Website programmiert");
  await custom.getByRole("checkbox",{name:"Im Lebenslauf anzeigen"}).uncheck();await saved();
  await p.waitForFunction(()=>!document.querySelector('#preview [data-document="cv"]').innerText.includes("Eigene Website programmiert"));
  await custom.getByRole("checkbox",{name:"Im Lebenslauf anzeigen"}).check();await saved();
  await custom.getByRole("button",{name:"Rubrik nach oben"}).click();await saved();
  if(width===1280){
    // Cross-scroll card targets can be outside the viewport simultaneously;
    // exercise the real HTML drag and drop event path with the browser DataTransfer.
    await p.evaluate(({key})=>{
      const source=document.querySelector('[data-cv-rubric="'+key+'"] button[draggable=true]');
      const target=document.querySelector('[data-cv-rubric="schule"]>summary');
      const dt=new DataTransfer();
      for(const [el,type] of [[source,"dragstart"],[target,"dragover"],[target,"drop"]])el.dispatchEvent(new DragEvent(type,{dataTransfer:dt,bubbles:true,cancelable:true}));
    },{key});await saved();
    const order=(await savedDossier(p)).cv.data.sectionOrder;assert.ok(order.indexOf(key)<order.indexOf("schule"));
    await custom.getByRole("button",{name:"Rubrik nach unten"}).click();await saved();
  }

  const references=card("referenzen");await open(references);
  await references.getByRole("button",{name:"Eintrag hinzufügen"}).click();
  await references.locator("#cv-referenzen-1-name").fill("Frau Zweite");
  await references.locator("#cv-referenzen-1-kontakt").fill("079 555 12 34\nzweite@example.com");
  await references.locator("#cv-referenzen-1-email").fill("zweite@example.com");await saved();
  await p.waitForFunction(()=>document.querySelector("#preview .cv-reference-pair")?.children.length===2);
  await openCvRubricSettings(references);await references.getByRole("checkbox",{name:"Referenzen nebeneinander"}).uncheck();await saved();
  await p.waitForFunction(()=>!document.querySelector("#preview .cv-reference-pair"));
  await references.getByRole("checkbox",{name:"Referenzen nebeneinander"}).check();await saved();
  let after=await savedDossier(p);assert.deepEqual(after.cover,initial.cover);assert.deepEqual(after.letter,initial.letter);
  assert.equal(after.cv.data.customSections.find(s=>s.id==="familie").rowLayout.showColons,false);
  assert.equal(after.cv.data.customSections.find(s=>s.id===key.slice(7)).title,"IT-Kenntnisse");
  await p.reload();await p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");
  await p.waitForTimeout(300);if(!await p.locator("#editor-menu").isVisible())await p.locator('[data-open-part="cv"]').click();
  if(await p.locator("#editor-form-toggle").getAttribute("aria-expanded")==="false")await p.locator("#editor-form-toggle").click();
  assert.equal((await savedDossier(p)).cv.data.customSections.find(s=>s.id===key.slice(7)).title,"IT-Kenntnisse");
  if(width===1280){
   const prior=await savedDossier(p);
   await p.locator("#editor-menu").click();const downloaded=p.waitForEvent("download");await clickSaveDraft(p);const file=await downloaded;
   await file.saveAs(join(out,"roundtrip.json"));await p.keyboard.press("Escape");
   const fresh=await browser.newPage({viewport:{width:1280,height:850}});await fresh.goto(url);
   await fresh.locator("#load").setInputFiles(join(out,"roundtrip.json"));await fresh.waitForFunction(()=>!document.querySelector("#native-docx").disabled);
   assert.deepEqual((await savedDossier(fresh)).cv,prior.cv);await fresh.close();
   await writeFile(join(out,"dossier.json"),JSON.stringify(prior));
   for(const format of ["pdf","docx"]){
    await p.locator("#editor-download").click();await p.locator("#export-all").click();
    await p.locator(`[data-export-format="${format}"]`).click();
    const dl=p.waitForEvent("download",{timeout:90000});await p.locator("#export-submit").click();await (await dl).saveAs(join(out,"dossier."+format));
    await p.locator("#export-dialog").waitFor({state:"hidden"});
   }
  }
  await openCvRubricSettings(card(key));await card(key).getByRole("button",{name:"Rubrik löschen"}).click();
  await card(key).getByRole("button",{name:"Abbrechen",exact:true}).click();assert.equal(await card(key).count(),1);
  await card(key).getByRole("button",{name:"Rubrik löschen"}).click();await card(key).getByRole("button",{name:"Löschen",exact:true}).click();
  await card(key).waitFor({state:"detached"});await saved();
  assert.ok(!(await savedDossier(p)).cv.data.customSections.some(s=>s.id===key.slice(7)));
  await p.locator("#editor-history summary").click();const history=p.locator("#history-entries [data-history-version]").first();await history.waitFor();assert.match(await history.innerText(),/Löschen einer Rubrik/);await history.click();await saved();await card(key).waitFor({state:"attached"});assert.ok((await savedDossier(p)).cv.data.customSections.some(s=>s.id===key.slice(7)));

  assert.deepEqual(errors,[]);console.log(JSON.stringify({width,family:true,custom:true,visibility:true,reorder:true,reload:true,delete:true}));await p.close();
 }
}finally{await browser.close();}
