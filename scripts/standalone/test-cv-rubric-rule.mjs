import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve,join} from "node:path";
import {mkdir,writeFile,readFile} from "node:fs/promises";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
import {citrusQaFixture} from "./citrus-qa-fixture.mjs";
import {savedDossier} from "./persisted-dossier.mjs";
const [url,out,...templates]=process.argv.slice(2);
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
try{
 await mkdir(out,{recursive:true});
 for(const [index,template] of templates.entries()){
  const width=[390,768,1280][index%3],p=await browser.newPage({viewport:{width,height:900},hasTouch:width===390});
  const errors=[],outbound=[];p.on("pageerror",e=>errors.push(e.message));p.on("request",r=>{if(!r.url().startsWith(url)&&!/^(blob|data):/.test(r.url()))outbound.push(r.url())});
  try{
   const f=process.env.CV_RULE_FIXTURES?JSON.parse(await readFile(join(process.env.CV_RULE_FIXTURES,template,"fixture.json"),"utf8")):template==="citrus"?citrusQaFixture():modernQaFixture();
   f.cv.design.template=template;if(!process.env.CV_RULE_FIXTURES)f.cv.portableState.layout=template==="modern"?"modern":"classic";
   delete f.cv.design.headingRule;f.cv.design.sectionTitleColor="#c0148c";
   await p.goto(url);await p.locator("#load").setInputFiles({name:"qa.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});
   await p.waitForFunction(()=>!document.querySelector("#native-docx").disabled);
   const initial=await savedDossier(p);
   await p.locator('[data-open-part="cv"]').click();
   if(await p.locator("#editor-form-toggle").getAttribute("aria-expanded")==="false")await p.locator("#editor-form-toggle").click();
   const panel=p.locator('#editor-panel [data-editor-part="cv"]');
   const card=panel.locator("#cv-rubric-typography").locator("..");
   const open=async()=>{await panel.getByRole("tab",{name:"Gestalten"}).click();await card.waitFor({state:"attached"});if(!await card.evaluate(e=>e.open))await card.locator("summary").click();};
   await open();const select=panel.locator("#cv-rubric-headingRule");
   assert.equal(await select.inputValue(),"");
   if(process.env.CV_RULE_CUSTOM){
     const size=panel.locator("#cv-rubric-sectionTitleFontSizePx");await size.fill("11");await size.blur();
     const gap=panel.locator("#cv-rubric-sectionTitleMarginBottomPx");await gap.fill("3");await gap.blur();
     await panel.locator("#cv-rubric-sectionTitleBold").selectOption("false");
   }
   const exp=async(state,format)=>{
    await p.locator("#editor-download").click();await p.locator("#export-part").click();
    await p.locator('[data-export-format="'+format+'"]').click();
    const dialog=p.locator("#export-dialog");await p.waitForFunction(()=>!document.querySelector("#export-submit").disabled,{},{timeout:30000});
    const dl=p.waitForEvent("download",{timeout:30000});await p.locator("#export-submit").click();
    await (await dl).saveAs(join(out,template+"-"+state+"."+format));await dialog.waitFor({state:"hidden"});
   };
   await select.selectOption("full");
   await p.waitForFunction(()=>document.querySelector('#preview [data-document="cv"] [data-cv-explicit-rule]'));
   const webFull=await p.locator('#preview [data-document="cv"]').count();
   const rows=await p.evaluate(()=>[...document.querySelectorAll('#preview [data-document="cv"]')].flatMap((page,index)=>{
     const b=page.getBoundingClientRect(),k=210/b.width;
     return [...page.querySelectorAll('[data-cv-explicit-rule]')].map(row=>{
       const h=row.querySelector(".paper-label"),rule=row.querySelector('[data-cv-accent="section"]'),r=rule.getBoundingClientRect(),z=h.getBoundingClientRect();
       return {key:row.closest('[data-cv-section]').dataset.cvSection,text:h.textContent,page:index,x:(r.x-b.x)*k,y:(r.y-b.y)*k,w:r.width*k,h:r.height*k,headingY:(z.y-b.y)*k,color:getComputedStyle(rule).backgroundColor,opacity:getComputedStyle(rule).opacity};
     });
   }));
   assert.ok(rows.length>=6);assert.ok(rows.every(r=>r.color==="rgb(192, 20, 140)"),JSON.stringify(rows));
   for(const ext of ["pdf","docx"])await exp("full",ext);
   await p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");await p.reload();await open();
   assert.equal(await select.inputValue(),"full");
   if(process.env.CV_RULE_CUSTOM){
     await p.locator("#editor-download").click();const dl=p.waitForEvent("download");await p.locator("#export-save-draft").click();const file=await dl;
     const draftPath=join(out,template+"-exported.json");await file.saveAs(draftPath);
     await p.locator("#export-dialog").waitFor({state:"hidden"});await p.locator("#load").setInputFiles(draftPath);
     await p.waitForFunction(()=>!document.querySelector("#native-docx").disabled);
     if(!await panel.isVisible())await p.locator('[data-open-part="cv"]').click();
     if(await p.locator("#editor-form-toggle").getAttribute("aria-expanded")==="false")await p.locator("#editor-form-toggle").click();
     await open();assert.equal(await select.inputValue(),"full");
     const exported=JSON.parse(await readFile(draftPath,"utf8"));assert.equal(exported.cv.design.headingRule,"full");
     assert.equal(exported.cv.design.sectionTitleFontSizePx,11/.75);assert.equal(exported.cv.design.sectionTitleBold,false);
   }
   await select.selectOption("none");await p.waitForFunction(()=>!document.querySelector('#preview [data-document="cv"] [data-cv-accent="section"]'));
   const webNone=await p.locator('#preview [data-document="cv"]').count();
   for(const ext of ["pdf","docx"])await exp("none",ext);
   const d=await savedDossier(p);assert.deepEqual(d.cv.data,initial.cv.data);assert.deepEqual(d.cover,initial.cover);assert.deepEqual(d.letter,initial.letter);
   await card.getByRole("button",{name:"Vorlagengestaltung wiederherstellen"}).click();
   await p.waitForFunction(()=>document.querySelector("#cv-rubric-headingRule")?.value==="");
   const reset=await savedDossier(p);assert.equal(reset.cv.design.headingRule,undefined);
   if(process.env.CV_RULE_CUSTOM){
     const legacy=structuredClone(initial);legacy.cv.design.headingRule="short";
     await p.locator("#load").setInputFiles({name:"legacy.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(legacy))});
     await p.waitForFunction(()=>!document.querySelector("#native-docx").disabled);
     if(!await panel.isVisible())await p.locator('[data-open-part="cv"]').click();
     if(await p.locator("#editor-form-toggle").getAttribute("aria-expanded")==="false")await p.locator("#editor-form-toggle").click();
     await open();assert.equal(await select.inputValue(),"full");
     assert.equal((await savedDossier(p)).cv.design.headingRule,"short");
   }
   assert.deepEqual(errors,[]);assert.deepEqual(outbound,[]);
   await writeFile(join(out,template+".json"),JSON.stringify({template,width,webFull,webNone,rows},null,2));console.log(JSON.stringify({template,width,count:rows.length,passed:true}));
  }catch(e){console.log(JSON.stringify({template,error:String(e),errors}));await p.screenshot({path:join(out,template+"-error.png")}).catch(()=>{});}
  finally{await p.close();}
 }
}finally{await browser.close();}
