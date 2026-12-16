import type { InteriorTextMetrics } from "./interior-metrics";
import { walkBlocks, type DocumentPart, type DocBlock } from "./model";
import { twips } from "./xml";

type Flow = NonNullable<InteriorTextMetrics["cvPageFlow"]>;
type Seam = Extract<DocBlock,{kind:"page-break"}>;
const mmPerTwip = 25.4 / 1440;
const normalized = (s:string) => s.normalize("NFKC").replace(/[\s\u00ad\u200b]/g,"").toLocaleUpperCase("de-CH");

/** Citrus's physical continuation chrome starts 3 mm further right in the
 * preview. Keep existing text lanes and editable tables, but carry the
 * independently witnessed paper origin through the explicit Word boundary. */
export function projectCitrusPhysicalContinuation(part:DocumentPart,flow:Flow):void {
  const pages=flow.measuredBaselinesByPage;
  if(part.id!=="cv" || part.layout.mode!=="classic" ||
    part.page.widthMm!==210 || part.page.heightMm!==297 ||
    part.layout.pagination || flow.pages!==2 || pages?.length!==2 || flow.freeReference) return;
  const seams=part.blocks.flatMap((b,i)=>b.kind==="page-break"?[i]:[]);
  if(seams.length!==1 || seams[0]<1) return;
  const index=seams[0], seam=part.blocks[index] as Seam;
  if(!seam.pageBreakBefore || seam.id!=="cv.classic.page.2" || seam.continuationMargin) return;
  const tail=part.blocks.slice(index+1);
  if(tail.length<4 || tail.length>9 || tail[0].kind!=="section" ||
    !/^cv\.section\.erfahrung\.continuation\./.test(tail[0].id) || tail[0].heading ||
    !tail.every(b=>b.kind==="section" && b.width==="full" &&
     b.startPage!==2 && !b.contentIndentMm)) return;
  if(walkBlocks(tail).some(b=>b.kind==="columns" || b.kind==="column-flow" ||
    b.kind==="parallel-flow" || b.kind==="paragraph-frame" || b.kind==="image" ||
    b.kind==="decorative-shape" || b.kind==="table" && (!!b.position || !!b.indentMm))) return;
  const nativeLeft=twips(part.page.margins.left), nativeRight=twips(part.page.margins.right);
  const origin=(blocks:readonly DocBlock[],page:typeof pages[number])=>{
    const map=new Map(page.map(f=>[f.id,f]));
    if(map.size!==page.length)return;
    const values:number[]=[];
    for(const b of blocks) {
      if(b.kind!=="section"||!b.heading)continue;
      const p=b.heading, f=map.get(p.id);
      if(!f||f.lines!==1||!Number.isFinite(f.xPt)||p.runs.length!==1||
        p.align!=="left" || p.list || p.controlPlacement || p.fieldControls ||
        (p.indentMm??0)>.06 || normalized(f.text)!==normalized(p.runs[0].text))return;
      values.push(Math.round(f.xPt!*20));
    }
    return values;
  };
  const first=origin(part.blocks.slice(0,index),pages[0]), second=origin(tail,pages[1]);
  if(!first || !second || first.length<2 || second.length<3 ||
     first.some(x=>Math.abs(x-nativeLeft)>9) || Math.max(...second)-Math.min(...second)>8) return;
  const measured=Math.round(second.reduce((a,b)=>a+b,0)/second.length);
  const shift=measured-nativeLeft;
  if(shift<twips(2.3) || shift>twips(3.7) || nativeRight-shift<twips(15))return;
  // Avoid introducing a section-break paragraph next to tightly fitted ink.
  const bottom=flow.pageInkBottomMm;
  if(bottom?.length!==2 || bottom.some(v=>!Number.isFinite(v)) ||
      bottom[0] + 3.5 > part.page.heightMm-part.page.margins.bottom ||
      bottom[1] + 3.5 > part.page.heightMm-part.page.margins.bottom) return;
  // The native line bitmap has an absolute width. Moving its anchor without
  // trimming to the measured continuation track would overshoot the right edge.
  const rails:{surface:NonNullable<Extract<DocBlock,{kind:"paragraph"}>["flowSurface"]>; width:number}[]=[];
  for (const b of tail) {
    if(b.kind!=="section" || !b.heading)continue;
    const row=b.heading,surface=row.flowSurface;
    const proof=flow.measuredContinuationRuleGeometry?.[row.id];
    if(!surface?.rule && !proof?.surface.rule)continue;
    const other=proof?.surface, witness=other?.rule;
    if(!surface?.rule || !proof || !other || !witness || normalized(proof.text)!==normalized(row.runs[0].text) ||
      (surface.variant!=="rule" && surface.fillOpacity!==0) || other.variant!=="rule" || surface.gradientFill ||
      surface.outlineMm || surface.paddingXMm || surface.paddingYMm || surface.radiusMm ||
      surface.rule.color!==witness.color || Math.abs(surface.rule.heightMm-witness.heightMm)>.10 ||
      Math.abs(surface.rule.opacity-witness.opacity)>.10 ||
      !Number.isFinite(other.rowWidthMm) || other.rowWidthMm<surface.widthMm+surface.rule.gapMm+35 ||
      surface.rowWidthMm-other.rowWidthMm<2.1 || surface.rowWidthMm-other.rowWidthMm>8.4)return;
    rails.push({surface,width:other.rowWidthMm});
  }
  for(const {surface,width} of rails)surface.rowWidthMm=width;
  seam.continuationMargin={leftMm:measured*mmPerTwip,rightMm:(nativeRight-shift)*mmPerTwip};
}
