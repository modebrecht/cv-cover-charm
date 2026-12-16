import type { InteriorTextMetrics } from "./interior-metrics";
import type {DocumentPart,Paragraph} from "./model";
import {twips} from "./xml";

type Flow=NonNullable<InteriorTextMetrics["cvPageFlow"]>;
const proven=new WeakMap<Paragraph,{name:string;text:string;track:number}>();
const valid=(p:Paragraph)=>p.id.startsWith("cv.entry.hobbys:")&&p.role==="body"&&
  p.list==="bullet"&&p.align==="left"&&!p.flowSurface&&!p.fieldControls&&!p.tabStopsMm?.length&&
  !p.authoredListTabMm&&!p.listIndentMm&&!p.indentMm&&!p.rightIndentMm&&p.runs.length===1&&
  !!p.exactLineHeightPt&&!!p.listGroupId&&p.runs[0].text.trim()===p.runs[0].text&&
  !/[\r\n\t]/u.test(p.runs[0].text);
export function measuredHobbyNumberingTrack(p:Paragraph){
 const a=proven.get(p);
 return a&&valid(p)&&a.name===p.listGroupId&&a.text===p.runs[0].text&&
  a.track>=280&&a.track<=320?{tab:a.track,hanging:240}:undefined;
}
/** Match the authored list tab once at numbering-group level; paragraph
 * indents do not reliably override a native bullet's tab in Writer. */
export function projectMeasuredHobbyNumbering(part:DocumentPart,flow:Flow){
 if(part.id!=="cv"||part.layout.mode!=="classic"||flow.pages!==1||flow.freeReference||
    !flow.measuredBaselines?.length)return;
 const groups=part.blocks.filter(b=>b.id==="cv.section.hobbys");
 const group=groups[0];
 if(groups.length!==1||group?.kind!=="section"||group.startPage!==1||
    group.width!=="full"||group.contentIndentMm||group.blocks.length<2||group.blocks.length>5||
    !group.blocks.every((b):b is Paragraph=>b.kind==="paragraph"&&valid(b)))return;
 const rows=group.blocks as Paragraph[];
 if(rows.some(r=>r.listGroupId!==rows[0].listGroupId))return;
 const measured=new Map(flow.measuredBaselines.map(f=>[f.id,f]));
 if(measured.size!==flow.measuredBaselines.length)return;
 const base=twips(part.page.margins.left)+240;
 const offsets=rows.map(p=>{
  const m=measured.get(p.id);
  if(!m||m.lines!==1||!Number.isFinite(m.xPt)||m.text!==p.runs[0].text)return NaN;
  return m.xPt!*20-base;
 });
 const median=[...offsets].sort((a,b)=>a-b)[Math.floor(offsets.length/2)];
 if(offsets.some(x=>!Number.isFinite(x)||Math.abs(x-median)>13)||median<80||median>145)return;
 const offset=Math.min(80,Math.max(45,Math.round(median*.62)));
 for(const p of rows)proven.set(p,{name:p.listGroupId!,text:p.runs[0].text,track:240+offset});
}
