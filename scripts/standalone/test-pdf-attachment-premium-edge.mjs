import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {pathToFileURL} from "node:url";
import {resolve,join} from "node:path";
import {mkdir,readFile} from "node:fs/promises";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
const {PDFDocument,StandardFonts}=createRequire(import.meta.url)("pdf-lib");
const [url,out]=process.argv.slice(2); await mkdir(out,{recursive:true});
async function fixture(name,words){const doc=await PDFDocument.create();const font=await doc.embedFont(StandardFonts.Helvetica);doc.addPage().drawText(words,{x:20,y:600,font});return {name,mimeType:"application/pdf",buffer:Buffer.from(await doc.save())};}
const a=await fixture("Zeugnis.pdf","PREMIUM SHARED TEST"),b=await fixture("Bericht A.pdf","PREMIUM EXCLUDED TEST"),c=await fixture("Bericht B.pdf","PREMIUM NEW TEST");
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
try{
 const context=await browser.newContext({viewport:{width:320,height:740},hasTouch:true});
 const p=await context.newPage();await p.goto(url);
 const f=modernQaFixture();await p.locator("#load").setInputFiles({name:"test.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});
 await p.waitForFunction(()=>document.querySelector("#load").files.length===0&&!document.querySelector("#native-docx").disabled);
 const d=p.locator("#export-dialog"),m=p.locator("#pdf-attachment-manager-dialog");
 async function waitManager(page,n){await page.waitForFunction(n=>document.querySelectorAll("#pdf-attachments-list li").length===n&&!document.querySelector("#pdf-attachments-add").disabled,n);}
 async function open(){await p.locator("#home-download").click();await p.locator('[data-export-format="pdf-with-attachments"]').click();await d.waitFor();await p.waitForFunction(()=>!document.querySelector("#pdf-attachments-manage").disabled);}
 async function manager(){if(!await d.locator("#pdf-attachments").evaluate(e=>e.open))await d.locator("#pdf-attachments summary").click();await d.locator("#pdf-attachments-manage").click();await m.waitFor();await p.waitForFunction(()=>!document.querySelector("#pdf-attachments-add").disabled);}
 async function closeManager(){await m.locator("#pdf-attachment-manager-close").click();await m.waitFor({state:"hidden"});await d.locator("#pdf-attachments-list").waitFor();}
 async function add(files,n){await m.locator("#pdf-attachments-input").setInputFiles(files);await waitManager(p,n);}
 const checked=()=>d.locator("#pdf-attachments-list input:checked").evaluateAll(es=>es.map(e=>e.getAttribute("aria-label")));
 await open();await manager();await add([a,b],2);
 assert.match(await m.locator("#pdf-attachments-collection-info").innerText(),/2 Beilagen · 2 Seiten · .* KB/);
 await m.getByRole("button",{name:"Zeugnis.pdf aus Sammlung entfernen",exact:true}).click();
 assert.match(await m.locator(".pdf-attachment-confirm").innerText(),/allen Dossiers/);
 assert.equal(await p.evaluate(()=>document.activeElement.getAttribute("aria-label")),"Entfernen abbrechen");
 await m.getByRole("button",{name:"Entfernen abbrechen"}).click();
 assert.equal(await p.evaluate(()=>document.activeElement.getAttribute("aria-label")),"Zeugnis.pdf aus Sammlung entfernen");
 await p.screenshot({path:join(out,"manager-320.png")});await closeManager();
 await d.getByRole("checkbox",{name:"Bericht A.pdf anhängen"}).uncheck();
 await manager();await add([b],2);assert.match(await m.locator("#pdf-attachments-status").innerText(),/bereits in deiner Sammlung/);
 await closeManager();assert.deepEqual(await checked(),["Zeugnis.pdf anhängen"]);
 // Add a new file from a different tab while the first export screen is open.
 const second=await context.newPage();await second.goto(url);await second.waitForFunction(()=>!document.querySelector("#home-library").disabled);
 await second.locator("#home-library").click();await second.locator("#library-attachments").click();
 await waitManager(second,2);await second.locator("#pdf-attachments-input").setInputFiles(c);await waitManager(second,3);
 await second.locator("#pdf-attachment-manager-close").click();await second.close();
 let downloads=0;p.on("download",()=>downloads++);
 await d.locator("#export-submit").click();
 await p.waitForFunction(()=>document.querySelector("#pdf-attachments-status").textContent.includes("anderen Fenster geändert")&&!document.querySelector("#export-submit").disabled);
 assert.equal(downloads,0);assert.deepEqual(await checked(),["Zeugnis.pdf anhängen","Bericht B.pdf anhängen"]);
 await p.screenshot({path:join(out,"selection-320.png")});
 assert.ok(await d.evaluate(e=>e.scrollWidth<=e.clientWidth+1));
 const [dl]=await Promise.all([p.waitForEvent("download",{timeout:90000}),d.locator("#export-submit").click()]);
 await dl.saveAs(join(out,"confirmed.pdf"));assert.equal((await PDFDocument.load(await readFile(join(out,"confirmed.pdf")))).getPageCount(),5);
 await d.waitFor({state:"hidden"});
 // Ensure the selection is still the same after reload.
 await p.reload();await open();assert.deepEqual(await checked(),["Zeugnis.pdf anhängen","Bericht B.pdf anhängen"]);
 console.log("PASS: 320px, file-size summary, safe delete focus, duplicate exclusion preserved, stale export reviewed, 5-page PDF and reload.");
}finally{await browser.close();}
