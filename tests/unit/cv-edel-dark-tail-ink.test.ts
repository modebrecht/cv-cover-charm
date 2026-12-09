import { expect, test } from "bun:test";
import {
  applyVerifiedContinuationBodyInk,
  canProjectContinuationBodyInk,
  validContinuationBodyInk,
} from "../../src/lib/docx-next/cv-continuation-body-ink";
import type { Paragraph } from "../../src/lib/docx-next/model";

const text = "Dokumentation der Messwerte ergänzt.";
const row = (): Paragraph => ({
  kind: "paragraph", id: "cv.entry.custom:project:fieldwork.description",
  role: "body", align: "left", beforeMm: 0, afterMm: 0, lineHeight: 1.2,
  exactLineHeightPt: 14.6124, keepNext: false, keepLines: true,
  runs: [{ id: "body", text, style: {
    font: "Times New Roman", bold: false, italic: false, underline: false,
    sizePt: 10.5, color: "111111",
  }}],
});
const pass = { text, pitch: 292, lift: 1, profile: "edel-dark-tail" as const };

test("Edel Dark proof authorizes measured native ink without changing its line box", () => {
  const p = row(), before = structuredClone(p);
  expect(canProjectContinuationBodyInk(p, pass)).toBe(true);
  applyVerifiedContinuationBodyInk(p, pass);
  expect(validContinuationBodyInk(p)).toBe(true);
  expect(p).toEqual({ ...before, runs: [{ ...before.runs[0], style: {
    ...before.runs[0].style, baselineLiftHalfPt: 1,
  }}]});
  p.runs[0].text += " Mehr Text.";
  expect(validContinuationBodyInk(p)).toBe(false);
});

test("Edel Dark proof rejects a wrong role, lift, glyph fit or line pitch", () => {
  expect(canProjectContinuationBodyInk({ ...row(), id: "cv.entry.custom:project:fieldwork.date" }, pass)).toBe(false);
  expect(canProjectContinuationBodyInk(row(), { ...pass, lift: 2 })).toBe(false);
  expect(canProjectContinuationBodyInk({ ...row(), exactLineHeightPt: 14 }, pass)).toBe(false);
  const p = row();
  p.runs[0].style.horizontalScalePct = 89;
  expect(canProjectContinuationBodyInk(p, pass)).toBe(false);
});

test("wider stock title fits remain distinct from ordinary project prose", () => {
  const prose = row();
  prose.runs[0].style.horizontalScalePct = 123;
  expect(canProjectContinuationBodyInk(prose, pass)).toBe(false);
  const title = { ...row(), id: "cv.entry.custom:project:fieldwork.title", exactLineHeightPt: 15.594 };
  title.runs[0].style.bold = true;
  title.runs[0].style.horizontalScalePct = 129;
  const proof = {...pass, pitch: 312, lift: 2};
  expect(canProjectContinuationBodyInk(title, proof)).toBe(true);
  title.runs[0].style.horizontalScalePct = 130;
  expect(canProjectContinuationBodyInk(title, proof)).toBe(false);
});
