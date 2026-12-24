import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve} from "node:path";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
const engines=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const engine=process.env.CV_BROWSER_ENGINE??"chromium",binary=engine==="webkit"?process.env.WEBKIT_BIN:process.env.CHROMIUM_BIN;
const browser=await engines[engine].launch(binary?{executablePath:binary}:{});
try{
 const p=await browser.newPage({viewport:{width:1280,height:900}});
 await p.goto(process.argv[2]);await p.locator("#load").setInputFiles({name:"zoom.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(modernQaFixture()))});
 await p.waitForFunction(()=>!document.querySelector("#native-docx").disabled);
 const out=[];
 for(const part of ["cover","cv","letter"]){
  if(part!=="cover"){await p.setViewportSize({width:1280,height:900});await p.locator("#editor-home").click();}
  else await p.locator('[data-open-part="cover"]').click();
  if(part!=="cover")await p.locator('[data-open-part="'+part+'"]').click();
  for(const [width,height] of [[320,640],[390,844],[768,1024],[1024,768],[1440,900]]){
   await p.setViewportSize({width,height});
   for(let i=0;i<2;i++){
    await p.locator("#editor-form-toggle").click();
    await p.waitForFunction(()=>{
     const v=document.querySelector(".editor-preview"),s=getComputedStyle(v),w=v.clientWidth-parseFloat(s.paddingLeft)-parseFloat(s.paddingRight),h=v.clientHeight-parseFloat(s.paddingTop)-parseFloat(s.paddingBottom),z=Number(v.style.getPropertyValue("--editor-scale"));
     return w>0&&h>0&&Math.abs(z-Math.max(.01,Math.floor(100*Math.min(w/794,h/1123))/100))<.00001;
    });
    const r=await p.evaluate(()=>{
     const v=document.querySelector(".editor-preview"),s=getComputedStyle(v),page=v.querySelector(".editor-scaled-page"),w=v.clientWidth-parseFloat(s.paddingLeft)-parseFloat(s.paddingRight),h=v.clientHeight-parseFloat(s.paddingTop)-parseFloat(s.paddingBottom);
     return {w,h,z:Number(v.style.getPropertyValue("--editor-scale")),actual:page.getBoundingClientRect().width,open:document.querySelector("#editor-form-toggle").getAttribute("aria-expanded"),zoom:document.querySelector("#editor-zoom").value,scrollWidth:document.documentElement.scrollWidth};
    });
    assert.equal(r.zoom,"auto");assert.ok(Math.abs(r.actual-794*r.z)<2);assert.ok(r.actual<=r.w+2);assert.equal(r.scrollWidth,width);
    out.push({part,width,height,...r});
   }
  }
 }
 console.log(JSON.stringify(out,null,2));
}finally{await browser.close();}
