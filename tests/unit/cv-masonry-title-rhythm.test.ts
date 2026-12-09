import {expect,test} from "bun:test";
import {measuredMasonryOpeningTitleEvidence} from "../../src/lib/docx-next/cv-native-baseline";
import type {DocumentPart,Paragraph} from "../../src/lib/docx-next/model";
import type {InteriorTextMetrics} from "../../src/lib/docx-next/interior-metrics";
import {twips} from "../../src/lib/docx-next/xml";

function fixture(){
 const rows:Paragraph[]=Array.from({length:6},(_,i)=>({
    id:"cv.entry.erfahrung:"+i+".title",kind:"paragraph",role:"body",align:"left",
    beforeMm:0,afterMm:0,lineHeight:1.3,exactLineHeightPt:14,keepNext:false,keepLines:false,
    runs:[{id:"title"+i,text:"Praktikum im Team",style:{font:"Arial",bold:true,italic:false,
      underline:false,color:"111111",sizePt:10.5}}]
 }));
 const page={widthMm:210,heightMm:297,margins:{top:20,right:20,bottom:20,left:20}};
 const part={id:"cv",layout:{mode:"classic"},page,blocks:[
    {id:"paper1",kind:"spacer",heightMm:1},{id:"paper2",kind:"spacer",heightMm:1},
    {id:"cv.section.erfahrung",kind:"section",width:"full",startPage:1,blocks:rows},
    {id:"cv.reading-columns:languages:sports",kind:"group",startPage:1,blocks:[]},
 ]} as DocumentPart;
 const before=(twips(20)+2*twips(1))/20;
 const flow={pages:1,measuredBaselines:rows.map((p,i)=>({id:p.id,text:p.runs[0].text,
   lines:1,baselinePt:before+(i+.8)*14-.4}))} as NonNullable<InteriorTextMetrics["cvPageFlow"]>;
 return {part,flow,rows};
}

test("uniform optical rhythm permits the same narrow title lift",()=>{
 const f=fixture();
 expect(measuredMasonryOpeningTitleEvidence(f.part,f.flow)).toEqual(new Set(f.rows.map(x=>x.id)));
});
test("a shift discontinuity does not justify a shared lift",()=>{
 const f=fixture();
 f.flow.measuredBaselines![0].baselinePt-=1.2;
 expect(measuredMasonryOpeningTitleEvidence(f.part,f.flow)).toBeUndefined();
});
