/* Capture semantic field positions in the actual free personal composite, not
 * the first matching text on a different page (e.g. a repeated footer name). */
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {join,resolve} from 'node:path';
const [url,fixtures,out,...templates]=process.argv.slice(2);
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
await mkdir(out,{recursive:true});
try{for(const id of templates){
 const p=await browser.newPage({viewport:{width:1280,height:1200}}),f=JSON.parse(await readFile(join(fixtures,id,'fixture.json'),'utf8'));
 await p.goto(url);await p.locator('#load').setInputFiles({name:'qa.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(f))});
 await p.waitForFunction(()=>!document.querySelector('#native-docx').disabled);
 await p.evaluate(()=>document.fonts.ready);
 const fields=await p.evaluate(()=>[...document.querySelectorAll('#preview [data-document="cv"]')].flatMap((page,num)=>{
  const b=page.getBoundingClientRect(),k=210/b.width;
  return [...page.querySelectorAll('[data-cv-free-section="person"] [data-dossier-field-id]')].flatMap(el=>{
   const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);const first=walker.nextNode();if(!first||!first.data.trim())return [];const label=first.data.trim().split(/\s+/)[0];const offset=first.data.indexOf(label);const range=document.createRange();range.setStart(first,offset);range.setEnd(first,offset+label.length);const r=range.getClientRects()[0];
   return r&&el.textContent.trim()?[{id:el.dataset.dossierFieldId,text:el.textContent.trim(),label,page:num+2,x:(r.x-b.x)*k,y:(r.y-b.y)*k,w:r.width*k,h:r.height*k}]:[];
  });
 }));
 await writeFile(join(out,id+'.json'),JSON.stringify(fields,null,2));console.log(JSON.stringify({id,fields:fields.length}));await p.close();
}}finally{await browser.close();}
