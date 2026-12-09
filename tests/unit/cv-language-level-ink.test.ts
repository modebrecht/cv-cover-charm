import { expect, test } from "bun:test";
import { cvPinnedRegularWordAdvance } from "../../src/lib/docx-next/cv-regular-advance";
import { projectLanguageLevelInk } from "../../src/lib/docx-next/cv-language-level-ink";
import type { DocumentPart, Paragraph, TableBlock } from "../../src/lib/docx-next/model";

const id = "cv.entry.sprachen:en";
function field(key: string, text: string, bold: boolean): Paragraph {
  return {
    id: id + "." + key, kind: "paragraph", role: "body", align: "left",
    beforeMm: 0, afterMm: .5, lineHeight: 1.25, exactLineHeightPt: 12.4,
    keepNext: false, keepLines: false,
    runs: [{ id: id + "." + key, text, style: {
      font: "Arial", sizePt: 10.5, color: "111111", bold, italic: false, underline: false,
    }}],
  };
}
function fixture() {
  const label = field("name", "Englisch", true);
  const level = field("level", "Gut in Wort und Schrift", false);
  const rail: TableBlock = {
    id: id + ".languageRow", kind: "table", widths: [1, 1], columnWidthsMm: [27, null],
    rows: [{ cells: [[label], [level]], keepTogether: true }],
  };
  const cv = {
    id: "cv", page: { widthMm: 210, heightMm: 297, margins: { left: 20, right: 20, top: 20, bottom: 20 } },
    layout: { mode: "classic" }, blocks: [{kind: "section", width: "full", id: "cv.section.sprachen", blocks: [rail]}],
  } as DocumentPart;
  const widthPt = cvPinnedRegularWordAdvance(level.runs[0].text)![0].prefix * 10.5 * .94;
  return { label, level, rail, cv, evidence: [{id: level.id, text: level.runs[0].text, widthPt}] };
}
test("proofed language text fits without touching its label, font or flow height", () => {
  const {cv, rail, level, label, evidence} = fixture();
  const old=structuredClone(label);
  projectLanguageLevelInk(cv, evidence);
  expect(level.runs[0].style.horizontalScalePct).toBeGreaterThanOrEqual(90);
  expect(level.runs[0].style.horizontalScalePct).toBeLessThan(99);
  expect(level.exactLineHeightPt).toBe(12.4);
  expect(level.runs[0].style.font).toBe("Arial");
  expect(label).toEqual(old);
  expect(rail.columnWidthsMm).toEqual([27, null]);
});
test("keep narrow or unverified rows untouched", () => {
  for (const mutate of [
    (f: ReturnType<typeof fixture>) => { f.rail.columnWidthsMm = [130, null]; },
    (f: ReturnType<typeof fixture>) => { f.evidence[0].text += " (B2)"; },
    (f: ReturnType<typeof fixture>) => { f.level.runs[0].style.horizontalScalePct = 95; },
  ]) {
    const f=fixture();
    mutate(f);
    const old=structuredClone(f.level);
    projectLanguageLevelInk(f.cv,f.evidence);
    expect(f.level).toEqual(old);
  }
});
