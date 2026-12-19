import assert from "node:assert/strict";
import {writeFileSync} from "node:fs";
import {join,resolve} from "node:path";
import {fileURLToPath,pathToFileURL} from "node:url";
import {createServer} from "vite";
import tailwindcss from "@tailwindcss/vite";

const root=fileURLToPath(new URL("../../",import.meta.url));
import {captureModernWebAnchors,screenshotModernWebSheets,CITRUS_ANCHORS} from "./modern-anchor-probes.mjs";
import {citrusQaFixture} from "./citrus-qa-fixture.mjs";
import {modernQaFixture} from "./modern-qa-fixture.mjs";

const [target,pdfTarget,variant,anchorTarget,webImagePrefix]=process.argv.slice(2);
if (!target) throw new Error("Pass a path for the Main reference DOCX.");
const fixture=variant==="citrus" ? citrusQaFixture() : modernQaFixture(variant);
const server=await createServer({
  root,mode:"production",configFile:false,optimizeDeps:{noDiscovery:true,include:["react","react-dom","react-dom/client","react/jsx-runtime","react/jsx-dev-runtime","lucide-react","jspdf","html2canvas-pro"]},resolve:{alias:{"@":join(root,"src")}},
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
  const ref=await browser.newPage({viewport:{width:1280,height:920},deviceScaleFactor:webImagePrefix ? 2 : 1});
  const errors=[];
  ref.on("pageerror",e=>errors.push(e.message));
  await ref.route("**/*",r=>r.request().url().startsWith("http://127.0.0.1:18660/")?r.continue():r.abort());
  await ref.goto("http://127.0.0.1:18660/__main-cover");
  await ref.waitForFunction(()=>window.renderReferenceLetter);
  await ref.evaluate(project=>window.renderReferenceLetter(project),fixture);
  await ref.locator('[data-dossier-cv-ready="true"]').waitFor({state:"attached"});
  await ref.locator('[data-letter-document-root][data-letter-pagination-ready="true"]').waitFor({state:"attached"});
  const counts=await ref.evaluate(()=>({
    cover:document.querySelectorAll("#root [data-dossier-document=cover]").length,
    cv:Number(document.querySelector("[data-dossier-cv-ready]").getAttribute("data-dossier-cv-page-count")),
    letter:document.querySelectorAll("#root [data-letter-page]").length,
  }));
  if (anchorTarget) writeFileSync(anchorTarget,
    JSON.stringify(await captureModernWebAnchors(ref,"main",variant==="citrus" ? CITRUS_ANCHORS : undefined),null,2)+"\n");
  if (webImagePrefix) await screenshotModernWebSheets(ref,"main",webImagePrefix);
  const bytes=await ref.evaluate(async()=>{
    const {createSavedDossierDocxNext}=await import("/src/lib/dossier-docx-next-export.ts");
    const {blob}=await createSavedDossierDocxNext();
    return Array.from(new Uint8Array(await blob.arrayBuffer()));
  });
  assert.deepEqual(errors,[]);
  assert(counts.cover===1 && counts.cv>0 && counts.letter>0,JSON.stringify(counts));
  assert(bytes[0]===80 && bytes[1]===75,"Expected DOCX file");
  writeFileSync(target,Buffer.from(bytes));
  if(pdfTarget) {
    const [download]=await Promise.all([
      ref.waitForEvent("download"),
      ref.evaluate(async()=>{
        const {downloadCombinedDossierPdf}=await import("/src/lib/dossier-pdf.ts");
        await downloadCombinedDossierPdf(document.querySelector("#root [data-dossier-pdf-canvas]"),
          "main-reference.pdf",{title:"Modern QA",author:"CVCC QA"});
      }),
    ]);
    await download.saveAs(pdfTarget);
  }
  console.log(JSON.stringify(counts));
}finally{
  await browser.close();
  await server.close();
}
