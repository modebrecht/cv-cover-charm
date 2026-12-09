import { expect, test } from "bun:test";
import { stabilizeMeasuredBriefBirthPitch, validMeasuredBriefBirthPitch } from "../../src/lib/docx-next/cv-brief-birth-pitch";
import type { InteriorTextMetrics } from "../../src/lib/docx-next/interior-metrics";
import type { DocumentPart, Paragraph, TableBlock } from "../../src/lib/docx-next/model";
import { paragraph } from "../../src/lib/docx-next/native-text";

function fixture() {
  const mm = (twips: number) => twips * 25.4 / 1440;
  const make = (suffix: string, text: string): Paragraph => ({
    kind: "paragraph", id: "cv.person." + suffix, role: "body", align: "left",
    beforeMm: mm(77), afterMm: mm(34), lineHeight: 1.2, keepNext: false, keepLines: false,
    runs: [{ id: suffix, text, style: {font: "Trebuchet MS", sizePt: 10.5, color: "111111"} }],
  });
  const label = make("geburtsdatum.label", "Geburtsdatum:");
  const value = { ...make("geburtsdatum", "14. August 2010"), exactLineHeightPt: 14.85 };
  const table: TableBlock = {
    kind: "table", id: "cv.person.contact", widths: [1550, 2765], widthMm: mm(4315),
    decoration: { paddingXMm: 0, paddingYMm: 0 },
    rows: [
      { keepTogether: true, cells: [[], []] },
      { keepTogether: true, cells: [[], []] },
      { keepTogether: true, cells: [[label], [value]] },
    ],
  };
  const part: DocumentPart = {
    id: "cv", layout: { mode: "classic", side: "left", sidebarFraction: .3 },
    page: { widthMm: 210, heightMm: 297, margins: {top: 20, right: 20, bottom: 20, left: 20},
      headerDistanceMm: 5, footerDistanceMm: 5 },
    artwork: [], header: [], footer: [], chrome: { borderWidthMm: 0 },
    blocks: [{ kind: "section", id: "cv.section.person", placement: "main", width: "full", startPage: 1, blocks: [table] },
      { kind: "page-break", id: "cv.classic.page.2", pageBreakBefore: true }],
  };
  const flow: NonNullable<InteriorTextMetrics["cvPageFlow"]> = {
    pages: 2, fields: {}, measuredBaselinesByPage: [[{id: value.id, text: value.runs[0].text,
      lines: 1, baselinePt: 130}], []],
  };
  return {part, flow, label, value, table};
}

test("stabilizes both cells on the witnessed glyph baseline without changing editability", () => {
  const {part, flow, label, value} = fixture();
  const before = structuredClone(part);
  stabilizeMeasuredBriefBirthPitch(part, flow);
  for (const row of [label, value]) {
    expect(paragraph(row)).toContain('w:line="297" w:lineRule="exact"');
    expect(paragraph(row)).toContain('<w:position w:val="4"/>');
    expect(validMeasuredBriefBirthPitch(row, row.runs[0])).toBe(true);
    const clone = structuredClone(row);
    expect(validMeasuredBriefBirthPitch(clone, clone.runs[0])).toBe(false);
    delete row.runs[0].style.baselineLiftHalfPt;
  }
  delete label.exactLineHeightPt;
  expect(part).toEqual(before);
});

test("leaves changed source, wrapping, tight cells and a missing break untouched", () => {
  for (const modify of [
    ({flow}: ReturnType<typeof fixture>) => { flow.measuredBaselinesByPage![0][0].text = "5. Mai 2009"; },
    ({flow}: ReturnType<typeof fixture>) => { flow.measuredBaselinesByPage![0][0].lines = 2; },
    ({table}: ReturnType<typeof fixture>) => { table.widths = [1400, 2915]; },
    ({part}: ReturnType<typeof fixture>) => { part.blocks.pop(); },
  ]) {
    const target = fixture();
    modify(target);
    const before = structuredClone(target.part);
    stabilizeMeasuredBriefBirthPitch(target.part, target.flow);
    expect(target.part).toEqual(before);
  }
});
