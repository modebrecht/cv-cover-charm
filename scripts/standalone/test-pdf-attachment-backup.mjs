import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {pathToFileURL} from "node:url";
import {resolve,join} from "node:path";
import {mkdir,readFile} from "node:fs/promises";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
import {readAttachmentBackup} from "../../standalone/pdf-attachment-backup.mjs";
const {PDFDocument,StandardFonts}=createRequire(import.meta.url)("pdf-lib");
const [url,out]=process.argv.slice(2);await mkdir(out,{recursive:true});
async function fixture(name,words,n=1){
 const doc=await PDFDocument.create(),font=await doc.embedFont(StandardFonts.Helvetica);
 for(let i=0;i<n;i++)doc.addPage().drawText(words+" "+(i+1),{x:20,y:600,font});
 return {name,mimeType:"application/pdf",buffer:Buffer.from(await doc.save())};
}
const a=await fixture("SCAN001.pdf","ZEUGNIS",2),b=await fixture("Bericht.pdf","SCHNUPPERBERICHT"),c=await fixture("Zeugnis.pdf","WEITERES ZEUGNIS");
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
const project=modernQaFixture(),json={name:"test.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(project))};
async function prepare(p){await p.goto(url);await p.locator("#load").setInputFiles(json);await p.waitForFunction(()=>document.querySelector("#load").files.length===0&&!document.querySelector("#native-docx").disabled);}
async function manage(p){
 await p.locator("#home-library").click();const l=p.locator("#dossier-library-dialog");await l.locator("#library-attachments").click();
 const m=p.locator("#pdf-attachment-manager-dialog");await m.waitFor();await p.waitForFunction(()=>!document.querySelector("#pdf-attachments-add").disabled);
 return {l,m};
}
async function close(p,m,l){await m.locator("#pdf-attachment-manager-close").click();await m.waitFor({state:"hidden"});await l.locator("#library-close").click();}
try{
 const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true});
 await prepare(p);const {l,m}=await manage(p);
 await m.locator("#pdf-attachments-input").setInputFiles([a,b,c]);
 await p.waitForFunction(()=>document.querySelectorAll("#pdf-attachments-list li").length===3&&!document.querySelector("#pdf-attachments-add").disabled);
 await m.getByRole("button",{name:"SCAN001.pdf umbenennen"}).click();await m.getByRole("textbox",{name:"Name der Beilage"}).fill("Zeugnis.pdf");
 await m.getByRole("button",{name:"Beilage umbenennen speichern"}).click();
 await p.waitForFunction(()=>document.querySelector("#pdf-attachments-list li strong").textContent==="Zeugnis.pdf"&&!document.querySelector("#pdf-attachments-add").disabled);
 await m.getByRole("button",{name:"Bericht.pdf nach oben"}).click();
 await p.waitForFunction(()=>document.querySelector("#pdf-attachments-list li strong").textContent==="Bericht.pdf"&&!document.querySelector("#pdf-attachments-add").disabled);
 const single=p.waitForEvent("download");await m.getByRole("button",{name:"Bericht.pdf einzeln sichern"}).click();const sd=await single;
 await sd.saveAs(join(out,"original.pdf"));assert.equal(sd.suggestedFilename(),"Bericht.pdf");assert.deepEqual(await readFile(join(out,"original.pdf")),b.buffer);
 const backup=p.waitForEvent("download");await m.getByRole("button",{name:"Alle Beilagen als ZIP-Archiv herunterladen"}).click();const bd=await backup;
 const backupPath=join(out,"Beilagen.zip");await bd.saveAs(backupPath);
 const backupBytes=await readFile(backupPath),decoded=await readAttachmentBackup(new File([backupBytes],bd.suggestedFilename()));
 assert.deepEqual(decoded.map(x=>x.name),["Bericht.pdf","Zeugnis.pdf","Zeugnis.pdf"]);
 for(const [i,source] of [b,a,c].entries())assert.deepEqual(Buffer.from(await decoded[i].arrayBuffer()),source.buffer);
 await p.screenshot({path:join(out,"backup-manager.png")});await close(p,m,l);
 // Restore both real archives in a fresh browser context, not merely a reload.
 await p.locator("#home-library").click();const dossierLibrary=p.locator("#dossier-library-dialog");
 const dossierDl=p.waitForEvent("download");await dossierLibrary.getByRole("button",{name:"Alle Dossiers sichern",exact:true}).click();
 const dossierFile=join(out,"Dossiers.zip");await(await dossierDl).saveAs(dossierFile);await dossierLibrary.locator("#library-close").click();
 const restoredContext=await browser.newContext({viewport:{width:390,height:844},hasTouch:true});const q=await restoredContext.newPage();await q.goto(url);
 await q.locator("#load").setInputFiles({name:"Dossiers.zip",mimeType:"application/zip",buffer:await readFile(dossierFile)});
 const ql=q.locator("#dossier-library-dialog");await ql.locator(".library-row").first().waitFor();
 await ql.locator("#library-attachments").click();const qm=q.locator("#pdf-attachment-manager-dialog");await qm.waitFor();await q.waitForFunction(()=>!document.querySelector("#pdf-attachments-add").disabled);
 const bad=Buffer.from("not a zip");
 await qm.locator("#pdf-attachments-input").setInputFiles([{name:"kaputt.zip",mimeType:"application/zip",buffer:bad},{name:"Beilagen.zip",mimeType:"application/zip",buffer:backupBytes}]);
 await q.waitForFunction(()=>document.querySelectorAll("#pdf-attachments-list li").length===3&&!document.querySelector("#pdf-attachments-add").disabled);
 assert.match(await qm.locator("#pdf-attachments-status").innerText(),/kaputt.zip.*beschädigt/);
 assert.deepEqual(await qm.locator(".pdf-attachment-file strong").allTextContents(),["Bericht.pdf","Zeugnis.pdf","Zeugnis.pdf"]);
 await qm.getByRole("button",{name:"Beilagenhinweise schliessen"}).click();await close(q,qm,ql);
 await q.locator("#home-download").click();await q.locator('[data-export-format="pdf-with-attachments"]').click();const dialog=q.locator("#export-dialog");
 await q.waitForFunction(()=>document.querySelectorAll("#pdf-attachments-list input:checked").length===3);
 assert.equal(await dialog.locator("#pdf-attachments-summary").innerText(),"3 von 3 Beilagen · 4 Seiten");
 await dialog.getByRole("button",{name:"Alle abwählen",exact:true}).click();
 assert.equal(await dialog.locator("#pdf-attachments-list input:checked").count(),0);
 assert.equal(await dialog.locator("#export-submit").innerText(),"PDF herunterladen");
 await dialog.getByRole("button",{name:"Alle auswählen",exact:true}).click();
 assert.equal(await dialog.locator("#pdf-attachments-list input:checked").count(),3);
 await q.screenshot({path:join(out,"backup-selection.png")});
 const dl=q.waitForEvent("download",{timeout:90000});await dialog.locator("#export-submit").click();await(await dl).saveAs(join(out,"restored-dossier.pdf"));
 const merged=await PDFDocument.load(await readFile(join(out,"restored-dossier.pdf")));assert.equal(merged.getPageCount(),7);
 await dialog.waitFor({state:"hidden"});await q.locator("#home-download").click();await q.locator('[data-export-format="pdf-with-attachments"]').click();
 await q.waitForFunction(()=>document.querySelectorAll("#pdf-attachments-list input:checked").length===3);
 const secondTab=await q.context().newPage();await secondTab.goto(url);
 await secondTab.waitForFunction(()=>!document.querySelector("#home-library").disabled);
 const {l:sl,m:sm}=await manage(secondTab);
 await sm.getByRole("button",{name:"Bericht.pdf aus Sammlung entfernen",exact:true}).click();
 await sm.getByRole("button",{name:"Bericht.pdf endgültig aus Sammlung entfernen",exact:true}).click();
 await secondTab.waitForFunction(()=>document.querySelectorAll("#pdf-attachments-list li").length===2&&!document.querySelector("#pdf-attachments-add").disabled);
 await close(secondTab,sm,sl);await secondTab.close();
 await dialog.locator("#pdf-attachments-manage").click();const qm2=q.locator("#pdf-attachment-manager-dialog");await qm2.waitFor();
 await q.waitForFunction(()=>document.querySelectorAll("#pdf-attachments-list li").length===2&&!document.querySelector("#pdf-attachments-add").disabled);
 assert.match(await qm2.locator("#pdf-attachments-status").innerText(),/anderen Fenster entfernt/);
 await qm2.locator("#pdf-attachment-manager-close").click();await qm2.waitFor({state:"hidden"});
 await q.waitForFunction(()=>document.querySelectorAll("#export-dialog #pdf-attachments-list input:checked").length===2);
 assert.equal(await dialog.locator("#pdf-attachments-list input:checked").count(),2);
 console.log("PASS: single original exact bytes; backup order/duplicate names/bytes; both archives restored in a fresh context; corrupted backup isolated; select all/none; 7-page PDF; changed collection in another tab reconciled.");
}finally{await browser.close();}
