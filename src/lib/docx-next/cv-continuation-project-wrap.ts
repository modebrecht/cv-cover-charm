import { tableColumnWidths } from "./layouts";
import type { InteriorTextMetrics } from "./interior-metrics";
import type { DocumentPart } from "./model";
import { twips } from "./xml";

type Flow = NonNullable<InteriorTextMetrics["cvPageFlow"]>;

/** Match a measured natural project wrap, without writing breaks or
 * narrowing the shared editable date/title/place cell. */
export function projectStudioTwoContinuationProjectWrap(part: DocumentPart, flow: Flow) {
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.pages !== 2 ||
      flow.freeReference || !flow.continuationProjectWrap) return;
  const seams = part.blocks.map((b,i) => b.kind === "page-break" ? i : -1).filter(i=>i>=0);
  if (seams.length !== 1 || part.blocks[seams[0]].id !== "cv.classic.page.2") return;
  const group = part.blocks.at(-1);
  if (group?.kind !== "section" || group.startPage !== 1 || group.width !== "full" ||
      group.contentIndentMm || !/^cv[.]section[.]custom:[^.]+$/.test(group.id) ||
      group.blocks.length !== 1) return;
  const entry = group.blocks[0];
  if (entry.kind !== "entry" || entry.blocks.length !== 1) return;
  const table = entry.blocks[0];
  if (table.kind !== "table" || table.id !== entry.id + ".dateRail" || table.position ||
      table.bodyBoundary || table.rows.length !== 1 || table.rows[0].cells.length !== 2 ||
      table.rows[0].cellDecorations || table.rows[0].cellRowSpans) return;
  const body = table.rows[0].cells[1], prose = body.at(-1);
  if (body.length !== 3 || prose?.kind !== "paragraph" || prose.id !== entry.id + ".description" ||
      prose.align !== "left" || prose.role !== "body" || prose.runs.length !== 1 || prose.list ||
      prose.flowSurface || prose.fieldControls || prose.controlPlacement || prose.bottomRule ||
      prose.leadingRule || prose.rightIndentMm || !prose.exactLineHeightPt) return;
  const info = flow.continuationProjectWrap[prose.id], { text, style } = prose.runs[0];
  if (!info || info.text !== text || info.lines.length !== 2 ||
      info.wordsPerLine.some(n=>n<2) || !info.lines[0].withNext ||
      Math.round(style.sizePt*2) !== 21 || style.bold || style.italic || style.allCaps ||
      style.trackingPt || style.horizontalScalePct || style.baselineLiftHalfPt ||
      style.underline || style.backgroundColor) return;
  const physical = part.page.widthMm-part.page.margins.left-part.page.margins.right;
  const [,width] = tableColumnWidths(table,table.widthMm??physical-(table.indentMm??0));
  const cap = (twips(width)-2*twips(table.decoration?.paddingXMm??2)-twips(prose.indentMm??0))/20;
  const fits = Math.max(...info.lines.flatMap(l=>l.nativeAdvancePerPt))*10.5;
  const spills = Math.min(...info.lines[0].withNext.nativeAdvancePerPt)*10.5;
  const lane = spills-4;
  const indent = cap-lane;
  if (cap < 245 || cap > 268 || lane-fits < 8 || indent < 16 || indent > 32 ||
      Math.abs(info.sourceLanePt-cap)>9) return;
  prose.rightIndentMm = indent*25.4/72;
}
