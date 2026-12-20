import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve} from "node:path";
import {transferToCover} from "../../standalone/cover-transfer.mjs";
import {citrusQaFixture} from "./citrus-qa-fixture.mjs";

const [url,out] =process.argv.slice(2);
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
  const cover=page.locator('.editor-preview [data-document="cover"]');
  const field=cover.locator('[data-cover-block="beilagenTitel"]');
  await field.getByText("Beilagen",{exact:true}).waitFor();
  const scopedWidth=await field.evaluate(el=>el.getBoundingClientRect().width);
  async function download(format) {
    await open.click();
    await dialog.getByRole("radio",{name:format==="DOCX"?/DOCX/:/PDF/}).click();
    const [file]=await Promise.all([
      page.waitForEvent("download",{timeout:10000}).catch(async error=>{
        console.error(await dialog.count()?await dialog.innerText():"Dialog closed"); throw error;
      }),
      dialog.getByRole("button",{name:format+" herunterladen",exact:true}).click()
    ]);
    await dialog.waitFor({state:"hidden"});
    return file;
  }
  for (const format of ["PDF","DOCX"]) {
    const file=await download(format);
    assert.ok(file.suggestedFilename().endsWith("."+format.toLowerCase()));
    if (out) await file.saveAs(`${out}-110.${format.toLowerCase()}`);
  }
  // A manually widened box must still be rejected rather than silently altered.
  fixture.cover.layout={...fixture.cover.layout,citrus:{...fixture.cover.layout?.citrus,
    beilagenTitel:{...fixture.cover.layout?.citrus?.beilagenTitel,x:60,w:123}}};
  await load();
  await page.waitForFunction(width=>document.querySelector('.editor-preview [data-cover-block="beilagenTitel"]').getBoundingClientRect().width>width,scopedWidth);
  await open.click();
  await dialog.getByRole("radio",{name:/DOCX/}).click();
  await dialog.getByRole("button",{name:"DOCX herunterladen",exact:true}).click();
  const message=dialog.getByRole("alert");
  await message.waitFor({state:"visible",timeout:8000});
  assert.match(await message.textContent(),/Word-Titelblatt.*«Beilagen».*«Lehrbeginn»/);
  await page.keyboard.press("Escape");
  fixture.cover.fontScale=1.2;
  delete fixture.cover.layout.citrus.beilagenTitel;
  await load();
  await page.waitForFunction(()=>!document.querySelector("#native-docx").disabled);
  const docx=await download("DOCX");
  assert.match(docx.suggestedFilename(),/\.docx$/);
  if (out) await docx.saveAs(out+"-100.docx");
  assert.deepEqual(errors,[]);
  assert.deepEqual(requests,[]);
  console.log("PASS: Citrus PDF and editable DOCX at 110%; manual overlap still rejected; 100% retains editable export.");
} finally { await browser.close(); }
