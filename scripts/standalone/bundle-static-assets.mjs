import { spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";

// Importable public model/storage entries also serve the packaged browser QA.
// esbuild shares their implementation with the app, so opening one of
// those modules doesn't duplicate state or introduce a second module graph.
const entries = ["app", "project", "local-dossiers", "pdf-attachment-library", "device-backup"];
const validatorExports = ["isFlatCoverLayout", "validDossierProjectPart", "validDossierProjectSettings"];
const lazyEngines = ["native-docx.mjs", "browser-pdf.mjs", "pdf-merge.mjs"];
const sheetOrder = ["app.css", "home.css", "editor.css", "pdf-organizer.css", "editor-panel-intro.css", "home-sheet-stack.css"];

export function bundleStaticAssets(stage, page) {
  const scratch = join(stage, ".bundling"), binary = process.env.ESBUILD_BIN ?? "esbuild";
  mkdirSync(scratch);
  function esbuild(args) {
    const cmd = spawnSync(binary, args, {cwd:stage, stdio:"inherit"});
    if (cmd.error || cmd.status !== 0) throw cmd.error ?? new Error("Standalone asset bundling failed.");
  }
  try {
    // The generated validator belongs to the project graph. Re-export its
    // public API via the existing project entry so the legacy validator URL
    // can be an alias, without an extra request in the startup graph.
    const projectEntry=join(stage,"project.mjs");
    writeFileSync(projectEntry,readFileSync(projectEntry,"utf8")+"\nexport {"+validatorExports.join(",")+"} from './dossier-validation.mjs';\n");
    // All chunks remain beside app.mjs. Relative dynamic URLs (including
    // worker assets via import.meta.url) continue to resolve on any host prefix.
    // Heavy engines have already been independently compiled by the caller.
    // They must remain external dynamic imports; never absorb them into app.mjs.
    esbuild([
      ...entries.map(entry=>entry+".mjs"), "--bundle", "--splitting", "--format=esm", "--platform=browser",
      "--target=es2022", "--minify", "--entry-names=[name]", "--chunk-names=chunk-[hash]",
      "--out-extension:.js=.mjs", "--outdir="+scratch, "--metafile="+join(scratch,"graph.json"),
      ...lazyEngines.map(file=>"--external:./"+file),
    ]);
    const graph=JSON.parse(readFileSync(join(scratch,"graph.json"),"utf8"));
    if(Object.keys(graph.inputs).some(file=>/^\.\.\/|node_modules|react-dom|@tanstack|\.tsx$/i.test(file)) ||
       Object.values(graph.outputs).some(file=>file.imports.some(load=>
         load.external && (load.kind!=="dynamic-import" || !lazyEngines.includes(basename(load.path)) || !load.path.startsWith("./"))
       ))) throw new Error("Static UI unexpectedly depends on external modules.");
    // Verify the transitive startup graph itself does not import heavy
    // engines, organizer, backup engines, or PDF viewer code eagerly.
    const initial = new Set();
    function visit(path) {
      if(initial.has(path))return;initial.add(path);
      const file=graph.outputs[path];if(!file)throw new Error("Unknown startup asset: "+path);
      for(const load of file.imports) {
        if(load.kind==="dynamic-import")continue;
        if(load.external)throw new Error("External startup import: "+load.path);
        visit(load.path);
      }
    }
    visit(Object.keys(graph.outputs).find(path=>path.endsWith("/app.mjs")));
    for(const path of initial)if(Object.entries(graph.outputs[path].inputs).some(([file, input])=>input.bytesInOutput>0&&
      /(^|\/)(native-docx|browser-pdf|pdf-merge|pdf-organizer|device-backup|device-backup-view|pdf-attachment-backup)\.mjs$/.test(file)
    ))throw new Error("Optional code accidentally moved into startup: "+path);

    // Replace copied JS sources with their packaged equivalents; keep the
    // independently built lazy engines and PDF.js assets intact.
    for(const file of readdirSync(stage))if(file.endsWith(".mjs")&&!lazyEngines.includes(file))
      rmSync(join(stage,file));
    for(const file of readdirSync(scratch))if(file.endsWith(".mjs"))
      copyFileSync(join(scratch,file),join(stage,file));

    const projectOutput=Object.values(graph.outputs).find(entry=>entry.entryPoint==="project.mjs");
    if(!validatorExports.every(name=>projectOutput?.exports.includes(name)))throw new Error("Missing packaged validator API.");
    writeFileSync(join(stage,"dossier-validation.mjs"),"export {"+validatorExports.join(",")+"} from './project.mjs';\n");

    // The exact stylesheet order from index.html is significant. Concatenate
    // only the packaged styles, keep relative font URLs, then minify once.
    const links=sheetOrder.map(file=>'<link rel="stylesheet" href="./'+file+'">');
    if(!page.includes(links.join("\n")))throw new Error("Standalone stylesheet cascade changed; review bundling order.");
    writeFileSync(join(stage,".styles.css"),sheetOrder.map(file=>readFileSync(join(stage,file),"utf8")).join("\n"));
    esbuild([".styles.css","--minify","--outfile="+join(scratch,"app.css")]);
    for(const file of [...sheetOrder,".styles.css"])rmSync(join(stage,file));
    copyFileSync(join(scratch,"app.css"),join(stage,"app.css"));
    console.log("Static UI bundled:",initial.size,"initial JS modules; 1 stylesheet; engines remain lazy.");
    return page.replace(links.join("\n"),links[0]);
  } finally {
    rmSync(scratch,{recursive:true,force:true});
  }
}
