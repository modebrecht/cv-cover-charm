/* Re-export previously measured fixtures with the actual production package. */
import {readFile,readdir,mkdir,writeFile} from "node:fs/promises";
import {resolve,join} from "node:path";import {pathToFileURL} from "node:url";
const [url,root,out]=process.argv.slice(2);
if(!out)throw Error("Usage: verify-production-native-package.mjs <production URL> <matrix or stock root> <output>");
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
const cases=(await readdir(root,{withFileTypes:true})).filter(x=>x.isDirectory()).map(x=>x.name),jobs=[];
for(const c of cases)for(const t of await readdir(join(root,c,"standalone"))){try{const path=join(root,c,"standalone",t),f=await readFile(join(path,"fixture.json"));await readFile(join(path,"dossier.docx"));jobs.push({c,t,f})}catch{}}
let i=0;
try{await Promise.all(Array.from({length:3},async()=>{while(i<jobs.length){const {c,t,f}=jobs[i++];const p=await browser.newPage({viewport:{width:1280,height:1200},deviceScaleFactor:1,bypassCSP:true});
 try{await p.goto(url);await p.locator("#load").setInputFiles({name:"fixture.json",mimeType:"application/json",buffer:f});await p.waitForFunction(()=>!document.querySelector("#native-docx").disabled,{},{timeout:15000});await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(200);const pending=p.waitForEvent("download",{timeout:90000});await p.locator("#native-docx").evaluate(e=>e.click());const dl=await pending;const dir=join(out,c,t);await mkdir(dir,{recursive:true});await dl.saveAs(join(dir,"dossier.docx"));console.log("PASS",c,t)}catch(e){console.error("FAILED",c,t,String(e));process.exitCode=1}finally{await p.close()}
}}))}finally{await browser.close()}
