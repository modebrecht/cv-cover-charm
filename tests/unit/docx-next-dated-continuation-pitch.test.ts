import { applyCvDatedCompactPitch } from "../../src/lib/docx-next/cv-dated-compact-pitch";
import { expect, test } from "bun:test";
import {
  applyCvDatedContinuationPitch,
  type CvDatedContinuationPitch,
} from "../../src/lib/docx-next/cv-dated-continuation-pitch";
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
  const proof: CvDatedContinuationPitch = { stepMm: 15.37, rows: [] };
  const tails: Paragraph[] = [];
  const section: SectionBlock = {
    kind: "section",
    id: "cv.section.erfahrung.continuation.2",
    placement: "main",
    width: "full",
    startPage: 1,
    blocks: [],
  };
  const tables: TableBlock[] = [];
  for (let n = 0; n < 8; n++) {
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
    proof.rows.push({ id, fields });
  }
  part.blocks = [section];
  return { part, proof, tails, tables };
}
test("use only part of the measured native continuation gap, with no change to text", () => {
  const { part, proof, tails } = fixture();
  const old = structuredClone(tails);
  applyCvDatedContinuationPitch(part, part.blocks, 218, proof);
  for (let i = 0; i < tails.length; i++) {
    expect(tails[i].afterMm - old[i].afterMm).toBeCloseTo((15.37 - mm(818)) * 0.75, 4);
    expect(tails[i].runs).toEqual(old[i].runs);
  }
});
test("do not partially modify a tight page or an unproved or incompatible row", () => {
  for (const kind of ["tight", "stale", "table", "missing"] as const) {
    const { part, proof, tails, tables } = fixture();
    const old = structuredClone(tails);
    if (kind === "stale") proof.rows[3].fields[3].text += " länger";
    if (kind === "table") tables[3].compactReadingBoundaries = "half-point";
    if (kind === "missing") proof.rows.pop();
    applyCvDatedContinuationPitch(part, part.blocks, kind === "tight" ? 284 : 218, proof);
    expect(tails).toEqual(old);
  }
});

function compactFixture() {
  const { part, proof, tails, tables } = fixture();
  const [experience] = part.blocks as [SectionBlock];
  experience.id = "cv.section.erfahrung";
  experience.heading = {
    ...structuredClone(tails[0]),
    id: "cv.section.erfahrung.heading",
    beforeMm: 0,
  };
  part.blocks.unshift({ ...experience, id: "cv.section.schule", blocks: [] });
  return {
    part,
    proof: { ...proof, stepMm: mm(851), experienceLeadMm: 1.7 },
    tails,
    tables,
    heading: experience.heading,
  };
}

test("restore compact single-page spacing only on a proved one-line run", () => {
  const { part, proof, tails, heading } = compactFixture();
  const old = structuredClone(tails);
  applyCvDatedCompactPitch(part, 287, proof, 7);
  expect(heading.beforeMm).toBeCloseTo(mm(74), 4);
  for (const [i, tail] of tails.entries()) {
    expect(tail.afterMm - old[i].afterMm).toBeCloseTo(mm(31), 4);
    expect(tail.runs).toEqual(old[i].runs);
  }
});

test("do not restore compact pitch alongside a row floor or without measured room", () => {
  for (const kind of ["floor", "stale", "budget", "clearance", "lead"] as const) {
    const { part, proof, tails, heading, tables } = compactFixture();
    const old = structuredClone(tails);
    if (kind === "floor") tables[0].rows[0].minimumHeightMm = 18;
    if (kind === "stale") proof.rows[0].fields[3].text += " länger";
    if (kind === "lead") proof.experienceLeadMm = 0.4;
    applyCvDatedCompactPitch(
      part,
      kind === "clearance" ? 291.5 : 287,
      proof,
      kind === "budget" ? 1 : 7,
    );
    expect(heading.beforeMm).toBe(0);
    expect(tails).toEqual(old);
  }
});

test("use a rendered surface's owned padding as heading lead, and restore only the native row cadence", () => {
  const { part, proof, tails, heading } = compactFixture();
  const old = structuredClone(tails);
  heading.minimumLineHeightPt = 10;
  heading.flowSurface = {
    widthMm: 45,
    rowWidthMm: 170,
    heightMm: 6,
    paddingXMm: 0,
    paddingYMm: 1.25,
    ink: "111111",
    outlineMm: 0,
  };
  applyCvDatedCompactPitch(part, 287, proof, 7);
  expect(heading.beforeMm).toBe(0);
  expect(heading.flowSurface.paddingYMm).toBe(1.25);
  expect(tails.map((p, i) => p.afterMm - old[i].afterMm)).toEqual(
    old.map((p) => p.afterMm + mm(32) - p.afterMm),
  );
  expect(tails.map((p) => p.runs)).toEqual(old.map((p) => p.runs));
});
