import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve,join} from "node:path";
import {mkdir} from "node:fs/promises";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
import {savedDossier,waitForPersisted} from "./persisted-dossier.mjs";
const [url,out]=process.argv.slice(2),baseline=process.env.BASELINE==="1";
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});await mkdir(out,{recursive:true});
try{for(const width of [390,1280]){
 const p=await browser.newPage({viewport:{width,height:850},hasTouch:width===390});const f=modernQaFixture();const errors=[];p.on("pageerror",e=>errors.push(e.message));
 await p.goto(url);await p.locator("#load").setInputFiles({name:"fixture.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});
 await p.waitForFunction(()=>!document.querySelector("#native-docx").disabled);await p.locator('[data-open-part="cv"]').click();
 const school=p.locator('[data-cv-rubric="schule"]');await school.locator(":scope > summary").click();const initial=await savedDossier(p),n=initial.cv.data.schule.length;
 await school.locator("[data-add]").click();await waitForPersisted(p,v=>v.cv.data.schule.length===n+1);
 await school.locator('[data-row="'+n+'"] input[id$="-titel"]').fill("QA Schule");await waitForPersisted(p,v=>v.cv.data.schule[n].titel==="QA Schule");
 await school.locator('[data-row="'+n+'"]').getByRole("button",{name:"Nach oben",exact:true}).click();await waitForPersisted(p,v=>v.cv.data.schule[n-1].titel==="QA Schule");
 await school.locator('[data-row="'+(n-1)+'"]').getByRole("button",{name:"Entfernen",exact:true}).click();await waitForPersisted(p,v=>v.cv.data.schule.length===n);
 await p.locator("#editor-history summary").click();const entries=p.locator("#history-entries [data-history-version]");await entries.first().waitFor();
 const labels=await entries.locator("span").allTextContents();
 await p.screenshot({path:join(out,"history-"+width+".png")});
 if(!baseline){
  assert.deepEqual(labels.slice(0,4),["Schulbildung: Eintrag entfernt","Schulbildung: Einträge neu angeordnet","Schulbildung: Eintrag "+(n+1)+" – Titel geändert","Schulbildung: Eintrag hinzugefügt"]);
  await entries.first().click();await waitForPersisted(p,v=>v.cv.data.schule[n-1].titel==="QA Schule");const restored=await savedDossier(p);
  assert.deepEqual(restored.cover,initial.cover);assert.deepEqual(restored.letter,initial.letter);assert.deepEqual(restored.cv.data.person,initial.cv.data.person);
 }
 assert.deepEqual(errors,[]);console.log(width,labels);await p.close();
}}finally{await browser.close()}
