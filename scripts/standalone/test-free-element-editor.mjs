import {clickSaveDraft} from "./editor-action-paths.mjs";
import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve,join} from "node:path";
import {mkdir,writeFile} from "node:fs/promises";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
import {savedDossier,waitForPersisted} from "./persisted-dossier.mjs";
const [url,out,widthArg="390",scope="cover"]=process.argv.slice(2),width=Number(widthArg);
const fields=v=>scope==="cover"?v?.cover?.customs:scope==="cv"?v?.cv?.elements:v?.letter?.design?.freeElements?.items??[];
const styles=v=>scope==="cover"?v.cover.layout.modern:scope==="cv"?v.cv.elementStyles:v.letter.design.freeElements?.styles??{};
const el=(key)=>"#"+scope+"-element-"+key;
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
try{
 await mkdir(out,{recursive:true});const p=await browser.newPage({viewport:{width,height:1000},hasTouch:width===390});const errors=[],outside=[];
 p.on("pageerror",e=>errors.push(e.message));p.on("request",r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith(url))outside.push(r.url())});
 const f=modernQaFixture();f.cover.layout={};f.cover.customs=[];
 await p.goto(url);await p.locator("#load").setInputFiles({name:"base.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});await p.waitForFunction(()=>!document.querySelector("#native-docx").disabled);await p.locator('[data-open-part="'+scope+'"]').click();
 await p.locator("#"+scope+"-tab-design").click();
 const tools=p.locator(el("tools"));await tools.waitFor({state:"attached"});
 const open=async()=>{if(await p.locator("#editor-form-toggle").getAttribute("aria-expanded")==="false")await p.locator("#editor-form-toggle").click();const d=tools.locator("xpath=ancestor::details[1]");if(!await d.evaluate(el=>el.open))await d.locator(":scope > summary").click();await p.locator(el("add")).waitFor({state:"visible"});};
 await open();
 const before=await savedDossier(p);
 const add=async(kind,n)=>{await p.locator(el("add")).click();await p.locator('[data-free-add="'+kind+'"]').click();return await waitForPersisted(p,v=>fields(v)?.length===n);};
 const field=async(key,value)=>{const input=p.locator(el(key));await input.fill(String(value));await input.press("Enter");};
 const change=async(key,value)=>{const input=p.locator(el(key));await input.fill(String(value));await input.dispatchEvent("change");};
 const style=async(id,patch)=>{for(const [key,value] of Object.entries(patch)){const factor=scope==="cover"&&key==="size"?Number(await p.locator(el("size")).getAttribute("data-size-factor"))||1:1;await field(key,value*factor);await waitForPersisted(p,v=>key==="size"?Math.abs(styles(v)[id][key]-value)<.011:styles(v)[id][key]===value);}};
 let state=await add("text",1),textId=fields(state)[0].id;
 await change("text","Eigener Testtext");await waitForPersisted(p,v=>fields(v)[0].text==="Eigener Testtext");
 await style(textId,{x:18,y:113,w:55,size:13});
 await change("label","Eigener Prüftitel");await waitForPersisted(p,v=>fields(v)[0].label==="Eigener Prüftitel");
 await p.locator(el("font")).selectOption("times");await waitForPersisted(p,v=>styles(v)[textId].font==="times");
 await p.locator(el("uppercase")).click();await waitForPersisted(p,v=>styles(v)[textId].uppercase===true);
 await p.locator(el("list")).selectOption("bullet");await waitForPersisted(p,v=>styles(v)[textId].list==="bullet");
 await field("opacity",85);await waitForPersisted(p,v=>styles(v)[textId].opacity===.85);

 await p.locator(el("bold")).click();await waitForPersisted(p,v=>styles(v)[textId].weight===700);
 for(const key of ["italic","underline"]){await p.locator(el(key)).click();await waitForPersisted(p,v=>styles(v)[textId][key]===true);}
 await p.locator(el("align")).selectOption("right");await waitForPersisted(p,v=>styles(v)[textId].align==="right");
 await style(textId,{lineHeight:1.4,tracking:.02});
 await p.locator(el("color-slot")).selectOption("custom");
 await p.locator(el("color")).fill("#1e294e");await p.locator(el("color")).dispatchEvent("change");await waitForPersisted(p,v=>styles(v)[textId].color==="#1e294e");
 state=await add("pill",2);const pill=fields(state)[1].id;await style(pill,{x:80,y:113,w:48,size:11,padX:3,padY:1.5,bgRadius:8});
 await p.locator(el("bg-slot")).selectOption("custom");await p.locator(el("bg")).fill("#234567");await p.locator(el("bg")).dispatchEvent("change");await waitForPersisted(p,v=>styles(v)[pill].bg==="#234567");
 state=await add("image",3);const image=fields(state)[2].id;
 const read=await p.evaluate(()=>{const c=document.createElement("canvas");c.width=80;c.height=80;const ctx=c.getContext("2d");ctx.fillStyle="#a229b4";ctx.fillRect(0,0,80,80);return c.toDataURL().split(",")[1]});
 await p.locator(el("image-file")).setInputFiles({name:"image.png",mimeType:"image/png",buffer:Buffer.from(read,"base64")});await waitForPersisted(p,v=>fields(v)[2].src?.startsWith("data:image/jpeg"));
 await style(image,{x:146,y:111,w:21,borderWidth:.6});
 state=await add("circle",4);const circle=fields(state)[3].id;await style(circle,{x:18,y:145,w:14});
 await field("w",300);const bounded=await waitForPersisted(p,v=>styles(v)[circle].w===210);
 const bStyle=styles(bounded)[circle];assert.ok(bStyle.x<210&&bStyle.y<297&&bStyle.x+bStyle.w>0&&bStyle.y+bStyle.w>0);
 await style(circle,{w:14,x:18,y:145});
 state=await add("rect",5);const rect=fields(state)[4].id;await style(rect,{x:40,y:145,w:20});
 state=await add("rule",6);const line=fields(state)[5].id;await style(line,{w:29,x:75,y:150,strokeWidth:1});
 state=await add("line",7);const simple=fields(state)[6].id;await style(simple,{x:75,y:158,w:29});
 await p.locator(el("add")).click();await p.locator('[data-free-add="path"]').click();
 const overlay=p.locator("#editor-sheets .free-drawing-overlay");await overlay.waitFor({state:"visible"});
 const b=await overlay.boundingBox(),k=b.width/210;
 const touch=width===390?await p.context().newCDPSession(p):null;
 async function gesture(points){if(touch){
  const point=([x,y])=>[{x:Math.round(x),y:Math.round(y),id:0}];await touch.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:point(points[0])});for(const xy of points.slice(1))await touch.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:point(xy)});await touch.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
 }else{await p.mouse.move(...points[0]);await p.mouse.down();for(const xy of points.slice(1))await p.mouse.move(...xy,{steps:3});await p.mouse.up();}}
 await gesture([[b.x+112*k,b.y+145*k],[b.x+120*k,b.y+157*k],[b.x+132*k,b.y+146*k]]);
 state=await waitForPersisted(p,v=>fields(v).length===8);assert.equal(fields(state)[7].shape,"path");
 await open();
 // Remove the second line, then use immediate Undo and restore it exactly.
 await p.locator('[data-free-choice="'+simple+'"]').click();await p.locator(el("remove")).click();await waitForPersisted(p,v=>fields(v).length===7);await p.locator(el("undo")).click();await waitForPersisted(p,v=>fields(v).length===8);
 // Real preview movement, and resize of an independent picture.
 await p.locator('[data-free-choice="'+image+'"]').click();
 if(await p.locator("#editor-form-toggle").getAttribute("aria-expanded")==="true")await p.locator("#editor-form-toggle").click();
 const target=p.locator('#editor-sheets [data-free-element="'+image+'"]');await target.waitFor({state:"visible"});await target.scrollIntoViewIfNeeded();await p.waitForTimeout(250);
 const paper=target.locator('xpath=ancestor::*[@data-document="'+scope+'"][1]'),pb=await paper.boundingBox(),r=await target.boundingBox(),scale=pb.width/210;
 await gesture([[r.x+r.width/2,r.y+r.height/2],[r.x+r.width/2+3*scale,r.y+r.height/2+4*scale]]);
 await waitForPersisted(p,v=>Math.abs(styles(v)[image].x-149)<1.2&&Math.abs(styles(v)[image].y-115)<1.2);
 const handle=target.locator(".free-element-resize");await handle.waitFor({state:"visible"});await p.waitForTimeout(200);const h=await handle.boundingBox();
 await gesture([[h.x+h.width/2,h.y+h.height/2],[h.x+h.width/2+3*scale,h.y+h.height/2+3*scale]]);
 await waitForPersisted(p,v=>Math.abs(styles(v)[image].w-24)<1.2);
 await open();
 // Additional independent photo; original and first additional image remain unchanged.
 const firstImage=(await savedDossier(p));state=await add("image",9);const second=fields(state)[8].id;
 const secondRead=await p.evaluate(()=>{const c=document.createElement("canvas");c.width=90;c.height=60;const ctx=c.getContext("2d");ctx.fillStyle="#14789a";ctx.fillRect(0,0,90,60);return c.toDataURL().split(",")[1]});
 await p.locator(el("image-file")).setInputFiles({name:"second.png",mimeType:"image/png",buffer:Buffer.from(secondRead,"base64")});
 await waitForPersisted(p,v=>fields(v)[8].src?.startsWith("data:image/jpeg"));
 await style(second,{x:128,y:193,w:25,borderWidth:.7,imgZoom:1.4,imgX:70,imgY:40});
 await p.locator(el("lockRatio")).click();await waitForPersisted(p,v=>styles(v)[second].lockRatio===false);
 await field("height",20);await waitForPersisted(p,v=>Math.abs(styles(v)[second].ratio-.8)<.01);
 await p.locator(el("borderColor-slot")).selectOption("custom");
 await p.locator(el("borderColor")).fill("#812345");await p.locator(el("borderColor")).dispatchEvent("change");await waitForPersisted(p,v=>styles(v)[second].borderColor==="#812345");
 await p.locator(el("layer")).selectOption("back");await waitForPersisted(p,v=>styles(v)[second].layer==="back");

 await p.locator('[data-free-choice="'+rect+'"]').click();
 await p.locator(el("gradFrom-slot")).selectOption("custom");
 await waitForPersisted(p,v=>styles(v)[rect].gradFrom?.startsWith("#"));
 await p.locator(el("gradTo-slot")).selectOption("custom");
 await p.locator(el("gradTo")).fill("#45b6e1");await p.locator(el("gradTo")).dispatchEvent("change");
 await waitForPersisted(p,v=>styles(v)[rect].gradTo==="#45b6e1");
 const angle=p.locator(el("gradAngle"));await angle.scrollIntoViewIfNeeded();const scroll=p.locator("[data-editor-form-scroll]");const scrollBefore=await scroll.evaluate(e=>e.scrollTop);await style(rect,{gradAngle:65});assert.ok(Math.abs(await scroll.evaluate(e=>e.scrollTop)-scrollBefore)<=1.5,"inspector scroll preserved");
 await style(rect,{gradStart:10,gradEnd:88,strokeWidth:.5,bgRadius:2});
 await p.getByRole("button",{name:"135°",exact:true}).click();await waitForPersisted(p,v=>styles(v)[rect].gradAngle===135);
 await p.locator(el("fill-slot")).selectOption("custom");await p.locator(el("fill")).fill("#349976");await p.locator(el("fill")).dispatchEvent("change");await waitForPersisted(p,v=>styles(v)[rect].fill==="#349976");
 await p.locator(el("layer")).selectOption("back");await waitForPersisted(p,v=>styles(v)[rect].layer==="back");
await field("opacity",80);await waitForPersisted(p,v=>styles(v)[rect].opacity===.8);
 state=await savedDossier(p);assert.deepEqual(fields(state)[2],fields(firstImage)[2]);assert.deepEqual(styles(state)[image],styles(firstImage)[image]);for(const other of ["cover","cv","letter"])if(other!==scope)assert.deepEqual(state[other],before[other]);
 const geom=await p.evaluate(scope=>{const page=document.querySelector('#preview [data-document="'+scope+'"]'),b=page.getBoundingClientRect(),k=210/b.width;return [...page.querySelectorAll("[data-free-element]")].map(el=>{const r=el.getBoundingClientRect();return {id:el.dataset.freeElement,x:(r.x-b.x)*k,y:(r.y-b.y)*k,w:r.width*k,h:r.height*k}})},scope);
 await writeFile(join(out,"fixture.json"),JSON.stringify(state));await writeFile(join(out,"web.json"),JSON.stringify(geom,null,2));
 for(const fmt of ["pdf","docx"]){
  await p.locator("#editor-download").click();await p.locator("#export-all").click();await p.locator('[data-export-format="'+fmt+'"]').click();
  const dl=p.waitForEvent("download",{timeout:45000});await p.locator("#export-submit").click();
  const file=await Promise.race([dl,p.locator("#export-dialog [role=alert]").waitFor({state:"visible",timeout:45000}).then(async()=>{throw Error(await p.locator("#export-dialog [role=alert]").innerText())})]);await file.saveAs(join(out,"dossier."+fmt));await p.locator("#export-dialog").waitFor({state:"hidden"});
 }
 // Native compatibility preserves the translucent image and offers Word normally.
 await p.locator('[data-free-choice="'+second+'"]').click();await field("opacity",55);await waitForPersisted(p,v=>styles(v)[second].opacity===.55);
 await p.locator("#editor-download").click();await p.locator("#export-all").click();await p.locator('[data-export-format="docx"]').click();
 await p.waitForFunction(()=>!document.querySelector("#export-submit").disabled);
 const checks=p.locator("#export-check-items").locator("xpath=ancestor::details[1]");
 if(!await checks.evaluate(el=>el.open))await checks.locator(":scope > summary").click();
 assert.match(await p.locator("#export-check-items").innerText(),/Bildtransparenz|einfacheren Layout/);
 assert.equal(await p.locator('[data-export-format="docx"]').isDisabled(),false);
 const compat=p.waitForEvent("download",{timeout:45000});await p.locator("#export-submit").click();await(await compat).saveAs(join(out,"partial-opacity.docx"));await p.locator("#export-dialog").waitFor({state:"hidden"});
 await p.locator("#editor-download").click();await p.locator("#export-all").click();
 await p.locator('[data-export-format="pdf"]').click();const partial=p.waitForEvent("download",{timeout:45000});await p.locator("#export-submit").click();await (await partial).saveAs(join(out,"partial-opacity.pdf"));await p.locator("#export-dialog").waitFor({state:"hidden"});
 await field("opacity",100);await waitForPersisted(p,v=>styles(v)[second].opacity===1);state=await savedDossier(p);
 await p.locator("#editor-menu").click();const dl=p.waitForEvent("download");await clickSaveDraft(p);const file=await dl,bytes=[];for await(const c of await file.createReadStream())bytes.push(c);
 const fresh=await browser.newPage();await fresh.goto(url);await fresh.locator("#load").setInputFiles({name:"elements-roundtrip.json",mimeType:"application/json",buffer:Buffer.concat(bytes)});
 const imported=await waitForPersisted(fresh,v=>fields(v)?.length===9);assert.deepEqual(imported[scope],state[scope]);await fresh.close();
 assert.deepEqual(errors,[]);assert.deepEqual(outside,[]);console.log("PASS",scope,width,"all eight add types, controls, real gestures, Undo, PDF/Word, JSON roundtrip");
}finally{await browser.close()}
