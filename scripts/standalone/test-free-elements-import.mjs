import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve,join} from "node:path";
import {mkdir,writeFile} from "node:fs/promises";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
const [url,out,scope="cover"]=process.argv.slice(2);
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
try{
 await mkdir(out,{recursive:true});const p=await browser.newPage({viewport:{width:1280,height:1000}});
 const errors=[];p.on("pageerror",e=>errors.push(e.message));
 const f=modernQaFixture();
 const src=await p.evaluate(()=>{const c=document.createElement("canvas");c.width=80;c.height=80;const ctx=c.getContext("2d");ctx.fillStyle="#a229b4";ctx.fillRect(0,0,80,80);return c.toDataURL()});
 const fields=[
  {id:"custom-qa-text",label:"Text",kind:"text",text:"EIGENER TEXT"},
  {id:"custom-qa-pill",label:"Pille",kind:"text",text:"PILLEN TEST"},
  {id:"custom-qa-image",label:"Bild",kind:"image",text:"",src},
  {id:"custom-qa-circle",label:"Kreis",kind:"shape",shape:"circle",text:""},
  {id:"custom-qa-rect",label:"Rechteck",kind:"shape",shape:"rect",text:""},
  {id:"custom-qa-line",label:"Linie",kind:"shape",shape:"line",text:""},
  {id:"custom-qa-path",label:"Freihand",kind:"shape",shape:"path",path:"M 0 100 L 30 0 L 60 100 L 100 0",text:""}
 ];
 const styles={
  "custom-qa-text":{x:18,y:113,w:55,size:12,weight:700,color:"#172b52"},
  "custom-qa-pill":{x:80,y:113,w:48,size:10,bg:"#536918",color:"#ffffff",align:"center",bgRadius:999,padX:4,padY:1.8},
  "custom-qa-image":{x:146,y:111,w:21,ratio:1,radius:3,borderWidth:.6,borderColor:"#114567"},
  "custom-qa-circle":{x:18,y:145,w:14,ratio:1,strokeWidth:0,fill:"#e13455",opacity:1},
  "custom-qa-rect":{x:40,y:145,w:20,ratio:.7,strokeWidth:.4,fill:"#23a6bc",color:"#23a6bc",opacity:1,bgRadius:2},
  "custom-qa-line":{x:75,y:150,w:29,strokeWidth:1,color:"#d1a123",opacity:1},
  "custom-qa-path":{x:112,y:145,w:26,ratio:.5,strokeWidth:1,color:"#236c53",fill:null,opacity:1}
 };
 if(scope==="cover"){f.cover.customs=fields;f.cover.layout={modern:{...(f.cover.layout.modern??f.cover.layout),...styles}};}
 if(scope==="cv"){f.cv.elements=fields.map(i=>({...i,page:1}));f.cv.elementStyles=styles;f.cv.design.useElements=true;}
 if(scope==="letter"){f.letter.design.freeElements={items:fields.map(i=>({...i,page:1})),styles};}
 await p.goto(url);await p.locator("#load").setInputFiles({name:"elements.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});await p.waitForTimeout(1000); console.log("load status",await p.evaluate(()=>({status:document.querySelector("#status").textContent,error:document.querySelector("#import-error-detail").textContent,open:document.querySelector("#import-error-dialog").open,preview:[...document.querySelector("#preview").children].map(n=>n.dataset.document),native:document.querySelector("#native-docx").disabled})),errors);await p.waitForFunction(()=>!document.querySelector("#native-docx").disabled);await p.evaluate(()=>document.fonts.ready);
 const geometry=await p.evaluate(scope=>{const page=document.querySelector('#preview [data-document="'+scope+'"]'),b=page.getBoundingClientRect(),k=210/b.width;return [...page.querySelectorAll("[data-free-element]")].map(el=>{const r=el.getBoundingClientRect();return {id:el.dataset.freeElement,x:(r.x-b.x)*k,y:(r.y-b.y)*k,w:r.width*k,h:r.height*k}})},scope);
 assert.equal(geometry.length,7);await writeFile(join(out,"web.json"),JSON.stringify(geometry,null,2));await writeFile(join(out,"fixture.json"),JSON.stringify(f));
 await p.locator('[data-open-part="'+scope+'"]').click();
 for(const ext of ["pdf","docx"]){
  await p.locator("#editor-download").click();await p.locator("#export-all").click();await p.locator('[data-export-format="'+ext+'"]').click();
  const dl=p.waitForEvent("download",{timeout:30000});await p.locator("#export-submit").click();const file=await Promise.race([dl,p.locator("#export-dialog [role=alert]").waitFor({state:"visible",timeout:30000}).then(async()=>{throw Error(await p.locator("#export-dialog [role=alert]").innerText())})]);await file.saveAs(join(out,"dossier."+ext));await p.locator("#export-dialog").waitFor({state:"hidden"});
 }
 assert.deepEqual(errors,[]);console.log("PASS",scope,geometry.length);
}finally{await browser.close()}
