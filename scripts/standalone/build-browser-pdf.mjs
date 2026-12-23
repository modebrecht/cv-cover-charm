import {spawnSync} from "node:child_process";
import {readFileSync, rmSync} from "node:fs";
import {resolve} from "node:path";
import {fileURLToPath} from "node:url";

const root = fileURLToPath(new URL("../../", import.meta.url));
if (!process.argv[2]) throw new Error("Usage: node scripts/standalone/build-browser-pdf.mjs <output.mjs>");
const output = resolve(process.argv[2]), meta = output + ".meta.json";
try {
  const cmd = spawnSync(process.env.ESBUILD_BIN ?? "esbuild", [
    "scripts/standalone/browser-pdf-entry.mjs", "--bundle", "--platform=browser", "--format=esm",
    "--target=es2022", "--loader:.ttf=base64", "--define:__CVCC_STANDALONE_PDF__=true", "--minify", "--metafile=" + meta, "--outfile=" + output,
  ], {cwd:root,stdio:"inherit"});
  if (cmd.error) throw cmd.error;
  if (cmd.status !== 0) throw new Error("Browser PDF renderer did not compile.");
  const graph = JSON.parse(readFileSync(meta,"utf8"));
  if (Object.keys(graph.inputs).some(file=>/(^|\/)(react|react-dom|@tanstack)(\/|$)|\.tsx$/i.test(file)) ||
      Object.values(graph.outputs).some(file=>file.imports.some(load=>load.external)))
    throw new Error("PDF renderer depends on UI code or external modules.");
} finally {
  rmSync(meta,{force:true});
}
