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
 await p.locator("#editor-menu").click();
 const menu=p.locator("#standalone-actions");await menu.waitFor();
 await p.evaluate(()=>window.print=()=>document.body.dataset.printCalled="true");
 await menu.getByRole("button",{name:"Drucken / als PDF speichern"}).click();
 assert.equal(await p.locator("body").getAttribute("data-print-called"),"true");
 await menu.waitFor({state:"hidden"});
 await p.pdf({path:prefix+"-print.pdf",printBackground:true,preferCSSPageSize:true});
 const dl=p.waitForEvent("download",{timeout:90000});
 await p.locator("#browser-pdf").evaluate(e=>e.click());await (await dl).saveAs(prefix+"-direct.pdf");
 assert.deepEqual(errors,[]);assert.deepEqual(outside,[]);
 console.log("PASS tablet action menu print button, actual Chromium Print-to-PDF and direct PDF.");
}finally{await browser.close()}
