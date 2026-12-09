import {expect, test} from "bun:test";
import {projectDensePracticeDescriptionInk} from "../../src/lib/docx-next/cv-native-baseline";
import type {InteriorTextMetrics} from "../../src/lib/docx-next/interior-metrics";
import type {DocumentPart, Paragraph, TableBlock} from "../../src/lib/docx-next/model";
import {cvPinnedRegularWordAdvance} from "../../src/lib/docx-next/cv-regular-advance";

const text = "Unterlagen geordnet und bei einer Lieferung im Team mitgearbeitet.";
const entryId = (i: number) => "cv.entry.erfahrung:" + i;
function make(count = 8, width = 170) {
  const ps: Paragraph[] = Array.from({length: count}, (_,i) => ({
    kind: "paragraph", id: entryId(i) + ".description", role: "body",
    align: "left", beforeMm: 0, afterMm: .45, lineHeight: 1.35, exactLineHeightPt: 13,
    keepNext: false, keepLines: false,
    runs: [{id: "description"+i, text, style: {font: "Trebuchet MS", color: "111111",
      sizePt: 10, bold: false, italic: false, underline: false, baselineLiftHalfPt: 1}}]
  }));
  const tables: TableBlock[] = ps.map((p,i) => ({
    kind: "table", id: entryId(i)+".dateRail", widthMm: width, widths: [1,1],
    columnWidthsMm: [26,null], rows: [{cells: [[],[p]], keepTogether: true}]
  }));
  const cv = {id: "cv", layout: {mode: "classic"},
    page: {widthMm: 210, heightMm: 297, margins: {top: 20, right: 20, bottom: 20, left: 20}},
    blocks: [{id: "cv.section.erfahrung", kind: "section", width: "full", startPage: 1, blocks: tables}]
  } as DocumentPart;
  const a = cvPinnedRegularWordAdvance(text)!;
  const flow = {pages: 1, measuredBaselines: ps.map((p,i) => ({
    id: p.id, text, lines: 1, baselinePt: 90+i*13, sizePt: 11.875
  })), singleLineProseInk: Object.fromEntries(ps.map(p => [p.id, {
    text, originToLastPt: 10*(.68*a[0].prefix + .32*a[1].prefix)
  }]))} as NonNullable<InteriorTextMetrics["cvPageFlow"]>;
  return {cv, ps, flow};
}
test("refits already lifted ink without moving editable text or line boxes", () => {
  const {cv, ps, flow} = make();
  projectDensePracticeDescriptionInk(cv, flow);
  for (const p of ps) {
    expect(p.exactLineHeightPt).toBe(13);
    expect(p.runs[0].text).toBe(text);
    expect(p.runs[0].style).toMatchObject({font: "Trebuchet MS", sizePt: 10.5,
      horizontalScalePct: 95, baselineLiftHalfPt: 2});
  }
});
test("leaves an individually unproven field native and unchanged", () => {
  const {cv, ps, flow} = make();
  flow.measuredBaselines![0].lines = 2;
  projectDensePracticeDescriptionInk(cv, flow);
  expect(ps[0].runs[0].style.sizePt).toBe(10);
  expect(ps[1].runs[0].style.sizePt).toBe(10.5);
});
test("keeps sparse, custom, narrow and partly unmeasurable sections unchanged", () => {
  for (const [kind, x] of [
    ["sparse", make(7)], ["narrow", make(8, 130)],
    ["custom", make()], ["incomplete", make()],
  ] as const) {
    if (kind === "custom")
      x.flow.freeReference = {page: 1, xMm: 10, yMm: 10, widthMm: 20, heightMm: 20};
    if (kind === "incomplete")
      delete x.flow.singleLineProseInk![x.ps[0].id], delete x.flow.singleLineProseInk![x.ps[1].id];
    projectDensePracticeDescriptionInk(x.cv, x.flow);
    expect(x.ps.every(p => p.runs[0].style.sizePt === 10)).toBe(true);
  }
});
