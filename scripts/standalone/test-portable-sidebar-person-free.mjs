import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve,join} from "node:path";
import {readFile,mkdir,writeFile} from "node:fs/promises";
import {savedDossier} from "./persisted-dossier.mjs";
const [url,out,widthArg="1280",fixture]=process.argv.slice(2),width=Number(widthArg);
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
await mkdir(out,{recursive:true});
const p=await browser.newPage({viewport:{width,height:900},hasTouch:width===390});
const errors=[];p.on("pageerror",e=>errors.push(e.message));
try{
 const f=JSON.parse(await readFile(fixture??new URL("../../tests/fixtures/standalone-modern-sidebar-masonry.json",import.meta.url),"utf8"));
 await p.goto(url);await p.locator("#load").setInputFiles({name:"qa.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});
 await p.waitForFunction(()=>!document.querySelector("#native-docx").disabled);await p.locator('[data-open-part="cv"]').click();
 if(await p.locator("#editor-form-toggle").getAttribute("aria-expanded")==="false")await p.locator("#editor-form-toggle").click();
 const before=await savedDossier(p),box=p.locator('[data-cv-person-free-controls]');
 await box.getByLabel("Positionierung",{exact:true}).selectOption("free");
 await box.getByLabel("Seite",{exact:true}).selectOption("2");
 const requested={x:75,y:48,widthMm:112,heightMm:80};
 for(const [key,v] of Object.entries(requested)){const n=box.locator('[data-rubric-free-field="'+key+'"]');await n.fill(String(v));await n.press("Tab");}
 await p.waitForFunction(()=>document.querySelector('#preview [data-cv-free-section="person"]')?.dataset.cvFreeBox&&[...document.querySelectorAll('#preview [data-document="cv"]')].every(p=>p.dataset.cvPagination==="ready"));
 const free=p.locator('#preview [data-cv-free-section="person"]'),initial=await free.evaluate(e=>JSON.parse(e.dataset.cvFreeBox));
 assert.ok(Math.abs(initial.x-Math.max(initial.minX,Math.min(initial.maxX,requested.x)))<.2&&Math.abs(initial.y-Math.max(initial.minY,Math.min(initial.maxY,requested.y)))<.2,JSON.stringify(initial));
 assert.equal(await p.locator('#preview [data-document="cv"]').count(),2);
 assert.equal(await p.locator('#preview [data-dossier-field-id="cv.person.name"]').count(),1);
 assert.equal(await p.locator('#preview [data-document="cv"] img[alt="Bewerbungsfoto"]').count(),1);
 for(const fmt of ["pdf","docx"]){
  await p.locator("#editor-download").click();await p.locator("#export-part").click();
  await p.locator('[data-export-format="'+fmt+'"]').click();await p.waitForFunction(()=>!document.querySelector("#export-submit").disabled,{},{timeout:10000});
  const download=p.waitForEvent("download");await p.locator("#export-submit").click();await (await download).saveAs(join(out,"person."+fmt));
  await p.locator("#export-dialog").waitFor({state:"hidden"});
 }
 if(width===390&&await p.locator("#editor-form-toggle").getAttribute("aria-expanded")==="true")await p.locator("#editor-form-toggle").click();
 const visible=p.locator('#editor-sheets [data-cv-free-section="person"]');await visible.scrollIntoViewIfNeeded();await visible.focus();
 await visible.press("ArrowDown");
 await p.waitForFunction(()=>Math.abs(JSON.parse(document.querySelector('#preview [data-cv-free-section="person"]').dataset.cvFreeBox).y-50)<.2);
 await p.waitForFunction(()=>Math.abs(JSON.parse(document.querySelector('#editor-sheets [data-cv-free-section="person"]').dataset.cvFreeBox).y-50)<.2);
 if(width!==390){
  const bounds=await visible.boundingBox(),sheet=await visible.locator("xpath=ancestor::*[@data-document='cv']").boundingBox();
  const dx=2*sheet.width/210,dy=5*sheet.width/210;
  await p.mouse.move(bounds.x+bounds.width/2,bounds.y+bounds.height/2);await p.mouse.down();await p.mouse.move(bounds.x+bounds.width/2+dx,bounds.y+bounds.height/2+dy,{steps:4});await p.mouse.up();
  await p.waitForFunction(()=>JSON.parse(document.querySelector('#preview [data-cv-free-section="person"]').dataset.cvFreeBox).y>54);
 }
 await p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");await p.reload();
 await p.waitForFunction(()=>document.querySelector('#preview [data-cv-free-section="person"]')?.dataset.cvFreeBox);
 const after=await savedDossier(p);assert.ok(after.cv.data.sectionLayouts.person.y>=50);assert.deepEqual(after.cover,before.cover);assert.deepEqual(after.letter,before.letter);assert.deepEqual(after.cv.data.person,before.cv.data.person);
 if(!await p.locator("#editor-form-toggle").isVisible())await p.locator('[data-open-part="cv"]').click();
 if(await p.locator("#editor-form-toggle").getAttribute("aria-expanded")==="false")await p.locator("#editor-form-toggle").click();
 await box.getByLabel("Seite",{exact:true}).selectOption("1");
 const y=box.locator('[data-rubric-free-field="y"]');await y.fill("30");await y.press("Tab");
 await p.waitForFunction(()=>document.querySelector("#cv-form-layout-warnings")?.textContent.includes("überlappt"));
 await p.locator("#editor-download").click();await p.locator("#export-part").click();await p.locator('[data-export-format="docx"]').click();
 await p.waitForFunction(()=>document.querySelector("#export-submit").disabled);
 await p.locator('[data-export-format="pdf"]').click();await p.waitForFunction(()=>!document.querySelector("#export-submit").disabled);
 await p.locator("#export-close").click();await box.getByLabel("Positionierung",{exact:true}).selectOption("flow");
 await p.waitForFunction(()=>!document.querySelector('#preview [data-cv-free-section="person"]')&&[...document.querySelectorAll('#preview [data-document="cv"]')].length===1);
 const reset=await savedDossier(p);assert.equal(reset.cv.data.sectionLayouts.person.positioning,"flow");assert.equal(reset.cv.data.sectionLayouts.person.page,1);assert.deepEqual(reset.cv.data.person,before.cv.data.person);assert.deepEqual(reset.cover,before.cover);assert.deepEqual(reset.letter,before.letter);assert.deepEqual(errors,[]);
 await writeFile(join(out,"result.json"),JSON.stringify({width,passed:true,initial,after:after.cv.data.sectionLayouts.person,reset:reset.cv.data.sectionLayouts.person},null,2));
 console.log(JSON.stringify({width,passed:true}));
}catch(e){await p.screenshot({path:join(out,"error.png")}).catch(()=>{});console.error(e);process.exitCode=1;}
finally{await browser.close();}
