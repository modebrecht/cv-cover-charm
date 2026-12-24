import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve,join} from "node:path";
import {mkdir,writeFile} from "node:fs/promises";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
import {savedDossier,waitForPersisted} from "./persisted-dossier.mjs";
const [url,out,scope="cv"]=process.argv.slice(2);
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
try{
 await mkdir(out,{recursive:true});
 const p=await browser.newPage({viewport:{width:1280,height:1000}}),errors=[];p.on("pageerror",e=>errors.push(e.message));
 const f=modernQaFixture("long");f.letter.data.richTextHtml="";
 f.letter.data.text=Array.from({length:17},(_,i)=>"Abschnitt "+(i+1)+". Ich freue mich auf eine vielseitige Lehrstelle und arbeite gerne mit anderen zusammen. In der Schule entwickle ich selbstständig Lösungen für neue Aufgaben.").join("\n\n");
 f.pageMargins={cv:{top:12,right:24,bottom:1,left:75},letter:{top:13,right:26,bottom:12,left:29}};
 f.cv.portableState.continuationTopMarginMm=69;f.letter.design.continuationTopMarginMm=68;
 f.chrome.sync=true;Object.assign(f.chrome.shared,{headerMode:"contact",headerHeightMm:32,headerGapMm:12,headerFontSizePt:14,headerDifferentFirstPage:false,headerTextLayout:"stacked",footerMode:"compact",footerHeightMm:4});
 await p.goto(url);await p.locator("#load").setInputFiles({name:"base.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});
 await p.waitForFunction(scope=>document.querySelectorAll('#preview [data-document="'+scope+'"]').length>=2,scope);
 await p.locator('[data-open-part="'+scope+'"]').click();await p.locator("#"+scope+"-tab-design").click();
 const root=p.locator("#"+scope+"-element-tools"),details=root.locator("xpath=ancestor::details[1]");await details.locator("summary").click();
 const el=k=>p.locator("#"+scope+"-element-"+k);
 const fields=v=>scope==="cv"?v?.cv?.elements:v?.letter?.design?.freeElements?.items;
 await el("add").click();await p.locator('[data-free-add="text"]').click();
 await waitForPersisted(p,v=>fields(v)?.length===1);
 await el("text").fill("FOLGESEITENTEST");await el("text").dispatchEvent("change");await waitForPersisted(p,v=>fields(v)[0].text==="FOLGESEITENTEST");
 for(const [key,value] of [["x",130],["y",220],["w",62],["page",2]]){await el(key).fill(String(value));await el(key).press("Enter");}
 const state=await waitForPersisted(p,v=>fields(v)[0].page===2);await writeFile(join(out,"fixture.json"),JSON.stringify(state));
 const id=fields(state)[0].id,selector='#preview [data-document="'+scope+'"]';
 await p.locator(selector).nth(1).locator('[data-free-element="'+id+'"]').waitFor({state:"attached"});assert.equal(await p.locator(selector).first().locator('[data-free-element="'+id+'"]').count(),0);
 if(scope==="letter"){
  // Main inherits the selected element's existing page for subsequent additions.
  await el("add").click();await p.locator('[data-free-add="rect"]').click();
  const added=await waitForPersisted(p,v=>fields(v).length===2&&fields(v)[1].page===2),shape=fields(added)[1].id;
  for(const [key,value] of [["w",15],["x",160],["y",255]]){await el(key).fill(String(value));await el(key).press("Enter");}
  await p.locator(selector).nth(1).locator('[data-free-element="'+shape+'"]').waitFor({state:"attached"});
  assert.equal(await p.locator(selector).first().locator('[data-free-element="'+shape+'"]').count(),0);
  await el("add").click();await p.locator('[data-free-add="path"]').click();
  const overlay=p.locator("#editor-sheets .free-drawing-overlay").nth(1);
  await overlay.scrollIntoViewIfNeeded();await overlay.waitFor({state:"visible"});
  const b=await overlay.boundingBox(),k=b.width/210;
  const start=[b.x+140*k,b.y+265*k],end=[b.x+155*k,b.y+270*k];
  await p.mouse.move(...start);await p.mouse.down();await p.mouse.move(...end,{steps:6});await p.mouse.up();
  const drawn=await waitForPersisted(p,v=>fields(v).length===3&&fields(v)[2].page===2),path=fields(drawn)[2].id;
  await p.locator(selector).nth(1).locator('[data-free-element="'+path+'"]').waitFor({state:"attached"});
  await writeFile(join(out,"fixture.json"),JSON.stringify(drawn));
 }
 for(const fmt of ["pdf","docx"]){
  await p.locator("#editor-download").click();await p.locator("#export-all").click();await p.locator('[data-export-format="'+fmt+'"]').click();
  const dl=p.waitForEvent("download",{timeout:30000});await p.locator("#export-submit").click();
  const file=await Promise.race([dl,p.locator("#export-dialog [role=alert]").waitFor({state:"visible",timeout:30000}).then(async()=>{throw Error(await p.locator("#export-dialog [role=alert]").innerText())})]);await file.saveAs(join(out,"dossier."+fmt));await p.locator("#export-dialog").waitFor({state:"hidden"});
 }
 assert.deepEqual(errors,[]);console.log("PASS",scope,"assigned page 2 and exported");
}finally{await browser.close()}
