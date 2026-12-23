import {spawnSync} from "node:child_process";
import {fileURLToPath} from "node:url";
import {readFileSync,mkdtempSync,writeFileSync,rmSync} from "node:fs";
import {join,resolve} from "node:path";
import {tmpdir} from "node:os";
// The Main file-import validators are intentionally shared verbatim.
// Only this generated browser module (not TypeScript or React) ships.
const root=fileURLToPath(new URL("../../",import.meta.url));
const target=resolve(process.argv[2]??join(root,"standalone/dossier-validation.mjs"));
const folder=mkdtempSync(join(tmpdir(),"cvcc-validate-"));
try{
 const out=join(folder,"validation.mjs");
 const result=spawnSync(process.env.ESBUILD_BIN??"esbuild",[
  "src/lib/dossier-project-validation.ts","--bundle","--platform=browser","--format=esm","--target=es2022",
  "--minify","--banner:js=// Generated from src/lib/dossier-project-validation.ts by build-dossier-validation.mjs.",
  "--outfile="+out,"--metafile="+join(folder,"meta.json")
 ],{cwd:root,stdio:"inherit"});
 if(result.error||result.status!==0)throw result.error??new Error("Dossier validation compilation failed.");
 const graph=JSON.parse(readFileSync(join(folder,"meta.json"),"utf8"));
 if(Object.keys(graph.inputs).some(x=>/(node_modules|\.tsx$)/.test(x))||
   Object.values(graph.outputs).some(x=>x.imports.some(i=>i.external)))throw new Error("Validator must be dependency-free.");
 writeFileSync(target,readFileSync(out));
}finally{rmSync(folder,{recursive:true,force:true})}
