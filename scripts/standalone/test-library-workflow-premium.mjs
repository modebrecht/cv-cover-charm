import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {pathToFileURL} from "node:url";
import {resolve,join} from "node:path";
import {mkdir,readFile} from "node:fs/promises";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
const {PDFDocument,StandardFonts}=createRequire(import.meta.url)("pdf-lib");
const [url,out]=process.argv.slice(2);await mkdir(out,{recursive:true});
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
async function pdf(name,words){const doc=await PDFDocument.create();const font=await doc.embedFont(StandardFonts.Helvetica);doc.addPage().drawText(words,{x:20,y:600,font});return {name,mimeType:"application/pdf",buffer:Buffer.from(await doc.save())};}
const a=await pdf("Zeugnis.pdf","ONLY SHARED TEST"),b=await pdf("Bericht.pdf","EXCLUDED PRIVATE TEST");
const fixture=name=>{const f=modernQaFixture();f.cover.data.vorname="Mira";f.cover.data.nachname="Müller";f.cover.data.lehrbetrieb=name;return f;};
const json=(name,project)=>({name:name+".json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(project))});
const state=p=>p.evaluate(async()=>{const {openDossierStore}=await import(new URL("./local-dossiers.mjs",location.href));const s=await openDossierStore("cvcc-standalone:v1:"+new URL("./",location.href).pathname);try{return {list:await s.list(),active:(await s.readActive())?.id};}finally{s.close();}});
const save=async(p,control,file)=>{const [d]=await Promise.all([p.waitForEvent("download",{timeout:90000}),control.click()]);await d.saveAs(file);return d.suggestedFilename();};
try{
 const p=await browser.newPage({viewport:{width:320,height:740},hasTouch:true});const errors=[],outside=[];p.on("pageerror",e=>errors.push(e.message));p.on("request",r=>{if(!r.url().startsWith(url)&&!/^(blob|data):/.test(r.url()))outside.push(r.url());});
 await p.goto(url);await p.locator("#load").setInputFiles(["Firma A","Firma B","Bäckerei","Firma D","Firma E"].map(n=>json(n,fixture(n))));
 const l=p.locator("#dossier-library-dialog");await l.waitFor();await l.locator(".library-row").first().waitFor();await p.waitForFunction(()=>document.querySelectorAll(".library-row").length>=5);
 const search=l.locator("#library-search");assert.ok(await search.isVisible());
 await search.fill("backerei");assert.equal(await l.locator(".library-row:visible").count(),1);assert.match(await l.locator(".library-row:visible").innerText(),/Bäckerei/);
 await search.fill("unbekannt");assert.equal(await l.locator(".library-row:visible").count(),0);assert.ok(await l.locator("#library-no-matches").isVisible());
 await l.getByRole("button",{name:"Suche zurücksetzen"}).click();assert.ok(await l.locator(".library-row:visible").count()>=5);
 const s=await state(p);const original=s.list.find(x=>x.title.includes("Firma A"));const originalRow=l.locator('[data-dossier-id="'+original.id+'"]');
 await originalRow.locator(".library-pencil").click();await originalRow.getByRole("button",{name:"Name ändern"}).click();
 await originalRow.getByRole("textbox",{name:"Dossiername"}).fill("Meine Bewerbung – Firma A");
 await originalRow.getByRole("button",{name:"Speichern",exact:true}).click();await originalRow.getByText("Meine Bewerbung – Firma A",{exact:true}).waitFor();
 assert.equal(await p.evaluate(()=>document.activeElement.className),"library-pencil");
 await originalRow.locator(".library-pencil").click();
 await originalRow.locator("select").selectOption("sent");await originalRow.locator("select[data-status=sent]").waitFor();
 await originalRow.locator(".library-pencil").click();
 await search.fill("Versendet");assert.equal(await l.locator(".library-row:visible").count(),1);
 await search.fill("Meine Bewerbung");assert.equal(await l.locator(".library-row:visible").count(),1);
 await p.screenshot({path:join(out,"library-search-320.png")});
 await originalRow.locator(".library-open").click();await l.waitFor({state:"hidden"});
 await p.locator("#editor-home").click();
 const d=p.locator("#export-dialog"),m=p.locator("#pdf-attachment-manager-dialog");
 await p.locator("#home-download").click();await p.locator('[data-export-format="pdf-with-attachments"]').click();await p.waitForFunction(()=>!document.querySelector("#pdf-attachments-manage").disabled);
 if(!await d.locator("#pdf-attachments").evaluate(e=>e.open))await d.locator("#pdf-attachments summary").click();
 await d.locator("#pdf-attachments-manage").click();await p.waitForFunction(()=>!document.querySelector("#pdf-attachments-add").disabled);
 await m.locator("#pdf-attachments-input").setInputFiles([a,b]);await p.waitForFunction(()=>document.querySelectorAll("#pdf-attachments-list li").length===2&&!document.querySelector("#pdf-attachments-add").disabled);
 await m.locator("#pdf-attachment-manager-close").click();await d.getByRole("checkbox",{name:"Bericht.pdf anhängen"}).uncheck();
 // Individual JSON backup preserves the custom title, but no attached PDF.
 const singlePath=join(out,"custom.json"),singleName=await save(p,d.locator("#export-save-draft"),singlePath);assert.equal(singleName,"Meine Bewerbung – Firma A.json");
 const data=JSON.parse(await readFile(singlePath));assert.equal(data.dossierTitle,"Meine Bewerbung – Firma A");assert.equal(data.pdfAttachments,undefined);
 await d.waitFor({state:"hidden"});
 await p.locator("#home-library").click();await l.waitFor();await originalRow.locator(".library-pencil").click();await originalRow.getByRole("button",{name:"Kopie"}).click();
 const copy=l.locator(".library-row").filter({hasText:"Meine Bewerbung – Firma A (Kopie)"});await copy.waitFor();const copied=(await state(p)).list.find(x=>x.title==="Meine Bewerbung – Firma A (Kopie)");
 assert.ok(copied&&copied.id!==original.id);assert.equal(copied.applicationStatus.code,"draft");
 const zip=join(out,"custom.zip");await save(p,l.locator("#library-backup"),zip);
 await l.locator("#library-close").click();
 await p.locator("#home-download").click();await p.locator('[data-export-format="pdf-with-attachments"]').click();await p.waitForFunction(()=>document.querySelectorAll("#export-dialog #pdf-attachments-list input:checked").length===1);
 assert.equal(await d.getByRole("checkbox",{name:"Bericht.pdf anhängen"}).isChecked(),false);
 const final=join(out,"copy.pdf"),filename=await save(p,d.locator("#export-submit"),final);
 assert.equal(filename,"Bewerbungsdossier – Mira Müller – Firma A.pdf");
 assert.equal((await PDFDocument.load(await readFile(final))).getPageCount(),4);await d.waitFor({state:"hidden"});
 // Delete only copied dossier; selection belonging to original remains.
 await p.locator("#home-library").click();await copy.locator(".library-pencil").click();await copy.getByRole("button",{name:"Löschen"}).click();await p.locator("#delete-dossier-confirm").click();await copy.waitFor({state:"hidden"});
 const stored=await p.evaluate(({a,b})=>({original:localStorage.getItem("cvcc-standalone:v1:"+new URL("./",location.href).pathname+":attachment-exclusions:"+a),copy:localStorage.getItem("cvcc-standalone:v1:"+new URL("./",location.href).pathname+":attachment-exclusions:"+b)}),{a:original.id,b:copied.id});
 assert.ok(stored.original);assert.equal(stored.copy,null);
 // Corrupt import from the library does not modify dossiers and a message can be dismissed.
 await p.locator("#load").setInputFiles({name:"broken.json",mimeType:"application/json",buffer:Buffer.from("{")});await l.locator("#library-message").waitFor();await l.locator("#library-status").getByText(/nicht verändert/).waitFor();assert.match(await l.locator("#library-status").innerText(),/nicht verändert/);
 assert.equal(await l.locator("#library-message-close").evaluate(e=>getComputedStyle(e).backgroundColor),"rgb(193, 0, 7)");
 await l.getByRole("button",{name:"Meldung schliessen",exact:true}).click();await l.locator("#library-message").waitFor({state:"hidden"});
 assert.ok(await l.evaluate(e=>e.scrollWidth<=e.clientWidth+1));
 // Reopen both real exports in a new browser context, preserving titles.
 const q=await browser.newPage({viewport:{width:390,height:844}});await q.goto(url);await q.locator("#load").setInputFiles({name:"backup.zip",mimeType:"application/zip",buffer:await readFile(zip)});
 await q.locator("#dossier-library-dialog .library-row").filter({hasText:"Meine Bewerbung – Firma A (Kopie)"}).waitFor();
 assert.ok((await state(q)).list.some(x=>x.title==="Meine Bewerbung – Firma A"));
 await q.locator("#dossier-library-dialog #library-close").click();await q.locator("#load").setInputFiles({name:"single.json",mimeType:"application/json",buffer:await readFile(singlePath)});await q.waitForFunction(()=>!document.querySelector("#native-docx").disabled&&document.querySelector("#load").files.length===0);
 assert.equal((await state(q)).list.filter(x=>x.title==="Meine Bewerbung – Firma A").length,2);
 assert.deepEqual(errors,[]);assert.deepEqual(outside,[]);
 console.log("PASS: 320px search/status/name, custom JSON/ZIP title, copy exclusion, professional PDF filename, delete cleanup, dismiss import error, restored in fresh context.");
}finally{await browser.close();}
