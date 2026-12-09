import { expect, test } from "bun:test";
import {
  projectMasonryLanguageTrack,
  type CvMasonryLanguageTrack,
} from "../../src/lib/docx-next/cv-reading-columns";
import type {
  DocumentPart,
  Paragraph,
  TableBlock,
  SectionBlock,
} from "../../src/lib/docx-next/model";

function fixture(fallbackTooLong: boolean) {
  const proof: CvMasonryLanguageTrack = { offsetPt: 70.34, rows: [] };
  const tables: TableBlock[] = [];
  const labels = ["Deutsch", "Englisch", "Französisch"];
  const levels = ["Muttersprache", "Gut in Wort und Schrift", "Einfache Gespräche"];
  for (let i = 0; i < labels.length; i += 1) {
    const id = `cv.entry.sprachen:language-${i}`;
    const name = {
      id: id + ".name",
      text: labels[i],
      advancePerPt: fallbackTooLong && i === 2 ? 6.15 : 4.5,
    };
    const level = { id: id + ".level", text: levels[i], advancePerPt: 12 };
    const p = (id: string, text: string, bold: boolean): Paragraph => ({
      kind: "paragraph",
      id,
      role: "body",
      align: "left",
      lineHeight: 1,
      beforeMm: 0,
      afterMm: 0,
      exactLineHeightPt: 13.9,
      ...(bold ? {} : { indentMm: 5 }),
      runs: [{ id, text, style: { font: "Trebuchet MS", sizePt: 10.5, color: "111111", bold } }],
    });
    proof.rows.push({ name, level });
    tables.push({
      id: id + ".languageRow",
      kind: "table",
      widths: [1, 1],
      rows: [{ cells: [[p(name.id, name.text, true)], [p(level.id, level.text, false)]] }],
      columnWidthsMm: [24, null],
    });
  }
  const lang: SectionBlock = {
    id: "cv.section.sprachen",
    kind: "section",
    width: "full",
    placement: "main",
    startPage: 1,
    blocks: tables.map((t) => ({
      id: t.id.replace(/\.languageRow$/, ""),
      kind: "entry",
      blocks: [t],
    })),
  };
  const outer: TableBlock = {
    kind: "table",
    id: "cv.reading-columns:cv.section.sprachen|cv.section.hobbys",
    widths: [82, 6, 82],
    rows: [{ cells: [[lang], [], []] }],
  };
  const part = {
    id: "cv",
    layout: { mode: "classic" },
    page: { widthMm: 210, heightMm: 297, margins: { left: 20, right: 20 } },
    blocks: [{ kind: "group", id: outer.id + ".flow", startPage: 1, blocks: [outer] }],
  } as DocumentPart;
  return { part, tables, proof };
}

test("projects the same measured language-level start across the full Masonry group", () => {
  const { part, tables, proof } = fixture(false);
  const rows = tables.map((t) => structuredClone(t.rows));
  projectMasonryLanguageTrack(part, proof);
  for (const t of tables) expect(t.columnWidthsMm?.[0]).toBeCloseTo(19.83, 1);
  expect(tables.map((t) => t.rows)).toEqual(rows);
});

test("refuses to narrow any label if one would no longer fit the fallback font", () => {
  const { part, proof } = fixture(true);
  const before = structuredClone(part);
  projectMasonryLanguageTrack(part, proof);
  expect(part).toEqual(before);
});

test("reserves the measured room for one longer label across all rows", () => {
  const { part, tables, proof } = fixture(false);
  proof.rows[2].name.advancePerPt = 5.7;
  projectMasonryLanguageTrack(part, proof);
  const equalTrack = tables[0].columnWidthsMm?.[0];
  expect(equalTrack).toBeCloseTo((61.25 * 25.4) / 72, 5);
  expect(tables.every((t) => t.columnWidthsMm?.[0] === equalTrack)).toBe(true);
});
