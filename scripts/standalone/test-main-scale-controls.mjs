import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve} from "node:path";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
import {savedDossier,waitForPersisted} from "./persisted-dossier.mjs";
const engines=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const engine=process.env.CV_BROWSER_ENGINE??"chromium",binary=engine==="webkit"?process.env.WEBKIT_BIN:process.env.CHROMIUM_BIN;
const browser=await engines[engine].launch(binary?{executablePath:binary}:{});
try{for(const width of [390,1280]){
 const p=await browser.newPage({viewport:{width,height:900},hasTouch:width===390});const f=modernQaFixture();
 f.cover.fontScale=1;Object.assign(f.cv.design,{titleScale:1.08,headingScale:1.06,bodyScale:1.03});
 await p.goto(process.argv[2]);await p.locator("#load").setInputFiles({name:"scale.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});
 await p.waitForFunction(()=>!document.querySelector("#native-docx").disabled);await p.locator('[data-open-part="cover"]').click();await p.getByRole("tab",{name:"Gestalten",exact:true}).click();
 const cover=p.locator("#cover-typography");if(!await cover.locator("xpath=ancestor::details[1]").evaluate(e=>e.open))await cover.locator("xpath=ancestor::details[1]/summary").click();
 const range=p.locator("#cover-design-fontScale");assert.equal(await range.inputValue(),"83");assert.equal(await range.getAttribute("aria-valuetext"),"83 %");assert.equal((await savedDossier(p)).cover.fontScale,1);
 await range.fill("110");await waitForPersisted(p,j=>Math.abs(j.cover.fontScale-1.32)<1e-9);await cover.getByRole("button",{name:"100 %"}).click();await waitForPersisted(p,j=>j.cover.fontScale===1.2);
 await p.locator("#editor-home").click();await p.locator('[data-open-part="cv"]').click();await p.getByRole("tab",{name:"Gestalten",exact:true}).click();const card=p.locator("#cv-typography");if(!await card.locator("xpath=ancestor::details[1]").evaluate(e=>e.open))await card.locator("xpath=ancestor::details[1]/summary").click();
 const expected=[["titleScale","108","115",1.15],["headingScale","106","110",1.1],["bodyScale","103","95",.95]];
 for(const [k,start,value,factor] of expected){
   const s=p.locator("#cv-design-"+k);assert.equal(await s.getAttribute("type"),"range");assert.equal(await s.inputValue(),start);assert.equal(await s.getAttribute("aria-valuetext"),start+" %");
   await s.fill(value);await waitForPersisted(p,j=>j.cv.design[k]===factor);assert.equal(await s.getAttribute("aria-valuetext"),value+" %");
 }
 const saved=await savedDossier(p);assert.deepEqual(saved.cv.data,f.cv.data);assert.deepEqual(saved.letter,f.letter);assert.deepEqual(saved.cover.data,f.cover.data);
 await p.reload();if(!await card.isVisible()){await p.getByRole("tab",{name:"Gestalten",exact:true}).click();if(!await card.isVisible())await card.locator("xpath=ancestor::details[1]/summary").click();}
 for(const [k,,value] of expected)assert.equal(await p.locator("#cv-design-"+k).inputValue(),value);
 console.log(width,"imported off-grid percentages, scope preservation, live values, reload passed");await p.close();
}}finally{await browser.close()}
