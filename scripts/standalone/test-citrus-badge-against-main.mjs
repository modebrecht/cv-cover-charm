import assert from "node:assert/strict";
import {resolve} from "node:path";
import {pathToFileURL} from "node:url";
import {citrusQaFixture} from "./citrus-qa-fixture.mjs";

const [reference,standalone,screenshotPrefix,previous]=process.argv.slice(2);
if (!reference || !standalone?.endsWith("/")) throw new Error("Pass the Main editor URL and standalone package URL.");
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE
  ? pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href : "playwright");
const browser=await chromium.launch(process.env.CHROMIUM_BIN?{executablePath:process.env.CHROMIUM_BIN}:{});
const fixture=citrusQaFixture();
fixture.cover.data.lehrbeginn="August 2028";
async function sample(page,rootSelector,badgeSelector,photo) {
  const badge=page.locator(rootSelector).locator(badgeSelector);
  await badge.waitFor();
  await page.evaluate(()=>document.fonts.ready.then(()=>true));
  if(photo) await badge.screenshot({path:photo,animations:"disabled"});
  return badge.evaluate((el,rootSelector)=>{
    const badge=el.querySelector("div > span");
    const a=el.closest(rootSelector).getBoundingClientRect();
    const b=badge.getBoundingClientRect();
    const s=getComputedStyle(badge);
    let alpha=1;
    for (let layer=badge; layer && layer!==el.parentElement; layer=layer.parentElement)
      alpha*=Number(getComputedStyle(layer).opacity);
    return {text:badge.textContent,color:s.color,background:s.backgroundColor,alpha,
      font:s.fontFamily,weight:s.fontWeight,radius:s.borderRadius,
      width:b.width*210/a.width,height:b.height*210/a.width,
      x:(b.x-a.x)*210/a.width,y:(b.y-a.y)*210/a.width};
  },rootSelector);
}
async function local(url,width,variant,data=fixture) {
  const page=await browser.newPage({viewport:{width,height:920}});
  await page.goto(url);
  await page.addStyleTag({content:"#preview {position:relative;inset:auto;width:min(100%,210mm)}"});
  await page.locator("#load").setInputFiles({name:"citrus.json",mimeType:"application/json",
    buffer:Buffer.from(JSON.stringify(data))});
  const r=await sample(page,'#preview .paper-cover-authored','[data-cover-block="lehrbeginn"]',
    screenshotPrefix ? `${screenshotPrefix}-${variant}-${width}.png` : null);
  await page.close();
  return r;
}
try {
  const page=await browser.newPage({viewport:{width:1400,height:1000}});
  await page.addInitScript(f=>{
    if(localStorage.getItem("titelblatt:v3")) return;
    localStorage.setItem("titelblatt:v3",JSON.stringify(f.cover));
    localStorage.setItem("lebenslauf:v1",JSON.stringify(f.cv));
    localStorage.setItem("anschreiben:v1",JSON.stringify(f.letter));
  },fixture);
  await page.goto(reference);
  const main=await sample(page,'[data-editor-preview-viewport] [data-dossier-document="cover"]','[data-block-id="lehrbeginn"]',
    screenshotPrefix ? `${screenshotPrefix}-main.png` : null);
  const before=previous ? await local(previous,1280,"before") : null;
  const desktop=await local(standalone,1280,"desktop");
  const mobile=await local(standalone,390,"mobile");
  console.log(JSON.stringify({main,before,desktop,mobile},null,2));
  for (const result of [desktop,mobile]) {
    for (const key of ["text","color","background","font","weight","radius"]) assert.equal(result[key],main[key],key);
    assert.ok(Math.abs(result.alpha-main.alpha)<0.005,"muted alpha");
    for (const key of ["x","y","width","height"]) assert.ok(Math.abs(result[key]-main[key])<=2,key+" within 2 mm");
  }
  const edited=structuredClone(fixture);
  edited.cover.layout={citrus:{lehrbeginn:{opacity:.93,weight:700,bg:"#224477"}}};
  const edit=await local(standalone,1280,"override",edited);
  assert.equal(edit.alpha,.93);
  assert.equal(edit.weight,"700");
  assert.equal(edit.background,"rgb(34, 68, 119)");
} finally { await browser.close(); }
