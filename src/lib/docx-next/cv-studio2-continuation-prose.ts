import { tableColumnWidths } from "./layouts";
import type { InteriorTextMetrics } from "./interior-metrics";
import type { DocumentPart, Paragraph } from "./model";
import { cvPinnedRegularWordAdvance } from "./cv-regular-advance";
import { twips } from "./xml";

type Flow = NonNullable<InteriorTextMetrics["cvPageFlow"]>;
type NativeAdvance = NonNullable<ReturnType<typeof cvPinnedRegularWordAdvance>>;

function simulateNativeLines(tokens: NativeAdvance[], space: NativeAdvance, face: number, cap: number) {
  const lines: number[] = [];
  let width = 0;
  for (const token of tokens) {
    const next = token[face].full;
    if (next > cap) return [];
    if (width > 0 && width + space[face].full + next > cap) {
      lines.push(width);
      width = next;
    } else width += (width > 0 ? space[face].full : 0) + next;
  }
  return [...lines, width];
}

/** Keep an editable, naturally wrapped three-line practice description from
 * carrying a fourth, short line into every later rubric. The known native
 * faces must independently predict that one overflow; preserve width, text,
 * line pitch, title, date and the physical sheet. */
export function projectStudioTwoContinuationProse(part: DocumentPart, flow: Flow) {
  if (part.id !== "cv" || part.layout.mode !== "classic" || part.page.heightMm !== 297 ||
      flow.pages !== 2 || flow.measuredBaselinesByPage?.length !== 2 || flow.freeReference) return;
  const cut = part.blocks.findIndex(b => b.kind === "page-break");
  if (cut < 0 || part.blocks[cut].id !== "cv.classic.page.2" ||
      part.blocks.slice(cut + 1).some(b => b.kind === "page-break")) return;
  const cont = part.blocks[cut + 1];
  if (cont?.kind !== "section" || !cont.id.startsWith("cv.section.erfahrung.continuation.") ||
      cont.heading || cont.width !== "full" || cont.contentIndentMm ||
      cont.blocks.length < 3 || cont.blocks.length > 8) return;
  const page = flow.measuredBaselinesByPage[1];
  const known = new Map(page.map(f => [f.id, f]));
  if (known.size !== page.length) return;
  const width = part.page.widthMm - part.page.margins.left - part.page.margins.right;
  const space = cvPinnedRegularWordAdvance(" ");
  if (!space) return;
  const fixes: {p: Paragraph; scale: number}[] = [];
  for (const entry of cont.blocks) {
    const rail = entry.kind === "entry" && entry.blocks.length === 1 ? entry.blocks[0] : undefined;
    if (rail?.kind !== "table" || rail.id !== entry.id + ".dateRail" || rail.position ||
        rail.bodyBoundary || rail.compactReadingBoundaries !== "one-twip" ||
        rail.rows.length !== 1 || rail.rows[0].cells.length !== 2 ||
        rail.rows[0].cellDecorations || rail.rows[0].cellRowSpans) return;
    const body = rail.rows[0].cells[1];
    const prose = body[2];
    if (body.length !== 3 || prose?.kind !== "paragraph" || prose.id !== entry.id + ".description" ||
        prose.align !== "left" || prose.role !== "body" || prose.list || prose.flowSurface ||
        prose.runs.length !== 1 || prose.fieldControls || prose.controlPlacement ||
        prose.bottomRule || prose.leadingRule || prose.beforeMm || prose.rightIndentMm ||
        Math.round((prose.exactLineHeightPt ?? 0) * 20) !== 286) continue;
    const f = known.get(prose.id);
    const {text, style} = prose.runs[0];
    if (!f || f.text !== text || f.lines !== 3 || !Number.isFinite(f.firstWidthPt) ||
        !f.sizePt || Math.abs(f.sizePt - 10.5) > .18 ||
        !["Trebuchet MS","Arial"].includes(style.font) ||
        Math.round(style.sizePt * 2) !== 21 || style.bold || style.italic ||
        style.trackingPt || style.underline || style.allCaps || style.backgroundColor ||
        style.baselineLiftHalfPt || (style.horizontalScalePct ?? 100) !== 100 ||
        /(^ | $|  |[\r\n\t\u00a0\u00ad])/u.test(text)) continue;
    const words = text.split(" ");
    if (words.length < 20 || words.length > 45) continue;
    const native = words.map(cvPinnedRegularWordAdvance);
    if (native.some(w=>!w)) continue;
    const tokens = native as NativeAdvance[];
    let column: number;
    try {
      [,column] = tableColumnWidths(rail, rail.widthMm ?? width - (rail.indentMm ?? 0));
    } catch {
      continue;
    }
    const capacityPt = (twips(column) - 2 * twips(rail.decoration?.paddingXMm ?? 2) -
      twips(prose.indentMm ?? 0)) / 20;
    if (capacityPt < 252 || capacityPt > 265 || (f.firstWidthPt! < .82 * capacityPt || f.firstWidthPt! > capacityPt + 2)) continue;
    const cap = capacityPt / 10.5;
    const prior = [0,1].map(face=>simulateNativeLines(tokens, space, face, cap));
    if (prior.some(lines=>lines.length !== 4) ||
        Math.min(...prior.map(lines=>lines[3])) > cap*.25 ||
        Math.max(...prior.map(lines=>lines[3])) > cap*.52) continue;
    for(let scale=98;scale>=90;scale--){
      const finalCap=(capacityPt - 1.5) / (10.5*scale/100);
      const after=[0,1].map(face=>simulateNativeLines(tokens, space, face, finalCap));
      if(after.every(lines=>lines.length === 3 && lines[2] >= cap*.35)) {
        fixes.push({p:prose,scale}); break;
      }
    }
  }
  if (fixes.length !== 1) return;
  const {p,scale} = fixes[0];
  p.runs[0].style = {...p.runs[0].style, horizontalScalePct: scale};
}
