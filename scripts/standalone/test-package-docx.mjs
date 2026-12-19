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
p.on('console',m=>{if(['error','warning'].includes(m.type())) errs.push(m.text())});
await p.goto(origin);
const button=p.locator('#native-docx');
assert.equal(await button.isVisible(),true);
assert.equal(await button.isEnabled(),false);
const fixture=JSON.parse(readFileSync(new URL('../../tests/fixtures/import/modern-sidebar-from-23okt.json',import.meta.url),'utf8'));
const importProject=payload=>p.locator('#load').setInputFiles({name:'local.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(payload))});
await importProject({...fixture,letter:{...fixture.letter,design:{...fixture.letter.design,template:'citrus'}}});
assert.equal(await button.isEnabled(),false);
await importProject(fixture);
await p.waitForFunction(()=>!document.querySelector("#native-docx").disabled);
await p.locator('#cover-beruf').fill('Informatikerin EFZ');
const [download]=await Promise.all([p.waitForEvent('download'),button.click()]);
assert.equal(download.suggestedFilename(),'cvcc-modern-dossier-beta.docx');
await download.saveAs(file);
await p.getByText('Word-Dossier erstellt.').waitFor();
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
console.log('PASS: package in subfolder, mobile, mixed template blocked, editable DOCX downloaded, portable settings projected and no outbound requests.');
}finally{await b.close();}
