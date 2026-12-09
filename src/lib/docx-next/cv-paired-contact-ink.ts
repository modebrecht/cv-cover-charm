import type { Paragraph } from "./model";
import { twips } from "./xml";
import { stockContactInkIds } from "./cv-contact-row-optics";

type Profile = "serioes" | "ledger" | "modern" | "gallery" | "citrus";
type Sample = Readonly<{ text: string; lines: number; residualPt: number; xPt: number; widthPt: number }>;
const witnessed = new WeakMap<Paragraph, Readonly<{ sample: Sample; template: Profile; index: number }>>();
const profile = {
  serioes: { size: 23, pitches: [289], residuals: [[-3.25,-2.8],[-2.3,-1.8]], offset: [-6,-4] },
  ledger: { size: 18, pitches: [243], residuals: [[-5,-4.55],[-4.1,-3.55]], offset: [-7,-6] },
  modern: { size: 21, pitches: [283,289], residuals: [[-4.7,-4.15],[-3.75,-3.15]], offset: [-7,-5] },
  // These two-page openings reach the same editable three-row contact grid
  // with a different first row phase. The date row is not part of the match.
  gallery: { size: 23, pitches: [320], residuals: [[-4.9,-4.4],[-3.9,-3.35]], offset: [-8,-8] },
  citrus: { size: 21, pitches: [289], residuals: [[-3.3,-2.85],[-2.35,-1.85]], offset: [-6,-6] },
} as const;

function correction(p: Paragraph, s: Sample, template: Profile, i: number) {
  const r = p.runs[0], spec = profile[template], group = i < 2 ? 0 : 1;
  const range = spec.residuals[group], pitch = Math.round((p.exactLineHeightPt ?? 0)*20);
  if (p.id !== stockContactInkIds[group][i%2] ||
      !(p.role==="body" || p.role==="contact") || p.align!=="left" || p.runs.length!==1 ||
      p.list || p.flowSurface || p.bottomRule || p.ruleColor || p.fieldControls || p.controlPlacement ||
      twips(p.beforeMm)!==0 || twips(p.afterMm)!==0 ||
      !spec.pitches.some(v=>v===pitch) || !r || Math.round(r.style.sizePt*2)!==spec.size ||
      !/^(Arial|Trebuchet MS)$/.test(r.style.font) || r.style.bold || r.style.italic ||
      r.style.underline || r.style.allCaps || r.style.trackingPt || r.style.backgroundColor ||
      (r.style.horizontalScalePct??100)<90 || (r.style.horizontalScalePct??100)>100 ||
      s.lines!==1 || s.text.trim()!==r.text.trim() || !s.text.trim() || s.text.length>32 ||
      /[\t\r\n]/.test(r.text) || ![s.residualPt,s.xPt,s.widthPt].every(Number.isFinite) ||
      s.widthPt<20 || s.widthPt>130 || s.residualPt<range[0] || s.residualPt>range[1]) return;
  return spec.offset[group];
}

/** Apply only when both physical pairs agree with the measured single-line contact grid. */
export function applyPairedContactInk(rows: ReadonlyArray<{ row: Paragraph; sample: Sample }>, template: Profile) {
  if (rows.length!==4 || rows.some(({row})=>row.runs[0]?.style.baselineLiftHalfPt!==undefined)) return;
  const a=rows.map(v=>v.sample);
  const withinPair=(l:number,r:number)=>{
    const gap=a[r].xPt-a[l].xPt;
    return gap>=45 && gap<=240 && Math.abs(a[l].residualPt-a[r].residualPt)<=.12;
  };
  if (!withinPair(0,1) || !withinPair(2,3) || Math.abs(a[0].xPt-a[2].xPt)>.2 ||
      Math.abs(a[1].xPt-a[3].xPt)>.2 || a[2].residualPt-a[0].residualPt<.85 ||
      a[2].residualPt-a[0].residualPt>1.18) return;
  const shifts=rows.map(({row,sample},i)=>correction(row,sample,template,i));
  if (shifts.some(x=>x===undefined)) return;
  rows.forEach(({row,sample},i)=>{
    witnessed.set(row,Object.freeze({sample:Object.freeze({...sample}),template,index:i}));
    row.runs[0].style={...row.runs[0].style,baselineLiftHalfPt:shifts[i]};
  });
}

export function validPairedContactInk(row: Paragraph, template: string) {
  const w=witnessed.get(row);
  if (!w || w.template!==template) return false;
  const shift=correction(row,w.sample,w.template,w.index);
  return shift!==undefined && row.runs[0].style.baselineLiftHalfPt===shift;
}
