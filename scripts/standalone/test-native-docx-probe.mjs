import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";

const [bundle,output] = process.argv.slice(2);
if (!bundle || !output)
  throw new Error("Usage: node scripts/standalone/test-native-docx-probe.mjs <compiled.mjs> <output.docx>");
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE
  ? pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href : "playwright");
const source = await readFile(bundle);
const project = JSON.parse(await readFile(new URL("../../tests/fixtures/import/modern-sidebar-from-23okt.json",import.meta.url),"utf8"));
const server = createServer((req,res)=>{
  if(req.url==="/bo/engine.mjs") {
    res.setHeader("Content-Type","text/javascript; charset=utf-8");
    res.end(source);
  } else if (req.url==="/bo/") {
    res.setHeader("Content-Type","text/html; charset=utf-8");
    res.setHeader("Content-Security-Policy","default-src 'none'; script-src 'self'; img-src data: blob:; connect-src data:");
    res.end("<!doctype html><title>Static DOCX engine test</title>");
  } else {
    res.statusCode=404;
    res.end();
  }
});
await new Promise((ok,fail)=>{server.once("error",fail);server.listen(0,"127.0.0.1",ok);});
const origin="http://127.0.0.1:"+server.address().port;
let browser;
try {
  browser=await chromium.launch(process.env.CHROMIUM_BIN ? {executablePath:process.env.CHROMIUM_BIN} : {});
  const page=await browser.newPage({viewport:{width:390,height:844}});
  const errors=[], outside=[];
  page.on("pageerror",e=>errors.push(e.message));
  page.on("console",m=>{if(["warning","error"].includes(m.type())) errors.push(m.text());});
  page.on("request",r=>{if(![origin+"/bo/","data:","blob:"].some(prefix=>r.url().startsWith(prefix)))outside.push(r.url());});
  await page.goto(origin+"/bo/");
  const bytes=await page.evaluate(async saved=>{
    const {renderModernSidebarProbe,modernSidebarProbeSnapshot}=await import("./engine.mjs");
    let rejected=false;
    try { modernSidebarProbeSnapshot({...saved,version:2}); } catch { rejected=true; }
    if(!rejected) throw new Error("Unknown dossier version was accepted.");
    return Array.from(new Uint8Array(await (await renderModernSidebarProbe(saved)).arrayBuffer()));
  },project);
  assert.deepEqual(errors,[]);
  assert.deepEqual(outside,[]);
  assert.deepEqual(bytes.slice(0,4),[0x50,0x4b,3,4]);
  await writeFile(output,Uint8Array.from(bytes));
  console.log("PASS: imported Modern dossier to native DOCX with no outbound requests; "+bytes.length+" bytes.");
} finally {
  try { await browser?.close(); } finally { server.close(); }
}
