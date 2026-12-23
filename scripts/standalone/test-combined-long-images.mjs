// Manual QA regression reproducer for #284/#287. Export both formats and
// compare physical pages in Writer. Expected: no content/image loss, same pages.
import {pathToFileURL} from "node:url";
import {resolve,join} from "node:path";
import {readFile,mkdir,writeFile} from "node:fs/promises";
import assert from "node:assert/strict";
const [url,out,variant="combined"]=process.argv.slice(2);
const f=JSON.parse(await readFile(new URL("../../tests/fixtures/standalone/combined-long-images.json",import.meta.url),"utf8"));
if(variant==="without-letter-images")f.letter.data.images=[];
else if(variant==="default-letter-margins"){delete f.pageMargins.letter;delete f.letter.design.continuationTopMarginMm;}
else if(variant==="unified"){const d=f.letter.data;d.bodyMode="unified-v1";d.text=[d.anrede,d.text,d.gruss,d.unterschrift].join("\n\n");d.richTextHtml="";}
else if(variant==="one-letter-image")f.letter.data.images=f.letter.data.images.slice(0,1);
else if(variant==="short-letter"){const d=f.letter.data;d.text=d.text.split("\n\n").slice(0,3).join("\n\n");}
else if(variant!=="combined")throw Error("Unknown variant");
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
await mkdir(out,{recursive:true});await writeFile(join(out,"fixture.json"),JSON.stringify(f));
const b=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
try{
 const p=await b.newPage({viewport:{width:1280,height:1000}}),errors=[],outside=[];
 p.on("pageerror",e=>errors.push(e.message));p.on("request",r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith(url))outside.push(r.url())});
 await p.goto(url);await p.locator("#load").setInputFiles({name:"qa.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});
 await p.waitForFunction(()=>!document.querySelector("#native-docx").disabled);await p.waitForTimeout(400);
 const web=await p.evaluate(()=>[...document.querySelectorAll("#preview [data-document]")].map(page=>{
  const b=page.getBoundingClientRect(),k=210/b.width;
  const paragraphs=[...page.querySelectorAll('[data-letter-block="body"] > *')].flatMap(el=>{
    const m=el.textContent.match(/^Abschnitt (\d+)\./);if(!m)return [];
    const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);const first=walker.nextNode();
    if(!first||!first.textContent.startsWith(m[0]))throw Error("No plain paragraph anchor");
    const range=document.createRange();range.setStart(first,0);range.setEnd(first,m[0].length);
    const r=range.getBoundingClientRect();return [{label:m[0],x:(r.x-b.x)*k,y:(r.y-b.y)*k}];
  });
  return {part:page.dataset.document,paragraphs,images:[...page.querySelectorAll("img")].map(el=>{const r=el.getBoundingClientRect();return {name:el.alt,custom:el.closest("[data-free-element]")?.dataset.freeElement,flow:el.dataset.letterFlowImage,geometry:{x:(r.x-b.x)*k,y:(r.y-b.y)*k,w:r.width*k,h:r.height*k}}})};
 }));
 console.log("Web",JSON.stringify(web));await writeFile(join(out,"web.json"),JSON.stringify(web,null,2));
 await p.locator('[data-open-part="letter"]').click();
 for(const fmt of ["pdf","docx"]){
  await p.locator("#editor-download").click();await p.locator("#export-all").click();await p.locator('[data-export-format="'+fmt+'"]').click();const dl=p.waitForEvent("download",{timeout:40000});await p.locator("#export-submit").click();
  const file=await Promise.race([dl,p.locator("#export-dialog [role=alert]").waitFor({state:"visible",timeout:40000}).then(async()=>{throw Error(await p.locator("#export-dialog [role=alert]").innerText())})]);await file.saveAs(join(out,"dossier."+fmt));await p.locator("#export-dialog").waitFor({state:"hidden"});
 }
 assert.deepEqual(errors,[]);assert.deepEqual(outside,[]);console.log(variant,"both exported; verify physical page count / images");
}finally{await b.close();}
