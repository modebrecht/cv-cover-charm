import assert from "node:assert/strict";
import {resolve} from "node:path";
import {pathToFileURL} from "node:url";
import {citrusQaFixture} from "./citrus-qa-fixture.mjs";

const [mainUrl, staticUrl, prefix, beforeUrl]=process.argv.slice(2);
if (!mainUrl || !staticUrl) throw Error("Pass the Main title editor URL and the static app URL.");
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE
  ? pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href : "playwright");
const browser=await chromium.launch(process.env.CHROMIUM_BIN ? {executablePath:process.env.CHROMIUM_BIN} : {});
const fixture=citrusQaFixture();
const textIds=["kicker","beruf","name","eyebrow","ortDatum",
  "kontaktTitel","kontakt","beilagenTitel","beilagen","anTitel","empfaenger"];
fixture.cover.data.showBetriebOnCover=true;
fixture.cover.data.showBeilagenOnCover=true;

async function collect(page,sheet,attribute,picture) {
  const cover=page.locator(sheet);
  await cover.locator(`[${attribute}="beruf"]`).waitFor();
  await page.evaluate(()=>document.fonts.ready.then(()=>true));
  if (picture) await cover.screenshot({path:picture,animations:"disabled"});
  return cover.evaluate((el,{attribute,textIds})=>{
    const sheet=el.getBoundingClientRect(), mm=210/sheet.width;
    return Object.fromEntries(textIds.map(id=>{
      const block=el.querySelector(`[${attribute}="${id}"]`);
      const content=block.firstElementChild;
      const style=getComputedStyle(content);
      const range=document.createRange();
      const nodes=document.createTreeWalker(block,NodeFilter.SHOW_TEXT);
      const rects=[];
      for (let node; (node=nodes.nextNode());) {
        if (!node.textContent.trim()) continue;
        range.selectNodeContents(node);
        rects.push(...range.getClientRects());
      }
      const x=Math.min(...rects.map(r=>r.x)), y=Math.min(...rects.map(r=>r.y));
      const right=Math.max(...rects.map(r=>r.right));
      // CSS tracking reports px after responsive layout; normalize by font size.
      return [id,{text:block.textContent.trim(),weight:style.fontWeight,
        font:style.fontFamily,transform:style.textTransform,
        tracking:(parseFloat(style.letterSpacing)||0)/parseFloat(style.fontSize),
        x:(x-sheet.x)*mm,y:(y-sheet.y)*mm,w:(right-x)*mm}];
    }));
  },{attribute,textIds});
}
async function local(width,url,label,data=fixture) {
  const page=await browser.newPage({viewport:{width,height:1000}});
  await page.goto(url);
  await page.addStyleTag({content:"#preview {position:relative;inset:auto;width:min(100%,210mm)}"});
  await page.locator("#load").setInputFiles({name:"citrus.json",mimeType:"application/json",
    buffer:Buffer.from(JSON.stringify(data))});
  const result=await collect(page,'#preview .paper-cover-authored','data-cover-block',prefix ? `${prefix}-${label}-${width}.png` : null);
  await page.close();
  return result;
}

try {
  const page=await browser.newPage({viewport:{width:1400,height:1000}});
  await page.addInitScript(f=>{
    if(localStorage.getItem("titelblatt:v3")) return;
    localStorage.setItem("titelblatt:v3",JSON.stringify(f.cover));
    localStorage.setItem("lebenslauf:v1",JSON.stringify(f.cv));
    localStorage.setItem("anschreiben:v1",JSON.stringify(f.letter));
  },fixture);
  await page.goto(mainUrl);
  const main=await collect(page,'[data-editor-preview-viewport] [data-dossier-document="cover"]','data-block-id',prefix ? `${prefix}-main.png` : null);
  const before=beforeUrl ? await local(1280,beforeUrl,"before") : null;
  const desktop=await local(1280,staticUrl,"desktop");
  const mobile=await local(390,staticUrl,"mobile");
  console.log(JSON.stringify({main,before,desktop,mobile},null,2));
  for (const sample of [desktop,mobile]) for (const id of textIds) {
    for (const key of ["text","weight","font","transform"]) assert.equal(sample[id][key],main[id][key],id+" "+key);
    assert.ok(Math.abs(sample[id].tracking-main[id].tracking)<.002,id+" tracking");
    for (const key of ["x","y","w"]) assert.ok(Math.abs(sample[id][key]-main[id][key])<=2,id+" "+key+" within 2 mm");
  }
  const edited=structuredClone(fixture);
  edited.cover.layout={citrus:{beruf:{weight:400,tracking:.15}}};
  const edit=await local(1280,staticUrl,"override",edited);
  assert.equal(edit.beruf.weight,"400");
  assert.ok(Math.abs(edit.beruf.tracking-.15)<.002);
} finally {await browser.close();}
