import {pathToFileURL} from "node:url";
import {resolve,join} from "node:path";
import {mkdir,writeFile,readFile} from "node:fs/promises";
import {briefCvQaFixture} from "./brief-cv-qa-fixture.mjs";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
import {citrusQaFixture} from "./citrus-qa-fixture.mjs";
import {templateSupported} from "../../standalone/template-support.mjs";
const [mainUrl,source,out,widthArg="1280"]=process.argv.slice(2);
const width=Number(widthArg);
const templates=["edelDark","modern","citrus","brief","serioes","human","warm2","horizon","orbit","diagonal","violetPulse","ribbon","cove","sunrise","ledger","prism","gallery","edge","colorful","studio3","studio2","forestFlow","aurora","monoLuxe","glow","terracotta","neon","verlauf","verlauf2","verlauf3","klassisch","freundlich","edel","blockig","welle","pastell","sonne","studio"];
const labels={
 cover:["Lea","Informatikerin","Bewerbung um eine Lehrstelle als","Lehrbeginn","August 2028","Dorfstrasse 12","4535 Hubersdorf","079 123 45 67","lea.mueller@example.ch","14.03.2010","Motivationsschreiben","Lebenslauf","Zeugnis"],
 cv:["Lea","Dorfstrasse 12","4535 Hubersdorf","079 123 45 67","lea.mueller@example.ch","14.03.2010","Schulbildung","Sekundarschule","Primarschule","Praktika","Schnupperlehre Informatik","Schnupperlehre Mediamatik","Sprachen","Deutsch","Englisch","Französisch","Hobbys","Volleyball","Stärken","Zuverlässig","Referenzen","Herr Thomas Weber","Familie","Sohn von Monika"],
 letter:["Lea","Dorfstrasse 12","Beispiel AG","Herr Thomas Weber","Industriestrasse 8","15.11.2026","Bewerbung um eine Lehrstelle","Guten Tag Herr Weber","Die Informatik","In der Schule","Gerne möchte ich","Freundliche Grüsse","Beilagen","Zeugnis"]
};
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const pxy=process.env.HTTPS_PROXY?new URL(process.env.HTTPS_PROXY):null;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN,...(pxy?{proxy:{server:pxy.origin,username:decodeURIComponent(pxy.username)||undefined,password:decodeURIComponent(pxy.password)||undefined,bypass:"127.0.0.1,localhost"}}:{})});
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
async function run(id){
 const dir=join(out,"main",id);await mkdir(dir,{recursive:true});const fixture=JSON.parse(await readFile(join(source,"standalone",id,"fixture.json"),"utf8"));
 await writeFile(join(dir,"fixture.json"),JSON.stringify(fixture));
 const p=await browser.newPage({viewport:{width,height:1200},deviceScaleFactor:1,ignoreHTTPSErrors:true});
 const status={id,version:"main"},errors=[];p.on("pageerror",e=>errors.push(e.message));
 try{
  await p.goto(mainUrl,{waitUntil:"domcontentloaded",timeout:60000});await p.getByRole("button",{name:"Dossier öffnen",exact:true}).waitFor({timeout:30000});
  await p.waitForLoadState("networkidle");
  p.once("dialog",d=>void d.accept());
  const reload=p.waitForEvent("domcontentloaded",{timeout:30000});
  await p.locator('input[type="file"][accept*="json"]').setInputFiles({name:"qa.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(fixture))});
  await reload;
  await p.getByRole("button",{name:/Gesamtdossier herunterladen/}).waitFor({timeout:30000});
  const positions={};
  for(const [part,route,selector] of [["cover","titelblatt",'main [data-dossier-document="cover"]'],["letter","anschreiben","main [data-letter-document-pages] [data-letter-page]"],["cv","lebenslauf",'[data-export-mode="false"] [data-cv-page]']]){
    await p.goto(mainUrl+route,{waitUntil:"domcontentloaded"});
    await p.getByRole("button",{name:"Download",exact:true}).waitFor({timeout:30000});
    await p.waitForFunction(()=>document.querySelector('button[data-editor-ready="true"]'),{},{timeout:30000});
    await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(300);
    const sheets=p.locator(selector);await sheets.first().waitFor({timeout:15000});
    const count=await sheets.count();positions[part]={anchors:await anchors(sheets,labels[part]),pages:count};
    for(let k=0;k<count;k++)await sheets.nth(k).screenshot({path:join(dir,part+"-"+k+".png"),animations:"disabled"});
  }
  await writeFile(join(dir,"web.json"),JSON.stringify(positions));
  if(process.env.CV_SCREENSHOTS_ONLY==="1")return;
  await p.goto(mainUrl);const opener=p.getByRole("button",{name:/Gesamtdossier herunterladen/});await opener.click({timeout:30000});
  for(const [ext,label] of [["pdf","PDF herunterladen"],["docx","DOCX herunterladen"]]){
   try{
    if(!(await p.getByRole("dialog").isVisible()))await opener.click();
    if(ext==="docx")await p.getByRole("radio",{name:/Bearbeitbares Dossier \(DOCX\)/}).click({timeout:15000});
    const button=p.getByRole("button",{name:label,exact:true});
    await button.waitFor({timeout:30000});
    const download=p.waitForEvent("download",{timeout:70000});
    await Promise.all([download.then(d=>d.saveAs(join(dir,"dossier."+ext))),button.click({timeout:30000})]);status[ext]="ok";
   }catch(e){status[ext]=String(e).slice(0,500);}
  }
 }catch(e){status.error=String(e).slice(0,500);}
 finally{status.errors=errors;await writeFile(join(dir,"status.json"),JSON.stringify(status));await p.close();console.log(JSON.stringify(status));}
}
const only=process.env.CV_ONLY?.split(",")??templates;let index=0;
try{await Promise.all(Array.from({length:Number(process.env.CV_CONCURRENCY)||2},async()=>{while(index<only.length){const id=only[index++];await run(id);}}));}finally{await browser.close();}
