import {expect, test} from "bun:test";
import {projectClassicExactContactInk} from "../../src/lib/docx-next/cv-native-baseline";
import {stockContactInkIds,validStockContactRowOptics} from "../../src/lib/docx-next/cv-contact-row-optics";
import type {InteriorTextMetrics} from "../../src/lib/docx-next/interior-metrics";
import type {DocumentPart,Paragraph} from "../../src/lib/docx-next/model";
const values = [["Rosenweg 18","4535 Hubersdorf"],["079 123 45 67","lea@example.com"],["Geburtsdatum:","15. Mai 2011"]];
function fixture() {
  const fields: Paragraph[][] = stockContactInkIds.map((g,i)=>g.map((id,j)=>({
    id,kind:"paragraph",role:"contact",align:"left",beforeMm:0,afterMm:0,lineHeight:1.2,
    exactLineHeightPt:15,keepNext:false,keepLines:false,runs:[{id,text:values[i][j],
      style:{font:"Trebuchet MS",color:"111111",sizePt:10,bold:false,italic:false,underline:false}}],
  })));
  const root={id:"cv",layout:{mode:"classic"},page:{widthMm:210,heightMm:297,margins:{top:20,right:20,bottom:20,left:20}},
    blocks:[{id:"cv.section.person",kind:"section",width:"full",startPage:1,blocks:[{id:"cv.person.contact",kind:"table",
      widths:[1,1],widthMm:162,columnWidthsMm:[37,null],rows:fields.map(pair=>({cells:pair.map(p=>[p]),keepTogether:false}))}]}]} as DocumentPart;
  const flow={pages:1,measuredBaselines:fields.flatMap((g,i)=>g
    .filter(p=>!p.id.endsWith(".label"))
    .map(p=>({id:p.id,text:p.runs[0].text,lines:1,baselinePt:[67,84.9,97.2][i]})))} as
    NonNullable<InteriorTextMetrics["cvPageFlow"]>;
  return {root,flow,fields};
}
test("lifts only proven late exact native pairs, not adjacent early rows",()=>{
  const {root,flow,fields}=fixture();
  projectClassicExactContactInk(root,flow);
  expect(fields.map(r=>r.map(p=>p.runs[0].style.baselineLiftHalfPt))).toEqual([[2,2],[undefined,undefined],[4,4]]);
  expect(fields.flatMap(r=>r.map(p=>validStockContactRowOptics(p)))).toEqual([true,true,false,false,true,true]);
  expect(fields.flatMap(r=>r.map(p=>p.exactLineHeightPt))).toEqual([15,15,15,15,15,15]);
  expect(fields.map(r=>r.map(p=>p.runs[0].text))).toEqual(values);
});
test("keeps wrapped, decorated or independently misaligned contact rows unchanged",()=>{
  const {root,flow,fields}=fixture();
  flow.measuredBaselines!.find(r=>r.id==="cv.person.place")!.lines=2;
  fields[2][0].beforeMm=1;
  projectClassicExactContactInk(root,flow);
  expect(fields.every(r=>r.every(p=>!p.stockContactRowOptics))).toBe(true);
});
