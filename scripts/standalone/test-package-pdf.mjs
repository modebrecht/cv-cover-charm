import {dossierDownloadName} from "../../standalone/download-names.mjs";
import {citrusQaFixture} from "./citrus-qa-fixture.mjs";
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
const [origin,file,variant]=process.argv.slice(2);
if(!origin?.endsWith('/') || !file || (variant && variant !== 'citrus'))
  throw new Error('Usage: node scripts/standalone/test-package-pdf.mjs <static-URL-ending-in-slash> <output.pdf> [citrus]');
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE
  ? pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href : 'playwright');
const b=await chromium.launch(process.env.CHROMIUM_BIN ? {executablePath:process.env.CHROMIUM_BIN} : {});
try{
const p=await b.newPage({viewport:{width:390,height:844}});
const requests=[],errs=[];
p.on('request',r=>requests.push(r.url()));p.on('pageerror',e=>errs.push(e.message));
p.on('console',m=>{
  // Chromium may emit a readback performance advisory when html2canvas
  // rasterizes a long document. Keep it visible, but distinguish it from
  // actual application warnings or errors; all output assertions still run.
  if(m.type()==='warning' && m.text().startsWith('Canvas2D: Multiple readback operations using getImageData are faster with the willReadFrequently attribute set to true.')){
    console.log('Chromium performance advisory: '+m.text());return;
  }
  if(['error','warning'].includes(m.type())) errs.push(m.text());
});
await p.goto(origin);
const button=p.locator('#browser-pdf');
assert.equal(await button.count(),1);
assert.equal(await button.isEnabled(),false);
const fixture=JSON.parse(readFileSync(new URL('../../tests/fixtures/import/modern-sidebar-from-23okt.json',import.meta.url),'utf8'));
const importProject=payload=>p.locator('#load').setInputFiles({name:'local.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(payload))});
await importProject({...fixture,letter:{...fixture.letter,design:{...fixture.letter.design,template:'orbit'}}});
assert.equal(await button.isEnabled(),false);
await importProject(fixture);
await p.waitForFunction(()=>!document.querySelector("#browser-pdf").disabled);
await p.locator('[data-open-part="cover"]').click();
await p.locator('#cover-beruf').fill('Informatikerin EFZ');
await p.locator('#editor-home').click();
const [download]=await Promise.all([p.waitForEvent('download'),button.evaluate(el=>el.click())]);
assert.equal(download.suggestedFilename(),dossierDownloadName(fixture,"pdf"));
await download.saveAs(file);
await p.getByText('PDF erstellt.').waitFor({state:"attached"});
const longer=variant === "citrus" ? citrusQaFixture() : structuredClone(fixture);
delete longer.letter.data.importedBody;
delete longer.letter.data.richTextHtml;
delete longer.letter.data.bodyMode;
const samples=Array.from({length:40},(_,i)=>'Absatz Test '+String(i+1).padStart(2,"0")+
  ': Ich arbeite gern im Team und möchte meine Kenntnisse in der Lehre erweitern.');
longer.letter.data.text=samples.join('\n\n');
await importProject(longer);
const sheets=p.locator('#preview [data-document="letter"][data-letter-pagination="ready"]');
await p.waitForFunction(()=>document.querySelectorAll('#preview [data-letter-pagination="ready"]').length>1,{},{timeout:10000}).catch(async error=>{ console.log(await p.locator("#letter-pages-note").textContent(),await p.locator("#preview [data-document=letter]").evaluateAll(p=>p.map(e=>[e.dataset.letterPagination,e.className,e.offsetHeight])));throw error; });
const letterCount=await sheets.count();
if (variant==="citrus") {
  assert.equal(await sheets.first().locator("[data-letter-opening-motif]").count(),1);
  assert.equal(await sheets.locator("[data-letter-opening-motif]").count(),1);
}
assert.ok(letterCount>=2 && letterCount<=5);
const lines=await sheets.locator('[data-letter-block="body"] > *').allTextContents();
assert.deepEqual(lines.filter(s=>s.trim()),samples);
assert.equal(await sheets.locator('[data-letter-block="recipient"]').count(),1);
assert.equal(await sheets.locator('[data-letter-block="closing"]').count(),1);
assert.equal(await sheets.last().locator('[data-letter-block="signature"]').count(),1);
const [longDownload]=await Promise.all([p.waitForEvent('download'),button.evaluate(el=>el.click())]);
await longDownload.saveAs(file.replace(/\.pdf$/,'-long.pdf'));
await sheets.last().waitFor();
await p.pdf({path:file.replace(/\.pdf$/,'-print.pdf'),preferCSSPageSize:true,printBackground:true});
const [longDocx]=await Promise.all([p.waitForEvent('download'),p.locator('#native-docx').evaluate(el=>el.click())]);
await longDocx.saveAs(file.replace(/\.pdf$/,'-long.docx'));
console.log((variant || 'Modern')+' letter pages: '+letterCount);
longer.letter.data.text=Array.from({length:250},(_,i)=>'Absatz '+i+': Das ist eine Testzeile.').join('\n\n');
await importProject(longer);
await p.waitForFunction(()=>document.querySelectorAll('#preview [data-document="letter"][data-letter-pagination="ready"]').length>5);
const [extraDownload]=await Promise.all([p.waitForEvent("download",{timeout:120000}),button.evaluate(el=>el.click())]);
await extraDownload.saveAs(file.replace(/\.pdf$/,"-extra-long.pdf"));
assert.deepEqual(errs,[]);
assert.equal(requests.filter(url=>!url.startsWith(origin)&&!url.startsWith('data:')&&!url.startsWith('blob:')).length,0);
console.log('PASS: mobile subfolder, mixed template blocked, PDF downloaded, long export accepted, no outbound requests.');
}finally{await b.close();}
