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
async function download(p,format,dest){
 await p.locator("#editor-download").click();await p.locator("#export-all").click();await p.locator('[data-export-format="'+format+'"]').click();
 const dl=p.waitForEvent("download",{timeout:45000});await p.locator("#export-submit").click();
 const file=await Promise.race([dl,p.locator("#export-dialog [role=alert]").waitFor({state:"visible",timeout:45000}).then(async()=>{throw Error(await p.locator("#export-dialog [role=alert]").innerText());})]);await file.saveAs(dest);await p.locator("#export-dialog").waitFor({state:"hidden"});
}
try{
 await mkdir(out,{recursive:true});
 for(const [width,template] of [[390,"modern"],[768,"citrus"],[1280,"human"]]){
  if(only&&String(width)!==only)continue;
  const p=await browser.newPage({viewport:{width,height:900},hasTouch:width===390});p.setDefaultTimeout(15000);const errors=[];p.on("pageerror",e=>errors.push(e.message));
  const f=template==="citrus"?citrusQaFixture():modernQaFixture("long");f.cover.template=f.cv.design.template=f.letter.design.template=template;
  if(template!=="modern"){f.cover.layout={};f.cv.portableState.layout="classic";if(template==="human"){f.cv.design.colors={};f.letter.design.colors={};}}
  const sample=f.cv.data.erfahrung[0];f.cv.data.erfahrung=Array.from({length:12},(_,i)=>({...sample,id:"qa-practice-"+(i+1),titel:"Praxisstation "+(i+1)}));
  f.letter.data.richTextHtml="";f.letter.data.text=Array.from({length:17},(_,i)=>"Abschnitt "+(i+1)+". Ich freue mich auf eine vielseitige Lehrstelle und arbeite gerne mit anderen zusammen. In der Schule entwickle ich selbstständig Lösungen für neue Aufgaben.").join("\n\n");
  f.letter.data.beilagen=["Zeugnis der Sekundarschule","Schnupperbericht Informatik"];f.letter.data.showBeilagen=true;
  f.chrome.sync=true;Object.assign(f.chrome.shared,{headerMode:"contact",headerHeightMm:32,headerGapMm:12,headerFontSizePt:14,headerDifferentFirstPage:false,headerTextLayout:"stacked",footerMode:"compact",footerHeightMm:4});
  delete f.pageMargins;delete f.cv.portableState.continuationTopMarginMm;delete f.cv.portableState.continuationGapMm;delete f.letter.design.continuationTopMarginMm;
  await p.goto(url);await p.locator("#load").setInputFiles({name:"qa.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});await p.waitForFunction(()=>!document.querySelector("#native-docx").disabled);
  const initial=await savedDossier(p);await p.locator('[data-open-part="letter"]').click();
  const panel=part=>p.locator('#documents [data-editor-part="'+part+'"]'),card=part=>panel(part).locator('#'+part+'-page-margins'),field=(part,side)=>card(part).locator("#"+part+"-page-margin-"+side);
  const cont=part=>card(part).locator("#"+part+"-continuation-top");
  const open=async(part,navigate=false)=>{if(navigate){await p.locator("#editor-menu").click();await p.locator('[data-editor-open="'+part+'"]').click();}await panel(part).getByRole("tab",{name:"Gestalten"}).click();await card(part).waitFor({state:"attached"});const d=card(part).locator("..");if(!await d.evaluate(e=>e.open))await d.locator("summary").click();};
  const settle=async()=>{await p.waitForFunction(()=>[...document.querySelectorAll('#preview [data-document="letter"],#preview [data-document="cv"]')].every(e=>e.dataset[e.dataset.document+"Pagination"]!=="pending"));await p.waitForTimeout(220);};
  const phase=async(name,exportFiles=true)=>{
   await settle();const state=await savedDossier(p);
   const web=await p.evaluate(()=>Object.fromEntries(["cv","letter"].map(part=>[part,[...document.querySelectorAll('#preview [data-document="'+part+'"]')].map(page=>{
    const b=page.getBoundingClientRect(),k=210/b.width;const rect=r=>({x:(r.x-b.x)*k,y:(r.y-b.y)*k,w:r.width*k,h:r.height*k});
    const region=page.querySelector(part==="letter"?'[data-letter-region="text"]':'[data-cv-story="main"]'),css=getComputedStyle(region),r=rect(region.getBoundingClientRect());
    const labels=part==="letter"?[...Array.from({length:17},(_,i)=>"Abschnitt "+(i+1)+"."),"Beispiel AG","Guten Tag Herr Weber","Freundliche Grüsse"]:["Geburtsdatum","Familie","Schulbildung","Praktika","Referenzen",...Array.from({length:12},(_,i)=>"Praxisstation "+(i+1))];
    const anchors={};
    for(const label of labels){const walker=document.createTreeWalker(region,NodeFilter.SHOW_TEXT);for(let n=walker.nextNode();n;n=walker.nextNode()){
      const at=n.data.indexOf(label);if(at<0||(!label.endsWith(".")&&/\d/.test(n.data[at+label.length]??"")&&/\d$/.test(label)))continue;
      const range=document.createRange();range.setStart(n,at);range.setEnd(n,at+label.length);const rr=range.getBoundingClientRect();if(!rr.width||!rr.height)continue;anchors[label]=rect(rr);break;
    }}
    return {left:r.x,right:210-r.x-r.w,top:r.y+(part==="cv"?parseFloat(css.paddingTop)*k:0),bottom:parseFloat(css[part==="cv"?"paddingBottom":"marginBottom"])*k,anchors,ready:page.dataset[part+"Pagination"]};
   })])));
   const prefix=join(out,width+"-"+name);await writeFile(prefix+".json",JSON.stringify(state));await writeFile(prefix+"-web.json",JSON.stringify(web,null,2));
   console.log(width,name,JSON.stringify(Object.fromEntries(Object.entries(web).map(([part,pages])=>[part,pages.map(x=>({left:x.left,right:x.right,top:x.top,bottom:x.bottom,anchors:Object.keys(x.anchors)}))]))));
   for(const part of ["cv","letter"])if(await card(part).isVisible())assert.ok(await card(part).evaluate(e=>e.scrollWidth<=e.clientWidth+1),"margin form overflow");
   if(exportFiles)for(const fmt of ["pdf","docx"])await download(p,fmt,prefix+"."+fmt);
   return {state,web};
  };
  const commit=async(part,side,value)=>{const e=field(part,side);await e.fill(String(value));await e.press("Enter");await settle();return Number(await e.inputValue());};
  await open("letter");
  const baseline=await phase("baseline",false);
  const lv=Object.fromEntries(await Promise.all(["left","right","top","bottom"].map(async k=>[k,Number(await field("letter",k).inputValue())])));
  const top=await commit("letter","top",lv.top+5);assert.equal(top,lv.top+5);
  const left=await commit("letter","left",lv.left+5);assert.equal(left,lv.left+5);
  await commit("letter","right",lv.right+3);await commit("letter","bottom",12);
  // Escape restores the current saved value, rather than committing a draft.
  await field("letter","left").fill("77");await field("letter","left").press("Escape");assert.equal(Number(await field("letter","left").inputValue()),left);
  await open("cv",true);assert.ok(await field("cv","bottom").isDisabled());assert.equal(Number(await field("cv","bottom").inputValue()),1);
  const cv=Object.fromEntries(await Promise.all(["left","right","top"].map(async k=>[k,Number(await field("cv",k).inputValue())])));
  // Main's sidebar safety minimum may be larger than the classic one.
  const min=Number(await field("cv","left").getAttribute("min"));await commit("cv","left",0);assert.equal(Number(await field("cv","left").inputValue()),min);
  await commit("cv","left",cv.left+4);await commit("cv","right",cv.right+4);await commit("cv","top",cv.top+4);
  const custom=await phase("custom");
  assert.equal(custom.state.pageMargins.cv.bottom,1);assert.equal(custom.state.pageMargins.letter.bottom,12);
  assert.ok(custom.web.letter[0].left>baseline.web.letter[0].left+3);
  assert.ok(custom.web.letter[0].top>baseline.web.letter[0].top+3);
  assert.ok(custom.web.cv[0].top>=baseline.web.cv[0].top+2);
  const baseCv=Number(await cont("cv").inputValue());await cont("cv").fill(String(Math.min(120,baseCv+13)));
  await open("letter",true);const baseLetter=Number(await cont("letter").inputValue());await cont("letter").fill(String(Math.min(120,baseLetter+11)));
  const following=await phase("continuation");
  assert.equal(following.state.cv.portableState.continuationTopMarginMm,Math.min(120,baseCv+13));
  assert.equal(following.state.letter.design.continuationTopMarginMm,Math.min(120,baseLetter+11));
  assert.ok(following.web.cv[1].top>custom.web.cv[1].top+8);assert.ok(following.web.letter[1].top>custom.web.letter[1].top+7);
  assert.equal(following.state.chrome.sync,true);
  // Round-trip real exported JSON while non-default values are still active.
  await p.locator("#editor-menu").click();const customDl=p.waitForEvent("download");await clickSaveDraft(p);
  const customFile=await customDl,customBytes=[];for await(const chunk of await customFile.createReadStream())customBytes.push(chunk);
  const customFresh=await browser.newPage();await customFresh.goto(url);await customFresh.locator("#load").setInputFiles({name:"custom-roundtrip.json",mimeType:"application/json",buffer:Buffer.concat(customBytes)});
  const customImported=await waitForPersisted(customFresh,j=>j?.cv.portableState.continuationTopMarginMm===following.state.cv.portableState.continuationTopMarginMm);
  assert.deepEqual(customImported.pageMargins,following.state.pageMargins);
  assert.equal(customImported.letter.design.continuationTopMarginMm,following.state.letter.design.continuationTopMarginMm);
  await customFresh.close();
  await p.reload();await p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");
  assert.deepEqual((await savedDossier(p)).pageMargins,following.state.pageMargins);
  if(await p.locator('[data-open-part="letter"]').isVisible())await p.locator('[data-open-part="letter"]').click();await open("letter");
  await card("letter").locator("#letter-continuation-top-reset").click();await card("letter").locator("#letter-page-margin-reset").click();
  assert.ok(!(await savedDossier(p)).pageMargins.letter);assert.ok((await savedDossier(p)).pageMargins.cv);
  // Actual history drawer, not merely an in-memory import test.
  await p.locator("#editor-history summary").click();await p.locator("#history-entries button").filter({hasText:"Vor Folgeseitenrand-Reset"}).first().click();
  const restored=await waitForPersisted(p,j=>j?.letter.design.continuationTopMarginMm===following.state.letter.design.continuationTopMarginMm);
  assert.deepEqual(restored.pageMargins,following.state.pageMargins);
  assert.equal(restored.cv.portableState.continuationTopMarginMm,following.state.cv.portableState.continuationTopMarginMm);
  if(await p.locator("#editor-history").evaluate(e=>e.open))await p.keyboard.press("Escape");
  await open("letter");await card("letter").locator("#letter-continuation-top-reset").click();await card("letter").locator("#letter-page-margin-reset").click();
  await open("cv",true);await card("cv").locator("#cv-continuation-top-reset").click();await card("cv").locator("#cv-page-margin-reset").click();
  const reset=await phase("reset");assert.ok(!reset.state.pageMargins.cv&&!reset.state.pageMargins.letter);
  assert.equal(reset.state.cv.portableState.continuationTopMarginMm,null);assert.equal(reset.state.letter.design.continuationTopMarginMm,null);
  assert.deepEqual(reset.state.cv.data,initial.cv.data);assert.deepEqual(reset.state.letter.data,initial.letter.data);assert.deepEqual(reset.state.cover,initial.cover);
  await p.locator("#editor-menu").click();const dl=p.waitForEvent("download");await clickSaveDraft(p);const file=await dl,bytes=[];for await(const chunk of await file.createReadStream())bytes.push(chunk);
  const fresh=await browser.newPage();await fresh.goto(url);await fresh.locator("#load").setInputFiles({name:"roundtrip.json",mimeType:"application/json",buffer:Buffer.concat(bytes)});
  const imported=await waitForPersisted(fresh,j=>j?.cv.portableState.continuationTopMarginMm===null);assert.deepEqual(imported.pageMargins,reset.state.pageMargins);await fresh.close();
  await p.reload();await p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");assert.deepEqual((await savedDossier(p)).pageMargins,reset.state.pageMargins);assert.deepEqual(errors,[]);
  console.log("PASS",width,template);await p.close();
 }
}finally{await browser.close()}
