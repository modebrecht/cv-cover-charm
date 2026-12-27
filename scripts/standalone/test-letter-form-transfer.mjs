import assert from "node:assert/strict";import {pathToFileURL} from "node:url";import {resolve,join} from "node:path";import {mkdir,writeFile} from "node:fs/promises";
import {modernQaFixture} from "./modern-qa-fixture.mjs";import {savedDossier} from "./persisted-dossier.mjs";
const [url,out]=process.argv.slice(2),{chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href),browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
const save=p=>p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");
try {
 await mkdir(out,{recursive:true});
 for(const [width,template] of [[390,"modern"],[768,"citrus"],[1280,"studio3"]]){
  const p=await browser.newPage({viewport:{width,height:900},hasTouch:width===390});const errors=[];p.on("pageerror",e=>errors.push(e.message));
  const f=modernQaFixture();f.cover.template=template;Object.assign(f.cover.data,{vorname:"Nina",nachname:"Muster",adresse:"Neue Strasse 9",plzOrt:"4500 Solothurn",telefon:"079 111 22 33",email:"nina@example.ch",lehrbetrieb:"Testbetrieb AG",ansprechperson:"Herr Test",betriebAdresse:"Hauptstrasse 18, 4500 Solothurn",beruf:"Mediamatikerin EFZ",datum:"12.12.2026"});
  Object.assign(f.letter.data,{absenderName:"Bisherige Person",empfaengerFirma:"Alte Firma",datum:"",betreff:"Bisheriger Betreff",beilagen:["Lebenslauf","Zeugnis"],attachmentIds:["cv-id","cert-id"],showBeilagen:true});
  await p.goto(url);await p.locator("#load").setInputFiles({name:"qa.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});
  await p.waitForFunction(()=>!document.querySelector("#native-docx").disabled);await p.locator('[data-open-part="letter"]').click();
  const panel=p.locator('#editor-panel [data-editor-part="letter"]'),transfer=panel.locator("#letter-transfer-card");
  assert.equal(await panel.locator("#letter-text").count(),1);await panel.locator(".letter-rich-input").waitFor();
  const before=await savedDossier(p);const originalBody=await panel.locator(".letter-rich-input").innerText();
  for(const g of ["brief","person","employer","images","attachments"])assert.equal(await panel.locator('[data-letter-form-group="'+g+'"]').locator("..").evaluate(e=>e.open),g==="brief");
  const headings=await panel.locator(".editor-form-card > summary").evaluateAll(els=>els.filter(e=>e.closest("details").getClientRects().length).map(e=>e.querySelector(".cover-form-caption")?.textContent??e.textContent));
  assert.deepEqual(headings,["Briefinhalt","Vom Dossier übernehmen","Meine Kontaktdaten","Firma / Lehrbetrieb","Bilder","Beilagen"]);
  assert.equal(await panel.locator("#letter-anrede,#letter-gruss,#letter-unterschrift").count(),0);
  assert.ok(await panel.locator(".letter-rich-input").evaluate(e=>e.getBoundingClientRect().height>=350));
  await panel.locator("#letter-form-readiness").waitFor({state:"visible"});assert.match(await panel.locator("#letter-form-readiness").innerText(),/Datum/);
  await transfer.waitFor({state:"visible"});assert.match(await transfer.innerText(),/Titelblatt/);
  await transfer.locator('input[value="application"]').uncheck();await transfer.locator('input[value="design"]').uncheck();
  await transfer.getByRole("button",{name:"Auswahl übernehmen"}).click();await transfer.getByRole("button",{name:"Abbrechen",exact:true}).click();assert.deepEqual((await savedDossier(p)).letter,before.letter);
  await transfer.getByRole("button",{name:"Auswahl übernehmen"}).click();await transfer.getByRole("button",{name:"Übernehmen",exact:true}).click();await save(p);
  await p.waitForFunction(()=>document.querySelector("#letter-absenderName")?.value==="Nina Muster");
  let d=await savedDossier(p);assert.equal(d.letter.data.absenderName,"Nina Muster");assert.equal(d.letter.data.empfaengerFirma,"Alte Firma");assert.equal(d.letter.data.betreff,"Bisheriger Betreff");
  assert.deepEqual(d.letter.design,before.letter.design);assert.equal(d.letter.data.text,before.letter.data.text);
  await transfer.getByRole("button",{name:"Alles übernehmen"}).click();await transfer.getByRole("button",{name:"Übernehmen",exact:true}).click();await save(p);
  await p.waitForFunction(()=>document.querySelector("#letter-betreff")?.value?.includes("Mediamatikerin"));await panel.locator(".letter-rich-input").waitFor();
  d=await savedDossier(p);assert.equal(d.letter.design.template,template);assert.equal(d.letter.data.empfaengerAdresse,"Hauptstrasse 18");assert.equal(d.letter.data.empfaengerPlzOrt,"4500 Solothurn");assert.equal(d.letter.data.datum,"12.12.2026");
  assert.equal(d.letter.data.text,before.letter.data.text);assert.equal(d.letter.data.richTextHtml,before.letter.data.richTextHtml);assert.deepEqual(d.letter.data.importedBody,before.letter.data.importedBody);assert.deepEqual(d.letter.data.beilagen,before.letter.data.beilagen);
  assert.deepEqual(d.cover,before.cover);assert.deepEqual(d.cv,before.cv);assert.deepEqual(d.chrome,before.chrome);
  // If the legacy closing is assembled into the unified editor, the personal
  // signature may follow the recipient's explicitly chosen new name.
  assert.match(await panel.locator(".letter-rich-input").innerText(),new RegExp(originalBody.split("\n").find(x=>x.length>30)?.replace(/[.*+?^$${}()|[\]\\]/g,"\\$&")??""));
  await panel.locator("#letter-form-readiness").waitFor({state:"hidden"});
  const attach=panel.locator('[data-letter-form-group="attachments"]').locator("..");await attach.locator("summary").click();
  const list=panel.locator("#letter-attachments");
  await list.locator('[data-attachment-style="number"]').click();await list.locator("#letter-beilage-1").fill("1. Lehrjahreszeugnis");
  await list.locator('[data-add]').click();await list.locator("#letter-beilage-2").fill("Arbeitsprobe");
  await list.getByRole("button",{name:"Beilage 3: Nach oben"}).click();await save(p);
  d=await savedDossier(p);assert.equal(d.letter.data.beilagen[0],"1. Lebenslauf");assert.equal(d.letter.data.beilagen[1],"2. Arbeitsprobe");assert.equal(d.letter.data.beilagen[2],"3. \u20601. Lehrjahreszeugnis");assert.equal(d.letter.data.attachmentIds[0],"cv-id");assert.equal(d.letter.data.attachmentIds[2],"cert-id");assert.equal(await list.locator("#letter-beilage-2").inputValue(),"1. Lehrjahreszeugnis");
  const unique=d.letter.data.attachmentIds[1];
  await list.locator('[data-add]').click();await list.locator("#letter-beilage-3").fill("Nur zum Test");
  await list.getByRole("button",{name:"Beilage 4: Entfernen"}).click();await save(p);
  assert.deepEqual((await savedDossier(p)).letter.data.attachmentIds,d.letter.data.attachmentIds);
  await panel.locator("#letter-showBeilagen").uncheck();await save(p);assert.equal((await savedDossier(p)).letter.data.showBeilagen,false);
  await p.waitForFunction(()=>[...document.querySelectorAll('#preview [data-document="letter"]')].every(e=>!e.textContent.includes("Arbeitsprobe")));
  await panel.locator("#letter-showBeilagen").check();await save(p);await p.waitForFunction(()=>[...document.querySelectorAll('#preview [data-document="letter"]')].some(e=>e.textContent.includes("Arbeitsprobe")));
  await list.locator('[data-attachment-style="dash"]').click();await save(p);d=await savedDossier(p);assert.equal(d.letter.data.beilagen[1],"– Arbeitsprobe");assert.equal(d.letter.data.attachmentIds[1],unique);
  await p.reload();await save(p);await panel.locator('[data-letter-form-group="attachments"]').locator("..").locator("summary").click();assert.equal(await list.locator("#letter-beilage-1").inputValue(),"Arbeitsprobe");
  await writeFile(join(out,template+".json"),JSON.stringify(await savedDossier(p)));
  for(const format of ["pdf","docx"]){await p.locator("#editor-download").click();await p.locator("#export-part").click();await p.locator('[data-export-format="'+format+'"]').click();const dl=p.waitForEvent("download",{timeout:90000});await p.locator("#export-submit").click();await(await dl).saveAs(join(out,template+"."+format));await p.locator("#export-dialog").waitFor({state:"hidden"});}
  assert.deepEqual(errors,[]);console.log("PASS",width,template);await p.close();
 }
}finally{await browser.close();}
