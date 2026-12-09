import { expect, test } from "bun:test";
import {
  CV_SIDEBAR_HEADING_LANES,
  projectCvSidebarHeadingCadence,
} from "../../src/lib/docx-next/cv-sidebar-heading-cadence";
import type { DocumentPart, Paragraph, TableBlock } from "../../src/lib/docx-next/model";

function fixture() {
  const proof = CV_SIDEBAR_HEADING_LANES.map((lane, i) =>
    lane.map((name) => ({
      id: `cv.section.${name}.heading`,
      text: name,
      sourceSizePt: i === 0 ? 11.04 : 12.24,
      leadingPt: i === 0 ? 11.81 : 13.1,
    })),
  );
  const content: Paragraph[][] = proof.map((lane) =>
    lane.map((p) => ({
      id: p.id,
      kind: "paragraph",
      role: "heading",
      align: "left",
      beforeMm: 0,
      afterMm: 0.59,
      rightIndentMm: 6.5,
      lineHeight: 224 / 240,
      runs: [
        {
          id: p.id + ".value",
          text: p.text,
          style: { font: "Trebuchet MS", sizePt: 11, bold: true, color: "111111", trackingPt: 0.4 },
        },
      ],
    })),
  );
  const table: TableBlock = {
    kind: "table",
    id: "cv.sidebar",
    widths: [56, 8, 110],
    rows: [{ cells: [content[0], [], content[1]] }],
  };
  const part = {
    id: "cv",
    layout: { mode: "sidebar", side: "left" },
    blocks: [table],
  } as DocumentPart;
  return { proof, content, part };
}

test("resolves both measured compact heading lanes to exact native cadence", () => {
  const { proof, content, part } = fixture();
  projectCvSidebarHeadingCadence(part, proof);
  expect(content[0].map((p) => p.exactLineHeightPt)).toEqual([12, 12, 12, 12]);
  expect(content[1].map((p) => p.exactLineHeightPt)).toEqual([11.5, 11.5, 11.5]);
  expect(content.flat().every((p) => p.runs[0].style.sizePt === 11 && p.beforeMm === 0)).toBe(true);
});

test("keeps the whole lane unchanged when one heading is author-styled", () => {
  const { proof, content, part } = fixture();
  content[0][2].runs[0].style.trackingPt = 0.15;
  const snapshot = structuredClone(part);
  projectCvSidebarHeadingCadence(part, proof);
  expect(part).toEqual(snapshot);
});
