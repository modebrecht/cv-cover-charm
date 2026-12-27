import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve,join} from "node:path";
import {mkdir,writeFile} from "node:fs/promises";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
import {savedDossier,waitForPersisted} from "./persisted-dossier.mjs";
const [url,out]=process.argv.slice(2),baseline=process.env.BASELINE==="1";
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);const b=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});await mkdir(out,{recursive:true});
const inventory=[];
try{
for(const [width,height] of [[320,640],[390,844],[768,1024],[1280,850]]){
 const p=await b.newPage({viewport:{width,height},hasTouch:width<768});p.setDefaultTimeout(20000);
 const f=modernQaFixture();f.cover.template="freundlich";f.cover.layout={};f.cover.customs=[];
 await p.goto(url);await p.locator("#load").setInputFiles({name:"warm.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});await p.waitForFunction(()=>!document.querySelector("#native-docx").disabled);
 await p.locator('[data-open-part="cover"]').click();const panel=p.locator('#editor-panel [data-editor-part="cover"]');
 const fill=panel.locator("#cover-panel-fill");await p.screenshot({path:join(out,"fill-"+width+".png")});
 const groups=fill.locator("details.editor-form-card");assert.equal(await groups.count(),5);
 for(let k=0;k<5;k++){const d=groups.nth(k);if(!await d.evaluate(e=>e.open))await d.locator(":scope > summary").click();}
 const inspectControls=async root=>root.evaluate(el=>[...el.querySelectorAll("input,button,select,textarea,summary")].filter(e=>e.getClientRects().length).map(e=>({id:e.id,type:e.tagName,label:e.getAttribute("aria-label")||[...e.labels??[]].map(x=>x.textContent.trim()).join(" ")||e.textContent.trim()||e.title||"",disabled:!!e.disabled})));
 const fields=await inspectControls(fill);
 await panel.locator("#cover-tab-design").click();const design=panel.locator("#cover-panel-design");await p.locator("#cover-template-options").waitFor();
 const cards=design.locator("details.editor-form-card");for(let k=0;k<await cards.count();k++){const d=cards.nth(k);if(!await d.evaluate(e=>e.open))await d.locator(":scope > summary").click();}
 const controls=await inspectControls(design);assert.ok(controls.every(x=>x.label));
 const tools=panel.locator("#cover-element-tools"),stock=tools.locator(".free-stock-list");if(!await stock.evaluate(e=>e.open))await stock.locator("summary").click();
 await stock.locator("summary").evaluate(e=>e.scrollIntoView({block:"start"}));await p.mouse.move(0,0);await p.screenshot({path:join(out,"stock-"+width+".png")});
 const boxes=await stock.locator(".free-element-choice").evaluateAll(es=>es.map(e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}}));
 assert.ok(boxes.length>=10);
 if(!baseline){assert.ok(boxes.every(r=>r.w>80&&r.h>=44));assert.ok(Math.abs(boxes[0].w-boxes[1].w)<=1);assert.equal(boxes[0].y,boxes[1].y);}
 await stock.locator('[data-free-choice="decor-large-circle"]').click();
 const heading=tools.locator(".free-inspector-heading");await heading.evaluate(e=>e.scrollIntoView({block:"start"}));await p.screenshot({path:join(out,"inspector-"+width+".png")});
 const geometry=tools.locator(".free-inspector-group").filter({has:tools.getByText("Position und Grösse",{exact:true})}).first();
 const y=tools.locator("#cover-element-y");assert.equal(Number(await y.inputValue()),-40);
 // Change size, keep position (and the user's deliberately collapsed format group).
 const extras=tools.locator(".free-inspector-group").filter({hasText:"Form und Farbe"}).first();
 await extras.locator("summary").click();assert.equal(await extras.evaluate(e=>e.open),false);
 const opacity=tools.locator("#cover-element-opacity");await opacity.fill("90");await opacity.dispatchEvent("change");await waitForPersisted(p,v=>v.cover.layout.freundlich?.["decor-large-circle"]?.opacity===.9);
 if(!baseline)assert.equal(await extras.evaluate(e=>e.open),false);
 // Correct display with real theme change, preserving selected shape.
 if(width<1024){await p.locator("#editor-menu").click();await p.locator("#editor-theme-menu").click();await p.locator("#editor-theme-menu").click();await p.keyboard.press("Escape");}
 else{await p.locator("#home-theme").click();await p.locator("#home-theme").click();}
 await stock.locator("summary").evaluate(e=>e.scrollIntoView({block:"start"}));await p.screenshot({path:join(out,"stock-dark-"+width+".png")});
 const overflow=await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth||document.querySelector("[data-editor-form-scroll]").scrollWidth>document.querySelector("[data-editor-form-scroll]").clientWidth+1);
 assert.equal(overflow,false);
 const inspectorControls=await inspectControls(tools);assert.ok(inspectorControls.every(x=>x.label));
 if(!baseline&&width===390){
  await panel.locator("#cover-tab-fill").click();
  // Explicitly exercise every editable standard text field, not only presence.
  const values={kicker:"Bewerbung",beruf:"Mediamatikerin EFZ",eyebrow:"Lehrstelle",lehrbeginn:"August 2027",lehrbetrieb:"Testfirma AG",ansprechperson:"Frau Muster",betriebAdresse:"Teststrasse 8",vorname:"Mira",nachname:"Test",adresse:"Bergweg 2",plzOrt:"4500 Solothurn",telefon:"079 123 45 66",email:"mira@example.ch",geburtsdatum:"11.07.2010"};
  for(const [key,val] of Object.entries(values)){await fill.locator("#cover-"+key).fill(val);await waitForPersisted(p,v=>v.cover.data[key]===val);}
  const d=await savedDossier(p);for(const [key,val] of Object.entries(values))assert.equal(d.cover.data[key],val);
  assert.deepEqual(d.cv,f.cv);assert.deepEqual(d.letter,f.letter);
  await p.reload();await p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");
  const stored=await savedDossier(p);for(const [key,val] of Object.entries(values))assert.equal(stored.cover.data[key],val);
 }
 inventory.push({width,fields,controls,stockButtons:boxes.length,stockGeometry:boxes,inspectorControls});
 console.log("PASS",width,"fill",fields.length,"design",controls.length,"stock",boxes.length);
 await p.close();
}
await writeFile(join(out,"inventory.json"),JSON.stringify(inventory,null,2));
}finally{await b.close()}
