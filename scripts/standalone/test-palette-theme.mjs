import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve,join} from "node:path";
import {mkdir,writeFile} from "node:fs/promises";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
import {savedDossier} from "./persisted-dossier.mjs";
const [url,out]=process.argv.slice(2);
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
try{
 if(out)await mkdir(out,{recursive:true});
 for(const width of [320,390,768,1280]){
  const p=await browser.newPage({viewport:{width,height:850},hasTouch:width<768});
  const errors=[];p.on("pageerror",e=>errors.push(e.message));p.on("console",m=>{if(m.type()==="error")errors.push(m.text())});
  const f=modernQaFixture();
  f.cover.colors.modern.coverInk="#123456";f.cover.colors.modern.coverPaper="#edf2f7";
  f.cv.design.colors.cvMuted="#556677";
  await p.goto(url);await p.locator("#load").setInputFiles({name:"palette.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});
  await p.waitForFunction(()=>!document.querySelector("#native-docx").disabled);
  if(width===1280){
    const matrix=await p.evaluate(async()=>{
      const m=await import(new URL("./native-docx.mjs",location.href).href);
      const {createBlankModernProject}=await import(new URL("./project.mjs",location.href).href);
      const projects=[];
      for(const {id} of m.standaloneTemplateChoices){
        const d=createBlankModernProject();d.cover.template=id;d.cv.design.template=id;d.letter.design.template=id;
        for(const part of ["cover","cv","letter"]){
          const row=m.standalonePaletteModel(d,part);
          if(!row.slots.length||row.palettes.length!==(part==="letter"&&id==="brief"?0:12))throw Error(id+" "+part);
          for(const x of row.palettes)for(const slot of row.slots)if(!/^#[0-9a-f]{6}$/i.test(x.colors[slot.key]))throw Error(id+" "+part+" "+slot.key);
          projects.push([id,part]);
        }
      }
      return projects.length;
    });
    assert.equal(matrix,114);console.log(JSON.stringify({paletteDefinitionCases:matrix}));
  }
  await p.locator('[data-open-part="cover"]').click();
  const select=async part=>{await p.locator("#editor-menu").click();await p.locator(`[data-editor-open="${part}"]`).click();};
  for(const part of ["cover","cv","letter"]){
    if(part!=="cover")await select(part);
    await p.locator(`#${part}-tab-design`).click();
    const box=p.locator(`#${part}-palette`);
    await box.waitFor();
    assert.equal(await box.locator(".palette-preset").count(),12);
    const before=await savedDossier(p);
    const scroll=p.locator("[data-editor-form-scroll]"),preset=box.getByRole("button",{name:"Farbset Türkis"});
    await preset.scrollIntoViewIfNeeded();const initial=await scroll.evaluate(e=>e.scrollTop);
    const expected=await p.evaluate(async part=>{
      const m=await import(new URL("./native-docx.mjs",location.href).href);
      const {openDossierStore}=await import(new URL("./local-dossiers.mjs",location.href).href);
      const store=await openDossierStore("cvcc-standalone:v1:"+new URL("./",location.href).pathname);
      try{return m.standalonePaletteModel((await store.readActive()).project,part).palettes.find(x=>x.name==="Türkis").colors;}finally{store.close();}
    },part);
    await preset.click();await p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");
    assert.equal(await preset.getAttribute("aria-pressed"),"true");
    assert.equal(await scroll.evaluate(e=>e.scrollTop),initial);
    const after=await savedDossier(p);
    const palette=part==="cover"?after.cover.colors.modern:after[part].design.colors;
    for(const [k,v] of Object.entries(expected))assert.equal(palette[k],v);
    for(const other of ["cover","cv","letter"].filter(x=>x!==part))assert.deepEqual(after[other],before[other]);
    assert.deepEqual(after[part].data,before[part].data);
    if(part==="cover"){assert.equal(palette.coverInk,"#123456");assert.equal(palette.coverPaper,"#edf2f7");}
    if(part==="cv")assert.equal(palette.cvMuted,"#556677");
    if(out&&part==="cover"){
      await box.scrollIntoViewIfNeeded();await p.screenshot({path:join(out,`palette-${width}.png`),animations:"disabled"});
      if(width===1280){
        await writeFile(join(out,"palette-dossier.json"),JSON.stringify(after));
        for(const format of ["pdf","docx"]){
          await p.locator("#editor-download").click();await p.locator("#export-part").click();
          await p.locator(`[data-export-format="${format}"]`).click();
          const dl=p.waitForEvent("download",{timeout:90000});await p.locator("#export-submit").click();
          await (await dl).saveAs(join(out,"palette-cover."+format));await p.locator("#export-dialog").waitFor({state:"hidden"});
        }
      }
    }
    await box.locator("button.palette-reset").click();await p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");
    assert.equal(await box.getByRole("button",{name:"Farbset Original"}).getAttribute("aria-pressed"),"true");
    const reset=await savedDossier(p);
    if(part==="cover"){assert.equal(reset.cover.colors.modern.coverInk,"#123456");assert.equal(reset.cover.colors.modern.coverPaper,"#edf2f7");}
    if(part==="cv")assert.equal(reset.cv.design.colors.cvMuted,"#556677");
  }
  if(width<1024){
    assert.equal(await p.locator("#home-theme").isVisible(),false);
    await p.locator("#editor-menu").click();assert.equal(await p.locator("#editor-theme-menu").isVisible(),true);
    await p.locator("#editor-theme-menu").click();assert.equal(await p.locator("html").getAttribute("data-home-theme"),"grey");
    await p.locator("#editor-theme-menu").click();assert.equal(await p.locator("html").getAttribute("data-home-theme"),"dark");
    await p.locator("#editor-theme-menu").click();assert.equal(await p.locator("html").getAttribute("data-home-theme"),"light");
    await p.keyboard.press("Escape");
  }else{
    assert.equal(await p.locator("#home-theme").isVisible(),true);
    await p.locator("#home-theme").click();assert.equal(await p.locator("html").getAttribute("data-home-theme"),"grey");
    await p.locator("#editor-menu").click();assert.equal(await p.locator("#editor-theme-menu").isVisible(),false);await p.keyboard.press("Escape");
  }
  assert.equal(await p.locator("#editor-home").isVisible(),true);
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width);
  if(out)await p.screenshot({path:join(out,`toolbar-${width}.png`),animations:"disabled"});
  await p.reload();await p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");
  assert.equal(await p.locator("html").getAttribute("data-home-theme"),width<1024?"light":"grey");
  await p.locator("#editor-home").click();assert.equal(await p.locator("#home-theme").isVisible(),true);
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({width,allThreePalettes:12,independent:true,customColorsPreserved:true,reset:true,themeMenu:width<1024,homeAccessible:true,noScrollJump:true,persistence:true}));
  await p.close();
 }
}finally{await browser.close()}
