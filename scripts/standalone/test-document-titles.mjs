import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve} from "node:path";
const [url]=process.argv.slice(2);
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
try {
  for(const width of [320,390,768,1280]){
    const p=await browser.newPage({viewport:{width,height:850}});
    await p.goto(url);
    const titles={cover:"Titelblatt",cv:"Lebenslauf",letter:"Motivationsschreiben"};
    for(const [part,title] of Object.entries(titles)){
      const home=p.locator(`[data-open-part="${part}"]`);
      assert.equal(await home.getAttribute("aria-label")??(await home.innerText()).trim(),title);
      await home.click();
      await p.locator("#editor-title").waitFor({state:"visible"});
      assert.equal(await p.locator("#editor-title").textContent(),title);
      assert.equal(await p.locator("#editor-subtitle").textContent(),"Für deine Lehrstellenbewerbung");
      await p.locator("#editor-menu").click();
      assert.equal(await p.locator(`[data-editor-open="${part}"] [data-editor-menu-label]`).textContent(),title);
      await p.keyboard.press("Escape");
      await p.locator("#editor-home").click();
    }
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width);
    console.log(JSON.stringify({width,titles,subtitles:"consistent",menuLabels:"consistent",homeAccessibleLabels:"consistent"}));
    await p.close();
  }
} finally {await browser.close()}
