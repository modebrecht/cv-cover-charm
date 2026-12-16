import { type DocumentPart, type Paragraph, walkBlocks } from "./model";
import type { InteriorTextMetrics } from "./interior-metrics";
import { twips } from "./xml";

type Flow = NonNullable<InteriorTextMetrics["cvPageFlow"]>;
const stock = [
  ["schule",0,144], ["erfahrung",61,3], ["sprachen",61,0], ["hobbys",61,36],
] as const;

/** Preserve the published profile's overall vertical room, but move the
 * stock gaps forward to the school/practice opening shown in the preview. */
export function projectCitrusSectionPhase(part: DocumentPart, flow: Flow) {
  if (part.id !== "cv" || part.layout.mode !== "classic" ||
      flow.pages !== 1 || flow.freeReference || part.blocks.some(b=>b.kind==="page-break")) return;
  const person=part.blocks.findIndex(b=>b.id==="cv.section.person");
  if (person<0) return;
  const heads: Paragraph[]=[];
  const before=flow.measuredBaselinesByPage?.[0]??flow.measuredBaselines;
  for (const [i,[key,orig]] of stock.entries()) {
    const section=part.blocks[person+1+i];
    if (section?.kind!=="section" || section.id!=="cv.section."+key ||
        section.startPage!==1 || section.width!=="full") return;
    const p=walkBlocks([section]).find(q=>q.id===section.id+".heading");
    if(p?.kind!=="paragraph" || p.align!=="left" || p.list || p.runs.length!==1 ||
       !(Math.round((p.exactLineHeightPt??0)*20)===202 ||
         (p.exactLineHeightPt===undefined && p.flowSurface)) || twips(p.beforeMm)!==orig ||
       twips(p.afterMm)!==26) return;
    const proof=before?.find(v=>v.id===p.id);
    if(proof && (proof.lines!==1 || proof.text.trim().toLocaleLowerCase("de-CH")!==
        p.runs[0].text.trim().toLocaleLowerCase("de-CH"))) return;
    heads.push(p);
  }
  for (const [i,p] of heads.entries()) p.beforeMm = stock[i][2]*25.4/1440;
}
