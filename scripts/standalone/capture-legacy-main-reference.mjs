/* Run against the pinned Main QA harness built with production LAB flags,
 * actual compiled Tailwind and the bundled component CSS; not a substitute
 * for the internal three-format 2-mm comparator. */
import {pathToFileURL} from "node:url";
import {resolve,join} from "node:path";
import {mkdir,readFile,writeFile,readdir} from "node:fs/promises";
const [url,fixtures,out,ids]=process.argv.slice(2);
if(!url||!fixtures||!out)throw Error("Usage: capture-legacy-main-reference.mjs <reference URL> <matrix fixtures> <out> [comma-separated templates]");
const templates=ids?.split(",")??await readdir(join(fixtures,"compact","minimal"));
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
try {
 for(const variant of ["minimal","timeline","editorial"])for(const template of templates){
  const f=JSON.parse(await readFile(join(fixtures,"compact",variant,template,"fixture.json"),"utf8"));
  const page=await browser.newPage({viewport:{width:1280,height:1200},deviceScaleFactor:1});
  const dest=join(out,variant,template);await mkdir(dest,{recursive:true});
  try{
   await page.goto(url);
   await page.waitForFunction(()=>typeof window.renderReferenceCv==="function");
   await page.evaluate(f=>window.renderReferenceCv(f),f);
   await page.locator('[data-dossier-cv-ready="true"]').waitFor({state:"attached",timeout:15000});
   await page.evaluate(()=>document.fonts.ready);
   const sheets=page.locator("[data-cv-page]");
   const data=await sheets.evaluateAll(pages=>pages.map(sheet=>{
    const pr=sheet.getBoundingClientRect();
    const fields=[...sheet.querySelectorAll("[data-dossier-field-id]")].filter(e=>e.getClientRects().length&&e.textContent.trim()).map(e=>{
     const range=document.createRange();range.selectNodeContents(e);
     const r=range.getClientRects()[0]??e.getBoundingClientRect();
     return {id:e.dataset.dossierFieldId,text:e.textContent,x:(r.x-pr.x)*210/pr.width,y:(r.y-pr.y)*297/pr.height};
    });
    return {fields};
   }));
   for(let i=0;i<data.length;i++)await sheets.nth(i).screenshot({path:join(dest,"cv-"+i+".png")});
   await writeFile(join(dest,"geometry.json"),JSON.stringify(data,null,2));
   console.log(template,variant,data.length);
  }finally{await page.close();}
 }
}finally{await browser.close();}
