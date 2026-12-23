import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

// Development-only compiler; output is standalone JavaScript. Not needed by a web host.
const cwd = fileURLToPath(new URL("../../", import.meta.url));
const output = process.argv[2];
if (!output) throw new Error("Usage: node scripts/standalone/build-native-docx-probe.mjs <output.mjs>");
const folder = mkdtempSync(join(tmpdir(), "cvcc-docx-build-"));
try {
  const meta = join(folder, "inputs.json");
  const js = join(folder, "native-docx.mjs");
  const binary = process.env.ESBUILD_BIN ?? "esbuild";
  const cmd = spawnSync(binary, [
    "scripts/standalone/native-docx-entry.ts", "--bundle", "--platform=browser", "--format=esm",
    "--target=es2022", "--minify", '--define:import.meta.env={"VITE_STANDALONE_SAFE_MARKUP":"1"}', "--loader:.css=empty",
    "--log-override:ignored-bare-import=silent", "--metafile=" + meta, "--outfile=" + js,
  ], { cwd, stdio: "inherit" });
  if (cmd.error) throw cmd.error;
  if (cmd.status !== 0) throw new Error("Native DOCX probe did not compile.");
  const graph = JSON.parse(readFileSync(meta, "utf8"));
  const deps = Object.keys(graph.inputs);
  if (deps.some(file=>/(^|\/)(node_modules|react|react-dom|@tanstack)(\/|$)|\.tsx$/i.test(file)) ||
      Object.values(graph.outputs).some(file=>file.imports.some(load=>load.external))) {
    throw new Error("Native DOCX probe accidentally depends on UI code or external modules.");
  }
  const destination = resolve(output);
  mkdirSync(dirname(destination), { recursive:true });
  writeFileSync(destination,readFileSync(js));
  console.log("Checked framework-free graph: " + deps.length + " repository inputs.");
} finally {
  rmSync(folder,{recursive:true,force:true});
}
