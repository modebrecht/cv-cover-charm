import { cvPinnedBoldWordAdvance } from "./cv-bold-advance";
import type { InteriorTextMetrics } from "./interior-metrics";
import { walkBlocks, type DocumentPart, type Paragraph } from "./model";

type Flow = NonNullable<InteriorTextMetrics["cvPageFlow"]>;
export type MeasuredRubricInk = {
  displayed: string;
  wordOffset: number;
  lastWordOriginPt: number;
  widthPt: number;
};

export function fitMeasuredRubricWidth(
  row:Paragraph, m:MeasuredRubricInk, roomPt:number,
) {
  if(row.id!=="cv.section.erfahrung.heading" || row.role!=="heading" ||
      row.align!=="left" || row.runs.length!==1 || row.list || row.fieldControls ||
      row.controlPlacement || row.tabStopsMm?.length) return;
  const r=row.runs[0],s=r.style;
  if(!s.bold || s.italic || s.underline || s.backgroundColor ||
       s.baselineLiftHalfPt!==undefined || !/^(Arial|Trebuchet MS|Times New Roman)$/.test(s.font)) return;
  const displayed=s.allCaps?r.text.toLocaleUpperCase("de-CH"):r.text;
  if(displayed.length!==m.displayed.length||displayed.toLocaleLowerCase("de-CH")!==m.displayed.toLocaleLowerCase("de-CH")||!displayed.trim()||displayed.length<15||displayed.length>55||
      /[^\S ]| {2,}/u.test(displayed)||displayed!==displayed.trim()||
      !Number.isInteger(m.wordOffset)||m.wordOffset<=4||displayed[m.wordOffset-1]!==" "||
      displayed.slice(m.wordOffset).includes(" "))return;
  const pitch=Math.round(s.sizePt*2)/2,prior=s.horizontalScalePct??100;
  const tracking=Math.round((s.trackingPt??0)*20)/20;
  if(![pitch,prior,tracking,m.lastWordOriginPt,m.widthPt,roomPt].every(Number.isFinite)||
      pitch<8.5||pitch>13||Math.abs(tracking)>1.25||prior!==100||
      m.lastWordOriginPt<30||m.lastWordOriginPt>150||m.widthPt<m.lastWordOriginPt+8||
      m.widthPt+4>roomPt)return;
  const native=(value:string)=>{
    const fit=cvPinnedBoldWordAdvance(value,1);
    return fit?.map(x=>x.full*pitch+tracking*(Array.from(value).length-1));
  };
  const prefix=native(displayed.slice(0,m.wordOffset)),total=native(displayed);
  if(!prefix||!total||total.some(w=>w+2>roomPt))return;
  const original=prefix.map(x=>x-m.lastWordOriginPt);
  const sign=Math.sign(original[0]);
  if(!sign||original.some(e=>Math.sign(e)!==sign||Math.abs(e)<3.6||Math.abs(e)>22))return;
  let best:{pct:number;score:number}|undefined;
  for(let pct=90;pct<=112;pct++){
    if((pct-100)*sign>=0)continue;
    const residues=prefix.map(p=>p*pct/100-m.lastWordOriginPt);
    if(residues.some((r,i)=>Math.abs(r)>Math.abs(original[i])-1.3) ||
       total.some((p,i)=> p*pct/100+2>roomPt||
         Math.abs(p*pct/100-m.widthPt)>Math.abs(total[i]-m.widthPt)+.25))continue;
    const score=.7*residues[0]**2+.3*residues[1]**2+Math.abs(pct-100)*.09;
    if(!best||score<best.score)best={pct,score};
  }
  return best?.pct;
}

export function projectCvMeasuredRubricWidth(part:DocumentPart,flow:Flow,profile?:string) {
  if(part.id!=="cv"||part.layout.mode!=="classic"||flow.pages!==1||flow.freeReference)return;
  const fields=[...(flow.measuredBaselines??[]),...(flow.measuredBaselinesByPage?.[0]??[])];
  const m=fields?.find(w=>w.id==="cv.section.erfahrung.heading"&&w.lines===1&&w.rubricInk)?.rubricInk;
  if(!m)return;
  const found=walkBlocks(part.blocks).filter((p):p is Paragraph=>p.kind==="paragraph"&&p.id==="cv.section.erfahrung.heading");
  if(found.length!==1)return;
  const h=found[0];
  const allowed=(part.page.widthMm-part.page.margins.left-part.page.margins.right-
    (h.indentMm??0)-(h.rightIndentMm??0)-(h.flowSurface?.paddingXMm??0)*2)*72/25.4;
  const beforeRule=h.measuredInlineRule ? h.measuredInlineRule.xMm*72/25.4-2:allowed;
  const pct=fitMeasuredRubricWidth(h,m,Math.min(allowed,beforeRule));
  if(pct===undefined)return;
  const prior=h.runs[0].style;
  const precision =
    pct===90 && profile==="freundlich" ? -.20 :
    pct===112 && profile==="studio" ? .35 :
    pct===112 && profile==="colorful" ? .70 : undefined;
  // On these exact line tracks the width limit is reached before the authored
  // prefix does. A small tracking adjustment keeps the line, rule and point
  // size, rather than widening the Word scale limit or moving the heading.
  const tracking = precision!==undefined && Math.round((h.exactLineHeightPt??0)*20)===(profile==="colorful"?224:244) &&
    !prior.allCaps && !prior.trackingPt && m.wordOffset>=7 && m.wordOffset<=18 &&
    m.widthPt+8<Math.min(allowed,beforeRule) ? precision : undefined;
  h.runs[0].style={...prior,horizontalScalePct:pct,...(tracking===undefined?{}:{trackingPt:tracking})};
}
