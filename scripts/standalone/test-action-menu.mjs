import assert from "node:assert/strict";
import {resolve} from "node:path";
import {pathToFileURL} from "node:url";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
const [url,prefix]=process.argv.slice(2);
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
const storage=()=>JSON.parse(localStorage.getItem("cvcc-standalone:v1:"+new URL("./",location.href).pathname));
try {
  for (const [width,part] of [[390,"cv"],[768,"letter"],[1280,"cover"]]) {
    const p=await browser.newPage({viewport:{width,height:900},hasTouch:width<=768});
    const errors=[],outside=[];p.on("pageerror",e=>errors.push(e.message));p.on("console",m=>{if(m.type()==="error")errors.push(m.text())});
    p.on("request",r=>{if(!r.url().startsWith(url)&&!/^(blob|data):/.test(r.url()))outside.push(r.url())});
    const f=modernQaFixture();f.cover.fontScale=1.6;f.cv.design.titleScale=1.2;f.letter.design.bodyFontSizePt=16;
    await p.goto(url);await p.locator("#load").setInputFiles({name:"fixture.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});
    await p.waitForFunction(()=>!document.querySelector("#native-docx").disabled);
    await p.locator(`[data-open-part="${part}"]`).click();
    const menu=p.locator("#standalone-actions");await p.locator("#editor-menu").click();
    await menu.waitFor();
    const b=await menu.boundingBox();
    assert.ok(b && b.x>=7 && b.x+b.width<=width-7 && b.width<=448);
    const visible=await menu.locator("button").evaluateAll(bs=>bs.filter(b=>b.getClientRects().length).map(b=>({label:b.textContent.trim(),height:b.getBoundingClientRect().height,background:getComputedStyle(b).backgroundColor})));
    assert.equal(visible.length,8,JSON.stringify(visible));
    assert.ok(visible.every(v=>v.height>=44 && v.background!=="rgb(37, 78, 128)"));
    assert.equal(await menu.locator("#browser-pdf").isVisible(),false);
    assert.equal(await menu.locator("#native-docx").isVisible(),false);
    assert.equal(await menu.locator("#docx").isVisible(),false);
    if(prefix)await p.screenshot({path:prefix+"-"+width+".png",animations:"disabled"});
    console.log(JSON.stringify({width,part,box:b,visible}));
    const before=await p.evaluate(storage);
    await menu.getByRole("button",{name:"Gestaltung zurücksetzen Eingaben bleiben"}).click();
    await menu.waitFor({state:"hidden"});
    await p.waitForFunction(part=>{const j=JSON.parse(localStorage.getItem("cvcc-standalone:v1:"+new URL("./",location.href).pathname));return part==="cover"?j.cover.fontScale===1.2:part==="cv"?j.cv.design.titleScale!==1.2:j.letter.design.bodyFontSizePt!==16;},part);
    const after=await p.evaluate(storage);
    const semantic=data=>{const copy={...data};if(part==="cv"){delete copy.sectionOrder;delete copy.referencesSideBySide;delete copy.sectionLayouts;}return copy;};
    assert.deepEqual(semantic(after[part].data),semantic(before[part].data));
    for(const other of ["cover","cv","letter"].filter(x=>x!==part))assert.deepEqual(after[other],before[other]);
    await p.locator("#editor-menu").click();await p.evaluate(()=>window.print=()=>document.body.dataset.printTest="yes");
    await menu.locator("#print").click();assert.equal(await p.locator("body").getAttribute("data-print-test"),"yes");
    await menu.waitFor({state:"hidden"});
    await p.locator("#editor-download").click();await p.getByRole("dialog",{name:"Dossier herunterladen"}).waitFor();
    const print=p.locator("#export-print");await p.locator(".export-check summary").click();assert.equal(await print.isVisible(),true);
    await p.locator("#export-close").click();
    assert.deepEqual(errors,[]);assert.deepEqual(outside,[]);
    await p.close();
  }
}finally{await browser.close()}
