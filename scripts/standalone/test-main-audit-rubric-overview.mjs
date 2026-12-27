import {clickSaveDraft} from "./editor-action-paths.mjs";
import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve,join} from "node:path";
import {mkdir} from "node:fs/promises";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
import {savedDossier,waitForPersisted} from "./persisted-dossier.mjs";
const [url,out]=process.argv.slice(2);
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
try{
 await mkdir(out,{recursive:true});
 for(const [width,layout] of (process.env.CV_OVERVIEW_LAYOUTS?process.env.CV_OVERVIEW_LAYOUTS.split(",").map(id=>[1280,id]):[[390,"modern"],[1280,"classic"],[1280,"modern"],[1280,"editorial"],[1280,"minimal"],[1280,"timeline"]])){
  const p=await browser.newPage({viewport:{width,height:900},hasTouch:width===390});const errors=[];p.on("pageerror",e=>errors.push(e.message));
  const f=modernQaFixture();f.cv.portableState.layout=layout;
  await p.goto(url);await p.locator("#load").setInputFiles({name:"layout.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});
  await p.waitForFunction(()=>!document.querySelector("#native-docx").disabled);await p.locator('[data-open-part="cv"]').click();await p.locator("#cv-tab-design").click();
  const card=p.locator("#cv-rubric-overview");await card.waitFor({state:"attached"});await card.locator("xpath=ancestor::details[1]/summary").click();
  const row=k=>p.locator('[data-cv-overview-key="'+k+'"]');
  assert.equal(await card.locator("[data-cv-overview-key]").count(),8);
  const prev=await savedDossier(p);
  const exp=async tag=>{
   if(width!==1280)return;
   for(const fmt of ["pdf","docx"]){
      await p.locator("#editor-download").click();await p.locator("#export-all").click();await p.locator('[data-export-format="'+fmt+'"]').click();
      try{
        const [dl]=await Promise.all([p.waitForEvent("download",{timeout:90000}),p.locator("#export-submit").click({timeout:60000})]);await dl.saveAs(join(out,layout+"-"+tag+"."+fmt));await p.locator("#export-dialog").waitFor({state:"hidden"});
      }catch(err){console.error(await p.locator("#export-dialog").innerText());throw err;}
   }
  };
  await row("person").locator('[data-overview-direction="1"]').click();
  await waitForPersisted(p,v=>v?.cv?.data?.sectionOrder?.[1]==="person");
  await p.waitForFunction(()=>{const sheet=document.querySelector('#preview [data-document="cv"]');return sheet?.querySelector('[data-cv-person-flow="true"]')&&sheet.dataset.cvPagination!=="pending";});
  const personDom=await p.locator('#preview [data-document="cv"] [data-cv-section]').evaluateAll(e=>e.map(x=>x.dataset.cvSection));
  assert.ok(personDom.indexOf("custom:familie")<personDom.indexOf("person"),JSON.stringify(personDom));
  await exp("person-reordered");
  await row("person").locator("[data-overview-page-select]").selectOption("2");
  await waitForPersisted(p,v=>v?.cv?.data?.sectionLayouts?.person?.page===2);
  await p.waitForFunction(()=>document.querySelectorAll('#preview [data-document="cv"]').length===2&&document.querySelectorAll('#preview [data-document="cv"]')[1].querySelector('[data-cv-person-flow="true"]'));
  await exp("person-page2");
  await row("erfahrung").locator("[data-overview-page-select]").selectOption("2");
  await waitForPersisted(p,v=>v?.cv?.data?.sectionLayouts?.erfahrung?.page===2);
  const from=row("erfahrung").locator("[data-overview-drag]"),target=row("person");
  if(width===390){
   await row("erfahrung").scrollIntoViewIfNeeded();await target.scrollIntoViewIfNeeded();
   const a=await from.boundingBox(),b=await target.boundingBox(),cdp=await p.context().newCDPSession(p);
   const point=(x,y)=>[{x:Math.round(x),y:Math.round(y),id:0}];
   await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:point(a.x+a.width/2,a.y+a.height/2)});
   await cdp.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:point(b.x+b.width/2,b.y+b.height/2)});
   await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
  }else await from.dragTo(target);
  await waitForPersisted(p,v=>v?.cv?.data?.sectionOrder?.indexOf("erfahrung")<v?.cv?.data?.sectionOrder?.indexOf("person"));
  await exp("drag-practice-before-person");
  await p.locator("#cv-overview-add").selectOption("digitale-kenntnisse");
  const next=await waitForPersisted(p,v=>v?.cv?.data?.customSections?.some(s=>s.preset==="digitale-kenntnisse"));
  assert.deepEqual(next.cv.data.erfahrung,prev.cv.data.erfahrung);assert.deepEqual(next.cv.data.person,prev.cv.data.person);
  await p.reload();await p.locator("#cv-tab-design").click();await card.waitFor({state:"attached"});
  assert.equal(await row("person").locator("[data-overview-page-select]").inputValue(),"2");
  assert.equal(await card.locator("[data-cv-overview-key]").count(),9);
  if(width===1280&&layout==="modern"){
   const state=await savedDossier(p);await p.locator("#editor-menu").click();const dl=p.waitForEvent("download");await clickSaveDraft(p);const file=await dl,bytes=[];for await(const c of await file.createReadStream())bytes.push(c);
   const q=await browser.newPage();await q.goto(url);await q.locator("#load").setInputFiles({name:"roundtrip.json",mimeType:"application/json",buffer:Buffer.concat(bytes)});
   const rt=await waitForPersisted(q,v=>v?.cv?.data?.sectionLayouts?.person?.page===2);assert.deepEqual(rt.cv,state.cv);await q.close();
  }
  assert.deepEqual(errors,[]);await p.close();console.log(width,layout,"overview passed");
 }
}finally{await browser.close();}
