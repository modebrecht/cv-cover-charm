import assert from "node:assert/strict";
import {resolve} from "node:path";
import {pathToFileURL} from "node:url";
import {modernQaFixture} from "./modern-qa-fixture.mjs";

const [url,printOutput]=process.argv.slice(2);
if (!url?.endsWith("/")) throw new Error("Pass the local static package URL ending in /.");
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE
  ? pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href : "playwright");
const browser=await chromium.launch(process.env.CHROMIUM_BIN?{executablePath:process.env.CHROMIUM_BIN}:{});
try {
  const app=await browser.newPage({viewport:{width:390,height:844}});
  const errors=[];
  app.on("pageerror",error=>errors.push(error.message));
  await app.goto(url);
  const upload=fixture=>app.locator("#load").setInputFiles({
    name:"synthetic.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(fixture)),
  });
  const cv=app.locator('#preview [data-document="cv"]');
  const ready=async count=>{
    await app.waitForFunction(n=>{
      const pages=[...document.querySelectorAll('#preview [data-document="cv"]')];
      return pages.length===n && pages.every(page=>page.dataset.cvPagination==="ready");
    },count);
  };
  await upload(modernQaFixture("long"));
  await ready(2);
  assert.match(await cv.nth(1).innerText(),/Praxisstation 12/);
  assert.doesNotMatch(await cv.nth(0).innerText(),/Praxisstation 12/);
  assert.equal(await app.locator("#cv-pages-note").isVisible(),false);
  if (printOutput) await app.pdf({path:printOutput,preferCSSPageSize:true,printBackground:true});

  // Edits replace the pending layout. Only the latest project may commit pages.
  const name=app.locator("#cv-person-vorname");
  await name.fill("Erste Änderung");
  await name.fill("Letzte Änderung");
  await ready(2);
  assert.match(await cv.first().innerText(),/Letzte Änderung/);
  assert.doesNotMatch(await cv.first().innerText(),/Erste Änderung/);
  await upload(modernQaFixture());
  await ready(1);
  assert.doesNotMatch(await cv.innerText(),/Praxisstation 12/);

  // Unbreakably tall entries are reported, but never dropped from the preview.
  const awkward=modernQaFixture();
  awkward.cv.data.erfahrung[0].beschreibung=Array(280).fill("Eine Zeile, die im selben Eintrag bleibt.").join("\n")+"\nEnde des langen Eintrags";
  await upload(awkward);
  await cv.locator("text=Ende des langen Eintrags").waitFor();
  await app.locator("#cv-pages-note").waitFor({state:"visible"});
  assert.equal(await cv.count(),1);
  assert.equal(await cv.getAttribute("data-cv-pagination"),"unpaged");
  assert.deepEqual(errors,[]);
  console.log("PASS: visible CV continuation, print, newest edit wins, and oversized entry remains visible.");
} finally {
  await browser.close();
}
