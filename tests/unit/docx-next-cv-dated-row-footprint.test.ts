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
      widthMm: 210,
      heightMm: 297,
      margins: { bottom: 20, left: 20, right: 20 },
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

test("a close two-line row on a compact sheet retains an editable native footprint", () => {
  const make = () => {
    const { part, rail } = fixture();
    part.page.margins.bottom = 5;
    rail.columnWidthsMm = [27, null];
    const packet = {
      inkBottomMm: 282,
      rows: {
        [id]: {
          ...structuredClone(proof.rows[id]),
          oneLineNative: { advancePerPt: 35, widthMm: 139 },
        },
      },
    };
    const description = rail.rows[0].cells[1][2] as Paragraph;
    const heading = field("heading", 280, 24);
    heading.id = "cv.section.erfahrung.heading";
    part.blocks.unshift(heading);
    return { part, rail, description, heading, packet };
  };
  const { part, rail, description, heading, packet } = make();
  const original = structuredClone(description);
  applyMeasuredCvDatedRowFootprints(part, packet, 1);
  expect(twips(rail.rows[0].minimumHeightMm!)).toBe(1259);
  expect(description.afterMm).toBeCloseTo(original.afterMm + 0.38);
  expect(description.runs).toEqual(original.runs);
  expect(heading.beforeMm).toBe(1);
  const longer = make();
  longer.packet.rows[id].oneLineNative.advancePerPt = 45;
  applyMeasuredCvDatedRowFootprints(longer.part, longer.packet, 1);
  expect(longer.rail.rows[0].minimumHeightMm).toBeUndefined();
  expect(longer.heading.beforeMm).toBe(0);
  const full = make();
  full.packet.inkBottomMm = 291.8;
  applyMeasuredCvDatedRowFootprints(full.part, full.packet, 0);
  expect(full.rail.rows[0].minimumHeightMm).toBeUndefined();
  expect(full.heading.beforeMm).toBe(0);
});

test("restore a measured four-line footprint on a proven compact sheet without locking text", () => {
  const { part, rail, heading, packet, description } = denseFixture();
  const before = structuredClone(description.runs);
  applyMeasuredCvDatedRowFootprints(part, packet, 13);
  expect(twips(rail.rows[0].minimumHeightMm!)).toBe(1841 + twips(0.52));
  expect(heading.beforeMm).toBe(1.5);
  expect(description.runs).toEqual(before);
  expect(rail.rows[0].keepTogether).toBe(false);
});

test("reject a stale, duplicate, overfull or unfunded four-line footprint", () => {
  for (const option of ["stale", "duplicate", "overfull", "no reserve"] as const) {
    const { part, rail, heading, packet } = denseFixture();
    if (option === "stale") packet.rows[id].body[2].text += " changed";
    if (option === "duplicate") packet.rows["another"] = structuredClone(packet.rows[id]);
    if (option === "overfull") packet.inkBottomMm = 294;
    applyMeasuredCvDatedRowFootprints(part, packet, option === "no reserve" ? 2 : 13);
    expect(rail.rows[0].minimumHeightMm).toBeUndefined();
    expect(heading.beforeMm).toBe(0);
  }
});

function denseFixture() {
  const { part, rail } = fixture();
  part.page.margins.bottom = 5;
  const body = structuredClone(proof.rows[id].body);
  body[2].lines = 4;
  const packet = {
    inkBottomMm: 290,
    rows: {
      [id]: { heightMm: (1841 * 25.4) / 1440, body, preserveDenseFootprint: true as const },
    } as Record<string, { heightMm: number; body: typeof body; preserveDenseFootprint: true }>,
  };
  const headings = ["schule", "erfahrung", "sprachen", "referenzen"].map((rubric) => ({
    ...field("heading", 280, 24),
    id: `cv.section.${rubric}.heading`,
  }));
  part.blocks.unshift(...headings);
  for (let i = 0; i < 7; i++)
    part.blocks.push({
      ...field("description", 279, 28),
      id: `cv.entry.erfahrung:other-${i}.description`,
    });
  return {
    part,
    rail,
    heading: headings[0],
    packet,
    description: rail.rows[0].cells[1][2] as Paragraph,
  };
}
