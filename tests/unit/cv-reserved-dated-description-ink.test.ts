import { expect, test } from "bun:test";
import { projectReservedDatedDescriptionInk } from "../../src/lib/docx-next/cv-native-baseline";
import type { InteriorTextMetrics } from "../../src/lib/docx-next/interior-metrics";
import type { DocumentPart, Paragraph, TableBlock } from "../../src/lib/docx-next/model";
import { cvPinnedRegularWordAdvance } from "../../src/lib/docx-next/cv-regular-advance";
import { twips } from "../../src/lib/docx-next/xml";

const text="Unterlagen geordnet und bei einer Lieferung im Team mitgearbeitet.";
function fixture() {
  const make=(n:number):Paragraph=>({
    kind:"paragraph",id:"cv.entry.erfahrung:"+n+".description",role:"body",
    align:"left",beforeMm:0,afterMm:.45,lineHeight:1.35,exactLineHeightPt:13.15,
    keepNext:false,keepLines:false,
    runs:[{id:"description"+n,text,style:{font:"Arial",color:"111111",sizePt:10.5,
      bold:false,italic:false,underline:false}}]
  });
  const ps=[make(0),make(1)];
  const tables=ps.map((p): TableBlock => ({
    kind:"table",id:p.id.replace(/\.description$/,".dateRail"),widths:[1,1],columnWidthsMm:[26,null],
    rows:[{cells:[[],[p]],keepTogether:true}],
  }));
  const cv={id:"cv",layout:{mode:"classic"},page:{widthMm:210,heightMm:297,margins:{top:20,right:20,bottom:20,left:20}},
    blocks:[{id:"cv.section.erfahrung",kind:"section",width:"full",startPage:1,blocks:tables}]} as DocumentPart;
  const fit=11 * cvPinnedRegularWordAdvance(text)![0].prefix;
  const flow={pages:1,measuredBaselines:ps.map((p,i)=>({id:p.id,text,lines:1,
    baselinePt:(twips(20)+263*.8+i*(263+twips(.45)+40))/20-.9,sizePt:11.875})),
    singleLineProseInk:Object.fromEntries(ps.map(p=>[p.id,{text,originToLastPt:fit}]))
  } as NonNullable<InteriorTextMetrics["cvPageFlow"]>;
  return {cv,ps,flow};
}
test("fit the same native readable line without moving its flow",()=>{
 const {cv,ps,flow}=fixture();
 projectReservedDatedDescriptionInk(cv,flow);
 expect(ps.map(p=>p.runs[0].style.sizePt)).toEqual([11,11]);
 expect(ps.map(p=>p.runs[0].style.baselineLiftHalfPt)).toEqual([1,1]);
 expect(ps.map(p=>p.exactLineHeightPt)).toEqual([13.15,13.15]);
 expect(ps.map(p=>p.runs[0].text)).toEqual([text,text]);
});
test("do not lift a baseline which already sits above authored ink",()=>{
 const {cv,ps,flow}=fixture();
 for(const c of flow.measuredBaselines!)c.baselinePt+=1.5;
 projectReservedDatedDescriptionInk(cv,flow);
 expect(ps.map(p=>p.runs[0].style.baselineLiftHalfPt)).toEqual([undefined,undefined]);
});
