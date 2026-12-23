import assert from "node:assert/strict";
import {resolve} from "node:path";
import {pathToFileURL} from "node:url";
import {modernQaFixture} from "./modern-qa-fixture.mjs";

const [url,prefix]=process.argv.slice(2);
if (!url?.endsWith("/")) throw Error("Pass the static app URL.");
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE
  ? pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href : "playwright");
const browser=await chromium.launch(process.env.CHROMIUM_BIN ? {executablePath:process.env.CHROMIUM_BIN} : {});
const draft=modernQaFixture();
draft.letter.data.betreff="QA Briefvorlage";
draft.letter.design.colors={...draft.letter.design.colors,primary:"#223344"};
// On a dossier with split settings, the Citrus recommendation only affects the letter.
draft.chrome.sync=false;
const inputData={name:"dossier.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(draft))};
try {
  for (const width of [390,1280]) {
    const page=await browser.newPage({viewport:{width,height:900},hasTouch:width===390});
    const errors=[],outbound=[];
    page.on("pageerror",error=>errors.push(error.message));
    page.on("request",r=>{if(!r.url().startsWith(url)&&!/^(blob|data):/.test(r.url()))outbound.push(r.url())});
    await page.goto(url);
    await page.locator("#load").setInputFiles(inputData);
    await page.waitForFunction(subject=>JSON.parse(localStorage.getItem(
      "cvcc-standalone:v1:" + new URL("./",location.href).pathname))?.letter.data.betreff===subject,
      draft.letter.data.betreff);
    await page.locator('[data-open-part="letter"]').click();
    const panel=page.locator('#editor-panel [data-editor-part="letter"]');
    const preview=page.locator(".editor-preview");
    await preview.locator('[data-document="letter"][data-template="modern"]').waitFor();
    const imported=await page.evaluate(()=>JSON.parse(localStorage.getItem(
      "cvcc-standalone:v1:" + new URL("./",location.href).pathname)));

    const fill=panel.getByRole("tab",{name:"Ausfüllen"});
    const design=panel.getByRole("tab",{name:"Gestalten"});
    const subject=panel.locator("#letter-betreff");
    assert.equal(await subject.inputValue(),draft.letter.data.betreff);
    await fill.focus();
    await page.keyboard.press("ArrowRight");
    assert.equal(await design.getAttribute("aria-selected"),"true");
    assert.equal(await subject.isVisible(),false);
    const modern=panel.getByRole("button",{name:"Modern",exact:true});
    const citrus=panel.getByRole("button",{name:"Citrus",exact:true});
    assert.equal(await modern.getAttribute("aria-pressed"),"true");
    await citrus.click();
    const sheet=preview.locator('[data-document="letter"][data-template="citrus"]').first();
    await sheet.waitFor();
    await sheet.getByText("QA Briefvorlage",{exact:true}).waitFor();
    assert.equal(await citrus.getAttribute("aria-pressed"),"true");
    assert.equal(await citrus.evaluate(el=>el===document.activeElement),true);
    for (const doc of ["cv","cover"])
      assert.ok(await page.locator(`#preview [data-document="${doc}"][data-template="modern"]`).count()>0);
    const persisted=await page.evaluate(()=>JSON.parse(localStorage.getItem(
      "cvcc-standalone:v1:" + new URL("./",location.href).pathname)));
    assert.deepEqual(persisted.letter.data,draft.letter.data);
    assert.deepEqual(persisted.cv,draft.cv);
    assert.deepEqual(persisted.cover,imported.cover);
    assert.equal(persisted.letter.design.template,"citrus");
    assert.notEqual(persisted.letter.design.colors.primary,"#223344");
    assert.equal(persisted.chrome.sync,false);
    assert.equal(persisted.chrome.letter.headerTextLayout,"stacked");
    assert.equal(persisted.chrome.cv.headerTextLayout,draft.chrome.cv.headerTextLayout);
    if (prefix) await page.screenshot({path:`${prefix}-${width}.png`,animations:"disabled"});
    await page.reload();
    await sheet.waitFor();
    await design.click();
    assert.equal(await citrus.getAttribute("aria-pressed"),"true");
    if (width===1280 && prefix) {
      for (const [format,button] of [["pdf","PDF herunterladen"],["docx","DOCX herunterladen"]]) {
        await page.locator("#editor-download").click();
        await page.getByRole("radio",{name:format==="docx"?/DOCX/:/PDF/}).click();
        const [file]=await Promise.all([page.waitForEvent("download",{timeout:10000}).catch(async error=>{
          console.error(await page.getByRole("dialog").innerText());throw error;
        }),page.getByRole("button",{name:button,exact:true}).click()]);
        await file.saveAs(`${prefix}-switched.${format}`);
        await page.getByRole("dialog",{name:"Dossier herunterladen"}).waitFor({state:"hidden"});
      }
    }
    await modern.click();
    await preview.locator('[data-document="letter"][data-template="modern"]').waitFor();
    await fill.click();
    assert.equal(await subject.inputValue(),draft.letter.data.betreff);
    const combined=(await panel.locator("#letter-text[contenteditable]").textContent()).replace(/\s+/g,"");
    assert.ok(combined.includes(draft.letter.data.text.replace(/\s+/g,"")));
    assert.ok(combined.includes(draft.letter.data.anrede.replace(/\s+/g,"")));
    assert.ok(combined.includes(draft.letter.data.gruss.replace(/\s+/g,"")));
    for(const role of ["anrede","gruss","unterschrift"])assert.equal(await panel.locator("#letter-"+role).count(),0);
    assert.deepEqual(errors,[]);
    assert.deepEqual(outbound,[]);
    await page.close();
  }
  console.log("PASS: letter tabs and template switch, original text, reload, isolated CV/cover templates, exports and no outbound traffic.");
} finally {await browser.close();}
