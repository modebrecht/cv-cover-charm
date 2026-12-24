/* Actual Main and Standalone Web CV fields, independently of export scorer. */
import {pathToFileURL} from "node:url";
import {resolve,join} from "node:path";
import {mkdir,readFile,writeFile,readdir} from "node:fs/promises";
const [reference,app,fixtures,out]=process.argv.slice(2);
if(!out)throw Error("Usage: capture-aurora-sidebar-reference.mjs <Main QA URL> <Standalone URL> <fixtures> <out>");
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
try {
 for(const template of ["sonne","freundlich","edelDark","edel","welle","pastell","klassisch","monoLuxe"])for(const variant of ["modern","executive"])for(const scenario of ["compact","contact","long","no-photo","mirror","half"]){
  const name=template+"-"+variant+"-"+scenario;
  const f=JSON.parse(await readFile(join(fixtures,scenario,variant,template,"fixture.json"),"utf8"));
  const dir=join(out,name);await mkdir(dir,{recursive:true});
  const page=await browser.newPage({viewport:{width:1280,height:1200},deviceScaleFactor:1,bypassCSP:true});
  try{
   for(const [v,url] of [["main",reference],["standalone",app]]){
    await page.goto(url);
    if(v==="main"){
     await page.waitForFunction(()=>typeof window.renderReferenceCv==="function");
     await page.evaluate(f=>window.renderReferenceCv(f),f);
     await page.locator('[data-dossier-cv-ready="true"]').waitFor({state:"attached"});
    }else{
     await page.locator("#load").setInputFiles({name:"fixture.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});
     await page.waitForFunction(()=>!document.querySelector("#native-docx").disabled);
    }
    await page.evaluate(()=>document.fonts.ready);
    const selection=page.locator(v==="main"?"[data-cv-page]":'#preview [data-document="cv"]');
    const axes=await selection.evaluateAll(pages=>pages.map(sheet=>{
     const pr=sheet.getBoundingClientRect(),k=210/pr.width;
     return [...sheet.querySelectorAll("[data-dossier-field-id]")].filter(e=>e.getClientRects().length&&e.textContent.trim()).map(e=>{
      const q=document.createRange();q.selectNodeContents(e);const r=q.getClientRects()[0]??e.getBoundingClientRect();
      return {id:e.dataset.dossierFieldId,text:e.textContent,x:(r.x-pr.x)*k,y:(r.y-pr.y)*k};
     });
    }));
    await writeFile(join(dir,v+".json"),JSON.stringify(axes));
    if(v==="standalone")await page.addStyleTag({content:"#preview{position:relative!important;inset:auto!important;left:auto!important;top:auto!important;width:794px!important;visibility:visible!important;display:block!important;opacity:1!important;pointer-events:auto!important}"});
    for(let i=0;i<axes.length;i++)await selection.nth(i).screenshot({path:join(dir,v+"-"+i+".png")});
    console.log(name,v,axes.length);
   }
  } finally {await page.close();}
 }
} finally {await browser.close();}
