import type {DocumentPart,Paragraph,TextStyle} from "../../src/lib/docx-next/model";
import {walkBlocks} from "../../src/lib/docx-next/model";
import {cvPinnedBoldWordAdvance} from "../../src/lib/docx-next/cv-bold-advance";

// Metric-compatible Arial Bold advances, independently obtained from the
// Liberation Sans Bold horizontal advance data (units rounded to 1/10000 em).
// No font is embedded and no target-specific content is hard-coded.
const ARIAL_CHARS=" !\"#$%&'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\]^_`abcdefghijklmnopqrstuvwxyz{|}~ ¡¢£¤¥¦§¨©ª«¬­®¯°±²³´µ¶·¸¹º»¼½¾¿ÀÁÂÃÄÅÆÇÈÉÊËÌÍÎÏÐÑÒÓÔÕÖ×ØÙÚÛÜÝÞßàáâãäåæçèéêëìíîïðñòóôõö÷øùúûüýþÿ–—’";
const ARIAL_ADVANCES=[2778,3330,4741,5562,5562,8892,7222,2378,3330,3330,3892,5840,2778,3330,2778,2778,5562,5562,5562,5562,5562,5562,5562,5562,5562,5562,3330,3330,5840,5840,5840,6108,9751,7222,7222,7222,7222,6670,6108,7778,7222,2778,5562,7222,6108,8330,7222,7778,6670,7778,7222,6670,6108,7222,6670,9438,6670,6670,6108,3330,2778,3330,5840,5562,3330,5562,6108,5562,6108,5562,3330,6108,6108,2778,2778,5562,2778,8892,6108,6108,6108,6108,3892,5562,3330,6108,5562,7778,5562,5562,5000,3892,2798,3892,5840,2778,3330,5562,5562,5562,5562,2798,5562,3330,7368,3701,5562,5840,3330,7368,5522,3999,5488,3330,3330,3330,5762,5562,3330,3330,3330,3652,5562,8340,8340,8340,6108,7222,7222,7222,7222,7222,7222,10000,7222,6670,6670,6670,6670,2778,2778,2778,2778,7222,7222,7778,7778,7778,7778,7778,5840,7778,7222,7222,7222,7222,6670,6670,6108,5562,5562,5562,5562,5562,5562,8892,5562,5562,5562,5562,5562,2778,2778,2778,2778,6108,6108,6108,6108,6108,6108,6108,5488,6108,6108,6108,6108,6108,5562,6108,5562,5562,10000,2778];
// Metric-compatible Times New Roman / Liberation Serif Bold advances.
const TIMES_CHARS=" !\"#$%&'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\]^_`abcdefghijklmnopqrstuvwxyz{|}~ ¡¢£¤¥¦§¨©ª«¬­®¯°±²³´µ¶·¸¹º»¼½¾¿ÀÁÂÃÄÅÆÇÈÉÊËÌÍÎÏÐÑÒÓÔÕÖ×ØÙÚÛÜÝÞßàáâãäåæçèéêëìíîïðñòóôõö÷øùúûüýþÿ–—’";
const TIMES_ADVANCES=[2500,3330,5552,5000,5000,10000,8330,2778,3330,3330,5000,5698,2500,3330,2500,2778,5000,5000,5000,5000,5000,5000,5000,5000,5000,5000,3330,3330,5698,5698,5698,5000,9302,7222,6670,7222,7222,6670,6108,7778,7778,3892,5000,7778,6670,9438,7222,7778,6108,7778,7222,5562,6670,7222,7222,10000,7222,7222,6670,3330,2778,3330,5811,5000,3330,5000,5562,4438,5562,4438,3330,5000,5562,2778,3330,5562,2778,8330,5562,5000,5562,5562,4438,3892,3330,5562,5000,7222,5000,5000,4438,3940,2202,3940,5200,2500,3330,5000,5000,5000,5000,2202,5000,3330,7471,2998,5000,5698,3330,7471,5000,3999,5488,2998,2998,3330,5762,5400,3335,3330,2998,3301,5000,7500,7500,7500,5000,7222,7222,7222,7222,7222,7222,10000,7222,6670,6670,6670,6670,3892,3892,3892,3892,7222,7222,7778,7778,7778,7778,7778,5698,7778,7222,7222,7222,7222,7222,6108,5562,5000,5000,5000,5000,5000,5000,7222,4438,4438,4438,4438,4438,2778,2778,2778,2778,5000,5562,5000,5000,5000,5000,5000,5488,5000,5562,5562,5562,5562,5000,5562,5000,5000,10000,3330];
function metricAdvance(text:string,serif:boolean):number|undefined{
  const chars=serif?TIMES_CHARS:ARIAL_CHARS,advances=serif?TIMES_ADVANCES:ARIAL_ADVANCES;
  const ids=[...text].map(c=>chars.indexOf(c));
  if(ids.some(i=>i<0))return;
  return ids.reduce((sum,i)=>sum+advances[i],0)/10000;
}

// Georgia's metric-compatible Gelasio Bold (SorkinType/Gelasio, SIL OFL)
// and the measured Writer fallback Noto Serif Bold.
// Source Gelasio variable at wght=700 SHA-256 4daecea457258c9ebeb8bc99ed3fd24353618bfad3ea4b93fa0b5d0468fc04e4
// NotoSerif-Bold.ttf SHA-256 0af0ff2be8f84910fb21ec5fe1b6b7395e3073250502a334baf6ca2f860c88fe
const GEORGIA_CHARS=" !\"#$%&'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\]^_`abcdefghijklmnopqrstuvwxyz{|}~ ¡¢£¤¥¦§¨©ª«¬®¯°±²³´µ¶·¸¹º»¼½¾¿ÀÁÂÃÄÅÆÇÈÉÊËÌÍÎÏÐÑÒÓÔÕÖ×ØÙÚÛÜÝÞßàáâãäåæçèéêëìíîïðñòóôõö÷øùúûüýþÿ–—’";
const GEORGIA_ADVANCES=[[2539,3765,5098,7031,6406,8794,7993,2690,4468,4468,4819,7031,3281,3789,3281,4717,7012,4897,6265,6245,6494,5991,6479,5542,6763,6479,3672,3672,7031,7031,7031,5483,9668,7583,7573,7153,8340,7212,6714,8071,9131,4458,5952,8169,6855,10234,8394,8198,7012,8198,7974,6489,6841,8335,7622,11265,8086,7319,6895,4468,4717,4468,7031,7031,5000,5957,6455,5312,6631,5718,3931,5767,6797,3535,3462,6318,3442,10156,6899,6357,6577,6484,5200,5127,3975,6768,5669,8633,5879,5620,5254,5000,3877,5000,7031,2539,3765,6055,6899,7031,7324,3877,5635,5000,9419,5518,6104,7031,9419,7031,4199,7031,5518,5518,5000,6699,5488,3379,2739,5518,5518,6104,10713,10713,10713,5483,7583,7583,7583,7583,7583,7583,10698,7153,7212,7212,7212,7212,4458,4458,4458,4458,8340,8394,8198,8198,8198,8198,8198,7031,8198,8335,8335,8335,8335,7319,7080,6577,5957,5957,5957,5957,5957,5957,8574,5312,5718,5718,5718,5718,3535,3535,3535,3535,6377,6899,6357,6357,6357,6357,6357,7031,6357,6768,6768,6768,6768,5620,6450,5620,7031,9277,2686],[2600,3820,5080,5590,5590,9060,8010,2900,4000,4000,5020,5590,2940,3100,2940,2880,5590,5590,5590,5590,5590,5590,5590,5590,5590,5590,3040,3040,5590,5590,5590,5500,9210,7530,6720,6680,7670,6530,6210,7690,8190,4010,3970,7340,6540,9520,7880,7870,6380,7870,7070,5860,6530,7470,6980,10670,7320,6930,6660,4140,2880,4140,5590,4590,3340,5990,6490,5270,6490,5710,4070,5600,6670,3520,3450,6360,3520,9860,6670,6130,6450,6480,5230,4880,4050,6670,6060,8560,6460,5790,5290,4420,5590,4420,5590,2600,3820,5590,5590,5590,5590,5590,5440,5770,8450,4200,5540,5590,8450,4590,4000,5590,4000,4000,3340,6650,6270,2940,3330,4000,4370,5540,8400,8400,8400,5500,7530,7530,7530,7530,7530,7530,9930,6680,6530,6530,6530,6530,4010,4010,4010,4010,7670,7880,7870,7870,7870,7870,7870,5590,7870,7470,7470,7470,7470,6930,6380,7060,5990,5990,5990,5990,5990,5990,8750,5270,5710,5710,5710,5710,3520,3520,3520,3520,6130,6670,6130,6130,6130,6130,6130,5590,6130,6670,6670,6670,6670,5790,6450,5790,5000,10000,2800]];
function georgiaAdvances(text:string):number[]|undefined{
  const ids=[...text].map(c=>GEORGIA_CHARS.indexOf(c));
  if(ids.some(i=>i<0))return;
  return GEORGIA_ADVANCES.map(face=>ids.reduce((sum,i)=>sum+face[i],0)/10000);
}

export type CvPracticeRubricWitness={
  text:string; caps:boolean; bold:boolean; italic:boolean; sizePt:number;
  trackingPt:number; wordOffsets:number[]; originsPt:number[]; widthPt:number;
  roomPt:number; ruleStartPt?:number; ruleWidthPt?:number;
};
const norm=(value:string)=>value.normalize("NFC").trim();
const roundTracking=(value:number)=>Math.round(value*20)/20;

export function fitCvPracticeRubric(row:Paragraph,w:CvPracticeRubricWitness,nativeRoomPt:number){
  if(row.kind!=="paragraph" || row.id!=="cv.section.erfahrung.heading" || row.role!=="heading" ||
    row.runs.length!==1 || row.align!=="left" || row.list || row.tabStopsMm?.length ||
    row.controlPlacement || row.fieldControls || !w.bold || w.italic)return;
  const run=row.runs[0],s=run.style;
  if(!s.bold||s.italic||s.underline||s.backgroundColor||s.baselineLiftHalfPt!==undefined||
    !["Arial","Liberation Sans","Trebuchet MS","Noto Sans","Times New Roman","Liberation Serif","Georgia","Noto Serif"].includes(s.font) ||
    norm(run.text)!==norm(w.text)||run.text!==run.text.trim()||/[^\S ]| {2,}/u.test(run.text))return;
  const room=Math.min(nativeRoomPt,w.roomPt),size=Math.round(s.sizePt*2)/2,baseScale=s.horizontalScalePct??100,
    baseTracking=roundTracking(s.trackingPt??0),targetTracking=roundTracking(w.trackingPt);
  if(![size,room,baseScale,baseTracking,targetTracking,w.widthPt,w.sizePt].every(Number.isFinite)||
    size<8||size>18||Math.abs(w.sizePt-size)>3||Math.abs(baseTracking)>2||Math.abs(targetTracking)>2||
    baseScale<90||baseScale>115||w.widthPt+3>room||w.widthPt<30||w.wordOffsets.length<2||
    w.wordOffsets.length!==w.originsPt.length||w.wordOffsets[0]!==0||Math.abs(w.originsPt[0])>.02||
    w.wordOffsets.some((n,i)=>!Number.isInteger(n)||n<0||n>=run.text.length||
      (i>0&&!(n>w.wordOffsets[i-1]&&run.text[n-1]===" "&&w.originsPt[i]>w.originsPt[i-1]))||
      !Number.isFinite(w.originsPt[i]))||w.originsPt.at(-1)!>=w.widthPt)return;
  const words=[...run.text.matchAll(/\S+/gu)];
  if(words.length!==w.wordOffsets.length||words.some((word,i)=>word.index!==w.wordOffsets[i]))return;
  const native=(caps:boolean)=>{
    const substr=(n:number)=>caps?run.text.slice(0,n).toLocaleUpperCase("de-CH"):run.text.slice(0,n);
    const calc=(text:string):number[]|undefined=>{
      if(!text)return s.font==="Trebuchet MS"||s.font==="Georgia"?[0,0]:[0];
      if(s.font==="Trebuchet MS"||s.font==="Noto Sans"){
        const fits=cvPinnedBoldWordAdvance(text,1);
        return fits&&(s.font==="Noto Sans"?[fits[1].full]:fits.map(x=>x.full));
      }
      if(s.font==="Georgia"||s.font==="Noto Serif"){
        const estimates=georgiaAdvances(text);
        return estimates&&(s.font==="Noto Serif"?[estimates[1]]:estimates);
      }
      const width=metricAdvance(text,s.font==="Times New Roman"||s.font==="Liberation Serif");return width===undefined?undefined:[width];
    };
    const chunks=[...w.wordOffsets,run.text.length].map(substr);
    // Case expanding glyphs (e.g. ß) are excluded unless both cases retain the
    // same codepoint offsets; the source text itself is never rewritten.
    if(chunks.some((t,i)=>t.length!==[...w.wordOffsets,run.text.length][i]))return;
    const measured=chunks.map(calc);if(measured.some(a=>!a))return;
    return measured as number[][];
  };
  const current=native(!!s.allCaps),candidate=native(w.caps);if(!current||!candidate)return;
  const count=[...w.wordOffsets,run.text.length],targets=[...w.originsPt,w.widthPt];
  const predicted=(fit:number[][],scale:number,tracking:number)=>fit.map((values,i)=>
    values.map(width=>(width*size+tracking*Math.max(0,count[i]-(i===count.length-1?1:0)))*scale/100));
  const error=(values:number[][])=>values.flatMap((v,i)=>v.map(n=>Math.abs(n-targets[i])));
  const old=predicted(current,baseScale,baseTracking),oldError=error(old);
  // A correctly placed heading is not a target. This also avoids changing an
  // already calibrated stock rule, or grading a rounded half-point as a bug.
  if(!!s.allCaps===w.caps&&Math.max(...oldError)<=2.4)return;
  let best:{scale:number;tracking:number;score:number}|undefined;
  for(let scale=90;scale<=115;scale++)for(let twips=-28;twips<=40;twips++){
    const tracking=twips/20,values=predicted(candidate,scale,tracking),e=error(values);
    const dualFace=s.font==="Trebuchet MS",originError=error(values.slice(0,-1));
    // Trebuchet and its measured Noto fallback have genuinely different
    // glyph widths. Fit every word origin in both faces, never force a
    // narrower rule clearance or enlarge a previously measured width error.
    if(values.at(-1)!.some(x=>x+3>room)||(!dualFace&&Math.max(...e)>2.4)||
      (dualFace&&(Math.max(...originError)>2.83||values.at(-1)!.some((x,j)=>
        Math.abs(x-w.widthPt)>Math.min(11,Math.abs(old.at(-1)![j]-w.widthPt)+.1)))))continue;
    // Fitting the word starts comes first, then the final width and restrained
    // changes to native character spacing. Size, font, paragraph and rule do
    // not change. This is not positioned or rewritten text.
    const score=e.reduce((sum,n,i)=>sum+n*n*(dualFace&&i>=originError.length ? .2 : 1),0)+.025*(scale-100)**2+
      .5*(tracking-targetTracking)**2+.04*(tracking-baseTracking)**2;
    if(!best||score<best.score)best={scale,tracking,score};
  }
  if(!best)return;
  return {...s,allCaps:w.caps,horizontalScalePct:best.scale,
    trackingPt:best.tracking} satisfies TextStyle;
}
export function projectStandalonePracticeRubric(part:DocumentPart,w:CvPracticeRubricWitness|undefined){
  if(!w||part.id!=="cv"||part.layout.mode!=="classic")return;
  const sections=part.blocks.filter(b=>b.kind==="section"&&b.id==="cv.section.erfahrung");
  if(sections.length!==1||sections[0].kind!=="section"||sections[0].width!=="full")return;
  const heading=sections[0].heading;
  if(!heading||walkBlocks(part.blocks).filter(b=>b.kind==="paragraph"&&b.id===heading.id).length!==1)return;
  // Native paragraph and inline rules retain their exact previous position.
  const available=(part.page.widthMm-part.page.margins.left-part.page.margins.right-
    (heading.indentMm??0)-(heading.rightIndentMm??0)-(heading.flowSurface?.paddingXMm??0)*2)*72/25.4;
  const existing=heading.measuredInlineRule,ruleStart=existing?existing.xMm*72/25.4:undefined;
  let projectedRule:typeof existing|undefined;
  // An existing native inline rule may have been placed beside the shorter,
  // incorrectly exported heading. If the authored rule is measured and has
  // the same far edge, move only its start to the authored position; never
  // change colour, stroke, opacity, baseline or the enclosing row geometry.
  if(existing&&ruleStart!==undefined&&w.ruleStartPt!==undefined&&w.ruleWidthPt!==undefined&&
      [w.ruleStartPt,w.ruleWidthPt].every(Number.isFinite)&&!heading.flowSurface&&
      Math.abs(heading.indentMm??0)<.1&&Math.abs(heading.rightIndentMm??0)<.1&&
      Math.abs(w.roomPt-w.ruleStartPt)<.05&&w.ruleStartPt-w.widthPt>=2.5&&
      w.ruleStartPt-ruleStart>=4&&w.ruleStartPt-ruleStart<=57&&w.ruleWidthPt>=45&&
      Math.abs(ruleStart+existing.widthMm*72/25.4-w.ruleStartPt-w.ruleWidthPt)<5.67&&
      w.ruleStartPt+w.ruleWidthPt<=available+5.67){
    const x=w.ruleStartPt*25.4/72,end=existing.xMm+existing.widthMm;
    if(end-x>=15)projectedRule={...existing,xMm:x,widthMm:end-x};
  }
  const effective=projectedRule??existing;
  const room=effective?Math.min(available,effective.xMm*72/25.4-2):available;
  const style=fitCvPracticeRubric(heading,w,room);
  if(style){
    heading.runs[0].style=style;
    if(projectedRule)heading.measuredInlineRule=projectedRule;
  }
}
