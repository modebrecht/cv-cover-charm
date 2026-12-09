import { expect, test } from "bun:test";
import { projectReservedBriefNameAdvance, projectReservedStockNameOptics } from "../../src/lib/docx-next/cv-reserved-stock-name-optics";
import type { DocumentPart, Paragraph } from "../../src/lib/docx-next/model";

function fixture(compact: boolean) {
  const name: Paragraph = {
    kind:"paragraph", id:"cv.person.name", role:"heading", align:"left",
    beforeMm:0, afterMm:(compact?99:51)*25.4/1440, lineHeight: 1,
    exactLineHeightPt:compact?29:32, keepNext:true, keepLines:true,
    runs:["Noah"," ","Gloor"].map((text,i)=>({id:"name."+i,text,style:{
      font:"Arial", bold:true, italic:false, underline:false,
      sizePt:compact?29:32, baselineLiftHalfPt:compact?-3:undefined,
      color:"111111", trackingPt:-.55,
    }})),
  };
  const part = { id:"cv", layout:{mode:"classic"}, page:{widthMm:210,heightMm:297,
    margins:{top:20,bottom:20,left:20,right:20}}, blocks:[name] } as DocumentPart;
  const proof={text:"Noah Gloor",sizePt:32.39,widthPt:130,ascentPt:28.5,advancePerPt:[5.4,5.75]};
  return { name,part,proof };
}

test("fit native name ink in both stock openings without resizing the line or its text",()=>{
  for (const compact of [false,true]) {
    const {name,part,proof}=fixture(compact);
    const old=structuredClone(name);
    projectReservedStockNameOptics(part,proof);
    expect(name.stockSafeNameOptics).toBe(true);
    expect(name.exactLineHeightPt).toBe(old.exactLineHeightPt);
    expect(name.afterMm).toBe(old.afterMm);
    expect(name.runs[0].text).toBe(old.runs[0].text);
    expect(name.runs[0].style.sizePt).toBe(old.runs[0].style.sizePt);
    expect(name.runs[0].style.baselineLiftHalfPt).toBe(compact?-7:-2);
  }
});
test("skip arbitrary spacing or a name that is not the measured stock opening",()=>{
  const f=fixture(false);f.name.afterMm=6;
  projectReservedStockNameOptics(f.part,f.proof);
  expect(f.name.stockSafeNameOptics).toBeUndefined();
});

test("Brief fits only a long confirmed name in its already reserved paragraph",()=>{
  const {part,name,proof}=fixture(false);
  name.exactLineHeightPt = 33.2;
  name.afterMm = 166 * 25.4 / 1440;
  for (const run of name.runs) {
    run.style.sizePt = 32.238;
    run.style.trackingPt = -.48357;
  }
  const fit = {...proof, widthPt: 167, advancePerPt: [6, 6.35]};
  projectReservedBriefNameAdvance(part, {...fit, advancePerPt: [5,6.35]});
  expect(name.runs[0].style.horizontalScalePct).toBeUndefined();
  projectReservedBriefNameAdvance(part, fit);
  expect(name.runs.every(r=>r.style.horizontalScalePct === 90)).toBe(true);
  expect(name.exactLineHeightPt).toBe(33.2);
  expect(name.runs[0].style.baselineLiftHalfPt).toBeUndefined();
  expect(name.runs.map(r=>r.text).join("")).toBe(proof.text);
});
