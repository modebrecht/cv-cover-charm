import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve} from "node:path";
import {transferToCover} from "../../standalone/cover-transfer.mjs";
import {citrusQaFixture} from "./citrus-qa-fixture.mjs";

const [url]=process.argv.slice(2);
if (!url?.endsWith("/")) throw new Error("Pass the static package URL.");
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE
  ? pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href : "playwright");
const browser=await chromium.launch(process.env.CHROMIUM_BIN ? {executablePath:process.env.CHROMIUM_BIN} : {});
try {
  const page=await browser.newPage({viewport:{width:1280,height:844}});
  const errors=[], requests=[];
  page.on("pageerror",error=>errors.push(error.message));
  page.on("request",request=>{if(!request.url().startsWith(url)&&!/^(blob|data):/.test(request.url()))requests.push(request.url());});
  await page.goto(url);
  const original=citrusQaFixture();
  original.letter.data.betreff="Bewerbung um eine Lehrstelle als QA Beruf";
  const fixture=transferToCover(original);
  fixture.cover.fontScale=1.32; // 110% of Main's 1.2 scale.
  fixture.cover.colors.citrus.primary="#25638a";
  const load=()=>page.locator("#load").setInputFiles({name:"geometry.json",mimeType:"application/json",
    buffer:Buffer.from(JSON.stringify(fixture))});
  await load();
  await page.locator('[data-open-part="cover"]').click();
  const open=page.locator("#editor-download");
  const dialog=page.getByRole("dialog");
  await open.click();
  await dialog.getByRole("radio",{name:/DOCX/}).click();
  await dialog.getByRole("button",{name:"DOCX herunterladen",exact:true}).click();
  const message=dialog.getByRole("alert");
  await message.waitFor({state:"visible",timeout:8000}).catch(async error=>{console.error(await dialog.count() ? await dialog.innerText() : "Dialog already closed");throw error;});
  assert.match(await message.textContent(),/Word-Titelblatt.*«Beilagen».*«Lehrbeginn»/);
  const cover=page.locator('.editor-preview [data-document="cover"]');
  await cover.getByText("QA Beruf",{exact:true}).waitFor();
  await dialog.getByRole("radio",{name:/PDF/}).click();
  const [pdf]=await Promise.all([page.waitForEvent("download"),dialog.getByRole("button",{name:"PDF herunterladen",exact:true}).click()]);
  assert.match(pdf.suggestedFilename(),/\.pdf$/);
  await dialog.waitFor({state:"hidden"});
  fixture.cover.fontScale=1.2;
  await load();
  await page.waitForFunction(()=>!document.querySelector("#native-docx").disabled);
  await open.click();
  await dialog.getByRole("radio",{name:/DOCX/}).click();
  const [docx]=await Promise.all([page.waitForEvent("download"),dialog.getByRole("button",{name:"DOCX herunterladen",exact:true}).click()]);
  assert.match(docx.suggestedFilename(),/\.docx$/);
  assert.deepEqual(errors,[]);
  assert.deepEqual(requests,[]);
  console.log("PASS: Citrus 110% overlap says which fields collide; PDF remains available; editable DOCX returns at 100%.");
} finally { await browser.close(); }
