import { expect, test } from "bun:test";
import { cvDateBackdropRun, projectCvDateBackdrops, type CvDateBackdropProof } from "../../src/lib/docx-next/cv-date-backdrop";
import type { DocumentPart, Paragraph, TableBlock } from "../../src/lib/docx-next/model";

const id = "cv.entry.schule:sek.date";
function fixture() {
  const date: Paragraph = {
    kind: "paragraph", id, role: "body", align: "left", lineHeight: 1.35,
    beforeMm: 0, afterMm: .45, exactLineHeightPt: 11.95, keepNext: false, keepLines: false,
    runs: [{ id, text: "2024–2027", style: {
      font: "Trebuchet MS", color: "5D5D5D", sizePt: 11, bold: true, italic: false, underline: false,
    }}],
  };
  const rail: TableBlock = {
    kind: "table", id: "cv.entry.schule:sek.dateRail", widths: [1, 1], columnWidthsMm: [24.3, null],
    decoration: { paddingXMm: 0, paddingYMm: 0 },
    rows: [{ cells: [[date], [{ ...date, id: "cv.entry.schule:sek.title" }]], keepTogether: true }],
  };
  const part = {
    id: "cv", layout: {mode:"classic"}, page: {widthMm:210, heightMm:297, margins:{left:20, right:20, top:20, bottom:20}},
    blocks: [{ kind: "section", id: "cv.section.schule", startPage: 1, width: "full", blocks: [rail] }],
  } as DocumentPart;
  const evidence: CvDateBackdropProof = {
    id, text: "2024–2027", xMm: 19.85, widthMm: 24.55, heightMm: 15, radiusMm: 7.5,
    textInsetMm: 1.5, textWidthMm: 18, color: "F4F4F4",
  };
  return { date, part, rail, evidence };
}

test("put a non-wrapping decorative capsule behind the same native date cell", () => {
  const { date, part, rail, evidence } = fixture();
  const old = structuredClone(date);
  projectCvDateBackdrops(part, [evidence]);
  expect(date.runs).toEqual(old.runs);
  expect(date.exactLineHeightPt).toEqual(old.exactLineHeightPt);
  expect(date.afterMm).toEqual(old.afterMm);
  expect(rail.columnWidthsMm).toEqual([24.3, null]);
  expect(date.indentMm).toBeCloseTo(1.35);
  const shape = cvDateBackdropRun(date, 12);
  expect(shape).toContain('behindDoc="1"');
  expect(shape).toContain('layoutInCell="1"');
  expect(shape).toContain("<wp:wrapNone/>");
  expect(shape).toContain('prst="roundRect"');
  expect(shape).not.toContain("2024");
});

test("do not project an unmatched date, uncertain width or unproven cell owner", () => {
  for (const mutate of [
    (f: ReturnType<typeof fixture>) => { f.evidence.text = "Seit 2022"; },
    (f: ReturnType<typeof fixture>) => { f.evidence.textWidthMm = 23; },
    (f: ReturnType<typeof fixture>) => { f.rail.columnWidthsMm = [30, null]; },
    (f: ReturnType<typeof fixture>) => { f.rail.rows[0].cells[0].push(structuredClone(f.date)); },
  ]) {
    const f = fixture();
    mutate(f);
    projectCvDateBackdrops(f.part, [f.evidence]);
    expect(f.date.dateBackdrop).toBeUndefined();
    expect(f.date.indentMm).toBeUndefined();
  }
});
