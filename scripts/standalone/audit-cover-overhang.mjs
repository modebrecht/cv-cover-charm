import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve} from "node:path";
import {writeFile} from "node:fs/promises";
import {waitForPersisted} from "./persisted-dossier.mjs";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
const [url,out]=process.argv.slice(2);
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);const b=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
try{
 const p=await b.newPage({viewport:{width:1280,height:900}});p.setDefaultTimeout(20000);
 const f=modernQaFixture();f.cover.layout={};f.cover.customs=[];
 await p.goto(url);await p.locator("#load").setInputFiles({name:"stock-test.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});
 await p.waitForFunction(()=>!document.querySelector("#native-docx").disabled);await p.locator('[data-open-part="cover"]').click();await p.locator("#cover-tab-design").click();
 const options=p.locator("#cover-template-options"),buttons=options.locator("button");await buttons.first().waitFor();
 const names=await buttons.evaluateAll(bs=>bs.map(b=>({label:b.textContent.trim(),id:b.dataset.template})));
 const geom=[];
 for(let i=0;i<names.length;i++){
  const button=buttons.nth(i);await button.click();await p.waitForFunction(i=>document.querySelectorAll("#cover-template-options button")[i]?.getAttribute("aria-pressed")==="true",i);
  const name=names[i].label;
  await p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");
  const v=await p.evaluate(async()=>{
   const {openDossierStore}=await import(new URL("./local-dossiers.mjs",location.href));const s=await openDossierStore("cvcc-standalone:v1:"+new URL("./",location.href).pathname);let model;try{model=(await s.readActive()).project;}finally{s.close();}
   const page=document.querySelector('#preview [data-document="cover"]');const r=page.getBoundingClientRect(),k=210/r.width;return {template:model.cover.template,blocks:[...page.querySelectorAll("[data-cover-block]")].map(e=>{const x=e.getBoundingClientRect();return {id:e.dataset.coverBlock,kind:e.dataset.coverKind,shape:e.dataset.coverShape,x:+((x.x-r.x)*k).toFixed(3),y:+((x.y-r.y)*k).toFixed(3),w:+(x.width*k).toFixed(3),h:+(x.height*k).toFixed(3)}})};
  });
  geom.push({name,...v});
  if(process.env.CHECK_RESTORE==="1"){
   for(const shape of v.blocks.filter(x=>x.kind==="shape"&&(x.x<-.05||x.y<-.05||x.x+x.w>210.05||x.y+x.h>297.05))){
    const tools=p.locator("#cover-element-tools"),details=tools.locator("xpath=ancestor::details[1]");
    if(!await details.evaluate(e=>e.open))await details.locator(":scope > summary").click();
    const stock=tools.locator(".free-stock-list");if(!await stock.evaluate(e=>e.open))await stock.locator("summary").click();
    await stock.locator('[data-free-choice="'+shape.id+'"]').click();
    const x=p.locator("#cover-element-x"),y=p.locator("#cover-element-y");
    const original=[Number(await x.inputValue()),Number(await y.inputValue())];
    const set=async(el,key,val)=>{await el.fill(String(val));await el.dispatchEvent("change");await waitForPersisted(p,v=>v.cover.layout[v.cover.template]?.[shape.id]?.[key]===val);};
    await set(x,"x",Math.round(Math.max(0,Math.min(210-shape.w,original[0]+20))*10)/10);
    await set(y,"y",Math.round(Math.max(0,Math.min(297-shape.h,original[1]+20))*10)/10);
    await set(x,"x",original[0]);await set(y,"y",original[1]);
    await p.locator("#cover-element-reset").click();
    await waitForPersisted(p,v=>!v.cover.layout[v.cover.template]?.[shape.id]);
    assert.equal(Number(await x.inputValue()),original[0]);assert.equal(Number(await y.inputValue()),original[1]);
    console.log("Recovered exact default:",v.template,shape.id,original);
   }
  }
 }
 assert.equal(new Set(geom.map(x=>x.template)).size,geom.length);
 const over=geom.flatMap(t=>t.blocks.filter(x=>x.x<-.05||x.y<-.05||x.x+x.w>210.05||x.y+x.h>297.05).map(x=>({template:t.template,...x})));
 await writeFile(out,JSON.stringify(geom,null,2));console.log(JSON.stringify({templates:geom.length,overhanging:over},null,2));
}finally{await b.close()}
