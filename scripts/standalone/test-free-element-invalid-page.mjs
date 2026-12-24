import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve} from "node:path";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
import {savedDossier,waitForPersisted} from "./persisted-dossier.mjs";
const [url,scope="cv"]=process.argv.slice(2),{chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
try{
 const p=await browser.newPage({viewport:{width:1280,height:1000}}),errors=[];p.on("pageerror",e=>errors.push(e.message));let downloaded=0;p.on("download",()=>downloaded++);
 const f=modernQaFixture(),field={id:"custom-missing-page",kind:"text",label:"Fehlende Seite",text:"NICHT AUSSCHNEIDEN",page:2},style={x:80,y:180,w:60};
 if(scope==="cv"){f.cv.elements=[field];f.cv.elementStyles={[field.id]:style};f.cv.design.useElements=true;}
 else f.letter.design.freeElements={items:[field],styles:{[field.id]:style}};
 await p.goto(url);await p.locator("#load").setInputFiles({name:"qa.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});
 await p.waitForFunction(()=>!document.querySelector("#native-docx").disabled);
 await p.locator('[data-open-part="'+scope+'"]').click();
 await p.locator("#editor-download").click();await p.locator("#export-all").click();
 await p.waitForFunction(()=>document.querySelector("#export-check-items")?.textContent.includes("nicht vorhandenen Seite")&&document.querySelector('[data-export-format="pdf"]').disabled);
 assert.equal(await p.locator("#export-submit").isDisabled(),true);
 const word=p.locator('[data-export-format="docx"]');if(await word.isEnabled())await word.click();
 await p.waitForFunction(()=>document.querySelector('[data-export-format="docx"]')?.disabled===true);
 assert.equal(await p.locator("#export-submit").isDisabled(),true);
 await p.locator("#export-close").click();
 const files=v=>scope==="cv"?v.cv.elements:v.letter.design.freeElements.items;
 assert.equal(files(await savedDossier(p))[0].page,2);
 // Repair the assignment without losing the field, then make a real export.
 await p.locator("#"+scope+"-tab-design").click();const root=p.locator("#"+scope+"-element-tools");
 await root.waitFor({state:"attached"});const d=root.locator("xpath=ancestor::details[1]");if(!await d.evaluate(e=>e.open))await d.locator(":scope > summary").click();
 await root.locator('[data-free-choice="'+field.id+'"]').click();
 const page=p.locator("#"+scope+"-element-page");await page.fill("1");await page.press("Enter");
 await waitForPersisted(p,v=>files(v)[0].page===1&&files(v)[0].text===field.text);
 await p.locator('#preview [data-document="'+scope+'"] [data-free-element="'+field.id+'"]').waitFor({state:"attached"});
 assert.equal(downloaded,0);
 for(const fmt of ["pdf","docx"]){
  await p.locator("#editor-download").click();await p.locator("#export-part").click();await p.locator('[data-export-format="'+fmt+'"]').click();
  await p.waitForFunction(()=>!document.querySelector("#export-submit").disabled);
  const dl=p.waitForEvent("download");await p.locator("#export-submit").click();await dl;await p.locator("#export-dialog").waitFor({state:"hidden"});
 }
 assert.equal(downloaded,2);assert.deepEqual(errors,[]);console.log("PASS",scope,"invalid page blocks PDF/DOCX, repair preserves element and restores both exports");
}finally{await browser.close();}
