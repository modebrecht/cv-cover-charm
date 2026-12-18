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
  const reference=await browser.newPage({viewport:{width:1280,height:920}});
  reference.on("pageerror",e=>console.error("Main reference:",e.message));
  await reference.goto("http://127.0.0.1:18660/__main-cover");
  await reference.waitForFunction(()=>window.renderReferenceCover);
  await reference.evaluate(cover=>window.renderReferenceCover(cover),fixture.cover);
  await reference.locator('[data-block-id="name"]').waitFor();
  await reference.evaluate(()=>document.fonts.ready);
  async function coords(page,sheet,attribute) {
    return page.locator(sheet).evaluate((root,attribute)=>{
      const page=root.getBoundingClientRect();
      return [...root.querySelectorAll("["+attribute+"]")].map(block=>{
        const r=block.getBoundingClientRect();
        return [block.getAttribute(attribute),{
          x:(r.x-page.x)*210/page.width,y:(r.y-page.y)*210/page.width,
          width:r.width*210/page.width,text:block.textContent.trim(),
        }];
      });
    },attribute);
  }
  const main=new Map(await coords(reference,'[data-dossier-document="cover"]',"data-block-id"));
  const semantic=["kicker","beruf","name","lehrbeginn","kontaktTitel","kontakt","beilagenTitel","beilagen"];
  const reports=[];
  for (const width of [390,1280]) {
    const app=await browser.newPage({viewport:{width,height:920}});
    const errors=[];
    app.on("pageerror",e=>errors.push(e.message));
    await app.goto(url);
    await app.locator("#load").setInputFiles({name:"fixture.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(fixture))});
    await app.locator('[data-cover-block="name"]').waitFor();
    const local=new Map(await coords(app,'[data-document="cover"]',"data-cover-block"));
    const rows=semantic.map(id=>{
      const a=main.get(id),b=local.get(id);
      assert(a && b,id);
      const delta=Math.max(...["x","y","width"].map(axis=>Math.abs(a[axis]-b[axis])));
      assert.equal(a.text,b.text,id+" authored text");
      return {id,deltaMm:Number(delta.toFixed(3)),passes:delta<=2};
    });
    const passed=rows.filter(row=>row.passes).length;
    reports.push({width,passed,total:rows.length,rows});
    assert.deepEqual(errors,[]);
    await app.close();
  }
  console.log(JSON.stringify(reports,null,2));
  assert(reports.every(row=>row.passed===row.total),"A semantic cover block moved >2 mm from Main.");
}finally{
  await browser.close();
  await server.close();
}
