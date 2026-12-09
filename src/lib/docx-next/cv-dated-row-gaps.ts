import type { CvDateAdvance } from "./cv-date-advance.browser";
import { NATIVE_BOUNDARY_HEIGHT_MM } from "./flow-boundaries";
import type { Paragraph, TableBlock } from "./model";

export type DatedRowGaps = {
  tailMm: number;
  fields: { id: string; text: string; afterMm: number }[];
};

/** Keep the finished date rail a native, expandable two-cell table. Its authored
 * row gap already includes the space taken by both native boundary paragraphs. */
export function applyDatedRowGaps(
  block: TableBlock,
  measured: DatedRowGaps,
  compact: boolean,
): boolean {
  if (
    block.position ||
    block.rows.length !== 1 ||
    !block.id.endsWith(".dateRail") ||
    !Number.isFinite(measured.tailMm) ||
    measured.tailMm < 0 ||
    measured.tailMm > 5
  )
    return false;
  const [date, body] = block.rows[0].cells;
  if (
    block.rows[0].cells.length !== 2 ||
    date.length !== 1 ||
    date[0].id !== block.id.slice(0, -9) + ".date" ||
    body.length === 0 ||
    body.length !== measured.fields.length
  )
    return false;
  const matches = body.every((p, i): p is Paragraph => {
    const field = measured.fields[i];
    return (
      p.kind === "paragraph" &&
      p.id === field.id &&
      Number.isFinite(field.afterMm) &&
      field.afterMm >= 0 &&
      field.afterMm <= 4 &&
      p.runs
        .map((r) => r.text)
        .join("")
        .trim() === field.text
    );
  });
  if (!matches) return false;
  body.forEach((p, i) => {
    p.afterMm = measured.fields[i].afterMm;
  });
  const boundary = compact ? NATIVE_BOUNDARY_HEIGHT_MM / 20 : NATIVE_BOUNDARY_HEIGHT_MM;
  block.afterMm = Math.max(0, measured.tailMm - 2 * boundary);
  return true;
}

/** Reuse the native gutter without shifting the adjacent story, and limit
 * compression to the reviewed Word range. No hard line breaks or font changes. */
export function fitMeasuredCvDateRail(
  block: TableBlock,
  measured: CvDateAdvance | undefined,
  options: { measuredSidebar?: boolean } = {},
): boolean {
  if (
    !measured ||
    /[\r\n]/.test(measured.text) ||
    block.position ||
    !block.id.endsWith(".dateRail") ||
    block.rows.length !== 1 ||
    !block.columnWidthsMm?.[0] ||
    block.columnWidthsMm[1] !== null
  )
    return false;
  const [dateCell, body] = block.rows[0].cells;
  const date = dateCell?.[0];
  if (
    block.rows[0].cells.length !== 2 ||
    dateCell.length !== 1 ||
    date?.kind !== "paragraph" ||
    date.id !== block.id.slice(0, -9) + ".date" ||
    date.runs.length !== 1
  )
    return false;
  const run = date.runs[0];
  if (run.text.trim() !== measured.text || run.style.trackingPt) return false;
  const cell = block.rows[0].cellDecorations?.[0];
  const padding = cell?.paddingXMm ?? block.decoration?.paddingXMm ?? 0;
  const paddingLeft = cell?.paddingLeftMm ?? padding;
  const paddingRight = cell?.paddingRightMm ?? padding;
  const widthPt = ((block.columnWidthsMm[0] - paddingLeft - paddingRight) * 72) / 25.4;
  const baseSize = Math.round(run.style.sizePt * 2) / 2;
  const maxScale = run.style.horizontalScalePct ?? 100;
  const advancePerPt = run.style.bold
    ? (measured.boldAdvancePerPt ?? measured.advancePerPt)
    : measured.advancePerPt;
  const advance = baseSize * advancePerPt;
  if (
    ![advance, widthPt, maxScale].every((n) => Number.isFinite(n) && n > 0) ||
    (advance * maxScale) / 100 + 1.15 <= widthPt
  )
    return false;
  const paragraphs = body.filter((item): item is Paragraph => item.kind === "paragraph");
  const gap =
    paragraphs.length && paragraphs.length === body.length
      ? Math.min(...paragraphs.map((p) => p.indentMm ?? 0))
      : 0;
  // Keep a visible gutter and use no more than half a point of size reserve
  // for a compact date that was demonstrably one line in the source.
  const candidate = (sizePt: number, reservePt = 1.15) => {
    const ink = sizePt * advancePerPt;
    const delta = Math.max(
      0,
      Math.min(gap - 0.65, (((ink * maxScale) / 100 + reservePt - widthPt) * 25.4) / 72),
    );
    const scale = Math.min(
      maxScale,
      Math.floor(((widthPt + (delta * 72) / 25.4 - reservePt) * 100) / ink),
    );
    return { sizePt, delta, scale };
  };
  const original = candidate(baseSize);
  let fit = original.scale < 90 && baseSize >= 10 ? candidate(baseSize - 0.5) : original;
  // In the measured zero-gutter sidebar rail, sometimes the only usable
  // reserve is inside the last twip-rounded cell. Keep at least a quarter
  // point clear and retain the same 90% width and 9.5pt minimum.
  if (
    options.measuredSidebar &&
    fit.scale < 90 &&
    baseSize >= 10 &&
    !gap &&
    !paddingLeft &&
    !paddingRight
  )
    fit = candidate(baseSize - 0.5, 0.25);
  if (fit.scale < 90) return false;
  if (fit.delta > 0.05) {
    block.columnWidthsMm[0] += fit.delta;
    paragraphs.forEach((p) => {
      p.indentMm = (p.indentMm ?? 0) - fit.delta;
    });
  }
  run.style = {
    ...run.style,
    ...(fit.sizePt < baseSize ? { sizePt: fit.sizePt } : {}),
    ...(fit.scale !== maxScale ? { horizontalScalePct: fit.scale } : {}),
  };
  return true;
}
