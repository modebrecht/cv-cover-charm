// Compare preview geometry against the pre-optimization static package.
// Fixture root contains compact/standalone/<template>/fixture.json and
// contact/standalone/<template>/fixture.json (canonical standard matrix).
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readdirSync,readFileSync,writeFileSync,mkdirSync} from "node:fs";
import {join,resolve} from "node:path";
import {pathToFileURL} from "node:url";
const [before,after,fixtureRoot,out]=process.argv.slice(2);
if(!before||!after||!fixtureRoot||!out)throw Error("Pass before URL, after URL, stock fixture root, output directory.");
mkdirSync(out,{recursive:true});
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE?pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href:"playwright");
const browser=await chromium.launch(process.env.CHROMIUM_BIN?{executablePath:process.env.CHROMIUM_BIN}:{});
const fixtures=["compact","contact"].flatMap(mode=>readdirSync(join(fixtureRoot,mode,"standalone"),{withFileTypes:true}).filter(entry=>entry.isDirectory()).map(entry=>({mode,id:entry.name,file:join(fixtureRoot,mode,"standalone",entry.name,"fixture.json")})));
assert.equal(fixtures.length,76,"Expected the canonical 38×2 standard matrix.");
const all=[];let i=0;
const hash=value=>createHash("sha256").update(JSON.stringify(value)).digest("hex");
async function capture(url,fixture){
 const page=await browser.newPage({viewport:{width:1280,height:1200},deviceScaleFactor:1});
 const issues=[],outside=[];page.on("pageerror",e=>issues.push(e.message));
 page.on("request",req=>{if(!req.url().startsWith(url)&&!/^(blob|data):/.test(req.url()))outside.push(req.url());});
 try{
  await page.goto(url);await page.waitForFunction(()=>!document.querySelector("#home-library").disabled);
  await page.locator("#load").setInputFiles({name:"qa.json",mimeType:"application/json",buffer:readFileSync(fixture.file)});
  await page.waitForFunction(()=>["#native-docx","#browser-pdf"].every(s=>!document.querySelector(s).disabled)&&document.querySelector("#load").files.length===0);
  await page.evaluate(async()=>{await document.fonts.ready;await new Promise(requestAnimationFrame);await new Promise(requestAnimationFrame);});
  // Preview DOM drives the browser PDF measurements. Capture every visible
  // text fragment and box in page-relative physical millimetres. Computed
  // styles also test the bundled cascade (including gradient/shape colors).
  const pages=await page.locator('#preview [data-document]').evaluateAll(elements=>{
    const styleKeys=["fontFamily","fontSize","fontWeight","fontStyle","lineHeight","letterSpacing","textAlign","whiteSpace","color","backgroundColor","backgroundImage","borderTopColor","borderTopWidth","borderRightColor","borderRightWidth","borderBottomColor","borderBottomWidth","borderLeftColor","borderLeftWidth","borderRadius","opacity","transform","objectFit","display","visibility"];
    return elements.map(page=>{
      const bounds=page.getBoundingClientRect();
      const rect=r=>[(r.x-bounds.x)*210/bounds.width,(r.y-bounds.y)*297/bounds.height,r.width*210/bounds.width,r.height*297/bounds.height].map(n=>Math.round(n*1e5)/1e5);
      const boxes=[page,...page.querySelectorAll("*")].map(e=>{
        const cs=getComputedStyle(e);
        return {type:e.tagName,rects:[...e.getClientRects()].map(rect),style:styleKeys.map(key=>cs[key])};
      });
      const texts=[],walker=document.createTreeWalker(page,NodeFilter.SHOW_TEXT);
      for(let n=walker.nextNode();n;n=walker.nextNode()){
        if(!n.data.trim()||!n.parentElement?.getClientRects().length)continue;
        const range=document.createRange();range.selectNodeContents(n);
        const rects=[...range.getClientRects()].map(rect);
        if(rects.length)texts.push({text:n.data,rects});
      }
      return {part:page.dataset.document,template:page.dataset.template,width:bounds.width,height:bounds.height,texts,boxes};
    });
  });
  assert.equal(pages.length,3);assert.deepEqual(issues,[]);assert.deepEqual(outside,[]);
  return pages;
 }finally{await page.close();}
}
function compare(a,b){
 const record={pages:a.length,textFragments:0,boxes:0,maxDeltaMm:0,styleDifferences:0,structuralDifferences:0};
 if(a.length!==b.length)record.structuralDifferences++;
 function rects(x,y){
  if(x.length!==y.length){record.structuralDifferences++;return;}
  for(let j=0;j<x.length;j++)for(let k=0;k<4;k++)record.maxDeltaMm=Math.max(record.maxDeltaMm,Math.abs(x[j][k]-y[j][k]));
 }
 for(let n=0;n<Math.min(a.length,b.length);n++){
  const x=a[n],y=b[n];
  for(const p of ["part","template","width","height"])if(x[p]!==y[p])record.structuralDifferences++;
  if(x.texts.length!==y.texts.length||x.boxes.length!==y.boxes.length)record.structuralDifferences++;
  for(let j=0;j<Math.min(x.texts.length,y.texts.length);j++){
    const u=x.texts[j],v=y.texts[j];if(u.text!==v.text)record.structuralDifferences++;
    rects(u.rects,v.rects);record.textFragments+=u.rects.length;
  }
  for(let j=0;j<Math.min(x.boxes.length,y.boxes.length);j++){
    const u=x.boxes[j],v=y.boxes[j];if(u.type!==v.type)record.structuralDifferences++;
    if(JSON.stringify(u.style)!==JSON.stringify(v.style))record.styleDifferences++;
    rects(u.rects,v.rects);record.boxes+=u.rects.length;
  }
 }
 return record;
}
async function check(fixture){
 try{
  const a=await capture(before,fixture),b=await capture(after,fixture),comparison=compare(a,b);
  const row={mode:fixture.mode,id:fixture.id,...comparison,beforeHash:hash(a),afterHash:hash(b)};
  all.push(row);console.log(JSON.stringify(row));
  if(comparison.structuralDifferences||comparison.styleDifferences||comparison.maxDeltaMm>0.02)
   writeFileSync(join(out,fixture.mode+"-"+fixture.id+"-differences.json"),JSON.stringify({a,b},null,2));
 }catch(error){
   const row={mode:fixture.mode,id:fixture.id,error:String(error)};all.push(row);console.log(JSON.stringify(row));
 }
}
try{
 await Promise.all(Array.from({length:Number(process.env.GEOMETRY_CONCURRENCY||3)},async()=>{while(i<fixtures.length)await check(fixtures[i++]);}));
}finally{await browser.close();}
const summary={fixtures:all.length,passed:all.filter(row=>!row.error&&!row.structuralDifferences&&!row.styleDifferences&&row.maxDeltaMm<=0.02).length,pages:all.reduce((s,row)=>s+(row.pages||0),0),textFragments:all.reduce((s,row)=>s+(row.textFragments||0),0),boxes:all.reduce((s,row)=>s+(row.boxes||0),0),maxDeltaMm:Math.max(...all.map(row=>row.maxDeltaMm||0)),rows:all};
writeFileSync(join(out,"geometry.json"),JSON.stringify(summary,null,2));console.log(JSON.stringify({...summary,rows:undefined}));
assert.equal(summary.passed,76,"Packaging changed one or more preview geometries/styles.");
