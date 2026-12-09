import { expect, test } from "bun:test";
import { restoreReservedDatedTitleSize } from "../../src/lib/docx-next/cv-layout-projection";
import type { DocumentPart, Paragraph, TableBlock } from "../../src/lib/docx-next/model";

const id="cv.entry.erfahrung:work";
function fixture() {
  const title: Paragraph = {
    kind:"paragraph", id:id+".title", role:"body", align:"left",
    beforeMm:0, afterMm:.65, exactLineHeightPt:14.3,lineHeight:1.3,keepNext:false,keepLines:false,
    runs:[{id:id+".title",text:"Praxistag: Velowerkstatt",style:{font:"Arial",bold:true,italic:false,underline:false,
      color:"111111",sizePt:10.5,horizontalScalePct:97}}],
  };
  const date={...title,id:id+".date"};
  const rail: TableBlock={kind:"table",id:id+".dateRail", widths:[1,1],columnWidthsMm:[25,null],
    rows:[{cells:[[date],[title]],keepTogether:true}]};
  const cv={id:"cv", layout:{mode:"classic"},page:{widthMm:210,heightMm:297,margins:{left:18,right:18,top:20,bottom:20}},
    blocks:[{kind:"section",id:"cv.section.erfahrung",width:"full",startPage:1,blocks:[rail]}]} as DocumentPart;
  return {title,rail,cv,evidence:{[title.id]:{text:title.runs[0].text,originToLastPt:125,sourceSizePt:13.8,faces:[]}}};
}
test("refit only the editable title in the same reserved native line",()=>{
  const {title,cv,evidence}=fixture();
  const saved=structuredClone(title);
  restoreReservedDatedTitleSize(cv,evidence);
  expect(title.runs[0].style.sizePt).toBe(11.5);
  expect(title.runs[0].style.font).toBe(saved.runs[0].style.font);
  expect(title.runs[0].text).toBe(saved.runs[0].text);
  expect(title.exactLineHeightPt).toBe(saved.exactLineHeightPt);
  expect(title.afterMm).toBe(saved.afterMm);
});
test("skip unreserved pitch, insufficient width and custom text",()=>{
  for (const vary of [
    (f:ReturnType<typeof fixture>)=>{f.rail.columnWidthsMm=[140,null];},
    (f:ReturnType<typeof fixture>)=>{f.title.exactLineHeightPt=12.1;},
    (f:ReturnType<typeof fixture>)=>{f.evidence[f.title.id].text+="!";},
  ]) {
    const f=fixture();vary(f);const old=structuredClone(f.title);
    restoreReservedDatedTitleSize(f.cv,f.evidence);
    expect(f.title).toEqual(old);
  }
});
