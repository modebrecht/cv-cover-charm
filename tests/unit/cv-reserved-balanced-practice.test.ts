import { expect, test } from "bun:test";
import { fitReservedBalancedPractice } from "../../src/lib/docx-next/cv-layout-projection";
import { cvPinnedRegularWordAdvance } from "../../src/lib/docx-next/cv-regular-advance";
import type { InteriorTextMetrics } from "../../src/lib/docx-next/interior-metrics";
import type { DocumentPart, Paragraph, TableBlock } from "../../src/lib/docx-next/model";
import { twips } from "../../src/lib/docx-next/xml";

const id = "cv.entry.erfahrung:practice";
const mm = (n: number) => n * 25.4 / 1440;
const lineOne = "Beim Einräumen einer Lieferung zugeschaut und die";
const lineTwo = "Bestandskontrolle kennengelernt.";
const text = lineOne + " " + lineTwo;
const advance = (s: string) => cvPinnedRegularWordAdvance(s)!.map((v) => v.full) as [number, number];

function fixture() {
  function field(key: string, text: string, pitch: number, tail: number): Paragraph {
    return {
      id: id + "." + key, kind: "paragraph", role: "body", align: "left",
      beforeMm: 0, afterMm: mm(tail), lineHeight: 1.3, exactLineHeightPt: pitch / 20,
      keepNext: false, keepLines: false,
      runs: [{id: id + "." + key, fieldId: id + "." + key, text,
        style: {font: "Trebuchet MS", sizePt: 10.5, color: "111111",
          bold: false, italic: false, underline: false}}],
    };
  }
  const [date, title, place, body] = [
    field("date", "April 2026", 240, 26), field("title", "Apotheke", 310, 28),
    field("place", "Solothurn", 276, 28), field("description", text, 291, 26),
  ];
  const rail: TableBlock = {
    kind: "table", id: id + ".dateRail", columnWidthsMm: [27, null], widths: [1, 5],
    decoration: {paddingXMm: 0, paddingYMm: 0}, compactReadingBoundaries: "one-twip",
    rows: [{cells: [[date], [title, place, body]], keepTogether: true, minimumHeightMm: mm(1230)}],
  };
  const part = {
    id: "cv", layout: {mode: "classic"}, page: {widthMm: 210, heightMm: 297,
      margins: {top: 18, bottom: 10, left: 17, right: 22}},
    blocks: [{kind: "section", id: "cv.section.erfahrung", width: "full", startPage: 1, blocks: [rail]}],
  } as DocumentPart;
  const flow = {
    pages: 1,
    measuredBaselines: [date, title, place, body].map((p, i) => ({
      id: p.id, text: p.runs[0].text, lines: i === 3 ? 2 : 1, baselinePt: [475, 476, 491.25, 507.88][i],
    })),
    naturalWrapPractice: {[body.id]: {
      text, sourceLanePt: 408, wordsPerLine: [7, 2],
      lines: [
        {graphemes: lineOne.length, nativeAdvancePerPt: advance(lineOne), authoredAdvancePt: 261.65,
          withNext: {graphemes: (lineOne + " Bestandskontrolle").length,
            nativeAdvancePerPt: advance(lineOne + " Bestandskontrolle")}},
        {graphemes: lineTwo.length, nativeAdvancePerPt: advance(lineTwo), authoredAdvancePt: 170.2},
      ],
    }},
  } as NonNullable<InteriorTextMetrics["cvPageFlow"]>;
  return {part, rail, body, flow};
}

test("balance the native two-line paragraph without hard breaks or changing the row or font size", () => {
  const {part, rail, body, flow} = fixture();
  const original = structuredClone(body);
  fitReservedBalancedPractice(part, flow);
  expect(twips(rail.rows[0].minimumHeightMm ?? 0)).toBe(1230);
  expect(body.runs[0].text).toBe(text);
  expect(body.runs[0].fieldId).toBe(original.runs[0].fieldId);
  expect(body.runs[0].style.sizePt).toBe(original.runs[0].style.sizePt);
  expect(body.exactLineHeightPt).toBe(original.exactLineHeightPt);
  expect(body.rightIndentMm ?? 0).toBeGreaterThan(20);
  expect(twips(body.beforeMm) + twips(body.afterMm)).toBe(54);
});

test("do not guess a break from stale evidence, unreserved rows or multi-page topology", () => {
  for (const vary of [
    (f: ReturnType<typeof fixture>) => { f.flow.naturalWrapPractice![f.body.id].text += "!"; },
    (f: ReturnType<typeof fixture>) => { f.rail.rows[0].minimumHeightMm = undefined; },
    (f: ReturnType<typeof fixture>) => { f.flow.pages = 2; },
  ]) {
    const f = fixture();
    vary(f);
    const before = structuredClone(f.body);
    fitReservedBalancedPractice(f.part, f.flow);
    expect(f.body).toEqual(before);
  }
});
