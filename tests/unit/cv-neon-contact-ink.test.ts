import { expect, test } from "bun:test";
import { applyNeonContactInk, validNeonContactInk } from "../../src/lib/docx-next/cv-neon-contact-ink";
import type { Paragraph } from "../../src/lib/docx-next/model";

function example() {
  const ids = ["address", "place", "phone", "email", "geburtsdatum"];
  const text = ["Wiesenweg 9", "4500 Solothurn", "079 555 12 34", "nora@example.test", "21.04.2011"];
  return ids.map((id, i) => {
    const birth = i === 4;
    const row: Paragraph = {
      kind: "paragraph", id: "cv.person." + id, role: "body", align: "left", beforeMm: 0, afterMm: 0,
      exactLineHeightPt: birth ? 13.55 : 14, lineHeight: 1, keepNext: false, keepLines: false,
      runs: [{ id, text: birth ? "Geburtsdatum: " + text[i] : text[i],
        style: { font: "Arial", color: "111111", sizePt: 11.4, bold: birth, italic: false, underline: false } }],
    };
    return { row, source: { text: text[i], lines: 1, residualPt: birth ? -2.45 : -2.06,
      xPt: birth ? 484 : 405, widthPt: 61 } };
  });
}
test("applies the measured contact offset to editable ink, not to paragraph geometry", () => {
  const rows = example(), old = structuredClone(rows);
  applyNeonContactInk(rows);
  expect(rows.every(({ row }) => validNeonContactInk(row))).toBe(true);
  const copy = structuredClone(rows);
  for (const { row } of copy) {
    expect(validNeonContactInk(row)).toBe(false);
    delete row.runs[0].style.baselineLiftHalfPt;
  }
  expect(copy).toEqual(old);
});
test("does not move a mismatched, custom or wrapped contact lane", () => {
  for (const mutate of [
    (e: ReturnType<typeof example>) => { e[0].source.residualPt = -1.2; },
    (e: ReturnType<typeof example>) => { e[2].source.xPt += 1; },
    (e: ReturnType<typeof example>) => { e[3].source.lines = 2; },
    (e: ReturnType<typeof example>) => { e[4].source.text = "25.03.2010"; },
    (e: ReturnType<typeof example>) => { e[0].row.runs[0].style.baselineLiftHalfPt = -2; },
  ]) {
    const rows = example();
    mutate(rows);
    const before = structuredClone(rows);
    applyNeonContactInk(rows);
    expect(rows).toEqual(before);
    expect(rows.some(({ row }) => validNeonContactInk(row))).toBe(false);
  }
});
