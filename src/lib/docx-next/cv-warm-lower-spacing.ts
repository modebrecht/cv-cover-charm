import type { InteriorTextMetrics } from "./interior-metrics";
import { type DocumentPart, type Paragraph, walkBlocks } from "./model";
import { twips } from "./xml";

type Flow = NonNullable<InteriorTextMetrics["cvPageFlow"]>;
const mm = (t: number) => t * 25.4 / 1440;

function stockRow(row: Paragraph, after: number, pitches: number[]) {
  return !row.flowSurface && !row.fieldControls && !row.controlPlacement &&
    row.align === "left" && !row.beforeMm && twips(row.afterMm) === after &&
    !!row.exactLineHeightPt && pitches.includes(Math.round(row.exactLineHeightPt * 20)) &&
    row.runs.length === 1 && !!row.runs[0].text.trim();
}

/** Use only the existing Word inter-row marks to avoid accumulating excess
 * whitespace in the original Warm one-page CV. Preserve all actual lines. */
export function projectWarmLowerSpacing(part: DocumentPart, flow: Flow) {
  if (part.id!=="cv" || part.layout.mode!=="classic" || flow.pages!==1 ||
      flow.freeReference || part.blocks.some(b=>b.kind==="page-break")) return;
  const i=part.blocks.findIndex(b=>b.id==="cv.section.erfahrung");
  if (i<0) return;
  const sections=part.blocks.slice(i,i+3);
  if (sections.length!==3 || sections.some((b,j)=>b.kind!=="section" ||
      b.id!==`cv.section.${["erfahrung","sprachen","hobbys"][j]}` ||
      b.width!=="full" || b.startPage!==1)) return;
  const fields=(index:number)=>walkBlocks([sections[index]]).filter((b):b is Paragraph=>b.kind==="paragraph");
  const lang=fields(1).filter(p=>/^cv\.entry\.sprachen:[^.]+\.(name|level)$/.test(p.id));
  const hobbies=fields(2).filter(p=>/^cv\.entry\.hobbys:\d+$/.test(p.id));
  const practice=fields(0).filter(p=>/^cv\.entry\.erfahrung:[^.]+\.description$/.test(p.id));
  if(lang.length!==6 || hobbies.length!==3 || practice.length!==2 ||
     lang.some((p,index)=>!stockRow(p,34,[248,250,252,262]) || p.list ||
      !p.id.endsWith(index%2?"level":"name")) ||
     hobbies.some(p=>!stockRow(p,34,[262])) ||
     !stockRow(practice[1],34,[262]) || practice[1].list) return;
  if ([0,2,4].some(j=>lang[j].id.replace(/\.name$/,"")!==lang[j+1].id.replace(/\.level$/,"")))return;
  const proof=flow.measuredBaselinesByPage?.[0]??flow.measuredBaselines;
  for(const p of [...lang,...hobbies]) {
    const observed=proof?.find(q=>q.id===p.id);
    if(observed?.lines!==undefined && observed.lines!==1) return;
  }
  practice[1].afterMm=mm(12);
  lang.forEach(p=>{p.afterMm=mm(16);});
  hobbies.forEach(p=>{p.afterMm=mm(24);});
}
