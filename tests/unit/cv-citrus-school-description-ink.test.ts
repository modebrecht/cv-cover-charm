import { expect, test } from "bun:test";
import { applyOpeningRoleOptics, validOpeningRoleOptics } from "../../src/lib/docx-next/cv-opening-role-optics";
import type { Paragraph } from "../../src/lib/docx-next/model";

const text = "Im Wahlfach Technik ein Modell aus Karton gebaut.";
const row = (id: string): Paragraph => ({
  kind: "paragraph", id, role: "body", align: "left", beforeMm: 0, afterMm: 0,
  exactLineHeightPt: 12.72348, indentMm: 4.5, lineHeight: 1.2, keepNext: false,
  keepLines: false, runs: [{ id: "value", text, style: {
    font: "Arial", sizePt: 9.45, color: "111111", bold: false, italic: false,
    underline: false, horizontalScalePct: 113,
  }}],
});
const witness = { cohort: "citrus", text, pitch: 254, observedLines: 1, oldLift: undefined,
  oldWidth: 113, lift: 2, factor: 100 } as const;

test("aligns one editable Citrus school line without changing any box metric", () => {
  const p = row("cv.entry.schule:practice-semester.description");
  const before = structuredClone(p);
  expect(applyOpeningRoleOptics(p, witness)).toBe(true);
  expect(validOpeningRoleOptics(p, "citrus")).toBe(true);
  expect(validOpeningRoleOptics(p, "gallery")).toBe(false);
  expect(p.runs[0].style.baselineLiftHalfPt).toBe(2);
  delete p.runs[0].style.baselineLiftHalfPt;
  expect(p).toEqual(before);
});

test("Citrus school evidence cannot change practice, width or wrapped text", () => {
  expect(applyOpeningRoleOptics(row("cv.entry.erfahrung:praktikum.description"), witness)).toBe(false);
  expect(applyOpeningRoleOptics(row("cv.entry.schule:s1.description"), { ...witness, factor: 96 })).toBe(false);
  expect(applyOpeningRoleOptics(row("cv.entry.schule:s1.description"), { ...witness, observedLines: 2 })).toBe(false);
});
