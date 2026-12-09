import { cvPinnedBoldWordAdvance } from "./cv-bold-advance";
import type { InteriorTextMetrics } from "./interior-metrics";
import { walkBlocks, type DocumentPart } from "./model";

type Flow = NonNullable<InteriorTextMetrics["cvPageFlow"]>;

/** The browser's zoomed label uses a wider single-line track than the native
 * letterforms. Fit the editable Word run to the authored width without
 * altering font size, tracking, paragraph pitch or the continuation. */
export function projectZoomedCvDocumentTitle(part: DocumentPart, flow: Flow) {
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.pages !== 2 ||
      flow.measuredBaselinesByPage?.length !== 2 || flow.freeReference) return;
  const seam = part.blocks.findIndex(b => b.kind === "page-break" && b.pageBreakBefore);
  if (seam < 0 || part.blocks[seam].id !== "cv.classic.page.2" ||
      part.blocks.filter(b => b.kind === "page-break").length !== 1) return;
  const opening = walkBlocks(part.blocks.slice(0, seam));
  const id = "cv.documentTitle";
  const titles = opening.filter(b => b.id === id);
  const [title] = titles;
  const source = flow.measuredBaselinesByPage[0].filter(f => f.id === id);
  const [seen] = source;
  if (opening.some(b => b.kind === "image" || b.kind === "paragraph-frame") ||
      titles.length !== 1 || source.length !== 1 || title?.kind !== "paragraph" ||
      title.role !== "title" || title.align !== "left" || title.runs.length !== 1 ||
      title.beforeMm || title.indentMm || title.rightIndentMm || title.list ||
      title.flowSurface || title.leadingRule || title.bottomRule || title.ruleColor ||
      title.fieldControls || title.controlPlacement || title.measuredInlineRule ||
      Math.round((title.exactLineHeightPt ?? 0)*20) !== 445 ||
      seen.lines !== 1 || !Number.isFinite(seen.sizePt) ||
      Math.abs(seen.sizePt! - 13.5) > .12 || !Number.isFinite(seen.leadingPx) ||
      Math.abs(seen.leadingPx! - 27) > .1 ||
      !Number.isFinite(seen.firstWidthPt) || !Number.isFinite(seen.toLastOriginPt)) return;
  const run = title.runs[0], s = run.style;
  const text = run.text.toLocaleUpperCase("de-CH");
  const count = Array.from(text).length;
  if (text !== seen.text || count < 8 || count > 18 ||
      /^[\s]|[\s]$|[\t\r\n]/.test(text) ||
      !/^(Arial|Trebuchet MS|Times New Roman|Cabin)$/.test(s.font) ||
      !s.bold || s.italic || !s.allCaps || s.underline || s.backgroundColor ||
      Math.round(s.sizePt*2) !== 24 || Math.round((s.trackingPt ?? 0)*20) !== 29 ||
      s.horizontalScalePct !== undefined || s.baselineLiftHalfPt !== undefined) return;
  const target = seen.firstWidthPt!;
  const prefix = seen.toLastOriginPt!;
  const rightSpace = (part.page.widthMm - part.page.margins.right)*72/25.4 - (seen.xPt ?? NaN);
  if (!Number.isFinite(rightSpace) || target < 85 || target > 151 ||
      target-prefix < 4 || target-prefix > 18 || target + 12 > rightSpace) return;
  const track = (count-1)*1.45;
  const faces = cvPinnedBoldWordAdvance(text)?.map(a=>({
    full: a.full*12 + track, prefix: a.prefix*12 + track,
  }));
  if (!faces || faces.some(f=>target/f.full < 1.16 || target/f.full > 1.34)) return;
  const [primary,fallback] = faces;
  const factor = Math.min(123, Math.round(100*target/(.65*primary.full+.35*fallback.full)));
  if (factor < 114 || faces.some(f =>
      f.full*factor/100 + 7 > rightSpace ||
      Math.abs(f.full*factor/100-target) >= target-f.full-6 ||
      Math.abs(f.prefix*factor/100-prefix) >= Math.abs(f.prefix-prefix)-5)) return;
  run.style = {...s, horizontalScalePct: factor};
}
