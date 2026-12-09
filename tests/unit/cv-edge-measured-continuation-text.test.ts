import { expect, test } from "bun:test";
import {
  projectEdgeContinuationText,
  provenEdgeContinuationRun,
  validEdgeContinuationText,
} from "../../src/lib/docx-next/cv-edge-continuation-text";
import { paragraph } from "../../src/lib/docx-next/native-text";
import type { DocumentPart, Paragraph } from "../../src/lib/docx-next/model";

type Trial = [string, string, number, boolean, number, number, number, boolean?];
const visible: Trial[] = [
  ["cv.section.sprachen.heading", "Sprachen", 67.77, true, 244, 21, 100, true],
  ["cv.section.hobbys.heading", "Hobbys & Interessen", 146.52, true, 244, 21, 100, true],
  ["cv.section.staerken.heading", "Stärken", 58.5, true, 244, 21, 100, true],
  ["cv.section.referenzen.heading", "Referenzen", 82.25, true, 244, 21, 100, true],
  ["cv.section.custom:umwelt.heading", "Projekte", 65.46, true, 244, 21, 100, true],
  ["cv.entry.sprachen:de.name", "Deutsch", 43.48, true, 275, 24, 95],
  ["cv.entry.sprachen:de.level", "Muttersprache", 72.72, false, 278, 23, 96],
  ["cv.entry.sprachen:en.name", "Englisch", 42.73, true, 275, 24, 95],
  ["cv.entry.sprachen:en.level", "Gut in Wort und Schrift", 115.46, false, 278, 23, 96],
  ["cv.entry.referenzen:ref.role", "Lehrperson Berufswahl", 109.46, false, 276, 23, 95],
  ["cv.entry.referenzen:ref.contact", "Auf Anfrage", 55.48, false, 285, 23, 95],
  ["cv.entry.custom:umwelt:bach.title", "Messprojekt am Bach", 123.7, true, 310, 27, 96],
];
function fixture() {
  const paragraphs: Paragraph[] = visible.map(([id, text, , bold, pitch, font, width, head]) => ({
    kind: "paragraph", id, role: head ? "heading" : "body",
    align: "left", beforeMm: 0, afterMm: 1, lineHeight: 1, exactLineHeightPt: pitch / 20,
    keepNext: Boolean(head), keepLines: true,
    runs: [{
      id: id + ".text", fieldId: id, text,
      style: { font: "Trebuchet MS", color: "222222", bold, sizePt: font / 2,
        horizontalScalePct: width, allCaps: Boolean(head), italic: false, underline: false,
        trackingPt: head ? 1.15 : 0 },
    }],
  }));
  const visibleMarks = visible.map(([id, text, firstWidthPt, , , , , head], index) => ({
    id, text: head ? text.toLocaleUpperCase("de-CH") : text, firstWidthPt,
    lines: 1, baselinePt: 60 + 16 * index,
  }));
  const filler = Array.from({ length: 8 }, (_, i) => ({
    id: "unaffected-field-" + i, text: "Unchanged", firstWidthPt: 52,
    lines: 1, baselinePt: 300 + 10 * i,
  }));
  const flow = { pages: 2, measuredBaselinesByPage: [[], [...visibleMarks, ...filler]] };
  const cv = { id: "cv", layout: { mode: "classic" },
    blocks: [{ kind: "page-break", id: "cv.classic.page.2", pageBreakBefore: true }, ...paragraphs] } as DocumentPart;
  return { cv, paragraphs, flow, visibleMarks };
}
test("measured Edge continuation changes native text ink, not text, line boxes or spacing", () => {
  const { cv, paragraphs, flow } = fixture();
  const before = structuredClone(cv);
  projectEdgeContinuationText(cv, flow);
  expect(paragraphs[0].runs[0].style.horizontalScalePct).toBe(110);
  expect(paragraphs[5].runs[0].style.baselineLiftHalfPt).toBe(-1);
  expect(validEdgeContinuationText(paragraphs[5], "edge")).toBe(true);
  expect(validEdgeContinuationText(paragraphs[5], "gallery")).toBe(false);
  const title = paragraphs.at(-1)!;
  expect(title.runs[0].style.horizontalScalePct).toBe(89);
  expect(provenEdgeContinuationRun(title.runs[0])).toBe(true);
  expect(provenEdgeContinuationRun(structuredClone(title.runs[0]))).toBe(false);
  expect(paragraph(title)).toContain('<w:w w:val="89"/>');
  const normalized = structuredClone(cv);
  for (let i = 1; i < normalized.blocks.length; i++) {
    const a = normalized.blocks[i];
    const b = before.blocks[i];
    if (a.kind !== "paragraph" || b.kind !== "paragraph") throw new Error("fixture");
    a.runs[0].style = b.runs[0].style;
  }
  expect(normalized).toEqual(before);
});
test("does not retune custom text or an unmeasured row", () => {
  for (const mutate of [
    (f: ReturnType<typeof fixture>) => { f.visibleMarks[4].text = "Andere Rubrik"; },
    (f: ReturnType<typeof fixture>) => { f.visibleMarks[4].lines = 2; },
    (f: ReturnType<typeof fixture>) => { f.paragraphs[4].runs[0].style.trackingPt = .5; },
  ]) {
    const f = fixture(); mutate(f);
    const before = structuredClone(f.cv);
    projectEdgeContinuationText(f.cv, f.flow);
    expect(f.cv).toEqual(before);
  }
});
