/** Tablet viewport smoke, not a real iPadOS/Safari hardware certification. */
import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve} from "node:path";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
const [url,prefix]=process.argv.slice(2);
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
try {
 const p=await browser.newPage({viewport:{width:820,height:1180},isMobile:true,hasTouch:true});
 const errors=[],outside=[];
 p.on("pageerror",e=>errors.push(e.message));p.on("request",r=>{if(!r.url().startsWith(url)&&!/^(data|blob):/.test(r.url()))outside.push(r.url())});
 const f=modernQaFixture(),entry=f.cv.data.erfahrung[0];
 f.cv.data.erfahrung=Array.from({length:14},(_,i)=>({...entry,id:"test"+i,titel:"Praxisstation "+String(i+1).padStart(2,"0")}));
 await p.goto(url);await p.locator("#load").setInputFiles({name:"fixture.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});
 await p.waitForFunction(()=>!document.querySelector("#browser-pdf").disabled &&
   [...document.querySelectorAll('#preview [data-document="cv"]')].every(x=>x.dataset.cvPagination==="ready"));
 await p.locator('[data-open-part="cv"]').click();
 // The print fallback now lives in the download dialog, not the editor menu.
 await p.locator("#editor-download").click();
 const modal=p.locator("#export-dialog");await modal.waitFor();
 await modal.locator("#export-all").click();
 const check=modal.locator(".export-check");
 if(!await check.evaluate(e=>e.open))await check.locator("summary").click();
 await p.waitForFunction(()=>!document.querySelector("#export-print").disabled);
 await p.evaluate(()=>window.print=()=>document.body.dataset.printCalled="true");
 await modal.locator("#export-print").click();
 await p.waitForFunction(()=>document.body.dataset.printCalled==="true");
 await modal.waitFor({state:"hidden"});
 await p.pdf({path:prefix+"-print.pdf",printBackground:true,preferCSSPageSize:true});
 await p.locator("#editor-download").click();
 await modal.locator("#export-all").click();
 await modal.locator('[data-export-format="pdf"]').click();
 await p.waitForFunction(()=>!document.querySelector("#export-submit").disabled);
 const dl=p.waitForEvent("download",{timeout:90000});
 await modal.locator("#export-submit").click();await (await dl).saveAs(prefix+"-direct.pdf");
 assert.deepEqual(errors,[]);assert.deepEqual(outside,[]);
 console.log("PASS tablet download dialog print fallback, actual Chromium Print-to-PDF and direct PDF.");
}finally{await browser.close()}
