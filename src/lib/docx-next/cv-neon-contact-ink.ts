import type { Paragraph } from "./model";
import { twips } from "./xml";

const ids = [
  "cv.person.address", "cv.person.place", "cv.person.phone", "cv.person.email",
  "cv.person.geburtsdatum",
] as const;
const normalize = (text: string) => text.normalize("NFKC").replace(/\s+/gu, "").toLocaleLowerCase("de");
type MeasuredRow = Readonly<{ text: string; lines: number; residualPt: number; xPt: number; widthPt: number }>;
const witness = new WeakMap<Paragraph, MeasuredRow>();

function supported(row: Paragraph, source: MeasuredRow, i: number) {
  const style = row.runs[0]?.style;
  const birth = i === 4;
  if (row.id !== ids[i] || row.role !== "body" || row.align !== "left" ||
      row.list || row.flowSurface || row.bottomRule || row.ruleColor ||
      row.fieldControls || row.controlPlacement || row.runs.length !== 1 || !style ||
      !row.exactLineHeightPt || twips(row.beforeMm) !== 0 ||
      Math.round(row.exactLineHeightPt * 20) !== (birth ? 271 : 280) ||
      Math.round(style.sizePt * 2) !== 23 || style.bold !== birth || style.italic ||
      style.underline || style.allCaps || style.backgroundColor ||
      source.lines !== 1 || ![source.residualPt, source.xPt, source.widthPt].every(Number.isFinite) ||
      source.residualPt < (birth ? -2.8 : -2.35) || source.residualPt > (birth ? -2.25 : -1.8) ||
      source.widthPt < 20 || source.widthPt > (birth ? 65 : 105) ||
      !source.text.trim() || source.text.length > 32 || /[\r\n\t]/u.test(row.runs[0].text)) return false;
  const text = normalize(row.runs[0].text), measured = normalize(source.text);
  return birth
    ? /^\d{2}\.\d{2}\.\d{4}$/.test(measured) && text === "geburtsdatum:" + measured
    : text === measured;
}

/** Project the common two-point contact offset without moving line boxes. */
export function applyNeonContactInk(rows: ReadonlyArray<{ row: Paragraph; source: MeasuredRow }>) {
  if (rows.length !== ids.length || rows.some(({ row, source }, i) =>
      row.runs[0]?.style.baselineLiftHalfPt !== undefined || !supported(row, source, i))) return;
  const first = rows[0].source;
  if (rows.slice(1, 4).some(({ source }) =>
    Math.abs(source.xPt - first.xPt) > .12 || Math.abs(source.residualPt - first.residualPt) > .16
  ) || rows[4].source.xPt - first.xPt < 55 || rows[4].source.xPt - first.xPt > 89) return;
  for (const { row, source } of rows) {
    witness.set(row, Object.freeze({ ...source }));
    row.runs[0].style = { ...row.runs[0].style, baselineLiftHalfPt: -4 };
  }
}

export function validNeonContactInk(row: Paragraph) {
  const i = ids.findIndex((id) => id === row.id);
  const source = witness.get(row);
  return i >= 0 && source !== undefined && row.runs[0]?.style.baselineLiftHalfPt === -4 &&
    supported(row, source, i);
}
