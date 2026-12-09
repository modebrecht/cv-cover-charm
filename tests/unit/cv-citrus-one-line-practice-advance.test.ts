import { expect, test } from "bun:test";
import { planCitrusOneLinePracticeAdvance } from "../../src/lib/docx-next/cv-opening-practice-ink";
import type { Paragraph } from "../../src/lib/docx-next/model";

const text = "Material bereitgestellt, sortiert und wieder versorgt.";
const paragraph: Paragraph = {
  kind: "paragraph", id: "cv.entry.erfahrung:short.description", role: "body",
  align: "left", beforeMm: 0, afterMm: 0, exactLineHeightPt: 12.72, lineHeight: 1.2,
  keepNext: false, keepLines: false, runs: [{ id: "short", text, style: {
    font: "Arial", sizePt: 9.45, bold: false, italic: false, underline: false,
    color: "111111", horizontalScalePct: 113,
  }}],
};
const sample = { text, lines: 1, firstWidthPt: 222.7, toLastOriginPt: 220.2 };

test("predicts a bounded regular-text width which improves both native faces", () => {
  expect(planCitrusOneLinePracticeAdvance(paragraph, sample, 145)).toBe(102);
  expect(paragraph.runs[0].style.horizontalScalePct).toBe(113);
});

test("keeps a wrapped line, near-full cell, changed text, or already matching lane intact", () => {
  expect(planCitrusOneLinePracticeAdvance(paragraph, { ...sample, lines: 2 }, 145)).toBeUndefined();
  expect(planCitrusOneLinePracticeAdvance(paragraph, sample, 96)).toBeUndefined();
  expect(planCitrusOneLinePracticeAdvance(paragraph, { ...sample, text: text + "?" }, 145)).toBeUndefined();
  expect(planCitrusOneLinePracticeAdvance(paragraph, { ...sample, firstWidthPt: 250, toLastOriginPt: 247 }, 145)).toBeUndefined();
});
