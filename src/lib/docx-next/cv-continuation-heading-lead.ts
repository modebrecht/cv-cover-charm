import type { InteriorTextMetrics } from "./interior-metrics";
import { walkBlocks, type DocumentPart, type Paragraph } from "./model";
import { twips } from "./xml";

type Flow = NonNullable<InteriorTextMetrics["cvPageFlow"]>;

/** Restore the authored lead above ordinary headings after a dense practice
 * continuation. Apply all or nothing; preserve customised spacing and room
 * for substitution fonts at the foot of the physical page. */
export function restoreMeasuredContinuationHeadingLead(part: DocumentPart, flow: Flow) {
  if (part.id !== "cv" || part.layout.mode !== "classic" || part.page.heightMm !== 297 ||
      flow.pages !== 2 || flow.freeReference || flow.measuredBaselinesByPage?.length !== 2) return;
  const ix = part.blocks.findIndex(b => b.kind === "page-break");
  if (ix < 0 || part.blocks[ix].id !== "cv.classic.page.2") return;
  const [head, ...sections] = part.blocks.slice(ix + 1);
  if (head?.kind !== "section" || !head.id.startsWith("cv.section.erfahrung.continuation.") ||
      head.heading || head.width !== "full" || head.blocks.length < 3 ||
      sections.length < 2 || sections.length > 8) return;
  const fields = flow.measuredBaselinesByPage[1];
  const map = new Map(fields.map(f => [f.id, f]));
  if (map.size !== fields.length || !fields.length ||
      !fields.every(f => Number.isFinite(f.lastBottomPt) && f.lastBottomPt! > 0)) return;
  // A shortfall accumulates across compact dated rows because Word represents
  // both the entry gap and spacing within the cell on its own native grid.
  const rows: { y: number; height: number }[] = [];
  for (const entry of head.blocks) {
    const rail = entry.kind === "entry" && entry.blocks.length === 1 ? entry.blocks[0] : undefined;
    if (rail?.kind !== "table" || rail.position || !rail.compactReadingBoundaries ||
        rail.rows.length !== 1 || rail.rows[0].cells.length !== 2 || rail.rows[0].cellDecorations ||
        rail.rows[0].cellRowSpans) return;
    const body = rail.rows[0].cells[1];
    const first = map.get(body[0]?.id);
    if (body.length !== 3 || !first || !Number.isFinite(first.baselinePt)) return;
    let height = 3; // Compact native cell end and table separator, in twips.
    for (const p of body) {
      const f = map.get(p.id);
      if (p.kind !== "paragraph" || !p.exactLineHeightPt || p.beforeMm ||
          p.runs.length !== 1 || !f || f.lines < 1 || f.lines > 6 || f.text !== p.runs[0].text) return;
      height += Math.round(p.exactLineHeightPt * 20) * f.lines + twips(p.afterMm);
    }
    rows.push({y:first.baselinePt,height});
  }
  const deficits = rows.slice(0,-1).map((r,i) => Math.round(20*(rows[i+1].y-r.y))-r.height);
  if (deficits.some(d => d < 0 || d > 40)) return;
  const entryDrift = Math.min(80,deficits.reduce((sum,d)=>sum+d,0));
  const plan: { p: Paragraph; twip: number }[] = [];
  for (const section of sections) {
    if (section.kind !== "section" || section.width !== "full" || !section.blocks.length ||
        section.contentIndentMm || !section.id.startsWith("cv.section.")) return;
    const p = section.heading;
    if (!p || p.beforeMm !== 0 || p.align !== "left" || p.role !== "heading" ||
        p.flowSurface?.variant !== "rule" || p.fieldControls || p.controlPlacement ||
        p.runs.length !== 1 || p.list) return;
    const f = map.get(p.id);
    if (!f || f.lines !== 1 || f.text.trim().toUpperCase() !== p.runs[0].text.trim().toUpperCase() ||
        !Number.isFinite(f.sectionMarginTopMm) || f.sectionMarginTopMm! < .6 ||
        f.sectionMarginTopMm! > 1.8) return;
    const index = fields.indexOf(f);
    if (index <= 0 || !Number.isFinite(f.firstTopPt)) return;
    const previous = Math.max(...fields.slice(0,index).map(x=>x.lastBottomPt!));
    const gap = f.firstTopPt! - previous;
    if (gap < 1 || gap > 15) return;
    // Preserve the ink gap, allowing for the native heading's built-in gap.
    // Only the first heading follows the accumulated dated-row shortfall.
    const lead = Math.round(20*Math.max(0,Math.min(6.5,gap-1)));
    plan.push({p,twip: lead + (plan.length === 0 ? entryDrift : 0)});
  }
  const lastInk = Math.max(...fields.map(f => f.lastBottomPt!));
  const finalFields = walkBlocks([sections.at(-1)!]).filter(b => b.kind === "paragraph").map(p => map.get(p.id));
  if (!finalFields.length || finalFields.some(f => !f) ||
      !finalFields.some(f => f?.lastBottomPt === lastInk)) return;
  const growthPt = plan.reduce((sum, item) => sum + item.twip / 20, 0);
  const footPt = (part.page.heightMm - part.page.margins.bottom) * 72 / 25.4;
  if (!Number.isFinite(footPt) || lastInk + growthPt + 14 > footPt) return;
  for (const {p, twip} of plan) p.beforeMm = twip * 25.4 / 1440;
}
