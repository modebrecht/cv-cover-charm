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
  const reports=[];
  for (const width of [390,1280]) {
    const mirrored = width===1280;
    const project=structuredClone(fixture);
    if (mirrored) {
      project.cv.design.sidebarPct=.36;
      Object.assign(project.cv.portableState,{infoPosition:"mirrored",mirrored:true});
      project.cv.portableState.placements.sprachen="main";
    }
    const reference=await browser.newPage({viewport:{width:1280,height:920}});
    const app=await browser.newPage({viewport:{width,height:920}});
    const errors=[];
    reference.on("pageerror",e=>errors.push(e.message)); app.on("pageerror",e=>errors.push(e.message));
    await reference.route("**/*",r=>r.request().url().startsWith("http://127.0.0.1:18660/") ? r.continue() : r.abort());
    await reference.goto("http://127.0.0.1:18660/__main-cover");
    await reference.waitForFunction(()=>window.renderReferenceCv);
    await reference.evaluate(project=>window.renderReferenceCv(project),project);
    await reference.locator('[data-dossier-cv-ready="true"]').waitFor({state:"attached"});
    await app.goto(url);
    await app.locator("#load").setInputFiles({name:"fixture.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(project))});
    await app.locator('[data-cv-story="main"]').waitFor();
    async function coords(sheet,regions) {
      return sheet.evaluate((root,regions)=>{
        const page=root.getBoundingClientRect(), mm=210/page.width;
        return regions.map(selector=>{
          const rect=root.querySelector(selector)?.getBoundingClientRect();
          if (!rect) throw new Error("Missing "+selector);
          return [(rect.x-page.x)*mm,(rect.y-page.y)*mm,rect.width*mm];
        });
      },regions);
    }
    const a=await coords(reference.locator('[data-cv-page="0"]'),["[data-cv-sidebar]","[data-cv-main]"]);
    const b=await coords(app.locator('[data-document="cv"]'),[".cv-authored-rail",'[data-cv-story="main"]']);
    // The static grid item starts at the page top; its padding is the Main text origin.
    b[1][1]=await app.locator('[data-cv-story="main"]').evaluate(e=>
      parseFloat(getComputedStyle(e).paddingTop)*210/e.closest("article").getBoundingClientRect().width);
    const deltas=a.map((ref,i)=>ref.map((n,j)=>Number(Math.abs(n-b[i][j]).toFixed(3))));
    assert.equal(await app.locator('[data-document="cv"]').getAttribute("data-cv-side"),mirrored?"right":"left");
    const story=app.locator(`[data-cv-story="${mirrored?"main":"side"}"]`);
    assert.equal(await story.locator('[data-cv-section="sprachen"]').count(),1);
    assert.match(await app.locator('[data-cv-section="kontakt"]').textContent(),/Geburtsdatum/);
    assert.deepEqual(errors,[]);
    reports.push({width,mirrored,reference:a,standalone:b,deltas});
    await app.close(); await reference.close();
  }
  console.log(JSON.stringify(reports,null,2));
  assert(reports.every(r=>r.deltas.flat().every(mm=>mm<=2)),"Main rail or content box differs by more than 2 mm.");
}finally{
  await browser.close();
  await server.close();
}
