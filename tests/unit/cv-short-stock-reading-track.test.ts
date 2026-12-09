import { expect, test } from "bun:test";
import { projectShortCvReadingTrack } from "../../src/lib/docx-next/cv-native-baseline";
import type { InteriorTextMetrics } from "../../src/lib/docx-next/interior-metrics";
import type { DocumentPart, Paragraph } from "../../src/lib/docx-next/model";

function stock() {
  const rows: Paragraph[] = [
    ["cv.entry.sprachen:de.level", "Muttersprache und Alltag"],
    ["cv.entry.referenzen:ref.role", "Klassenlehrperson Sekundarschule"],
    ["cv.entry.erfahrung:other.description", "Dies ist ein anderes Feld"],
  ].map(([id, text]) => ({
    id, kind: "paragraph", role: "body", align: "left", beforeMm: 0, afterMm: 0,
    lineHeight: 1.2, exactLineHeightPt: 13.15, keepNext: false, keepLines: false,
    runs: [{id, text, style: {font: "Trebuchet MS", color: "111111", sizePt: 11, horizontalScalePct: 102}}],
  }));
  const part = {id: "cv", layout: {mode: "classic"}, page: {widthMm: 210, heightMm: 297,
    margins: {top: 20, bottom: 20, left: 20, right: 20}}, blocks: rows} as DocumentPart;
  const flow = {pages: 1, measuredBaselines: rows.map((p, i) => ({
    id: p.id, text: p.runs[0].text, lines: 1, baselinePt: 25 + i * 20,
    toLastOriginPt: [112, 152, 105][i], firstWidthPt: [118, 158, 111][i],
  }))} as NonNullable<InteriorTextMetrics["cvPageFlow"]>;
  return { part, flow, rows };
}
test("short measured tracks change width only when multiple real roles agree", () => {
  const {part, flow, rows} = stock();
  const before = structuredClone(rows);
  projectShortCvReadingTrack(part, flow);
  expect(rows[0].runs[0].style.horizontalScalePct).toBeLessThan(102);
  expect(rows[1].runs[0].style.horizontalScalePct).toBeLessThan(102);
  expect(rows[2]).toEqual(before[2]);
  for (let i = 0; i < 2; i++)
    rows[i].runs[0].style.horizontalScalePct = before[i].runs[0].style.horizontalScalePct;
  expect(rows).toEqual(before);
});
test("wrapped, duplicate or decorated roles do not establish a cohort", () => {
  for (const flag of ["wrapped", "duplicate", "decorated", "two-page", "no-lane"]) {
    const {part, flow, rows} = stock();
    if (flag === "wrapped") flow.measuredBaselines![0].lines = 2;
    if (flag === "duplicate") flow.measuredBaselines!.push(flow.measuredBaselines![0]);
    if (flag === "decorated") rows[0].runs[0].style.backgroundColor = "000000";
    if (flag === "two-page") flow.pages = 2;
    if (flag === "no-lane") part.page.margins.right = 160;
    const before = structuredClone(rows);
    projectShortCvReadingTrack(part, flow);
    expect(rows).toEqual(before);
  }
});
