import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve} from "node:path";
import {citrusQaFixture} from "./citrus-qa-fixture.mjs";

const [url,output,variant="brief",photoMode]=process.argv.slice(2);
if (!url?.endsWith("/") || !output) throw Error("Pass the local standalone URL and a result prefix.");
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE
  ? pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href : "playwright");
const browser=await chromium.launch(process.env.CHROMIUM_BIN ? {executablePath:process.env.CHROMIUM_BIN} : {});
const fixture=citrusQaFixture();
const templateName=({serioes:"Seriös",human:"Human",brief:"Brief",warm2:"Warm 2",warm3:"Warm 3",horizon:"Horizon",orbit:"Orbit",diagonal:"Diagonal",violetPulse:"Violet Pulse",ribbon:"Ribbon",cove:"Cove",sunrise:"Sunrise",ledger:"Ledger",prism:"Prism",gallery:"Gallery",edge:"Edge",colorful:"Petrol",studio3:"Studio 3",studio2:"Studio 2",forestFlow:"Forest Flow",aurora:"Aurora",monoLuxe:"Mono Luxe",glow:"Glow",terracotta:"Kolumne",neon:"Neon",verlauf:"Verlauf",verlauf2:"Verlauf 2",verlauf3:"Verlauf 3",klassisch:"Editorial",freundlich:"Warm",edel:"Edel",edelDark:"Edel Dark",blockig:"Blockig",welle:"Horizont",pastell:"Rahmen",sonne:"Sonne",studio:"Studio"})[variant];
const profession=templateName+" Titelblatt Test";
fixture.cover.template=variant;
if (variant==="freundlich" && process.env.CV_WARM_CABIN==="1") fixture.cover.font="freundlich";
if (variant==="pastell" && process.env.CV_PASTELL_TIMES==="1") fixture.cover.font="times";
if (variant==="welle" && process.env.CV_WELLE_TIMES==="1") fixture.cover.font="times";
if (["edel","edelDark"].includes(variant) && process.env.CV_EDEL_TIMES==="1") fixture.cover.font="times";
if (variant==="klassisch" && process.env.CV_EDITORIAL_TIMES==="1") fixture.cover.font="times";
fixture.cover.data.beruf=profession;
if (photoMode==="photo") {
  assert.match(fixture.cv.data.person.foto, /^data:image\//);
  fixture.cover.data.foto=fixture.cv.data.person.foto;
}
try {
  for (const width of [390,1280]) {
    const p=await browser.newPage({viewport:{width,height:920}});
    const errors=[],outbound=[];
    p.on("pageerror",e=>errors.push(e.message));
    if (process.env.CV_DIAGNOSTIC) p.on("console",m=>console.log(m.type(),m.text()));
    p.on("request",r=>{if(!r.url().startsWith(url)&&!/^(blob|data):/.test(r.url())) outbound.push(r.url());});
    await p.goto(url);
    await p.locator("#load").setInputFiles({name:variant+".json",mimeType:"application/json",
      buffer:Buffer.from(JSON.stringify(fixture))});
    const sheet=p.locator(`#preview [data-document="cover"][data-template="${variant}"]`);
    await sheet.getByText(profession,{exact:true}).waitFor();
    await p.locator('[data-open-part="cover"]').click();
    const template=p.getByRole("tab",{name:"Gestalten"});
    await template.click();
    const choices=p.locator("#cover-template-options");
    const brief=choices.getByRole("button",{name:templateName,exact:true});
    if (variant==="warm3") {
      assert.equal(await brief.count(),0,"Legacy Warm 3 must remain hidden");
      assert.equal(await choices.getByRole("button",{name:"Warm 2",exact:true}).count(),1);
      for(const name of ["Warm 4","Warm 5"]) assert.equal(await choices.getByRole("button",{name,exact:true}).count(),0);
    } else {
    assert.equal(await brief.getAttribute("aria-pressed"),"true");
    await choices.getByRole("button",{name:"Citrus",exact:true}).click();
    await p.locator('#preview [data-document="cover"][data-template="citrus"]').waitFor();
    await brief.click();
    }
    await sheet.getByText(profession,{exact:true}).waitFor();
    const render=p.locator('.editor-preview [data-document="cover"]');
    assert.equal(await render.evaluate(el=>getComputedStyle(el).backgroundColor),({human:"rgb(253, 246, 240)",warm2:"rgb(255, 250, 242)",warm3:"rgb(251, 247, 239)",horizon:"rgb(246, 249, 255)",orbit:"rgb(247, 248, 252)",diagonal:"rgb(248, 250, 252)",violetPulse:"rgb(250, 247, 255)",ribbon:"rgb(250, 251, 247)",cove:"rgb(255, 248, 245)",sunrise:"rgb(255, 248, 242)",ledger:"rgb(247, 244, 238)",prism:"rgb(245, 247, 252)",gallery:"rgb(251, 247, 242)",edge:"rgb(247, 247, 244)",colorful:"rgb(245, 248, 246)",studio3:"rgb(247, 251, 250)",studio2:"rgb(251, 251, 248)",forestFlow:"rgb(245, 248, 244)",monoLuxe:"rgb(248, 246, 241)",glow:"rgb(247, 249, 255)",terracotta:"rgb(253, 250, 246)",neon:"rgb(13, 11, 43)",verlauf2:"rgb(245, 249, 255)",verlauf3:"rgb(255, 248, 245)",klassisch:"rgb(245, 239, 228)",freundlich:"rgb(255, 249, 239)",edel:"rgb(252, 251, 248)",edelDark:"rgb(23, 23, 22)",blockig:"rgb(244, 244, 242)",welle:"rgb(251, 248, 244)",pastell:"rgb(251, 250, 248)",sonne:"rgb(51, 51, 51)"})[variant] ?? "rgb(255, 255, 255)");
    assert.equal(await render.locator('[data-cover-surface="citrus-card"]').count(),0);
    const photo=render.locator('[data-cover-block="foto"]');
    if (photoMode==="photo") {
      assert.ok(await photo.getByRole("img",{name:"Bewerbungsfoto"}).evaluate(img=>img.complete&&img.naturalWidth>0));
      if (["horizon","diagonal","violetPulse","ribbon","cove","sunrise","ledger","prism","studio3","studio2","forestFlow"].includes(variant)) assert.notEqual(await photo.evaluate(el=>getComputedStyle(el).boxShadow),"none");
    } else if (["orbit","diagonal"].includes(variant)) {
      assert.equal(await photo.count(),0);
    } else if (!["warm2","horizon","sonne"].includes(variant)) {
      assert.equal(await photo.evaluate(el=>getComputedStyle(el).borderTopStyle),"solid");
    }
    if (variant==="brief") {
      assert.equal(await render.locator('[data-cover-block="trenner"]').count(),0);
    } else if (variant==="human") {
      for (const id of ["decor-organic-top","decor-organic-bottom"]) {
        const shape=render.locator(`[data-cover-block="${id}"]`);
        assert.equal(await shape.evaluate(el=>getComputedStyle(el).backgroundColor),"rgb(231, 211, 196)");
        assert.equal(await shape.evaluate(el=>getComputedStyle(el).borderTopLeftRadius),"9999px");
      }
    } else if (variant==="diagonal") {
      assert.equal(await render.locator('[data-cover-block^="decor-diagonal"] path').count(),2);
    } else if (variant==="sunrise") {
      assert.ok(await render.locator('[data-cover-surface="sunrise"]').evaluate(async el=>{await el.decode();return el.naturalWidth>0;}));
    } else if (variant==="prism") {
      assert.ok(await render.locator('[data-cover-surface="prism"]').evaluate(async el=>{await el.decode();return el.naturalWidth>0;}));
    } else if (variant==="colorful") {
      assert.match(await render.locator('[data-cover-surface="colorful"]').evaluate(el=>getComputedStyle(el).backgroundImage),/^linear-gradient/);
    } else if (["studio3","studio2"].includes(variant)) {
      assert.ok(await render.locator(`[data-cover-surface="${variant}"]`).evaluate(async el=>{await el.decode();return el.naturalWidth>0;}));
    } else if (variant==="edge") {
      assert.ok(await render.locator('[data-cover-surface="edge"]').evaluate(async el=>{await el.decode();return el.naturalWidth>0;}));
    } else if (["verlauf2","verlauf3"].includes(variant)) {
      assert.ok(await render.locator(`[data-cover-surface="${variant}"]`).evaluate(async el=>{await el.decode();return el.naturalWidth>0;}));
      if (photoMode==="none") assert.equal(await photo.textContent(),"LM");
    } else if (variant==="verlauf") {
      const surface=render.locator('[data-cover-surface="verlauf"]');
      assert.match(await surface.evaluate(el=>getComputedStyle(el).backgroundImage),/^linear-gradient\(160deg/);
      assert.equal(await render.locator('[data-cover-block="lehrbeginn"] span').first().evaluate(el=>getComputedStyle(el).backgroundColor),"rgb(255, 255, 255)");
      assert.equal(await render.locator('[data-cover-block^="decor-soft-circle-"]').count(),2);
      if (photoMode==="none") assert.equal(await photo.textContent(),"LM");
    } else if (variant==="neon") {
      assert.equal(await render.locator('[data-cover-block="trenner"]').count(),0);
      const gradients=render.locator('img[data-cover-paint="neon-gradient"]');
      assert.equal(await gradients.count(),3);
      await gradients.evaluateAll(images=>Promise.all(images.map(image=>image.decode())));
      assert.equal(await render.locator('[data-cover-paint="neon-photo-ring"]').count(),photoMode==="photo" ? 1 : 0);
      if (photoMode==="none") assert.equal(await photo.textContent(),"LM");
    } else if (variant==="terracotta") {
      const column=render.locator('[data-cover-block="decor-side-column"]');
      const edge=render.locator('[data-cover-block="decor-column-edge"]');
      assert.equal(await column.evaluate(el=>getComputedStyle(el).backgroundColor),"rgb(140, 63, 40)");
      assert.equal(await edge.evaluate(el=>getComputedStyle(el).backgroundColor),"rgb(224, 191, 163)");
      assert.equal(await photo.evaluate(el=>getComputedStyle(el).borderTopLeftRadius),"9999px");
      if (photoMode==="none") assert.equal(await photo.textContent(),"LM");
    } else if (variant==="glow") {
      assert.match(await render.locator('[data-cover-surface="glow"] > div').first().evaluate(el=>getComputedStyle(el).backgroundImage),/^linear-gradient\(100deg/);
    } else if (variant==="monoLuxe") {
      const fields=render.locator('[data-cover-surface="monoLuxe"] > div');
      assert.equal(await fields.count(),2);
      assert.equal(await fields.first().evaluate(el=>getComputedStyle(el).backgroundColor),"rgb(23, 23, 23)");
    } else if (variant==="aurora") {
      const hero=render.locator('[data-cover-surface="aurora"] > div');
      assert.match(await hero.evaluate(el=>getComputedStyle(el).backgroundImage),/^linear-gradient\(115deg/);
      assert.equal(await render.locator('[data-cover-block="decor-bottom-band"]').count(),1);
    } else if (variant==="forestFlow") {
      const fields=render.locator('[data-cover-surface="forestFlow"] > div');
      assert.equal(await fields.count(),3);
      assert.equal(await fields.first().evaluate(el=>getComputedStyle(el).backgroundColor),"rgb(31, 77, 67)");
    } else if (variant==="gallery") {
      const fields=render.locator('[data-cover-surface="gallery"] > div');
      assert.equal(await fields.count(),2);
      assert.equal(await fields.first().evaluate(el=>getComputedStyle(el).backgroundColor),"rgb(75, 47, 64)");
    } else if (variant==="ledger") {
      const field=render.locator('[data-cover-surface="ledger"]');
      assert.equal(await field.locator(":scope > div").count(),2);
      assert.equal(await field.locator(":scope > div").first().evaluate(el=>getComputedStyle(el).backgroundColor),"rgb(31, 41, 51)");
    } else if (variant==="cove") {
      const masthead=render.locator('[data-cover-surface="cove"]');
      assert.equal(await masthead.evaluate(el=>getComputedStyle(el).backgroundColor),"rgb(90, 36, 79)");
      assert.equal(await masthead.locator("div").evaluate(el=>getComputedStyle(el).backgroundColor),"rgb(227, 109, 90)");
    } else if (variant==="ribbon") {
      const rail=render.locator('[data-cover-surface="ribbon"]');
      assert.equal(await rail.evaluate(el=>getComputedStyle(el).backgroundColor),"rgb(23, 77, 63)");
      assert.equal(await rail.locator("div").evaluate(el=>getComputedStyle(el).backgroundColor),"rgb(213, 161, 61)");
    } else if (variant==="violetPulse") {
      assert.ok(await render.locator('[data-cover-surface="violetPulse"]').evaluate(async el=>{await el.decode();return el.naturalWidth>0;}));
    } else if (variant==="orbit") {
      assert.equal(await render.locator('[data-cover-surface="orbit"]').evaluate(el=>getComputedStyle(el).backgroundColor),"rgb(36, 32, 79)");
    } else if (variant==="horizon") {
      const canopy=render.locator('[data-cover-surface="horizon"]');
      assert.ok(await canopy.evaluate(async el=>{await el.decode();return el.naturalWidth>0;}));
      assert.equal(await render.locator('[data-cover-block="lehrbeginn"] span').first().evaluate(el=>getComputedStyle(el).borderTopLeftRadius),"9999px");
    } else if (variant==="freundlich") {
      assert.equal(await render.locator('[data-cover-block="decor-top-field"]').count(),1);
      assert.equal(await render.locator('[data-cover-block="decor-large-circle"]').count(),1);
    } else if (variant==="studio") {
      assert.equal(await render.locator('[data-cover-block="decor-side-column"]').count(),1);
      assert.equal(await render.locator('[data-cover-block="decor-name-band"]').count(),1);
    } else if (variant==="sonne") {
      assert.equal(await render.locator('[data-cover-block="decor-top-field"]').evaluate(el=>getComputedStyle(el).backgroundColor),"rgb(251, 191, 36)");
      assert.equal(await render.locator('[data-cover-block="decor-photo-circle"]').count(),1);
    } else if (variant==="pastell") {
      assert.equal(await render.locator('[data-cover-surface="pastell"] > div').count(),4);
    } else if (variant==="welle") {
      assert.equal(await render.locator('[data-cover-block="decor-bottom-field"]').count(),1);
      assert.equal(await render.locator('[data-cover-block="decor-horizon-rule"]').count(),1);
    } else if (variant==="blockig") {
      assert.equal(await render.locator('[data-cover-block="decor-top-block"]').evaluate(el=>getComputedStyle(el).backgroundColor),"rgb(31, 41, 55)");
      assert.equal(await render.locator('[data-cover-block="decor-accent-band"]').evaluate(el=>getComputedStyle(el).backgroundColor),"rgb(249, 115, 22)");
    } else if (["edel","edelDark"].includes(variant)) {
      assert.equal(await render.locator(`[data-cover-surface="${variant}"] > div`).count(),2);
    } else if (variant==="klassisch") {
      assert.equal(await render.locator('[data-cover-surface="klassisch"]').evaluate(el=>getComputedStyle(el).borderTopStyle),"solid");
    } else if (["warm2","warm3"].includes(variant)) {
      const surface=render.locator(`[data-cover-surface="${variant}"]`);
      assert.equal(await surface.locator("[data-fresh-cover-field]").count(),2);
    } else {
      assert.equal(await render.locator('[data-cover-block="decor-top-band"]').evaluate(el=>getComputedStyle(el).backgroundColor),"rgb(30, 58, 95)");
      assert.equal(await render.locator('[data-cover-block="decor-bottom-band"]').count(),1);
    }
    await template.evaluate(el=>el.blur());
    await p.locator("#editor-form-toggle").click();
    await render.screenshot({path:`${output}-${width}.png`,animations:"disabled"});
    if (width===1280) {
      for(const [ext,name] of [["pdf","PDF herunterladen"],["docx","DOCX herunterladen"]]) {
        await p.locator("#editor-download").click();
        const dialog=p.getByRole("dialog");
        await dialog.getByRole("radio",{name:ext==="pdf"?/PDF/:/DOCX/}).click();
        const [download]=await Promise.all([p.waitForEvent("download",{timeout:20000}).catch(async error=>{
          console.error(await dialog.innerText());throw error;
        }),dialog.getByRole("button",{name,exact:true}).click()]);
        await download.saveAs(`${output}.${ext}`);
      }
      await p.pdf({path:`${output}-print.pdf`,printBackground:true,preferCSSPageSize:true});
    }
    assert.deepEqual(errors,[]);
    assert.deepEqual(outbound,[]);
    await p.close();
  }
  console.log(`PASS: ${templateName} title page import, ${variant==="warm3" ? "hidden legacy choice" : "switching"}, live preview, PDF and editable DOCX.`);
} finally {await browser.close();}
