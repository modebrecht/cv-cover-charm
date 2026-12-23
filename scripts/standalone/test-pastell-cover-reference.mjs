import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve} from "node:path";
import {citrusQaFixture} from "./citrus-qa-fixture.mjs";

const [mainUrl,staticUrl,prefix,mode="photo"]=process.argv.slice(2);
if (!mainUrl || !staticUrl || !prefix) throw Error("Pass the Main QA reference URL, static package URL and output prefix.");
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE
  ? pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href : "playwright");
const browser=await chromium.launch(process.env.CHROMIUM_BIN?{executablePath:process.env.CHROMIUM_BIN}:{});
const fixture=citrusQaFixture();
fixture.cover.template="pastell";
if(process.env.CV_PASTELL_TIMES==="1") fixture.cover.font="times";
fixture.cover.data.beruf="Rahmen Titelblatt Test";
fixture.cover.data.foto=mode==="photo" ? fixture.cv.data.person.foto : "";
const fields=["foto","beruf","name","kontakt","beilagen","eyebrow","lehrbeginn","ortDatum"];
async function snapshot(sheet,key){
  return await sheet.evaluate((root,{key,fields})=>{
    const page=root.getBoundingClientRect();
    return Object.fromEntries(fields.map(id=>{
      const el=root.querySelector(`[${key}="${id}"]`);
      if(!el) return [id,null];
      const r=el.getBoundingClientRect();
      return [id,[(r.x-page.x)*210/page.width,(r.y-page.y)*210/page.width,r.width*210/page.width]];
    }));
  },{key,fields});
}
try {
  for(const width of [390,1280]){
    const reference=await browser.newPage({viewport:{width,height:920}}),app=await browser.newPage({viewport:{width,height:920}});
    const errors=[];
    for(const p of [reference,app]) p.on("pageerror",e=>errors.push(e.message));
    await reference.goto(mainUrl);
    await reference.waitForFunction(()=>typeof window.renderReferenceCover==="function");
    await reference.evaluate(cover=>window.renderReferenceCover(cover),fixture.cover);
    const original=reference.locator('[data-dossier-document="cover"]');
    await original.locator('[data-block-id="name"]').waitFor();
    await reference.evaluate(()=>document.fonts.ready);
    if(staticUrl==="reference-only") {
      await original.screenshot({path:prefix+"-main-"+width+"-sheet.png",animations:"disabled"});
      console.log(JSON.stringify({width,main:await snapshot(original,"data-block-id")}));
      await reference.close();await app.close();continue;
    }
    await app.goto(staticUrl);
    await app.locator("#load").setInputFiles({name:"fixture.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(fixture))});
    await app.locator('#preview [data-document="cover"][data-template="pastell"]').waitFor();
    await app.locator('[data-open-part="cover"]').click();
    await app.locator("#editor-form-toggle").click();
    const converted=app.locator('.editor-preview [data-document="cover"]');
    await converted.locator('[data-cover-block="name"]').waitFor();
    await app.evaluate(()=>document.fonts.ready);
    const rails=converted.locator('[data-cover-surface="pastell"] > div');
    assert.equal(await rails.count(),4);
    const geometry=await rails.evaluateAll(nodes=>nodes.map(el=>{
      const sheet=el.parentElement.getBoundingClientRect(), r=el.getBoundingClientRect();
      return {rect:[r.x-sheet.x,r.y-sheet.y,r.width,r.height].map(v=>v*210/sheet.width),ink:getComputedStyle(el).backgroundColor};
    }));
    const expected=[[14,14,182,.65],[14,282.35,182,.65],[14,14.65,.65,267.7],[195.35,14.65,.65,267.7]];
    for (let i=0;i<4;i++){
      assert.equal(geometry[i].ink,"rgb(74, 78, 105)");
      assert.ok(geometry[i].rect.every((n,j)=>Math.abs(n-expected[i][j])<.1),JSON.stringify(geometry));
    }
    const sizes={width,main:await snapshot(original,"data-block-id"),standalone:await snapshot(converted,"data-cover-block")};
    await original.screenshot({path:prefix+"-main-"+width+"-sheet.png",animations:"disabled"});
    await converted.screenshot({path:prefix+"-standalone-"+width+"-sheet.png",animations:"disabled"});
    console.log(JSON.stringify(sizes));
    assert.deepEqual(errors,[]);
    assert(fields.every(id=>sizes.main[id]&&sizes.standalone[id]),"Missing anchor");
    await reference.close();await app.close();
  }
}finally{await browser.close();}
