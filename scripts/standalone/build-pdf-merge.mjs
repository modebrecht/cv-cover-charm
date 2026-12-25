import {spawnSync} from "node:child_process";
import {readFileSync,rmSync} from "node:fs";
import {resolve} from "node:path";
import {fileURLToPath} from "node:url";
const root=fileURLToPath(new URL("../../",import.meta.url));
if(!process.argv[2])throw Error("Usage: node scripts/standalone/build-pdf-merge.mjs <output.mjs>");
const output=resolve(process.argv[2]),meta=output+".meta.json";
try{
  const cmd=spawnSync(process.env.ESBUILD_BIN??"esbuild",[
    "scripts/standalone/pdf-merge-entry.mjs","--bundle","--platform=browser","--format=esm",
    "--target=es2022","--minify","--metafile="+meta,"--outfile="+output,
  ],{cwd:root,stdio:"inherit"});
  if(cmd.error)throw cmd.error;
  if(cmd.status!==0)throw Error("PDF attachment renderer did not compile.");
  const graph=JSON.parse(readFileSync(meta,"utf8"));
  if(Object.keys(graph.inputs).some(file=>/(^|\/)(react|react-dom|@tanstack)(\/|$)|\.tsx$/i.test(file))||
    Object.values(graph.outputs).some(load=>load.imports.some(i=>i.external)))throw Error("PDF attachment renderer is not a self-contained browser module.");
}finally{rmSync(meta,{force:true});}
