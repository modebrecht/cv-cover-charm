import {pathToFileURL} from "node:url";
import {resolve,join} from "node:path";
import {mkdir,writeFile,readFile} from "node:fs/promises";
import {briefCvQaFixture} from "./brief-cv-qa-fixture.mjs";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
import {citrusQaFixture} from "./citrus-qa-fixture.mjs";
import {templateSupported} from "../../standalone/template-support.mjs";
const [refUrl,appUrl,out,widthArg="1280"]=process.argv.slice(2);
const width=Number(widthArg);
const templates=["edelDark","modern","citrus","brief","serioes","human","warm2","horizon","orbit","diagonal","violetPulse","ribbon","cove","sunrise","ledger","prism","gallery","edge","colorful","studio3","studio2","forestFlow","aurora","monoLuxe","glow","terracotta","neon","verlauf","verlauf2","verlauf3","klassisch","freundlich","edel","blockig","welle","pastell","sonne","studio"];
const labels={
 cover:["Lea","Informatikerin","Bewerbung um eine Lehrstelle als","Lehrbeginn","August 2028","Dorfstrasse 12","4535 Hubersdorf","079 123 45 67","lea.mueller@example.ch","14.03.2010","Motivationsschreiben","Lebenslauf","Zeugnis"],
 cv:["Lea","Dorfstrasse 12","4535 Hubersdorf","079 123 45 67","lea.mueller@example.ch","14.03.2010","Schulbildung","Sekundarschule","Primarschule","Praktika","Schnupperlehre Informatik","Schnupperlehre Mediamatik","Sprachen","Deutsch","Englisch","Französisch","Hobbys","Volleyball","Stärken","Zuverlässig","Referenzen","Herr Thomas Weber","Familie","Sohn von Monika"],
 letter:["Lea","Dorfstrasse 12","Beispiel AG","Herr Thomas Weber","Industriestrasse 8","15.11.2026","Bewerbung um eine Lehrstelle","Guten Tag Herr Weber","Die Informatik","In der Schule","Gerne möchte ich","Freundliche Grüsse","Beilagen","Zeugnis"]
};
const engines=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const engine=process.env.CV_BROWSER_ENGINE??"chromium",binary=engine==="webkit"?process.env.WEBKIT_BIN:process.env.CHROMIUM_BIN;
const browser=await engines[engine].launch(binary?{executablePath:binary}:{});
function fixtureFor(id){
 const f=id==="modern"?modernQaFixture():id==="citrus"?citrusQaFixture():briefCvQaFixture("standard",id);
 f.cover.template=f.letter.design.template=f.cv.design.template=id;
 f.cover.data.beruf="Informatikerin EFZ";
 f.cover.data.foto=f.cv.data.person.foto;
 f.letter.data.betreff="Bewerbung um eine Lehrstelle als Informatikerin EFZ";
 if(id==="modern") f.cover.layout={};
 f.cv.data.titel="Lebenslauf";
 return f;
}
async function anchors(locator,keys){
 return await locator.evaluateAll((pages,labels)=>{
  const found={};
  for(const [pageNum,page] of pages.entries()){
   const pr=page.getBoundingClientRect();if(!pr.width||!pr.height)continue;
   const walker=document.createTreeWalker(page,NodeFilter.SHOW_TEXT);
   for(let n=walker.nextNode();n;n=walker.nextNode()){
    const par=n.parentElement;if(!par?.getClientRects().length||getComputedStyle(par).visibility==="hidden")continue;
    const text=n.data.toLowerCase();
    for(const label of labels){
     if(found[label])continue;
     const i=text.indexOf(label.toLowerCase());if(i<0)continue;
     const r=document.createRange();r.setStart(n,i);r.setEnd(n,i+label.length);
     const rect=r.getClientRects()[0];
     if(!rect||rect.width<.1||rect.height<.1||rect.y<pr.y-1||rect.y>pr.bottom+1||rect.x<pr.x-1||rect.x>pr.right+1)continue;
     found[label]=[pageNum,(rect.x-pr.x)*210/pr.width,(rect.y-pr.y)*297/pr.height,rect.width*210/pr.width,rect.height*297/pr.height];
    }
   }
  }
  return found;
 },keys);
}
async function save(page,action,destination){
 const pending=page.waitForEvent("download",{timeout:90000});
 const blocked=page.waitForFunction(()=>/Export fehlgeschlagen|Export nicht verfügbar/.test(document.querySelector("#status")?.textContent??""),{},{timeout:90000}).then(async()=>{throw Error(await page.locator("#status").textContent())});
 await Promise.all([Promise.race([pending.then(d=>d.saveAs(destination)),blocked]),action()]);
}
async function run(id,version){
 let f=fixtureFor(id); const page=await browser.newPage({viewport:{width,height:1200},deviceScaleFactor:1,bypassCSP:true});
 if(process.env.CV_FIXTURE_DIR){
  f=JSON.parse(await readFile(join(process.env.CV_FIXTURE_DIR,id,"fixture.json"),"utf8"));
 }else if(process.env.CV_CANONICAL==="1"){
  await page.goto(refUrl);await page.waitForFunction(()=>window.referenceFonts);
  const font=await page.evaluate(id=>window.referenceFonts(id),id);
  const photo=await page.evaluate(()=>{const canvas=document.createElement("canvas");canvas.width=120;canvas.height=180;const c=canvas.getContext("2d");c.fillStyle="#dd6758";c.fillRect(0,0,120,180);c.fillStyle="#4a87b4";c.fillRect(60,0,60,180);c.fillStyle="#e6c062";c.fillRect(0,125,120,55);return canvas.toDataURL();});
  f=modernQaFixture();
  f.cover.template=f.cv.design.template=f.letter.design.template=id;
  f.cover.font=font.cover;
  Object.assign(f.cover,{colors:{},layout:{}});
  f.cover.data.foto=photo;f.cover.data.ort=f.cover.data.datum="";
  f.letter.design.font=f.letter.design.fontOverride=font.letter;f.letter.design.colors={};
  f.cv.design.font=font.cv;f.cv.design.colors={};f.cv.data.sectionLayouts={};f.cv.data.person.foto=photo;f.cv.portableState.layout="classic";
  for(const settings of [f.chrome.shared,f.chrome.cv,f.chrome.letter])Object.assign(settings,{headerMode:"compact",headerHeightMm:4,headerGapMm:4});
 }
 const dir=join(out,version,id);await mkdir(dir,{recursive:true});await writeFile(join(dir,"fixture.json"),JSON.stringify(f));
 const errors=[];page.on("pageerror",e=>errors.push(e.message));const status={id,version};
 try{
 if(version==="main"){
  await page.goto(refUrl);await page.waitForFunction(()=>typeof window.renderReferenceLetter==="function");
  await page.evaluate(f=>window.renderReferenceLetter(f),f);
  await page.locator('[data-dossier-cv-ready="true"]').waitFor({state:"attached",timeout:15000});
  await page.locator('[data-letter-document-root][data-letter-pagination-ready="true"]').waitFor({state:"attached",timeout:15000});
 }else{
  await page.goto(appUrl);await page.locator("#load").setInputFiles({name:"fixture.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});
  await page.waitForFunction(()=>['#native-docx','#browser-pdf'].every(s=>!document.querySelector(s).disabled),{},{timeout:15000});
  // The offscreen actual source pages drive the direct export. Place them
  // in normal flow ONLY for the screenshot; restore before download.
 }
 await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(200);
 const style=version==="standalone"? await page.addStyleTag({content:"#preview {position:relative!important;inset:auto!important;left:auto!important;top:auto!important;width:794px!important;visibility:visible!important;opacity:1!important;display:block!important;pointer-events:auto!important}"}):null;
 const map=version==="main"?{cover:'[data-dossier-document="cover"]',letter:'[data-letter-page]',cv:'[data-cv-page]'}:{cover:'#preview [data-document="cover"]',letter:'#preview [data-document="letter"]',cv:'#preview [data-document="cv"]'};
 const positions={};
 for(const part of ["cover","letter","cv"]){
  const sheets=page.locator(map[part]);const count=await sheets.count();
  if(!count)throw Error("No "+part);
  positions[part]={anchors:await anchors(sheets,labels[part]),pages:count};
  for(let k=0;k<count;k++)await sheets.nth(k).screenshot({path:join(dir,part+"-"+k+".png"),animations:"disabled",timeout:15000});
 }
 await writeFile(join(dir,"web.json"),JSON.stringify(positions));
 if(style)await style.evaluate(s=>s.remove());
 for(const [ext,action] of version==="main"?[
   ["pdf",()=>page.evaluate(()=>window.exportReferencePdf())],
   ["docx",()=>page.evaluate(()=>window.exportReferenceDocx())]
 ]:[
   ["pdf",()=>page.locator("#browser-pdf").evaluate(e=>e.click())],
   ["docx",()=>page.locator("#native-docx").evaluate(e=>e.click())]
 ]){
  try{await save(page,action,join(dir,"dossier."+ext));status[ext]="ok";}
  catch(e){status[ext]=String(e).slice(0,500);}
 }
 }catch(e){status.error=String(e).slice(0,500);}
 finally{status.errors=errors;await writeFile(join(dir,"status.json"),JSON.stringify(status));await page.close();console.log(JSON.stringify(status));}
}
const only=process.env.CV_ONLY?.split(",")??templates,versions=process.env.CV_VERSIONS?.split(",")??["main","standalone"];
const jobs=only.flatMap(id=>versions.map(v=>[id,v]));let index=0;
try{await Promise.all(Array.from({length:Math.max(1,Number(process.env.CV_CONCURRENCY)||2)},async()=>{while(index<jobs.length){const [id,v]=jobs[index++];await run(id,v);}}));}finally{await browser.close();}
