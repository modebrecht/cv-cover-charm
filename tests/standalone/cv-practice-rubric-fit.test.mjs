import {test,after} from "node:test";
import assert from "node:assert/strict";
import {mkdtempSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {fileURLToPath,pathToFileURL} from "node:url";
import {execFileSync} from "node:child_process";

// Run the exact native Word fitting helper in CI (same esbuild used by the
// static package). The code accepts measured geometry, not template names.
const dir=mkdtempSync(join(tmpdir(),"cvcc-rubric-fit-test-"));
after(()=>rmSync(dir,{recursive:true,force:true}));
const out=join(dir,"fit.mjs");
execFileSync(process.env.ESBUILD_BIN??"esbuild",[fileURLToPath(new URL("../../scripts/standalone/cv-practice-rubric-fit.ts",import.meta.url)),"--bundle","--platform=node","--format=esm","--outfile="+out],{stdio:"pipe"});
const {fitCvPracticeRubric,projectStandalonePracticeRubric}=await import(pathToFileURL(out));

const standard="Praktika & Schnuppertage";
function heading(text=standard,style={}){
  return {kind:"paragraph",id:"cv.section.erfahrung.heading",role:"heading",align:"left",beforeMm:3,afterMm:2,
    runs:[{id:"heading",text,style:{font:"Arial",sizePt:12,bold:true,italic:false,underline:false,color:"1F2937",...style}}]};
}
const colorful={text:standard,caps:true,bold:true,italic:false,sizePt:10.4475,trackingPt:.36566,
  wordOffsets:[0,9,11],originsPt:[0,59.6846,70.8410],widthPt:169.2919,roomPt:175.5264};
const horizon={...colorful,sizePt:11.016,trackingPt:1.2118,
  originsPt:[0,70.3957,83.8256],widthPt:198.4369,roomPt:204.6714};

test("measured uppercase and tracking align editable practice rubric without rewriting text or font",()=>{
  for(const witness of [colorful,horizon]){
    const row=heading(),original=structuredClone(row);
    const fitted=fitCvPracticeRubric(row,witness,400);
    assert.ok(fitted);assert.equal(fitted.allCaps,true);assert.equal(fitted.sizePt,12);
    assert.equal(fitted.font,"Arial");assert.equal(fitted.bold,true);assert.deepEqual(row,original);
  }
});
test("already matching warm practice heading stays exactly as it was",()=>{
  assert.equal(fitCvPracticeRubric(heading(standard,{sizePt:11,allCaps:true,trackingPt:1.2}),horizon,400),undefined);
});
test("edited actual rubric label uses all measured word positions, never a stock-string lookup",()=>{
  const text="Berufliche Praxis und Projekte",row=heading(text);
  const witness={...colorful,text,wordOffsets:[0,11,18,22],
    originsPt:[0,74.1223,118.4200,145.3735],widthPt:204.5308,roomPt:210.7652};
  const fit=fitCvPracticeRubric(row,witness,400);
  assert.ok(fit);assert.equal(fit.allCaps,true);assert.equal(row.runs[0].text,text);
});
test("unproven, narrow, explicitly decorated or non-heading geometry is left alone",()=>{
  assert.equal(fitCvPracticeRubric(heading(),colorful,160),undefined);
  assert.equal(fitCvPracticeRubric({...heading(),align:"center"},colorful,400),undefined);
  assert.equal(fitCvPracticeRubric(heading(),{...colorful,text:"Anderer Titel"},400),undefined);
  assert.equal(fitCvPracticeRubric(heading(),{...colorful,originsPt:[0,59,NaN]},400),undefined);
  assert.equal(fitCvPracticeRubric(heading(standard,{italic:true}),colorful,400),undefined);
  assert.equal(fitCvPracticeRubric(heading(standard,{font:"Verdana"}),colorful,400),undefined);
});
test("projection changes only the eligible full-width native heading's style and protects inline rules",()=>{
  const h=heading(),p={id:"cv",layout:{mode:"classic"},page:{widthMm:210,margins:{left:20,right:20}},blocks:[
    {kind:"section",id:"cv.section.erfahrung",width:"full",heading:h,blocks:[]},
    {kind:"paragraph",id:"other",role:"body",runs:[]}
  ]};
  const before=structuredClone(p);projectStandalonePracticeRubric(p,colorful);
  assert.ok(h.runs[0].style.allCaps);assert.equal(h.runs[0].text,standard);
  const after=structuredClone(p);after.blocks[0].heading.runs[0].style=before.blocks[0].heading.runs[0].style;
  assert.deepEqual(after,before);
  const narrow=structuredClone(before);narrow.blocks[0].heading.measuredInlineRule={xMm:40};
  const copy=structuredClone(narrow);projectStandalonePracticeRubric(narrow,colorful);assert.deepEqual(narrow,copy);
});

test("Trebuchet and Noto fallback retain native caps and fit word origins even with differing total widths",()=>{
  const witness={...horizon,originsPt:[0,62.6495,74.0755],widthPt:181.3390,roomPt:187.5735};
  const p=heading(standard,{font:"Trebuchet MS"}),style=fitCvPracticeRubric(p,witness,400);
  assert.ok(style);assert.equal(style.font,"Trebuchet MS");assert.equal(style.sizePt,12);assert.equal(style.allCaps,true);
});

test("metric-compatible Times New Roman and measured rule start preserve original font and decoration extent",()=>{
  const original=heading(standard,{font:"Times New Roman"}),w={...colorful,caps:false,sizePt:9.45,trackingPt:.378,originsPt:[0,41.3913,52.372],widthPt:118.0918,roomPt:124.3263};
  const fit=fitCvPracticeRubric(original,w,400);assert.ok(fit);assert.equal(fit.font,"Times New Roman");assert.equal(fit.sizePt,12);
  const h=heading(),rule={xMm:57,yMm:2,widthMm:119,heightMm:.495,color:"1F2937",opacity:.72};h.measuredInlineRule=rule;
  const p={id:"cv",layout:{mode:"classic"},page:{widthMm:210,margins:{left:17,right:17}},blocks:[
    {kind:"section",id:"cv.section.erfahrung",width:"full",heading:h,blocks:[]}
  ]};
  const witness={...horizon,ruleStartPt:horizon.roomPt,ruleWidthPt:176*72/25.4-horizon.roomPt};
  projectStandalonePracticeRubric(p,witness);
  assert.equal(h.runs[0].style.allCaps,true);assert.ok(h.measuredInlineRule.xMm>rule.xMm);
  assert.ok(Math.abs(h.measuredInlineRule.xMm+h.measuredInlineRule.widthMm-rule.xMm-rule.widthMm)<1e-6);
  for(const k of ["yMm","heightMm","color","opacity"])assert.equal(h.measuredInlineRule[k],rule[k]);
});

test("Georgia-compatible and actual Noto Serif fallback must both fit a measured MonoLuxe rubric",()=>{
  const w={...colorful,caps:false,sizePt:10.5,trackingPt:0,originsPt:[0,42.23508,53.60246],widthPt:121.20906,roomPt:129.7053};
  const h=heading(standard,{font:"Georgia",sizePt:10.5});
  const fit=fitCvPracticeRubric(h,w,400);assert.ok(fit);assert.equal(fit.font,"Georgia");assert.equal(fit.sizePt,10.5);assert.ok(fit.horizontalScalePct>=90);
});
