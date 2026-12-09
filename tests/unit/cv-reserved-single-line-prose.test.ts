import { expect, test } from "bun:test";
import { restoreReservedSingleLineProse } from "../../src/lib/docx-next/cv-layout-projection";
import type { DocumentPart, Paragraph, TableBlock } from "../../src/lib/docx-next/model";

const id="cv.entry.erfahrung:p";
function fixture() {
  const text="Ein Bewegungsangebot vorbereitet und die Gruppe beim Spielen begleitet.";
  const body: Paragraph = {
    kind:"paragraph", id:id+".description", role:"body", align:"left",
    beforeMm:0, afterMm:.5, exactLineHeightPt:14.55,lineHeight:1.3,keepNext:false,keepLines:false,
    runs:[{id:id+".description",text,style:{font:"Arial",bold:false,italic:false,underline:false,
      color:"111111",sizePt:10.5,horizontalScalePct:94}}],
  };
  const date={...body,id:id+".date"};
  const rail: TableBlock={kind:"table",id:id+".dateRail", widths:[1,1],columnWidthsMm:[25,null],
    rows:[{cells:[[date],[body]],keepTogether:true}]};
  const cv={id:"cv", layout:{mode:"classic"},page:{widthMm:210,heightMm:297,margins:{left:18,right:18,top:20,bottom:20}},
    blocks:[{kind:"section",id:"cv.section.erfahrung",width:"full",startPage:1,blocks:[rail]}]} as DocumentPart;
  return {text,body,rail,cv,evidence:{[body.id]:{text,originToLastPt:373.36}}};
}
test("make room for more readable existing ink without changing the row flow",()=>{
  const {text,body,rail,cv,evidence}=fixture();
  restoreReservedSingleLineProse(cv,evidence);
  expect(body.runs[0].style.horizontalScalePct).toBeGreaterThan(97);
  expect(body.runs[0].style.horizontalScalePct).toBeLessThanOrEqual(106);
  expect(body.exactLineHeightPt).toBe(14.55);
  expect(body.runs[0].text).toBe(text);
  expect(rail.columnWidthsMm).toEqual([25,null]);
});
test("respect the native width, compact rails and unmatched paragraph text",()=>{
  for (const vary of [
    (f:ReturnType<typeof fixture>)=>{f.rail.columnWidthsMm=[55,null];},
    (f:ReturnType<typeof fixture>)=>{f.body.exactLineHeightPt=12.6;},
    (f:ReturnType<typeof fixture>)=>{f.evidence[f.body.id].text+="!";},
  ]) {
    const f=fixture();vary(f);const old=structuredClone(f.body);
    restoreReservedSingleLineProse(f.cv,f.evidence);
    expect(f.body).toEqual(old);
  }
});

test("trim a previously overexpanded school line only with dual-font evidence and opt-in",()=>{
  const f=fixture();
  const section=f.cv.blocks[0];
  if(section.kind!=="section") throw new Error("Expected section");
  section.id="cv.section.schule";
  const run=f.body.runs[0];
  run.text="Wahlfach Technik und Gestaltung.";
  run.style.horizontalScalePct=113;
  f.body.indentMm=4.5;
  const proof={[f.body.id]:{text:run.text,originToLastPt:168}};
  restoreReservedSingleLineProse(f.cv,proof);
  expect(run.style.horizontalScalePct).toBe(113);
  restoreReservedSingleLineProse(f.cv,proof,true);
  expect(run.style.horizontalScalePct).toBeGreaterThanOrEqual(100);
  expect(run.style.horizontalScalePct).toBeLessThan(113);
  expect(run.text).toBe("Wahlfach Technik und Gestaltung.");
});
