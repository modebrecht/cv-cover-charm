import {expect,test} from "bun:test";
import {applyLedgerContinuationBullets,validLedgerContinuationBullet} from "../../src/lib/docx-next/cv-ledger-continuation-ink";
import type {Paragraph} from "../../src/lib/docx-next/model";
function sample() {
  return ["hobbys:0","hobbys:1","staerken:0","staerken:1"].map(id=>{
    const p:Paragraph={kind:"paragraph",id:"cv.entry."+id,role:"body",align:"left",
      list:"bullet",beforeMm:0,afterMm:0.54,exactLineHeightPt:13.15116,lineHeight:1,
      keepNext:false,keepLines:false,runs:[{id,text:"Ein eigener Eintrag",style:{
        font:"Arial",color:"111111",sizePt:9.45,bold:false,italic:false,underline:false,
        horizontalScalePct:113,
      }}]};
    return {p,proof:{text:"Ein eigener Eintrag",lines:1,residualPt:1.18}};
  });
}
test("lifts only witnessed stock Ledger bullets without changing their layout",()=>{
  const entries=sample(),original=structuredClone(entries);
  expect(applyLedgerContinuationBullets(entries)).toBe(true);
  expect(entries.every(({p})=>validLedgerContinuationBullet(p))).toBe(true);
  const copied=structuredClone(entries);
  expect(validLedgerContinuationBullet(copied[0].p)).toBe(false);
  for(const x of copied)delete x.p.runs[0].style.baselineLiftHalfPt;
  expect(copied).toEqual(original);
});
test("refuses the whole group on missing, mismatched, or reflowed geometry",()=>{
  for(const mutate of [
    (e:ReturnType<typeof sample>)=>{ e.pop(); },
    (e:ReturnType<typeof sample>)=>{ e[1].proof.lines=2; },
    (e:ReturnType<typeof sample>)=>{ e[2].p.afterMm=.8; },
    (e:ReturnType<typeof sample>)=>{ e[0].proof.text="Anderer Text"; },
  ]) {
    const e=sample();mutate(e);const before=structuredClone(e);
    expect(applyLedgerContinuationBullets(e)).toBe(false);
    expect(e).toEqual(before);
  }
});
