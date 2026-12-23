import {savedDossier} from "./persisted-dossier.mjs";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {resolve} from "node:path";
import {pathToFileURL} from "node:url";
import {parseProject} from "../../standalone/project.mjs";

const [url,output]=process.argv.slice(2);
if (!url?.endsWith("/") || !output) throw new Error("Pass the static package URL and an output prefix.");
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE
  ? pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href : "playwright");
const browser=await chromium.launch(process.env.CHROMIUM_BIN?{executablePath:process.env.CHROMIUM_BIN}:{});
try {
  const page=await browser.newPage({viewport:{width:390,height:844}});
  const errors=[],outbound=[];
  page.on("pageerror",error=>errors.push(error.message));
  page.on("request",request=>{
    if(!request.url().startsWith(url)&&! /^(blob|data):/.test(request.url())) outbound.push(request.url());
  });
  const clickDownload=async (button,ext)=>{
    const [file]=await Promise.all([page.waitForEvent("download"),page.locator(button).click()]);
    if(ext) await file.saveAs(output+"."+ext);
    return file;
  };
  const noDemo=/Lea Müller|Dorfstrasse 12|Beispiel AG/;
  await page.goto(url);
  assert.equal(await page.locator("#download").isEnabled(),false);
  await page.locator('[data-open-part="cover"]').click();
  assert.equal(await page.locator("#new-dossier-dialog").isVisible(),false);
  await page.locator("#cover-vorname").waitFor({state:"attached"});assert.equal(await page.locator("#documents section").count(),3);
  assert.equal(await page.locator("#cover-vorname").inputValue(),"");
  assert.equal(await page.locator("#letter-text").textContent(),"");
  assert.doesNotMatch(await page.locator("#preview").innerText(),noDemo);
  const fields={
    "#cover-vorname":"Mira","#cover-nachname":"Testperson","#cover-beruf":"Informatikerin EFZ",
    "#cover-adresse":"Wiesenweg 8","#cover-plzOrt":"4500 Solothurn","#cover-lehrbeginn":"August 2028",
    "#cv-person-vorname":"Mira","#cv-person-nachname":"Testperson","#cv-person-geburtsdatum":"10.02.2011",
    "#cv-person-geburtsort":"Bern","#cv-person-heimatort":"Solothurn","#cv-person-nationalitaet":"Schweiz",
    "#letter-absenderName":"Mira Testperson","#letter-empfaengerFirma":"Testwerk GmbH",
    "#letter-empfaengerAdresse":"Industrieweg 3","#letter-ort":"Solothurn","#letter-datum":"19.12.2026",
    "#letter-betreff":"Bewerbung Informatik Test",
    "#letter-text":"Guten Tag\n\nIch möchte in der Lehre Webseiten entwickeln und im Team arbeiten.\n\nFreundliche Grüsse\nMira Testperson",
  };
  async function selectPart(part) {
    const area=page.locator("#work-area");
    if (await area.getAttribute("data-editor-part")===part) return;
    if (await page.locator("#editor-menu").isVisible()) {
      await page.locator("#editor-menu").click();
      await page.locator(`[data-editor-open="${part}"]`).click();
    } else await page.locator(`[data-open-part="${part}"]`).click();
  }
  for (const [field,text] of Object.entries(fields)) {
    await selectPart(field.slice(1).split("-")[0]);
    const input=page.locator(field==="#letter-text"?"#letter-text[contenteditable]":field);
    const group=input.locator("xpath=ancestor::details[1]");
    if (await group.count()&&!(await group.evaluate(el=>el.open))) await group.locator(":scope > summary").click();
    await input.fill(text);
  }
  await selectPart("cv");
  const cvRows={
    schule:{zeit:"2022–2026",titel:"Sekundarschule Testtal",ort:"Solothurn"},
    erfahrung:{zeit:"2026",titel:"Schnuppertag Testwerk",beschreibung:"Webseiten getestet"},
    sprachen:{name:"Spanisch",niveau:"B2"},
    hobbys:{line:"Modellflug"},
    staerken:{line:"Sorgfältiges Arbeiten"},
    referenzen:{name:"Jan Testperson",funktion:"Berufsbildner",kontakt:"032 555 01 00"},
  };
  for (const [key,values] of Object.entries(cvRows)) {
    const list=page.locator("#cv-list-"+key);
    await list.locator("..").locator("summary").click();
    await list.locator("[data-add]").click();
    for (const [field,value] of Object.entries(values))
      await page.locator(`#cv-${key}-0-${field}`).fill(value);
  }
  const hobbies=page.locator("#cv-list-hobbys");
  await hobbies.locator("[data-add]").click();
  await page.locator("#cv-hobbys-1-line").fill("Zeichnen");
  await hobbies.locator('[data-row="1"]').getByRole("button",{name:"Nach oben"}).click();
  assert.equal(await page.locator("#cv-hobbys-0-line").inputValue(),"Zeichnen");
  await hobbies.locator('[data-row="0"]').getByRole("button",{name:"Entfernen"}).click();
  const photoPayload=async (color)=>Buffer.from(await page.evaluate(color=>{
    const canvas=document.createElement("canvas");
    canvas.width=1500; canvas.height=1800;
    const context=canvas.getContext("2d");
    context.fillStyle=color;
    context.fillRect(0,0,1500,1800);
    context.fillStyle="#fff";
    context.fillRect(600,680,300,400);
    return canvas.toDataURL("image/png").split(",")[1];
  },color),"base64");
  await selectPart("cover");
  await page.locator("#cover-photo").setInputFiles({name:"cover.png",mimeType:"image/png",buffer:await photoPayload("#ec09a9")});
  await page.locator('#preview [data-document="cover"] img').waitFor();
  await selectPart("cv");
  await page.locator("#cv-photo").setInputFiles({name:"cv.png",mimeType:"image/png",buffer:await photoPayload("#07b954")});
  await page.locator('#preview [data-document="cv"] img').waitFor();
  await page.locator("#cv-photo").setInputFiles({name:"invalid.png",mimeType:"image/png",buffer:Buffer.from("not an image")});
  await page.getByText("Dieses Foto konnte nicht gelesen werden. Das bisherige Foto bleibt erhalten.").waitFor();
  await page.locator("#editor-home").click();
  await page.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");await page.reload();
  for (const [field,text] of Object.entries(fields)) {
    if(field==="#letter-text") {
      const body=(await savedDossier(page)).letter.data.text;
      assert.equal(body,text);
    } else assert.equal(await page.locator(field).inputValue(),text);
  }
  await page.locator('#preview [data-cv-pagination="ready"]').waitFor();
  await selectPart("cv");
  await page.locator("#editor-menu").click();
  await clickDownload("#download","json");
  await page.locator("#editor-menu").click();
  const saved=parseProject(await readFile(output+".json","utf8"));
  assert.equal(saved.letter.data.empfaengerFirma,"Testwerk GmbH");
  assert.equal(saved.cv.data.person.geburtsdatum,"10.02.2011");
  assert.deepEqual([saved.cv.data.person.geburtsort,saved.cv.data.person.heimatort,saved.cv.data.person.nationalitaet],["Bern","Solothurn","Schweiz"]);
  assert.doesNotMatch(JSON.stringify(saved),noDemo);
  for (const [key,values] of Object.entries(cvRows)) {
    const savedRow=saved.cv.data[key][0];
    if ("line" in values) assert.equal(savedRow,values.line);
    else {
      assert.ok(savedRow.id);
      for (const [field,value] of Object.entries(values)) assert.equal(savedRow[field],value);
    }
    assert.equal(saved.cv.data[key].length,1);
  }
  const photos=[saved.cover.data.foto,saved.cv.data.person.foto];
  assert.notEqual(photos[0],photos[1]);
  for (const [index,part] of ["cover","cv"].entries()) {
    const img=page.locator(`#preview [data-document="${part}"] img`).first();
    await img.waitFor();
    assert.equal(await img.getAttribute("src"),photos[index]);
    assert.match(photos[index],/^data:image\/jpeg;base64,/);
    assert.deepEqual(await img.evaluate(async img=>{await img.decode();return [img.naturalWidth,img.naturalHeight];}),[1000,1200]);
  }
  const cvPreview=await page.locator('#preview [data-document="cv"]').allTextContents();
  for (const token of ["Sekundarschule Testtal","Schnuppertag Testwerk","Spanisch","Modellflug","Sorgfältiges Arbeiten","Jan Testperson"])
    assert.ok(cvPreview.join(" ").includes(token),token);
  assert.ok(!cvPreview.join(" ").includes("Zeichnen"));
  for (const format of ["pdf","docx"]) {
    await page.locator("#editor-download").click();
    const dialog=page.getByRole("dialog",{name:"Dossier herunterladen"});
    await dialog.getByRole("radio",{name:format==="pdf"?/PDF/:/DOCX/}).click();
    await clickDownload("#export-submit",format);
    await dialog.waitFor({state:"hidden"});
  }

  await page.locator('[data-cv-form-group="photo"]').locator("..").locator("summary").click();
  await page.locator('#cv-photo').locator("..").getByRole("button",{name:"Foto entfernen"}).click();
  await page.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");await page.reload();
  await page.locator('#preview [data-document="cover"] img').waitFor();
  assert.equal(await page.locator('#preview [data-document="cv"] img').count(),0);
  await selectPart("cv");
  if (!await page.locator("#new").isVisible()) await page.locator("#editor-menu").click();
  await page.locator("#new").click();
  await page.locator("#new-dossier-cancel").click();
  assert.equal(await page.locator("#cover-vorname").inputValue(),"Mira");
  await selectPart("cv");
  if (!await page.locator("#new").isVisible()) await page.locator("#editor-menu").click();
  await page.locator("#new").click();
  await clickDownload("#new-dossier-save","previous.json");
  assert.equal(parseProject(await readFile(output+".previous.json","utf8")).cover.data.vorname,"Mira");
  await page.locator("#new-dossier-confirm").click();
  await page.locator("#editor-home").click();
  await page.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");await page.reload();
  assert.equal(await page.locator("#cover-vorname").inputValue(),"");
  assert.equal(await page.locator("#letter-text").textContent(),"");
  assert.deepEqual(errors,[]);
  assert.deepEqual(outbound,[]);
  console.log("PASS: blank Modern draft, local persistence, JSON/PDF/Word, cancellation and independent new-dossier creation.");
} finally {
  await browser.close();
}
