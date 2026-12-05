import type { CvPersonalHeaderMetrics } from "./interior-metrics";
import type { TableBlock } from "./model";

/** Recover the authored left track only if it was smaller in native Word
 * and all editable values on the right demonstrably still fit. */
export function widenMeasuredCvContactTrack(
  table: TableBlock,
  authored: NonNullable<CvPersonalHeaderMetrics["authoredTrack"]>,
): boolean {
  const columns = table.columnWidthsMm;
  const old = columns?.[0],
    width = table.widthMm,
    next = authored.offsetMm;
  if (
    table.id !== "cv.person.contact" ||
    table.position ||
    !columns ||
    !old ||
    !width ||
    columns.length !== 2 ||
    columns[1] !== null ||
    ![old, width, next].every(Number.isFinite) ||
    next - old <= 0.25 ||
    next - old > 5 ||
    next > width * 0.6
  )
    return false;
  const need = new Set(Object.keys(authored.right));
  if (!need.size) return false;
  for (const row of table.rows) {
    if (row.cells.length !== 2 || row.cellDecorations || row.cellRowSpans) return false;
    const right = row.cells[1];
    if (!right.length) continue;
    if (right.length !== 1 || row.spanContactColumns) return false;
    const p = right[0];
    if (p.kind !== "paragraph" || p.runs.length !== 1 || !need.delete(p.id)) return false;
    const run = p.runs[0],
      m = authored.right[p.id];
    if (
      !m ||
      !Number.isFinite(m.advancePerPt) ||
      m.advancePerPt <= 0 ||
      run.text.trim() !== m.text ||
      /[\r\n]/.test(run.text) ||
      run.style.trackingPt ||
      run.style.allCaps ||
      p.indentMm ||
      p.rightIndentMm
    )
      return false;
    const nativePt = Math.round(run.style.sizePt * 2) / 2;
    const required = nativePt * m.advancePerPt * ((run.style.horizontalScalePct ?? 100) / 100);
    const available = ((width - next - 2 * (table.decoration?.paddingXMm ?? 2)) * 72) / 25.4;
    if (!Number.isFinite(required) || required + 3 > available) return false;
  }
  if (need.size) return false;
  columns[0] = next;
  return true;
}
