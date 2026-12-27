import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve,join} from "node:path";
import {mkdir,writeFile} from "node:fs/promises";
const [url,out]=process.argv.slice(2);
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
try {
  await mkdir(out,{recursive:true});
  const page=await browser.newPage({viewport:{width:1280,height:850}});
  await page.goto(url);
  const result=await page.evaluate(async()=>{
    const n=await import("./native-docx.mjs"),{createBlankModernProject}=await import("./project.mjs");
    const base=createBlankModernProject();
    const project=n.replaceStandaloneContent(base,"cover","demo");
    const original=n.modernAuthoredCover(project.cover), text=line=>typeof line==="string"?line:line.map(r=>r.t).join("");
    const results=original.designControls.templates.map(({id})=>{
      const m=n.modernAuthoredCover({...project.cover,template:id});
      const label=m.blocks.find(b=>b.id==="eyebrow")?.lines??[];
      const date=m.blocks.find(b=>b.id==="ortDatum")?.lines??[];
      return {id,label,date,profession:m.blocks.flatMap(b=>b.lines.map(text)).join(" ").includes(project.cover.data.beruf)};
    });
    const custom=n.modernAuthoredCover({...project.cover,template:"human",data:{...project.cover.data,eyebrow:"Meine Bewerbung",ort:"Bern",datum:"27.12.2026"}});
    return {results,source:{eyebrow:project.cover.data.eyebrow,ort:project.cover.data.ort,datum:project.cover.data.datum},custom:{eyebrow:custom.blocks.find(b=>b.id==="eyebrow")?.lines.map(text),date:custom.blocks.find(b=>b.id==="ortDatum")?.lines.map(text)}};
  });
  assert.equal(result.results.length,38);
  assert.deepEqual(result.source,{eyebrow:"",ort:"",datum:""});
  for(const row of result.results){assert.deepEqual(row.label,[],row.id);assert.deepEqual(row.date,[],row.id);assert.equal(row.profession,true,row.id);}
  assert.deepEqual(result.custom,{eyebrow:["Meine Bewerbung"],date:["Bern, 27.12.2026"]});
  await writeFile(join(out,"demo-cover-38.json"),JSON.stringify(result,null,2));
  console.log("PASS 38/38 cover demo templates omit optional heading and location/date; custom data still renders.");
} finally {await browser.close();}
