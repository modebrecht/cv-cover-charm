import { expect, test } from "bun:test";
import { applyMeasuredCvDatedRowFootprints } from "../../src/lib/docx-next/cv-dated-row-footprint";
import type { DocumentPart, Paragraph, TableBlock } from "../../src/lib/docx-next/model";
import { twips } from "../../src/lib/docx-next/xml";

const id = "cv.entry.erfahrung:record";
function field(key: string, line: number, after: number): Paragraph {
  return {
    kind: "paragraph",
    id: id + "." + key,
    exactLineHeightPt: line / 20,
    afterMm: (after * 25.4) / 1440,
    beforeMm: 0,
    align: "left",
    role: "body",
    lineHeight: 1.3,
    keepNext: false,
    keepLines: false,
    runs: [
      {
        id: key,
        text: key,
        style: {
          font: "Trebuchet MS",
          sizePt: 11,
          color: "111111",
          bold: false,
          italic: false,
          underline: false,
        },
      },
    ],
  };
}
const proof = {
  inkBottomMm: 245,
  rows: {
    [id]: {
      heightMm: 22.2,
      body: ["title", "place", "description"].map((key, i) => ({
        id: id + "." + key,
        text: key,
        lines: i === 2 ? 2 : 1,
      })),
    },
  },
};

function fixture(): { part: DocumentPart; rail: TableBlock } {
  const rail: TableBlock = {
    kind: "table",
    id: id + ".dateRail",
    widths: [1, 1],
    compactReadingBoundaries: "one-twip",
    rows: [
      {
        cells: [
          [field("date", 264, 28)],
          [field("title", 310, 28), field("place", 276, 28), field("description", 291, 34)],
        ],
        keepTogether: false,
      },
    ],
  };
  const part = {
    id: "cv",
    layout: { mode: "classic" },
    page: {
      heightMm: 297,
      margins: { bottom: 20 },
    },
    blocks: [rail],
  } as DocumentPart;
  return { part, rail };
}
test("reserve the two-line native footprint without changing text or split settings", () => {
  const { part, rail } = fixture();
  const before = structuredClone(rail);
  applyMeasuredCvDatedRowFootprints(part, proof);
  expect(twips(rail.rows[0].minimumHeightMm!)).toBe(1259);
  expect(rail.rows[0].cells).toEqual(before.rows[0].cells);
  expect(rail.rows[0].keepTogether).toBe(false);
});
test("leave tight pages, stale content and incompatible native rows alone", () => {
  for (const change of [
    (f: typeof proof, _rail: TableBlock) => {
      f.inkBottomMm = 271;
    },
    (f: typeof proof, _rail: TableBlock) => {
      f.rows[id].body[2].text += " changed";
    },
    (f: typeof proof, _rail: TableBlock) => {
      f.rows[id].heightMm = 10;
    },
    (_f: typeof proof, rail: TableBlock) => {
      (rail.rows[0].cells[1][2] as Paragraph).beforeMm = 1;
    },
    (_f: typeof proof, rail: TableBlock) => {
      rail.rows[0].minimumHeightMm = 10;
    },
  ]) {
    const { part, rail } = fixture();
    const p = structuredClone(proof);
    change(p, rail);
    const before = structuredClone(rail);
    applyMeasuredCvDatedRowFootprints(part, p);
    expect(rail).toEqual(before);
  }
});
