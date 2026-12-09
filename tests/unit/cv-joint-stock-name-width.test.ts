import { expect, test } from "bun:test";
import { projectJointStockNameWidth, validJointStockNameWidth } from "../../src/lib/docx-next/cv-stock-two-page-name-ink";
import { paragraph } from "../../src/lib/docx-next/native-text";
import type { DocumentPart, Paragraph } from "../../src/lib/docx-next/model";

type Flow = Parameters<typeof projectJointStockNameWidth>[1];

function fixture() {
  const name: Paragraph = {
    id: "cv.person.name", kind: "paragraph", role: "heading", align: "left",
    beforeMm: 0, afterMm: 2.2, exactLineHeightPt: 29, lineHeight: 1,
    keepNext: true, keepLines: true,
    runs: ["Yanik", " ", "Meyer"].map((text,i) => ({ text,id: "editable-name-" + i,
      style: { font: "Arial", sizePt: 29, color: "111111", trackingPt: -23/20,
        bold: true, italic: false, underline: false } })),
  };
  const d = {
    id:"cv", layout:{mode:"classic"}, page:{widthMm:210,heightMm:297,
      margins:{left:20,right:20,top:20,bottom:20}},
    blocks:[name,{kind:"page-break",pageBreakBefore:true,id:"cv.classic.page.2"}],
  } as DocumentPart;
  const evidence = [
    {id:"cv.documentTitle",text:"LEBENSLAUF",lines:1,xPt:56.2,baselinePt:78},
    {id:name.id,text:"Yanik Meyer",lines:1,xPt:56.2,baselinePt:115,
      firstWidthPt:146.6,toLastOriginPt:132.35},
  ];
  const flow = {pages:2, measuredBaselinesByPage:[evidence,[]]} as Flow;
  return {d,name,flow,evidence};
}

test("a measured name uses one editable native width without changing tracking, font or line box", () => {
  const {d,name,flow} = fixture();
  const before = structuredClone(name);
  projectJointStockNameWidth(d,flow,"freundlich");
  expect(name.runs.map(r=>r.style.horizontalScalePct)).toEqual([90,90,90]);
  expect(name.runs.map(({style,...r})=>r)).toEqual(before.runs.map(({style,...r})=>r));
  expect(name.runs.map(r=>r.style.font)).toEqual(before.runs.map(r=>r.style.font));
  expect(name.exactLineHeightPt).toBe(before.exactLineHeightPt);
  expect(validJointStockNameWidth(name,"freundlich")).toBe(true);
  expect(validJointStockNameWidth(name,"cove")).toBe(false);
});

test("does not widen or narrow a stale, wrapped, custom or oversized name", () => {
  for (const change of [
    (f: ReturnType<typeof fixture>)=>{ f.evidence[1].text += " Müller"; },
    (f: ReturnType<typeof fixture>)=>{ f.evidence[1].lines = 2; },
    (f: ReturnType<typeof fixture>)=>{ f.name.runs[0].style.trackingPt = -.2; },
    (f: ReturnType<typeof fixture>)=>{ f.d.page.margins.right = 100; },
    (f: ReturnType<typeof fixture>)=>{ f.evidence[1].toLastOriginPt = 155; f.evidence[1].firstWidthPt = 168; },
  ]) {
    const f=fixture(); change(f); const b=structuredClone(f.name);
    projectJointStockNameWidth(f.d,f.flow,"freundlich");
    expect(f.name).toEqual(b);
  }
});

test("moves only measured Brief name ink and seals the resulting native width/phase", () => {
  const {d,name,flow,evidence} = fixture();
  name.exactLineHeightPt = 33.2;
  for (const run of name.runs) {
    run.style.sizePt = 32;
    run.style.trackingPt = -.5;
  }
  // Same first/last name controls, not a stock name literal.
  evidence[1].firstWidthPt = 169;
  evidence[1].toLastOriginPt = 154;
  const original = structuredClone(name);
  projectJointStockNameWidth(d,flow,"brief");
  expect(name.runs.every(r => r.style.horizontalScalePct! >= 90 &&
    r.style.horizontalScalePct! <= 92 && r.style.baselineLiftHalfPt === -4)).toBe(true);
  expect(name.runs.map(({style,...r})=>r)).toEqual(original.runs.map(({style,...r})=>r));
  expect(name.exactLineHeightPt).toBe(original.exactLineHeightPt);
  expect(validJointStockNameWidth(name,"brief")).toBe(true);
  expect(() => paragraph(name, undefined)).not.toThrow();
  name.runs[0].style.baselineLiftHalfPt = -3;
  expect(validJointStockNameWidth(name,"brief")).toBe(false);
});
