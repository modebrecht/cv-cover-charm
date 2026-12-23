import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve} from "node:path";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
import {savedDossier,waitForPersisted} from "./persisted-dossier.mjs";
const [url]=process.argv.slice(2),{chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
try{
 const page=await browser.newPage({viewport:{width:768,height:1000}});const f=modernQaFixture();f.fieldTypography={version:1,cv:{},letter:{"field:letter:letter.subject":{fieldId:"letter.subject",section:"Briefinhalt",label:"Betreff",value:f.letter.data.betreff,style:{bold:true}}}};
 await page.goto(url);await page.locator("#load").setInputFiles({name:"qa.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});await page.waitForFunction(()=>!document.querySelector("#native-docx").disabled);await page.locator('[data-open-part="cv"]').click();
 const input=page.locator("#cv-person-vorname");await input.focus();await input.press("Control+a");
 const toolbar=page.locator('[data-dossier-field-selection-toolbar]');await toolbar.waitFor({state:"visible"});await toolbar.getByRole("button",{name:"Kursiv"}).click();await waitForPersisted(page,v=>Object.values(v?.fieldTypography?.cv??{}).some(e=>e.fieldId==="cv.person.firstName"&&e.style.italic));
 await page.locator("#editor-history summary").click();const version=page.locator("#history-entries [data-history-version]").first();await version.waitFor({state:"visible"});assert.match(await version.innerText(),/Vor Feldformatierung/);await version.click();
 const restored=await waitForPersisted(page,v=>v&&Object.keys(v.fieldTypography?.cv??{}).length===0);assert.deepEqual(restored.fieldTypography.letter,f.fieldTypography.letter);assert.equal(restored.cv.data.person.foto,f.cv.data.person.foto);console.log("PASS real history restores field-only edit, other scope and portrait retained");
}finally{await browser.close()}
