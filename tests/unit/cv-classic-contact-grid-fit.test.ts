import { expect,test } from "bun:test";
import { CONTACT_GRID_IDS,projectClassicContactGridFit } from "../../src/lib/docx-next/cv-classic-contact-grid-fit";
import type {DocumentPart, Paragraph, TableBlock} from "../../src/lib/docx-next/model";

const text=[["Rosenweg 18","4500 Solothurn"],["079 555 18 23","kontakt@beispiel.ch"],["Geburtsdatum:","24.03.2011"]];
function fixture() {
 const rows=CONTACT_GRID_IDS.map((ids,i)=>({ cells:ids.map((id,j)=>[{
   kind:"paragraph",id,role:"body",beforeMm:0,afterMm:0,align:"left",lineHeight:1,
   exactLineHeightPt:14,keepNext:false,keepLines:false,
   runs:[{id:"f:"+id,fieldId:id,text:text[i][j],style:{
    font:"Trebuchet MS",sizePt:i===2?11:11.5,color:"111111",bold:false,italic:false,underline:false
   }}],
 } as Paragraph]) }));
 const table:TableBlock={kind:"table",id:"cv.person.contact",widths:[1,1],widthMm:170,
   columnWidthsMm:[81.1*25.4/72,null],rows,
   decoration:{borderColor:"FFFFFF",borderWidthMm:0,paddingXMm:0,paddingYMm:0}};
 const part={id:"cv",layout:{mode:"classic"},page:{widthMm:210,margins:{left:17,right:20}},
   blocks:[{kind:"section",id:"cv.section.person",blocks:[table]}]} as DocumentPart;
 const fields=Object.fromEntries(CONTACT_GRID_IDS.flatMap((ids,i)=>ids.map((id,j)=>[id,{text:text[i][j]}])));
 const proof={leftPt:17*72/25.4,offsetPt:77.5,fields};
 return {part,table,proof,rows};
}
test("the measured common divider changes only with one-line fit in both native faces",()=>{
 const {part,table,proof,rows}=fixture();
 projectClassicContactGridFit(part,proof);
 expect(table.columnWidthsMm?.[0]).toBeCloseTo(77.5*25.4/72);
 expect(rows[2].cells[0][0].runs[0].style.horizontalScalePct).toBe(95);
 expect(rows[2].cells[1][0].runs[0].text).toBe(text[2][1]);
 expect(rows[0].cells[0][0].exactLineHeightPt).toBe(14);
});
test("an unsafe narrow label or altered match retains the native divider",()=>{
 const {part,table,proof,rows}=fixture();
 projectClassicContactGridFit(part,{...proof,offsetPt:67});
 projectClassicContactGridFit(part,{...proof,fields:{...proof.fields,"cv.person.email":{text:"unrelated"}}});
 expect(table.columnWidthsMm?.[0]).toBeCloseTo(81.1*25.4/72);
 expect(rows[2].cells[0][0].runs[0].style.horizontalScalePct).toBeUndefined();
});
