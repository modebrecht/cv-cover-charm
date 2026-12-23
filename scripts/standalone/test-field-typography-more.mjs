import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve,join} from "node:path";
import {mkdir,writeFile} from "node:fs/promises";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
import {savedDossier,waitForPersisted} from "./persisted-dossier.mjs";
const [url,out]=process.argv.slice(2);
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
try{
 await mkdir(out,{recursive:true});const p=await browser.newPage({viewport:{width:1280,height:1000}}),errors=[],outside=[];p.on("pageerror",e=>errors.push(e.message));p.on("request",r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith(url))outside.push(r.url())});
 const f=modernQaFixture();f.cv.portableState.layout="classic";f.cover.layout={};f.cover.customs=[];
 f.chrome.sync=false;for(const s of [f.chrome.cv,f.chrome.letter])Object.assign(s,{headerMode:"compact",headerHeightMm:20,headerGapMm:8,footerMode:"compact",footerHeightMm:12});
 f.letter.design.chromeContent={headerTitleEnabled:true,headerTitle:"KOPFTEXT TEST",footerTextEnabled:true,footerText:"FUSSTEXT TEST"};
 f.cv.data.person.geburtsdatum="14.03.2010";
 f.cv.data.hobbys=["GLEICHER HOBBYTEXT","GLEICHER HOBBYTEXT"];f.cv.data.lineIds={...f.cv.data.lineIds,hobbys:["same-a","same-b"]};
 f.letter.data.beilagen=["BEILAGE EINS","BEILAGE ZWEI"];f.letter.data.attachmentIds=["qa-one","qa-two"];
 f.fieldTypography={version:1,cv:{legacy:{section:"Alt",label:"Alt",value:"Ungebunden",fieldId:"qa-legacy",style:{bold:true}}},letter:{}};
 const src=await p.evaluate(()=>{const c=document.createElement("canvas");c.width=80;c.height=70;const ctx=c.getContext("2d");ctx.fillStyle="#ae29c9";ctx.fillRect(0,0,80,70);return c.toDataURL()});
 f.cover.customs=[{id:"custom-copy-picture",label:"Bild kopieren",kind:"image",text:"",src}];
 f.cover.layout={modern:{"custom-copy-picture":{x:142,y:205,w:25,ratio:.875,opacity:1,lockRatio:true}}};
 await p.goto(url);await p.locator("#load").setInputFiles({name:"qa.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});await p.waitForFunction(()=>!document.querySelector("#native-docx").disabled);
 await p.locator('[data-open-part="cv"]').click();
 async function format(scope,id,key="italic"){
  const field=p.locator('input[data-dossier-field-id="'+id+'"],textarea[data-dossier-field-id="'+id+'"]').first();
  const details=field.locator("xpath=ancestor::details[1]");if(await details.count()&&!await details.evaluate(el=>el.open))await details.locator(":scope > summary").click();
  await field.scrollIntoViewIfNeeded();await field.focus();await field.press("Control+a");
  const toolbar=p.locator('[data-dossier-field-selection-toolbar][data-dossier-field-scope="'+scope+'"]');await toolbar.waitFor({state:"visible"});await toolbar.locator('[data-field-style="'+key+'"]').click();
  await waitForPersisted(p,v=>Object.values(v?.fieldTypography?.[scope]??{}).some(x=>x.fieldId===id&&x.style[key]===true));
 }
 const lang=f.cv.data.sprachen[0].id;
 const checks=[["cv.person.geburtsdatum","italic"],["cv.entry.sprachen:"+lang+".name","underline"],["cv.entry.hobbys:same-a","italic"],["cv.section.schule.heading","underline"]];
 for(const [id,key] of checks)await format("cv",id,key);
 await p.locator("#editor-menu").click();await p.locator('[data-editor-open="letter"]').click();
 for(const [id,key] of [["letter.sender.address","italic"],["letter.date.value","underline"],["letter.attachment:qa-two","bold"]])await format("letter",id,key);
 await p.locator("#letter-tab-design").click();const h=p.locator("#letter-chrome-header-title");await h.waitFor({state:"attached"});
 await format("letter","letter.header.title","italic");await format("letter","letter.footer.text","underline");
 await p.locator("#letter-tab-fill").click();await p.locator("#letter-copy-cover-fill").click();
 const dialog=p.locator("#letter-copy-dialog");assert.equal(await dialog.getByRole("button",{name:"Kopieren",exact:true}).isDisabled(),true);await dialog.getByRole("button",{name:"Abbrechen",exact:true}).click();
 assert.equal((await savedDossier(p)).letter.design.freeElements?.items?.length??0,0);
 await p.locator("#letter-copy-cover-fill").click();await dialog.getByRole("checkbox",{name:"Bild kopieren"}).check();await dialog.getByRole("button",{name:"1 kopieren"}).click();
 const copied=await waitForPersisted(p,v=>v?.letter.design.freeElements?.items?.length===1),item=copied.letter.design.freeElements.items[0];assert.equal(item.src,src);assert.notEqual(item.id,"custom-copy-picture");assert.equal(copied.cover.customs[0].src,src);
 await p.locator("#letter-tab-design").click();await p.locator("#letter-element-tools").waitFor({state:"attached"});
 for(const [key,value] of [["x",145],["y",210]]){const field=p.locator("#letter-element-"+key);await field.fill(String(value));await field.press("Enter");await waitForPersisted(p,v=>v.letter.design.freeElements.styles[item.id][key]===value);}
 const state=await savedDossier(p);assert.equal(state.fieldTypography.cv.legacy.fieldId,"qa-legacy");
 const styles=await p.evaluate(ids=>Object.fromEntries(ids.map(([id,key])=>{
   const el=document.querySelector('#preview [data-dossier-field-id="'+id+'"]');if(!el)return [id,null];const s=getComputedStyle(el);return [id,{text:el.textContent,key,value:key==="italic"?s.fontStyle:key==="bold"?s.fontWeight:s.textDecorationLine}];
 })),[...checks,["cv.entry.hobbys:same-b","italic"],["letter.sender.address","italic"],["letter.date.value","underline"],["letter.attachment:qa-two","bold"],["letter.header.title","italic"],["letter.footer.text","underline"]]);
 console.log("web",JSON.stringify(styles));for(const [id,row] of Object.entries(styles)){assert.ok(row,id);assert.equal(row.value,id.endsWith("same-b")?"normal":row.key==="italic"?"italic":row.key==="bold"?"700":"underline",id);}
 await writeFile(join(out,"fixture.json"),JSON.stringify(state));await writeFile(join(out,"web-styles.json"),JSON.stringify(styles,null,2));
 for(const fmt of ["pdf","docx"]){await p.locator("#editor-download").click();await p.locator("#export-all").click();await p.locator('[data-export-format="'+fmt+'"]').click();const dl=p.waitForEvent("download",{timeout:40000});await p.locator("#export-submit").click();
  const file=await Promise.race([dl,p.locator("#export-dialog [role=alert]").waitFor({state:"visible",timeout:40000}).then(async()=>{throw Error(await p.locator("#export-dialog [role=alert]").innerText())})]);await file.saveAs(join(out,"dossier."+fmt));await p.locator("#export-dialog").waitFor({state:"hidden"});}
 assert.deepEqual(errors,[]);assert.deepEqual(outside,[]);console.log("PASS classic semantic fields, copied image, duplicate identities, preserved legacy record and native exports");
}finally{await browser.close();}
