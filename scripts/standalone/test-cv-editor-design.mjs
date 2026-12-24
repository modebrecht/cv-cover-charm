import {savedDossier} from "./persisted-dossier.mjs";
import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve} from "node:path";
import {citrusQaFixture} from "./citrus-qa-fixture.mjs";

const [url,output]=process.argv.slice(2);
if (!url?.endsWith("/")) throw new Error("Pass the static package URL.");
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE
  ? pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href : "playwright");
const browser=await chromium.launch(process.env.CHROMIUM_BIN?{executablePath:process.env.CHROMIUM_BIN}:{});
try {
  for (const width of [390,1280]) {
    const p=await browser.newPage({viewport:{width,height:920}});
    const errors=[], outbound=[];
    p.on("pageerror",error=>errors.push(error.message));
    p.on("request",r=>{if (!r.url().startsWith(url) && !/^(blob|data):/.test(r.url())) outbound.push(r.url());});
    const draft=citrusQaFixture();
    await p.goto(url);
    await p.locator("#load").setInputFiles({name:"citrus.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(draft))});
    await p.locator('#preview [data-template="citrus"][data-document="cv"]').waitFor();
    await p.locator('[data-open-part="cv"]').click();
    const panel=p.locator('#editor-panel [data-editor-part="cv"]');
    const fill=panel.getByRole("tab",{name:"Ausfüllen"});
    const design=panel.getByRole("tab",{name:"Gestalten"});
    const person=panel.locator('[data-cv-form-group="person"]');
    const photo=panel.locator('[data-cv-form-group="photo"]');
    assert.equal(await fill.getAttribute("aria-selected"),"true");
    assert.equal(await person.isVisible(),true);
    assert.equal(await photo.isVisible(),false);
    assert.equal(await person.locator("#cv-person-vorname").inputValue(),draft.cv.data.person.vorname);
    await photo.locator("..").getByText("Foto",{exact:true}).first().click();
    assert.equal(await photo.isVisible(),true);
    await photo.locator("..").getByText("Foto",{exact:true}).first().click();
    if (output) await p.screenshot({path:`${output}-${width}.png`,animations:"disabled"});
    await fill.focus();
    await p.keyboard.press("ArrowRight");
    assert.equal(await design.getAttribute("aria-selected"),"true");
    assert.equal(await person.isVisible(),false);
    const title=panel.getByRole("checkbox",{name:"Dokumenttitel anzeigen"});
    const rubric=panel.locator("#cv-rubric-typography").locator("..");
    if(!await rubric.evaluate(e=>e.open))await rubric.locator("summary").click();
    const lines=panel.locator("#cv-rubric-headingRule");
    const cv=p.locator('.editor-preview [data-document="cv"]');
    assert.ok(await cv.locator("[data-cv-accent=section]").count()>0);
    assert.equal(await cv.locator(".citrus-cv-label").count(),1);
    await title.uncheck();
    await cv.locator(".citrus-cv-label").waitFor({state:"detached"});
    await lines.selectOption("none");
    await cv.locator("[data-cv-accent=section]").first().waitFor({state:"detached"});
    await p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");await p.reload();
    await design.click();
    assert.equal(await lines.inputValue(),"none");
    assert.equal(await title.isChecked(),false);
    const persisted=await savedDossier(p);
    assert.deepEqual(persisted.cv.data,draft.cv.data);
    assert.deepEqual(persisted.cover,draft.cover);
    assert.deepEqual(persisted.letter,draft.letter);
    if(!await rubric.evaluate(e=>e.open))await rubric.locator("summary").click();
    await lines.selectOption("full");
    await title.check();
    await cv.locator(".citrus-cv-label").waitFor();
    await cv.locator("[data-cv-accent=section]").first().waitFor();
    const stored=()=>savedDossier(p);
    for (const [name,id,layout] of [["Modern","modern","modern"],["Brief","brief","classic"],
      ["Seriös","serioes","classic"],["Citrus","citrus","classic"]]) {
      const choice=panel.getByRole("button",{name,exact:true});
      await choice.click();
      const sheet=p.locator(`.editor-preview [data-document="cv"][data-template="${id}"]`).first();
      await sheet.waitFor();
      assert.equal(await choice.getAttribute("aria-pressed"),"true");
      assert.equal(await choice.evaluate(el=>el===document.activeElement),true);
      const saved=await stored();
      assert.equal(saved.cv.design.template,id);
      assert.equal(saved.cv.portableState.layout,layout);
      assert.equal(saved.cv.design.showDocumentTitle,true);
      assert.equal(saved.cv.design.headingRule,"full");
      assert.deepEqual(saved.cv.data,draft.cv.data);
      assert.deepEqual(saved.cv.portableState,{...draft.cv.portableState,layout});
      assert.deepEqual(saved.cover,draft.cover);
      assert.deepEqual(saved.letter,draft.letter);
      if (id==="serioes" && output) {
        await p.screenshot({path:`${output}-vorlagen-${width}.png`,animations:"disabled"});
        if (width===1280) for (const [ext,button] of [["pdf","PDF herunterladen"],["docx","DOCX herunterladen"]]) {
          await p.locator("#editor-download").click();
          await p.getByRole("radio",{name:ext==="docx"?/DOCX/:/PDF/}).click();
          const [file]=await Promise.all([
            p.waitForEvent("download",{timeout:15000}),p.getByRole("button",{name:button,exact:true}).click(),
          ]);
          await file.saveAs(`${output}-switched.${ext}`);
          await p.getByRole("dialog",{name:"Dossier herunterladen"}).waitFor({state:"hidden"});
        }
      }
    }
    await p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");await p.reload();
    await design.click();
    assert.equal(await panel.getByRole("button",{name:"Citrus",exact:true}).getAttribute("aria-pressed"),"true");
    assert.deepEqual(errors,[]);
    assert.deepEqual(outbound,[]);
    await p.close();
  }
  console.log("PASS: grouped CV form and keyboard tabs, saved title/line options, four template switches, preserved data, exports and no outbound requests.");
} finally { await browser.close(); }
