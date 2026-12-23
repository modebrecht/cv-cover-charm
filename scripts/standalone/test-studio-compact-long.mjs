/** Smoke the actual static package on mobile with both Studio templates.
 * Fixture files are the canonical generated standard QA dossiers. */
import assert from "node:assert/strict";
import {readFile,mkdir} from "node:fs/promises";
import {join,resolve} from "node:path";
import {pathToFileURL} from "node:url";
const [url,fixtureRoot,out]=process.argv.slice(2);
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
try {
  for (const template of ["studio2","studio3"]) {
    const f=JSON.parse(await readFile(join(fixtureRoot,template,"fixture.json"),"utf8"));
    const entry=f.cv.data.erfahrung[0];
    f.cv.data.erfahrung=Array.from({length:14},(_,i)=>({...entry,id:"long"+i,titel:"Praxisstation "+String(i+1).padStart(2,"0")}));
    const p=await browser.newPage({viewport:{width:390,height:900}});
    const errors=[],external=[];
    p.on("pageerror",e=>errors.push(e.message));
    p.on("console",m=>{if(m.type()==="error")errors.push(m.text())});
    p.on("request",r=>{if(!r.url().startsWith(url)&&!/^(blob|data):/.test(r.url()))external.push(r.url())});
    await p.goto(url);
    await p.locator("#load").setInputFiles({name:"fixture.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});
    await p.waitForFunction(()=>!document.querySelector("#browser-pdf").disabled &&
      !document.querySelector("#native-docx").disabled &&
      document.querySelector("#preview").textContent.includes("Praxisstation 14") &&
      [...document.querySelectorAll('#preview [data-document="cv"]')].every(x=>x.dataset.cvPagination==="ready"));
    const count=await p.locator("#preview [data-document]").count();
    const dir=join(out,template);await mkdir(dir,{recursive:true});
    for (const [selector,ext] of [["#browser-pdf","pdf"],["#native-docx","docx"]]) {
      const pending=p.waitForEvent("download",{timeout:90000});
      await p.locator(selector).evaluate(e=>e.click());
      await (await pending).saveAs(join(dir,"dossier."+ext));
    }
    assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
    console.log(JSON.stringify({template,pages:count,errors,external}));
    await p.close();
  }
} finally {await browser.close()}
