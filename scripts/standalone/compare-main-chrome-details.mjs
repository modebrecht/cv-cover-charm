import {pathToFileURL} from "node:url";
import {resolve,join} from "node:path";
import {mkdir,writeFile,readFile} from "node:fs/promises";
const [mainUrl,appUrl,source,out]=process.argv.slice(2);
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
await mkdir(out,{recursive:true});
const rows=[];
try{
 for(const id of ["modern","citrus","human"]){
  const fixture=JSON.parse(await readFile(join(source,id,"fixture.json"),"utf8"));
  const key={cv:["CV Kopf","Eigener CV Kopf","CV Ende","Eigener CV Fuss"],letter:["Briefkopf","Eigener Briefkopf","Briefende","Eigener Fusstext"]};
  const p=await browser.newPage({viewport:{width:1280,height:1200},deviceScaleFactor:1,bypassCSP:true});
  try{
   await p.goto(mainUrl,{waitUntil:"domcontentloaded"});await p.getByRole("button",{name:"Dossier öffnen",exact:true}).waitFor({timeout:25000});
   await p.waitForLoadState("networkidle");p.once("dialog",d=>void d.accept());const reload=p.waitForEvent("domcontentloaded",{timeout:30000});
   await p.locator('input[type="file"][accept*="json"]').setInputFiles({name:"qa.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(fixture))});await reload;await p.getByRole("button",{name:/Gesamtdossier herunterladen/}).waitFor({timeout:30000});
   let entry={id,main:{},standalone:{}};
   const sample=async(locator,labels)=>locator.evaluateAll((pages,labels)=>{
    const page=pages[0],b=page.getBoundingClientRect(),k=210/b.width,found={};
    for(const text of labels){const walker=document.createTreeWalker(page,NodeFilter.SHOW_TEXT);for(let n=walker.nextNode();n;n=walker.nextNode()){
      const parent=n.parentElement;if(!n.data.includes(text)||!parent?.getClientRects().length)continue;const range=document.createRange();range.setStart(n,n.data.indexOf(text));range.setEnd(n,n.data.indexOf(text)+text.length);const r=range.getBoundingClientRect();if(r.width<1||r.y<b.y||r.y>b.bottom)continue;const css=getComputedStyle(parent);found[text]={x:(r.x-b.x)*k,y:(r.y-b.y)*k,font:css.fontFamily,pt:parseFloat(css.fontSize)*k*72/25.4};break;
    }}
    return {pages:pages.length,fields:found};
   },labels);
   for(const [part,route,selector] of [["letter","anschreiben",'main [data-letter-document-pages] [data-letter-page]'],["cv","lebenslauf",'[data-export-mode="false"] [data-cv-page]']]){
    await p.goto(mainUrl+route,{waitUntil:"domcontentloaded"});await p.getByRole("button",{name:"Download",exact:true}).waitFor({timeout:30000});await p.waitForFunction(()=>document.querySelector('button[data-editor-ready="true"]'));await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(400);
    const loc=p.locator(selector);await loc.first().waitFor({timeout:15000});entry.main[part]=await sample(loc,key[part]);await loc.first().screenshot({path:join(out,id+"-main-"+part+".png"),animations:"disabled"});
   }
   await p.goto(appUrl);await p.locator("#load").setInputFiles({name:"qa.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(fixture))});await p.waitForFunction(()=>!document.querySelector("#native-docx").disabled);
   await p.addStyleTag({content:"#preview {position:relative!important;inset:auto!important;left:auto!important;top:auto!important;width:794px!important;visibility:visible!important;opacity:1!important;display:block!important;pointer-events:auto!important}"});
   await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(400);
   for(const part of ["letter","cv"]){const loc=p.locator('#preview [data-document="'+part+'"]');entry.standalone[part]=await sample(loc,key[part]);await loc.first().screenshot({path:join(out,id+"-standalone-"+part+".png"),animations:"disabled"});}
   rows.push(entry);console.log(id,JSON.stringify(entry));await writeFile(join(out,"comparison.json"),JSON.stringify(rows,null,2));
  }catch(e){rows.push({id,error:String(e)});console.log(id,String(e).slice(0,500));await writeFile(join(out,"comparison.json"),JSON.stringify(rows,null,2));}finally{await p.close();}
 }
}finally{await browser.close();}
