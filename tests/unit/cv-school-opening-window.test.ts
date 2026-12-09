import { expect, test } from "bun:test";
import { projectMeasuredSchoolOpeningWindow } from "../../src/lib/docx-next/cv-native-baseline";
import type { InteriorTextMetrics } from "../../src/lib/docx-next/interior-metrics";
import type { DocumentPart, Paragraph, SectionBlock } from "../../src/lib/docx-next/model";

function fixture(drift = 3.9) {
  const p = (
    id: string,
    text: string,
    before: number,
    exactLineHeightPt: number,
    heading = false,
  ): Paragraph => ({
    id,
    kind: "paragraph",
    role: heading ? "heading" : "body",
    align: "left",
    beforeMm: (before * 25.4) / 1440,
    afterMm: 0,
    lineHeight: 1,
    exactLineHeightPt,
    runs: [
      { id, text, style: { font: "Trebuchet MS", sizePt: 10.5, bold: heading, color: "111111" } },
    ],
  });
  const school = p("cv.section.schule.heading", "Schulbildung", 115, 12.2, true);
  const practice = p("cv.section.erfahrung.heading", "Praktika", 0, 12.2, true);
  const row: SectionBlock = {
    kind: "section",
    id: "cv.section.schule",
    heading: school,
    width: "full",
    startPage: 1,
    placement: "main",
    blocks: [p("education", "Schulbildung", 0, 14)],
  };
  const next: SectionBlock = {
    kind: "section",
    id: "cv.section.erfahrung",
    heading: practice,
    width: "full",
    startPage: 1,
    placement: "main",
    blocks: [p("job", "Lernwerkstatt", 0, 14), p("work", "Projekt", 0, 14)],
  };
  const part = {
    id: "cv",
    page: { widthMm: 210, heightMm: 297, margins: { top: 20, left: 20, right: 20, bottom: 20 } },
    layout: { mode: "classic" },
    blocks: [row, next],
  } as DocumentPart;
  const flow: NonNullable<InteriorTextMetrics["cvPageFlow"]> = {
    pages: 1,
    fields: {},
    measuredBaselines: [
      { id: school.id, text: "Schulbildung", lines: 1, baselinePt: 72.21 - drift },
      { id: practice.id, text: "Praktika", lines: 1, baselinePt: 98.41 },
    ],
  };
  return { part, flow, school, practice };
}
test("transfers an excess measured school lead but holds the following body in place", () => {
  const { part, flow, school, practice } = fixture();
  const total = school.beforeMm + practice.beforeMm;
  projectMeasuredSchoolOpeningWindow(part, flow);
  expect(school.beforeMm).toBeLessThan(total - 1);
  expect(practice.beforeMm).toBeGreaterThan(1);
  expect(school.beforeMm + practice.beforeMm).toBeCloseTo(total, 7);
});
test("does not retune an early school row or an authored intervening section", () => {
  const { part, flow } = fixture(-4);
  const old = structuredClone(part);
  projectMeasuredSchoolOpeningWindow(part, flow);
  expect(part).toEqual(old);
});
