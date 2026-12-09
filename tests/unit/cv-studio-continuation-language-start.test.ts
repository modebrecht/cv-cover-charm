import { expect, test } from "bun:test";
import { projectStudioContinuationLanguageStart } from "../../src/lib/docx-next/cv-native-baseline";
import type { DocumentPart, Paragraph, TableBlock } from "../../src/lib/docx-next/model";

const mm = (twips: number) => twips * 25.4 / 1440;
const tw = (mm = 0) => Math.round(mm * 1440 / 25.4);
type Flow = Parameters<typeof projectStudioContinuationLanguageStart>[1];

function fixture() {
  const wordRows = ["de", "en"].map((key, i) => {
    const id = "cv.entry.sprachen:" + key;
    const field = (suffix: string, text: string, inset?: number): Paragraph => ({
      id: id + "." + suffix, kind: "paragraph", role: "body", align: "left",
      lineHeight: 1.25, exactLineHeightPt: 12.6, beforeMm: 0, afterMm: 0.3,
      keepNext: false, keepLines: false, indentMm: inset,
      runs: [{ id, text, style: { font: "Arial", color: "111111", sizePt: 10.5, bold: false, italic: false, underline: false } }],
    });
    const label = field("name", ["Deutsch", "Englisch"][i]);
    const level = field("level", ["Muttersprache", "Gut in Wort und Schrift"][i], mm(283));
    const row: TableBlock = {
      id: id + ".languageRow", kind: "table", widths: [1,1], columnWidthsMm: [mm(1531),null],
      rows: [{ cells: [[label],[level]], keepTogether: true }],
    };
    const y = 92 + i * 14.1;
    const observed = [label,level].map((p,j) => ({
      id: p.id, text: p.runs[0].text, lines: 1, xPt: 226.68 + j * 81.6,
      firstWidthPt: j ? 92 : 40, baselinePt: y,
    }));
    return { row, label, level, observed };
  });
  const part = {
    id: "cv", layout: { mode: "classic" }, page: { widthMm: 210, heightMm: 297,
      margins: { left: 78, right: 22, top: 20, bottom: 20 } },
    blocks: [{ id: "cv.classic.page.2", kind: "page-break", pageBreakBefore: true },
      { id: "cv.section.sprachen", kind: "section", width: "full", startPage: 1,
        blocks: wordRows.map(v => v.row) }],
  } as DocumentPart;
  const flow = { pages: 2, measuredBaselinesByPage: [[], wordRows.flatMap(v => v.observed)] } as Flow;
  return { part, flow, wordRows };
}

test("move both language values to their authored start while keeping the Word line width", () => {
  const { part, flow, wordRows } = fixture();
  const before = structuredClone(wordRows);
  projectStudioContinuationLanguageStart(part,flow);
  for (const [i, {row,label,level}] of wordRows.entries()) {
    expect(tw(level.indentMm)).toBe(101);
    expect(tw(level.rightIndentMm)).toBe(182);
    expect(row.columnWidthsMm).toEqual(before[i].row.columnWidthsMm);
    expect(level.runs).toEqual(before[i].level.runs);
    expect(level.exactLineHeightPt).toBe(before[i].level.exactLineHeightPt);
    expect(label).toEqual(before[i].label);
  }
  const stable = structuredClone(part);
  projectStudioContinuationLanguageStart(part,flow);
  expect(part).toEqual(stable);
});

test("leave both rows unchanged if either measurement is stale, custom, or too narrow", () => {
  for (const alter of [
    (f: ReturnType<typeof fixture>) => { f.wordRows[1].observed[1].text += "!"; },
    (f: ReturnType<typeof fixture>) => { f.wordRows[1].observed[1].lines = 2; },
    (f: ReturnType<typeof fixture>) => { f.wordRows[1].row.columnWidthsMm = [25,null]; },
    (f: ReturnType<typeof fixture>) => { f.wordRows[1].observed[1].firstWidthPt = 250; },
  ]) {
    const f = fixture();
    alter(f);
    const before = structuredClone(f.part);
    projectStudioContinuationLanguageStart(f.part,f.flow);
    expect(f.part).toEqual(before);
  }
});
