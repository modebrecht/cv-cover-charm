import {pathToFileURL} from "node:url";
import {resolve} from "node:path";
import {briefCvQaFixture} from "./brief-cv-qa-fixture.mjs";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
import {citrusQaFixture} from "./citrus-qa-fixture.mjs";
import {templateSupported} from "../../standalone/template-support.mjs";
const [refUrl,appUrl,widthArg="1280"]=process.argv.slice(2);
const width=Number(widthArg);
const templates=["edelDark","modern","citrus","brief","serioes","human","warm2","horizon","orbit","diagonal","violetPulse","ribbon","cove","sunrise","ledger","prism","gallery","edge","colorful","studio3","studio2","forestFlow","aurora","monoLuxe","glow","terracotta","neon","verlauf","verlauf2","verlauf3","klassisch","freundlich","edel","blockig","welle","pastell","sonne","studio"];
const labels={
 cover:["Lea","Informatikerin","Bewerbung um eine Lehrstelle als","Lehrbeginn","August 2028","Dorfstrasse 12","4535 Hubersdorf","079 123 45 67","lea.mueller@example.ch","14.03.2010","Motivationsschreiben","Lebenslauf","Zeugnis"],
 cv:["Lea","Dorfstrasse 12","4535 Hubersdorf","079 123 45 67","lea.mueller@example.ch","14.03.2010","Schulbildung","Sekundarschule","Primarschule","Praktika","Schnupperlehre Informatik","Schnupperlehre Mediamatik","Sprachen","Deutsch","Englisch","Französisch","Hobbys","Volleyball","Stärken","Zuverlässig","Referenzen","Herr Thomas Weber","Familie","Sohn von Monika"],
 letter:["Lea","Dorfstrasse 12","Beispiel AG","Herr Thomas Weber","Industriestrasse 8","15.11.2026","Bewerbung um eine Lehrstelle","Guten Tag Herr Weber","Die Informatik","In der Schule","Gerne möchte ich","Freundliche Grüsse","Beilagen","Zeugnis"]
};
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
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
     const r=document.createRange();r.setStart(n,i);r.setEnd(n,i+Math.min(label.length,1));
     const rect=r.getBoundingClientRect();
     if(rect.width<.1||rect.height<.1||rect.y<pr.y-1||rect.y>pr.bottom+1||rect.x<pr.x-1||rect.x>pr.right+1)continue;
     found[label]=[pageNum, (rect.x-pr.x)*210/pr.width,(rect.y-pr.y)*297/pr.height];
    }
   }
  }
  return found;
 },keys);
}
async function run(id){
 const f=fixtureFor(id), app=await browser.newPage({viewport:{width,height:920}}); const results=[];
 try{
 await app.goto(appUrl); await app.locator("#load").setInputFiles({name:"fixture.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});
 for(const part of ["cover","cv","letter"]){
  const main=await browser.newPage({viewport:{width:1280,height:920}});
  try{
   await main.goto(refUrl);
   const method={cover:"renderReferenceCover",cv:"renderReferenceCv",letter:"renderReferenceLetter"}[part];
   await main.waitForFunction(m=>typeof window[m]==="function",method);
   await main.evaluate(({m,data})=>window[m](data),{m:method,data:part==="cover"?f.cover:f});
   const orig=main.locator({cover:'[data-dossier-document="cover"]',cv:'[data-cv-page]',letter:'[data-letter-page]'}[part]);
   await orig.first().waitFor({state:"attached",timeout:10000});
   if(part==="cv") await main.locator('[data-dossier-cv-ready="true"]').waitFor({state:"attached",timeout:10000});
   if(part==="letter") await main.locator('[data-letter-document-root][data-letter-pagination-ready="true"]').waitFor({state:"attached",timeout:10000});
   await main.evaluate(()=>document.fonts.ready);
   await app.locator('[data-open-part="'+part+'"]').click();
   await app.locator("#editor-form-toggle").click();
   const local=app.locator('.editor-preview [data-document="'+part+'"]');
   await local.first().waitFor({timeout:10000});
   await app.evaluate(()=>document.fonts.ready);
   await app.waitForTimeout(400);
   const [a,b]=await Promise.all([anchors(orig,labels[part]),anchors(local,labels[part])]);
   const rows=Object.keys(a).map(label=>({label,a:a[label],b:b[label]??null,mm:b[label]&&a[label][0]===b[label][0]?Math.hypot(a[label][1]-b[label][1],a[label][2]-b[label][2]):null}));
   const failures=rows.filter(r=>r.mm===null||r.mm>2);
   results.push({id,part,width,mainPages:await orig.count(),localPages:await local.count(),localClass:await local.first().getAttribute("class"),pass:rows.length-failures.length,total:rows.length,failures,extra:Object.keys(b).filter(k=>!a[k])});
  }catch(e){results.push({id,part,width,error:String(e).slice(0,500)});}
  finally{await main.close();await app.goto(appUrl);await app.locator("#load").setInputFiles({name:"fixture.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});}
 }
 }finally{await app.close();}
 for(const r of results) console.log(JSON.stringify(r));
}
const only=process.env.CV_ONLY?.split(",")??templates;let index=0;
try{await Promise.all(Array.from({length:3},async()=>{while(index<only.length){const id=only[index++];if(!["cover","cv","letter"].every(p=>templateSupported(p,id))) throw Error(id);await run(id);}}));}
finally{await browser.close();}
