import {clickSaveDraft} from "./editor-action-paths.mjs";
import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve,join} from "node:path";
import {mkdir,writeFile} from "node:fs/promises";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
import {citrusQaFixture} from "./citrus-qa-fixture.mjs";
import {savedDossier,waitForPersisted} from "./persisted-dossier.mjs";
const [url,out,only]=process.argv.slice(2);
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
const save=async(page,format,path)=>{
  await page.locator("#editor-download").click();await page.locator("#export-all").click();
  await page.locator('[data-export-format="'+format+'"]').click();
  const dl=page.waitForEvent("download",{timeout:30000});
  await page.locator("#export-submit").click();
  const file=await Promise.race([dl,page.locator("#export-dialog [role=alert]").waitFor({state:"visible",timeout:30000}).then(async()=>{throw Error(await page.locator("#export-dialog [role=alert]").innerText());})]);
  await file.saveAs(path);await page.locator("#export-dialog").waitFor({state:"hidden"});
};
try{
 await mkdir(out,{recursive:true});
 for(const [width,template] of [[390,"modern"],[768,"citrus"],[1280,"human"]]){
  if(only&&String(width)!==only)continue;
  const p=await browser.newPage({viewport:{width,height:900},hasTouch:width===390});p.setDefaultTimeout(12000);
  const errors=[];p.on("pageerror",e=>errors.push(e.message));
  const f=template==="citrus"?citrusQaFixture():modernQaFixture();f.cover.template=f.cv.design.template=f.letter.design.template=template;f.chrome.sync=false;
  if(template!=="modern"){f.cover.layout={};f.cv.portableState.layout="classic";if(template==="human"){f.cv.design.colors={};f.letter.design.colors={};}}
  Object.assign(f.chrome.cv,{headerMode:"compact",headerHeightMm:4,headerGapMm:4,headerShowPhone:true});
  Object.assign(f.chrome.letter,{headerMode:"contact",headerHeightMm:32,headerGapMm:12,headerShowPhone:true,headerFontSizePt:14,letterRecipientOffsetYMm:2});
  await p.goto(url);await p.locator("#load").setInputFiles({name:"qa.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});
  await p.waitForFunction(()=>!document.querySelector("#native-docx").disabled);
  const initial=await savedDossier(p);
  await p.locator('[data-open-part="letter"]').click();
  const panel=part=>p.locator('#documents [data-editor-part="'+part+'"]');
  const card=part=>panel(part).locator('#'+part+'-dossier-chrome');
  const open=async(part,navigate=false)=>{
    if(navigate){await p.locator("#editor-menu").click();await p.locator('[data-editor-open="'+part+'"]').click();}
    await panel(part).getByRole("tab",{name:"Gestalten"}).click();
    await card(part).waitFor({state:"attached"});
    const details=card(part).locator("..");if(!await details.evaluate(el=>el.open))await details.locator("summary").click();
  };
  const mode=part=>card(part).locator("#"+part+"-chrome-header-mode");
  const sync=part=>card(part).locator("#dossier-chrome-sync-"+part);
  const field=(part,key)=>card(part).locator("#"+part+"-chrome-"+key);
  const headers=()=>p.evaluate(()=>{
    const result={};
    for(const part of ["cv","letter"]){
      result[part]=[...document.querySelectorAll('#preview [data-document="'+part+'"]')].map(page=>{
        const region=page.querySelector('.letter-authored-header'),el=region?.querySelector('[data-letter-block="header"]');
        const rect=el?.getBoundingClientRect(),sheet=page.getBoundingClientRect(),scale=210/sheet.width;
        return {header:!!region,text:el?.innerText?.replace(/\s+/g," ").trim()??"",rows:el?.children.length??0,box:rect?{x:(rect.x-sheet.x)*scale,y:(rect.y-sheet.y)*scale,w:rect.width*scale,h:rect.height*scale}:null};
      });
    }return result;
  });
  const phase=async(name,shouldExport=true)=>{
    await p.waitForTimeout(250);
    const state=await savedDossier(p),web=await headers();
    const prefix=join(out,width+"-"+name);await writeFile(prefix+".json",JSON.stringify(state));await writeFile(prefix+"-web.json",JSON.stringify(web,null,2));
    if(shouldExport)for(const fmt of ["pdf","docx"])await save(p,fmt,prefix+"."+fmt);
    console.log(width,name,JSON.stringify(web));return {state,web};
  };
  await open("letter");assert.equal(await sync("letter").isChecked(),false);assert.equal(await mode("letter").inputValue(),"contact-stacked");
  // Change the letter only, then share its design (preserving the dormant CV).
  await field("letter","headerShowEmail").uncheck();
  let local=await savedDossier(p);assert.equal(local.chrome.letter.headerShowEmail,false);assert.deepEqual(local.chrome.cv,initial.chrome.cv);
  await sync("letter").check();let s=await savedDossier(p);
  assert.equal(s.chrome.sync,true);assert.equal(s.chrome.shared.headerShowEmail,false);assert.deepEqual(s.chrome.cv,initial.chrome.cv);assert.equal(s.chrome.shared.letterRecipientOffsetYMm,2);
  await mode("letter").selectOption("contact-inline");
  await field("letter","header-separator").selectOption("slash");
  await field("letter","headerShowPhone").uncheck();
  const inline=await phase("inline");assert.equal(inline.state.chrome.shared.headerTextLayout,"inline");
  for(const part of ["cv","letter"]){assert.ok(inline.web[part][0].text.includes("Lea Müller"));assert.ok(inline.web[part][0].text.includes("/"));assert.ok(!inline.web[part][0].text.includes("example.ch"));assert.ok(!inline.web[part][0].text.includes("079 123"));}
  // The CV editor sees the shared values; after unlinking it may be edited independently.
  await open("cv",true);assert.equal(await sync("cv").isChecked(),true);assert.equal(await mode("cv").inputValue(),"contact-inline");
  await sync("cv").uncheck();s=await savedDossier(p);assert.deepEqual(s.chrome.cv,s.chrome.letter);
  await mode("cv").selectOption("none");const separate=await phase("separate");assert.equal(separate.state.chrome.cv.headerMode,"none");assert.equal(separate.state.chrome.letter.headerMode,"contact");assert.equal(separate.web.cv[0].header,false);assert.match(separate.web.letter[0].text,/Lea Müller/);
  // Restore a prior state from the document-specific history; sibling is unchanged.
  await p.locator("#editor-history summary").click();
  const version=p.locator("#history-entries button").filter({hasText:"Vor Kopfzeilenwechsel"}).first();
  await version.waitFor();await version.click();
  const restored=await waitForPersisted(p,j=>j?.chrome.cv.headerMode==="contact"&&j?.chrome.cv.headerTextLayout==="inline");
  assert.deepEqual(restored.chrome.letter,separate.state.chrome.letter);
  if(await p.locator("#editor-history").evaluate(e=>e.open))await p.keyboard.press("Escape");
  await open("cv");
  // Stacked CV and independent letter; test all flag pairs and explicit separator.
  await mode("cv").selectOption("contact-stacked");
  await field("cv","headerShowEmail").check();await field("cv","headerShowPhone").check();
  await field("cv","headerShowName").uncheck();
  await field("cv","header-separator").selectOption("pipe");
  const stacked=await phase("stacked");assert.match(stacked.web.cv[0].text,/079 123 45 67/);assert.match(stacked.web.cv[0].text,/lea.mueller@example.ch/);assert.doesNotMatch(stacked.web.cv[0].text,/Lea Müller/);assert.ok(stacked.web.cv[0].text.includes("|"));assert.equal(stacked.web.cv[0].rows,2);
  await field("cv","headerShowAddress").uncheck();const hidden=await phase("flags");assert.doesNotMatch(hidden.web.cv[0].text,/Dorfstrasse|Hubersdorf/);
  await field("cv","header-separator").selectOption("dot");
  const dot=await phase("dot",width===768);assert.ok(dot.web.cv[0].text.includes("·"));
  await field("cv","header-separator").selectOption("space");
  const space=await phase("space",width===390);assert.ok(!/[·|/]/.test(space.web.cv[0].text));
  await mode("cv").selectOption("compact");const compact=await phase("compact");assert.equal(compact.web.cv[0].text,"");
  // Both document payloads and dormant scope values never change with stationery.
  s=await savedDossier(p);assert.deepEqual(s.cover,initial.cover);assert.deepEqual(s.cv,initial.cv);assert.deepEqual(s.letter,initial.letter);
  await p.locator("#editor-menu").click();const jsonDl=p.waitForEvent("download");await clickSaveDraft(p);const js=await jsonDl,bytes=[];for await(const chunk of await js.createReadStream())bytes.push(chunk);
  const fresh=await browser.newPage({viewport:{width,height:900}});await fresh.goto(url);await fresh.locator("#load").setInputFiles({name:"roundtrip.json",mimeType:"application/json",buffer:Buffer.concat(bytes)});
  const imported=await waitForPersisted(fresh,j=>j?.chrome.sync===false&&j?.chrome.cv.headerMode==="compact");assert.deepEqual(imported.chrome,s.chrome);await fresh.close();
  await p.reload();await p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");assert.deepEqual((await savedDossier(p)).chrome,s.chrome);assert.deepEqual(errors,[]);
  console.log("PASS",width,template);await p.close();
 }
}finally{await browser.close();}
