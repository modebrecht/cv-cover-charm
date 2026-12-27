import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve,join} from "node:path";
import {mkdir,writeFile} from "node:fs/promises";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
import {savedDossier} from "./persisted-dossier.mjs";
const [url,out]=process.argv.slice(2);
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
const saved=p=>p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");
const field={cover:"#cover-vorname",cv:"#cv-person-vorname",letter:"#letter-absenderName"};
const expected={cover:"Lea",cv:"Lea",letter:"Lea Müller"};
const sentinel={cover:"Mira",cv:"Mira",letter:"Mira Muster"};
const names={cover:"Titelblatt",cv:"Lebenslauf",letter:"Motivationsschreiben"};
async function show(p,part){
  if(await p.locator("#editor-menu").isVisible()){
    await p.locator("#editor-menu").click();await p.locator(`[data-editor-open="${part}"]`).click();
  }else await p.locator(`[data-open-part="${part}"]`).click();
}
async function confirm(p,mode,part){
  const scroll=await p.locator("[data-editor-form-scroll]").evaluate(e=>e.scrollTop);
  await p.locator("#editor-menu").click();
  const clear=p.locator("#editor-clear");
  assert.match(await clear.innerText(),/Inhalt leeren/);
  assert.equal(await clear.getAttribute("title"),names[part]+" leeren");
  const ink=await clear.evaluate(e=>getComputedStyle(e).color);assert.equal(ink,"rgb(185, 28, 28)");
  await p.locator(mode==="demo"?"#editor-demo":"#editor-clear").click();
  assert.equal(await p.locator("[data-editor-form-scroll]").evaluate(e=>e.scrollTop),scroll);
  await p.locator("#editor-content-confirm").waitFor();
  assert.match(await p.locator("#editor-content-question").textContent(),new RegExp(names[part]));
  assert.equal(await p.locator("dialog[open]").count(),0);
  const bg=await p.locator("#editor-content-apply").evaluate(e=>getComputedStyle(e).backgroundColor);assert.ok(bg!=="rgb(255, 255, 255)"&&bg!=="rgba(0, 0, 0, 0)");
  assert.ok(await p.locator("#editor-content-confirm").evaluate(e=>{const r=e.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight;}));
}
async function restore(p,label,part,value){
  await p.locator("#editor-history summary").click();const b=p.locator("#history-entries [data-history-version]").first();
  await b.waitFor();assert.match(await b.textContent(),label);await b.click();await saved(p);
  await p.waitForFunction(([sel,v])=>document.querySelector(sel)?.value===v,[field[part],value]);
}
try{
 if(out)await mkdir(out,{recursive:true});
 for(const width of process.env.QA_WIDTH?[Number(process.env.QA_WIDTH)]:[320,390,768,1280]){
  const p=await browser.newPage({viewport:{width,height:850},hasTouch:width<768});
  const errors=[];p.on("pageerror",e=>errors.push(e.message));
  const f=modernQaFixture();
  f.cover.data.foto=f.cv.data.person.foto;f.letter.data.images=[{id:"qa-image",src:f.cv.data.person.foto,side:"right",topMm:100,widthMm:30,gapMm:4}];
  f.cover.data.vorname=sentinel.cover;f.cv.data.person.vorname=sentinel.cv;f.letter.data.absenderName=sentinel.letter;
  f.cover.fontScale=1.4;f.cv.design.titleScale=1.05;f.letter.design.bodyFontSizePt=13.5;
  await p.goto(url);await p.locator("#load").setInputFiles({name:"content.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});
  await p.waitForFunction(()=>!document.querySelector("#native-docx").disabled);
  for(const part of Object.keys(field)){
    await show(p,part);await saved(p);
    const before=await savedDossier(p);
    await confirm(p,"demo",part);await p.locator("#editor-content-cancel").click();assert.deepEqual(await savedDossier(p),before);
    await p.keyboard.press("Escape");
    await confirm(p,"demo",part);
    if(out&&part==="cover")await p.screenshot({path:join(out,"demo-"+width+".png"),animations:"disabled"});
    await p.locator("#editor-content-apply").click();await p.waitForFunction(([sel,v])=>document.querySelector(sel)?.value===v,[field[part],expected[part]]);await saved(p);
    const demo=await savedDossier(p);
    for(const other of Object.keys(field).filter(x=>x!==part))assert.deepEqual(demo[other],before[other]);
    for(const key of Object.keys(before[part]).filter(k=>k!=="data"))assert.deepEqual(demo[part][key],before[part][key]);
    if(part==="cover")assert.equal(demo.cover.data.foto,before.cover.data.foto);
    if(part==="cv"){assert.equal(demo.cv.data.person.foto,before.cv.data.person.foto);assert.equal(demo.cv.data.schule[0].titel,"Sekundarschule, Sek E");}
    if(part==="letter"){assert.deepEqual(demo.letter.data.images,before.letter.data.images);assert.match(demo.letter.data.text,/Python-Skript testen/);assert.match(await p.locator(".letter-rich-input").innerText(),/Guten Tag Herr Weber/);}
    await restore(p,/Vor Beispieldaten/,part,sentinel[part]);
    assert.deepEqual((await savedDossier(p))[part],before[part]);
    await confirm(p,"clear",part);await p.locator("#editor-content-apply").click();
    await p.waitForFunction(sel=>document.querySelector(sel)?.value==="",field[part]);await saved(p);
    const cleared=await savedDossier(p);
    for(const other of Object.keys(field).filter(x=>x!==part))assert.deepEqual(cleared[other],before[other]);
    for(const key of Object.keys(before[part]).filter(k=>k!=="data"))assert.deepEqual(cleared[part][key],before[part][key]);
    if(part==="cover")assert.equal(cleared.cover.data.foto,before.cover.data.foto);
    if(part==="cv"){assert.equal(cleared.cv.data.person.foto,before.cv.data.person.foto);assert.deepEqual(cleared.cv.data.schule,[]);}
    if(part==="letter"){assert.deepEqual(cleared.letter.data.images,before.letter.data.images);assert.equal(cleared.letter.data.text,"");}
    await p.reload();await saved(p);await p.locator("#editor-menu").waitFor();
    await restore(p,/Vor dem Leeren/,part,sentinel[part]);
    assert.deepEqual((await savedDossier(p))[part],before[part]);
  }
  if(out&&width===1280){
    for(const part of Object.keys(field)){
      await show(p,part);await confirm(p,"demo",part);await p.locator("#editor-content-apply").click();
      await p.waitForFunction(([sel,v])=>document.querySelector(sel)?.value===v,[field[part],expected[part]]);await saved(p);
    }
    await p.waitForFunction(()=>!document.querySelector("#native-docx").disabled);
    await writeFile(join(out,"demo-dossier.json"),JSON.stringify(await savedDossier(p)));
    for(const format of ["pdf","docx"]){
      await p.locator("#editor-download").click();await p.locator("#export-all").click();
      await p.locator(`[data-export-format="${format}"]`).click();
      const dl=p.waitForEvent("download",{timeout:90000});await p.locator("#export-submit").click();
      await (await dl).saveAs(join(out,"demo-dossier."+format));await p.locator("#export-dialog").waitFor({state:"hidden"});
    }
  }
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({width,allThree:true,demo:true,clear:true,cancel:true,restoreAfterReload:true,designPreserved:true,mediaPreserved:true,siblingsPreserved:true,noModal:true}));
  await p.close();
 }
 const q=await browser.newPage();await q.goto(url);
 const guard=await q.evaluate(async()=>{
   const {openDossierStore,newDossierId}=await import(new URL("./local-dossiers.mjs",location.href).href);
   const {createBlankModernProject}=await import(new URL("./project.mjs",location.href).href);
   const store=await openDossierStore("content-replacement-guard-"+Date.now());
   const id=newDossierId(),old=createBlankModernProject();
   old.letter.data.text="A".repeat(1024*1024+100);
   try{
     const rev=await store.save(id,old,0);const next=structuredClone(old);next.letter.data.text="";
     let refused=false;
     try{await store.save(id,next,rev,{historyReason:"Vor dem Leeren",requireHistoryPart:"letter"});}catch(e){refused=e.message.includes("nicht im Verlauf gesichert");}
     const retained=await store.read(id);return {refused,unchanged:retained.revision===rev&&retained.project.letter.data.text===old.letter.data.text};
   }finally{store.close();}
 });
 assert.deepEqual(guard,{refused:true,unchanged:true});console.log(JSON.stringify({oversizeHistoryGuard:guard}));
 await q.close();
}finally{await browser.close()}
