import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve,join} from "node:path";
import {readFile,readdir} from "node:fs/promises";
const [url,root]=process.argv.slice(2),{chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href),browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
try{
 for(const id of await readdir(root)){
  const f=await readFile(join(root,id,"fixture.json"),"utf8"),p=await browser.newPage({viewport:{width:1280,height:950}});
  try{
    await p.goto(url);await p.locator("#load").setInputFiles({name:"qa.json",mimeType:"application/json",buffer:Buffer.from(f)});
    await p.waitForFunction(()=>!document.querySelector("#native-docx").disabled,{},{timeout:10000});
    await p.locator("#home-download").click();
    await p.waitForFunction(()=>{const t=document.querySelector('[data-export-note="pdf"]')?.textContent;return t&&!/Layout wird geprüft|Bei Auswahl prüfen/.test(t);},{},{timeout:30000});
    const note=await p.locator('[data-export-note="pdf"]').innerText(),ready=await p.locator("#export-submit").isEnabled();
    const warnings=await p.locator("#export-check-items [data-severity=advisory]").allTextContents();assert.equal(ready,true);assert.deepEqual(warnings,[]);
    console.log(JSON.stringify({id,ready,note,warnings}));
  }catch(e){throw Error(id+": "+e.message);}finally{await p.close();}
 }
}finally{await browser.close()}
