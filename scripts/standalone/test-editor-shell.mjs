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
    const page=await browser.newPage({viewport:{width,height:844},hasTouch:width===390});
    const errors=[],outbound=[];
    page.on("pageerror",error=>errors.push(error.message));
    page.on("request",req=>{if(!req.url().startsWith(url)&&!/^(blob|data):/.test(req.url()))outbound.push(req.url())});
    await page.goto(url);
    const fixture=citrusQaFixture();
    fixture.letter.data.betreff="Bewerbung um eine Lehrstelle als QA Beruf";
    await page.locator("#load").setInputFiles({name:"citrus.json",mimeType:"application/json",
      buffer:Buffer.from(JSON.stringify(fixture))});
    await page.locator('[data-open-part="cover"]').click();
    await page.waitForFunction(()=>location.hash==="#titelblatt");
    const form=page.locator("#editor-form-toggle");
    const panel=page.locator("#editor-panel");
    const preview=page.locator(".editor-preview");
    await preview.locator(".paper-cover-authored").waitFor();
    assert.equal(await panel.isVisible(),true);
    assert.equal(await page.locator('[data-editor-part="cv"] #cv-person-vorname').isVisible(),false);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
    await page.evaluate(()=>document.fonts.ready);
    if(prefix) await page.screenshot({path:`${prefix}-${width}.png`,animations:"disabled"});
    await form.click();
    assert.equal(await panel.isVisible(),false);
    assert.equal(await preview.locator("[data-document]").count(),1);
    if (width===1280) {
      const zoom=page.locator("#editor-zoom");
      await zoom.selectOption("1");
      assert.ok((await preview.locator(".editor-scaled-page").boundingBox()).width>=793);
      await zoom.selectOption("auto");
    }
    await form.click();
    const transfer=page.getByRole("button",{name:"Alles übernehmen"});
    assert.notEqual(await page.locator("#cover-beruf").inputValue(),"QA Beruf");
    await transfer.click();
    await preview.getByText("QA Beruf",{exact:true}).waitFor();
    assert.equal(await page.locator("#cover-beruf").inputValue(),"QA Beruf");
    assert.equal(await transfer.evaluate(el=>document.activeElement===el),true);
    assert.equal(await page.locator("#cover-lehrbetrieb").inputValue(),fixture.letter.data.empfaengerFirma);
    if(prefix) await page.screenshot({path:`${prefix}-transfer-${width}.png`,animations:"disabled"});
    const tab=page.getByRole("tab",{name:"Ausfüllen"});
    await tab.focus();
    await page.keyboard.press("ArrowRight");
    assert.equal(await page.getByRole("tab",{name:"Gestalten"}).getAttribute("aria-selected"),"true");
    assert.equal(await page.locator("#cover-beruf").isVisible(),false);
    const primary=page.locator("#cover-color-primary");
    assert.equal(await primary.inputValue(),"#b94a60");
    await primary.fill("#25638a");
    await page.waitForFunction(()=>getComputedStyle(document.querySelector(".editor-preview .paper-cover-authored")).backgroundImage.includes("37, 99, 138"));
    if(prefix) await page.screenshot({path:`${prefix}-design-${width}.png`,animations:"disabled"});
    async function exportPair(tag) {
      if (prefix && width===1280) for(const [format,button] of [["pdf","PDF herunterladen"],["docx","DOCX herunterladen"]]) {
        await page.locator("#editor-download").click();
        await page.getByRole("radio",{name:format==="docx"?/DOCX/:/PDF/}).click();
        const [file]=await Promise.all([page.waitForEvent("download",{timeout:8000}).catch(async error=>{console.error(await page.getByRole("dialog").innerText());throw error;}),page.getByRole("button",{name:button,exact:true}).click()]);
        await file.saveAs(`${prefix}-${tag}.${format}`);
        await page.getByRole("dialog",{name:"Dossier herunterladen"}).waitFor({state:"hidden"});
      }
    }
    const options=page.locator("#cover-template-options");
    const modern=options.getByRole("button",{name:"Modern",exact:true});
    const citrus=options.getByRole("button",{name:"Citrus",exact:true});
    assert.equal(await options.getByRole("button").count(),38);
    assert.equal(await options.getByRole("button",{name:"Warm 3",exact:true}).count(),0);
    assert.equal(await citrus.getAttribute("aria-pressed"),"true");
    await modern.click();
    await preview.locator('[data-document="cover"][data-template="modern"]').waitFor();
    await preview.getByText("QA Beruf",{exact:true}).waitFor();
    assert.equal(await modern.getAttribute("aria-pressed"),"true");
    assert.equal(await modern.evaluate(el=>el===document.activeElement),true);
    assert.equal(await page.locator('#preview [data-document="cv"][data-template="citrus"]').count(),1);
    assert.equal(await page.locator('#preview [data-document="letter"][data-template="citrus"]').count(),1);
    if(prefix) await page.screenshot({path:`${prefix}-template-${width}.png`,animations:"disabled"});
    await page.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");await page.reload();
    await preview.locator('[data-document="cover"][data-template="modern"]').waitFor();
    await page.getByRole("tab",{name:"Gestalten"}).click();
    assert.equal(await modern.getAttribute("aria-pressed"),"true");
    await exportPair("switched");
    await citrus.click();
    await preview.locator('[data-document="cover"][data-template="citrus"]').waitFor();
    assert.equal(await primary.inputValue(),"#25638a");
    await page.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");await page.reload();
    await page.getByRole("tab",{name:"Gestalten"}).click();
    assert.equal(await primary.inputValue(),"#25638a");
    await exportPair("edited");
    await page.getByRole("button",{name:"Farben zurücksetzen",exact:true}).click();
    assert.equal(await primary.inputValue(),"#fb7185");
    await tab.click();
    assert.equal(await page.locator("#cover-beruf").inputValue(),"QA Beruf");
    await page.locator("#cover-beruf").fill("Prüfung Editor");
    await preview.getByText("Prüfung Editor",{exact:true}).waitFor();
    await page.locator("#cover-panel-fill").getByText("Firma / Lehrbetrieb",{exact:true}).click();
    await page.locator("#cover-lehrbetrieb").fill("QA Betrieb");
    await page.locator("#cover-ansprechperson").fill("QA Kontakt");
    await page.locator("#cover-betriebAdresse").fill("QA Strasse 5");
    const company=page.locator("#cover-showBetriebOnCover");
    await company.check();
    await preview.getByText("QA Betrieb",{exact:true}).waitFor();
    await company.uncheck();
    await preview.getByText("QA Betrieb",{exact:true}).waitFor({state:"hidden"});
    await company.check();
    await page.locator("#cover-panel-fill summary").getByText("Beilagen",{exact:true}).click();
    const items=page.locator("#cover-attachments");
    await items.getByRole("button",{name:"Beilage hinzufügen"}).click();
    const last=items.locator("input").last();
    await last.fill("QA Portfolio");
    await preview.getByText("QA Portfolio",{exact:true}).waitFor();
    await items.getByRole("button",{name:/Nach oben/}).last().click();
    assert.equal(await items.locator("input").nth(await items.locator("input").count()-2).inputValue(),"QA Portfolio");
    const attachments=page.locator("#cover-showBeilagenOnCover");
    await attachments.uncheck();
    await preview.getByText("QA Portfolio",{exact:true}).waitFor({state:"hidden"});
    await attachments.check();
    await preview.getByText("QA Portfolio",{exact:true}).waitFor();
    if(prefix) await page.screenshot({path:`${prefix}-details-${width}.png`,animations:"disabled"});
    await page.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");await page.reload();
    await preview.getByText("QA Portfolio",{exact:true}).waitFor();
    await preview.getByText("QA Betrieb",{exact:true}).waitFor();
    await page.locator("#editor-menu").click();
    await page.locator('[data-editor-open="cv"]').click();
    assert.equal(await preview.locator('[data-document="cover"]').count(),0);
    await preview.locator('[data-document="cv"]').first().waitFor();
    await page.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");await page.reload();
    await preview.locator('[data-document="cv"]').first().waitFor();
    await page.locator("#editor-download").click();
    await page.getByRole("dialog",{name:"Dossier herunterladen"}).waitFor();
    await page.keyboard.press("Escape");
    assert.equal(await page.locator("#editor-download").evaluate(el=>document.activeElement===el),true);
    if (width===1280) {
      await page.locator("#editor-download").click();
      const [file]=await Promise.all([page.waitForEvent("download"),
        page.getByRole("button",{name:"PDF herunterladen",exact:true}).click()]);
      assert.match(file.suggestedFilename(),/^Bewerbungsdossier – .*QA Betrieb\.pdf$/);
      await page.getByRole("dialog",{name:"Dossier herunterladen"}).waitFor({state:"hidden"});
    }
    await page.locator("#editor-home").click();
    assert.equal(await page.locator("[data-dossier-sheet-stack]").isVisible(),true);
    assert.equal(await page.locator("#preview [data-document]").count(),3);
    assert.deepEqual(errors,[]);
    assert.deepEqual(outbound,[]);
    await page.close();
  }
  console.log("PASS: editor navigation, single-part preview, form overlay, desktop zoom, live updates, reload, download and back to overview.");
} finally { await browser.close(); }
