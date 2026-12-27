import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {pathToFileURL} from "node:url";
import {resolve,join} from "node:path";
import {mkdir} from "node:fs/promises";
const {PDFDocument,StandardFonts}=createRequire(import.meta.url)("pdf-lib");
const [url,out]=process.argv.slice(2);
await mkdir(out,{recursive:true});
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE?pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href:"playwright");
const browser=await chromium.launch(process.env.CHROMIUM_BIN?{executablePath:process.env.CHROMIUM_BIN}:{});
const names=Array.from({length:12},(_,i)=>"Beilage "+(i+1)+".pdf");
const files=[];
for(const name of names){const pdf=await PDFDocument.create(),font=await pdf.embedFont(StandardFonts.Helvetica);pdf.addPage().drawText(name,{x:20,y:40,font,size:10});files.push({name,mimeType:"application/pdf",buffer:Buffer.from(await pdf.save())});}
try{
 for(const width of [320,390,768,1280]){
  const touch=width<768;
  const p=await browser.newPage({viewport:{width,height:width===320?640:850},hasTouch:touch});
  await p.goto(url);await p.locator("#home-attachments").click();
  const manager=p.locator("#pdf-attachment-manager-dialog");await manager.waitFor();await p.waitForFunction(()=>!document.querySelector("#pdf-attachments-add").disabled);
  await manager.locator("#pdf-attachments-input").setInputFiles(files);
  await p.waitForFunction(n=>document.querySelectorAll("#pdf-attachments-list li").length===n&&!document.querySelector("#pdf-attachments-add").disabled,names.length);
  const position=name=>manager.getByRole("button",{name:"Position ändern: "+name,exact:true});
  const field=manager.locator(".pdf-attachment-position-input");
  async function current(expected){await p.waitForFunction(expected=>!document.querySelector("#pdf-attachments-add").disabled&&JSON.stringify([...document.querySelectorAll("#pdf-attachments-list strong")].map(e=>e.textContent))===JSON.stringify(expected),expected);assert.deepEqual(await manager.locator(".pdf-attachment-position").allTextContents(),names.map((_,i)=>String(i+1)));}
  await position(names[0]).click();await field.fill("0");await field.press("Enter");assert.equal(await field.evaluate(e=>e.validity.valid),false);
  await field.fill("100");await field.press("Enter");assert.equal(await field.evaluate(e=>e.validity.valid),false);await field.press("Escape");await current(names);assert.equal(await field.count(),0);
  await position(names[0]).click();await field.fill("10");await p.screenshot({path:join(out,"position-edit-"+width+".png")});await field.press("Enter");
  const moved=names.slice();moved.splice(9,0,moved.shift());await current(moved);
  await position(names[0]).click();await field.fill("1");await field.press("Enter");await current(names);
  const grip=manager.locator("#pdf-attachments-list li").first().locator(".pdf-attachment-grip");
  const dest=manager.locator("#pdf-attachments-list li").nth(1);
  await grip.scrollIntoViewIfNeeded();await dest.scrollIntoViewIfNeeded();
  const a=await grip.boundingBox(),b=await dest.boundingBox(),x=a.x+a.width/2,y=a.y+a.height/2,tx=x,ty=b.y+b.height/2;
  if(touch){
   const session=await p.context().newCDPSession(p);
   await session.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x,y}]});
   for(let i=1;i<=8;i++){await session.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[{x:x+(tx-x)*i/8,y:y+(ty-y)*i/8}]});await p.waitForTimeout(18);}
   await p.screenshot({path:join(out,"drag-"+width+".png")});
   await session.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
   await session.detach();
  }else{
   await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(tx,ty,{steps:8});await p.screenshot({path:join(out,"drag-"+width+".png")});await p.mouse.up();
  }
  const swapped=names.slice();[swapped[0],swapped[1]]=[swapped[1],swapped[0]];await current(swapped);
  // Edge autoscroll permits reordering beyond the visible screen without
  // selecting text or forcing the user to release the drag.
  await manager.locator("#pdf-attachment-manager-content").evaluate(e=>e.scrollTop=0);
  const start=await manager.locator("#pdf-attachments-list li").first().locator(".pdf-attachment-grip").boundingBox(),host=await manager.locator("#pdf-attachment-manager-content").boundingBox();
  const sx=start.x+start.width/2,sy=start.y+start.height/2,ey=host.y+host.height-10;
  let session;
  if(touch){session=await p.context().newCDPSession(p);await session.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x:sx,y:sy}]});await session.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[{x:sx,y:ey}]});}
  else{await p.mouse.move(sx,sy);await p.mouse.down();await p.mouse.move(sx,ey,{steps:12});}
  await p.waitForFunction(()=>document.querySelector("#pdf-attachment-manager-content").scrollTop>100&&document.querySelector(".pdf-attachment-drop"));
  const target=await manager.locator("#pdf-attachments-list li").evaluateAll(els=>els.findIndex(e=>e.classList.contains("pdf-attachment-drop")));
  assert.ok(target>=2);
  if(touch){await session.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});await session.detach();}else await p.mouse.up();
  // The last animation frame may move the drop selection by one row.
  await p.waitForFunction(()=>!document.querySelector("#pdf-attachments-add").disabled&&document.querySelector("#pdf-attachments-list strong").textContent!=="Beilage 2.pdf");
  const finalOrder=await manager.locator("#pdf-attachments-list strong").allTextContents();
  assert.ok(finalOrder.indexOf(swapped[0])>=2);assert.deepEqual(finalOrder.filter(n=>n!==swapped[0]),swapped.slice(1));
  await manager.locator("#pdf-attachment-manager-close").click();await manager.waitFor({state:"hidden"});await p.locator("#home-attachments").click();await manager.waitFor();await current(finalOrder);
  await manager.locator("#pdf-attachment-manager-content").evaluate(e=>e.scrollTop=0);await p.screenshot({path:join(out,"reordered-"+width+".png")});
  console.log(JSON.stringify({width,touch,invalid:true,cancel:true,directDoubleDigit:true,drag:true,autoscroll:true,persisted:true}));await p.close();
 }
}finally{await browser.close();}
