import {describe, expect, it} from "bun:test";
import type { Paragraph } from "../../src/lib/docx-next/model";
import {
  applyVerifiedSharedSingleLineLift, plannedSharedSingleLineLift, validSharedSingleLineLift,
} from "../../src/lib/docx-next/cv-shared-single-line-ink";

function sample(): Paragraph {
  return {kind:"paragraph",id:"cv.entry.erfahrung:practice.description",role:"body",
    align:"left",beforeMm:0,afterMm:1,exactLineHeightPt:14,lineHeight:1,keepNext:false,keepLines:true,
    runs:[{id:"description.value",text:"Praktischer Einsatz",style:{font:"Trebuchet MS",sizePt:11,
      color:"111111",bold:false,italic:false,underline:false}}]};
}
const proof={text:"Praktischer Einsatz",authoredBaselinePt:95,boxBaselinePt:96,
  pitchTwips:280,originalHalfPt:0};

describe("verified single-line reading run position",()=>{
  it("aligns only the native glyphs and keeps the editable line geometry",()=>{
    const p=sample(), expected=sample();
    expected.runs[0].style.baselineLiftHalfPt=2;
    expect(plannedSharedSingleLineLift(p,proof)).toBe(2);
    applyVerifiedSharedSingleLineLift(p,proof);
    expect(p).toEqual(expected);
    expect(validSharedSingleLineLift(p)).toBe(true);
    expect(validSharedSingleLineLift(expected)).toBe(false);
    p.runs[0].style.baselineLiftHalfPt=3;
    expect(validSharedSingleLineLift(p)).toBe(false);
  });
  it("does not accept a different text, automatic line box, large offset or provisional style",()=>{
    for(const patch of [{text:"Andere Zeile"},{pitchTwips:115},{boxBaselinePt:105},
      {originalHalfPt:3},{authoredBaselinePt:NaN}]){
      const p=sample(); applyVerifiedSharedSingleLineLift(p,{...proof,...patch});
      expect(p).toEqual(sample());
      expect(validSharedSingleLineLift(p)).toBe(false);
    }
    const p=sample();
    delete p.exactLineHeightPt;
    expect(plannedSharedSingleLineLift(p,proof)).toBeUndefined();
  });
});
