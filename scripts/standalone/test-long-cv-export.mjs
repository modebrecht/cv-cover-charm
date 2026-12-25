import assert from "node:assert/strict";
import {resolve,join} from "node:path";
import {pathToFileURL} from "node:url";
import {mkdir,writeFile} from "node:fs/promises";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
import {savedDossier,waitForPersisted} from "./persisted-dossier.mjs";
const [url,out]=process.argv.slice(2);
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
await mkdir(out,{recursive:true});
try{
 const p=await browser.newPage({viewport:{width:1280,height:900}});
 const f=modernQaFixture();const seed=f.cv.data.erfahrung[0];
 f.cv.data.erfahrung=Array.from({length:100},(_,i)=>({...seed,id:"qa-long-"+(i+1),titel:"Praxisstation "+(i+1)}));
 await p.goto(url);await p.locator("#load").setInputFiles({name:"long.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});
 await waitForPersisted(p,j=>j?.cv.data.erfahrung.length===100);await p.locator('[data-open-part="cv"]').click();
 await p.waitForFunction(()=>{const pages=[...document.querySelectorAll('#preview [data-document="cv"]')];return pages.length>5&&pages.every(x=>x.dataset.cvPagination==="ready");},undefined,{timeout:30000});
 const pages=await p.locator('#preview [data-document="cv"]').count();console.log("CV pages:",pages);
 assert.equal((await savedDossier(p)).cv.data.erfahrung.length,100);
 for(const fmt of ["pdf","docx"]){
  await p.locator("#editor-download").click();await p.locator("#export-part").click();await p.locator('[data-export-format="'+fmt+'"]').click();
  try{await p.waitForFunction(()=>!document.querySelector("#export-submit").disabled,undefined,{timeout:30000});}catch(e){console.log(await p.locator("#export-check-items").textContent());throw e;}
  const dl=p.waitForEvent("download",{timeout:120000});await p.locator("#export-submit").click();await(await dl).saveAs(join(out,"cv."+fmt));await p.locator("#export-dialog").waitFor({state:"hidden"});
 }
 await writeFile(join(out,"result.json"),JSON.stringify({pages,entries:100}));console.log("PASS long CV PDF and DOCX",pages);
}finally{await browser.close();}
