import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve,join} from "node:path";
import {mkdir,writeFile,readFile} from "node:fs/promises";
const [url,out,variant="scaled"]=process.argv.slice(2);
const f=JSON.parse(await readFile(new URL("../../tests/fixtures/standalone/citrus-transfer-scaled.json",import.meta.url),"utf8"));
if(variant==="unscaled"){for(const key of ["titleScale","headingScale","bodyScale"])f.cv.design[key]=1;}
else if(variant==="body-only"){f.cv.design.titleScale=f.cv.design.headingScale=1;}
else if(variant==="aligned-off"){f.cv.design.personalInfoAligned=false;}
else if(variant!=="scaled")throw Error("Unknown variant");
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const b=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
try{
 await mkdir(out,{recursive:true});await writeFile(join(out,"fixture.json"),JSON.stringify(f));
 const p=await b.newPage({viewport:{width:1280,height:1000}}),errors=[],outside=[];
 p.on("pageerror",e=>errors.push(e.message));p.on("request",r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith(url))outside.push(r.url())});
 await p.goto(url);await p.locator("#load").setInputFiles({name:"qa.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});await p.waitForFunction(()=>!document.querySelector("#native-docx").disabled);
 const web=await p.evaluate(()=>[...document.querySelectorAll('#preview [data-document="cv"]')].map(page=>{
  const b=page.getBoundingClientRect(),k=210/b.width;
  return [...page.querySelectorAll('[data-cv-story="main"] [data-dossier-field-id],.letter-authored-header [data-dossier-field-id]')].filter(e=>e.textContent.trim()).map(e=>{
   const range=document.createRange();range.selectNodeContents(e);const r=range.getBoundingClientRect(),s=getComputedStyle(e);
   return {id:e.dataset.dossierFieldId,text:e.textContent,x:(r.x-b.x)*k,y:(r.y-b.y)*k,sizePt:parseFloat(s.fontSize)*k*72/25.4};
  });
 }));
 await writeFile(join(out,"web.json"),JSON.stringify(web,null,2));
 // The new shared contact alignment deliberately separates label and value.
 // Measure both actual text ranges rather than relying on a combined string.
 const personalTrack=await p.evaluate(()=>[...document.querySelectorAll('#preview [data-document="cv"]')].flatMap(page=>{
  const b=page.getBoundingClientRect(),k=210/b.width;
  return [...page.querySelectorAll("[data-cv-personal-track-row]")].flatMap(row=>
   ["label","value"].map(role=>{
    const el=row.querySelector("[data-cv-shared-personal-"+role+"]"),range=document.createRange();range.selectNodeContents(el);
    const r=range.getBoundingClientRect();
    return {id:row.dataset.cvPersonalTrackRow,mode:row.dataset.cvPersonalTrackMode,role,text:el.textContent.trim(),x:(r.x-b.x)*k,y:(r.y-b.y)*k};
   }));
 }));
 await writeFile(join(out,"personal-track.json"),JSON.stringify(personalTrack,null,2));
 await p.locator('[data-open-part="cv"]').click();
 for(const fmt of ["pdf","docx"]){
  await p.locator("#editor-download").click();await p.locator(process.env.CV_ONLY==="1"?"#export-part":"#export-all").click();await p.locator('[data-export-format="'+fmt+'"]').click();const pending=p.waitForEvent("download",{timeout:40000});await p.locator("#export-submit").click();
  const dl=await Promise.race([pending,p.locator("#export-dialog [role=alert]").waitFor({state:"visible",timeout:40000}).then(async()=>{throw Error(await p.locator("#export-dialog [role=alert]").innerText())})]);await dl.saveAs(join(out,"dossier."+fmt));await p.locator("#export-dialog").waitFor({state:"hidden"});
 }
 assert.deepEqual(errors,[]);assert.deepEqual(outside,[]);
}finally{await b.close();}
