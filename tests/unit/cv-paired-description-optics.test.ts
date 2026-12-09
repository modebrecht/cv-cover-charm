import { expect, test } from "bun:test";
import { applyOpeningRoleOptics, validOpeningRoleOptics } from "../../src/lib/docx-next/cv-opening-role-optics";
import type { Paragraph } from "../../src/lib/docx-next/model";

const text="Unterlagen geordnet und bei einer Lieferung im Team mitgearbeitet.";
const paragraph=(oldWidth=94):Paragraph=>({
  kind:"paragraph",id:"cv.entry.erfahrung:e1.description",role:"body",align:"left",
  beforeMm:0,afterMm:.45,lineHeight:1.35,exactLineHeightPt:13.15,keepNext:false,keepLines:false,
  runs:[{id:"e1-description",text,style:{font:"Arial",color:"111111",sizePt:10.5,
    bold:false,italic:false,underline:false,horizontalScalePct:oldWidth}}],
});
const witness=(cohort:"studio3"|"horizon",oldWidth=94)=>({
  cohort,text,pitch:263,observedLines:1 as const,oldLift:undefined,oldWidth,
  lift:cohort==="studio3"?-2:-1,factor:oldWidth===90?100:99,
});

test("paired measured phases keep the editable line, font and paragraph geometry",()=>{
  for (const profile of ["studio3","horizon"] as const) {
    const p=paragraph(), w=witness(profile);
    expect(applyOpeningRoleOptics(p,w)).toBe(true);
    expect(validOpeningRoleOptics(p,profile)).toBe(true);
    expect(validOpeningRoleOptics(p,profile==="studio3"?"horizon":"studio3")).toBe(false);
    expect(p.exactLineHeightPt).toBe(13.15);
    expect(p.runs[0].text).toBe(text);
    expect(p.runs[0].style.font).toBe("Arial");
    expect(p.runs[0].style.sizePt).toBe(10.5);
    expect(p.runs[0].style.horizontalScalePct).toBe(93);
    expect(p.runs[0].style.baselineLiftHalfPt).toBe(w.lift);
  }
});

test("no compression below the minimum or use on wrapped or edited rows",()=>{
  const w=witness("studio3",90), p=paragraph(90);
  expect(applyOpeningRoleOptics(p,{...w,factor:99})).toBe(false);
  expect(applyOpeningRoleOptics(p,{...w,observedLines:2})).toBe(false);
  expect(applyOpeningRoleOptics(p,{...w,text:text+" Zusätzlicher Satz."})).toBe(false);
  expect(p.runs[0].style.baselineLiftHalfPt).toBeUndefined();
  expect(applyOpeningRoleOptics(p,w)).toBe(true);
  expect(p.runs[0].style.horizontalScalePct).toBe(90);
});
