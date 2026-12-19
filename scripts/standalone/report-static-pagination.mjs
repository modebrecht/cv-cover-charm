import assert from "node:assert/strict";
import {resolve} from "node:path";
import {pathToFileURL} from "node:url";
import {modernQaFixture} from "./modern-qa-fixture.mjs";

const [url,output,variant]=process.argv.slice(2);
if (!url?.endsWith("/") || !output) throw new Error("Pass the static subfolder URL and an output prefix.");
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE
  ? pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href : "playwright");
const browser=await chromium.launch(process.env.CHROMIUM_BIN?{executablePath:process.env.CHROMIUM_BIN}:{});
try {
  const page=await browser.newPage({viewport:{width:390,height:844}});
  const errors=[],outbound=[];
  page.on("pageerror",e=>errors.push(e.message));
  page.on("request",r=>{
    if(!r.url().startsWith(url) && !/^(data|blob):/.test(r.url())) outbound.push(r.url());
  });
  await page.goto(url);
  const fixture=modernQaFixture(variant);
  await page.locator("#load").setInputFiles({
    name:"fixture.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(fixture)),
  });
  await page.locator('[data-document="cv"] .cv-authored-story[data-cv-story="main"]').waitFor();
  const practice=page.locator('[data-document="cv"] [data-cv-section="erfahrung"] .paper-row');
  assert.equal(await practice.count(),fixture.cv.data.erfahrung.length);
  assert((await practice.last().textContent()).includes(fixture.cv.data.erfahrung.at(-1).titel));
  for (const [id,extension] of [["#native-docx","docx"],["#browser-pdf","pdf"]]) {
    await page.locator(id+":enabled").waitFor();
    const [download]=await Promise.all([page.waitForEvent("download"),page.locator(id).click()]);
    await download.saveAs(output+"."+extension);
  }
  assert.deepEqual(outbound,[]);
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({variant:variant??"standard",practiceRows:await practice.count()}));
}finally{
  await browser.close();
}
