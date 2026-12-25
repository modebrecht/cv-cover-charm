import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve,join} from "node:path";
import {mkdir} from "node:fs/promises";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
import {savedDossier,waitForPersisted} from "./persisted-dossier.mjs";
const [url,out]=process.argv.slice(2);
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href),browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
await mkdir(out,{recursive:true});
try{
 const p=await browser.newPage({viewport:{width:1280,height:900}});
 const f=modernQaFixture();
 f.cv.data.person.foto=await p.evaluate(()=>{const c=document.createElement("canvas");c.width=80;c.height=120;const x=c.getContext("2d");x.fillStyle="#dc2218";x.fillRect(0,0,80,120);return c.toDataURL()});
 f.cv.portableState.photoPlacement={mode:"frei",xMm:90,yMm:40,widthMm:28,page:2,frameColor:null};
 // Stored first-page CV with a portrait left on the now-removed former page 2.
 await p.goto(url);await p.locator("#load").setInputFiles({name:"missing-page.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});
 await waitForPersisted(p,j=>j?.cv.portableState.photoPlacement?.page===2);
 await p.locator('[data-open-part="cv"]').click();await p.locator("#editor-download").click();await p.locator("#export-part").click();
 await p.waitForFunction(()=>document.querySelector("#export-check-items").textContent.includes("Fotoseite ist nicht mehr vorhanden")&&document.querySelector('[data-export-format="pdf"]').disabled);
 assert.match(await p.locator("#export-check-items").textContent(),/Fotoposition zurück/);
 assert.equal(await p.locator("#export-print").isDisabled(),true);
 if(await p.locator('[data-export-format="docx"]').isEnabled())await p.locator('[data-export-format="docx"]').click();
 await p.waitForFunction(()=>document.querySelector('[data-export-format="docx"]').disabled);
 assert.equal((await savedDossier(p)).cv.data.person.foto,f.cv.data.person.foto);
 await p.locator("#export-close").click();
 if(await p.locator("#editor-form-toggle").getAttribute("aria-expanded")==="false")await p.locator("#editor-form-toggle").click();
 const group=p.locator("#cv-photo").locator("xpath=ancestor::details[1]");if(await group.count()&&!await group.evaluate(e=>e.open))await group.locator("summary").click();
 await p.locator("#cv-photo-position-reset").click();await waitForPersisted(p,j=>j?.cv.portableState.photoPlacement?.mode==="auto");
 for(const fmt of ["pdf","docx"]){
  await p.locator("#editor-download").click();await p.locator("#export-part").click();await p.locator('[data-export-format="'+fmt+'"]').click();
  await p.waitForFunction(()=>!document.querySelector("#export-submit").disabled);
  const dl=p.waitForEvent("download",{timeout:60000});await p.locator("#export-submit").click();await(await dl).saveAs(join(out,"recovered."+fmt));await p.locator("#export-dialog").waitFor({state:"hidden"});
 }
 console.log("PASS missing portrait page corrected, both formats restored");
 await p.close();
 // Real browser module-loading error: do not expose a TypeError or suggest
 // printing when PDF preparation failed. Word and JSON recovery stay usable.
 const q=await browser.newPage({viewport:{width:390,height:844},hasTouch:true});
 await q.route("**/browser-pdf.mjs",route=>route.abort());
 await q.goto(url);const normal=modernQaFixture();await q.locator("#load").setInputFiles({name:"normal.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(normal))});await q.locator("#home-download").click();
 await q.waitForFunction(()=>document.querySelector('[data-export-format="pdf"]').disabled&&document.querySelector('[data-export-note="pdf"]').textContent.includes("PDF konnte nicht erstellt werden"));
 const msg=await q.locator('[data-export-note="pdf"]').textContent();
 assert.match(msg,/Eingaben bleiben/);assert.doesNotMatch(msg,/Failed|TypeError|Drucken/);
 assert.equal(await q.locator("#export-print").isDisabled(),true);
 await q.locator('[data-export-format="docx"]').click();await q.waitForFunction(()=>!document.querySelector("#export-submit").disabled);
 const pending=q.waitForEvent("download");await q.locator("#export-submit").click();await(await pending).saveAs(join(out,"pdf-error-word.docx"));
 await q.locator("#export-dialog").waitFor({state:"hidden"});
 await q.locator("#home-download").click();const backup=q.waitForEvent("download");await q.locator("#export-save-draft").click();const backupFile=await backup;assert.equal(backupFile.suggestedFilename(),"cvcc-dossier.json");await backupFile.saveAs(join(out,"pdf-error-backup.json"));
 const state=await savedDossier(q);assert.equal(state.cv.data.person.vorname,normal.cv.data.person.vorname);
 console.log("PASS PDF loading failure, clear message, Word and dossier recovery");
 await q.close();
 // PDF preparation fails and Word needs compatible styling. Word still downloads.
 const r=await browser.newPage({viewport:{width:1280,height:900}});
 await r.route("**/browser-pdf.mjs",route=>route.abort());
 const dual=modernQaFixture(),field={id:"custom-unsupported",kind:"text",label:"Prüfelement",text:"HINTERGRUNDTEXT"};
 dual.cover.customs=[field];dual.cover.layout={modern:{[field.id]:{x:120,y:205,w:70,size:12,color:"#142135",layer:"back"}}};
 await r.goto(url);await r.locator("#load").setInputFiles({name:"both.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(dual))});
 await r.locator("#home-download").click();await r.waitForFunction(()=>document.querySelector('[data-export-note="pdf"]').textContent.includes("PDF konnte nicht erstellt werden"));
 await r.locator('[data-export-format="docx"]').click();await r.waitForFunction(()=>!document.querySelector("#export-submit").disabled);
 assert.doesNotMatch(await r.locator('[data-export-note="docx"]').textContent(),/oder PDF|PDF bleibt verfügbar/);
 assert.equal(await r.locator("#export-save-draft").isEnabled(),true);
 const recovered=r.waitForEvent("download");await r.locator("#export-submit").click();await(await recovered).saveAs(join(out,"pdf-error-compatible-word.docx"));
 console.log("PASS PDF blocked and Word compatibility download");await r.close();
}finally{await browser.close();}
