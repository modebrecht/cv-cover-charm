import { expect, test } from "bun:test";
import { applyPairedContactInk, validPairedContactInk } from "../../src/lib/docx-next/cv-paired-contact-ink";
import type { Paragraph } from "../../src/lib/docx-next/model";
const profile = {
  serioes: [11.5,14.45,-3.04,-2.02,-6,-4],
  ledger: [9,12.15,-4.82,-3.8,-7,-6],
  modern: [10.5,14.45,-4.43,-3.41,-7,-5],
  gallery: [11.5,15.98,-4.66,-3.63,-8,-8],
  citrus: [10.5,14.45,-3.08,-2.07,-6,-6],
} as const;
function example(k:keyof typeof profile) {
  const [sizePt,exactLineHeightPt,before,after]=profile[k];
  const text=["Wiesenweg 9","4500 Solothurn","079 555 12 34","nora@example.test"];
  return ["address","place","phone","email"].map((id,i)=>{
    const row:Paragraph={kind:"paragraph",id:"cv.person."+id,role:"body",align:"left",
      beforeMm:0,afterMm:0,exactLineHeightPt,lineHeight:1,keepNext:false,keepLines:false,
      runs:[{id,text:text[i],style:{sizePt,font:"Arial",color:"111111",bold:false,italic:false,underline:false}}]};
    return {row,sample:{text:text[i],lines:1,xPt:i%2?128:57,widthPt:55,residualPt:i<2?before:after}};
  });
}
test("keeps table geometry and attaches the matching optical pair only",()=>{
  for(const k of ["serioes","ledger","modern","gallery","citrus"] as const){
    const rows=example(k), original=structuredClone(rows);
    applyPairedContactInk(rows,k);
    expect(rows.map(({row})=>row.runs[0].style.baselineLiftHalfPt)).toEqual([profile[k][4],profile[k][4],profile[k][5],profile[k][5]]);
    expect(rows.every(({row})=>validPairedContactInk(row,k))).toBe(true);
    const without=structuredClone(rows);
    for(const {row} of without){
      expect(validPairedContactInk(row,k)).toBe(false);
      delete row.runs[0].style.baselineLiftHalfPt;
    }
    expect(without).toEqual(original);
  }
});
test("rejects wrap, misalignment, conflicting evidence, or an existing shift atomically",()=>{
  for(const alter of [
    (r:ReturnType<typeof example>)=>{r[2].sample.lines=2;},
    (r:ReturnType<typeof example>)=>{r[1].sample.xPt+=1;},
    (r:ReturnType<typeof example>)=>{r[3].sample.residualPt+=.3;},
    (r:ReturnType<typeof example>)=>{r[0].row.runs[0].style.baselineLiftHalfPt=-3;},
  ]){
    const rows=example("modern");alter(rows);
    const old=structuredClone(rows);
    applyPairedContactInk(rows,"modern");
    expect(rows).toEqual(old);
  }
});

test("does not transfer two-page contact corrections onto a mismatched track",()=>{
  for(const template of ["gallery","citrus"] as const){
    for(const alter of [
      (rows:ReturnType<typeof example>)=>{rows[3].sample.lines=2;},
      (rows:ReturnType<typeof example>)=>{rows[1].sample.residualPt+=1;},
      (rows:ReturnType<typeof example>)=>{rows[0].row.exactLineHeightPt!+=1;},
      (rows:ReturnType<typeof example>)=>{rows[0].sample.text+=" (alt)";},
    ]){
      const rows=example(template);alter(rows);
      const old=structuredClone(rows);
      applyPairedContactInk(rows,template);
      expect(rows).toEqual(old);
    }
  }
});
