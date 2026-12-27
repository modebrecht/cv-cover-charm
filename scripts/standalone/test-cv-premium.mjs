import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve,join} from "node:path";
import {mkdir,writeFile} from "node:fs/promises";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
import {savedDossier,waitForPersisted} from "./persisted-dossier.mjs";
const [url,out]=process.argv.slice(2),baseline=process.env.BASELINE==="1";
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
await mkdir(out,{recursive:true});
const inventory=[];
try{
for(const [width,height] of [[320,640],[390,844],[768,1024],[1280,850]]){
 const p=await browser.newPage({viewport:{width,height},hasTouch:width<768});
 const f=modernQaFixture();const errors=[];p.on("pageerror",e=>errors.push(e.message));
 await p.goto(url);await p.locator("#load").setInputFiles({name:"fixture.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});
 await p.waitForFunction(()=>!document.querySelector("#native-docx").disabled);
 await p.locator('[data-open-part="cv"]').click();
 if(await p.locator("#editor-form-toggle").getAttribute("aria-expanded")==="false")await p.locator("#editor-form-toggle").click();
 const panel=p.locator('#editor-panel [data-editor-part="cv"]');
 const fill=panel.locator("#cv-panel-fill");await fill.waitFor();
 const cards=panel.locator('[data-cv-rubric]');const rubric=cards.filter({has:p.locator('[id="cv-custom:familie-0-titel"]')});
 const family=panel.locator('[data-cv-rubric="custom:familie"]');
 const open=async c=>{if(!await c.evaluate(e=>e.open))await c.locator(":scope > summary").click();};
 await open(family);await family.locator(":scope > summary").evaluate(e=>e.scrollIntoView({block:"start"}));
 await p.mouse.move(0,0);await p.screenshot({path:join(out,"family-"+width+".png")});
 const groups=fill.locator("details.editor-form-card");for(let i=0;i<await groups.count();i++)await open(groups.nth(i));
 const inspect=async root=>root.evaluate(el=>[...el.querySelectorAll("input,button,select,textarea,summary")].filter(e=>e.getClientRects().length).map(e=>({id:e.id,type:e.tagName,label:e.getAttribute("aria-label")||[...e.labels??[]].map(x=>x.textContent.trim()).join(" ")||e.textContent.trim()||e.title||"",disabled:!!e.disabled})));
 if(!baseline){
  if(width===390){
    const before=await savedDossier(p);
    const values={vorname:"Mira",nachname:"Muster",untertitel:"Schülerin",adresse:"Testweg 9",plzOrt:"4500 Solothurn",telefon:"079 555 11 22",email:"mira@example.ch",geburtsdatum:"04.05.2010",geburtsort:"Bern",heimatort:"Solothurn",nationalitaet:"Schweiz"};
    for(const [key,val] of Object.entries(values)){await fill.locator("#cv-person-"+key).fill(val);await waitForPersisted(p,v=>v.cv.data.person[key]===val);}
    // First row of every standard rubric: edit the real input, confirm durable storage, then restore initial content.
    for(const key of ["schule","erfahrung","sprachen","hobbys","staerken","referenzen"]){
      const field=fill.locator('[data-cv-rubric="'+key+'"] [data-row="0"] input').last();
      const beforeValue=await field.inputValue();
      await field.fill(beforeValue+" QA");await savedDossier(p);
      assert.equal(await field.inputValue(),beforeValue+" QA");
      await field.fill(beforeValue);await savedDossier(p);
    }
    const edited=await savedDossier(p);assert.deepEqual(edited.cover,before.cover);assert.deepEqual(edited.letter,before.letter);
    await p.reload();await p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");
    const restored=await savedDossier(p);for(const [key,val] of Object.entries(values))assert.equal(restored.cv.data.person[key],val);
    for(const g of await fill.locator("details.editor-form-card").all())await open(g);
  }
  const settings=family.locator("[data-rubric-settings]");assert.equal(await settings.evaluate(e=>e.open),false);
  assert.equal(await family.locator("[data-row]").first().getByRole("button",{name:"Nach oben"}).count(),0);
  const top=await family.locator("[data-row]").first().boundingBox();const bar=await settings.boundingBox();
  assert.ok(top.y<bar.y+bar.height+80,"Einträge direkt sichtbar");
  for(const setting of await fill.locator("[data-rubric-settings]").all()){
    if(!await setting.evaluate(e=>e.open))await setting.locator(":scope > summary").click();
  }
  await family.locator("[data-rubric-settings] > summary").evaluate(e=>e.scrollIntoView({block:"start"}));await p.screenshot({path:join(out,"settings-"+width+".png")});
  await family.locator("[data-rubric-settings] > summary").click();
  const initial=await savedDossier(p);const cell=family.locator('[id="cv-custom:familie-0-ort"]');
  await cell.fill("Mira Muster");await waitForPersisted(p,v=>v.cv.data.customSections.find(x=>x.id==="familie").entries[0].ort==="Mira Muster");
  const edited=await savedDossier(p);assert.deepEqual(edited.cover,initial.cover);assert.deepEqual(edited.letter,initial.letter);
  await cell.fill(initial.cv.data.customSections.find(x=>x.id==="familie").entries[0].ort);await waitForPersisted(p,v=>v.cv.data.customSections.find(x=>x.id==="familie").entries[0].ort===initial.cv.data.customSections.find(x=>x.id==="familie").entries[0].ort);
  await family.locator("[data-rubric-settings] > summary").click();assert.equal(await settings.evaluate(e=>e.open),true);
 }
 const fields=await inspect(fill);assert.ok(fields.every(x=>x.label));
 await panel.getByRole("tab",{name:"Gestalten"}).click();
 const design=panel.locator("#cv-panel-design");await design.waitFor();
 const dGroups=design.locator("details.editor-form-card");for(let i=0;i<await dGroups.count();i++)await open(dGroups.nth(i));
 const overview=panel.locator("#cv-rubric-overview");await overview.locator("..").locator("summary").evaluate(e=>e.scrollIntoView({block:"start"}));await p.screenshot({path:join(out,"overview-"+width+".png")});
 const controls=await inspect(design);assert.ok(controls.every(x=>x.label));
 if(!baseline){
  const rows=await overview.locator(".cv-overview-row").evaluateAll(es=>es.map(e=>({h:e.getBoundingClientRect().height,button:[...e.querySelectorAll("button,select")].map(b=>b.getBoundingClientRect().height),name:e.querySelector(".cv-overview-name").textContent})));
  assert.ok(rows.every(r=>r.button.every(h=>h>=44)));
  const overflow=await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth||document.querySelector("[data-editor-form-scroll]").scrollWidth>document.querySelector("[data-editor-form-scroll]").clientWidth+1);assert.equal(overflow,false);
  if(width<1024){await p.locator("#editor-menu").click();await p.locator("#editor-theme-menu").click();await p.locator("#editor-theme-menu").click();await p.keyboard.press("Escape");}
  else {await p.locator("#home-theme").click();await p.locator("#home-theme").click();}
  await overview.locator("..").locator("summary").evaluate(e=>e.scrollIntoView({block:"start"}));await p.screenshot({path:join(out,"overview-dark-"+width+".png")});
 }
 inventory.push({width,fields,controls});
 console.log(width,fields.length,controls.length,fields.filter(v=>!v.label),controls.filter(v=>!v.label));
 assert.deepEqual(errors,[]);await p.close();
}
await writeFile(join(out,"inventory.json"),JSON.stringify(inventory,null,2));
}finally{await browser.close()}
