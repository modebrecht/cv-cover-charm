import assert from "node:assert/strict";
import {writeFileSync} from "node:fs";
import {captureModernWebAnchors,screenshotModernWebSheets} from "./modern-anchor-probes.mjs";
import {resolve} from "node:path";
import {pathToFileURL} from "node:url";
import {modernQaFixture} from "./modern-qa-fixture.mjs";

const [url,output,variant,anchorTarget,webImagePrefix,viewportWidth]=process.argv.slice(2);
if (!url?.endsWith("/") || !output) throw new Error("Pass the static subfolder URL and an output prefix.");
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE
  ? pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href : "playwright");
const browser=await chromium.launch(process.env.CHROMIUM_BIN?{executablePath:process.env.CHROMIUM_BIN}:{});
try {
  const page=await browser.newPage({viewport:{width:viewportWidth ? Number(viewportWidth) : (webImagePrefix ? 1280 : 390),height:844},deviceScaleFactor:webImagePrefix ? 2 : 1});
  const errors=[],outbound=[];
  page.on("pageerror",e=>errors.push(e.message));
  page.on("request",r=>{
    if(!r.url().startsWith(url) && !/^(data|blob):/.test(r.url())) outbound.push(r.url());
  });
  await page.goto(url);
  const fixture=modernQaFixture(variant);
  await page.locator("#load").setInputFiles({
    name:"fixture.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(fixture)),
  });
  await page.locator('#preview [data-document="cv"][data-cv-pagination="ready"]').first().waitFor();
  if (anchorTarget) writeFileSync(anchorTarget,
    JSON.stringify(await captureModernWebAnchors(page,"standalone"),null,2)+"\n");
  if (webImagePrefix) await screenshotModernWebSheets(page,"standalone",webImagePrefix);
  const practice=page.locator('[data-document="cv"] [data-cv-section="erfahrung"] .paper-row');
  assert.equal(await practice.count(),fixture.cv.data.erfahrung.length);
  assert((await practice.last().textContent()).includes(fixture.cv.data.erfahrung.at(-1).titel));
  const columns=await practice.first().evaluate(row=>{
    const paper=row.closest(".paper").getBoundingClientRect();
    const date=row.querySelector('[data-cv-entry="date"]');
    const title=row.querySelector('[data-cv-entry="title"]');
    if (!date || !title) throw new Error("Missing dated practice layout");
    const a=date.getBoundingClientRect(), b=title.getBoundingClientRect();
    return {dateWidth:a.width*210/paper.width,gap:(b.left-a.right)*210/paper.width,
      date:date.textContent,title:title.textContent};
  });
  assert(Math.abs(columns.dateWidth-20.7)<0.1 && Math.abs(columns.gap-3.6)<0.1,JSON.stringify(columns));
  assert.equal(columns.date,fixture.cv.data.erfahrung[0].zeit);
  assert.equal(columns.title,fixture.cv.data.erfahrung[0].titel);
  if (variant === "long" || variant === "margins") {
    const fragments=await page.evaluate(async fixture => {
      const {renderDocuments}=await import("./document-view.mjs");
      const {modernAuthoredCv}=await import("./native-docx.mjs");
      const raw=document.createElement("div");
      renderDocuments(raw,fixture,null,modernAuthoredCv(fixture),null);
      const storyText=(pages,side,selector)=>pages.flatMap(page=>[...
        page.querySelectorAll(`[data-cv-story="${side}"] ${selector}`)].map(node=>node.textContent));
      const snapshot=pages=>["side","main"].flatMap(side=>[".paper-row",".paper-label"]
        .map(selector=>storyText(pages,side,selector)));
      const pages=[...document.querySelectorAll('#preview [data-document="cv"]')];
      return {before:snapshot([...raw.querySelectorAll('[data-document="cv"]')]),after:snapshot(pages),
        count:pages.length,heights:pages.map(p=>p.getBoundingClientRect().height*210/p.getBoundingClientRect().width),
        sideCounts:pages.map(p=>storyText([p],"side",".paper-row").length),pageNumbers:pages.map(p=>+p.dataset.cvPage)};
    },fixture);
    assert.deepEqual(fragments.after,fragments.before);
    assert.equal(fragments.count,variant === "long" ? 2 : 1);
    assert.deepEqual(fragments.pageNumbers,Array.from({length:fragments.count},(_,i)=>i+1));
    assert(fragments.heights.every(h=>Math.abs(h-297)<=1),JSON.stringify(fragments.heights));
    if (variant === "long") assert(fragments.sideCounts[0]>0 && fragments.sideCounts[1]===0,JSON.stringify(fragments.sideCounts));
  }
  const authoredCv=page.locator('[data-document="cv"]');
  const cvHeader=authoredCv.first().locator('.letter-authored-header');
  const bodyContact=await authoredCv.locator('[data-cv-section="kontakt"]').textContent();
  if (variant === "no-header") {
    assert.equal(await cvHeader.count(),0);
    assert.match(bodyContact,/Dorfstrasse 12/);
  } else {
    const expected=variant === "local-contact" ? /Neu: Rosenweg 15/ : /Dorfstrasse 12/;
    assert.match(await cvHeader.textContent(),expected);
    assert.doesNotMatch(bodyContact,expected);
    if (variant === "local-contact") assert.doesNotMatch(await cvHeader.textContent(),/Dorfstrasse 12/);
  }
  assert.match(bodyContact,/14\.03\.2010/);
  if (variant === "cabin") {
    const cv=page.locator('[data-document="cv"]');
    assert.match(await cv.evaluate(e=>getComputedStyle(e).fontFamily),/^Cabin,/);
    const loaded=await page.evaluate(async()=>{
      const shapes=["400","700","italic 400","italic 700"];
      return Promise.all(shapes.map(async shape=>{
        const faces=await document.fonts.load(shape+' 12pt Cabin',"ÄäÖöÜüé");
        return faces.length===1 && faces[0].status==="loaded";
      }));
    });
    assert.deepEqual(loaded,[true,true,true,true]);
  }
  for (const [id,extension] of [["#native-docx","docx"],["#browser-pdf","pdf"]]) {
    await page.locator(id+":enabled").waitFor();
    const [download]=await Promise.all([page.waitForEvent("download"),page.locator(id).click()]);
    await download.saveAs(output+"."+extension);
  }
  assert.deepEqual(outbound,[]);
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({variant:variant??"standard",practiceRows:await practice.count()}));
}finally{
  await browser.close();
}
