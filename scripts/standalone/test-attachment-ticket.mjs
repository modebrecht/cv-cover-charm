import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {pathToFileURL} from "node:url";
import {resolve,join} from "node:path";
import {mkdir} from "node:fs/promises";
const {PDFDocument,StandardFonts}=createRequire(import.meta.url)("pdf-lib");
const [url,out,mode="assert"]=process.argv.slice(2);
await mkdir(out,{recursive:true});
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE?pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href:"playwright");
const browser=await chromium.launch(process.env.CHROMIUM_BIN?{executablePath:process.env.CHROMIUM_BIN}:{});
const names=["Zeugnis.pdf","Schnupperbericht Informatik – sehr langer Dateiname mit mehreren Wörtern.pdf","Sprachdiplom.pdf",...Array.from({length:9},(_,i)=>"Beilage "+(i+4)+".pdf")];
const files=[];
for(const name of names){
 const pdf=await PDFDocument.create(),font=await pdf.embedFont(StandardFonts.Helvetica);
 pdf.addPage().drawText(name,{x:20,y:40,font,size:10});
 files.push({name,mimeType:"application/pdf",buffer:Buffer.from(await pdf.save())});
}
try{
 for(const [width,height] of [[320,640],[390,844],[768,1024],[1280,850]]){
  const p=await browser.newPage({viewport:{width,height},hasTouch:width<768});
  await p.goto(url);
  const manager=p.locator("#pdf-attachment-manager-dialog");
  await p.locator("#home-attachments").click();await manager.waitFor();
  await p.waitForFunction(()=>!document.querySelector("#pdf-attachments-add").disabled);
  await manager.locator("#pdf-attachments-input").setInputFiles(files);
  await p.waitForFunction(n=>document.querySelectorAll("#pdf-attachments-list li").length===n&&!document.querySelector("#pdf-attachments-add").disabled,files.length);
  async function verify(theme){
   const rows=await manager.locator("#pdf-attachments-list li").evaluateAll(els=>els.map(el=>{
    const nr=el.querySelector(".pdf-attachment-order"),b=el.getBoundingClientRect(),n=nr.getBoundingClientRect(),name=el.querySelector("strong").getBoundingClientRect(),meta=el.querySelector(".pdf-attachment-meta"),digit=el.querySelector(".pdf-attachment-position-digit"),grip=el.querySelector(".pdf-attachment-grip"),digitRect=digit?.getBoundingClientRect(),gripRect=grip?.getBoundingClientRect(),sort=el.querySelector(".pdf-attachment-sort"),sortRect=sort?.getBoundingClientRect(),arrowRects=sort?[...sort.querySelectorAll("button")].map(e=>e.getBoundingClientRect()):[];
    return {num:nr.textContent,sortWidth:sortRect?.width??0,sortRight:sortRect?b.right-sortRect.right:null,sortHeightDelta:sortRect?b.height-sortRect.height:null,arrowBalance:arrowRects.length===2?Math.abs(arrowRects[0].height-arrowRects[1].height):null,sortDivider:sort?getComputedStyle(sort).borderLeftWidth:"",centerDelta:digitRect?Math.abs((digitRect.top+digitRect.bottom)/2-(n.top+n.bottom)/2):null,gripBelow:gripRect&&digitRect?gripRect.top>digitRect.bottom:false,dots:grip?.querySelectorAll("circle").length??0,meta:meta?.textContent??"",metaAligned:meta?Math.abs(meta.getBoundingClientRect().bottom-name.bottom)<5:false,width:n.width,left:n.left-b.left,top:n.top-b.top,heightDelta:b.height-n.height,divider:getComputedStyle(nr).borderRightWidth,aligned:name.left>n.right,overflow:el.scrollWidth>el.clientWidth+1,buttons:[...el.querySelectorAll("button")].map(button=>{const r=button.getBoundingClientRect();return {w:r.width,h:r.height}})};
   }));
   if(mode!=="observe"){
    assert.deepEqual(rows.map(x=>x.num),names.map((_,i)=>String(i+1)));
    if(width>=390)assert.ok(rows[0].metaAligned,JSON.stringify(rows[0]));
    for(const r of rows){assert.ok(r.left<=1.5&&r.top<=1.5&&r.heightDelta<=2.5&&r.aligned&&!r.overflow&&r.divider==="1px",JSON.stringify(r));assert.equal(r.width,rows[0].width);assert.ok(r.centerDelta<=1,JSON.stringify(r));assert.equal(r.gripBelow,true);assert.equal(r.dots,4);assert.ok(r.sortWidth>=35&&r.sortWidth<r.width&&r.sortRight<=1.5&&r.sortHeightDelta<=2.5&&r.arrowBalance<=1&&r.sortDivider==="1px",JSON.stringify(r));assert.match(r.meta,/^\(1 Seite, [0-9]+ KB\)$/);assert.ok(r.buttons.every(b=>b.w>=35&&b.h>=43),JSON.stringify(r));}
   }
   await manager.locator("#pdf-attachment-manager-content").evaluate(e=>e.scrollTop=0);
   await p.screenshot({path:join(out,"ticket-"+theme+"-"+width+".png")});
   await manager.locator("#pdf-attachments-list li").nth(9).scrollIntoViewIfNeeded();
   await p.screenshot({path:join(out,"ticket-"+theme+"-"+width+"-double.png")});
   console.log(JSON.stringify({width,theme,first:rows[0],tenth:rows[9]}));
  }
  await verify("light");await manager.locator("#pdf-attachment-manager-close").click();await manager.waitFor({state:"hidden"});
  // Theme button cycles through the theme choices.
  await p.locator("#home-theme").click();await p.locator("#home-theme").click();
  await p.locator("#home-attachments").click();await manager.waitFor();
  await p.waitForFunction(()=>!document.querySelector("#pdf-attachments-add").disabled);
  await verify("dark");await p.close();
 }
}finally{await browser.close();}
