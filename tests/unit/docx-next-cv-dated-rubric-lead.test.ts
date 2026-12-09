import { expect, test } from "bun:test";
import { applyMeasuredCvDatedRubricLead } from "../../src/lib/docx-next/cv-dated-rubric-lead";
import type { Paragraph, SectionBlock } from "../../src/lib/docx-next/model";

function p(id: string, text: string, beforeMm = 0): Paragraph {
  return {
    kind: "paragraph",
    id,
    runs: [
      {
        id: id + ".value",
        text,
        style: {
          font: "Trebuchet MS",
          sizePt: 10,
          color: "000000",
          bold: false,
          italic: false,
          underline: false,
        },
      },
    ],
    role: "body",
    align: "left",
    beforeMm,
    afterMm: 0,
    lineHeight: 1.2,
    keepNext: false,
    keepLines: false,
  };
}

const description = "cv.entry.schule:main.description";
const heading = "cv.section.erfahrung.heading";
const source = { [heading]: { previousId: description, previousText: "Wahlfach", leadMm: 1.1 } };

function rows(): [SectionBlock, SectionBlock] {
  return [
    {
      kind: "section",
      id: "cv.section.schule",
      width: "full",
      startPage: 1,
      blocks: [
        {
          kind: "entry",
          id: "cv.entry.schule:main",
          blocks: [
            {
              kind: "table",
              id: "cv.entry.schule:main.dateRail",
              widths: [1, 2],
              rows: [
                {
                  cells: [[p("cv.entry.schule:main.date", "2024")], [p(description, "Wahlfach")]],
                  keepTogether: true,
                },
              ],
            },
          ],
        },
      ],
    },
    {
      kind: "section",
      id: "cv.section.erfahrung",
      width: "full",
      startPage: 1,
      heading: p(heading, "Schnuppertage", 3),
      blocks: [],
    },
  ];
}
test("cap only the native lead attached to the measured preceding editable date row", () => {
  const blocks = rows();
  applyMeasuredCvDatedRubricLead(blocks, source);
  expect(blocks[1].heading?.beforeMm).toBeCloseTo(1.25, 6);
  expect(blocks[0]).toEqual(rows()[0]);
});
test("stale text, page changes, native measured headings and smaller leads keep their layout", () => {
  const old = rows();
  const stale = structuredClone(old);
  applyMeasuredCvDatedRubricLead(stale, {
    [heading]: { ...source[heading], previousText: "Veraltet" },
  });
  expect(stale).toEqual(old);
  for (const configure of [
    (last: SectionBlock) => {
      last.startPage = 2;
    },
    (last: SectionBlock) => {
      last.heading!.minimumLineHeightPt = 12;
    },
    (last: SectionBlock) => {
      last.heading!.beforeMm = 0.5;
    },
    (last: SectionBlock) => {
      last.width = "half";
    },
  ]) {
    const blocks = rows();
    configure(blocks[1]);
    const before = structuredClone(blocks);
    applyMeasuredCvDatedRubricLead(blocks, source);
    expect(blocks).toEqual(before);
  }
});
