import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve} from "node:path";
import {modernQaFixture} from "./modern-qa-fixture.mjs";

const [url]=process.argv.slice(2);
if (!url?.endsWith("/")) throw Error("Pass the local package URL.");
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE
  ? pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href : "playwright");
const browser=await chromium.launch(process.env.CHROMIUM_BIN?{executablePath:process.env.CHROMIUM_BIN}:{});
try {
  const p=await browser.newPage({viewport:{width:390,height:920}});
  const errors=[];
  p.on("pageerror",e=>errors.push(e.message));
  await p.goto(url);
  for(const [mode,count] of [["standard",1],["long",2],["standard",1]]) {
    await p.locator("#load").setInputFiles({name:"fixture.json",mimeType:"application/json",
      buffer:Buffer.from(JSON.stringify(modernQaFixture(mode)))});
    await p.waitForFunction(n=>{
      const pages=[...document.querySelectorAll('#preview [data-document="cv"]')];
      return pages.length===n&&pages.every(x=>x.dataset.cvPagination==="ready");
    },count,{timeout:15000});
    assert.equal(await p.locator('#preview [data-document="cv"] [data-cv-story="main"]').count(),count);
    if (mode==="long") assert.match(await p.locator('#preview [data-document="cv"]').last().innerText(),/Praxisstation 12/);
    console.log(mode,count,"authored Modern pages");
  }
  assert.deepEqual(errors,[]);
} finally {await browser.close();}
