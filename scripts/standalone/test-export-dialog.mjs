import {dossierDownloadName} from "../../standalone/download-names.mjs";
import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve} from "node:path";
import {citrusQaFixture} from "./citrus-qa-fixture.mjs";

const [url,prefix]=process.argv.slice(2);
if (!url?.endsWith("/")) throw new Error("Pass the static package URL.");
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE
  ? pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href : "playwright");
const browser=await chromium.launch(process.env.CHROMIUM_BIN?{executablePath:process.env.CHROMIUM_BIN}:{});
try {
  for (const width of [390,1280]) {
    const height=width===390?520:920;
    const page=await browser.newPage({viewport:{width,height},hasTouch:width===390});
    const errors=[],outbound=[];
    page.on("pageerror",error=>errors.push(error.message));
    page.on("request",req=>{ if (!req.url().startsWith(url)&&!/^(blob|data):/.test(req.url())) outbound.push(req.url()) });
    await page.goto(url);
    const upload=async project=>page.locator("#load").setInputFiles({
      name:"citrus.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(project)),
    });
    const valid=citrusQaFixture();
    await upload(valid);
    const open=page.locator("#home-download");
    await open.click();
    const dialog=page.getByRole("dialog",{name:"Dossier herunterladen"});
    const close=dialog.getByRole("button",{name:"Download-Dialog schliessen"});
    const options=dialog.getByRole("radio");
    assert.equal(await options.count(),3);
    assert.equal(await options.first().getAttribute("aria-checked"),"true");
    const header=await dialog.locator("header").boundingBox();
    const buttons=await options.first().boundingBox();
    assert.ok(header.y>=0&&header.y+header.height<=buttons.y);
    assert.ok(buttons.y+buttons.height<height);
    assert.equal(await close.evaluate(el=>document.activeElement===el),true);
    if (prefix) await dialog.screenshot({path:`${prefix}-${width}.png`,animations:"disabled"});
    await close.click();
    assert.equal(await dialog.count(),0);
    assert.equal(await open.evaluate(el=>document.activeElement===el),true);
    await open.click();
    await page.keyboard.press("Escape");
    assert.equal(await dialog.count(),0);
    await open.click();
    if (width===390) {
      const [download]=await Promise.all([page.waitForEvent("download"),dialog.locator("#export-submit").click()]);
      assert.equal(download.suggestedFilename(),dossierDownloadName(valid,"pdf"));
    } else {
      await options.first().focus();
      await page.keyboard.press("ArrowRight");
      assert.equal(await options.nth(1).getAttribute("aria-checked"),"true");
      await page.keyboard.press("ArrowRight");
      assert.equal(await options.last().getAttribute("aria-checked"),"true");
      const [download]=await Promise.all([page.waitForEvent("download"),dialog.locator("#export-submit").click()]);
      assert.equal(download.suggestedFilename(),dossierDownloadName(valid,"docx"));
    }
    await dialog.waitFor({state:"hidden"});
    await open.click();
    await page.evaluate(()=>window.print=()=>document.body.dataset.printRequested="yes");
    await dialog.locator(".export-check summary").click();
    await dialog.getByRole("button",{name:"Drucken",exact:true}).click();
    await dialog.waitFor({state:"hidden"});
    assert.equal(await page.locator("body").getAttribute("data-print-requested"),"yes");
    if (width===390) {
      const tooLong=structuredClone(valid);
      delete tooLong.letter.data.importedBody;
      delete tooLong.letter.data.richTextHtml;
      delete tooLong.letter.data.bodyMode;
      tooLong.letter.data.text=Array.from({length:250},(_,index)=>`Absatz ${index+1}: Das ist eine Testzeile.`).join("\n\n");
      await upload(tooLong);
      await open.click();
      await dialog.locator(".export-check summary").click();
      await page.waitForFunction(()=>document.querySelectorAll('#preview [data-document="letter"][data-letter-pagination="ready"]').length>5);
      await page.waitForFunction(()=>!document.querySelector("#export-submit").disabled);
      assert.equal(await dialog.getByRole("button",{name:"PDF herunterladen",exact:true}).isEnabled(),true);
      assert.equal(await dialog.locator("#export-save-draft").isEnabled(),true);
      assert.equal(await close.isEnabled(),true);
      await close.click();
    }
    assert.deepEqual(errors,[]);
    assert.deepEqual(outbound,[]);
    await page.close();
  }
  console.log("PASS: Main-style modal, visible heading and close, focus restore, keyboard, mobile PDF, desktop Word, print and export error.");
} finally { await browser.close(); }
