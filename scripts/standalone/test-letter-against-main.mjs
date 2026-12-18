import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {join,resolve} from "node:path";
import {fileURLToPath,pathToFileURL} from "node:url";
import {createServer} from "vite";
import tailwindcss from "@tailwindcss/vite";

const root=fileURLToPath(new URL("../../",import.meta.url));
const url=process.argv[2];
if (!url?.endsWith("/")) throw new Error("Pass the local static package URL ending in /.");
const fixture=JSON.parse(readFileSync(join(root,"tests/fixtures/import/modern-sidebar-from-23okt.json"),"utf8"));
const server=await createServer({
  root,configFile:false,resolve:{alias:{"@":join(root,"src")}},
  esbuild:{jsx:"automatic"},
  plugins:[tailwindcss(),{name:"standalone-reference",configureServer(server){
    server.middlewares.use(async (req,res,next)=>{
      if (req.url !== "/__main-cover") return next();
      res.setHeader("Content-Type","text/html");
      res.end(await server.transformIndexHtml(req.url,
        '<!doctype html><div id="root"></div><script type="module" src="/scripts/standalone/main-cover-reference.tsx"></script>'));
    });
  }}],
  server:{host:"127.0.0.1",port:18660,strictPort:true},
});
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE
  ? pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href : "playwright");
const browser=await chromium.launch(process.env.CHROMIUM_BIN?{executablePath:process.env.CHROMIUM_BIN}:{});
try {
  await server.listen();
  async function positions(page,sheet,selectors) {
    return page.locator(sheet).first().evaluate((root,selectors)=>{
      const paper=root.getBoundingClientRect(), mm=210/paper.width;
      return selectors.map(selector=>{
        const element=root.querySelector(selector);
        if (!element) throw new Error("Missing "+selector);
        const r=element.getBoundingClientRect();
        return {x:(r.x-paper.x)*mm,y:(r.y-paper.y)*mm,w:r.width*mm,text:element.textContent.trim()};
      });
    },selectors);
  }
  const report=[];
  const blocks=["recipient","date","subject"];
  for (const width of [390,1280]) {
    const project=structuredClone(fixture);
    if (width===1280) project.pageMargins={...project.pageMargins,letter:{top:59,right:30,bottom:14,left:32}};
    const ref=await browser.newPage({viewport:{width:1280,height:920}});
    const app=await browser.newPage({viewport:{width,height:920}});
    const errors=[];
    ref.on("pageerror",e=>errors.push(e.message)); app.on("pageerror",e=>errors.push(e.message));
    await ref.route("**/*",r=>r.request().url().startsWith("http://127.0.0.1:18660/")?r.continue():r.abort());
    await ref.goto("http://127.0.0.1:18660/__main-cover");
    await ref.waitForFunction(()=>window.renderReferenceLetter);
    await ref.evaluate(project=>window.renderReferenceLetter(project),project);
    await ref.locator('[data-letter-document-root][data-letter-pagination-ready="true"]').waitFor({state:"attached"});
    await app.goto(url);
    await app.locator("#load").setInputFiles({name:"fixture.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(project))});
    await app.locator('[data-letter-region="text"]').waitFor();
    const orig=await positions(ref,"[data-letter-page]",["[data-letter-text-layer]",...blocks.map(x=>`[data-letter-pdf-text="${x}"]`)]);
    const local=await positions(app,'[data-document="letter"]',["[data-letter-region]",...blocks.map(x=>`[data-letter-block="${x}"]`)]);
    const deltas=orig.map((row,i)=>["x","y","w"].map(key=>Number(Math.abs(row[key]-local[i][key]).toFixed(3))));
    for(let i=1;i<orig.length;i++) assert.equal(orig[i].text,local[i].text,blocks[i-1]);
    assert.match(await app.locator('[data-letter-block="body"]').textContent(),/Informatik/);
    assert.deepEqual(errors,[]);
    report.push({width,deltas,orig:orig.map(({x,y,w})=>[x,y,w]),local:local.map(({x,y,w})=>[x,y,w])});
    await ref.close(); await app.close();
  }
  console.log(JSON.stringify(report,null,2));
  assert(report.every(r=>r.deltas.flat().every(mm=>mm<=2)),"Letter text regions differ from Main by more than 2 mm.");
}finally{
  await browser.close();
  await server.close();
}
