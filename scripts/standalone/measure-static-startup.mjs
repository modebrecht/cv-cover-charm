// Compare the packages produced by package-static.mjs, not the source tree.
// Run: PLAYWRIGHT_MODULE=... [CHROMIUM_BIN=...] node ... <before> <after> <output>
import assert from "node:assert/strict";
import {createServer} from "node:http";
import {readFileSync,readdirSync,statSync,mkdirSync,writeFileSync} from "node:fs";
import {extname,join,resolve} from "node:path";
import {pathToFileURL} from "node:url";
import {gzipSync,brotliCompressSync,constants} from "node:zlib";
import {modernQaFixture} from "./modern-qa-fixture.mjs";

const [before,after,target]=process.argv.slice(2).map(value=>resolve(value));
if(!before||!after||!target)throw new Error("Pass before and after package paths and an output directory.");
mkdirSync(target,{recursive:true});
const packages={before,after},encodings=["identity","gzip","br"];
const sizes=[390,1280],repeats=Number(process.env.STARTUP_REPEATS||3);
const types={".html":"text/html",".mjs":"text/javascript",".js":"text/javascript",".css":"text/css",".svg":"image/svg+xml",".woff":"font/woff",".ttf":"font/ttf",".png":"image/png",".wasm":"application/wasm"};
const cache=new Map();
function payload(file,mode) {
  const key=file+":"+mode;if(cache.has(key))return cache.get(key);
  const data=readFileSync(file),type=types[extname(file)]||"application/octet-stream";
  const encoding=/\.(html|mjs|js|css|svg|ttf)$/.test(file)?mode:"identity";
  const body=encoding==="gzip"?gzipSync(data,{level:6}):encoding==="br"?brotliCompressSync(data,{params:{[constants.BROTLI_PARAM_QUALITY]:5}}):data;
  const value={body,type,encoding};
  cache.set(key,value);return value;
}
// Prime file I/O and compression outside the timing interval (a static CDN
// would serve already-compressed files as well).
for(const root of Object.values(packages))for(const file of [...readdirSync(root).map(x=>join(root,x)),...readdirSync(join(root,"fonts")).map(x=>join(root,"fonts",x))])if(statSync(file).isFile())for(const mode of encodings)payload(file,mode);
const server=createServer((req,res)=>{
  try{
    const path=new URL(req.url,"http://localhost").pathname;
    const match=/^\/school\/tools\/cvcc\/(before|after)\/(identity|gzip|br)\/(.*)$/.exec(path);
    if(!match)throw Error("not found");
    const [,version,mode,relative]=match,root=packages[version],file=resolve(root,decodeURIComponent(relative||"index.html"));
    if(!file.startsWith(root+"/"))throw Error("invalid path");
    const {body,type,encoding}=payload(file,mode);
    res.setHeader("Content-Type",type);res.setHeader("Content-Length",body.length);
    res.setHeader("Cache-Control","public, max-age=600");res.setHeader("Vary","Accept-Encoding");
    if(encoding!=="identity"){
      assert.ok(req.headers["accept-encoding"]?.includes(encoding));res.setHeader("Content-Encoding",encoding);
    }
    res.end(body);
  }catch(error){res.writeHead(404);res.end("Not found");}
});
await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
const base="http://127.0.0.1:"+server.address().port+"/school/tools/cvcc/";
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE?pathToFileURL(process.env.PLAYWRIGHT_MODULE).href:"playwright");
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN,args:["--no-sandbox"]});
const all=[];
try{
 for(const state of ["empty","saved"])for(const encoding of encodings)for(const width of sizes)for(let run=0;run<(state==="empty"?repeats:1);run++)for(const version of Object.keys(packages)){
  const url=base+version+"/"+encoding+"/";
  const context=await browser.newContext({viewport:{width,height:width===390?844:900},hasTouch:width===390,deviceScaleFactor:1});
  const page=await context.newPage(),errors=[],external=[];
  page.on("pageerror",error=>errors.push(error.message));
  page.on("request",request=>{if(!request.url().startsWith(url)&&!/^(blob|data|about):/.test(request.url()))external.push(request.url());});
  await page.addInitScript(()=>{
    window.__startup={ready:null,lcp:null};
    try{new PerformanceObserver(list=>{for(const entry of list.getEntries())window.__startup.lcp=entry.startTime;}).observe({type:"largest-contentful-paint",buffered:true});}catch{}
    const ready=()=>{if(window.__startup.ready===null&&document.querySelector("#home-library")?.disabled===false)window.__startup.ready=performance.now();};
    const observer=new MutationObserver(()=>{ready();if(window.__startup.ready!==null)observer.disconnect();});
    observer.observe(document,{subtree:true,childList:true,attributes:true,attributeFilter:["disabled"]});
    document.addEventListener("DOMContentLoaded",ready,{once:true});
  });
  if(state==="saved"){
    await page.goto(url);await page.waitForFunction(()=>!document.querySelector("#home-library").disabled);
    await page.locator("#load").setInputFiles({name:"qa.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(modernQaFixture()))});
    await page.waitForFunction(()=>!document.querySelector("#native-docx").disabled&&document.querySelector("#load").files.length===0&&document.querySelectorAll('[data-stack-source="saved"]').length===3);
    await page.goto("about:blank");
    const cdp=await context.newCDPSession(page);await cdp.send("Network.clearBrowserCache");await cdp.detach();
  }
  for(const cacheMode of ["cold","warm"]){
    await page.goto(url);await page.waitForFunction(()=>window.__startup.ready!==null);
    if(state==="saved")await page.waitForFunction(()=>document.querySelectorAll('[data-stack-source="saved"]').length===3);
    await page.waitForLoadState("networkidle");
    await page.evaluate(()=>document.fonts.ready);
    const row=await page.evaluate(()=>{
      const entries=[...performance.getEntriesByType("navigation"),...performance.getEntriesByType("resource")].filter(x=>x.name.startsWith(location.origin+"/"));
      const n=performance.getEntriesByType("navigation")[0],sum=key=>entries.reduce((total,e)=>total+e[key],0);
      return {
        resources:entries.length,network:entries.filter(e=>e.transferSize>0).length,
        transferred:sum("transferSize"),encodedBody:sum("encodedBodySize"),decodedBody:sum("decodedBodySize"),
        dcl:n.domContentLoadedEventEnd,interactive:n.domInteractive,appReady:window.__startup.ready,lcp:window.__startup.lcp,
        paths:entries.map(e=>({file:new URL(e.name).pathname.split("/").slice(6).join("/")||"index.html",transfer:e.transferSize,encoded:e.encodedBodySize,decoded:e.decodedBodySize})),
      };
    });
    all.push({version,state,encoding,width,run,cacheMode,...row});
    if(version==="after"&&cacheMode==="cold"){
      assert.ok(row.resources<=15,"Too many initial requests: "+row.resources);
      assert.equal(row.paths.some(e=>/browser-pdf|pdf-merge|pdf-preview-assets/.test(e.file)),false);
      if(state==="empty")assert.equal(row.paths.some(e=>/native-docx/.test(e.file)),false);
      const icon=await page.locator('link[rel="icon"]').getAttribute("href");
      assert.match(icon,/^data:image\/svg\+xml,/);
      assert.ok(await page.evaluate(async()=>{const img=new Image();img.src=document.querySelector('link[rel="icon"]').href;try{await img.decode();return img.naturalWidth>0&&img.naturalHeight>0;}catch{return false;}}));
    }
    if(encoding==="identity"&&run===0&&cacheMode==="cold"){
      await page.screenshot({path:join(target,version+"-"+state+"-"+width+".png"),animations:"disabled"});
      if(version==="after"&&state==="empty"&&width===1280){
        await page.evaluate(()=>{
          const demo=document.createElement("div");demo.style.cssText="position:fixed;z-index:100000;inset:0;display:flex;align-items:center;justify-content:center;background:white;gap:20px";
          for(const bg of ["#f8fafc","#172033"]){
            const cell=document.createElement("div");cell.style.cssText="width:180px;height:100px;display:flex;justify-content:center;align-items:center;gap:15px;background:"+bg;
            for(const size of [16,32,64]){const icon=new Image(size,size);icon.src=document.querySelector('link[rel="icon"]').href;cell.append(icon);}demo.append(cell);
          }
          document.body.append(demo);
        });
        await page.screenshot({path:join(target,"inline-icon-light-dark.png"),animations:"disabled"});
      }
    }
    await page.goto("about:blank");
  }
  assert.deepEqual(errors,[],version+" page errors");assert.deepEqual(external,[],version+" requested an external URL");
  await context.close();
 }
}finally{await browser.close();server.close();writeFileSync(join(target,"measurements.json"),JSON.stringify(all,null,2));}
const groups=new Map();
for(const sample of all){
 const key=[sample.version,sample.state,sample.encoding,sample.width,sample.cacheMode].join("/");
 if(!groups.has(key))groups.set(key,[]);groups.get(key).push(sample);
}
const median=values=>{const s=values.filter(x=>x!==null).sort((a,b)=>a-b);return s.length?s[Math.floor(s.length/2)]:null;};
const summary=[...groups].map(([key,rows])=>Object.fromEntries([["case",key],...["resources","network","transferred","encodedBody","decodedBody","dcl","interactive","appReady","lcp"].map(metric=>[metric,median(rows.map(x=>x[metric]))])]));
writeFileSync(join(target,"summary.json"),JSON.stringify(summary,null,2));console.table(summary);
