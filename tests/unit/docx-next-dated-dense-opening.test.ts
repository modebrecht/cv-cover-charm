import { expect, test } from "bun:test";
import {
  applyCvDatedOpeningRhythm,
  type CvDatedOpeningRhythm,
} from "../../src/lib/docx-next/cv-dated-dense-opening";
import type {
  DocumentPart,
  Paragraph,
  SectionBlock,
  TableBlock,
} from "../../src/lib/docx-next/model";

const mm = (twip: number) => (twip * 25.4) / 1440;
function fixture() {
  const part = {
    id: "cv",
    layout: { mode: "classic" },
    page: { widthMm: 210, heightMm: 297, margins: { bottom: 5 } },
  } as DocumentPart;
  const proof: CvDatedOpeningRhythm = { schoolLeadMm: 10.8, experienceLeadMm: 1.85, rows: [] };
  const tails: Paragraph[] = [];
  const section: SectionBlock = {
    kind: "section",
    id: "cv.section.erfahrung",
    placement: "main",
    width: "full",
    startPage: 1,
    blocks: [],
  };
  const tables: TableBlock[] = [];
  for (let n = 0; n < 9; n++) {
    const id = "cv.entry.erfahrung:job-" + n;
    const fields = [
      { id: id + ".date", text: "April 2026" },
      { id: id + ".title", text: "Praxistag " + n },
      { id: id + ".place", text: "Solothurn" },
      { id: id + ".description", text: "Ich arbeitete im Team." },
    ];
    const values = fields.map(
      (f, i): Paragraph => ({
        ...f,
        kind: "paragraph",
        role: "body",
        align: "left",
        lineHeight: 1,
        beforeMm: 0,
        afterMm: mm([0, 0, 28, 9][i]),
        exactLineHeightPt: [268, 268, 248, 263][i] / 20,
        keepLines: false,
        keepNext: false,
        runs: [
          {
            id: f.id + ".run",
            text: f.text,
            style: { font: "Trebuchet MS", sizePt: 10.5, color: "111111", bold: i === 1 },
          },
        ],
      }),
    );
    const table: TableBlock = {
      kind: "table",
      id: id + ".dateRail",
      widths: [1, 1],
      compactReadingBoundaries: "one-twip",
      rows: [{ cells: [[values[0]], values.slice(1)], keepTogether: false }],
    };
    section.blocks.push({ kind: "entry", id, blocks: [table] });
    tables.push(table);
    tails.push(values[3]);
    const lines = n % 3 === 2 ? 4 : 1;
    proof.rows.push({
      id,
      pitchMm: mm(818 + 263 * (lines - 1)) + 1.1,
      fields: fields.map((field, index) => ({ ...field, lines: index === 3 ? lines : 1 })),
    });
  }
  const heading = (id: string): Paragraph => ({
    ...tails[0],
    id,
    role: "heading",
    beforeMm: 0,
    afterMm: 0,
  });
  const school: SectionBlock = {
    ...section,
    id: "cv.section.schule",
    blocks: [],
    heading: heading("cv.section.schule.heading"),
  };
  section.heading = heading("cv.section.erfahrung.heading");
  part.blocks = [school, section];
  return { part, proof, tails, tables, school, section };
}
test("reserve part of the verified dense opening gap without changing editable rows", () => {
  const { part, proof, tails, school, section } = fixture();
  const old = structuredClone(tails);
  applyCvDatedOpeningRhythm(part, part.blocks, 290.4, proof);
  expect(school.heading!.beforeMm).toBeCloseTo(2.7);
  expect(section.heading!.beforeMm).toBeCloseTo(0.925);
  for (let i = 0; i < tails.length; i++) {
    expect(tails[i].afterMm - old[i].afterMm).toBeCloseTo(0.825);
    expect(tails[i].runs).toEqual(old[i].runs);
  }
});
test("retain the old dense flow if the measured rows disagree or the page has no room", () => {
  for (const kind of ["no clearance", "inconsistent pitch", "stale"] as const) {
    const { part, proof, tails, school } = fixture();
    const old = structuredClone(tails);
    if (kind === "inconsistent pitch") proof.rows[6].pitchMm += 0.4;
    if (kind === "stale") proof.rows[4].fields[3].text += " neu";
    applyCvDatedOpeningRhythm(part, part.blocks, kind === "no clearance" ? 291.5 : 290.4, proof);
    expect(school.heading!.beforeMm).toBe(0);
    expect(tails).toEqual(old);
  }
});
