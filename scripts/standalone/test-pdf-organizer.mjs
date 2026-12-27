import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {pathToFileURL} from "node:url";
import {resolve,join} from "node:path";
import {mkdir,readFile,writeFile} from "node:fs/promises";
import {spawnSync} from "node:child_process";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
const {PDFDocument,StandardFonts,rgb,degrees}=createRequire(import.meta.url)("pdf-lib");
const [url,out,baseline,scanPath,protectedPath]=process.argv.slice(2);await mkdir(out,{recursive:true});
const longName="Schulzeugnis – sehr langer Name für die Bewerbungsunterlagen ohne Zeilenumbruch – erstes Semester.pdf";
const make=async(labels,sizes)=>{
 const pdf=await PDFDocument.create(),font=await pdf.embedFont(StandardFonts.Helvetica);
 for(let i=0;i<labels.length;i++){
  const size=sizes[i],page=pdf.addPage(size);page.drawRectangle({x:15,y:15,width:size[0]-30,height:size[1]-30,color:rgb(.93,.95,.99)});
  page.drawText(labels[i],{x:55,y:size[1]-95,size:18,font,color:rgb(.1,.2,.3)});
  if(i===1){page.setCropBox(10,15,size[0]-20,size[1]-30);page.setRotation(degrees(90));}
 }
 return Buffer.from(await pdf.save());
};
const A=await make(["ZEUGNIS A1","ZEUGNIS A2","ZEUGNIS A3"],[[595,842],[612,792],[420,595]]),B=await make(["BERICHT B1","BERICHT B2"],[[842,595],[500,700]]);
await writeFile(join(out,"A.pdf"),A);await writeFile(join(out,"B.pdf"),B);
const a={name:longName,mimeType:"application/pdf",buffer:A},b={name:"Schnupperbericht.pdf",mimeType:"application/pdf",buffer:B},bad={name:"kaputt.pdf",mimeType:"application/pdf",buffer:Buffer.from("not a PDF")};
const engines=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href),engine=process.env.PDF_ORGANIZER_BROWSER||"chromium";
const browser=await engines[engine].launch(engine==="chromium"?{executablePath:process.env.CHROMIUM_BIN,args:["--no-sandbox"]}:{});
const invalidFileFixtures=[bad];if(protectedPath)invalidFileFixtures.push({name:"Passwort.pdf",mimeType:"application/pdf",buffer:await readFile(protectedPath)});
const getOrder=p=>p.locator("#po-pages > li").evaluateAll(rows=>rows.map(row=>row.querySelector(".po-page-source small").textContent.match(/Originalseite (\d+)/)[1]+(row.querySelector("strong").textContent.startsWith("Schulzeugnis")?"A":"B")));
async function storage(p){
 return p.evaluate(async()=>{
  const dbs=await indexedDB.databases(),state={storage:Object.entries(localStorage).sort(),dbs:{}};
  function req(r){return new Promise((res,rej)=>{r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);});}
  async function encode(value){if(value instanceof Blob||value instanceof ArrayBuffer){const b=value instanceof Blob?await value.arrayBuffer():value;return {bytes:b.byteLength,sha:[...new Uint8Array(await crypto.subtle.digest("SHA-256",b))]};}if(Array.isArray(value))return Promise.all(value.map(encode));if(value&&typeof value==="object"){const result={};for(const [k,v] of Object.entries(value))result[k]=await encode(v);return result;}return value;}
  for(const info of dbs){const db=await req(indexedDB.open(info.name));const stores=[...db.objectStoreNames];const rows={};for(const name of stores){const s=db.transaction(name).objectStore(name);const [keys,all]=await Promise.all([req(s.getAllKeys()),req(s.getAll())]);rows[name]=await encode([keys,all]);}db.close();state.dbs[info.name]=rows;}
  return state;
 });
}
async function drag(p,from,to,touch){
 await from.scrollIntoViewIfNeeded();await to.scrollIntoViewIfNeeded();
 const r=await from.boundingBox(),t=await to.boundingBox();
 const x=r.x+r.width/2,y=r.y+r.height/2,tx=t.x+t.width/2,ty=t.y+t.height/2;
 if(touch){
  const c=await p.context().newCDPSession(p);
  await c.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x,y}]});
  for(let i=1;i<=10;i++)await c.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[{x:x+(tx-x)*i/10,y:y+(ty-y)*i/10}]});
  await c.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});await c.detach();
 }else{
  await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(tx,ty,{steps:10});await p.mouse.up();
 }
}
try{
 for(const width of [320,390,1280]){
  const context=await browser.newContext({viewport:{width,height:width===320?660:850},hasTouch:width<768});
  const p=await context.newPage(),external=[],issues=[],requests=[];context.on("request",r=>{requests.push(r.url());if(!r.url().startsWith(new URL(url).origin)&&!/^(blob|data):/.test(r.url()))external.push(r.url());});p.on("pageerror",e=>issues.push(e.message));
  if(baseline){await p.goto(baseline);await p.locator("#home-library").waitFor();await p.waitForFunction(()=>!document.querySelector("#home-library").disabled);await p.screenshot({path:join(out,"before-home-"+width+".png")});}
  await p.goto(url);await p.waitForFunction(()=>!document.querySelector("#home-library").disabled);
  await p.screenshot({path:join(out,"after-home-"+width+".png")});
  await p.locator("#home-pdf-organizer").click();const d=p.locator("#pdf-organizer-dialog");await d.waitFor();
  assert.ok(await d.locator("#po-download").isDisabled());assert.ok(await d.getByText("Hier erscheinen die Seiten deiner PDFs.").isVisible());
  assert.equal(requests.some(r=>r.includes("pdf-preview-assets/")),false);
  await d.locator("#po-close").click();
  // Populate a real dossier and persistent attachment in the existing UI.
  await p.locator("#load").setInputFiles({name:"dossier.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(modernQaFixture()))});
  await p.waitForFunction(()=>!document.querySelector("#native-docx").disabled&&document.querySelector("#load").files.length===0);
  if(!process.env.PDF_ORGANIZER_SKIP_EXISTING_ATTACHMENT_SETUP){await p.locator("#home-attachments").click();const m=p.locator("#pdf-attachment-manager-dialog");await m.waitFor();await p.waitForFunction(()=>!document.querySelector("#pdf-attachments-add").disabled);
  await m.locator("#pdf-attachments-input").setInputFiles(a);await p.waitForFunction(()=>document.querySelectorAll("#pdf-attachments-list li").length===1&&!document.querySelector("#pdf-attachments-add").disabled);await m.locator("#pdf-attachment-manager-close").click();await m.waitFor({state:"hidden"});}
  const before=await storage(p);
  await p.locator("#home-pdf-organizer").click();await d.locator("#po-input").setInputFiles([a,b,...invalidFileFixtures]);
  await p.waitForFunction(()=>document.querySelectorAll("#po-pages li").length===5&&!document.querySelector("#po-add").disabled);
  assert.ok(await d.locator("#po-errors").innerText().then(t=>t.includes("kaputt.pdf")));if(protectedPath)assert.match(await d.locator("#po-errors").innerText(),/Passwort.pdf.*passwortgeschützt/);await d.locator("#po-errors button").click();
  assert.deepEqual(await getOrder(p),["1A","2A","3A","1B","2B"]);
  const firstImage=d.locator("#po-pages li").first().locator("img");await d.locator("#po-pages li").first().scrollIntoViewIfNeeded();await firstImage.waitFor({timeout:30000});
  assert.ok(await firstImage.evaluate(img=>img.naturalWidth>50&&img.naturalHeight>50));
  assert.equal(await d.evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
  assert.equal(await d.locator(".po-content").evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
  await d.locator("#po-scroll").evaluate(el=>el.scrollTop=0);
  if(width===1280)await p.waitForFunction(()=>[...document.querySelectorAll("#po-pages li img")].every(img=>img.complete&&img.naturalWidth>0));
  await p.screenshot({path:join(out,"organizer-"+width+".png")});
  if(width<768){await d.locator("#po-pages-heading").evaluate(el=>el.scrollIntoView({block:"start"}));await d.locator("#po-pages li").first().locator("img").waitFor();await p.screenshot({path:join(out,"organizer-pages-"+width+".png")});}
  // Reorder files by number; then arrow and drag. Touch uses CDP events.
  const filePosition=d.locator("#po-files .po-position").nth(1);await filePosition.fill("1");await filePosition.press("Enter");
  await p.waitForFunction(()=>document.querySelector("#po-files li strong").textContent.startsWith("Schnupperbericht"));
  assert.deepEqual(await getOrder(p),["1B","2B","1A","2A","3A"]);
  await d.getByRole("button",{name:"Schnupperbericht.pdf nach unten",exact:true}).click();
  assert.deepEqual(await getOrder(p),["1A","2A","3A","1B","2B"]);
  await drag(p,d.locator("#po-files li").first().locator(".po-grip"),d.locator("#po-files li").last().locator(".po-grip"),width<768&&engine==="chromium");
  assert.deepEqual(await getOrder(p),["1B","2B","1A","2A","3A"]);
  // Individual page movement by target index across source PDFs.
  const pagePosition=d.locator("#po-pages .po-position").nth(4);await pagePosition.fill("2");await pagePosition.press("Enter");
  assert.deepEqual(await getOrder(p),["1B","3A","2B","1A","2A"]);
  await drag(p,d.locator("#po-pages li").first().locator(".po-grip"),d.locator("#po-pages li").nth(1).locator(".po-grip"),width<768&&engine==="chromium");
  assert.deepEqual(await getOrder(p),["3A","1B","2B","1A","2A"]);
  await d.locator("#po-pages li").nth(4).getByRole("button",{name:/nach vorne/}).click();
  assert.deepEqual(await getOrder(p),["3A","1B","2B","2A","1A"]);
  await d.locator("#po-pages li").nth(2).getByRole("checkbox").check();
  await d.locator("#po-pages li").nth(4).getByRole("checkbox").check();
  await d.locator("#po-remove-selected").click();assert.deepEqual(await getOrder(p),["3A","1B","2A"]);
  await d.locator("#po-undo").click();assert.deepEqual(await getOrder(p),["3A","1B","2B","2A","1A"]);
  await d.locator("#po-pages li").nth(4).getByRole("button",{name:/entfernen/}).click();assert.deepEqual(await getOrder(p),["3A","1B","2B","2A"]);
  // Removing a source and undo must restore its individually sorted pages.
  await d.getByRole("button",{name:"Schnupperbericht.pdf entfernen",exact:true}).click();assert.deepEqual(await getOrder(p),["3A","2A"]);
  await d.locator("#po-undo").click();assert.deepEqual(await getOrder(p),["3A","1B","2B","2A"]);
  await d.locator("#po-select-all").click();await d.locator("#po-remove-selected").click();assert.deepEqual(await getOrder(p),[]);assert.ok(await d.locator("#po-download").isDisabled());
  await d.locator("#po-undo").click();assert.deepEqual(await getOrder(p),["3A","1B","2B","2A"]);
  await d.locator("#po-filename").fill("Zeugnisse 2026/2027.pdf");
  await d.locator("#po-preview").click();const v=p.locator("#po-preview-dialog");await v.waitFor();await v.locator("canvas").waitFor({timeout:30000});assert.match(await v.locator("#po-preview-counter").innerText(),/Seite 1 von 4/);
  await p.screenshot({path:join(out,"preview-"+width+".png")});
  await v.locator("#po-preview-next").click();await v.locator("canvas").waitFor();assert.match(await v.locator("#po-preview-counter").innerText(),/Seite 2 von 4/);
  const [event]=await Promise.all([p.waitForEvent("download"),v.locator("#po-preview-download").click()]);
  assert.equal(event.suggestedFilename(),"Zeugnisse 2026 2027.pdf");const destination=join(out,"result-"+width+".pdf");await event.saveAs(destination);
  await v.locator("#po-preview-close").click();await v.waitFor({state:"hidden"});
  const [direct]=await Promise.all([p.waitForEvent("download"),d.locator("#po-download").click()]);const directPath=join(out,"direct-"+width+".pdf");await direct.saveAs(directPath);
  assert.deepEqual(await readFile(destination),await readFile(directPath));
  const result=await PDFDocument.load(await readFile(destination)),srcA=await PDFDocument.load(A),srcB=await PDFDocument.load(B);
  assert.equal(result.getPageCount(),4);const expected=[srcA.getPage(2),srcB.getPage(0),srcB.getPage(1),srcA.getPage(1)];
  for(let i=0;i<4;i++){assert.deepEqual(result.getPage(i).getMediaBox(),expected[i].getMediaBox());assert.deepEqual(result.getPage(i).getCropBox(),expected[i].getCropBox());assert.equal(result.getPage(i).getRotation().angle,expected[i].getRotation().angle);}
  const extracted=spawnSync("pdftotext",[destination,"-"],{encoding:"utf8"});assert.equal(extracted.status,0);
  assert.deepEqual(extracted.stdout.split("\f").map(t=>t.trim()).filter(Boolean),["ZEUGNIS A3","BERICHT B1","BERICHT B2","ZEUGNIS A2"]);
  await d.locator("#po-close").click();assert.deepEqual(await storage(p),before);
  await p.locator("#home-pdf-organizer").click();assert.deepEqual(await getOrder(p),["3A","1B","2B","2A"]);await d.locator("#po-close").click();
  await p.locator("#home-theme").click();await p.locator("#home-theme").click();assert.equal(await p.locator("html").getAttribute("data-home-theme"),"dark");await p.locator("#home-pdf-organizer").click();await p.screenshot({path:join(out,"dark-"+width+".png")});
  assert.deepEqual(issues,[]);assert.deepEqual(external,[]);
  await d.locator("#po-close").click();
  // Drag/drop goes through the actual browser File/DataTransfer event path.
  await p.locator("#home-pdf-organizer").click();
  await d.evaluate((el,bytes)=>{const dataTransfer=new DataTransfer();dataTransfer.items.add(new File([Uint8Array.from(bytes)],"drop.pdf",{type:"application/pdf"}));el.dispatchEvent(new DragEvent("drop",{dataTransfer,bubbles:true,cancelable:true}));},Array.from(B));
  await p.waitForFunction(()=>document.querySelectorAll("#po-files li").length===3&&!document.querySelector("#po-add").disabled);
  await d.getByRole("button",{name:"drop.pdf entfernen",exact:true}).click();assert.deepEqual(await getOrder(p),["3A","1B","2B","2A"]);
  await d.locator("#po-close").click();await context.close();
  console.log(JSON.stringify({width,empty:true,files:2,mixedInvalid:true,number:true,filePointerDrag:true,pagePointerDrag:true,rightOrder:true,multipleDeleteUndo:true,fileDeleteUndo:true,preview:true,pdfBytes:true,text:true,geometry:true,storedDataUnchanged:true,persistentAttachmentWitness:!process.env.PDF_ORGANIZER_SKIP_EXISTING_ATTACHMENT_SETUP,noExternalRequests:true,dark:true,fileDrop:true,protectedRejected:!!protectedPath}));
 }
 if(scanPath){
  const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true});await p.goto(url);await p.locator("#home-pdf-organizer").click();
  const d=p.locator("#pdf-organizer-dialog"),scan=await readFile(scanPath);
  await d.locator("#po-input").setInputFiles({name:"Scan.pdf",mimeType:"application/pdf",buffer:scan});
  await p.waitForFunction(()=>document.querySelectorAll("#po-pages li").length>=10&&!document.querySelector("#po-add").disabled);
  await d.locator("#po-pages li").first().scrollIntoViewIfNeeded();await d.locator("#po-pages li").first().locator("img").waitFor({timeout:60000});
  await d.locator("#po-pages li").nth(2).getByRole("button",{name:/entfernen/}).click();
  const [event]=await Promise.all([p.waitForEvent("download",{timeout:60000}),d.locator("#po-download").click()]);const path=join(out,"scan-result.pdf");await event.saveAs(path);
  const original=await PDFDocument.load(scan),merged=await PDFDocument.load(await readFile(path));assert.equal(merged.getPageCount(),original.getPageCount()-1);
  await p.screenshot({path:join(out,"scan.png")});await p.close();console.log(JSON.stringify({scanSize:scan.length,originalPages:original.getPageCount(),resultPages:merged.getPageCount()}));
 }
}finally{await browser.close();}
