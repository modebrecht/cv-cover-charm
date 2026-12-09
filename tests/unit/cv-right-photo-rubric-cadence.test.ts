import { expect, test } from "bun:test";
import {
  CV_RIGHT_PHOTO_RUBRICS,
  projectRightPhotoRubricCadence,
} from "../../src/lib/docx-next/cv-sidebar-heading-cadence";
import type { DocumentPart, Paragraph, TableBlock } from "../../src/lib/docx-next/model";

function fixture(ratio: number) {
  const rows: Paragraph[] = CV_RIGHT_PHOTO_RUBRICS.map((role) => ({
    id: `cv.section.${role}.heading`,
    kind: "paragraph",
    role: "heading",
    align: "left",
    exactLineHeightPt: undefined,
    beforeMm: 0,
    afterMm: 0.6,
    lineHeight: 224 / 240,
    runs: [
      {
        id: role,
        text: role,
        style: { font: "Trebuchet MS", bold: true, sizePt: 11, color: "111111" },
      },
    ],
  }));
  const t: TableBlock = {
    kind: "table",
    id: "cv.sidebar",
    widths: [110, 6, 54],
    rows: [{ cells: [[], [], rows] }],
  };
  const part = {
    id: "cv",
    layout: { mode: "sidebar", side: "right" },
    blocks: [t],
  } as DocumentPart;
  const proof = rows.map((p) => ({
    id: p.id,
    text: p.runs[0].text,
    leadingPt: 11.04 * ratio,
    sourceSizePt: 11.04,
  }));
  return { rows, part, proof };
}
test("uses the authored native cadence for all three compact photo-side rubrics", () => {
  for (const [ratio, pitch] of [
    [1.07, 12],
    [1.12, 12.5],
  ]) {
    const { rows, part, proof } = fixture(ratio);
    projectRightPhotoRubricCadence(part, proof);
    expect(rows.map((p) => p.exactLineHeightPt)).toEqual([pitch, pitch, pitch]);
    expect(rows.every((p) => p.afterMm === 0.6 && p.runs[0].style.sizePt === 11)).toBe(true);
  }
});
test("a customized rubric vetoes the whole group", () => {
  const { rows, part, proof } = fixture(1.07);
  rows[1].exactLineHeightPt = 13;
  const before = structuredClone(part);
  projectRightPhotoRubricCadence(part, proof);
  expect(part).toEqual(before);
});
