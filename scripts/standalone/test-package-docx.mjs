import {dossierDownloadName} from "../../standalone/download-names.mjs";
import {citrusQaFixture} from "./citrus-qa-fixture.mjs";
import {writeFileSync} from "node:fs";
import {captureModernWebAnchors,CITRUS_ANCHORS} from "./modern-anchor-probes.mjs";
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
const [origin,file]=process.argv.slice(2);
if(!origin?.endsWith('/') || !file) throw new Error('Usage: node scripts/standalone/test-package-docx.mjs <static-URL-ending-in-slash> <output.docx>');
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE
  ? pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href : 'playwright');
const b=await chromium.launch(process.env.CHROMIUM_BIN ? {executablePath:process.env.CHROMIUM_BIN} : {});
try{
const p=await b.newPage({viewport:{width:390,height:844}});
const requests=[],errs=[];
p.on('request',r=>requests.push(r.url()));p.on('pageerror',e=>errs.push(e.message));
p.on('console',m=>{if(['error','warning'].includes(m.type())&&!m.text().startsWith('Canvas2D: Multiple readback operations using getImageData are faster with the willReadFrequently attribute set to true.')) errs.push(m.text())});
await p.goto(origin);
const button=p.locator('#native-docx');
assert.equal(await button.count(),1);
assert.equal(await button.isEnabled(),false);
const fixture=JSON.parse(readFileSync(new URL('../../tests/fixtures/import/modern-sidebar-from-23okt.json',import.meta.url),'utf8'));
const importProject=payload=>p.locator('#load').setInputFiles({name:'local.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(payload))});
await importProject({...fixture,letter:{...fixture.letter,design:{...fixture.letter.design,template:'orbit'}}});
assert.equal(await button.isEnabled(),false);
await importProject(fixture);
await p.waitForFunction(()=>!document.querySelector("#native-docx").disabled);
await p.locator('[data-open-part="cover"]').click();
await p.locator('#cover-beruf').fill('Informatikerin EFZ');
await p.locator('#editor-home').click();
const [download]=await Promise.all([p.waitForEvent('download',{timeout:10000}).catch(async error=>{console.error(await p.locator("#status").textContent());throw error}),button.evaluate(el=>el.click())]);
assert.equal(download.suggestedFilename(),dossierDownloadName(fixture,"docx"));
await download.saveAs(file);
await p.getByText('Word-Datei erstellt.').waitFor({state:"attached"});
const mixed=citrusQaFixture({mixedOnly:true});
await importProject(mixed);
await p.locator('#preview [data-document="letter"][data-template="citrus"]').waitFor();
const citrusCover=p.locator('#preview [data-document="cover"][data-template="citrus"]');
await citrusCover.getByText('Citrus Titelblatt Test',{exact:true}).waitFor();
assert.match(await citrusCover.evaluate(el=>getComputedStyle(el).backgroundImage),/155deg.*185, 74, 96/);
const card=citrusCover.locator('[data-cover-surface="citrus-card"]');
assert.equal(await card.count(),1);
assert.equal(await card.evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(255, 253, 249)');
assert.equal(await p.locator('#preview [data-document="cv"][data-template="modern"]').count(),1);
await p.waitForFunction(()=>!document.querySelector("#native-docx").disabled && !document.querySelector("#browser-pdf").disabled);
for (const [selector,ext] of [['#native-docx','docx'],['#browser-pdf','pdf']]) {
  const [result]=await Promise.all([p.waitForEvent('download',{timeout:10000}).catch(async error=>{console.error(await p.locator("#status").textContent());throw error}),p.locator(selector).evaluate(el=>el.click())]);
  assert.equal(result.suggestedFilename(),dossierDownloadName(mixed,ext));
  await result.saveAs(file.replace(/\.docx$/,'-mixed.'+ext));
}
// Browser print keeps searchable text for position comparison with Writer.
await p.evaluate(()=>document.fonts.ready.then(()=>true));
await p.pdf({path:file.replace(/\.docx$/,'-mixed-print.pdf'),printBackground:true,preferCSSPageSize:true});
const citrus=citrusQaFixture();
await importProject(citrus);
const citrusCv=p.locator('#preview [data-document="cv"][data-template="citrus"]');
await citrusCv.getByText('Citrus Lebenslauf Test',{exact:true}).waitFor();
await citrusCv.last().filter({hasText:"Klassenlehrer"}).waitFor();
assert.equal(await citrusCv.count(),1);
assert.equal(await citrusCv.first().locator('[data-cv-story]').count(),1);
assert.equal(await citrusCv.locator('.citrus-cv-pill').count(),0);
const citrusContact=citrusCv.locator('[data-citrus-contact-row]');
assert.deepEqual(await citrusContact.allTextContents(),[
  "Dorfstrasse 12·4535 Hubersdorf","079 123 45 67·lea.mueller@example.ch",
]);
assert.ok(await citrusCv.locator('[data-cv-accent="section"]').count()>0);
assert.match(await citrusCv.locator('.citrus-original-masthead').evaluate(el=>getComputedStyle(el).backgroundImage),/112deg.*251, 113, 133.*251, 191, 36/);
assert.match(await citrusCv.locator('.citrus-original-footer').evaluate(el=>getComputedStyle(el).backgroundImage),/90deg.*251, 191, 36.*251, 113, 133/);
assert.equal((await citrusCv.locator(".citrus-original-footer").textContent()).trim(),"");
const citrusLetter=p.locator('#preview [data-document="letter"][data-template="citrus"]');
assert.deepEqual(await citrusLetter.locator('[data-citrus-contact-row]').allTextContents(),
  await citrusContact.allTextContents());
if (process.env.CITRUS_LETTER_SCREENSHOT || process.env.CITRUS_CV_SCREENSHOT) {
  const proof=await p.addStyleTag({content:"#preview {position:relative;inset:auto;width:min(100%,210mm)}"});
  try {
    if (process.env.CITRUS_LETTER_SCREENSHOT)
      await citrusLetter.screenshot({path:process.env.CITRUS_LETTER_SCREENSHOT,animations:"disabled"});
    if (process.env.CITRUS_CV_SCREENSHOT)
      await citrusCv.screenshot({path:process.env.CITRUS_CV_SCREENSHOT,animations:"disabled"});
  } finally { await proof.evaluate(node=>node.remove()); }
}

await p.waitForFunction(()=>!document.querySelector("#native-docx").disabled && !document.querySelector("#browser-pdf").disabled);
for (const [selector,ext] of [['#native-docx','docx'],['#browser-pdf','pdf']]) {
  const [result]=await Promise.all([p.waitForEvent('download',{timeout:15000}).catch(async error=>{console.error(await p.locator("#status").textContent());throw error}),p.locator(selector).evaluate(el=>el.click())]);
  await result.saveAs(file.replace(/\.docx$/,'-citrus.'+ext));
}
writeFileSync(file.replace(/\.docx$/,'-citrus-web.json'),
  JSON.stringify(await captureModernWebAnchors(p,"standalone"),null,2)+"\n");
writeFileSync(file.replace(/\.docx$/,'-citrus-main-probe.json'),
  JSON.stringify(await captureModernWebAnchors(p,"standalone",CITRUS_ANCHORS),null,2)+"\n");
await p.pdf({path:file.replace(/\.docx$/,'-citrus-print.pdf'),printBackground:true,preferCSSPageSize:true});
const long=structuredClone(citrus);
const sample=long.cv.data.erfahrung[0];
long.cv.data.erfahrung=Array.from({length:14},(_,i)=>({
  ...sample,id:`citrus-long-${i}`,titel:`Citrus Praxisstation ${String(i+1).padStart(2,'0')}`,
  beschreibung:`Support, kleine Automatisierungen Nr. ${String(i+1).padStart(2,'0')}`,
}));
await importProject(long);
await citrusCv.getByText("Citrus Praxisstation 14",{exact:true}).waitFor();
await p.waitForFunction(()=>document.querySelectorAll('[data-document="cv"][data-template="citrus"][data-cv-pagination="ready"]').length>1);
for(let i=1;i<=14;i++)
  assert.equal(await citrusCv.getByText(`Citrus Praxisstation ${String(i).padStart(2,'0')}`,{exact:true}).count(),1);
const [longCitrusPdf]=await Promise.all([p.waitForEvent('download',{timeout:15000}),
  p.locator('#browser-pdf').evaluate(el=>el.click())]);
await longCitrusPdf.saveAs(file.replace(/\.docx$/,'-citrus-long.pdf'));
const [longCitrusDocx]=await Promise.all([p.waitForEvent('download',{timeout:15000}),
  p.locator('#native-docx').evaluate(el=>el.click())]);
await longCitrusDocx.saveAs(file.replace(/\.docx$/,'-citrus-long.docx'));
await p.pdf({path:file.replace(/\.docx$/,'-citrus-long-print.pdf'),printBackground:true,preferCSSPageSize:true});
const noRules=structuredClone(citrus);
noRules.cv.design.headingRule='none';
await importProject(noRules);
await citrusCv.last().filter({hasText:"Klassenlehrer"}).waitFor();
assert.equal(await citrusCv.locator('[data-cv-accent="section"]').count(),0);
const [noRulesDocx]=await Promise.all([p.waitForEvent('download',{timeout:15000}),
  p.locator('#native-docx').evaluate(el=>el.click())]);
await noRulesDocx.saveAs(file.replace(/\.docx$/,'-citrus-no-rules.docx'));
citrus.cv.portableState.layout='modern';
await importProject(citrus);
// The later standalone releases support Citrus with the Modern/Sidebar layout.
await p.waitForFunction(()=>document.querySelector('[data-document="cv"][data-template="citrus"]')&&!document.querySelector("#native-docx").disabled&&!document.querySelector("#browser-pdf").disabled);
const [sidebarDocx]=await Promise.all([p.waitForEvent('download',{timeout:15000}),p.locator('#native-docx').evaluate(el=>el.click())]);
await sidebarDocx.saveAs(file.replace(/\.docx$/,'-citrus-modern.docx'));
const settings=await p.evaluate(async project=>{
 const {modernSidebarProbeSnapshot}=await import('./native-docx.mjs');
 const a=modernSidebarProbeSnapshot(project);
 const changed={...project,pageMargins:{...project.pageMargins,letter:{top:20,right:22,bottom:15,left:25}},cv:{...project.cv,portableState:{...project.cv.portableState,infoPosition:'mirrored'}}};
 const b=modernSidebarProbeSnapshot(changed);
 return {defaultSide:a.settings.sidebarSide,mirrored:b.settings.sidebarSide,left:b.settings.margins.letter.left,layout:b.settings.cvLayout};
},fixture);
assert.deepEqual(settings,{defaultSide:'left',mirrored:'right',left:25,layout:'sidebar'});
assert.deepEqual(errs,[]);
assert.equal(requests.filter(url=>!url.startsWith(origin)&&!url.startsWith('data:')&&!url.startsWith('blob:')).length,0);
console.log('PASS: package in subfolder, mobile, supported mix and Citrus Modern exported, editable DOCX downloaded, portable settings projected and no outbound requests.');
}finally{await b.close();}
