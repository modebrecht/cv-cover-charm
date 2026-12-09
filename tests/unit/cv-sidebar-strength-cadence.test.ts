import { expect,test } from "bun:test";
import {projectSidebarStrengthCadence,type SidebarStrengthCadence} from "../../src/lib/docx-next/cv-sidebar-strength-cadence";
import type {DocumentPart,Paragraph} from "../../src/lib/docx-next/model";
import {twips} from "../../src/lib/docx-next/xml";

const proof:SidebarStrengthCadence={
 previous:{id:"cv.entry.hobbys:h",text:"Zeichnen",yPt:575.5},
 heading:{id:"cv.section.staerken.heading",text:"STÄRKEN",yPt:597.8},
 first:{id:"cv.entry.staerken:a",text:"Zuverlässig",yPt:617.5},
 last:{id:"cv.entry.staerken:b",text:"Arbeite im Team",yPt:634.7},
};
function make(){
 const items=Object.values(proof).map((p,i):Paragraph=>({
   kind:"paragraph",id:p.id,role:i===1?"heading":"body",align:"left",beforeMm:0,
   afterMm:[110,188,43,0][i]*25.4/1440,exactLineHeightPt:[13.8,11.8,15,15][i],
   lineHeight:1,keepNext:false,keepLines:false,
   ...(i>=2?{list:"bullet" as const}:{}),
   runs:[{id:p.id,text:p.text,style:{font:"Arial",sizePt:10.5,color:"111111",bold:i===1,italic:false,underline:false}}],
 }));
 const part={id:"cv",layout:{mode:"sidebar",side:"left"},page:{heightMm:297,margins:{bottom:20}},
   blocks:[{kind:"table",id:"cv.sidebar",rows:[{cells:[items,[],[]]}]}]} as DocumentPart;
 return {part,items};
}
test("project a matched early rubric within a reserved editable sidebar list",()=>{
 const {part,items}=make();
 projectSidebarStrengthCadence(part,proof);
 expect(twips(items[0].afterMm)).toBe(202);
 expect(twips(items[1].afterMm)).toBe(107);
 expect(items[2].runs[0].text).toBe(proof.first.text);
 expect(items[2].exactLineHeightPt).toBe(15);
});
test("an unproven list change or unexpected flow retains original spacing",()=>{
 const {part,items}=make();
 projectSidebarStrengthCadence(part,{...proof,first:{...proof.first,text:"Kreativ"}});
 expect(twips(items[0].afterMm)).toBe(110);
 expect(twips(items[1].afterMm)).toBe(188);
});
