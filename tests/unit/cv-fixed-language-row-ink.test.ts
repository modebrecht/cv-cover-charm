import {expect,test} from "bun:test";
import {projectFixedLanguageRowInk} from "../../src/lib/docx-next/cv-native-baseline";
import type {DocumentPart,Paragraph} from "../../src/lib/docx-next/model";
import type {InteriorTextMetrics} from "../../src/lib/docx-next/interior-metrics";
import {twips} from "../../src/lib/docx-next/xml";
const labels=[["Deutsch","Muttersprache"],["Englisch","Gut in Wort und Schrift"],["Italienisch","Grundkenntnisse"]];
function fixture(drift: number) {
 const make=(id: string,text: string,exactLineHeightPt:number,afterMm:number):Paragraph=>({
  kind:"paragraph",id,role:"body",align:"left",beforeMm:0,afterMm,lineHeight:1.2,exactLineHeightPt,
  keepNext:false,keepLines:false,runs:[{id,text,style:{font:"Trebuchet MS",color:"111111",
   sizePt:10,bold:false,italic:false,underline:false}}]
 });
 const head=make("cv.section.sprachen.heading","Sprachen",14,0);
 const groups=labels.map((values,i)=>values.map((t,j)=>make("cv.entry.sprachen:"+i+(j?".level":".name"),t,j?12.6:12.45,.55)));
 const cv={id:"cv",page:{widthMm:210,heightMm:297,margins:{top:20,right:20,bottom:20,left:20}},
  layout:{mode:"classic"},blocks:[{kind:"section",id:"cv.section.sprachen",width:"full",startPage:1,
   heading:head,blocks:groups.map((row,i)=>({kind:"table",id:"cv.entry.sprachen:"+i+".languageRow",widthMm:170,
    columnWidthsMm:[26,null],widths:[1,1],rows:[{cells:row.map(p=>[p]),keepTogether:true}]}))}]} as DocumentPart;
 const point=(p:Paragraph,baselinePt:number)=>({id:p.id,text:p.runs[0].text,lines:1,baselinePt});
 const top=twips(20)/20;
 const flow={pages:1,measuredBaselines:[point(head,top+14*.8),...groups.flatMap((r,i)=>r.map(p=>
  point(p,top+14+i*(12.6+twips(.55)/20+2)+p.exactLineHeightPt!*.8-drift)))]} as
  NonNullable<InteriorTextMetrics["cvPageFlow"]>;
 return {cv,flow,groups,head};
}
test("retains the authored heading and exact geometry when paired glyphs sit low",()=>{
 const {cv,flow,groups,head}=fixture(3);
 projectFixedLanguageRowInk(cv,flow);
 expect(groups.map(r=>r.map(p=>p.runs[0].style.baselineLiftHalfPt))).toEqual([[5,5],[5,5],[5,5]]);
 expect(head.runs[0].style.baselineLiftHalfPt).toBeUndefined();
 expect(groups.map(r=>r.map(p=>p.exactLineHeightPt))).toEqual([[12.45,12.6],[12.45,12.6],[12.45,12.6]]);
 expect(groups.map(r=>r.map(p=>p.runs[0].text))).toEqual(labels);
});
test("does not touch correctly placed, wrapped, non-classic or inconsistent rows",()=>{
 for(const state of ["near","wrapped","heading","sidebar"]){
  const {cv,flow,groups}=fixture(state==="near"?.7:3);
  if(state==="wrapped")flow.measuredBaselines![2].lines=2;
  if(state==="heading")flow.measuredBaselines![0].baselinePt-=1;
  if(state==="sidebar")cv.layout.mode="sidebar";
  projectFixedLanguageRowInk(cv,flow);
  expect(groups.every(r=>r.every(p=>!p.stockLanguageRowOptics))).toBe(true);
 }
});
test("uses measured ambient native width for a nested two-cell table with no explicit width",()=>{
 const {cv,flow,groups}=fixture(3);
 const section=cv.blocks[0];
 if(section.kind!=="section")throw new Error("fixture must be a native section");
 for(const row of section.blocks)if(row.kind==="table")delete row.widthMm;
 projectFixedLanguageRowInk(cv,flow);
 expect(groups.every(r=>r.every(p=>p.stockLanguageRowOptics))).toBe(true);
});
test("projects a continuation only after its explicit native seam is verified",()=>{
 const {cv,flow,groups,head}=fixture(2.6);
 const language=cv.blocks[0];
 cv.blocks=[{...head,id:"cv.documentTitle"},{kind:"page-break",id:"cv.classic.page.2",pageBreakBefore:true},language];
 flow.pages=2;
 flow.measuredBaselinesByPage=[[],flow.measuredBaselines!.map(p=>({...p,baselinePt:p.baselinePt+1}))];
 projectFixedLanguageRowInk(cv,flow);
 expect(groups.every(r=>r.every(p=>!p.stockLanguageRowOptics))).toBe(true);
 projectFixedLanguageRowInk(cv,flow,true);
 expect(groups.map(r=>r.map(p=>p.runs[0].style.baselineLiftHalfPt))).toEqual([[4,4],[4,4],[4,4]]);
});
