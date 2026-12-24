import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve} from "node:path";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
import {waitForPersisted} from "./persisted-dossier.mjs";
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const b=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
try{
 const p=await b.newPage({viewport:{width:1280,height:900}});
 const f=modernQaFixture();f.cover.customs=[];f.cover.layout={};
 await p.goto(process.argv[2]);await p.locator("#load").setInputFiles({name:"font.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});await p.waitForFunction(()=>!document.querySelector("#native-docx").disabled);
 await p.locator('[data-open-part="cover"]').click();await p.locator("#cover-tab-design").click();
 const tools=p.locator("#cover-element-tools");await tools.waitFor({state:"attached"});
 const d=tools.locator("xpath=ancestor::details[1]");if(!await d.evaluate(e=>e.open))await d.locator(":scope > summary").click();
 const profession=tools.locator('[data-free-choice="beruf"]'),stock=profession.locator("xpath=ancestor::details[1]");if(!await stock.evaluate(e=>e.open))await stock.locator(":scope > summary").click();
 await profession.click();
 const size=p.locator("#cover-element-size"),actual=p.locator("#cover-element-actual-size");
 const read=async()=>({control:Number(await size.inputValue()),actual:await actual.textContent(),base:Number(await size.getAttribute("data-base-size")),factor:Number(await size.getAttribute("data-size-factor")),dom:await p.locator('#preview [data-cover-block="beruf"]').evaluate(e=>parseFloat(getComputedStyle(e).fontSize)*.75)});
 const a=await read();assert.ok(Math.abs(Number(a.actual.match(/[\d.]+/)[0])-a.dom)<.11);
 const scale=p.locator("#cover-design-fontScale");await scale.evaluate(e=>{e.value="150";e.dispatchEvent(new Event("input",{bubbles:true}));});
 await waitForPersisted(p,v=>Math.abs(v.cover.fontScale-1.8)<.01);
 const c=await read();assert.equal(c.base,a.base);assert.ok(c.control>a.control&&c.dom>a.dom);assert.ok(Math.abs(Number(c.actual.match(/[\d.]+/)[0])-c.dom)<.11);
 await tools.getByRole("button",{name:"Grösser",exact:true}).click();
 await p.waitForFunction(()=>Number(document.querySelector("#cover-element-size")?.dataset.baseSize)>36);
 const larger=await read();assert.ok(larger.dom>c.dom);
 await tools.getByRole("button",{name:"Kleiner",exact:true}).click();
 await p.waitForTimeout(150);const smaller=await read();assert.ok(smaller.dom<larger.dom);
 console.log(JSON.stringify({default:a,scaled:c,larger,smaller}));
}finally{await b.close()}
