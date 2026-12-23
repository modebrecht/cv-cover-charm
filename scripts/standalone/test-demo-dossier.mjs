import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve,join} from "node:path";
import {mkdir,writeFile} from "node:fs/promises";
import {savedDossier} from "./persisted-dossier.mjs";
const [url,out]=process.argv.slice(2);
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const b=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
try{
  await mkdir(out,{recursive:true});
  const p=await b.newPage({viewport:{width:1280,height:850}});
  const errors=[];p.on("pageerror",e=>errors.push(e.message));
  await p.goto(url);await p.locator("#home-new").click();await p.locator("#editor-menu").waitFor();
  for(const [part,field,value] of [["cover","#cover-vorname","Lea"],["cv","#cv-person-vorname","Lea"],["letter","#letter-absenderName","Lea Müller"]]){
    if(await p.locator("#editor-menu").isVisible()){
      await p.locator("#editor-menu").click();await p.locator(`[data-editor-open="${part}"]`).click();
    }else await p.locator(`[data-open-part="${part}"]`).click();
    await p.locator("#editor-menu").click();await p.locator("#editor-demo").click();await p.locator("#editor-content-apply").click();
    await p.waitForFunction(([sel,v])=>document.querySelector(sel)?.value===v,[field,value]);
    await p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");
  }
  await p.waitForFunction(()=>!document.querySelector("#native-docx").disabled);
  await writeFile(join(out,"demo-dossier.json"),JSON.stringify(await savedDossier(p)));
  for(const format of ["pdf","docx"]){
    await p.locator("#editor-download").click();await p.locator("#export-all").click();
    await p.locator(`[data-export-format="${format}"]`).click();
    const dl=p.waitForEvent("download",{timeout:90000});await p.locator("#export-submit").click();
    await (await dl).saveAs(join(out,"demo-dossier."+format));await p.locator("#export-dialog").waitFor({state:"hidden"});
  }
  assert.deepEqual(errors,[]);console.log("Original demo data on new default dossier exported.");
}finally{await b.close()}
