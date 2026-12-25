import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve} from "node:path";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
const [url]=process.argv.slice(2),{chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
try{
 for(const scope of ["cover","letter"]){
  const p=await browser.newPage({viewport:{width:1280,height:1000}}),errors=[];p.on("pageerror",e=>errors.push(e.message));
  const f=modernQaFixture(),field={id:"custom-unsupported",kind:"text",label:"Prüfelement",text:scope==="cover"?"HINTERGRUNDTEXT":"ERSTE ZEILE\nZWEITE ZEILE"},style={x:120,y:205,w:70,size:12,color:"#142135",...(scope==="cover"?{layer:"back"}:{bg:"#aaeebb",bgRadius:5,padX:2,padY:1})};
  if(scope==="cover"){f.cover.customs=[field];f.cover.layout={modern:{[field.id]:style}};}else f.letter.design.freeElements={items:[field],styles:{[field.id]:style}};
  await p.goto(url);await p.locator("#load").setInputFiles({name:"qa.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});await p.waitForFunction(()=>!document.querySelector("#native-docx").disabled);
  await p.locator('[data-open-part="'+scope+'"]').click();
  await p.locator("#editor-download").click();await p.locator("#export-all").click();await p.locator('[data-export-format="docx"]').click();
  const detail=p.locator("#export-dialog .export-check");if(!await detail.evaluate(el=>el.open))await detail.locator("summary").click();
  const err=p.locator("#export-check-items [data-severity=blocked]").filter({hasText:scope==="cover"?/Hintergrundebene/:/mehrzeilige freie Textpillen/});await err.waitFor({state:"visible"});
  assert.equal(await p.locator("#export-submit").isEnabled(),false);
  await p.locator('[data-export-format="pdf"]').click();const dl=p.waitForEvent("download");await p.locator("#export-submit").click();await dl;await p.locator("#export-dialog").waitFor({state:"hidden"});
  assert.deepEqual(errors,[]);console.log("PASS",scope,"explicit Word limitation, PDF still available");await p.close();
 }
}finally{await browser.close()}
