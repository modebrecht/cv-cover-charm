import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve} from "node:path";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
const [url]=process.argv.slice(2);
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
try{
 for(const [mode,width] of [["free-overflow",390],["multi-page",768],["shape-overflow",1280]]){
  const p=await browser.newPage({viewport:{width,height:900}});
  const f=modernQaFixture();f.cv.portableState.layout="classic";
  if(mode==="free-overflow"){
    f.cv.data.hobbys=Array.from({length:95},(_,i)=>"Interesse "+(i+1)+" – Programmieren");
    f.cv.data.sectionLayouts={hobbys:{page:2,width:"half",positioning:"free",x:35,y:30,widthMm:70}};
  }else if(mode==="multi-page"){
    const sample=f.cv.data.erfahrung[0];f.cv.data.erfahrung=Array.from({length:33},(_,i)=>({...sample,id:"practice-"+i,titel:"Praxisstation "+(i+1)}));
  }else{
    f.cv.elements=[{id:"custom-qa-oversize",label:"Grosses Rechteck",kind:"shape",shape:"rect",text:"",page:1}];
    f.cv.design.useElements=true;f.cv.elementStyles={"custom-qa-oversize":{x:195,y:270,w:45,ratio:1,fill:"#f23a55",opacity:1,strokeWidth:0}};
  }
  await p.goto(url);await p.locator("#load").setInputFiles({name:"qa.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});
  await p.waitForFunction(()=>!document.querySelector("#native-docx").disabled);
  await p.locator('[data-open-part="cv"]').click();
  const message=mode==="multi-page"?"belegt aktuell":mode==="shape-overflow"?"Grosses Rechteck":"ragt über den Seitenrand";
  await p.waitForFunction(message=>document.querySelector("#cv-form-layout-warnings")?.textContent.includes(message),message);
  if(mode==="free-overflow"){
    await p.locator("#editor-download").click();await p.locator("#export-part").click();
    await p.waitForFunction(()=>document.querySelector("#export-check-items").textContent.includes("ausserhalb")||document.querySelector("#export-check-items").textContent.includes("abgeschnitten"));
    await p.waitForFunction(()=>[...document.querySelectorAll("#export-check-items [data-severity=blocked]")].some(x=>x.textContent.includes("PDF")));
    assert.equal(await p.locator("#export-submit").isDisabled(),true);assert.equal(await p.locator("#export-print").isDisabled(),true);assert.equal(await p.locator("#export-save-draft").isEnabled(),true);
    await p.locator('[data-export-format="docx"]').click();
    await p.waitForFunction(()=>[...document.querySelectorAll("#export-check-items [data-severity=blocked]")].some(x=>x.textContent.includes("Word")));
    assert.equal(await p.locator("#export-submit").isDisabled(),true);
  }
  console.log(JSON.stringify({mode,width,warning:await p.locator("#cv-form-layout-warnings").textContent()}));
  await p.close();
 }
}finally{await browser.close()}
