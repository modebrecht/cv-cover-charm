import {expect,test} from "bun:test";
import {projectStockListLeadTransfer} from "../../src/lib/docx-next/cv-native-baseline";
import type {DocumentPart,Paragraph} from "../../src/lib/docx-next/model";
import type {InteriorTextMetrics} from "../../src/lib/docx-next/interior-metrics";
import {twips} from "../../src/lib/docx-next/xml";
const mm=(t:number)=>t*25.4/1440;
function fixture(nextBefore=0) {
 const para=(id:string,text:string,pt:number,after=0):Paragraph=>({
   kind:"paragraph",id,role:"body",align:"left",beforeMm:0,afterMm:mm(after),
   lineHeight:1.2,keepNext:false,keepLines:false,exactLineHeightPt:pt,
   runs:[{id,text,style:{font:"Trebuchet MS",sizePt:10,color:"111111",bold:false,italic:false,underline:false}}],
 });
 const h=para("cv.section.staerken.heading","Stärken",10.1,76);h.role="heading";
 const one=para("cv.entry.staerken:0","Pünktlich und zuverlässig",13.15,17);
 const two=para("cv.entry.staerken:1","Arbeite gern im Team",13.15,17);
 for(const row of [one,two]) {row.list="bullet";row.listGroupId="strengths";}
 const next=para("cv.section.referenzen.heading","Referenzen",10.1);next.beforeMm=mm(nextBefore);
 const page={widthMm:210,heightMm:297,margins:{top:20,right:20,bottom:20,left:20}};
 const cv={id:"cv",layout:{mode:"classic"},page,blocks:[{id:"cv.section.staerken",kind:"section",
    width:"full",startPage:1,heading:h,blocks:[one,two]},next]} as DocumentPart;
 const t=twips(20)/20;
 const anchors=[{id:h.id,text:h.runs[0].text.toUpperCase(),lines:1,baselinePt:t+.8*10.1},...([one,two].map((p,i)=>({
    id:p.id,text:p.runs[0].text,lines:1,baselinePt:t+10.1+3.8+13.15*.8+14*i-2.9,
 })) )];
 return {cv,h,one,two,next,flow:{pages:1,measuredBaselines:anchors} as NonNullable<InteriorTextMetrics["cvPageFlow"]>};
}

test("advances the whole fixed numbered list and preserves following native flow",()=>{
 const {cv,h,one,two,flow}=fixture();
 projectStockListLeadTransfer(cv,flow);
 expect([twips(h.afterMm),twips(one.afterMm),twips(two.afterMm)]).toEqual([24,17,69]);
 expect([one.list,two.list,one.listGroupId,two.listGroupId]).toEqual(["bullet","bullet","strengths","strengths"]);
 expect(one.runs[0].style.baselineLiftHalfPt).toBeUndefined();
 expect(two.runs[0].style.baselineLiftHalfPt).toBeUndefined();
});

test("rejects the transfer if the next heading's before gap changes the collapse",()=>{
 const {cv,h,two,flow}=fixture(30);
 projectStockListLeadTransfer(cv,flow);
 expect([twips(h.afterMm),twips(two.afterMm)]).toEqual([76,17]);
});
