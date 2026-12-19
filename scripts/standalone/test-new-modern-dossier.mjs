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
  await page.locator("#new").click();
  assert.equal(await page.locator("#new-dossier-dialog").isVisible(),false);
  assert.equal(await page.locator("#documents section").count(),3);
  assert.equal(await page.locator("#cover-vorname").inputValue(),"");
  assert.equal(await page.locator("#letter-text").inputValue(),"");
  assert.doesNotMatch(await page.locator("#preview").innerText(),noDemo);
  const fields={
    "#cover-vorname":"Mira","#cover-nachname":"Testperson","#cover-beruf":"Informatikerin EFZ",
    "#cover-adresse":"Wiesenweg 8","#cover-plzOrt":"4500 Solothurn","#cover-lehrbeginn":"August 2028",
    "#cv-person-vorname":"Mira","#cv-person-nachname":"Testperson","#cv-person-geburtsdatum":"10.02.2011",
    "#letter-absenderName":"Mira Testperson","#letter-empfaengerFirma":"Testwerk GmbH",
    "#letter-empfaengerAdresse":"Industrieweg 3","#letter-ort":"Solothurn","#letter-datum":"19.12.2026",
    "#letter-betreff":"Bewerbung Informatik Test",
    "#letter-text":"Ich möchte in der Lehre Webseiten entwickeln und im Team arbeiten.",
    "#letter-unterschrift":"Mira Testperson",
  };
  for (const [field,text] of Object.entries(fields)) await page.locator(field).fill(text);
  await page.reload();
  for (const [field,text] of Object.entries(fields)) assert.equal(await page.locator(field).inputValue(),text);
  await page.locator('#preview [data-cv-pagination="ready"]').waitFor();
  await clickDownload("#download","json");
  const saved=parseProject(await readFile(output+".json","utf8"));
  assert.equal(saved.letter.data.empfaengerFirma,"Testwerk GmbH");
  assert.equal(saved.cv.data.person.geburtsdatum,"10.02.2011");
  assert.doesNotMatch(JSON.stringify(saved),noDemo);
  await clickDownload("#browser-pdf","pdf");
  await clickDownload("#native-docx","docx");

  await page.locator("#new").click();
  await page.locator("#new-dossier-cancel").click();
  assert.equal(await page.locator("#cover-vorname").inputValue(),"Mira");
  await page.locator("#new").click();
  await clickDownload("#new-dossier-save","previous.json");
  assert.equal(parseProject(await readFile(output+".previous.json","utf8")).cover.data.vorname,"Mira");
  await page.locator("#new-dossier-confirm").click();
  await page.reload();
  assert.equal(await page.locator("#cover-vorname").inputValue(),"");
  assert.equal(await page.locator("#letter-text").inputValue(),"");
  assert.deepEqual(errors,[]);
  assert.deepEqual(outbound,[]);
  console.log("PASS: blank Modern draft, local persistence, JSON/PDF/Word, cancellation and explicit replacement.");
} finally {
  await browser.close();
}
