import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {pathToFileURL} from "node:url";
import {resolve} from "node:path";
const {PDFDocument,StandardFonts}=createRequire(import.meta.url)("pdf-lib");
const [url,mode="assert"]=process.argv.slice(2);
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE?pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href:"playwright");
const browser=await chromium.launch(process.env.CHROMIUM_BIN?{executablePath:process.env.CHROMIUM_BIN}:{});
const names=["Zeugnis.pdf","Sehr langer Schnupperbericht mit mehreren Wörtern und langem Dateinamen.pdf","Bericht.pdf","Weitere Beilage mit langem Namen.pdf","Fachbericht.pdf","Diplom.pdf","Noten.pdf","Anhang.pdf"];
const files=[];
for(const name of names){
 const pdf=await PDFDocument.create(),page=pdf.addPage(),font=await pdf.embedFont(StandardFonts.Helvetica);
 page.drawText(name,{x:20,y:40,font,size:10});files.push({name,mimeType:"application/pdf",buffer:Buffer.from(await pdf.save())});
}
try{
 for(const width of [320,390,768,1280]){
  for(const total of [2,8]){
   const p=await browser.newPage({viewport:{width,height:width===320?640:850},hasTouch:width<768});
   const errors=[];p.on("pageerror",e=>errors.push(e.message));await p.goto(url);
   const manager=p.locator("#pdf-attachment-manager-dialog");
   await p.locator("#home-attachments").click();await manager.waitFor();
   await p.waitForFunction(()=>!document.querySelector("#pdf-attachments-add").disabled);
   await manager.locator("#pdf-attachments-input").setInputFiles(files.slice(0,total));
   await p.waitForFunction(n=>document.querySelectorAll("#pdf-attachments-list li").length===n&&!document.querySelector("#pdf-attachments-add").disabled,total);
   async function move(name,direction,expect){
    const button=manager.getByRole("button",{name:name+" nach "+direction,exact:true});
    await button.scrollIntoViewIfNeeded();
    // Sample immediately after the click, at each animation frame and once
    // the persisted order is rendered. The top of the modal and its scroll
    // position must remain stable even while the write is pending.
    const result=await button.evaluate(async el=>{
     const host=document.querySelector("#pdf-attachment-manager-content"),dialog=document.querySelector("#pdf-attachment-manager-dialog");
     const sample=()=>{const r=dialog.getBoundingClientRect();return {top:r.top,height:r.height,scroll:host.scrollTop,body:window.scrollY};};
     el.focus({preventScroll:true});
     const before=sample(),frames=[];el.click();frames.push(sample());
     for(let i=0;i<90;i++){
      await new Promise(r=>requestAnimationFrame(r));frames.push(sample());
      if(!document.querySelector("#pdf-attachments-add").disabled){await new Promise(r=>requestAnimationFrame(r));frames.push(sample());break;}
     }
     const max=Object.fromEntries(Object.keys(before).map(k=>[k,Math.max(...frames.map(f=>Math.abs(f[k]-before[k])))]));
     return {before,max,after:sample()};
    });
    assert.deepEqual(await manager.locator(".pdf-attachment-file strong").allTextContents(),expect);
    assert.deepEqual(await manager.locator(".pdf-attachment-order").allTextContents(),expect.map((_,i)=>String(i+1)));
    console.log(JSON.stringify({width,total,name,direction,...result}));
    if(mode!=="observe")for(const v of Object.values(result.max))assert.ok(v<=1,JSON.stringify(result));
   }
   const list=names.slice(0,total),i=total===2?0:4;
   const swapped=list.slice();[swapped[i],swapped[i+1]]=[swapped[i+1],swapped[i]];
   await move(list[i],"unten",swapped);await move(list[i],"oben",list);
   // Confirm persisted order via actual reopening, not merely visual order.
   await manager.locator("#pdf-attachment-manager-close").click();await manager.waitFor({state:"hidden"});
   await p.locator("#home-attachments").click();await manager.waitFor();
   await p.waitForFunction(n=>document.querySelectorAll("#pdf-attachments-list li").length===n&&!document.querySelector("#pdf-attachments-add").disabled,total);
   assert.deepEqual(await manager.locator(".pdf-attachment-file strong").allTextContents(),list);
   assert.deepEqual(errors,[]);await p.close();
  }
 }
}finally{await browser.close();}
