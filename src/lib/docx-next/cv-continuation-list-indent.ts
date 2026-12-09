import { galleryInkPreservesListWidth } from "./cv-gallery-continuation-ink";
import { denseContinuationPreservesListWidth } from "./cv-dense-continuation-role";
import { stockFollowupPreservesLane } from "./cv-stock-followup-ink";
import { repeatedRailReadingWidth } from "./cv-repeated-rail-reading";
import { continuesMeasuredAdvance } from "./cv-neon-continuation-optics";
import type { AuthoredListTrack } from "./cv-authored-list-track";
import { cvPinnedRegularWordAdvance } from "./cv-regular-advance";
import { walkBlocks, type DocumentPart, type Paragraph } from "./model";
import { twips } from "./xml";

const proven = new WeakMap<Paragraph, { width: number; tab: number; text: string; profile?: "stock" }>();

export function validMeasuredContinuationListIndent(p: Paragraph): boolean {
  const witness=proven.get(p), r=p.runs[0], tab=p.tabStopsMm?.[0];
  return !!witness && p.list === "bullet" && !!p.listGroupId && p.align === "left" &&
    p.role === "body" && /^cv\.entry\.(hobbys|staerken):[^.]+$/.test(p.id) &&
    !p.controlPlacement && !p.fieldControls && !p.flowSurface && !p.indentMm && !p.rightIndentMm &&
    !p.authoredListTabMm && p.runs.length === 1 && r.text === witness.text &&
    ((r.style.horizontalScalePct ?? 100) === witness.width || continuesMeasuredAdvance(p, witness.width) || repeatedRailReadingWidth(p, witness.width) || stockFollowupPreservesLane(p,witness.width) || denseContinuationPreservesListWidth(p,witness.width) || galleryInkPreservesListWidth(p,witness.width)) &&
    p.tabStopsMm?.length === 1 && Number.isFinite(tab) && Number.isFinite(p.listIndentMm) &&
    twips(tab!) === witness.tab && twips(p.listIndentMm!) === witness.tab &&
    witness.tab >= 185 && witness.tab <= 228;
}

/** The measured stock continuation writes the measured tab
 * into its native numbering definition too, preserving it through edit. */
export function measuredStockContinuationNumberingTrack(p: Paragraph) {
  const w=proven.get(p);
  return w?.profile==="stock" && validMeasuredContinuationListIndent(p)
    ? {tab:w.tab,hanging:w.tab} : undefined;
}

/** Use the authors' measured second-page bullet alignment, preserving
 * semantic numbering, the marker origin, line boxes and editable text. */
export function projectMeasuredContinuationListIndent(part: DocumentPart, proof: AuthoredListTrack[] | undefined, profile?: "stock") {
  if (part.id !== "cv" || part.layout.mode !== "classic" || proof?.length !== 4) return;
  const parts = part.blocks.flatMap((b,i) => b.kind === "page-break" ? [i] : []);
  if (parts.length !== 1 || part.blocks[parts[0]].id !== "cv.classic.page.2") return;
  const page2 = part.blocks.slice(parts[0]+1), page1 = walkBlocks(part.blocks.slice(0,parts[0]));
  const templates = ["cv.section.hobbys","cv.section.staerken"];
  if (page1.some(b => templates.includes(b.id) || /^cv\.entry\.(hobbys|staerken):/.test(b.id))) return;
  const fields = new Map(proof.map(p => [p.id,p]));
  if (fields.size !== proof.length) return;
  const margin = part.page.margins.left * 72 / 25.4;
  const edits: { p: Paragraph; width: number; tab: number }[] = [];
  for (const sectionId of templates) {
    const section = page2.find(b => b.id === sectionId);
    if (section?.kind !== "section" || section.startPage !== 1 || section.width !== "full" ||
        section.contentIndentMm || section.blocks.length !== 2) return;
    let tabWithinSection: number | undefined;
    for (const row of section.blocks) {
      if (row.kind !== "paragraph" || row.role !== "body" || row.list !== "bullet" ||
          row.align !== "left" || row.runs.length !== 1 || !row.exactLineHeightPt ||
          row.controlPlacement || row.fieldControls || row.flowSurface || row.tabStopsMm ||
          row.listIndentMm || row.authoredListTabMm || row.indentMm || row.rightIndentMm || !row.listGroupId) return;
      const r=row.runs[0], s=r.style, f=fields.get(row.id);
      if (!f || f.text !== r.text || !Number.isFinite(f.markPt) || !Number.isFinite(f.textPt) ||
          !Number.isFinite(f.widthPt) || f.widthPt < 34 || f.widthPt > 140 ||
          Math.abs(f.markPt - margin) > .35 || /[\t\r\n]/.test(r.text) ||
          s.bold || s.italic || s.underline || s.allCaps || s.backgroundColor ||
          s.trackingPt || s.baselineLiftHalfPt) return;
      const tab=Math.round((f.textPt - f.markPt)*20);
      if (tab<185 || tab>228 || (tabWithinSection!==undefined && tabWithinSection!==tab)) return;
      tabWithinSection=tab;
      const sourceWidth = s.horizontalScalePct ?? 100;
      if (profile==="stock" ? sourceWidth<90 || sourceWidth>102 : sourceWidth<95 || sourceWidth>115) return;
      const advance = cvPinnedRegularWordAdvance(r.text);
      if (!advance || advance.some(a => a.full * s.sizePt * sourceWidth / 100 > 150)) return;
      const width = profile==="stock"?sourceWidth:Math.max(90, sourceWidth - (section.id === templates[0] ? 2 : 6));
      edits.push({ p:row, width, tab });
    }
  }
  for (const { p, width, tab } of edits) {
    const mm=tab*25.4/1440;
    proven.set(p,{width,tab,text:p.runs[0].text,profile});
    p.listIndentMm=mm;
    p.tabStopsMm=[mm];
    p.runs[0].style={...p.runs[0].style,horizontalScalePct:width};
  }
}
