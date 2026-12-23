import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve,join} from "node:path";
import {mkdir} from "node:fs/promises";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
import {savedDossier} from "./persisted-dossier.mjs";
const [url,out]=process.argv.slice(2);
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const b=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
try{
 if(out)await mkdir(out,{recursive:true});
 for(const width of [320,390,768,1280]){
  const p=await b.newPage({viewport:{width,height:850},hasTouch:width<768});
  const errors=[];p.on("pageerror",e=>errors.push(e.message));p.on("console",m=>{if(m.type()==="error")errors.push(m.text())});
  await p.goto(url);await p.locator("#load").setInputFiles({name:"swatches.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(modernQaFixture()))});
  await p.waitForFunction(()=>!document.querySelector("#native-docx").disabled);
  await p.locator('[data-open-part="cover"]').click();
  let count=0;
  for(const part of ["cover","cv","letter"]){
    if(part!=="cover"){await p.locator("#editor-menu").click();await p.locator(`[data-editor-open="${part}"]`).click();}
    await p.locator(`#${part}-tab-design`).click();
    const grid=p.locator(`#${part}-template-options [data-cover-template-grid]`);
    await grid.locator("button").first().waitFor();
    const valid=await grid.evaluate(async g=>{
      const {standaloneTemplateChoices}=await import(new URL("./native-docx.mjs",location.href).href);
      const choices=new Map(standaloneTemplateChoices.map(x=>[x.id,x]));
      return [...g.querySelectorAll("button")].map(button=>{
        const t=choices.get(button.dataset.templateChoice);
        const sample=button.querySelector(".template-color-preview");
        const r=sample.getBoundingClientRect(),br=button.getBoundingClientRect();
        const chips=[...sample.children];
        const check=chips.every((el,i)=>{
          const h=t.swatch[i].color.slice(1),rgb="rgb("+[0,2,4].map(n=>parseInt(h.slice(n,n+2),16)).join(", ")+")";
          return el.dataset.colorRole===t.swatch[i].key&&getComputedStyle(el).backgroundColor===rgb;
        });
        return {valid:check&&chips.length===t.swatch.length&&r.width>10&&r.height>5&&r.left>=br.left&&r.right<=br.right&&sample.getAttribute("aria-hidden")==="true"&&button.textContent===t.name,id:t.id};
      });
    });
    assert.equal(valid.length,38);assert.ok(valid.every(x=>x.valid),JSON.stringify(valid.filter(x=>!x.valid)));count+=valid.length;
    if(out&&part==="cover")await p.screenshot({path:join(out,`templates-${width}.png`),animations:"disabled"});
    const btn=grid.getByRole("button",{name:"Violet Pulse",exact:true});await btn.scrollIntoViewIfNeeded();
    const scroll=p.locator("[data-editor-form-scroll]"),prior=await scroll.evaluate(e=>e.scrollTop);
    await btn.click();await p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");
    assert.equal(await btn.getAttribute("aria-pressed"),"true");assert.equal(await scroll.evaluate(e=>e.scrollTop),prior);
    const saved=await savedDossier(p);assert.equal(part==="cover"?saved.cover.template:saved[part].design.template,"violetPulse");
  }
  assert.deepEqual(errors,[]);console.log(JSON.stringify({width,swatches:count,exactOriginalColors:true,noTextAdded:true,selectionAndScroll:true}));
  await p.close();
 }
}finally{await b.close()}
