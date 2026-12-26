import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {pathToFileURL} from "node:url";
import {resolve,join} from "node:path";
import {mkdir,readFile} from "node:fs/promises";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
const {PDFDocument,StandardFonts}=createRequire(import.meta.url)("pdf-lib");
const [url,out]=process.argv.slice(2);await mkdir(out,{recursive:true});
async function fixture(name,words){const pdf=await PDFDocument.create();const font=await pdf.embedFont(StandardFonts.Helvetica);pdf.addPage().drawText(words,{x:20,y:600,font});return {name,mimeType:"application/pdf",buffer:Buffer.from(await pdf.save())};}
const shared=await fixture("Zeugnis.pdf","SHARED TEST ZEUGNIS"),a=await fixture("Schnupperbericht Firma A.pdf","ONLY COMPANY A REPORT"),b=await fixture("Schnupperbericht Firma B.pdf","ONLY COMPANY B REPORT");
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
try{
 const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true});await p.goto(url);
 const importDossier=async name=>{const f=modernQaFixture();f.cover.data.lehrbetrieb=name;await p.locator("#load").setInputFiles({name:name+".json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});await p.waitForFunction(()=>document.querySelector("#load").files.length===0&&!document.querySelector("#native-docx").disabled);};
 const dialog=p.locator("#export-dialog"),manager=p.locator("#pdf-attachment-manager-dialog");
 const open=async()=>{await p.locator("#home-download").click();await p.locator('[data-export-format="pdf-with-attachments"]').click();await dialog.waitFor();await p.waitForFunction(()=>!document.querySelector("#pdf-attachments-manage").disabled);};
 const checked=()=>dialog.locator("#pdf-attachments-list input:checked").evaluateAll(es=>es.map(e=>e.getAttribute("aria-label")));
 const download=async name=>{const [d]=await Promise.all([p.waitForEvent("download",{timeout:90000}),dialog.locator("#export-submit").click()]);await d.saveAs(join(out,name+".pdf"));await dialog.waitFor({state:"hidden"});assert.equal((await PDFDocument.load(await readFile(join(out,name+".pdf")))).getPageCount(),5);};
 await importDossier("Firma A");await open();if(!await dialog.locator("#pdf-attachments").evaluate(e=>e.open))await dialog.locator("#pdf-attachments summary").click();await dialog.locator("#pdf-attachments-manage").click();await manager.waitFor();
 await p.waitForFunction(()=>!document.querySelector("#pdf-attachments-add").disabled);
 await manager.locator("#pdf-attachments-input").setInputFiles([shared,a,b]);await p.waitForFunction(()=>document.querySelectorAll("#pdf-attachments-list li").length===3&&!document.querySelector("#pdf-attachments-add").disabled);
 await manager.locator("#pdf-attachment-manager-close").click();await manager.waitFor({state:"hidden"});
 await p.waitForFunction(()=>document.querySelectorAll("#export-dialog #pdf-attachments-list input:checked").length===3);
 assert.equal((await checked()).length,3);await dialog.getByRole("checkbox",{name:"Schnupperbericht Firma B.pdf anhängen",exact:true}).uncheck();
 await download("firmaA");await p.reload();await open();
 assert.deepEqual(await checked(),["Zeugnis.pdf anhängen","Schnupperbericht Firma A.pdf anhängen"]);await dialog.locator("#export-close").click();await dialog.waitFor({state:"hidden"});
 await importDossier("Firma B");await open();assert.equal((await checked()).length,3);await dialog.getByRole("checkbox",{name:"Schnupperbericht Firma A.pdf anhängen",exact:true}).uncheck();
 await download("firmaB");await open();assert.deepEqual(await checked(),["Zeugnis.pdf anhängen","Schnupperbericht Firma B.pdf anhängen"]);await dialog.locator("#export-close").click();await dialog.waitFor({state:"hidden"});
 await p.locator("#home-library").click();const library=p.locator("#dossier-library-dialog");await library.locator(".library-row").filter({hasText:"Firma A"}).locator(".library-open").click();await library.waitFor({state:"hidden"});
 await p.locator("#editor-home").click();await open();assert.deepEqual(await checked(),["Zeugnis.pdf anhängen","Schnupperbericht Firma A.pdf anhängen"]);
 await download("firmaA-reopened");
 console.log("PASS: default all for each new dossier, explicit exclusions retained across reload and switches, distinct employer PDFs exported.");
}finally{await browser.close();}
