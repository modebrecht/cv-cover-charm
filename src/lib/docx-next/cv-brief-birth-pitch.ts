import { cvPinnedRegularWordAdvance } from "./cv-regular-advance";
import type { InteriorTextMetrics } from "./interior-metrics";
import { tableColumnWidths } from "./layouts";
import type { DocumentPart, Paragraph } from "./model";

type Flow = NonNullable<InteriorTextMetrics["cvPageFlow"]>;
type Run = Paragraph["runs"][number];
const fitted = new WeakMap<Paragraph, Run>();
const normalize = (text: string) => text.normalize("NFKC").replace(/\s+/g, " ").trim();

export function validMeasuredBriefBirthPitch(row: Paragraph, run: Run) {
  return fitted.get(row) === run && run.style.baselineLiftHalfPt === 4 &&
    Math.round((row.exactLineHeightPt ?? 0) * 20) === 297;
}

/** Avoid font-dependent line-box growth in the stock two-column birth row.
 * Preserve the value's authored pitch and the glyph position of both cells. */
export function stabilizeMeasuredBriefBirthPitch(part: DocumentPart, flow: Flow) {
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.pages !== 2 ||
      flow.freeReference || flow.measuredBaselinesByPage?.length !== 2) return;
  const seam = part.blocks.findIndex(block => block.kind === "page-break");
  if (seam < 0 || part.blocks[seam].id !== "cv.classic.page.2" ||
      part.blocks.slice(seam + 1).some(block => block.kind === "page-break")) return;
  const person = part.blocks.slice(0, seam).find(block => block.id === "cv.section.person");
  const table = person?.kind === "section" && person.blocks.length === 1 ? person.blocks[0] : undefined;
  if (table?.kind !== "table" || table.id !== "cv.person.contact" || !table.widthMm ||
      table.position || table.rows.length !== 3) return;
  const birth = table.rows[2];
  if (birth.cells.length !== 2 || birth.cellDecorations || birth.cellRowSpans || birth.spanContactColumns ||
      birth.cells.some(cell => cell.length !== 1)) return;
  const [[label], [value]] = birth.cells;
  if (label.kind !== "paragraph" || value.kind !== "paragraph" ||
      label.id !== "cv.person.geburtsdatum.label" || value.id !== "cv.person.geburtsdatum" ||
      label.runs[0]?.text !== "Geburtsdatum:" || label.lineHeight !== 1.2 ||
      label.minimumLineHeightPt !== undefined || label.exactLineHeightPt !== undefined ||
      value.exactLineHeightPt === undefined || Math.round(value.exactLineHeightPt * 20) !== 297 ||
      label.beforeMm !== value.beforeMm || label.afterMm !== value.afterMm) return;
  const page = flow.measuredBaselinesByPage[0];
  const source = page.filter(field => field.id === value.id);
  if (source.length !== 1 || source[0].lines !== 1 ||
      normalize(source[0].text) !== normalize(value.runs[0]?.text ?? "")) return;
  const widths = tableColumnWidths(table, table.widthMm);
  const pad = table.decoration?.paddingXMm ?? 2;
  const paragraphs = [label, value];
  if (!paragraphs.every((row, i) => {
    if (row.runs.length !== 1 || row.flowSurface || row.list) return false;
    const {text, style} = row.runs[0];
    if (!text || /[\r\n\t]/.test(text) || style.bold || style.italic || style.allCaps || style.underline ||
        style.baselineLiftHalfPt !== undefined || style.horizontalScalePct || style.trackingPt ||
        Math.round(style.sizePt * 2) !== 21 || !/^(Arial|Trebuchet MS)$/.test(style.font)) return false;
    const advance = cvPinnedRegularWordAdvance(text);
    const availablePt = (widths[i] - 2 * pad - (row.indentMm ?? 0) - (row.rightIndentMm ?? 0)) * 72 / 25.4;
    return advance?.every(face => face.full * 10.5 + 2 <= availablePt);
  })) return;
  label.exactLineHeightPt = value.exactLineHeightPt;
  for (const row of paragraphs) {
    const run = row.runs[0];
    run.style = {...run.style, baselineLiftHalfPt: 4};
    fitted.set(row, run);
  }
}
