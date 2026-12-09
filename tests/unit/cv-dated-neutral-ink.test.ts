import {expect,test} from "bun:test";
import {projectDatedNeutralInk} from "../../src/lib/docx-next/cv-dated-neutral-ink";
import type {DocumentPart,Paragraph} from "../../src/lib/docx-next/model";
const id="cv.entry.erfahrung:example";
function make() {
 const ps: Paragraph[]=["title","date","place"].map((k,i)=>({
  kind:"paragraph",id:id+"."+k,role:"body",align:"left",beforeMm:0,afterMm:0,
  lineHeight:1.2,keepNext:false,keepLines:false,runs:[{id:k,text:["Schnupperlehre","Mai 2026","Solothurn"][i],
   style:{font:"Trebuchet MS",color:k==="date"?"5D5D5D":"111111",sizePt:10,bold:false,italic:k==="date",underline:false}}]
 }));
 const part={id:"cv",blocks:[{id,kind:"entry",blocks:ps}]} as DocumentPart;
 const evidence=ps.slice(1).map(p=>({id:p.id,text:p.runs[0].text,color:"rgb(93, 93, 93)",weight:"400",lines:1}));
 return {part,ps,evidence};
}
test("uses authored secondary colour without changing font, text or date",()=>{
 const {part,ps,evidence}=make();
 projectDatedNeutralInk(part,evidence);
 expect(ps.map(p=>p.runs[0].style.color)).toEqual(["111111","5D5D5D","5D5D5D"]);
 expect(ps.map(p=>p.runs[0].style.italic)).toEqual([false,true,false]);
 expect(ps.map(p=>p.runs[0].text)).toEqual(["Schnupperlehre","Mai 2026","Solothurn"]);
});
test("keeps ambiguous, accent and unresolved weight/contrast pairs intact",()=>{
 for (const which of ["wrapped","duplicate","bold","accent","custom"]) {
  const {part,ps,evidence}=make();
  if(which==="wrapped")evidence[1].lines=2;
  if(which==="duplicate")evidence.push(evidence[1]);
  if(which==="bold")evidence[0].weight="650";
  if(which==="accent")evidence[1].color="rgb(102, 91, 88)";
  if(which==="custom")ps[2].runs[0].style.backgroundColor="AABBCC";
  projectDatedNeutralInk(part,evidence);
  expect(ps[2].runs[0].style.color).toBe("111111");
 }
});

test("can align the secondary place independently of a heavier authored date", () => {
 const {part,ps,evidence}=make();
 evidence[0].weight="650";
 ps[1].runs[0].style.color="111111";
 projectDatedNeutralInk(part,evidence,true);
 expect(ps.map(p=>p.runs[0].style.color)).toEqual(["111111","111111","5D5D5D"]);
 expect(ps[1].runs[0].style.italic).toBe(true);
});
