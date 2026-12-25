import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve} from "node:path";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
const [url]=process.argv.slice(2),{chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const b=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
try{
 const p=await b.newPage({viewport:{width:1280,height:850}});
 p.setDefaultTimeout(20000);
 const f=modernQaFixture();
 const field={id:"custom-overflow",kind:"text",label:"Überlauf",text:"SICHTBARER TESTTEXT\n".repeat(9)};
 f.cover.customs=[field];f.cover.layout={modern:{[field.id]:{x:20,y:278,w:70,size:16,color:"#142135"}}};
 await p.goto(url);await p.locator("#load").setInputFiles({name:"fixture.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});
 await p.waitForFunction(()=>!document.querySelector("#native-docx").disabled);
 await p.locator("#home-download").click();
 const dialog=p.locator("#export-dialog");
 // Wait for the asynchronous check before toggling its details: the app
 // itself expands the panel when the check finishes.
 const blocked=dialog.locator('#export-check-items [data-severity="blocked"]').filter({hasText:/ausserhalb|abgeschnitten|passt nicht/}).first();
 await blocked.waitFor({state:"attached"});
 assert.match(await dialog.locator('[data-export-note="pdf"]').textContent(),/ausserhalb|abgeschnitten|passt nicht/);
 if(!await dialog.locator(".export-check").evaluate(e=>e.open))await dialog.locator(".export-check summary").click();
 await blocked.waitFor();
 assert.equal(await dialog.locator("#export-submit").isDisabled(),true);
 assert.equal(await dialog.locator("#export-print").isDisabled(),true);
 assert.equal(await dialog.locator("#export-save-draft").isEnabled(),true);
 await dialog.locator('[data-export-format="docx"]').click();
 await dialog.locator('#export-check-items [data-severity="blocked"]').filter({hasText:/Word.*(ausserhalb|abgeschnitten|passt nicht)/}).waitFor();
 assert.equal(await dialog.locator("#export-submit").isDisabled(),true);
 console.log("PASS: physical off-paper text blocks PDF, Word and printing before download, JSON can be saved");
}finally{await b.close();}
