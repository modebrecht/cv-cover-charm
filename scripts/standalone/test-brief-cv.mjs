import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve} from "node:path";
import {briefCvQaFixture} from "./brief-cv-qa-fixture.mjs";

const [url,output,variant,template="brief",headerMode]=process.argv.slice(2);
if (!url?.endsWith("/") || !output) throw Error("Pass the local standalone URL and a result prefix.");
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE
  ? pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href : "playwright");
const browser=await chromium.launch(process.env.CHROMIUM_BIN ? {executablePath:process.env.CHROMIUM_BIN} : {});
const fixture=briefCvQaFixture(variant,template);
if (headerMode==="compact") fixture.chrome.shared.headerMode="compact";
try {
  for (const width of [390,1280]) {
    const p=await browser.newPage({viewport:{width,height:920}});
    const errors=[],outbound=[];
    p.on("pageerror",e=>errors.push(e.message));
    p.on("request",r=>{if(!r.url().startsWith(url)&&!/^(blob|data):/.test(r.url())) outbound.push(r.url());});
    await p.goto(url);
    await p.locator("#load").setInputFiles({name:"brief.json",mimeType:"application/json",
      buffer:Buffer.from(JSON.stringify(fixture))});
    const sheet=p.locator(`#preview [data-document="cv"][data-template="${template}"]`);
    await sheet.getByText(fixture.cv.data.titel,{exact:true}).waitFor();
    await p.locator('[data-open-part="cv"]').click();
    await p.getByRole("tab",{name:"Gestalten"}).click();
    const title=p.locator("#cv-design-title");
    await title.uncheck();
    assert.equal(await sheet.getByText(fixture.cv.data.titel,{exact:true}).count(),0);
    await title.check();
    await sheet.getByText(fixture.cv.data.titel,{exact:true}).waitFor();
    const render=p.locator('.editor-preview [data-document="cv"]').first();
    await render.locator(".citrus-cv-name").waitFor();
    assert.equal(await render.locator(".citrus-cv-surface").count(),0);
    if (!["human","horizon","orbit","diagonal","violetPulse","cove","sunrise","ledger","prism","colorful","studio3","studio2","forestFlow","edel","edelDark"].includes(template)) assert.equal(await render.evaluate(el=>getComputedStyle(el).backgroundColor),"rgb(255, 255, 255)");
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
  console.log(`PASS: ${template} CV import, title settings, live preview, PDF and editable DOCX.`);
} finally {await browser.close();}
