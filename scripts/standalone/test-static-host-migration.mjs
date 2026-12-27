import {clickHomeLibrary,clickSaveDraft} from "./editor-action-paths.mjs";
/* Exercise real exported JSON/ZIP on two paths of the same ordinary static host.
 * No production deployment or private user data. */
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {resolve,join} from 'node:path';
import {mkdir,writeFile} from 'node:fs/promises';
import {modernQaFixture} from './modern-qa-fixture.mjs';
import {savedDossier} from './persisted-dossier.mjs';
const [source,target,out]=process.argv.slice(2);
const engines=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const engine=process.env.CV_BROWSER_ENGINE??'chromium',binary=engine==='webkit'?process.env.WEBKIT_BIN:process.env.CHROMIUM_BIN;
const pxy=process.env.STATIC_HOST_PROXY==='1'&&process.env.HTTPS_PROXY?new URL(process.env.HTTPS_PROXY):null;
const browser=await engines[engine].launch({...(binary?{executablePath:binary}:{}),...(pxy?{proxy:{server:pxy.origin,username:decodeURIComponent(pxy.username)||undefined,password:decodeURIComponent(pxy.password)||undefined,bypass:'127.0.0.1,localhost'}}:{})});
const waitSaved=p=>p.waitForFunction(()=>document.body.dataset.dossierSaveState==='saved');
const getList=p=>p.evaluate(async()=>{const key='cvcc-standalone:v1:'+new URL('./',location.href).pathname;const {openDossierStore}=await import(new URL('./local-dossiers.mjs',location.href));const store=await openDossierStore(key);try{return await store.list();}finally{store.close();}});
const download=async(p,action)=>{const d=p.waitForEvent('download');await action();const file=await d;const chunks=[];for await(const bytes of await file.createReadStream())chunks.push(bytes);return {name:file.suggestedFilename(),data:Buffer.concat(chunks)};};
const openLibrary=async p=>{if(await p.locator('#editor-menu').isVisible()){await clickHomeLibrary(p);}else await p.locator('#home-library').click();await p.locator('#dossier-library-dialog').waitFor();};
const importFile=(p,name,data,mimeType='application/json')=>p.locator('#load').setInputFiles({name,mimeType,buffer:data});
try{
 await mkdir(out,{recursive:true});
 const context=await browser.newContext({viewport:process.env.CV_TABLET==='1'?{width:820,height:1180}:{width:1280,height:900},...(process.env.CV_TABLET==='1'?{hasTouch:true}:{}),ignoreHTTPSErrors:true}),external=[],errors=[];
 const origins=[...new Set([new URL(source).origin,new URL(target).origin])];
 await context.route('**/*',route=>{const u=route.request().url();if(origins.some(origin=>u.startsWith(origin+'/'))||/^(blob|data):/.test(u))return route.continue();external.push(u);return route.abort();});
 const a=await context.newPage(),b=await context.newPage();for(const p of [a,b])p.on('pageerror',e=>errors.push(e.message));
 const mime={};for(const url of [source,target])for(const file of ['app.mjs','native-docx.mjs','browser-pdf.mjs','dossier-validation.mjs']){
  const res=await context.request.get(new URL(file,url).href);assert.ok(res.ok());const type=res.headers()['content-type'];assert.match(type,/javascript|ecmascript/);mime[url+file]=type;
 }
 await a.goto(source);await waitSaved(a);
 const f=modernQaFixture();Object.assign(f.cover,{colors:{},layout:{},font:'sans'});f.cover.data.ort=f.cover.data.datum='';f.cv.design.colors={};f.cv.portableState.layout='classic';f.letter.design.colors={};f.letter.design.font=f.letter.design.fontOverride='sans';for(const c of [f.chrome.shared,f.chrome.cv,f.chrome.letter])Object.assign(c,{headerMode:'compact',headerHeightMm:4,headerGapMm:4});f.cover.data.vorname='Gast Eins';f.cv.data.person.vorname='Gast Eins';
 const photo=await a.evaluate(()=>{const c=document.createElement('canvas');c.width=60;c.height=80;const ctx=c.getContext('2d');ctx.fillStyle='#116688';ctx.fillRect(0,0,60,80);return c.toDataURL('image/jpeg',.9);});
 f.cover.data.foto=photo;f.cv.data.person.foto=photo;
 const second=structuredClone(f);second.cover.data.vorname='Gast Zwei';second.cv.data.person.vorname='Gast Zwei';second.cover.data.lehrbetrieb='QA AG';
 const photo2=await a.evaluate(()=>{const c=document.createElement('canvas');c.width=60;c.height=80;const ctx=c.getContext('2d');ctx.fillStyle='#883311';ctx.fillRect(0,0,60,80);return c.toDataURL('image/jpeg',.9);});
 second.cover.data.foto=photo2;second.cv.data.person.foto=photo2;
 await importFile(a,'eins.json',Buffer.from(JSON.stringify(f)));await a.waitForFunction(()=>document.querySelector('#cover-vorname')?.value==='Gast Eins');await waitSaved(a);
 await a.locator('[data-open-part="cover"]').click();await a.locator('#editor-menu').click();
 const json=await download(a,()=>clickSaveDraft(a));
 assert.equal(JSON.parse(json.data).cover.data.foto,photo);assert.equal(JSON.parse(json.data).cv.data.person.foto,photo);
 await a.keyboard.press('Escape');
 await importFile(a,'zwei.json',Buffer.from(JSON.stringify(second)));await a.waitForFunction(()=>document.querySelector('#cover-vorname')?.value==='Gast Zwei');await waitSaved(a);
 assert.equal((await getList(a)).length,2);
 await openLibrary(a);const zip=await download(a,()=>a.locator('#library-backup').click());assert.equal(zip.data.subarray(0,4).toString('hex'),'504b0304');
 await b.goto(target);await waitSaved(b);const initial=(await getList(b)).length;assert.ok(initial<=1,'target starts isolated');
 assert.notEqual((await savedDossier(b))?.cover?.data?.vorname,'Gast Zwei');
 await importFile(b,json.name,json.data);await b.waitForFunction(()=>document.querySelector('#cover-vorname')?.value==='Gast Eins');await waitSaved(b);
 assert.equal((await savedDossier(b)).cover.data.foto,photo);assert.equal((await savedDossier(b)).cv.data.person.foto,photo);
 const count=(await getList(b)).length;
 await importFile(b,zip.name,zip.data,'application/zip');await b.locator('#dossier-library-dialog').waitFor();assert.equal((await getList(b)).length,count+2);
 const restoreRows=await getList(b);assert.ok(restoreRows.length>=3);
 const restored=await b.evaluate(async()=>{const key='cvcc-standalone:v1:'+new URL('./',location.href).pathname;const {openDossierStore}=await import(new URL('./local-dossiers.mjs',location.href));const store=await openDossierStore(key);try{return await Promise.all((await store.list()).map(async x=>{const r=await store.read(x.id);return {name:r.project.cover.data.vorname,cover:r.project.cover.data.foto,cv:r.project.cv.data.person.foto};}));}finally{store.close();}});
 assert.ok(restored.some(x=>x.name==='Gast Eins'&&x.cover===photo&&x.cv===photo));
 assert.ok(restored.some(x=>x.name==='Gast Zwei'&&x.cover===photo2&&x.cv===photo2));
 const photoStorage=await b.evaluate(async()=>{
  const key='cvcc-standalone:v1:'+new URL('./',location.href).pathname;
  const {databaseName}=await import(new URL('./local-dossiers.mjs',location.href).href);
  const db=await new Promise((ok,no)=>{const req=indexedDB.open(databaseName(key));req.onsuccess=()=>ok(req.result);req.onerror=()=>no(req.error);});
  try{const store=db.transaction('photos','readonly').objectStore('photos');const pics=await new Promise((ok,no)=>{const req=store.getAll();req.onsuccess=()=>ok(req.result);req.onerror=()=>no(req.error);});return pics.map(p=>({id:p.id,representation:p.blob?'blob':'bytes',size:p.blob?.size??p.bytes?.byteLength,type:p.blob?.type??p.type}));}finally{db.close();}
 });
 assert.ok(photoStorage.length>=2);assert.ok(photoStorage.every(p=>!p.id.startsWith('cvcc-probe:')&&p.size>0&&p.type==='image/jpeg'));
 await b.locator('#library-close').click();await b.reload();await waitSaved(b);assert.equal((await getList(b)).length,count+2);
 // The source path stays independent even inside the same browser context.
 await a.reload();await waitSaved(a);assert.equal((await getList(a)).length,2);assert.equal((await savedDossier(a)).cover.data.foto,photo2);
 // Export the active target dossier from the exact static upload package.
 await b.locator('[data-open-part="cover"]').click();for(const ext of ['pdf','docx']){
  await b.locator('#editor-download').click();await b.locator('#export-all').click();await b.locator('[data-export-format="'+ext+'"]').click();
  if(await b.locator('#export-advisory-consent').isVisible())await b.locator('#export-advisory-consent').check();
  await b.waitForFunction(()=>!document.querySelector('#export-submit').disabled,{}, {timeout:15000}).catch(async()=>{throw Error(await b.locator('#export-dialog').innerText());});
  const result=await download(b,()=>b.locator('#export-submit').click());await writeFile(join(out,'target.'+ext),result.data);await b.locator('#export-dialog').waitFor({state:'hidden'});
 }
 assert.deepEqual(external,[]);assert.deepEqual(errors,[]);
 const report={engine,browserVersion:browser.version(),source,target,sourceDossiers:2,targetDossiers:count+2,jsonWithPhoto:true,zipWithTwoDossiers:true,pathIsolation:true,reload:true,pdfDocx:true,photoStorage:photoStorage.map(({representation,size,type})=>({representation,size,type})),mime,external,errors};
 await writeFile(join(out,'report.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report));
}finally{await browser.close();}
