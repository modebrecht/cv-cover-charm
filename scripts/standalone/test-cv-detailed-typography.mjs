import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve,join} from "node:path";
import {mkdir,writeFile} from "node:fs/promises";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
import {citrusQaFixture} from "./citrus-qa-fixture.mjs";
import {savedDossier} from "./persisted-dossier.mjs";
const [url,out]=process.argv.slice(2);
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
try{
 await mkdir(out,{recursive:true});
 for(const [width,template] of [[390,"modern"],[768,"citrus"],[1280,"studio3"]]){
  const p=await browser.newPage({viewport:{width,height:900},hasTouch:width===390});
  const errors=[];p.on("pageerror",e=>errors.push(e.message));
  const draft=template==="citrus"?citrusQaFixture():modernQaFixture();
  if(template==="studio3"){draft.cv.design.template=template;draft.cv.portableState.layout="classic";}
  await p.goto(url);await p.locator("#load").setInputFiles({name:"qa.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(draft))});
  await p.waitForFunction(()=>!document.querySelector("#native-docx").disabled);const initial=await savedDossier(p);
  await p.locator('[data-open-part="cv"]').click();
  if(await p.locator("#editor-form-toggle").getAttribute("aria-expanded")==="false")await p.locator("#editor-form-toggle").click();
  const panel=p.locator('#editor-panel [data-editor-part="cv"]');
  await panel.getByRole("tab",{name:"Gestalten"}).click();await panel.locator("#cv-name-font").waitFor({state:"attached"});
  for(const id of ["cv-name-typography","cv-doc-title-typography","cv-rubric-typography"]){
    const card=panel.locator("#"+id).locator("..");if(!await card.evaluate(e=>e.open))await card.locator("summary").click();
  }
  const spacing=()=>p.evaluate(()=>{
    const page=document.querySelector('#preview [data-document="cv"]'),w=page.getBoundingClientRect().width;
    const title=page.querySelector(".paper-title,.citrus-cv-label"), group=page.querySelector('[data-cv-section="schule"]'),label=group.querySelector(".paper-label"),wrap=label.closest('[data-cv-rubric-row]')??label,row=group.querySelector(".paper-row");
    const mm=x=>parseFloat(x)*210/w;
    return {titleTop:mm(getComputedStyle(title).marginTop),labelX:mm(getComputedStyle(wrap).marginLeft),rowX:mm(getComputedStyle(row).marginLeft),sectionGap:mm(getComputedStyle(wrap).marginTop),labelGap:mm(getComputedStyle(wrap).marginBottom)};
  });
  const baselineSpacing=await spacing();
  const select=(id,val)=>panel.locator("#"+id).selectOption(val);
  const number=async(id,val)=>{const el=panel.locator("#"+id);await el.fill(String(val));await el.blur();};
  const color=(id,val)=>panel.locator("#"+id).fill(val);
  await number("cv-title-documentTitleMarginTopPx",8);
  await number("cv-layout-sectionTitleOffsetMm",2);
  await number("cv-layout-sectionContentIndentMm",3);
  await number("cv-layout-sectionGapMm",2);
  await select("cv-name-font","times");
  await number("cv-name-fontSizePt",20);
  await color("cv-name-color","#156a39");
  await select("cv-name-bold","false");await select("cv-name-italic","true");await select("cv-name-underline","true");
  await number("cv-title-docTitleFontSizePx",11);await color("cv-title-docTitleColor","#204099");await number("cv-title-docTitleMarginBottomPx",4);
  await select("cv-title-docTitleBold","false");
  await number("cv-rubric-sectionTitleFontSizePx",11);await color("cv-rubric-sectionTitleColor","#963312");await number("cv-rubric-sectionTitleMarginBottomPx",2);
  await select("cv-rubric-sectionTitleBold","false");
  await p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");
  let d=await savedDossier(p);assert.deepEqual(d.cover,initial.cover);assert.deepEqual(d.letter,initial.letter);
  assert.equal(d.cv.data.person.nameStyle.font,"times");assert.equal(d.cv.data.person.nameStyle.fontSizePt,20);assert.equal(d.cv.data.person.nameStyle.color,"#156a39");
  assert.equal(d.cv.design.docTitleFontSizePx,11/.75);
  assert.equal(d.cv.design.sectionTitleFontSizePx,11/.75);
  assert.equal(d.cv.portableState.documentTitleMarginTopPx,8);assert.equal(d.cv.portableState.sectionGapMm,2);
  assert.equal(d.cv.design.sectionTitleOffsetMm,2);assert.equal(d.cv.design.sectionContentIndentMm,3);
  // Inspect rendered physical font size based on sheet dimensions rather than preview zoom.
  const read=()=>p.evaluate(()=>{
    const page=document.querySelector('#preview [data-document="cv"]'),w=page.getBoundingClientRect().width;
    const get=(selector)=>{const el=page.querySelector(selector),s=getComputedStyle(el);return {color:s.color,font:s.fontFamily,pt:parseFloat(s.fontSize)*210/w*72/25.4,weight:s.fontWeight,italic:s.fontStyle,underline:s.textDecorationLine,margin:parseFloat(s.marginBottom)*210/w*96/25.4};};
    return {name:get(".paper-name,.citrus-cv-name"),title:get(".paper-title,.citrus-cv-label"),rubric:get('[data-cv-section="schule"] .paper-label')};
  });
  await p.waitForFunction(()=>{const x=document.querySelector('#preview [data-document="cv"] .paper-name,#preview [data-document="cv"] .citrus-cv-name');return x&&getComputedStyle(x).color==="rgb(21, 106, 57)";});const styles=await read();
  assert.equal(styles.name.color,"rgb(21, 106, 57)");assert.match(styles.name.font,/Times/i);assert.equal(styles.name.weight,"400");assert.equal(styles.name.italic,"italic");assert.match(styles.name.underline,/underline/);
  assert.ok(Math.abs(styles.name.pt-20)<.2,JSON.stringify(styles));assert.equal(styles.title.color,"rgb(32, 64, 153)");assert.ok(Math.abs(styles.title.pt-11)<.2,JSON.stringify(styles));assert.equal(styles.rubric.color,"rgb(150, 51, 18)");assert.ok(Math.abs(styles.rubric.pt-11)<.2,JSON.stringify(styles));assert.equal(styles.rubric.weight,"400");
  const actualSpacing=await spacing();
  assert.ok(Math.abs(actualSpacing.titleTop-8*25.4/96)<.08,JSON.stringify(actualSpacing));
  assert.ok(Math.abs(actualSpacing.labelX-2)<.08,JSON.stringify(actualSpacing));
  assert.ok(Math.abs(actualSpacing.rowX-3)<.08,JSON.stringify(actualSpacing));
  assert.ok(Math.abs(actualSpacing.sectionGap-2)<.08,JSON.stringify(actualSpacing));
  assert.ok(Math.abs(actualSpacing.labelGap-2*25.4/96)<.08,JSON.stringify(actualSpacing));
  await writeFile(join(out,template+".json"),JSON.stringify(d));
  for(const format of ["pdf","docx"]){
    await p.locator("#editor-download").click();await p.locator("#export-all").click();await p.locator(`[data-export-format="${format}"]`).click();
    const dl=p.waitForEvent("download",{timeout:90000});await p.locator("#export-submit").click();await (await dl).saveAs(join(out,template+"."+format));await p.locator("#export-dialog").waitFor({state:"hidden"});
  }
  await p.reload();await p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");
  await panel.getByRole("tab",{name:"Gestalten"}).click();await panel.locator("#cv-name-font").waitFor({state:"attached"});
  for(const id of ["cv-name-typography","cv-doc-title-typography","cv-rubric-typography"]){
    const card=panel.locator("#"+id).locator("..");if(!await card.evaluate(e=>e.open))await card.locator("summary").click();
  }
  assert.equal(await panel.locator("#cv-name-font").inputValue(),"times");
  await panel.locator("#cv-name-typography").getByRole("button",{name:"Vorlagengestaltung wiederherstellen"}).click();
  await panel.locator("#cv-doc-title-typography").getByRole("button",{name:"Vorlagengestaltung wiederherstellen"}).click();
  await panel.locator("#cv-rubric-typography").getByRole("button",{name:"Vorlagengestaltung wiederherstellen"}).click();
  await panel.locator("#cv-layout-options").getByRole("button",{name:"Rubrikabstände zurücksetzen"}).click();
  await p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");d=await savedDossier(p);
  assert.equal(d.cv.portableState.documentTitleMarginTopPx,undefined);assert.equal(d.cv.portableState.sectionGapMm,undefined);assert.equal(d.cv.design.sectionTitleOffsetMm,undefined);
  assert.equal(d.cv.data.person.nameStyle,undefined);assert.equal(d.cv.design.docTitleColor,undefined);assert.equal(d.cv.design.sectionTitleColor,undefined);
  assert.deepEqual(d.cover,initial.cover);assert.deepEqual(d.letter,initial.letter);assert.deepEqual(errors,[]);
  console.log(JSON.stringify({width,template,styles,baselineSpacing,actualSpacing}));await p.close();
 }
}finally{await browser.close();}
