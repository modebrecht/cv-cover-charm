import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve} from "node:path";
import {citrusQaFixture} from "./citrus-qa-fixture.mjs";

const [url,output,mode,variant="brief"]=process.argv.slice(2);
if (!url?.endsWith("/") || !output) throw Error("Pass the local standalone URL and a result prefix.");
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE
  ? pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href : "playwright");
const browser=await chromium.launch(process.env.CHROMIUM_BIN ? {executablePath:process.env.CHROMIUM_BIN} : {});
const fixture=citrusQaFixture();
const templateName=({human:"Human",serioes:"Seriös",brief:"Brief",warm2:"Warm 2",horizon:"Horizon",orbit:"Orbit",diagonal:"Diagonal",violetPulse:"Violet Pulse",ribbon:"Ribbon",cove:"Cove",sunrise:"Sunrise",ledger:"Ledger",prism:"Prism",gallery:"Gallery",edge:"Edge",colorful:"Petrol",studio3:"Studio 3",studio2:"Studio 2",forestFlow:"Forest Flow",aurora:"Aurora",monoLuxe:"Mono Luxe",glow:"Glow",terracotta:"Kolumne",neon:"Neon",verlauf:"Verlauf",verlauf2:"Verlauf 2",verlauf3:"Verlauf 3",klassisch:"Editorial",freundlich:"Warm",edel:"Edel",edelDark:"Edel Dark",blockig:"Blockig",welle:"Horizont",pastell:"Rahmen",sonne:"Sonne",studio:"Studio"})[variant];
const subject=templateName+" Motivationsschreiben Test";
fixture.letter.design.template=variant;
if (variant==="freundlich" && process.env.CV_WARM_CABIN==="1") fixture.letter.design.font=fixture.letter.design.fontOverride="freundlich";
if (variant==="pastell" && process.env.CV_PASTELL_TIMES==="1") fixture.letter.design.font=fixture.letter.design.fontOverride="times";
if (variant==="welle" && process.env.CV_WELLE_TIMES==="1") fixture.letter.design.font=fixture.letter.design.fontOverride="times";
if (["edel","edelDark"].includes(variant) && process.env.CV_EDEL_TIMES==="1") fixture.letter.design.font=fixture.letter.design.fontOverride="times";
if (variant==="klassisch" && process.env.CV_EDITORIAL_TIMES==="1") fixture.letter.design.font=fixture.letter.design.fontOverride="times";
if (["human","warm2","horizon","orbit","diagonal","violetPulse","ribbon","cove","sunrise","ledger","prism","gallery","edge","colorful","studio3","studio2","forestFlow","aurora","monoLuxe","glow","terracotta","neon","verlauf","verlauf2","verlauf3","klassisch","freundlich","edel","edelDark","blockig","welle","pastell","sonne","studio"].includes(variant)) fixture.cover.template=variant;
fixture.letter.data.betreff=subject;
if (["diagonal","violetPulse","ribbon","cove","sunrise","ledger","prism","gallery","edge","colorful","studio3","studio2","forestFlow","aurora","monoLuxe","glow","terracotta","neon","verlauf","verlauf2","verlauf3","klassisch","freundlich","edel","edelDark","blockig","welle","pastell","sonne","studio"].includes(variant)) fixture.letter.design.colors={};
if (variant==="horizon") {
  fixture.letter.design.colors={primary:"#0b1f4d",secondary:"#1844a0",bg:"#f6f9ff",ink:"#172554"};
  fixture.cv.design.template=variant;
  fixture.cv.design.colors={...fixture.letter.design.colors};
}
if (mode==="compact" && variant==="horizon") {
  fixture.chrome={...fixture.chrome,sync:false,
    cv:{...fixture.chrome.shared,headerMode:"contact"},
    letter:{...fixture.chrome.shared,headerMode:"compact"}};
} else if (mode==="compact" || mode==="compact-shared") fixture.chrome.shared.headerMode="compact";
try {
  for (const width of [390,1280]) {
    const p=await browser.newPage({viewport:{width,height:920}});
    const errors=[],outbound=[];
    p.on("pageerror",e=>errors.push(e.message));
    p.on("request",r=>{if(!r.url().startsWith(url)&&!/^(blob|data):/.test(r.url())) outbound.push(r.url());});
    await p.goto(url);
    await p.locator("#load").setInputFiles({name:variant+".json",mimeType:"application/json",
      buffer:Buffer.from(JSON.stringify(fixture))});
    const sheet=p.locator(`#preview [data-document="letter"][data-template="${variant}"]`);
    await sheet.getByText(subject,{exact:true}).waitFor();
    await p.locator('[data-open-part="letter"]').click();
    const template=p.getByRole("tab",{name:"Gestalten"});
    await template.click();
    const choices=p.locator("#letter-template-options");
    const selectedTemplate=choices.getByRole("button",{name:templateName,exact:true});
    assert.equal(await selectedTemplate.getAttribute("aria-pressed"),"true");
    await choices.getByRole("button",{name:"Citrus",exact:true}).click();
    await p.locator('#preview [data-document="letter"][data-template="citrus"]').waitFor();
    await selectedTemplate.click();
    await sheet.getByText(subject,{exact:true}).waitFor();
    if (variant==="freundlich") {
      // Switching the template applies its recommended chrome. Reload the
      // exact input to measure both saved modes instead of the new default.
      await p.reload();
      await p.locator("#load").setInputFiles({name:variant+".json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(fixture))});
      await sheet.getByText(subject,{exact:true}).waitFor();
      if (await p.locator('[data-open-part="letter"]').isVisible()) await p.locator('[data-open-part="letter"]').click();
    }
    const render=p.locator('.editor-preview [data-document="letter"]');
    await render.getByText("Freundliche Grüsse",{exact:true}).waitFor();
    if (variant!=="freundlich") await template.evaluate(el=>el.blur());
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
  console.log(`PASS: ${templateName} letter import, switching, live preview, PDF and editable DOCX.`);
} finally {await browser.close();}
