import {pathToFileURL} from "node:url";
import {resolve,basename,join} from "node:path";
import {mkdir,readFile} from "node:fs/promises";
const [url,out,...files]=process.argv.slice(2);
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
await mkdir(out,{recursive:true});
const failures=[];
try{for(const file of files){
 const id=basename(file,".json")==="fixture"?basename(resolve(file,"..")):basename(file,".json");
 const p=await browser.newPage({viewport:{width:Number(id.split('-')[0])||1280,height:900}});
 await p.goto(url);await p.locator("#load").setInputFiles({name:"qa.json",mimeType:"application/json",buffer:await readFile(file)});
 await p.waitForFunction(()=>!document.querySelector("#native-docx").disabled);
 await p.locator('[data-open-part="letter"]').click();
 try{for(const f of ["pdf","docx"]){
  await p.locator("#editor-download").click();await p.locator("#export-all").click();await p.locator('[data-export-format="'+f+'"]').click();
  const dl=p.waitForEvent("download",{timeout:30000});await p.locator("#export-submit").click();
  const saved=await Promise.race([dl,p.locator("#export-dialog [role=alert]").waitFor({state:"visible",timeout:30000}).then(async()=>{throw Error(await p.locator("#export-dialog [role=alert]").innerText())})]);
  await saved.saveAs(join(out,id+"."+f));await p.locator("#export-dialog").waitFor({state:"hidden"});
 }console.log(id,"PASS")}catch(e){failures.push(id+": "+e.message);console.error(id,e.message)}finally{await p.close()}
}}finally{await browser.close()}
if(failures.length)throw Error(failures.join("\n"));
