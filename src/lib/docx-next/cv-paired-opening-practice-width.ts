import { cvPinnedBoldWordAdvance } from "./cv-bold-advance";
import { cvPinnedRegularWordAdvance } from "./cv-regular-advance";
import type { InteriorTextMetrics } from "./interior-metrics";
import { walkBlocks,type DocumentPart,type Paragraph,type TextRun } from "./model";

type Flow=NonNullable<InteriorTextMetrics["cvPageFlow"]>;
type Profile="edge"|"blockig"|"brief"|"monoLuxe"|"sunrise"|"diagonal"|"orbit"|"ribbon";
const profiled = {
  monoLuxe: { "schule.title": [21,129,0], "schule.description": [21,113,0] },
  sunrise: { "schule.description": [24,99,-2], "erfahrung.description": [24,95,-1] },
  diagonal: { "schule.description": [24,100,0], "erfahrung.title": [28,90,0], "erfahrung.description": [24,95,0] },
  orbit: { "schule.description": [21,102,0], "erfahrung.description": [21,99,0] },
  ribbon: { "schule.description": [21,102,0] },
} as const;
const role=/^cv\.entry\.(schule|erfahrung):[^.]+\.(title|description)$/;
const text=(v:string)=>v.normalize("NFKC").replace(/\s+/gu," ").trim();
type Proof={profile:Profile; authoredPt:number; nativeLo:number; nativeHi:number; text:string; before:number; after:number; lift:number};
const widths=new WeakMap<Paragraph,Proof>();
const measuredRuns=new WeakMap<TextRun,Proof>();
const sameRatio=({profile,authoredPt,nativeLo,nativeHi}:Pick<Proof,"profile"|"authoredPt"|"nativeLo"|"nativeHi">)=>
  nativeLo-authoredPt>=Math.max(1,.016*authoredPt)&&nativeHi<=(profile==="monoLuxe"||profile==="orbit"||profile==="ribbon" ? 1.18 : 1.14)*authoredPt;

export function validPairedOpeningPracticeWidth(p:Paragraph,profile:string|undefined) {
  const q=widths.get(p),r=p.runs[0];
  return !!q && q.profile===profile && !!r && role.test(p.id) &&
    p.runs.length===1 && r.text===q.text && p.role==="body" && p.align==="left" &&
    !p.flowSurface&&!p.list&&!p.bottomRule&&!p.leadingRule &&
    (r.style.baselineLiftHalfPt??0)===q.lift && q.lift>=-3 && q.lift<=2 &&
    r.style.horizontalScalePct===q.after&&q.after>=88&&q.after<q.before&&sameRatio(q);
}

export function provenPairedOpeningPracticeRun(run:TextRun) {
  const q=measuredRuns.get(run);
  return !!q && q.text===run.text && run.style.horizontalScalePct===q.after &&
    (run.style.baselineLiftHalfPt??0)===q.lift && q.after>=88 && q.after<q.before && sameRatio(q);
}

/** Only shrink native glyphs when both pinned faces are measurably wider
 * than the same authored single line. A fixed line-width workaround cannot
 * cope with user edits, so preserve ordinary proportional native text. */
export function projectPairedOpeningPracticeWidth(part:DocumentPart,flow:Flow,profile:Profile) {
  if(part.id!=="cv"||part.layout.mode!=="classic"||flow.pages!==2||flow.freeReference||
     flow.measuredBaselinesByPage?.length!==2)return;
  const seams=part.blocks.flatMap((b,i)=>b.kind==="page-break"&&b.id==="cv.classic.page.2"?[i]:[]);
  if(seams.length!==1)return;
  const first=part.blocks.slice(0,seams[0]);
  const practice=first.find(b=>b.id==="cv.section.erfahrung");
  if(practice?.kind!=="section"||practice.width!=="full"||practice.startPage!==1||
     practice.blocks.length<6||practice.blocks.length>10)return;
  const school=first.find(b=>b.id==="cv.section.schule");
  const advanced: Partial<Record<string,readonly [number,number,number]>> | undefined =
    profile==="monoLuxe"||profile==="sunrise"||profile==="diagonal"||profile==="orbit"||profile==="ribbon" ? profiled[profile] : undefined;
  if(advanced&&(school?.kind!=="section"||school.width!=="full"||school.startPage!==1||
      school.blocks.length<1||school.blocks.length>3))return;
  const scope=advanced&&school?.kind==="section"?[...school.blocks,...practice.blocks]:practice.blocks;
  const observed=flow.measuredBaselinesByPage[0],m=new Map(observed.map(f=>[f.id,f]));
  if(m.size!==observed.length)return;
  const candidate:{p:Paragraph,q:Proof}[]=[];
  for(const p of walkBlocks(scope)) {
    if(p.kind!=="paragraph")continue;
    const match=role.exec(p.id), kind=match?.[2], a=m.get(p.id),r=p.runs[0],s=r?.style;
    const expected=advanced&&match?advanced[match[1]+"."+match[2]]:undefined;
    if(advanced&&!expected)continue;
    if(!advanced&&match?.[1]!=="erfahrung")continue;
    if(!kind||!a||a.lines!==1||!r||!s||p.runs.length!==1||text(a.text)!==text(r.text)||
       p.align!=="left"||p.role!=="body"||p.flowSurface||p.list||p.bottomRule||p.ruleColor||p.leadingRule||
       /[\r\n\t]/u.test(r.text)||s.italic||s.allCaps||s.underline||s.backgroundColor||
       Boolean(s.bold)!==(kind==="title")||Math.round(s.sizePt*2)!==(expected?.[0]??(kind==="title"?27:24))||
       Math.abs(s.trackingPt??0)>.02)
      continue;
    const before=s.horizontalScalePct??100,lift=s.baselineLiftHalfPt??0;
    if(expected ? (before!==expected[1]||lift!==expected[2]) : (before<90||before>103||lift< -3||lift>2))continue;
    const pinned=kind==="title"?cvPinnedBoldWordAdvance(r.text,5):cvPinnedRegularWordAdvance(r.text);
    const authoredPt=a.firstWidthPt??NaN;
    if(!pinned||!Number.isFinite(authoredPt)||authoredPt<35||authoredPt>410)continue;
    const ink=pinned.map(v=>v.full*(Math.round(s.sizePt*2)/2)*before/100+
      (s.trackingPt??0)*Math.max(0,Array.from(r.text).length-1));
    const nativeLo=Math.min(...ink),nativeHi=Math.max(...ink);
    const q={profile,authoredPt,nativeLo,nativeHi,text:r.text,before,lift,
      after:Math.round(before*(1-.73*(1-authoredPt/nativeLo)))};
    if(!sameRatio(q)||q.after<88||q.after>=before||
       nativeHi*q.after/before>authoredPt*(profile==="monoLuxe"?1.13:1.09)||
       nativeLo*q.after/before<authoredPt)continue;
    candidate.push({p,q});
  }
  for(const {p,q} of candidate){
    const own=Object.freeze({...q});
    widths.set(p,own);
    measuredRuns.set(p.runs[0],own);
    p.runs[0].style={...p.runs[0].style,horizontalScalePct:q.after};
  }
}
