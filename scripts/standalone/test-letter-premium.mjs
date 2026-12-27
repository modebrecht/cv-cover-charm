import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {mkdir,writeFile} from "node:fs/promises";
const {chromium}=await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href);
import {modernQaFixture} from "./modern-qa-fixture.mjs";
import {savedDossier,waitForPersisted} from "./persisted-dossier.mjs";
const b=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
const [url,out]=process.argv.slice(2);await mkdir(out,{recursive:true});const inventory=[];
try{for(const [width,height] of [[320,640],[390,844],[768,1024],[1280,850]]){
 const p=await b.newPage({viewport:{width,height},hasTouch:width<768});
 const f=modernQaFixture();const errors=[];p.on("pageerror",e=>errors.push(e.message));await p.goto(url);await p.locator("#load").setInputFiles({name:"fixture.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});await p.waitForFunction(()=>!document.querySelector("#native-docx").disabled);
 await p.locator('[data-open-part="letter"]').click();if(await p.locator("#editor-form-toggle").getAttribute("aria-expanded")==="false")await p.locator("#editor-form-toggle").click();
 const panel=p.locator('#editor-panel [data-editor-part="letter"]');const t=panel.locator(".letter-rich-toolbar");await t.waitFor();
 const more=panel.getByRole("button",{name:"Weitere Werkzeuge"});
 assert.equal(await more.getAttribute("aria-expanded"),"false");await panel.locator(".letter-advanced-tools").waitFor({state:"hidden"});
 assert.equal(await panel.locator("#letter-text").getAttribute("aria-label"),"Brieftext");
 await p.screenshot({path:out+"/letter-fill-"+width+".png"});
 const before=await savedDossier(p);
 // Expand while a real text range is selected. Formatting must affect the
 // saved selection rather than inserting at the end of the document.
 await panel.locator("#letter-text").evaluate(el=>{el.focus();const b=el.firstElementChild,r=document.createRange();r.selectNodeContents(b);const s=getSelection();s.removeAllRanges();s.addRange(r);el.dispatchEvent(new KeyboardEvent("keyup",{bubbles:true}));});
 await more.click();assert.equal(await more.getAttribute("aria-expanded"),"true");
 await panel.locator(".letter-advanced-tools").waitFor({state:"visible"});
 await p.screenshot({path:out+"/letter-tools-"+width+".png"});
 await panel.getByRole("button",{name:"2 Spalten",exact:true}).click();await waitForPersisted(p,v=>v.letter.data.richTextHtml.includes('data-columns="2"'));
 const edited=await savedDossier(p);assert.deepEqual(edited.cover,before.cover);assert.deepEqual(edited.cv,before.cv);
 await panel.getByRole("button",{name:"Rückgängig",exact:true}).click();await waitForPersisted(p,v=>!v.letter.data.richTextHtml.includes('data-columns="2"'));
 await more.click();assert.equal(await more.getAttribute("aria-expanded"),"false");
 // Check the actual collapsed editor for overflow, then open all controls for inventory.
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth||document.querySelector("[data-editor-form-scroll]").scrollWidth>document.querySelector("[data-editor-form-scroll]").clientWidth+1),false);
 await more.click();
 const fill=panel.locator("#letter-panel-fill");for(const card of await fill.locator("details.editor-form-card").all())if(!await card.evaluate(e=>e.open))await card.locator(":scope>summary").click();
 const inspect=root=>root.evaluate(el=>[...el.querySelectorAll("input,button,select,textarea,summary,[contenteditable=true]")].filter(e=>e.getClientRects().length).map(e=>({id:e.id,type:e.tagName,label:e.getAttribute("aria-label")||[...e.labels??[]].map(x=>x.textContent.trim()).join(" ")||e.textContent.trim()||e.title||"",disabled:!!e.disabled})));
 const fields=await inspect(fill);
 if(width===390){
  const initial=await savedDossier(p);
  const values={betreff:"Bewerbung als Mediamatikerin EFZ",ort:"Solothurn",datum:"27.12.2026",absenderName:"Mira Muster",absenderAdresse:"Testweg 8",absenderPlzOrt:"4500 Solothurn",absenderTelefon:"079 555 44 33",absenderEmail:"mira@example.ch",empfaengerFirma:"Testfirma AG",empfaengerName:"Frau Muster",empfaengerAdresse:"Hauptstrasse 1",empfaengerPlzOrt:"3000 Bern"};
  for(const [key,val] of Object.entries(values)){await fill.locator("#letter-"+key).fill(val);await waitForPersisted(p,v=>v.letter.data[key]===val);}
  const changed=await savedDossier(p);assert.deepEqual(changed.cover,initial.cover);assert.deepEqual(changed.cv,initial.cv);
  assert.equal(changed.letter.data.text,initial.letter.data.text);
  await p.reload();await p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");
  for(const [key,val] of Object.entries(values))assert.equal((await savedDossier(p)).letter.data[key],val);
 }
 await panel.getByRole("tab",{name:"Gestalten"}).click();const design=panel.locator("#letter-panel-design");await design.waitFor();await p.screenshot({path:out+"/letter-design-"+width+".png"});
 for(const card of await design.locator("details.editor-form-card").all())if(!await card.evaluate(e=>e.open))await card.locator(":scope>summary").click();
 const controls=await inspect(design);inventory.push({width,fields,controls});assert.ok(fields.every(x=>x.label)&&controls.every(x=>x.label));
 if(width<1024){await p.locator("#editor-menu").click();await p.locator("#editor-theme-menu").click();await p.locator("#editor-theme-menu").click();await p.keyboard.press("Escape");}else {await p.locator("#home-theme").click();await p.locator("#home-theme").click();}
 await panel.getByRole("tab",{name:"Ausfüllen"}).click();await more.scrollIntoViewIfNeeded();await p.screenshot({path:out+"/letter-dark-"+width+".png"});assert.deepEqual(errors,[]);
 console.log(width,fields.length,controls.length,fields.filter(f=>!f.label),controls.filter(f=>!f.label));await p.close();
}await writeFile(out+"/inventory.json",JSON.stringify(inventory,null,2));}finally{await b.close()}
