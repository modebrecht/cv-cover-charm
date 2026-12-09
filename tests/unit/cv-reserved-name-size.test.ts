import { expect, test } from "bun:test";
import { projectReservedNameSize } from "../../src/lib/docx-next/cv-reserved-name-size";
import type { DocumentPart, Paragraph } from "../../src/lib/docx-next/model";

function fixture() {
  const h: Paragraph = {
    kind: "paragraph", id: "cv.person.name", role: "heading", beforeMm: 0, afterMm: 142 * 25.4 / 1440,
    lineHeight: 1, exactLineHeightPt: 31.6, align: "left", keepNext: true, keepLines: true,
    runs: ["Alina", " ", "Steiner"].map((text,i) => ({ text, id: "name."+i, style: {
      font:"Arial", sizePt:24, bold:true, italic:false, underline:false, color:"111111",
    }})),
  };
  const cv = {
    id:"cv", layout:{mode:"classic"}, page:{widthMm:210,heightMm:297,
      margins:{top:20,bottom:20,left:17,right:20}}, blocks:[h],
  } as DocumentPart;
  const proof={text:"Alina Steiner", sizePt:32.39, widthPt:158.68, advancePerPt:[6.0,6.45]};
  return {cv,h,proof};
}
test("the larger native name uses the same exact line and font",() => {
  const {cv,h,proof}=fixture();
  const old=structuredClone(h);
  projectReservedNameSize(cv,proof);
  expect(h.exactLineHeightPt).toBe(old.exactLineHeightPt);
  expect(h.afterMm).toBe(old.afterMm);
  expect(h.runs.map(r=>r.text)).toEqual(old.runs.map(r=>r.text));
  expect(h.runs.every(r=>r.style.font==="Arial"&&r.style.sizePt===27.5)).toBe(true);
  expect(h.runs[0].style.horizontalScalePct).toBe(94);
});
test("leave names with custom ink, ambiguous width, or less than the reserved height",() => {
  for(const vary of [
    (f:ReturnType<typeof fixture>)=>{ f.h.runs[0].style.trackingPt=-.4; },
    (f:ReturnType<typeof fixture>)=>{ f.proof.text="Andere Person"; },
    (f:ReturnType<typeof fixture>)=>{ f.h.exactLineHeightPt=28; },
  ]) {
    const f=fixture();vary(f);const old=structuredClone(f.h);
    projectReservedNameSize(f.cv,f.proof);
    expect(f.h).toEqual(old);
  }
});
