import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {pathToFileURL} from "node:url";
import {resolve,join} from "node:path";
import {mkdir,readFile} from "node:fs/promises";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
const {PDFDocument,StandardFonts,rgb}=createRequire(import.meta.url)("pdf-lib");
const [url,out,scanPath]=process.argv.slice(2);await mkdir(out,{recursive:true});
const doc=await PDFDocument.create(),font=await doc.embedFont(StandardFonts.Helvetica);
for(const [size,color,label] of [[[595,842],rgb(.9,.1,.1),"ZEUGNIS SEITE 1"],[[842,595],rgb(.1,.2,.9),"ZEUGNIS SEITE 2"]]){
 const page=doc.addPage(size);page.drawRectangle({x:20,y:20,width:size[0]-40,height:size[1]-40,color});page.drawText(label,{x:40,y:size[1]-70,size:20,font,color:rgb(1,1,1)});
}
const original=Buffer.from(await doc.save()),fixture={name:"Zeugnis – Test.pdf",mimeType:"application/pdf",buffer:original};
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
try{
 for(const width of [320,390,1280]){
  const context=await browser.newContext({viewport:{width,height:width===320?640:850},hasTouch:width<768});
  const p=await context.newPage(),errors=[],external=[],requests=[];
  p.on("pageerror",error=>errors.push(error.message));context.on("request",r=>{requests.push(r.url());if(!r.url().startsWith(url)&&!/^(blob|data):/.test(r.url()))external.push(r.url());});
  await p.goto(url);await p.locator("#load").setInputFiles({name:"dossier.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(modernQaFixture()))});
  await p.waitForFunction(()=>!document.querySelector("#native-docx").disabled&&document.querySelector("#load").files.length===0);
  await p.locator("#home-download").click();await p.locator('[data-export-format="pdf-with-attachments"]').click();const exportDialog=p.locator("#export-dialog");
  await p.waitForFunction(()=>!document.querySelector("#pdf-attachments-manage").disabled);
  if(!await exportDialog.locator("#pdf-attachments").evaluate(e=>e.open))await exportDialog.locator("#pdf-attachments summary").click();
  await exportDialog.locator("#pdf-attachments-manage").click();const m=p.locator("#pdf-attachment-manager-dialog");await m.waitFor();
  await p.waitForFunction(()=>!document.querySelector("#pdf-attachments-add").disabled);
  await m.locator("#pdf-attachments-input").setInputFiles(fixture);await p.waitForFunction(()=>document.querySelectorAll("#pdf-attachments-list li").length===1&&!document.querySelector("#pdf-attachments-add").disabled);
  assert.equal(requests.some(r=>r.includes("pdf-preview-assets")),false);
  const v=p.locator("#pdf-attachment-preview-dialog"),canvas=v.locator("canvas");
  await m.getByRole("button",{name:"Zeugnis – Test.pdf ansehen",exact:true}).click();await v.waitFor();
  await canvas.waitFor({timeout:30000});
  assert.match(await v.locator("#pdf-preview-page").innerText(),/Seite 1 von 2/);
  const red=await canvas.evaluate(c=>[...c.getContext("2d").getImageData(c.width/2,c.height/2,1,1).data]);assert.ok(red[0]>190&&red[1]<70&&red[2]<70,JSON.stringify(red));
  assert.ok(await canvas.evaluate(c=>c.width*c.height<=3_050_000&&c.width<c.height));
  assert.equal(await v.locator("#pdf-preview-prev").isDisabled(),true);
  await v.locator("#pdf-preview-next").click();await canvas.waitFor();assert.match(await v.locator("#pdf-preview-page").innerText(),/Seite 2 von 2/);
  const blue=await canvas.evaluate(c=>[...c.getContext("2d").getImageData(c.width/2,c.height/2,1,1).data]);assert.ok(blue[2]>190&&blue[0]<70&&blue[1]<90,JSON.stringify(blue));
  assert.equal(await v.locator("#pdf-preview-next").isDisabled(),true);
  assert.ok(await canvas.evaluate(c=>c.width>c.height));
  assert.ok(await v.evaluate(e=>e.scrollWidth<=e.clientWidth+1));
  await p.screenshot({path:join(out,"preview-"+width+".png")});
  await v.locator("#pdf-preview-zoom").click();await canvas.waitFor();
  assert.equal(await v.locator("#pdf-preview-zoom").getAttribute("aria-pressed"),"true");
  assert.ok(await v.locator("#pdf-preview-stage").evaluate(e=>e.scrollWidth>e.clientWidth));
  await v.locator("#pdf-preview-zoom").click();await canvas.waitFor();
  assert.equal(await v.locator("#pdf-preview-zoom").getAttribute("aria-pressed"),"false");
  const [dl]=await Promise.all([p.waitForEvent("download"),v.locator("#pdf-preview-save").click()]);const path=join(out,"original-"+width+".pdf");await dl.saveAs(path);
  assert.deepEqual(await readFile(path),original);
  await p.keyboard.press("ArrowLeft");await canvas.waitFor();assert.match(await v.locator("#pdf-preview-page").innerText(),/Seite 1 von 2/);
  await v.locator("#pdf-preview-close").click();await v.waitFor({state:"hidden"});
  assert.match(await p.evaluate(()=>document.activeElement.getAttribute("aria-label")),/Zeugnis.*ansehen/);
  await m.locator("#pdf-attachment-manager-close").click();
  const check=exportDialog.getByRole("checkbox",{name:"Zeugnis – Test.pdf anhängen"});await check.uncheck();
  await exportDialog.getByRole("button",{name:"Zeugnis – Test.pdf ansehen",exact:true}).click();await canvas.waitFor();await v.locator("#pdf-preview-close").click();await v.waitFor({state:"hidden"});
  assert.equal(await check.isChecked(),false);
  // Closing while loading, reopening and immediately selecting a PDF again.
  await exportDialog.getByRole("button",{name:"Zeugnis – Test.pdf ansehen",exact:true}).click();await v.locator("#pdf-preview-close").click();await v.waitFor({state:"hidden"});
  await exportDialog.getByRole("button",{name:"Zeugnis – Test.pdf ansehen",exact:true}).click();await canvas.waitFor();await v.locator("#pdf-preview-close").click();
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  assert.ok(requests.some(r=>r.includes("pdf-preview-assets/pdf.min.mjs")));
  console.log(JSON.stringify({width,lazy:true,pages:true,orientation:true,originalBytes:true,selectionUnchanged:true,closeReopen:true,noExternalRequests:true}));
  await context.close();
  if(width===320){
    const q=await browser.newPage({viewport:{width:320,height:640}});
    await q.route("**/pdf-preview-assets/pdf.min.mjs",r=>r.abort());
    await q.goto(url);await q.locator("#home-library").click();await q.locator("#library-attachments").click();
    const qm=q.locator("#pdf-attachment-manager-dialog"),qv=q.locator("#pdf-attachment-preview-dialog");
    await q.waitForFunction(()=>!document.querySelector("#pdf-attachments-add").disabled);
    await qm.locator("#pdf-attachments-input").setInputFiles(fixture);await q.waitForFunction(()=>document.querySelectorAll("#pdf-attachments-list li").length===1&&!document.querySelector("#pdf-attachments-add").disabled);
    await qm.getByRole("button",{name:"Zeugnis – Test.pdf ansehen",exact:true}).click();
    await qv.getByText(/hier nicht angezeigt werden/).waitFor();
    const [fallback]=await Promise.all([q.waitForEvent("download"),qv.locator("#pdf-preview-save").click()]);const fallbackPath=join(out,"fallback.pdf");await fallback.saveAs(fallbackPath);assert.deepEqual(await readFile(fallbackPath),original);
    await qv.locator("#pdf-preview-close").click();assert.ok(await qm.isVisible());await q.close();
  }
 }
 if(scanPath){
   const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true});
   await p.goto(url);await p.locator("#home-library").click();await p.locator("#library-attachments").click();
   const m=p.locator("#pdf-attachment-manager-dialog"),v=p.locator("#pdf-attachment-preview-dialog"),c=v.locator("canvas");
   await p.waitForFunction(()=>!document.querySelector("#pdf-attachments-add").disabled);
   const originalScan=await readFile(scanPath);
   await m.locator("#pdf-attachments-input").setInputFiles({name:"Mehrseitiger Scan.pdf",mimeType:"application/pdf",buffer:originalScan});
   await p.waitForFunction(()=>document.querySelectorAll("#pdf-attachments-list li").length===1&&!document.querySelector("#pdf-attachments-add").disabled);
   await m.getByRole("button",{name:"Mehrseitiger Scan.pdf ansehen"}).click();
   for(let i=1;i<=12;i++){
     await c.waitFor({timeout:45000});
     assert.equal(await v.locator("#pdf-preview-page").innerText(),"Seite "+i+" von 12");
     assert.ok(await c.evaluate(canvas=>canvas.width*canvas.height<=3_050_000&&canvas.width>100&&canvas.height>100));
     const varied=await c.evaluate(canvas=>{const ctx=canvas.getContext("2d"),seen=new Set();for(let x=1;x<8;x++)for(let y=1;y<8;y++)seen.add([...ctx.getImageData(Math.floor(canvas.width*x/9),Math.floor(canvas.height*y/9),1,1).data].join(","));return seen.size;});
     assert.ok(varied>1,"Scan page "+i+" should not render blank");
     if(i<12)await v.locator("#pdf-preview-next").click();
   }
   await p.screenshot({path:join(out,"preview-scan-last.png")});
   const [dl]=await Promise.all([p.waitForEvent("download"),v.locator("#pdf-preview-save").click()]);
   const dest=join(out,"original-scan.pdf");await dl.saveAs(dest);assert.deepEqual(await readFile(dest),originalScan);
   await v.locator("#pdf-preview-close").click();await p.close();
   console.log("PASS: all 12 pages of 21 MB original scan viewed; exact bytes saved.");
 }
}finally{await browser.close();}
