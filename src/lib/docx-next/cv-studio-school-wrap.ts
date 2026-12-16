import { cvPinnedBoldWordAdvance } from "./cv-bold-advance";
import type { CvAuthoredNaturalWrap } from "./cv-two-line-reading.browser";
import type { InteriorTextMetrics } from "./interior-metrics";
import { tableColumnWidths } from "./layouts";
import type { DocumentPart } from "./model";
import { twips } from "./xml";

type Flow=NonNullable<InteriorTextMetrics["cvPageFlow"]>;
const exactTitle = /^cv[.]entry[.]schule:[^.]+[.]title$/;

/** One plain school title, same editable paragraph. The authored two-line
 * wrap has to fit both fonts inside one safe native width interval. */
export function projectStudioSchoolWrap(part:DocumentPart, flow:Flow) {
  const packet=flow.studioSchoolWrap;
  const ink=flow.pageInkBottomMm?.[0];
  if(part.id!=="cv" || part.layout.mode!=="classic" || flow.pages!==2 ||
    !packet || Object.keys(packet).length!==1 || flow.freeReference ||
    ink===undefined || !Number.isFinite(ink) || ink<0 ||
    part.page.heightMm-part.page.margins.bottom-ink<5) return false;
  const cut=part.blocks.findIndex(b=>b.kind==="page-break");
  const seam=part.blocks[cut];
  if(seam?.kind!=="page-break" || seam.id!=="cv.classic.page.2" || !seam.pageBreakBefore ||
    part.blocks.slice(cut+1).some(b=>b.kind==="page-break"))return false;
  const school=part.blocks.slice(0,cut).find(b=>b.id==="cv.section.schule");
  if(school?.kind!=="section" || school.width!=="full" || school.startPage!==1 ||
    school.contentIndentMm || school.blocks.length!==1)return false;
  const entry=school.blocks[0], rail=entry.kind==="entry"&&entry.blocks.length===1?entry.blocks[0]:undefined;
  if(rail?.kind!=="table" || rail.id!==entry.id+".dateRail" || rail.position || rail.bodyBoundary ||
    rail.rows.length!==1 || rail.rows[0].cells.length!==2 || rail.rows[0].cells[1].length!==3 ||
    rail.rows[0].cellDecorations || rail.rows[0].cellRowSpans)return false;
  const p=rail.rows[0].cells[1][0];
  if(p.kind!=="paragraph" || p.id!==entry.id+".title" || !exactTitle.test(p.id) ||
    p.runs.length!==1 || p.list || p.align!=="left" || p.flowSurface ||
    p.fieldControls || p.controlPlacement || p.rightIndentMm ||
    Math.round((p.exactLineHeightPt??0)*20)!==281)return false;
  const info:CvAuthoredNaturalWrap|undefined=packet[p.id];
  const {text,style}=p.runs[0], size=Math.round(style.sizePt*2)/2;
  if(!info || info.text!==text || size!==10.5 || !style.bold || style.italic ||
    style.underline || style.trackingPt || style.horizontalScalePct || style.baselineLiftHalfPt ||
    style.allCaps || info.lines.length!==2 || info.wordsPerLine.some(n=>n<2) ||
    !info.lines[0].withNext)return false;
  const page=part.page.widthMm-part.page.margins.left-part.page.margins.right;
  const width=rail.widthMm??page-(rail.indentMm??0);
  const [,lane]=tableColumnWidths(rail,width);
  const cap=(twips(lane)-2*twips(rail.decoration?.paddingXMm??2)-twips(p.indentMm??0))/20;
  const full=cvPinnedBoldWordAdvance(text)?.map(w=>w.full*size);
  const fit=Math.max(...info.lines.flatMap(l=>l.nativeAdvancePerPt))*size;
  const spill=Math.min(...info.lines[0].withNext.nativeAdvancePerPt)*size;
  const ideal=Math.min(spill-3,Math.max(fit+3,(fit+spill)/2));
  if(!full || Math.min(...full)>cap-0.5 || Math.abs(info.sourceLanePt-cap)>0.6 ||
    cap<340 || cap>415 || spill-fit<7 || cap-ideal<14 || cap-ideal>104)return false;
  p.rightIndentMm=Math.round((cap-ideal)*20)*25.4/1440;
  return true;
}
