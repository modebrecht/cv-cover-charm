import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve} from "node:path";
import {citrusQaFixture} from "./citrus-qa-fixture.mjs";
const [mainUrl,staticUrl,prefix,mode="contact"]=process.argv.slice(2);
if (!mainUrl || !staticUrl || !prefix) throw Error("Pass Main QA reference URL, standalone URL, output prefix and header mode.");
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE
  ? pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href : "playwright");
const browser=await chromium.launch(process.env.CHROMIUM_BIN?{executablePath:process.env.CHROMIUM_BIN}:{});
const fixture=citrusQaFixture();
fixture.cover.template="klassisch";
fixture.letter.design.template="klassisch";
if (process.env.CV_EDITORIAL_TIMES==="1") fixture.letter.design.font=fixture.letter.design.fontOverride="times";
fixture.letter.design.colors={};
fixture.letter.data.betreff="Editorial Motivationsschreiben Test";
if(mode==="compact") fixture.chrome.shared.headerMode="compact";
const labels=["Industriestrasse 8","15.11.2026",fixture.letter.data.betreff,"Guten Tag Herr Weber",
  "Die Informatik","Freundliche Grüsse","Beilagen",...(mode==="contact"?["Lea Müller","Dorfstrasse 12"]:[])];
async function snapshot(sheet) {
  return await sheet.evaluate((el,labels)=>{
    const page=el.getBoundingClientRect();
    const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
    const found={};
    for(let n=walker.nextNode();n;n=walker.nextNode()){
      if(!n.parentElement.getClientRects().length) continue;
      for(const label of labels){
        const needle=label==="Die Informatik"?"Die":label;
        const i=n.data.indexOf(needle);
        if(i<0||found[label])continue;
        const range=document.createRange();
        range.setStart(n,i);range.setEnd(n,i+needle.length);
        const {x,y}=range.getBoundingClientRect();
        found[label]=[(x-page.x)*210/page.width,(y-page.y)*297/page.height];
      }
    }
    return found;
  },labels);
}
try {
  for(const width of [390,1280]){
    const main=await browser.newPage({viewport:{width,height:920}}),errors=[];
    main.on("pageerror",e=>{errors.push(e.message);console.error(e.message);});
    await main.goto(mainUrl);
    await main.waitForFunction(()=>typeof window.renderReferenceLetter==="function");
    await main.evaluate(f=>window.renderReferenceLetter(f),fixture);
    const original=main.locator('[data-letter-page]').first();
    await original.getByText(/Guten Tag Herr Weber/).waitFor({timeout:12000});
    await main.evaluate(()=>document.fonts.ready);
    await original.screenshot({path:prefix+"-main-"+width+"-sheet.png",animations:"disabled"});
    const a=await snapshot(original);
    if(staticUrl==="reference-only"){console.log(JSON.stringify({mode,width,main:a}));await main.close();continue;}
    const app=await browser.newPage({viewport:{width,height:920}});
    app.on("pageerror",e=>errors.push(e.message));
    await app.goto(staticUrl);
    await app.locator("#load").setInputFiles({name:"fixture.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(fixture))});
    await app.locator('#preview [data-document="letter"][data-template="klassisch"]').waitFor();
    await app.locator('[data-open-part="letter"]').click();
    await app.locator("#editor-form-toggle").click();
    const converted=app.locator('.editor-preview [data-document="letter"]').first();
    await converted.getByText(/Guten Tag Herr Weber/).waitFor();
    await app.evaluate(()=>document.fonts.ready);
    await converted.screenshot({path:prefix+"-standalone-"+width+"-sheet.png",animations:"disabled"});
    const b=await snapshot(converted);
    console.log(JSON.stringify({mode,width,main:a,standalone:b}));
    assert.deepEqual(Object.keys(a).sort(),labels.slice().sort());
    assert.deepEqual(Object.keys(b).sort(),labels.slice().sort());
    assert.deepEqual(errors,[]);
    await main.close();await app.close();
  }
}finally{await browser.close();}
