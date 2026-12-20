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
    const lines=panel.getByRole("checkbox",{name:"Rubrikenlinien anzeigen"});
    const cv=p.locator('.editor-preview [data-document="cv"]');
    assert.ok(await cv.locator("[data-cv-accent=section]").count()>0);
    assert.equal(await cv.locator(".citrus-cv-label").count(),1);
    await title.uncheck();
    await cv.locator(".citrus-cv-label").waitFor({state:"detached"});
    await lines.uncheck();
    await cv.locator("[data-cv-accent=section]").first().waitFor({state:"detached"});
    await p.reload();
    await design.click();
    assert.equal(await lines.isChecked(),false);
    assert.equal(await title.isChecked(),false);
    const persisted=await p.evaluate(()=>JSON.parse(localStorage.getItem(
      "cvcc-standalone:v1:" + new URL("./",location.href).pathname)));
    assert.deepEqual(persisted.cv.data,draft.cv.data);
    assert.deepEqual(persisted.cover,draft.cover);
    assert.deepEqual(persisted.letter,draft.letter);
    await lines.check();
    await title.check();
    await cv.locator(".citrus-cv-label").waitFor();
    await cv.locator("[data-cv-accent=section]").first().waitFor();
    assert.deepEqual(errors,[]);
    assert.deepEqual(outbound,[]);
    await p.close();
  }
  console.log("PASS: grouped CV form and keyboard tabs, saved title/line options, live preview and no outbound requests.");
} finally { await browser.close(); }
