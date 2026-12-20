import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve} from "node:path";
import {citrusQaFixture} from "./citrus-qa-fixture.mjs";

const [url,output]=process.argv.slice(2);
if (!url?.endsWith("/") || !output) throw Error("Pass the local standalone URL and a result prefix.");
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE
  ? pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href : "playwright");
const browser=await chromium.launch(process.env.CHROMIUM_BIN ? {executablePath:process.env.CHROMIUM_BIN} : {});
const fixture=citrusQaFixture();
fixture.cover.template="brief";
fixture.cover.data.beruf="Brief Titelblatt Test";
try {
  for (const width of [390,1280]) {
    const p=await browser.newPage({viewport:{width,height:920}});
    const errors=[],outbound=[];
    p.on("pageerror",e=>errors.push(e.message));
    p.on("request",r=>{if(!r.url().startsWith(url)&&!/^(blob|data):/.test(r.url())) outbound.push(r.url());});
    await p.goto(url);
    await p.locator("#load").setInputFiles({name:"brief.json",mimeType:"application/json",
      buffer:Buffer.from(JSON.stringify(fixture))});
    const sheet=p.locator('#preview [data-document="cover"][data-template="brief"]');
    await sheet.getByText("Brief Titelblatt Test",{exact:true}).waitFor();
    await p.locator('[data-open-part="cover"]').click();
    const template=p.getByRole("tab",{name:"Gestalten"});
    await template.click();
    const choices=p.locator("#cover-template-options");
    const brief=choices.getByRole("button",{name:"Brief",exact:true});
    assert.equal(await brief.getAttribute("aria-pressed"),"true");
    await choices.getByRole("button",{name:"Citrus",exact:true}).click();
    await p.locator('#preview [data-document="cover"][data-template="citrus"]').waitFor();
    await brief.click();
    await sheet.getByText("Brief Titelblatt Test",{exact:true}).waitFor();
    const render=p.locator('.editor-preview [data-document="cover"]');
    assert.equal(await render.evaluate(el=>getComputedStyle(el).backgroundColor),"rgb(255, 255, 255)");
    assert.equal(await render.locator('[data-cover-surface="citrus-card"]').count(),0);
    assert.equal(await render.locator('[data-cover-block="trenner"]').count(),0);
    assert.equal(await render.locator('[data-cover-block="foto"]').evaluate(el=>getComputedStyle(el).borderTopStyle),"solid");
    await template.evaluate(el=>el.blur());
    await p.locator("#editor-form-toggle").click();
    await render.screenshot({path:`${output}-${width}.png`,animations:"disabled"});
    if (width===1280) {
      for(const [ext,name] of [["pdf","PDF herunterladen"],["docx","DOCX herunterladen"]]) {
        await p.locator("#editor-download").click();
        const dialog=p.getByRole("dialog");
        await dialog.getByRole("radio",{name:ext==="pdf"?/PDF/:/DOCX/}).click();
        const [download]=await Promise.all([p.waitForEvent("download",{timeout:20000}).catch(async error=>{
          console.error(await dialog.innerText());throw error;
        }),dialog.getByRole("button",{name,exact:true}).click()]);
        await download.saveAs(`${output}.${ext}`);
      }
      await p.pdf({path:`${output}-print.pdf`,printBackground:true,preferCSSPageSize:true});
    }
    assert.deepEqual(errors,[]);
    assert.deepEqual(outbound,[]);
    await p.close();
  }
  console.log("PASS: Brief title page import, switching, live preview, PDF and editable DOCX.");
} finally {await browser.close();}
