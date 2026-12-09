import { expect, test } from "bun:test";
import {
  applyDatedRowGaps,
  fitMeasuredCvDateRail,
} from "../../src/lib/docx-next/cv-dated-row-gaps";
import { CV_FLOW_LAYOUTS, datedEntryBlocks } from "../../src/lib/docx-next/layouts";
import type { Paragraph } from "../../src/lib/docx-next/model";

const id = "cv.entry.schule:semester";
function paragraph(key: string, text: string): Paragraph {
  return {
    kind: "paragraph",
    id: id + "." + key,
    role: "body",
    align: "left",
    runs: [
      {
        id: id + "." + key + ".value",
        text,
        style: {
          font: "Arial",
          sizePt: 11,
          color: "111111",
          bold: false,
          italic: false,
          underline: false,
        },
      },
    ],
    beforeMm: 0,
    afterMm: 0.6,
    lineHeight: 1.15,
    keepNext: false,
    keepLines: false,
  };
}
const measured = {
  tailMm: 2.4,
  fields: [
    { id: id + ".title", text: "Sekundarschule", afterMm: 0.35 },
    { id: id + ".description", text: "Erste Zeile\nZweite Zeile", afterMm: 0 },
  ],
};
function row() {
  const [table] = datedEntryBlocks(
    id,
    [
      paragraph("date", "2023–heute"),
      paragraph("title", "Sekundarschule"),
      paragraph("description", "Erste Zeile\nZweite Zeile"),
    ],
    {
      ...CV_FLOW_LAYOUTS.classic,
      dateRail: { textWidthMm: 27, paddingXMm: 0, axisWidthMm: 0, allowSplit: true },
    },
    "000000",
  );
  if (table.kind !== "table") throw Error("missing dated row");
  return table;
}
test("measured gaps update native paragraph spacing without changing text, wrapping or date column", () => {
  const table = row();
  const untouched = structuredClone(table);
  expect(applyDatedRowGaps(table, measured, false)).toBe(true);
  expect(table.afterMm).toBeCloseTo(2.4 - (2 * 25.4) / 72, 12);
  const [title, description] = untouched.rows[0].cells[1];
  if (title.kind !== "paragraph" || description.kind !== "paragraph")
    throw Error("missing paragraphs");
  title.afterMm = 0.35;
  description.afterMm = 0;
  expect(table.rows).toEqual(untouched.rows);
  expect(table.columnWidthsMm).toEqual(untouched.columnWidthsMm);
});
test("fragmented, stale or malformed measurements change no native paragraph", () => {
  const table = row();
  const expected = structuredClone(table);
  for (const invalid of [
    { ...measured, tailMm: Infinity },
    { ...measured, fields: [{ ...measured.fields[0], afterMm: -1 }, measured.fields[1]] },
    { ...measured, fields: [measured.fields[0], { ...measured.fields[1], text: "Erste Zeile" }] },
    { ...measured, fields: measured.fields.slice(0, 1) },
  ]) {
    expect(applyDatedRowGaps(table, invalid, false)).toBe(false);
    expect(table).toEqual(expected);
  }
});

test("one-line dates use spare gutter without moving the entry body", () => {
  const table = row();
  const [dateCell, body] = table.rows[0].cells as [Paragraph[], Paragraph[]];
  dateCell[0].runs[0].text = "September 2026";
  for (const p of body) p.indentMm = 4.5;
  const oldContentX = table.columnWidthsMm![0]! + body[0].indentMm!;
  expect(fitMeasuredCvDateRail(table, { text: "September 2026", advancePerPt: 8 })).toBe(true);
  expect(table.columnWidthsMm![0]).toBeGreaterThan(27);
  expect(table.columnWidthsMm![0]! + body[0].indentMm!).toBeCloseTo(oldContentX, 9);
  expect(dateCell[0].runs[0].text).toBe("September 2026");
  expect(dateCell[0].runs[0].style.sizePt).toBe(11);
});
test("missing or stale metrics and explicit native line breaks stay unmodified", () => {
  const table = row();
  const date = table.rows[0].cells[0][0] as Paragraph;
  date.runs[0].text = "September\n2026";
  const before = structuredClone(table);
  for (const probe of [
    undefined,
    { text: "September 2026", advancePerPt: 8 },
    { text: "September\n2026", advancePerPt: 8 },
  ]) {
    expect(fitMeasuredCvDateRail(table, probe)).toBe(false);
    expect(table).toEqual(before);
  }
});
test("a narrow date cell never shrinks beyond the native readable range", () => {
  const table = row();
  const date = table.rows[0].cells[0][0] as Paragraph;
  date.runs[0].text = "September 2026";
  const before = structuredClone(table);
  expect(fitMeasuredCvDateRail(table, { text: "September 2026", advancePerPt: 15 })).toBe(false);
  expect(table).toEqual(before);
});
test("a fitted date uses at most half a point in a track without spare gutter", () => {
  const table = row();
  const date = table.rows[0].cells[0][0] as Paragraph;
  date.runs[0].text = "September 2026";
  expect(fitMeasuredCvDateRail(table, { text: "September 2026", advancePerPt: 7.9 })).toBe(true);
  expect(table.columnWidthsMm![0]).toBe(27);
  expect(date.runs[0].style.sizePt).toBe(10.5);
  expect(date.runs[0].style.horizontalScalePct).toBeGreaterThanOrEqual(90);
});
test("bold dates use the bold advance rather than the regular-face width", () => {
  const table = row();
  const date = table.rows[0].cells[0][0] as Paragraph;
  date.runs[0].text = "September 2026";
  date.runs[0].style.bold = true;
  expect(
    fitMeasuredCvDateRail(table, {
      text: "September 2026",
      advancePerPt: 5,
      boldAdvancePerPt: 7.8,
    }),
  ).toBe(true);
  expect(date.runs[0].style.bold).toBe(true);
  expect(date.runs[0].style.horizontalScalePct).toBeLessThan(100);
});

test("only an exact zero-gutter measured sidebar may use the tight fit reserve", () => {
  const table = row();
  table.columnWidthsMm![0] = 24.3;
  const date = table.rows[0].cells[0][0] as Paragraph;
  const run = date.runs[0];
  run.text = "September 2026";
  Object.assign(run.style, { sizePt: 10, bold: true });
  const metrics = { text: run.text, advancePerPt: 7.8, boldAdvancePerPt: 8.008 };
  const copy = structuredClone(table);
  expect(fitMeasuredCvDateRail(table, metrics)).toBe(false);
  expect(fitMeasuredCvDateRail(table, metrics, { measuredSidebar: true })).toBe(true);
  expect(table.columnWidthsMm).toEqual(copy.columnWidthsMm);
  expect(table.rows[0].cells[1]).toEqual(copy.rows[0].cells[1]);
  expect(run.style).toMatchObject({ sizePt: 9.5, horizontalScalePct: 90 });

  const tooNarrow = structuredClone(copy);
  tooNarrow.columnWidthsMm![0] = 23.8;
  expect(fitMeasuredCvDateRail(tooNarrow, metrics, { measuredSidebar: true })).toBe(false);
});
