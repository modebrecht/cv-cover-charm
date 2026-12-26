import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {pathToFileURL} from "node:url";
import {resolve,join} from "node:path";
import {mkdir,readFile} from "node:fs/promises";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
const {PDFDocument,StandardFonts}=createRequire(import.meta.url)("pdf-lib");
const [url,out]=process.argv.slice(2);await mkdir(out,{recursive:true});
async function fixture(name){
 const doc=await PDFDocument.create(),font=await doc.embedFont(StandardFonts.Helvetica);
 doc.addPage().drawText("CONCURRENT "+name,{x:40,y:600,font});
 return {name:name+".pdf",mimeType:"application/pdf",buffer:Buffer.from(await doc.save())};
}
const files=await Promise.all(["A","B","C","D"].map(fixture));
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
const dialog=p=>p.locator("#export-dialog"),manager=p=>p.locator("#pdf-attachment-manager-dialog");
async function open(p){await p.locator("#home-download").click();await p.locator('[data-export-format="pdf-with-attachments"]').click();await dialog(p).waitFor();await p.waitForFunction(()=>!document.querySelector("#pdf-attachments-manage").disabled);}
async function manage(p){if(!await dialog(p).locator("#pdf-attachments").evaluate(e=>e.open))await dialog(p).locator("#pdf-attachments summary").click();await dialog(p).locator("#pdf-attachments-manage").click();await manager(p).waitFor();await p.waitForFunction(()=>!document.querySelector("#pdf-attachments-add").disabled);}
async function add(p,entries,n){await manager(p).locator("#pdf-attachments-input").setInputFiles(entries);await p.waitForFunction(n=>document.querySelectorAll("#pdf-attachments-list li").length===n&&!document.querySelector("#pdf-attachments-add").disabled,n);}
async function closeManager(p){await manager(p).locator("#pdf-attachment-manager-close").click();await manager(p).waitFor({state:"hidden"});await dialog(p).locator("#pdf-attachments-list").waitFor();}
const checked=p=>dialog(p).locator("#pdf-attachments-list input:checked").evaluateAll(es=>es.map(e=>e.getAttribute("aria-label")));
const uncheck=(p,n)=>dialog(p).getByRole("checkbox",{name:n+".pdf anhängen"}).uncheck();
try{
 const context=await browser.newContext({viewport:{width:390,height:844}});
 const p=await context.newPage();await p.goto(url);
 await p.locator("#load").setInputFiles({name:"Test.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(modernQaFixture()))});
 await p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved"&&document.querySelector("#load").files.length===0);
 await open(p);await manage(p);await add(p,files.slice(0,3),3);await closeManager(p);
 const q=await context.newPage();await q.goto(url);await q.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");await open(q);
 assert.equal((await checked(q)).length,3);
 // Both tabs have the same initial view; separate clicks must not undo each other.
 await uncheck(p,"A");await uncheck(q,"B");
 assert.deepEqual(await checked(q),["C.pdf anhängen"]);
 // A manager remains open while the first tab changes the selection again.
 await manage(q);await uncheck(p,"C");await add(q,[files[3]],4);await closeManager(q);
 assert.deepEqual(await checked(q),["D.pdf anhängen"]);
 await q.locator("#export-close").click();await q.reload();await q.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");await open(q);
 assert.deepEqual(await checked(q),["D.pdf anhängen"]);
 const [dl]=await Promise.all([q.waitForEvent("download",{timeout:90000}),dialog(q).locator("#export-submit").click()]);
 const filename=join(out,"concurrent-choice.pdf");await dl.saveAs(filename);
 assert.equal((await PDFDocument.load(await readFile(filename))).getPageCount(),4);
 console.log("PASS: two stale tabs, independent checkbox operations, manager import, reload, actual 4-page PDF.");
}finally{await browser.close();}
