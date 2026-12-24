import {pathToFileURL} from "node:url";
import {resolve,join} from "node:path";
import {mkdir,writeFile} from "node:fs/promises";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
const [mainUrl,standaloneUrl,out]=process.argv.slice(2);
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const pxy=process.env.HTTPS_PROXY?new URL(process.env.HTTPS_PROXY):null;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN,...(pxy?{proxy:{server:pxy.origin,username:decodeURIComponent(pxy.username)||undefined,password:decodeURIComponent(pxy.password)||undefined,bypass:"127.0.0.1,localhost"}}:{})});
await mkdir(out,{recursive:true});
const fixture=modernQaFixture();Object.assign(fixture.cv.data.person,{geburtsort:"Bern",heimatort:"Solothurn",nationalitaet:"Schweiz"});
const widths=(process.env.AUDIT_WIDTHS||"390,768,1440").split(",").map(Number);
const parts=[["cover","Titelblatt"],["cv","Lebenslauf"],["letter","Motivationsschreiben"]];
async function inventory(p,selector){return p.locator(selector).evaluateAll(elements=>elements.filter(e=>e.getClientRects().length&&getComputedStyle(e).visibility!=="hidden").map(e=>{
 const s=getComputedStyle(e),r=e.getBoundingClientRect();
 return {tag:e.tagName,type:e.getAttribute("type"),role:e.getAttribute("role"),label:e.getAttribute("aria-label")||e.getAttribute("title")||((e.tagName==="INPUT"||e.tagName==="SELECT"||e.tagName==="TEXTAREA")?e.closest("label")?.innerText||e.labels?.[0]?.innerText||e.placeholder||e.name:e.innerText)?.trim().replace(/\s+/g," ")||"",id:e.id||null,disabled:e.disabled||e.getAttribute("aria-disabled")==="true",width:Math.round(r.width),height:Math.round(r.height),font:s.fontSize,weight:s.fontWeight,radius:s.borderRadius,bg:s.backgroundColor,color:s.color,border:s.borderColor,padding:s.padding,options:e.tagName==="SELECT"?[...e.options].map(o=>o.innerText.trim()):undefined}
}));}
async function shot(p,key){await p.screenshot({path:join(out,key+".png"),animations:"disabled"});}
async function snapshot(p,key,sel){await writeFile(join(out,key+".json"),JSON.stringify(await inventory(p,sel),null,2));}
const controls="button,summary,a[href],input:not([type=hidden]),textarea,select,[role=button],[role=tab],[contenteditable=true]";
try{
 for(const width of widths)for(const [kind,url] of [["main",mainUrl],["standalone",standaloneUrl]]){
  const p=await browser.newPage({viewport:{width,height:920},hasTouch:width<768,ignoreHTTPSErrors:true});p.on("dialog",d=>d.accept());
  try{
   await p.goto(url,{waitUntil:"domcontentloaded",timeout:60000});
   await p.locator("input[type=file]").first().setInputFiles({name:"audit.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(fixture))});
   await p.locator('[data-stack-source="saved"]').first().waitFor({timeout:20000});await p.evaluate(()=>document.fonts.ready);
   const key=kind+"-"+width;await shot(p,key+"-home");await snapshot(p,key+"-home",controls);
   for(const [part,label] of parts){
    await p.getByRole("navigation",{name:"Dossierteile"}).getByRole(kind==="main"?"link":"button",{name:label,exact:true}).click();
    const panel=p.locator("[data-editor-form-scroll]");await panel.waitFor({state:"visible",timeout:20000});
    await p.evaluate(()=>document.fonts.ready);
    await shot(p,key+"-"+part+"-fill");await snapshot(p,key+"-"+part+"-toolbar","header "+controls.split(",").join(",header ")+",.editor-bar button,.editor-bar summary,.editor-bar select");
    for(const tab of ["Ausfüllen","Gestalten"]){
     const t=p.getByRole("tab",{name:tab,exact:true});if(await t.count())await t.click();else await p.getByRole("button",{name:tab,exact:true}).click();
     await shot(p,key+"-"+part+"-"+tab+"-closed");
     // Only open actual top-level accordions in the current tab. No edits.
     const sel=kind==="main"?"[data-editor-section-toggle]":"details > summary";
     const list=panel.locator(sel);const count=await list.count();for(let i=0;i<count;i++){const s=list.nth(i);if(!await s.isVisible())continue;const open=kind==="main"?await s.getAttribute("aria-expanded")==="true":await s.evaluate(e=>e.parentElement.open);if(!open)await s.click({timeout:3000}).catch(()=>{});}
     await snapshot(p,key+"-"+part+"-"+tab,controls.split(",").map(s=>"[data-editor-form-scroll] "+s).join(","));
     await panel.evaluate(e=>e.scrollTop=0).catch(()=>{});await shot(p,key+"-"+part+"-"+tab+"-expanded");
    }
    await p.getByRole("button",{name:"Menü",exact:true}).click();await shot(p,key+"-"+part+"-menu");await snapshot(p,key+"-"+part+"-menu",controls);
    await p.getByRole("button",{name:"Menü",exact:true}).click();
    const dl=p.getByRole("button",{name:kind==="main"?"Download":"Dossier herunterladen",exact:true});await dl.click({timeout:5000});
    await shot(p,key+"-"+part+"-download");await snapshot(p,key+"-"+part+"-download",controls);
    await p.keyboard.press("Escape");await p.goto(url,{waitUntil:"domcontentloaded"});await p.locator('[data-stack-source="saved"]').first().waitFor();
    console.log(key,part,"done");
   }
  }catch(e){console.log(kind,width,String(e));await shot(p,kind+"-"+width+"-error").catch(()=>{});}
  finally{await p.close();}
 }
}finally{await browser.close();}
