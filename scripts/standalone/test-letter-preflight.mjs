import assert from "node:assert/strict";
import {resolve} from "node:path";
import {pathToFileURL} from "node:url";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
import {savedDossier,waitForPersisted} from "./persisted-dossier.mjs";
const [url]=process.argv.slice(2);
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
try{
 const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true});
 const f=modernQaFixture();
 const body=Array.from({length:140},(_,i)=>"Absatz "+(i+1)+": Ich interessiere mich für Informatik und arbeite konzentriert.").join("\n\n");
 Object.assign(f.letter.data,{bodyMode:"unified-v1",text:body,richTextHtml:"",anrede:"",gruss:"",unterschrift:"",datum:""});
 await p.goto(url);await p.locator("#load").setInputFiles({name:"long.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});
 await waitForPersisted(p,j=>j?.letter.data.text===body);await p.locator('[data-open-part="letter"]').click();
 await p.locator("#letter-form-page-error").waitFor({state:"visible",timeout:15000});
 assert.match(await p.locator("#letter-form-page-error").innerText(),/A4-Seite|fünf Seiten/);
 assert.match(await p.locator("#letter-form-readiness").innerText(),/Datum/);
 assert.match(await p.locator("#letter-text").innerText(),/Absatz 140/);
 assert.equal((await savedDossier(p)).letter.data.text,body);
 // Export fails explicitly rather than producing a truncated PDF.
 await p.locator("#editor-download").click();await p.locator("#export-part").click();await p.locator('[data-export-format="pdf"]').click();
 const downloads=[];p.on("download",d=>downloads.push(d));
 await p.locator("#export-submit").click();await p.locator("#export-dialog [role=alert]").waitFor({state:"visible",timeout:20000});
 assert.equal(downloads.length,0);assert.match(await p.locator("#export-dialog [role=alert]").innerText(),/A4-Seite|fünf Seiten/);
 assert.equal((await savedDossier(p)).letter.data.text,body);console.log("PASS long letter retained, error visible in form and export.");
}finally{await browser.close();}
