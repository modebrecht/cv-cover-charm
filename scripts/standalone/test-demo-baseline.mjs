import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve,join} from "node:path";
import {mkdir} from "node:fs/promises";
const [url,input,out]=process.argv.slice(2);
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const b=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
try{
  await mkdir(out,{recursive:true});
  const p=await b.newPage({viewport:{width:1280,height:850}});
  const errors=[];p.on("pageerror",e=>errors.push(e.message));
  await p.goto(url);await p.locator("#load").setInputFiles(input);
  await p.waitForFunction(()=>!document.querySelector("#native-docx").disabled);
  for(const format of ["pdf","docx"]){
    await p.locator("#home-download").click();
    await p.locator(`[data-export-format="${format}"]`).click();
    const dl=p.waitForEvent("download",{timeout:90000});await p.locator("#export-submit").click();
    await (await dl).saveAs(join(out,"demo-dossier."+format));await p.locator("#export-dialog").waitFor({state:"hidden"});
  }
  assert.deepEqual(errors,[]);
}finally{await b.close()}
