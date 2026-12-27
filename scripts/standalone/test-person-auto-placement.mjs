import {clickSaveDraft} from "./editor-action-paths.mjs";
import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve,join} from "node:path";
import {readFile,mkdir,writeFile} from "node:fs/promises";
import {savedDossier,waitForPersisted} from "./persisted-dossier.mjs";
const [url,out,widthArg,fixture]=process.argv.slice(2),width=Number(widthArg);
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
await mkdir(out,{recursive:true});
const p=await browser.newPage({viewport:{width,height:900},hasTouch:width===390});
const errors=[];p.on("pageerror",e=>errors.push(e.message));
try{
  const f=JSON.parse(await readFile(fixture,"utf8"));
  delete f.cv.data.sectionLayouts.person;
  await p.goto(url);await p.locator("#load").setInputFiles({name:"qa.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});
  await p.waitForFunction(()=>!document.querySelector("#native-docx").disabled);
  await p.locator('[data-open-part="cv"]').click();
  if(await p.locator("#editor-form-toggle").getAttribute("aria-expanded")==="false")await p.locator("#editor-form-toggle").click();
  const before=await savedDossier(p),box=p.locator('[data-cv-person-free-controls]');
  const status=async(page,width)=>p.waitForFunction(({page,width})=>{
    const pages=[...document.querySelectorAll('#preview [data-document="cv"]')];
    const groups=pages.flatMap((sheet,i)=>[...sheet.querySelectorAll('[data-cv-person-flow="true"]')].map(e=>({e,i})));
    return pages.every(sheet=>sheet.dataset.cvPagination==="ready")&&groups.length===1&&groups[0].i===page-1&&(width==="half"?groups[0].e.dataset.cvSectionWidth==="half":groups[0].e.dataset.cvSectionWidth!=="half");
  },{page,width});
  await box.getByLabel("Seite",{exact:true}).selectOption("2");await status(2,"full");
  await box.getByLabel("Breite",{exact:true}).selectOption("half");await status(2,"half");
  await box.getByLabel("Seite",{exact:true}).selectOption("1");await status(1,"half");
  await box.getByLabel("Positionierung",{exact:true}).selectOption("free");
  await p.waitForFunction(()=>document.querySelector('#preview [data-cv-free-section="person"]'));
  await box.getByLabel("Positionierung",{exact:true}).selectOption("flow");await status(1,"half");
  await p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");await p.reload();await status(1,"half");
  const after=await savedDossier(p);
  assert.equal(after.cv.data.sectionLayouts.person.positioning,"flow");assert.equal(after.cv.data.sectionLayouts.person.page,1);assert.equal(after.cv.data.sectionLayouts.person.width,"half");
  assert.deepEqual(after.cv.data.person,before.cv.data.person);assert.deepEqual(after.cover,before.cover);assert.deepEqual(after.letter,before.letter);
  assert.equal(await p.locator('#preview [data-dossier-field-id="cv.person.name"]').count(),1);
  if(!await p.locator("#editor-menu").isVisible())await p.locator('[data-open-part="cv"]').click();
  // Exercise native downloads from the actual editor and a JSON import in
  // a fresh browser context, not just an in-memory object roundtrip.
  for(const fmt of ["pdf","docx"]){
    await p.locator("#editor-download").click();await p.locator("#export-part").click();
    await p.locator('[data-export-format="'+fmt+'"]').click();
    await p.waitForFunction(()=>!document.querySelector("#export-submit").disabled);
    const pending=p.waitForEvent("download",{timeout:90000});
    await p.locator("#export-submit").click();await(await pending).saveAs(join(out,"cv."+fmt));
    await p.locator("#export-dialog").waitFor({state:"hidden"});
  }
  await p.locator("#editor-menu").click();const pending=p.waitForEvent("download",{timeout:30000});
  await clickSaveDraft(p);await(await pending).saveAs(join(out,"dossier.json"));
  const fresh=await browser.newPage({viewport:{width,height:900}});
  try{
    await fresh.goto(url);await fresh.locator("#load").setInputFiles(join(out,"dossier.json"));
    const imported=await waitForPersisted(fresh,v=>v?.cv.data.sectionLayouts?.person?.width==="half");
    assert.deepEqual(imported.cv.data.sectionLayouts.person,after.cv.data.sectionLayouts.person);
    assert.deepEqual(imported.cv.data.person,after.cv.data.person);
    assert.deepEqual(imported.cover,after.cover);assert.deepEqual(imported.letter,after.letter);
    assert.equal(imported.cv.portableState.layout,after.cv.portableState.layout);
  }finally{await fresh.close();}
  assert.deepEqual(errors,[]);
  await writeFile(join(out,"result.json"),JSON.stringify({width,passed:true,layout:after.cv.portableState.layout},null,2));
  console.log(JSON.stringify({width,passed:true,layout:after.cv.portableState.layout}));
}finally{await browser.close();}
