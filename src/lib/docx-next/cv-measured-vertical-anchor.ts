import type { DocumentPart, Paragraph } from "./model";
import type { InteriorTextMetrics } from "./interior-metrics";
import { walkBlocks } from "./model";
import { twips } from "./xml";

type Run=Paragraph["runs"][number];
const proof=new WeakMap<Paragraph,{part:DocumentPart;run:Run;lift:number}>();
const stock=(x:Paragraph)=>{
  const s=x.runs[0]?.style;
  return x.runs.length===1 && x.align==="left" && !x.flowSurface && !x.list && !x.bottomRule &&
     !!x.exactLineHeightPt && !!s && /^(Arial|Trebuchet MS)$/.test(s.font) &&
     !s.bold && !s.italic && !s.underline && !s.allCaps && !(s.trackingPt??0) &&
     !s.horizontalScalePct && !s.backgroundColor && s.baselineLiftHalfPt===undefined &&
     !!x.runs[0].text.trim() && !/[\r\n\t]/u.test(x.runs[0].text);
};
function apply(part:DocumentPart,p:Paragraph,lift:number){
 const run=p.runs[0];
 run.style={...run.style,baselineLiftHalfPt:lift};
 proof.set(p,{part,run,lift});
}
export function validMeasuredVerticalAnchor(part:DocumentPart,p:Paragraph,run:Run){
 const x=proof.get(p);
 return !!x && x.part===part && x.run===run && p.runs[0]===run && p.runs.length===1 &&
    run.style.baselineLiftHalfPt===x.lift && (x.lift===2||x.lift===4||x.lift===6||x.lift===-5) &&
    (p.id==="cv.entry.schule:sek.date" || /^cv[.]person[.](geburtsdatum([.]label)?|phone|email)$/.test(p.id));
}

export function refineMeasuredVerticalAnchor(part:DocumentPart,flow:InteriorTextMetrics["cvPageFlow"],template:string){
 if(part.id!=="cv" || !flow || flow.freeReference || flow.pages!==2)return;
 const web=flow.measuredBaselinesByPage?.[0]??flow.measuredBaselines??[];
 const field=(p:Paragraph)=>web.find(r=>r.id===p.id && r.lines===1 && Number.isFinite(r.baselinePt) &&
   r.text.trim()===p.runs[0].text.trim());
 if(template==="studio2"){
  // The opening education date and school name are adjacent in the measured
  // right rail. Keep an exact line box; translate only the editable date ink.
  const p=walkBlocks(part.blocks).find(b=>b.kind==="paragraph"&&b.id==="cv.entry.schule:sek.date");
  if(p?.kind!=="paragraph" || !stock(p) || Math.round(p.exactLineHeightPt!*20)!==248 ||
     twips(p.afterMm)!==28 || p.beforeMm || Math.round(p.runs[0].style.sizePt*2)!==19)return;
  const w=field(p);
  const heading=web.find(r=>r.id==="cv.section.schule.heading"&&r.lines===1);
  if(!w || !heading || w.baselinePt-heading.baselinePt<12 || w.baselinePt-heading.baselinePt>27)return;
  apply(part,p,-5);
  return;
 }
 if(part.layout.mode!=="classic" || !["brief","citrus"].includes(template))return;
 const section=part.blocks.find(b=>b.id==="cv.section.person");
 if(section?.kind!=="section" || section.blocks.length!==1 || section.startPage!==1)return;
 const t=section.blocks[0];
 if(t.kind!=="table" || t.id!=="cv.person.contact" || t.position || t.rows.length!==3 ||
    t.rows.some(r=>r.cells.length!==2 || r.cells.some(c=>c.length!==1) || r.cellRowSpans || r.spanContactColumns))return;
 const [label,date]=t.rows[2].cells.map(c=>c[0]);
 if(label.kind!=="paragraph" || date.kind!=="paragraph" || label.id!=="cv.person.geburtsdatum.label" ||
    date.id!=="cv.person.geburtsdatum" || !stock(label) || !stock(date) ||
    label.beforeMm!==date.beforeMm || label.afterMm!==date.afterMm || !field(date))return;
 const [phone,email]=t.rows[1].cells.map(c=>c[0]);
 if(phone.kind!=="paragraph" || email.kind!=="paragraph" || phone.id!=="cv.person.phone" ||
    email.id!=="cv.person.email" || !field(phone) || !field(email))return;
 const cadence=field(date)!.baselinePt-field(email)!.baselinePt;
 const d=template==="brief"?{pitch:320,points:21,before:77,after:34,lift:6}:{pitch:289,points:22,before:0,after:0,lift:6};
 if(cadence<14 || cadence>17 || ![label,date].every(p=>Math.round(p.exactLineHeightPt!*20)===d.pitch &&
     Math.round(p.runs[0].style.sizePt*2)===d.points && twips(p.beforeMm)===d.before && twips(p.afterMm)===d.after))return;
 if(template==="citrus"){
  if(![phone,email].every(p=>stock(p) && Math.round(p.exactLineHeightPt!*20)===d.pitch &&
      Math.round(p.runs[0].style.sizePt*2)===d.points && !p.beforeMm && !p.afterMm))return;
  for(const p of [phone,email])apply(part,p,2);
 }
 for(const p of [label,date])apply(part,p,d.lift);
}
