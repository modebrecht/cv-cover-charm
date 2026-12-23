/** Real UI PDF download + the existing print button, including local Cabin
 * fonts when served from a folder. Text is verified by the companion Python
 * smoke test, independently of the unchanged raster-position benchmark. */
import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve} from "node:path";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
import {citrusQaFixture} from "./citrus-qa-fixture.mjs";
const [url,prefix]=process.argv.slice(2);
if (!url?.endsWith("/")||!prefix) throw Error("Pass the package URL and output prefix.");
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
try {
  for(const [width,fixture,tag] of [[390,citrusQaFixture(),"citrus"],[1280,modernQaFixture("cabin"),"cabin"]]){
    const page=await browser.newPage({viewport:{width,height:920}});
    const requests=[],errors=[];
    page.on("request",r=>{if(!r.url().startsWith(url)&&!/^(blob|data):/.test(r.url()))requests.push(r.url())});
    page.on("pageerror",e=>errors.push(e.message));
    page.on("console",m=>{if(m.type()==="error")errors.push(m.text())});
    // Native text contains an umlaut and a long continuation CV; no real data.
    const entry=fixture.cv.data.erfahrung[0];
    fixture.cv.data.erfahrung=Array.from({length:14},(_,i)=>({...entry,id:"test-"+i,titel:"Praxisstation "+String(i+1).padStart(2,"0")}));
    fixture.cover.data.beruf="Informatikerin EFZ";
    fixture.letter.data.betreff="Bewerbung als Informatikerin EFZ";
    fixture.letter.data.text="Ich möchte Informatik lernen. Über eine Rückmeldung würde ich mich freuen.";
    delete fixture.letter.data.richTextHtml;delete fixture.letter.data.importedBody;delete fixture.letter.data.bodyMode;
    await page.goto(url);
    await page.locator("#load").setInputFiles({name:"test.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(fixture))});
    await page.evaluate(()=>document.fonts.ready);
    await page.waitForFunction(()=>!document.querySelector("#browser-pdf").disabled &&
      [...document.querySelectorAll('#preview [data-document="cv"]')].every(p=>p.dataset.cvPagination==="ready") &&
      document.querySelector("#preview").textContent.includes("Praxisstation 14"));
    const original=await page.locator("#preview [data-document]").evaluateAll(p=>p.map(x=>x.dataset.document));
    assert.ok(original.length>=3 && original.length<=5);
    console.log(tag,original);
    if(tag==="cabin")await page.locator('[data-open-part="cv"]').click();
    const open=tag==="cabin"?page.locator("#editor-download"):page.getByRole("button",{name:"Gesamtdossier herunterladen"});
    await open.click();
    const dialog=page.getByRole("dialog");
    const dl=page.waitForEvent("download",{timeout:90000});
    await dialog.getByRole("button",{name:"PDF herunterladen",exact:true}).click();
    await (await dl).saveAs(prefix+"-"+tag+"-direct.pdf");
    await dialog.waitFor({state:"hidden"});
    await open.click();
    await page.evaluate(()=>window.print=()=>document.body.dataset.printRequested="yes");
    await dialog.locator("summary").click();
    await dialog.getByRole("button",{name:"Drucken / als PDF speichern",exact:true}).click();
    assert.equal(await page.locator("body").getAttribute("data-print-requested"),"yes");
    await page.pdf({path:prefix+"-"+tag+"-print.pdf",printBackground:true,preferCSSPageSize:true});
    assert.deepEqual(await page.locator("#preview [data-document]").evaluateAll(p=>p.map(x=>x.dataset.document)),original);
    assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
    await page.close();
  }
  console.log("PASS: direct PDF and print from phone/desktop, restored original DOM, no external requests.");
}finally{await browser.close()}
