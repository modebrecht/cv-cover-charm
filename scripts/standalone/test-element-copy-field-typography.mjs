import {clickSaveDraft} from "./editor-action-paths.mjs";
import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve,join} from "node:path";
import {mkdir,writeFile} from "node:fs/promises";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
import {savedDossier,waitForPersisted} from "./persisted-dossier.mjs";
const [url,out,widthArg="1280"]=process.argv.slice(2),width=Number(widthArg);
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
try{
 await mkdir(out,{recursive:true});
 const page=await browser.newPage({viewport:{width,height:1000},hasTouch:width===390});
 const errors=[],outside=[];page.on("pageerror",e=>errors.push(e.message));page.on("request",r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith(url))outside.push(r.url());});
 const f=modernQaFixture();f.cover.layout={modern:{"custom-copy-text":{x:150,y:150,w:35,color:"#194520",size:12}, "custom-copy-shape":{x:150,y:180,w:22,ratio:.7,fill:"#23a6bc",gradFrom:"#23a6bc",gradTo:"#244580",gradAngle:135,strokeWidth:0}, "custom-stay":{x:160,y:210,w:32}}};
 f.cover.customs=[{id:"custom-copy-text",kind:"text",label:"Kopiertext",text:"KOPIERTEST"},{id:"custom-copy-shape",kind:"shape",shape:"rect",label:"Kopierform",text:""},{id:"custom-stay",kind:"text",label:"Nicht kopieren",text:"NUR TITELBLATT"}];
 // A duplicate word must not style its sibling by text matching.
 f.cv.data.schule[1].titel=f.cv.data.schule[0].titel;
 const entry=f.cv.data.schule[0].id,other=f.cv.data.schule[1].id;
 await page.goto(url);await page.locator("#load").setInputFiles({name:"qa.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});
 await page.waitForFunction(()=>!document.querySelector("#native-docx").disabled);
 const initial=await savedDossier(page);
 await page.locator('[data-open-part="cover"]').click();
 const goto=async scope=>{await page.locator("#editor-menu").click();await page.locator('[data-editor-open="'+scope+'"]').click();};
 const design=async scope=>{if(await page.locator("#editor-form-toggle").getAttribute("aria-expanded")==="false")await page.locator("#editor-form-toggle").click();await page.locator("#"+scope+"-tab-design").click();const root=page.locator("#"+scope+"-element-tools");await root.waitFor({state:"attached"});const detail=root.locator("xpath=ancestor::details[1]");if(!await detail.evaluate(el=>el.open))await detail.locator(":scope > summary").click();return root;};
 const root=await design("cover");
 const stock=root.locator(".free-stock-list");if(!await stock.evaluate(e=>e.open))await stock.locator("summary").click();
 await stock.locator('[data-free-choice="name"]').click();
 await page.locator("#cover-element-remove").click();
 await waitForPersisted(page,v=>v.cover.layout.modern.name?.hidden===true);
 assert.equal(await page.locator('#preview [data-cover-block="name"]').count(),0);
 await page.locator("#cover-element-undo").click();await waitForPersisted(page,v=>!v.cover.layout.modern.name);
 assert.equal(await page.locator('#preview [data-cover-block="name"]').count(),1);
 assert.deepEqual((await savedDossier(page)).cover,initial.cover);
 if(await page.locator("#editor-form-toggle").getAttribute("aria-expanded")==="true")await page.locator("#editor-form-toggle").click();
 const stockTarget=page.locator('#editor-sheets [data-stock-element="true"][data-free-element="name"]');
 await stockTarget.scrollIntoViewIfNeeded();await stockTarget.click();
 await page.locator("#edit-selected-element").waitFor({state:"visible"});await stockTarget.focus();await stockTarget.press("Escape");await page.locator("#edit-selected-element").waitFor({state:"hidden"});await stockTarget.click();
 await page.locator("#edit-selected-element").waitFor({state:"visible"});
 await stockTarget.focus();await stockTarget.press("ArrowRight");
 await waitForPersisted(page,v=>Number.isFinite(v.cover.layout.modern.name?.x));
 await page.locator("#edit-selected-element").click();
 await page.locator("#cover-element-reset").click();await waitForPersisted(page,v=>!v.cover.layout.modern.name);
 assert.deepEqual((await savedDossier(page)).cover,initial.cover);
 // Name is bound to the preceding title in the Modern original; release it
 // at its current physical position, then reset to template defaults.
 const name=page.locator('[data-free-choice="name"]');
 await name.click();const unlink=page.getByRole("button",{name:"Bindung lösen",exact:true});await unlink.waitFor({state:"visible"});
 const y=Number(await page.locator("#cover-element-y").inputValue());await unlink.click();
 await waitForPersisted(page,v=>v.cover.layout.modern.name?.follows===null&&Math.abs(v.cover.layout.modern.name.y-y)<.2);
 await page.locator("#cover-element-reset").click();await waitForPersisted(page,v=>!v.cover.layout.modern.name);
 await page.locator("#cover-element-remove").click();await waitForPersisted(page,v=>v.cover.layout.modern.name?.hidden===true);
 const stock2=page.locator("#cover-element-tools .free-stock-list");if(!await stock2.evaluate(e=>e.open))await stock2.locator("summary").click();await stock2.locator('[data-free-choice="name"]').click();
 await page.locator("#cover-element-remove").click();await waitForPersisted(page,v=>v.cover.layout.modern.name?.hidden===false);
 await page.locator("#cover-element-reset").click();await waitForPersisted(page,v=>!v.cover.layout.modern.name);
 for(const scope of ["cv","letter"]){
   await goto(scope);if(scope==="cv")await design(scope);else await page.locator("#"+scope+"-tab-fill").click();const before=await savedDossier(page);
   await page.locator("#"+scope+"-copy-cover"+(scope==="letter"?"-fill":"")).click();const modal=page.locator("#"+scope+"-copy-dialog");
   await modal.getByRole("checkbox",{name:"Kopiertext",exact:true}).check();await modal.getByRole("checkbox",{name:"Kopierform",exact:true}).check();
   await modal.getByRole("button",{name:"2 kopieren"}).click();
   const get=v=>scope==="cv"?v.cv.elements:v.letter.design.freeElements?.items;
   const after=await waitForPersisted(page,v=>get(v)?.length===(get(before)?.length??0)+2);
   assert.deepEqual(after.cover,initial.cover);assert.deepEqual(after[scope==="cv"?"letter":"cv"],before[scope==="cv"?"letter":"cv"]);
   const added=get(after).slice(-2);assert.equal(added[0].text,"KOPIERTEST");assert.equal(added[1].shape,"rect");assert(!added.some(x=>x.id.startsWith("custom-copy")));assert.equal(new Set(added.map(x=>x.id)).size,2);
   const styles=scope==="cv"?after.cv.elementStyles:after.letter.design.freeElements.styles;assert.equal(styles[added[1].id].gradTo,"#244580");
   if(scope==="letter")await design(scope);
   for(const [id,x,y] of [[added[0].id,130,205],[added[1].id,135,226]]){
      await page.locator('[data-free-choice="'+id+'"]').click();for(const [key,v] of [["x",x],["y",y]]){const field=page.locator("#"+scope+"-element-"+key);await field.fill(String(v));await field.press("Enter");await waitForPersisted(page,s=>(scope==="cv"?s.cv.elementStyles:s.letter.design.freeElements.styles)[id][key]===v);}
   }
   // choose a preset from Main and retain per-element override
   await page.locator('[data-free-choice="'+added[1].id+'"]').click();await page.getByRole("button",{name:"90°",exact:true}).click();await waitForPersisted(page,v=>(scope==="cv"?v.cv.elementStyles:v.letter.design.freeElements.styles)[added[1].id].gradAngle===90);
 }
 const selectField=async(scope,id,actions)=>{
   const input=page.locator('input[data-dossier-field-id="'+id+'"]').first();await input.scrollIntoViewIfNeeded();await input.focus();await input.press("Control+a");
   const toolbar=page.locator('[data-dossier-field-selection-toolbar][data-dossier-field-scope="'+scope+'"]');await toolbar.waitFor({state:"visible"});
   for(const [key,expected] of actions){await toolbar.locator('[data-field-style="'+key+'"]').click();await page.waitForTimeout(150);const v=await waitForPersisted(page,s=>{const e=Object.values(s.fieldTypography?.[scope]??{}).find(x=>x.fieldId===id);return key==="clear"?!e:e?.style?.[key]===expected;});assert.equal(await page.evaluate(()=>document.activeElement.selectionStart),0);}
 };
 await page.locator("#letter-tab-fill").click();
 await selectField("letter","letter.subject",[["italic",true],["bold",true],["bold",false],["underline",true]]);
 await page.locator('[data-letter-form-group="employer"]').locator("..").locator("summary").click();
 await selectField("letter","letter.recipient.company",[["italic",true],["clear",null],["bold",true]]);
 await goto("cv");await page.locator("#cv-tab-fill").click();await page.locator('[data-cv-rubric="schule"] > summary').click();
 const id="cv.entry.schule:"+entry+".title",otherId="cv.entry.schule:"+other+".title";
 await selectField("cv",id,[["italic",true],["underline",true],["bold",true],["bold",false]]);
 await page.locator('input[data-dossier-field-id="'+id+'"]').first().fill("SEKUNDARSCHULE TEST");
 await waitForPersisted(page,v=>Object.values(v.fieldTypography.cv).some(x=>x.fieldId===id&&x.value==="SEKUNDARSCHULE TEST"));
 await selectField("cv","cv.person.firstName",[["italic",true]]);
 await page.locator('[data-cv-rubric="schule"] [data-row="0"] [data-list-action="move:1"]').click();
 await waitForPersisted(page,v=>v.cv.data.schule[1].id===entry);
 // The sidecar follows the same entry identity after reordering.
 assert.equal(Object.values((await savedDossier(page)).fieldTypography.cv).find(x=>x.fieldId===id).style.italic,true);

 const state=await savedDossier(page);const styles=await page.evaluate(({id,otherId})=>{
  const get=(field)=>{const el=document.querySelector('#preview [data-dossier-field-id="'+field+'"]');if(!el)return null;const s=getComputedStyle(el);return {text:el.textContent,weight:s.fontWeight,italic:s.fontStyle,underline:s.textDecorationLine}};
  return {cv:get(id),other:get(otherId),name:get("cv.person.firstName"),subject:get("letter.subject"),recipient:get("letter.recipient.company")};
 },{id,otherId});console.log("web-styles",JSON.stringify(styles));
 assert.equal(styles.cv.italic,"italic");assert.equal(styles.cv.weight,"400");assert.equal(styles.cv.underline,"underline");assert.notEqual(styles.other.italic,"italic");assert.equal(styles.name.italic,"italic");assert.equal(styles.subject.italic,"italic");assert.equal(styles.subject.weight,"400");assert.equal(styles.subject.underline,"underline");assert.equal(styles.recipient.weight,"700");
 await writeFile(join(out,"fixture.json"),JSON.stringify(state));await writeFile(join(out,"web-styles.json"),JSON.stringify(styles,null,2));
 for(const fmt of ["pdf","docx"]){
   await page.locator("#editor-download").click();await page.locator("#export-all").click();await page.locator('[data-export-format="'+fmt+'"]').click();
   const dl=page.waitForEvent("download",{timeout:40000});await page.locator("#export-submit").click();
   const file=await Promise.race([dl,page.locator("#export-dialog [role=alert]").waitFor({state:"visible",timeout:40000}).then(async()=>{throw Error(await page.locator("#export-dialog [role=alert]").innerText())})]);await file.saveAs(join(out,"dossier."+fmt));await page.locator("#export-dialog").waitFor({state:"hidden"});
 }
 // Roundtrip all selected copies and semantic styles from native save.
 await page.locator("#editor-menu").click();const download=page.waitForEvent("download");await clickSaveDraft(page);const file=await download;await file.saveAs(join(out,"dossier.json"));
 const fresh=await browser.newPage();await fresh.goto(url);await fresh.locator("#load").setInputFiles(join(out,"dossier.json"));const restored=await waitForPersisted(fresh,v=>!!v?.fieldTypography?.cv&&v.cover.customs?.length===3);
 assert.deepEqual(restored.fieldTypography,state.fieldTypography);assert.deepEqual(restored.cover,state.cover);assert.deepEqual(restored.cv.elements,state.cv.elements);assert.deepEqual(restored.letter.design.freeElements,state.letter.design.freeElements);
 assert.deepEqual(errors,[]);assert.deepEqual(outside,[]);console.log("PASS",width,"copy selected, stock visibility/undo, semantic formatting, PDF/DOCX and JSON roundtrip");await fresh.close();
}finally{await browser.close();}
