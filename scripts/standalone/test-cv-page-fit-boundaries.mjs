import assert from "node:assert/strict";import {pathToFileURL} from "node:url";import {resolve,join} from "node:path";import {mkdir,writeFile} from "node:fs/promises";import {modernQaFixture} from "./modern-qa-fixture.mjs";import {citrusQaFixture} from "./citrus-qa-fixture.mjs";import {savedDossier} from "./persisted-dossier.mjs";
const [url,out]=process.argv.slice(2),{chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href),b=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});await mkdir(out,{recursive:true});
try{
for(const [name,fn,n,expected] of [["modern",modernQaFixture,9,1],["modern",modernQaFixture,10,1],["modern",modernQaFixture,11,2],["citrus",citrusQaFixture,5,1],["citrus",citrusQaFixture,6,2]]){
 const p=await b.newPage({viewport:{width:1280,height:850}}),f=fn(),row=f.cv.data.erfahrung[0];
 f.cv.data.erfahrung=Array.from({length:n},(_,i)=>({...row,id:"test-"+i,titel:"Praxisstation "+i}));
 await p.goto(url);await p.locator("#load").setInputFiles({name:"qa.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});
 await p.waitForFunction(()=>!document.querySelector("#native-docx").disabled&&[...document.querySelectorAll('#preview > [data-document="cv"]')].every(e=>e.dataset.cvPagination==="ready"));
 const old=await p.locator('#preview > [data-document="cv"]').count();assert.equal(old,2);const before=await savedDossier(p);
 await p.locator('[data-open-part="cv"]').click();await p.locator("#editor-menu").click();await p.locator("[data-cv-fit=one]").click();await p.waitForFunction(()=>!document.querySelector("[data-cv-fit]").disabled&&document.body.dataset.dossierSaveState==="saved",{},{timeout:60000});
 const count=await p.locator('#preview > [data-document="cv"]').count(),after=await savedDossier(p);
 assert.equal(count,expected);assert.deepEqual(after.cv.data.erfahrung,before.cv.data.erfahrung);if(expected===2)assert.deepEqual(after.cv,before.cv);else assert.ok(after.cv.design.bodyScale>=.82&&after.cv.design.bodyScale<1);console.log(name,n,"old",old,"new",count,"scale",after.cv.design.bodyScale, "status",await p.locator("#status").textContent());
 if(count===1){for(const fmt of ["pdf","docx"]){await p.locator("#editor-download").click();await p.locator("#export-part").click();await p.locator('[data-export-format="'+fmt+'"]').click();const dl=p.waitForEvent("download",{timeout:90000});await p.locator("#export-submit").click();await(await dl).saveAs(join(out,name+"-"+n+"."+fmt));await p.locator("#export-dialog").waitFor({state:"hidden"});}await writeFile(join(out,name+"-"+n+".json"),JSON.stringify(after));}
 await p.close();
}
}finally{await b.close()}
