import {savedDossier} from "./persisted-dossier.mjs";
import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve} from "node:path";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
const [url,prefix]=process.argv.slice(2);
if (!url?.endsWith("/")) throw Error("Pass the static package URL.");
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
try {
  for (const width of [390,1280]) {
    const page=await browser.newPage({viewport:{width,height:920}});
    const errors=[],outbound=[];
    page.on("pageerror",e=>errors.push(e.message));
    page.on("request",r=>{if(!r.url().startsWith(url)&&!/^(blob|data):/.test(r.url()))outbound.push(r.url())});
    const f=modernQaFixture();
    f.cover.font="sans";f.cover.fontScale=1.45;
    f.cv.design.font="sans";f.cv.design.bodyScale=1.1;f.cv.design.titleScale=1.15;
    f.letter.design.font="sans";f.letter.design.fontOverride="sans";f.letter.design.bodyFontSizePt=12;
    await page.goto(url);
    await page.locator("#load").setInputFiles({name:"custom.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});
    await page.waitForFunction(()=>!document.querySelector("#native-docx").disabled);
    const saved=()=>savedDossier(page);
    for (const part of ["cover","cv","letter"]) {
      const old=await saved();
      await page.locator('[data-open-part="'+part+'"]').click();
      const panel=page.locator('#editor-panel [data-editor-part="'+part+'"]');
      await panel.getByRole("tab",{name:"Gestalten"}).click();
      const font=panel.locator("#"+part+"-design-font");
      await font.selectOption("times");
      const changed=await saved();
      assert.equal(part==="cover"?changed.cover.font:changed[part].design.font,"times");
      const scale=panel.locator("#"+part+"-design-"+(part==="cover"?"fontScale":part==="cv"?"bodyScale":"bodyFontSizePt"));
      const size=part==="cover"?"125":part==="cv"?"1.2":"13";
      await scale.fill(size);await scale.press("Tab");
      const updated=await saved();
      assert.equal(part==="cover"?updated.cover.fontScale:part==="cv"?updated.cv.design.bodyScale:updated.letter.design.bodyFontSizePt,part==="cover"?1.5:Number(size));
      if(prefix) await page.screenshot({path:prefix+"-"+part+"-"+width+".png",animations:"disabled"});
      await panel.getByRole("button",{name:"Gestaltung zurücksetzen",exact:true}).click();
      await font.waitFor();
      const next=await saved();
      assert.equal(part==="cover"?next.cover.template:next[part].design.template,part==="cover"?old.cover.template:old[part].design.template);
      assert.equal(part==="cover"?next.cover.font:next[part].design.font,"freundlich");
      if(part==="cover"){
        assert.equal(next.cover.fontScale,1.2);assert.deepEqual(next.cover.layout,{});
        assert.deepEqual(next.cover.data,old.cover.data);assert.deepEqual(next.cover.customs,old.cover.customs);
      }else if(part==="cv"){
        assert.equal(next.cv.design.bodyScale,undefined);assert.equal(next.cv.design.titleScale,undefined);
        assert.deepEqual(next.cv.data.person,old.cv.data.person);
        for (const key of ["schule","erfahrung","sprachen","hobbys","staerken","referenzen"])assert.deepEqual(next.cv.data[key],old.cv.data[key]);
      }else{
        assert.equal(next.letter.design.bodyFontSizePt,undefined);assert.equal(next.letter.design.fontOverride,null);
        for (const [key,value] of Object.entries(old.letter.data))assert.deepEqual(next.letter.data[key],value);
      }
      for(const sibling of ["cover","cv","letter"].filter(x=>x!==part)){
        // A concrete CV/letter font selection explicitly synchronizes those
        // two. The subsequent reset remains scoped to the current document.
        assert.deepEqual(next[sibling],updated[sibling]);
        assert.deepEqual(next[sibling].data,old[sibling].data);
      }
      await page.locator("#editor-home").click();
      await page.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");await page.reload();
      await page.waitForFunction(()=>!document.querySelector("#native-docx").disabled);
    }
    // Reset remains exportable; images and text remain editable/native.
    if(width===1280 && prefix)for(const [ext,id] of [["pdf","#browser-pdf"],["docx","#native-docx"]]){
      const download=page.waitForEvent("download",{timeout:90000});
      await page.locator(id).evaluate(e=>e.click());await(await download).saveAs(prefix+"."+ext);
    }
    assert.deepEqual(errors,[]);assert.deepEqual(outbound,[]);
    await page.close();
  }
  console.log("PASS: individual typography, all three design resets, unchanged content/siblings, persistence and exports at 390/1280.");
} finally {await browser.close();}
