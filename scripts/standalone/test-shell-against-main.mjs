import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve} from "node:path";
import {citrusQaFixture} from "./citrus-qa-fixture.mjs";

const [mainUrl,staticUrl,prefix]=process.argv.slice(2);
if (![mainUrl,staticUrl].every(url=>url?.endsWith("/")) || !prefix)
  throw Error("Pass both local application root URLs and a screenshot path prefix.");
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE
  ? pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href : "playwright");
const browser=await chromium.launch(process.env.CHROMIUM_BIN ? {executablePath:process.env.CHROMIUM_BIN} : {});
const fixture=citrusQaFixture();
const scene="[data-dossier-sheet-stack]";
try {
  for (const width of [390,1280]) {
    const measurements={};
    for (const [label,url] of [["main",mainUrl],["standalone",staticUrl]]) {
      const isMain=label==="main";
      const page=await browser.newPage({viewport:{width,height:920},hasTouch:width===390});
      const errors=[];
      page.on("pageerror",error=>errors.push(error.message));
      // Use the product import on both sides, including saved portable
      // CV geometry and shared chrome, not just the three content records.
      if (isMain) page.on("dialog",dialog=>dialog.accept());
      await page.goto(url);
      const [chooser]=await Promise.all([page.waitForEvent("filechooser"),
        page.getByRole("button",{name:"Dossier öffnen",exact:true}).click()]);
      await chooser.setFiles({name:"citrus.json",mimeType:"application/json",
        buffer:Buffer.from(JSON.stringify(fixture))});
      const stack=page.locator(scene);
      await stack.locator('[data-stack-source="saved"]').first().waitFor();
      await page.waitForFunction(scene=>document.querySelectorAll(scene+' [data-stack-source="saved"]').length===3,scene);
      await page.evaluate(async scene=>{
        await document.fonts.ready;
        await Promise.all([...document.querySelectorAll(scene+" img")].map(img=>img.decode()));
      },scene);
      assert.match(await stack.textContent(),/Citrus Lebenslauf Test/i);
      if (!isMain) {
        assert.equal(await page.locator("#standalone-actions").isVisible(),false);
        assert.equal(await page.locator("#editor-panel").isVisible(),false);
      }
      await page.screenshot({path:`${prefix}-${label}-${width}-home.png`,animations:"disabled"});
      measurements[label]={stack:await stack.boundingBox(),nav:await page.getByRole("navigation",{name:"Dossierteile"}).boundingBox()};
      await page.getByRole("button",{name:"Gesamtdossier herunterladen"}).click();
      const dialog=page.getByRole("dialog");
      await dialog.waitFor();
      if (!isMain) assert.equal(await stack.locator('[data-stack-part="cover"]').isVisible(),false);
      await page.screenshot({path:`${prefix}-${label}-${width}-download.png`,animations:"disabled"});
      measurements[label].dialog=await dialog.boundingBox();
      await page.keyboard.press("Escape");
      await dialog.waitFor({state:"hidden"});
      const navigation=page.getByRole("navigation",{name:"Dossierteile"});
      await navigation.getByRole(isMain ? "link" : "button",{name:"Lebenslauf",exact:true}).click();
      await page.locator(isMain ? "[data-editor-preview-viewport]" : ".editor-preview").first().waitFor();
      await page.evaluate(()=>document.fonts.ready.then(()=>true));
      await page.screenshot({path:`${prefix}-${label}-${width}-cv.png`,animations:"disabled"});
      assert.deepEqual(errors,[]);
      await page.close();
    }
    for (const key of ["stack","nav"]) {
      assert.deepEqual(measurements.standalone[key],measurements.main[key],width+"px "+key);
    }
    assert.equal(measurements.standalone.dialog.width,measurements.main.dialog.width);
    console.log(JSON.stringify({width,...measurements}));
  }
} finally {await browser.close();}
