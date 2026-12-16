import { cvPinnedRegularWordAdvance } from "./cv-regular-advance";
import type { Paragraph,TextRun } from "./model";
type Evidence={profile:string;driftPt:number;valueDriftPt:number;labelLaneMm:number;
  previewText:string;valueText:string;rowPitchPt:number};
const proof=new WeakMap<Paragraph,{run:TextRun;profile:string;pitch:number;lift:number}>();
const label="cv.person.geburtsdatum.label";
function same(s:string){return s.normalize("NFKC").replace(/\s/g,"");}

/** Keep the final native contact cell's line box fixed. This prevents a
 * raised label from increasing an at-least row height in a substitute face. */
export function applyMeasuredBirthLabel(l:Paragraph,v:Paragraph,e:Evidence){
 if(!["human","serioes","studio"].includes(e.profile)||l.id!==label||v.id!=="cv.person.geburtsdatum"||
    l.runs.length!==1||v.runs.length!==1||l.align!=="left"||v.align!=="left"||l.list||l.flowSurface||v.flowSurface||
    same(v.runs[0].text)!==same(e.valueText)||same(e.previewText)!==same(v.runs[0].text)||
    !/^[\p{Nd}. /-]{6,24}$/u.test(v.runs[0].text)||l.beforeMm!==v.beforeMm||l.afterMm!==v.afterMm||
    ![e.driftPt,e.valueDriftPt,e.labelLaneMm,e.rowPitchPt].every(Number.isFinite)||
    e.driftPt<4.7||e.driftPt>8.8||e.valueDriftPt<3.6||e.valueDriftPt>8.1||
    Math.abs(e.driftPt-e.valueDriftPt)>3||
    e.rowPitchPt<14.8||e.rowPitchPt>15.05||e.labelLaneMm<28)return;
 const run=l.runs[0],s=run.style;
 if(!run.text||run.text.length>24||!/^[\p{L}\p{M} '’:-]+$/u.test(run.text)||
    s.bold||s.italic||s.underline||s.allCaps||s.trackingPt||s.baselineLiftHalfPt!==undefined||
    s.horizontalScalePct||Math.round(s.sizePt*2)!==22||
    (l.exactLineHeightPt===undefined&&l.minimumLineHeightPt===undefined))return;
 const advance=cvPinnedRegularWordAdvance(run.text);
 if(!advance||advance.some(x=>x.full*11+3>e.labelLaneMm*72/25.4))return;
 const pitch=Math.round(e.rowPitchPt*20)/20;
 if(l.exactLineHeightPt!==undefined&&Math.abs(l.exactLineHeightPt-pitch)>.05)return;
 const lift=Math.max(2,Math.min(3,Math.round(e.driftPt*.38)));
 l.minimumLineHeightPt=undefined;l.exactLineHeightPt=pitch;
 run.style={...s,baselineLiftHalfPt:lift};
 proof.set(l,{run,profile:e.profile,pitch,lift});
}
export function validMeasuredBirthLabel(p:Paragraph,r:TextRun,profile:string|undefined){
 const a=proof.get(p);
 return !!a&&profile===a.profile&&a.run===r&&p.id===label&&p.runs.length===1&&p.runs[0]===r&&
  p.exactLineHeightPt===a.pitch&&!p.minimumLineHeightPt&&!p.list&&!p.flowSurface&&
  r.style.baselineLiftHalfPt===a.lift&&(a.lift===2||a.lift===3)&&!r.style.horizontalScalePct;
}
