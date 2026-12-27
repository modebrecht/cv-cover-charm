import {clickSaveDraft} from "./editor-action-paths.mjs";
import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve,join} from "node:path";
import {mkdir,writeFile} from "node:fs/promises";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
import {savedDossier,waitForPersisted} from "./persisted-dossier.mjs";
const [url,out]=process.argv.slice(2);
const engines=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const engine=process.env.CV_BROWSER_ENGINE??"chromium",binary=engine==="webkit"?process.env.WEBKIT_BIN:process.env.CHROMIUM_BIN;
const browser=await engines[engine].launch(binary?{executablePath:binary}:{});
try{
 await mkdir(out,{recursive:true});
 const cases=process.env.CV_CONTACT_CASES?JSON.parse(process.env.CV_CONTACT_CASES):[[390,"sidebar","modern","modern"],[1280,"sidebar","modern","modern"],[1280,"citrus","citrus","classic"],[1280,"classic","modern","classic"],[1280,"mirrored","modern","modern","mirrored"],[1280,"narrow","ledger","modern"]];
 for(const [width,name,template,layout,position,single] of cases){
  const p=await browser.newPage({viewport:{width,height:900},hasTouch:width===390});const errors=[];p.on("pageerror",e=>errors.push(e.message));
  const f=modernQaFixture();f.cv.design.template=template;f.cv.portableState.layout=layout;if(position){f.cv.portableState.infoPosition=position;f.cv.portableState.mirrored=position==="mirrored";}
  if(!single){Object.assign(f.cv.data.person,{geburtsort:"Bern",heimatort:"Solothurn",nationalitaet:"Schweiz"});delete f.cv.design.personalInfoAligned;}else{Object.assign(f.cv.data.person,{geburtsort:"",heimatort:"",nationalitaet:""});f.cv.design.personalInfoAligned=true;}
  await p.goto(url);await p.locator("#load").setInputFiles({name:name+".json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});await p.waitForFunction(()=>!document.querySelector("#native-docx").disabled);
  await p.locator('[data-open-part="cv"]').click();await p.locator("#cv-person-display summary").click();
  const check=p.locator("#cv-person-personalInfoAligned");assert.equal(await check.isVisible(),true);assert.equal(await check.isChecked(),true);
  const before=await savedDossier(p);
  const shared=["modern","executive"].includes(layout)||template==="citrus";
  const capture=async()=>p.evaluate(()=>{
    const page=document.querySelector('#preview [data-document="cv"]');const b=page.getBoundingClientRect(),k=210/b.width;
    const rows=[...page.querySelectorAll('[data-cv-shared-personal-row]')].map(row=>{
      const label=row.querySelector('[data-cv-shared-personal-label]'),value=row.querySelector('[data-cv-shared-personal-value]');const l=label.getBoundingClientRect(),v=value.getBoundingClientRect();
      return {label:label.textContent.trim(),value:value.textContent,id:row.dataset.cvSharedPersonalRow,tx:(v.x-b.x+(parseFloat(getComputedStyle(value).paddingLeft)||0))*k,ty:(v.y-b.y)*k,h:v.height*k,lx:(l.x-b.x)*k,ly:(l.y-b.y)*k};
    });return {rows,pages:document.querySelectorAll('#preview [data-document="cv"]').length};
  });
  if(shared){await p.waitForFunction(n=>document.querySelectorAll('#preview [data-cv-shared-personal-row]').length===n,single?0:4);const s=await capture();assert.ok(s.rows.every(r=>Math.abs(r.tx-s.rows[0].tx)<.05)); if(single)assert.match(await p.locator("#preview [data-document=cv]").innerText(),/14\.03\.2010/);}
  else await p.locator('#preview .brief-cv-contact-grid').waitFor({state:"attached"});
  const exportPair=async(tag)=>{
    if(width!==1280)return;
    if(shared)await writeFile(join(out,name+"-"+tag+".json"),JSON.stringify(await capture()));
    for(const fmt of ["pdf","docx"]){
      await p.locator("#editor-download").click();await p.locator("#export-all").click();await p.locator('[data-export-format="'+fmt+'"]').click();
      try{
       const [dl]=await Promise.all([p.waitForEvent("download",{timeout:90000}),p.locator("#export-submit").click({timeout:60000})]);await dl.saveAs(join(out,name+"-"+tag+"."+fmt));await p.locator("#export-dialog").waitFor({state:"hidden"});
      }catch(e){console.error(name,tag,fmt,await p.locator("#export-dialog").innerText());throw e;}
    }
  };
  await exportPair("on");
  await check.uncheck();await waitForPersisted(p,v=>v?.cv?.design?.personalInfoAligned===false);
  if(shared)await p.waitForFunction(()=>document.querySelectorAll('#preview [data-cv-shared-personal-row]').length===0);
  else await p.locator('#preview .brief-cv-contact-grid').waitFor({state:"detached"});
  await exportPair("off");
  await check.check();await waitForPersisted(p,v=>v?.cv?.design?.personalInfoAligned===true);
  const after=await savedDossier(p);assert.deepEqual(after.cv.data,before.cv.data);
  await p.reload();if(!await p.locator("#cv-person-display").evaluate(e=>e.open))await p.locator("#cv-person-display summary").click();assert.equal(await check.isChecked(),true);
  if(shared)await p.waitForFunction(n=>document.querySelectorAll('#preview [data-cv-shared-personal-row]').length===n,single?0:4);
  if(width===1280&&name==="sidebar"){
    await p.locator("#editor-menu").click();const dl=p.waitForEvent("download");await clickSaveDraft(p);const file=await dl,bytes=[];for await(const c of await file.createReadStream())bytes.push(c);
    const q=await browser.newPage();await q.goto(url);await q.locator("#load").setInputFiles({name:"roundtrip.json",mimeType:"application/json",buffer:Buffer.concat(bytes)});
    const rt=await waitForPersisted(q,v=>v?.cv?.design?.personalInfoAligned===true);assert.deepEqual(rt.cv,after.cv);await q.close();
  }
  assert.deepEqual(errors,[]);await p.close();console.log(width,name,"passed");
 }
}finally{await browser.close();}
