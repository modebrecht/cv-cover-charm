// Export the exact synthetic Contact/Brief reproduction through the normal
// static UI. Then compare its PDF against a real Writer rendering with the
// companion checker, which also verifies editable text in the DOCX package.
import assert from "node:assert/strict";
import {mkdir,readFile,writeFile} from "node:fs/promises";
import {pathToFileURL} from "node:url";
import {resolve,join} from "node:path";
const [url,out]=process.argv.slice(2);
if(!url||!out)throw Error("Usage: node scripts/standalone/test-letter-native-wrap.mjs <static-url> <out-directory>");
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE?pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href:"playwright");
const b=await chromium.launch({executablePath:process.env.CHROMIUM_BIN,args:process.env.CHROMIUM_SINGLE_PROCESS==="1"?["--single-process"]:[]});
try{
  await mkdir(out,{recursive:true});
  const fixture=await readFile(new URL("../../tests/fixtures/standalone/letter-native-wrap-263.json",import.meta.url));
  const p=await b.newPage({viewport:{width:390,height:844}});
  const errors=[];p.on("pageerror",e=>errors.push(e.message));
  await p.goto(url);
  await p.locator("#load").setInputFiles({name:"native-wrap-263.json",mimeType:"application/json",buffer:fixture});
  await p.waitForFunction(()=>["#native-docx","#browser-pdf"].every(s=>!document.querySelector(s).disabled));
  await p.evaluate(()=>document.fonts.ready);
  for(const [selector,extension] of [["#native-docx","docx"],["#browser-pdf","pdf"]]){
    const [download]=await Promise.all([p.waitForEvent("download",{timeout:90000}),p.locator(selector).evaluate(e=>e.click())]);
    await download.saveAs(join(out,"dossier."+extension));
  }
  await writeFile(join(out,"fixture.json"),fixture);
  assert.deepEqual(errors,[]);
  console.log("Native-wrap #263 actual PDF and DOCX exported.");
}finally{await b.close();}
