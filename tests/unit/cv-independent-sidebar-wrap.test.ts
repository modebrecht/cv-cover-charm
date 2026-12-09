import {expect,test} from "bun:test";
import {projectIndependentSidebarWrap} from "../../src/lib/docx-next/cv-layout-projection";
import {cvPinnedRegularWordAdvance} from "../../src/lib/docx-next/cv-regular-advance";
import type {InteriorTextMetrics} from "../../src/lib/docx-next/interior-metrics";
import type {DocumentPart,Paragraph,TableBlock} from "../../src/lib/docx-next/model";

const id="cv.entry.erfahrung:real";
const first="Mit einer Lernenden Reifen geprüft, Licht eingestellt und";
const last="Werkzeuge sortiert.";
const string=first+" "+last;
const advance=(s:string)=>cvPinnedRegularWordAdvance(s)!.map(x=>x.full) as [number,number];
function fixture() {
 const make=(field:string,text:string):Paragraph=>({
  id:id+"."+field,kind:"paragraph",role:"body",align:"left",
  beforeMm:0,afterMm:0,lineHeight:1.35,exactLineHeightPt:13.15,keepNext:false,keepLines:false,
  runs:[{id:field,text,style:{font:"Arial",color:"111111",sizePt:10.5,bold:false,italic:false,underline:false}}]
 });
 const p=make("description",string);
 const row:TableBlock={kind:"table",id:id+".dateRail",widths:[1,1],columnWidthsMm:[25.262,null],
  decoration:{paddingXMm:0,paddingYMm:0},rows:[{cells:[[make("date","April 2026")],
   [make("title","Velowerkstatt"),make("place","Olten"),p]],keepTogether:true}]};
 const frame:TableBlock={kind:"table",id:"cv.sidebar",widths:[1,1,1],columnWidthsMm:[55,2,null],
  decoration:{paddingXMm:0,paddingYMm:0},rows:[{cells:[[],[],[
    {kind:"section",id:"cv.section.erfahrung",width:"full",startPage:1,blocks:[row]}
  ]],keepTogether:true,cellDecorations:[undefined,undefined,{paddingXMm:0,paddingYMm:0}]}]};
 const part={id:"cv",layout:{mode:"sidebar",side:"left"},page:{widthMm:210,heightMm:297,margins:{left:20,right:20,top:20,bottom:20}},blocks:[frame]} as DocumentPart;
 const flow={pages:1,independentSidebarWrap:{[p.id]:{
  text:string,sourceLanePt:252,wordsPerLine:[first.split(" ").length,last.split(" ").length],
  lines:[{graphemes:first.length,nativeAdvancePerPt:advance(first),authoredAdvancePt:248,
    withNext:{graphemes:(first+" Werkzeuge").length,nativeAdvancePerPt:advance(first+" Werkzeuge")}},
   {graphemes:last.length,nativeAdvancePerPt:advance(last),authoredAdvancePt:84}]
 }}} as NonNullable<InteriorTextMetrics["cvPageFlow"]>;
 return {part,p,row,flow};
}
test("reshape an editable two-line sidebar paragraph without inserting breaks",()=>{
 const f=fixture();
 projectIndependentSidebarWrap(f.part,f.flow);
 expect(f.p.runs[0].style.horizontalScalePct).toBeLessThan(100);
 expect(f.p.runs[0].text).toBe(string);
 expect(f.p.exactLineHeightPt).toBe(13.15);
 expect(f.row.rows[0].cells[1]).toHaveLength(3);
});
test("do not use first-page width proof on split sidebars or reserved atypical rows",()=>{
 for(const vary of [
  (f:ReturnType<typeof fixture>)=>{f.flow.pages=2;},
  (f:ReturnType<typeof fixture>)=>{f.row.rows[0].minimumHeightMm=4;},
 ]){
  const f=fixture();vary(f);const old=structuredClone(f.p);
  projectIndependentSidebarWrap(f.part,f.flow);
  expect(f.p).toEqual(old);
 }
});
