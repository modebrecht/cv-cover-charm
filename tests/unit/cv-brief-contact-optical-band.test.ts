import { expect,test } from "bun:test";
import { applyMeasuredBriefContactBand,validMeasuredBriefContactBand } from "../../src/lib/docx-next/cv-brief-contact-optical-band";
import type { Paragraph } from "../../src/lib/docx-next/model";
function example() {
  const ids=["address","place","phone","email"];
  const texts=["Wiesenweg 9","4500 Solothurn","079 555 12 34","nora@example.test"];
  return ids.map((key,i)=>{
    const p:Paragraph={kind:"paragraph",id:"cv.person."+key,role:"body",align:"left",
      beforeMm:i<2?72*25.4/1440:0,afterMm:(i<2?3:34)*25.4/1440,exactLineHeightPt:14,
      lineHeight:1,keepNext:false,keepLines:false,runs:[{text:texts[i],id:key,
        style:{font:"Arial",color:"111111",sizePt:9.5,bold:false,italic:false,underline:false}}]};
    return {p,sample:{text:texts[i],lines:1,residualPt:i<2?-2.51:-1.37}};
  });
}
test("optically lowers exactly four witnessed editable runs; paragraph geometry stays exact",()=>{
  const e=example(),original=structuredClone(e);
  applyMeasuredBriefContactBand(e);
  expect(e.map(r=>r.p.runs[0].style.baselineLiftHalfPt)).toEqual([-5,-5,-3,-3]);
  expect(e.every(r=>validMeasuredBriefContactBand(r.p))).toBe(true);
  const c=structuredClone(e);
  expect(validMeasuredBriefContactBand(c[0].p)).toBe(false);
  for (const r of c) delete r.p.runs[0].style.baselineLiftHalfPt;
  expect(c).toEqual(original);
});
test("refuses an entire mismatched pair, including a wrapped or long email",()=>{
  for(const tweak of [
    (s:ReturnType<typeof example>)=>{s[3].sample.lines=2;},
    (s:ReturnType<typeof example>)=>{s[3].sample.text=s[3].p.runs[0].text="sehr.lange.adresse@example-schule.test";},
    (s:ReturnType<typeof example>)=>{s[2].sample.residualPt=-1.19;},
    (s:ReturnType<typeof example>)=>{s[2].sample.text="079 444 88 33";},
  ]) {
    const e=example();tweak(e);const before=structuredClone(e);applyMeasuredBriefContactBand(e);
    expect(e).toEqual(before);
  }
});
