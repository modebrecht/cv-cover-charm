import { expect, test } from "bun:test";
import { projectStockTwoPageNameInk, validStockTwoPageNameInk } from "../../src/lib/docx-next/cv-stock-two-page-name-ink";
import type { DocumentPart, Paragraph } from "../../src/lib/docx-next/model";

function fixture() {
  const name: Paragraph = {
    kind: "paragraph", id: "cv.person.name", role: "heading", align: "left",
    beforeMm: 0, afterMm: 28 * 25.4 / 1440, lineHeight: 1, exactLineHeightPt: 32,
    keepNext: false, keepLines: false,
    runs: ["Lina", " ", "Hofmann"].map((text, i) => ({
      id: "part-" + i, text, style: {
        font: "Trebuchet MS", sizePt: 32, bold: true, italic: false, underline: false,
        color: "111111", trackingPt: -1.15,
      },
    })),
  };
  const title = {...name, id: "cv.documentTitle", role: "title" as const};
  const cv = {
    id: "cv", layout: {mode: "classic"}, page: {widthMm: 210, heightMm: 297, margins: {
      left: 20, right: 20, top: 20, bottom: 20,
    }},
    blocks: [title, name, {kind: "section", id: "cv.section.person", blocks: []},
      {kind: "page-break", id: "cv.classic.page.2", pageBreakBefore: true}],
  } as DocumentPart;
  const flow = {
    pages: 2, measuredBaselinesByPage: [[
      {id: "cv.documentTitle", lines: 1, xPt: 57, baselinePt: 82},
      {id: name.id, text: "Lina Hofmann", lines: 1, sizePt: 32.4, xPt: 57, baselinePt: 122,
        firstWidthPt: 172, toLastOriginPt: 157},
      {id: "cv.person.address", lines: 1, xPt: 57, baselinePt: 146},
    ], []],
  } as Parameters<typeof projectStockTwoPageNameInk>[1];
  return {cv, name, flow};
}

test("fits an editable name without affecting the fixed line box or its neighbours", () => {
  const {cv, name, flow} = fixture(), before = structuredClone(cv);
  projectStockTwoPageNameInk(cv, flow, "gallery");
  expect(validStockTwoPageNameInk(name, "gallery")).toBe(true);
  expect(name.runs.map(x=>x.text)).toEqual(["Lina", " ", "Hofmann"]);
  expect(name.runs.every(x=>x.style.font==="Trebuchet MS" && x.style.sizePt===32)).toBe(true);
  expect(name.exactLineHeightPt).toBe(32);
  expect(name.afterMm).toBe(28 * 25.4 / 1440);
  expect(cv.blocks.filter(b=>b.id!==name.id)).toEqual(before.blocks.filter(b=>b.id!==name.id));
});

test("does not project wrapped, differently measured or custom name tracks", () => {
  for (const mutate of [
    (f: ReturnType<typeof fixture>) => {f.flow.measuredBaselinesByPage![0][1].lines = 2;},
    (f: ReturnType<typeof fixture>) => {f.flow.measuredBaselinesByPage![0][1].text = "Another name";},
    (f: ReturnType<typeof fixture>) => {f.name.afterMm = 2;},
    (f: ReturnType<typeof fixture>) => {f.flow.measuredBaselinesByPage![0][1].firstWidthPt = 194;},
  ]) {
    const f = fixture(); mutate(f);
    const original = structuredClone(f.cv);
    projectStockTwoPageNameInk(f.cv, f.flow, "gallery");
    expect(f.cv).toEqual(original);
  }
});


test("the shallower Horizon opening retains the smaller native offset", () => {
  const {cv, name, flow} = fixture();
  for (const field of flow.measuredBaselinesByPage![0]) field.xPt = 48;
  name.afterMm = 141 * 25.4 / 1440;
  projectStockTwoPageNameInk(cv, flow, "horizon");
  expect(validStockTwoPageNameInk(name, "horizon")).toBe(true);
  expect(validStockTwoPageNameInk(name, "gallery")).toBe(false);
  expect(name.runs.every(r => r.style.baselineLiftHalfPt === -2)).toBe(true);
});

test("only fits advance on the reserved tall Verlauf track", () => {
  const {cv, name, flow} = fixture();
  name.afterMm = 12 * 25.4 / 1440;
  name.exactLineHeightPt = 755 / 20;
  name.runs = ["Samira"," ","Gasser"].map((text,i)=>({
    ...name.runs[i], text, style: {...name.runs[i].style, sizePt: 32.5},
  }));
  for (const field of flow.measuredBaselinesByPage![0]) field.xPt = 48.17;
  Object.assign(flow.measuredBaselinesByPage![0][1], {
    text:"Samira Gasser", firstWidthPt:180.2, toLastOriginPt:170.82,
  });
  projectStockTwoPageNameInk(cv, flow, "verlauf3");
  expect(validStockTwoPageNameInk(name, "verlauf3")).toBe(true);
  expect(name.runs.every(r => r.style.baselineLiftHalfPt === undefined)).toBe(true);
  expect(name.exactLineHeightPt).toBe(755 / 20);
});
