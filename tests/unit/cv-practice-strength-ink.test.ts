import {expect,test} from "bun:test";
import {projectCompactStrengthRunInk,projectVeryDensePracticeTitleInk} from "../../src/lib/docx-next/cv-native-baseline";
import {cvPinnedRegularWordAdvance} from "../../src/lib/docx-next/cv-regular-advance";
import {cvPinnedBoldWordAdvance} from "../../src/lib/docx-next/cv-bold-advance";
import type {DocBlock,DocumentPart,Paragraph} from "../../src/lib/docx-next/model";
import type {InteriorTextMetrics} from "../../src/lib/docx-next/interior-metrics";
import {twips} from "../../src/lib/docx-next/xml";
const page={widthMm:210,heightMm:297,margins:{top:20,left:20,right:20,bottom:20}};
const top=twips(20)/20;
type Flow=NonNullable<InteriorTextMetrics["cvPageFlow"]>;
function para(id:string,text:string,sizePt:number,bold:boolean,pitch:number):Paragraph {
 return {kind:"paragraph",id,role:"body",align:"left",beforeMm:0,afterMm:0,lineHeight:1.3,exactLineHeightPt:pitch,
  keepNext:false,keepLines:false,runs:[{id,text,style:{font:"Trebuchet MS",color:"111111",sizePt,bold,italic:false,underline:false}}]};
}
function part(id:string,blocks:DocBlock[]){
 return {id:"cv",layout:{mode:"classic"},page,blocks:[{kind:"section",id,width:"full",startPage:1,blocks}]} as DocumentPart;
}
function strengthFixture(){
 const rows=["Pünktlich und zuverlässig","Arbeite gern im Team"].map((t,i)=>{
  const p=para(`cv.entry.staerken:${i}`,t,9,false,13);
  p.list="bullet";p.listGroupId="strengths";p.runs[0].style.horizontalScalePct=90;
  return p;
 });
 const flow={pages:1,measuredBaselines:rows.map((p,i)=>{
  const text=p.runs[0].text,[x,y]=cvPinnedRegularWordAdvance(text)!;
  return {id:p.id,text,lines:1,baselinePt:top+i*13+13*.8-.4,
    toLastOriginPt:(.65*x.prefix+.35*y.prefix)*9.5*1.06,sizePt:11.4};
 })} as Flow;
 return {cv:part("cv.section.staerken",rows),rows,flow};
}
test("fits actual numbered strength text without moving its native markers or line boxes",()=>{
 const {cv,rows,flow}=strengthFixture();
 projectCompactStrengthRunInk(cv,flow);
 for(const p of rows) {
  expect(p.runs[0].style).toMatchObject({sizePt:9.5,horizontalScalePct:106,font:"Trebuchet MS"});
  expect(p.runs[0].style.baselineLiftHalfPt).toBeUndefined();
  expect([p.list,p.listGroupId,p.exactLineHeightPt]).toEqual(["bullet","strengths",13]);
 }
});
test("never fits a partially proven bullet group",()=>{
 const {cv,rows,flow}=strengthFixture();
 flow.measuredBaselines![1].baselinePt-=2;
 projectCompactStrengthRunInk(cv,flow);
 expect(rows.every(p=>p.runs[0].style.sizePt===9)).toBe(true);
});
test("fits repeated undersized bold native titles in unchanged full-width cells",()=>{
 const titles=Array.from({length:8},(_,i)=>para(`cv.entry.erfahrung:${i}.title`,"Praktikum im Atelier",8.5,true,12.5));
 const cells=titles.map((p,i)=>({kind:"table",id:`cv.entry.erfahrung:${i}.dateRail`,widthMm:170,
  widths:[1,1],columnWidthsMm:[27,null],rows:[{cells:[[],[p]],keepTogether:true}]} as DocBlock));
 const flow={pages:1,measuredBaselines:titles.map((p,i)=>{
  const text=p.runs[0].text,[x,y]=cvPinnedBoldWordAdvance(text)!;
  return {id:p.id,text,lines:1,baselinePt:top+i*14.5+10,
    toLastOriginPt:(.65*x.prefix+.35*y.prefix)*9.5*1.06,sizePt:12.2};
 })} as Flow;
 projectVeryDensePracticeTitleInk(part("cv.section.erfahrung",cells),flow);
 expect(titles.every(p=>p.runs[0].style.sizePt===9.5 && p.runs[0].style.horizontalScalePct===106 && p.exactLineHeightPt===12.5)).toBe(true);
});
