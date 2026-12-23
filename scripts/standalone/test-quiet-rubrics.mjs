/** Verify the user-facing heading contract, not decorative page side rails. */
import assert from "node:assert/strict";
import {readdir,readFile} from "node:fs/promises";
import {join,resolve} from "node:path";
import {pathToFileURL} from "node:url";
const [url,fixtureRoot]=process.argv.slice(2);
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
const dirs=(await readdir(fixtureRoot,{withFileTypes:true})).filter(x=>x.isDirectory()).map(x=>x.name);
assert.equal(dirs.length,38);
let i=0,checked=0;
try {
  await Promise.all(Array.from({length:2},async()=>{
    while(i<dirs.length){
      const id=dirs[i++],fixture=await readFile(join(fixtureRoot,id,"fixture.json"));
      const p=await browser.newPage({viewport:{width:1280,height:900}});
      try {
        await p.goto(url);
        await p.locator("#load").setInputFiles({name:"fixture.json",mimeType:"application/json",buffer:fixture});
        await p.waitForFunction(()=>!document.querySelector("#native-docx").disabled &&
          document.querySelectorAll('#preview [data-document="cv"] .paper-rubric .paper-label').length>=5);
        const bars=await p.locator('#preview [data-document="cv"] .paper-rubric .paper-label').evaluateAll(rows=>rows.map(h=>({
          text:h.textContent,
          border:parseFloat(getComputedStyle(h).borderLeftWidth),
        })).filter(r=>r.border>0 || /^\s*\|/.test(r.text)));
        assert.deepEqual(bars,[],id);
        checked++;
      }finally{await p.close()}
    }
  }));
  assert.equal(checked,38);
  console.log("All 38 template previews: no leading vertical rubric bar.");
}finally{await browser.close()}
