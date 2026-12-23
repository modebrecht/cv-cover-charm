import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve} from "node:path";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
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
 for(const format of ["pdf","docx"]){await p.locator("#editor-download").click();await p.locator("#export-all").click();await p.locator('[data-export-format="'+format+'"]').click();await p.locator("#export-submit").click();const err=p.locator("#export-dialog [role=alert]");await err.waitFor({state:"visible"});assert.match(await err.innerText(),/nicht vorhandenen Seite/);await p.locator("#export-close").click();}
 assert.equal(downloaded,0);assert.deepEqual(errors,[]);console.log("PASS",scope,"invalid page stops PDF and DOCX without silently dropping the element");
}finally{await browser.close();}
