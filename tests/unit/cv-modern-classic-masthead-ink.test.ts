import { expect, test } from "bun:test";
import { projectModernClassicMastheadInk, validModernClassicMastheadInk } from "../../src/lib/docx-next/cv-modern-classic-masthead-ink";
import type { DocumentPart, Paragraph } from "../../src/lib/docx-next/model";

function sample() {
  const p:Paragraph = {
    kind:"paragraph", id:"cv.person.name", role:"heading", align:"left",
    beforeMm:0, afterMm:42*25.4/1440, exactLineHeightPt:29, lineHeight:1,
    keepNext:false, keepLines:false,
    runs:["Nora"," ","Martin"].map((text,i)=>({id:String(i),text,style:{
      font:"Arial",bold:true,italic:false,underline:false,trackingPt:-1,sizePt:29,color:"111111",
    }})),
  };
  const part={id:"cv",layout:{mode:"classic"},blocks:[p]} as DocumentPart;
  const m = {text:"Nora Martin",lines:1,xPt:56.66,topPt:89.21,baselinePt:117.7,sizePt:32.39,widthPt:138};
  return {p,part,m};
}
test("adjusts only the three editable ink runs in the verified masthead",()=>{
  const {p,part,m}=sample(), before=structuredClone(p);
  projectModernClassicMastheadInk(part,m);
  expect(validModernClassicMastheadInk(p)).toBe(true);
  expect(p.runs.map(r=>[r.style.horizontalScalePct,r.style.baselineLiftHalfPt])).toEqual([[93,-3],[93,-3],[93,-3]]);
  const copy=structuredClone(p);
  expect(validModernClassicMastheadInk(copy)).toBe(false);
  copy.runs.forEach(r=>{delete r.style.horizontalScalePct;delete r.style.baselineLiftHalfPt;});
  expect(copy).toEqual(before);
  p.runs[1].style.horizontalScalePct=90;
  expect(validModernClassicMastheadInk(p)).toBe(false);
});
test("rejects stale, wrapped, shifted, or customised names",()=>{
  for (const vary of [
    (s:ReturnType<typeof sample>)=>{s.m.text="Noah Martin";},
    (s:ReturnType<typeof sample>)=>{s.m.lines=2;},
    (s:ReturnType<typeof sample>)=>{s.m.topPt+=3;},
    (s:ReturnType<typeof sample>)=>{s.p.runs[0].style.horizontalScalePct=96;},
    (s:ReturnType<typeof sample>)=>{s.p.afterMm+=4;},
  ]) {
    const f=sample();vary(f);const before=structuredClone(f.p);
    projectModernClassicMastheadInk(f.part,f.m);
    expect(f.p).toEqual(before);
    expect(validModernClassicMastheadInk(f.p)).toBe(false);
  }
});
