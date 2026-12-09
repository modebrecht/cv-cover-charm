import { cvPinnedBoldWordAdvance } from "./cv-bold-advance";
import { cvRegularNativeAdvance } from "./cv-regular-advance";
import { tableColumnWidths } from "./layouts";
import type { InteriorTextMetrics } from "./interior-metrics";
import type { DocumentPart } from "./model";
import { twips } from "./xml";

type Flow=NonNullable<InteriorTextMetrics["cvPageFlow"]>;

/** Reconcile only the native visible project text. Keep the body fixed,
 * retain both real word boundaries, and never rewrite editable content. */
export function projectContinuationProjectInk(part:DocumentPart,flow:Flow,profile:"sonne"|"terracotta") {
  const page=flow.measuredBaselinesByPage?.[1];
  if(part.id!=="cv" || part.layout.mode!=="classic" || flow.pages!==2 || !page ||
     flow.freeReference || flow.measuredBaselinesByPage?.length!==2)return;
  const cuts=part.blocks.flatMap((p,i)=>p.kind==="page-break"&&p.id==="cv.classic.page.2"&&p.pageBreakBefore?[i]:[]);
  if(cuts.length!==1)return;
  const after=part.blocks.slice(cuts[0]+1), group=after.at(-1);
  if(group?.kind!=="section" || !/^cv[.]section[.]custom:[^.]+$/.test(group.id) ||
     !group.heading || group.width!=="full" || group.contentIndentMm || group.blocks.length!==1)return;
  const entry=group.blocks[0], table=entry?.kind==="entry" && entry.blocks.length===1?entry.blocks[0]:undefined;
  if(table?.kind!=="table"||table.id!==entry.id+".dateRail"||table.position||table.bodyBoundary||
     table.rows.length!==1||table.rows[0].cells.length!==2||table.rows[0].cellDecorations||
     table.rows[0].cellRowSpans||table.rows[0].cells[1].length!==3)return;
  const title=table.rows[0].cells[1][0], prose=table.rows[0].cells[1][2];
  if(title.kind!=="paragraph"||title.id!==entry.id+".title"||prose.kind!=="paragraph"||prose.id!==entry.id+".description"||
     [title,prose].some(p=>p.role!=="body"||p.align!=="left"||p.runs.length!==1||p.list||
       p.flowSurface||p.fieldControls||p.controlPlacement||p.bottomRule||p.leadingRule||
       p.rightIndentMm||!p.exactLineHeightPt))return;
  const proof=new Map(page.map(p=>[p.id,p]));
  if(proof.size!==page.length)return;
  const a=proof.get(title.id), b=proof.get(prose.id), t=title.runs[0], d=prose.runs[0];
  if(!a||!b||a.lines!==1||a.text!==t.text||b.text!==d.text||
     !a.firstWidthPt||!b.firstWidthPt||a.firstWidthPt<90||a.firstWidthPt>170||
     !t.style.bold||d.style.bold||[t,d].some(q=>q.style.italic||q.style.underline||
       q.style.allCaps||q.style.trackingPt||q.style.baselineLiftHalfPt||q.style.backgroundColor))return;
  const narrow=profile==="terracotta", bodyLines=narrow?2:1;
  const oldTitle=narrow?118:100, titleScale=narrow?112:94, titleSize=narrow?10.5:12.5, proseScale=91;
  if(b.lines!==bodyLines||Math.round(t.style.sizePt*2)!==titleSize*2||
     Math.round(d.style.sizePt*2)!==21||(t.style.horizontalScalePct??100)!==oldTitle||
     d.style.horizontalScalePct!==undefined)return;
  const physical=part.page.widthMm-part.page.margins.left-part.page.margins.right;
  const [,body]=tableColumnWidths(table,table.widthMm??physical-(table.indentMm??0));
  const cap=(twips(body)-2*twips(table.decoration?.paddingXMm??2)-twips(prose.indentMm??0))/20;
  if(narrow?cap<222||cap>240:cap<390||cap>411)return;
  const closer=(before:number[],after:number[],target:number)=>before.every((x,i)=>
    x>target*1.02 && after[i]>=target*.92 && Math.abs(after[i]-target)<Math.abs(x-target));
  const widths=cvPinnedBoldWordAdvance(t.text)?.map(a=>a.full*titleSize);
  if(!widths || !closer(widths.map(x=>x*oldTitle/100),widths.map(x=>x*titleScale/100),a.firstWidthPt)) return;
  let indent: number|undefined;
  if(narrow){
    const measured=flow.continuationProjectWrap?.[prose.id];
    if(!measured||measured.text!==d.text||measured.lines.length!==2||
       !measured.lines[0].withNext||Math.abs(measured.sourceLanePt-cap)>9||
       measured.wordsPerLine.some(n=>n<2))return;
    const advances=measured.lines[0].nativeAdvancePerPt.map(x=>x*10.5);
    if(!closer(advances,advances.map(x=>x*proseScale/100),b.firstWidthPt))return;
    const lo=Math.max(...measured.lines.flatMap(l=>l.nativeAdvancePerPt))*10.5*proseScale/100;
    const hi=Math.min(...measured.lines[0].withNext.nativeAdvancePerPt)*10.5*proseScale/100;
    if(hi-lo<7||lo<180||hi>228)return;
    const inset=cap-(hi+lo)/2;
    if(inset<13||inset>34)return;
    indent=inset*25.4/72;
  }else {
    const sizes=cvRegularNativeAdvance(d.text,18)?.map(x=>10.5*x.full);
    if(!sizes || !closer(sizes,sizes.map(x=>x*proseScale/100),b.firstWidthPt)||
       sizes.some(x=>x*proseScale/100>cap-4))return;
  }
  t.style={...t.style,horizontalScalePct:titleScale};
  d.style={...d.style,horizontalScalePct:proseScale};
  if(indent!==undefined)prose.rightIndentMm=indent;
}
