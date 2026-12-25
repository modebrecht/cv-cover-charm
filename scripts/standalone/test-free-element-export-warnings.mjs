import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve,join} from "node:path";
import {mkdir,writeFile} from "node:fs/promises";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
import {savedDossier,waitForPersisted} from "./persisted-dossier.mjs";
const [url,out]=process.argv.slice(2),{chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
await mkdir(out,{recursive:true});
try{
 for(const [kind,scope] of [["background","cover"],["pills","letter"],["opacity","cv"],["overlap","cover"]]){
  const p=await browser.newPage({viewport:{width:kind==="opacity"?390:1280,height:1000},hasTouch:kind==="opacity"}),errors=[];p.on("pageerror",e=>errors.push(e.message));
  const f=modernQaFixture();
  const source=await p.evaluate(()=>{const c=document.createElement("canvas");c.width=90;c.height=110;const g=c.getContext("2d");g.fillStyle="#ee1414";g.fillRect(0,0,90,110);return c.toDataURL()});
  // Portrait and independent picture must remain native images even in the
  // last-resort Word flow, alongside all ordinary and free text.
  f.cv.data.person.foto=source;f.cover.data.foto=source;
  const field=kind==="opacity"?{id:"custom-unsupported",kind:"image",label:"Prüfbild",src:source}:{id:"custom-unsupported",kind:"text",label:"Prüfelement",text:kind==="pills"?"ERSTE ZEILE\nZWEITE ZEILE":kind==="overlap"?"UEBERLAPPENDER HINTERGRUNDTEXT":"HINTERGRUNDTEXT"};
  const style={x:kind==="overlap"?22:120,y:kind==="overlap"?57:205,w:kind==="opacity"?15:70,ratio:1,size:12,color:"#142135",...(kind==="pills"?{bg:"#aaeebb",bgRadius:5,padX:2,padY:1}:kind==="opacity"?{opacity:.55,layer:"back"}:{layer:"back"})};
  await p.goto(url);
  if(kind==="overlap"){
    await p.locator("#load").setInputFiles({name:"base.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});
    await p.waitForFunction(()=>document.querySelector('#preview [data-document="cover"] [data-cover-block="beruf"]'));
    const measured=await p.evaluate(()=>{const el=document.querySelector('#preview [data-document="cover"] [data-cover-block="beruf"]'),page=el.closest('[data-document="cover"]'),b=page.getBoundingClientRect(),range=document.createRange();range.selectNodeContents(el);const ink=[...range.getClientRects()].find(x=>x.width>0&&x.height>0);return {x:(ink.x-b.x)*210/b.width,y:(ink.y-b.y)*210/b.width};});
    Object.assign(style,{x:Math.round(measured.x*2)/2,y:Math.round(measured.y*2)/2,w:70});
  }
  if(scope==="cover"){f.cover.customs=[field];f.cover.layout={modern:{[field.id]:style}};}
  else if(scope==="letter")f.letter.design.freeElements={items:[field],styles:{[field.id]:style}};
  else {f.cv.elements=[field];f.cv.elementStyles={[field.id]:style};f.cv.design.useElements=true;}
  await p.locator("#load").setInputFiles({name:"qa.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});await waitForPersisted(p,j=>!!j?.cv?.data?.person?.foto);const before=await savedDossier(p);
  await p.locator('[data-open-part="'+scope+'"]').click();await p.locator("#editor-download").click();await p.locator("#export-all").click();await p.locator('[data-export-format="docx"]').click();
  try{await p.waitForFunction(()=>!document.querySelector("#export-submit").disabled,undefined,{timeout:30000});}catch(e){console.log(kind,await p.locator("#export-check-items").textContent());throw e;}
  const msg=await p.locator('[data-export-note="docx"]').textContent();
  console.log(kind,msg,await p.locator("#export-check-items").textContent());
  assert.match(msg,/Bereit · Gestaltung kann abweichen/);if(kind==="overlap")assert.match(await p.locator("#export-check-items").textContent(),/einfacheren Layout/);
  const dl=p.waitForEvent("download",{timeout:90000});await p.locator("#export-submit").click();const file=await dl;
  assert.ok(file.suggestedFilename().endsWith(".docx"));assert.doesNotMatch(file.suggestedFilename(),/kompatibel|vereinfacht/i);await file.saveAs(join(out,kind+".docx"));await p.locator("#export-dialog").waitFor({state:"hidden"});
  await p.locator("#editor-download").click();await p.locator("#export-all").click();await p.locator('[data-export-format="pdf"]').click();
  const pdf=p.waitForEvent("download",{timeout:90000});await p.locator("#export-submit").click();await(await pdf).saveAs(join(out,kind+".pdf"));await p.locator("#export-dialog").waitFor({state:"hidden"});
  assert.deepEqual(await savedDossier(p),before);assert.deepEqual(errors,[]);console.log("PASS",kind,"normal Word download and PDF, unchanged saved project");await p.close();
 }
}finally{await browser.close()}
