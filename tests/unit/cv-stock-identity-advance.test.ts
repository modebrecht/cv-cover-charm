import { expect, test } from "bun:test";
import { cvPinnedRegularWordAdvance } from "../../src/lib/docx-next/cv-regular-advance";
import { planStockIdentityAdvance } from "../../src/lib/docx-next/cv-stock-identity-advance";
import type { Paragraph } from "../../src/lib/docx-next/model";

const text="Grundkenntnisse";
function sample() {
  const p: Paragraph={kind:"paragraph",id:"cv.entry.sprachen:en.level",role:"body",align:"left",
    beforeMm:0,afterMm:0,exactLineHeightPt:13,lineHeight:1,keepNext:false,keepLines:false,
    runs:[{id:"level",text,style:{font:"Trebuchet MS",sizePt:10.5,color:"111111",bold:false,italic:false,underline:false}}]};
  const advances=cvPinnedRegularWordAdvance(text)!.map(x=>x.full*10.5);
  const a={text,lines:1,firstWidthPt:Math.min(...advances)*.925,laneWidthMm:75};
  return {p,a};
}
test("follows the measured short stock line in both pinned faces without mutating its paragraph",()=>{
  const {p,a}=sample(),before=structuredClone(p);
  expect(planStockIdentityAdvance(p,a)).toBe(94);
  expect(p).toEqual(before);
});
test("leaves an override, a multi-line or a crowded row unchanged",()=>{
  for(const edit of [
    ({p}:ReturnType<typeof sample>)=>{p.runs[0].style.trackingPt=.3;},
    ({a}:ReturnType<typeof sample>)=>{a.lines=2;},
    ({a}:ReturnType<typeof sample>)=>{a.laneWidthMm=15;},
    ({a}:ReturnType<typeof sample>)=>{a.text="Muttersprache";},
  ]) {
    const input=sample();edit(input);
    expect(planStockIdentityAdvance(input.p,input.a)).toBeUndefined();
  }
});
