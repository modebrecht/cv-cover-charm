import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve} from "node:path";
import {briefCvQaFixture} from "./brief-cv-qa-fixture.mjs";
const [mainUrl,staticUrl,prefix,mode="contact"]=process.argv.slice(2);
if (!mainUrl || !staticUrl || !prefix) throw Error("Pass Main QA reference URL, standalone URL, output prefix and header mode.");
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE
  ? pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href : "playwright");
const browser=await chromium.launch(process.env.CHROMIUM_BIN?{executablePath:process.env.CHROMIUM_BIN}:{});
const fixture=briefCvQaFixture("standard","studio");
if(mode==="compact") fixture.chrome.shared.headerMode="compact";
const labels=["Lea Müller","14.03.2010","Schulbildung","Praktika & Schnuppertage","Sprachen","Hobbys & Interessen","Referenzen"];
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
    await main.waitForFunction(()=>typeof window.renderReferenceCv==="function");
    await main.evaluate(f=>window.renderReferenceCv(f),fixture);
    const original=main.locator('[data-cv-page]').first();
    await original.getByText(/14.03.2010/).waitFor({timeout:12000});
    await main.evaluate(()=>document.fonts.ready);
    await original.screenshot({path:prefix+"-main-"+width+"-sheet.png",animations:"disabled"});
    const a=await snapshot(original);
    const mainRubric=await original.locator("[data-cv-accent=section]").first().evaluate(el=>getComputedStyle(el).backgroundColor);
    if(staticUrl==="reference-only"){console.log(JSON.stringify({mode,width,main:a}));await main.close();continue;}
    const app=await browser.newPage({viewport:{width,height:920}});
    app.on("pageerror",e=>errors.push(e.message));
    await app.goto(staticUrl);
    await app.locator("#load").setInputFiles({name:"fixture.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(fixture))});
    await app.locator('#preview [data-document="cv"][data-template="studio"]').waitFor();
    await app.locator('[data-open-part="cv"]').click();
    await app.locator("#editor-form-toggle").click();
    const converted=app.locator('.editor-preview [data-document="cv"]').first();
    await converted.getByText(/14.03.2010/).waitFor();
    await app.evaluate(()=>document.fonts.ready);
    await converted.screenshot({path:prefix+"-standalone-"+width+"-sheet.png",animations:"disabled"});
    const b=await snapshot(converted);
    const staticRubric=await converted.locator("[data-cv-accent=section]").first().evaluate(el=>getComputedStyle(el).backgroundColor);
    assert.equal(staticRubric,mainRubric,"saved palette rubric color");
    console.log(JSON.stringify({mode,width,main:a,standalone:b}));
    assert.deepEqual(Object.keys(a).sort(),labels.slice().sort());
    assert.deepEqual(Object.keys(b).sort(),labels.slice().sort());
    for (const label of labels) assert.ok(Math.hypot(a[label][0]-b[label][0],a[label][1]-b[label][1])<=2, label);
    assert.deepEqual(errors,[]);
    await main.close();await app.close();
  }
}finally{await browser.close();}
