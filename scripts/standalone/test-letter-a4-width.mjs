import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve} from "node:path";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
const fixture=modernQaFixture();
fixture.cover.template=fixture.cv.design.template=fixture.letter.design.template="ledger";
fixture.cover.font=fixture.cv.design.font=fixture.letter.design.font=fixture.letter.design.fontOverride="sans";
fixture.cv.portableState.layout="classic";
fixture.letter.design.colors={};
fixture.pageMargins={cv:{top:12,right:21,bottom:1,left:21},letter:{top:12,right:28,bottom:12,left:37}};
const inspect=async(p,selector)=>p.locator(selector).evaluate(root=>{
  const page=root.querySelector('[data-document=letter]')||root;
  const body=page.querySelector('.letter-authored-body');
  const rows=[...body.children].filter(row=>row.textContent.trim()).map(row=>{
    const range=document.createRange();range.selectNodeContents(row);
    return new Set([...range.getClientRects()].filter(r=>r.width>0).map(r=>Math.round(r.y*100)/100)).size;
  });
  return {width:parseFloat(getComputedStyle(page).width),rows};
});
try{
  const p=await browser.newPage({viewport:{width:1440,height:900}});
  await p.goto(process.argv[2]);
  await p.locator('#load').setInputFiles({name:'ledger-margins.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(fixture))});
  await p.waitForFunction(()=>!document.querySelector('#native-docx').disabled);
  await p.evaluate(()=>document.fonts.ready);
  const source=await inspect(p,'#preview');
  assert.ok(Math.abs(source.width-210*96/25.4)<.025,JSON.stringify(source));
  assert.deepEqual(source.rows,[3,2,2],"borderline Ledger paragraph must occupy two lines at the true A4 width");
  const home=await inspect(p,'[data-stack-part=letter] .home-paper');
  assert.equal(home.width,source.width);assert.deepEqual(home.rows,source.rows);
  await p.locator('[data-open-part=letter]').click();
  await p.locator('#editor-sheets [data-document=letter]').waitFor({state:'visible'});
  for(const width of [1440,768,390]){
    await p.setViewportSize({width,height:900});
    await p.waitForFunction(()=>Number(document.querySelector('.editor-preview').style.getPropertyValue('--editor-scale'))>0);
    const editor=await inspect(p,'#editor-sheets');
    assert.equal(editor.width,source.width);assert.deepEqual(editor.rows,source.rows);
    console.log(JSON.stringify({width,source,editor,home}));
  }
}finally{await browser.close()}
