import assert from "node:assert/strict";
import {resolve} from "node:path";import {pathToFileURL} from "node:url";
import {modernQaFixture} from "./modern-qa-fixture.mjs";import {savedDossier,waitForPersisted} from "./persisted-dossier.mjs";
const [url]=process.argv.slice(2),{chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href),browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
try {
 const f=modernQaFixture();
 for(const key of ["vorname","nachname","adresse","plzOrt","telefon","email","lehrbetrieb","ansprechperson","betriebAdresse","beruf","ort","datum"])f.cover.data[key]="";
 f.cover.font="sans";f.cover.template="modern";f.cover.colors={};
 Object.assign(f.cv.data.person,{vorname:"Nina",nachname:"Muster",adresse:"Neustrasse 4",plzOrt:"4500 Solothurn",telefon:"079 111 22 33",email:"nina@example.ch"});
 f.cv.design.template="citrus";f.cv.design.colors={primary:"#e11d48",secondary:"#fbbf24"};f.cv.portableState={...f.cv.portableState,layout:"classic"};
 const p=await browser.newPage({viewport:{width:768,height:1024},hasTouch:true});
 await p.goto(url);await p.locator("#load").setInputFiles({name:"fallback.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});
 await waitForPersisted(p,j=>j?.cv.data.person.vorname==="Nina");
 await p.locator('[data-open-part="letter"]').click();
 const box=p.locator("#letter-transfer-card");await box.waitFor({state:"visible"});
 const before=await savedDossier(p);assert.match(await box.innerText(),/Lebenslauf/);
 await box.getByRole("button",{name:"Alles übernehmen"}).click();await box.getByRole("button",{name:"Übernehmen",exact:true}).click();
 const after=await waitForPersisted(p,j=>j?.letter.data.absenderName==="Nina Muster");
 assert.equal(after.letter.data.absenderAdresse,"Neustrasse 4");assert.equal(after.letter.design.template,"citrus");
 assert.equal(after.letter.data.text,before.letter.data.text);assert.equal(after.letter.data.betreff,before.letter.data.betreff);
 assert.deepEqual(after.cover,before.cover);assert.deepEqual(after.cv,before.cv);
 console.log("PASS CV source fallback, body and application unchanged.");
}finally{await browser.close();}
