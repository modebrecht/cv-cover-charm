import assert from "node:assert/strict";import {pathToFileURL} from "node:url";import {resolve} from "node:path";import {modernQaFixture} from "./modern-qa-fixture.mjs";import {savedDossier} from "./persisted-dossier.mjs";
const [url]=process.argv.slice(2),{chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href),browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
try{
 for(const width of [320,390,768,1280]){
  const p=await browser.newPage({viewport:{width,height:850},hasTouch:width<768}),errors=[];p.on("pageerror",e=>errors.push(e.message));
  const f=modernQaFixture();Object.assign(f.cover.data,{beruf:"",lehrbeginn:"",vorname:"",nachname:"",adresse:"",plzOrt:"",telefon:"",email:"",geburtsdatum:"",foto:null,showBetriebOnCover:false,showBeilagenOnCover:true});
  Object.assign(f.cv.data.person,{vorname:"Lea",nachname:"",email:"",foto:null});Object.assign(f.letter.data,{absenderName:"Anna Meier",absenderEmail:"anna@beispiel.ch",empfaengerFirma:"Technik AG",empfaengerName:"Herr Weber",empfaengerAdresse:"Bergweg 6",empfaengerPlzOrt:"4500 Solothurn",betreff:"Bewerbung um eine Lehrstelle als Informatikerin EFZ"});
  await p.goto(url);await p.locator("#load").setInputFiles({name:"qa.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});await p.waitForFunction(()=>document.querySelector('#preview [data-document="cover"]'));
  await p.locator('[data-open-part="cover"]').click();if(await p.locator("#editor-form-toggle").getAttribute("aria-expanded")==="false")await p.locator("#editor-form-toggle").click();
  const panel=p.locator('#editor-panel [data-editor-part="cover"]');const hint=key=>panel.locator('[data-cover-form-hint="'+key+'"]');
  assert.equal(await hint("application").textContent(),"0 / 2");assert.equal(await hint("person").textContent(),"0 / 7");assert.equal(await hint("photo").textContent(),"optional");assert.equal(await hint("employer").textContent(),"ausgeblendet");assert.equal(await hint("attachments").textContent(),"angezeigt");
  await panel.locator("#cover-lehrbeginn").fill("August 2027");assert.equal(await hint("application").textContent(),"1 / 2");
  await panel.locator("#cover-transfer").click();await p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");
  assert.equal(await hint("application").textContent(),"2 / 2");assert.equal(await hint("employer").textContent(),"3 / 3 · angezeigt");assert.equal(await hint("person").textContent(),"7 / 7");
  const d=await savedDossier(p);assert.equal(d.cover.data.vorname,"Lea");assert.equal(d.cover.data.nachname,"Meier");assert.equal(d.cover.data.email,"anna@beispiel.ch");assert.equal(d.cover.data.betriebAdresse,"Bergweg 6, 4500 Solothurn");assert.equal(d.cover.data.lehrbeginn,"August 2027");assert.deepEqual(d.cv,f.cv);assert.deepEqual(d.letter,f.letter);
  const attachments=hint("attachments").locator("xpath=ancestor::details[1]");if(!await attachments.evaluate(e=>e.open))await attachments.locator("summary").click();await panel.locator("#cover-showBeilagenOnCover").uncheck();assert.equal(await hint("attachments").textContent(),"ausgeblendet");
  assert.ok(await panel.locator("[data-cover-form-hint]").evaluateAll(nodes=>nodes.every(n=>{const r=n.getBoundingClientRect(),s=n.closest("summary").getBoundingClientRect();return r.left>=s.left&&r.right<=s.right+.5;})));
  await p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");await p.reload();await p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");assert.equal(await hint("application").textContent(),"2 / 2");assert.equal(await hint("attachments").textContent(),"ausgeblendet");
  assert.deepEqual(errors,[]);console.log("PASS",width);await p.close();
 }
}finally{await browser.close();}
