import type { InteriorTextMetrics } from "./interior-metrics";
import type { DocumentPart, Paragraph } from "./model";
import { tableColumnWidths } from "./layouts";
import { cvRegularNativeAdvance } from "./cv-regular-advance";
import { twips } from "./xml";

const TAG = /^cv[.]entry[.]erfahrung:[^.]+[.]description$/;
export type CvAuthoredLastLine = {text:string; lanePt:number};

/** Measure only the last author-entered line, not an automatic browser wrap. */
export function measureCvAuthoredLastLine(node:HTMLElement, sheetWidthPx:number):CvAuthoredLastLine|undefined {
  const raw=node.firstChild;
  if(raw?.nodeType!==Node.TEXT_NODE || node.childNodes.length!==1 ||
     !Number.isFinite(sheetWidthPx) || sheetWidthPx<=0)return;
  const text=(raw as Text).data;
  const cut=text.indexOf("\n")+1;
  if(!cut || text.indexOf("\n",cut)>=0 || text!==text.trim() || /[\r\t\u00a0\u00ad]/u.test(text) ||
     text.length>380 || text.slice(cut).length<48 || text.slice(cut).trim()!==text.slice(cut))return;
  const range=document.createRange();
  range.setStart(raw,cut); range.setEnd(raw,text.length);
  const boxes=Array.from(range.getClientRects()).filter(r=>r.width>0);
  if(boxes.length!==1)return;
  const factor=210*72/(25.4*sheetWidthPx);
  const lanePt=node.getBoundingClientRect().width*factor;
  if(lanePt<330 || lanePt>417 || boxes[0].width*factor<lanePt*.78)return;
  return {text,lanePt};
}

type Flow=NonNullable<InteriorTextMetrics["cvPageFlow"]>;

/** Keep the author's line break editable. Only a narrowly overflowing last
 * segment in the fallback face gets a small, witnessed horizontal advance. */
export function projectStudioManualBreak(part:DocumentPart,flow:Flow):void {
  const measured=flow.studioManualBreak;
  if(part.id!=="cv" || part.layout.mode!=="classic" || flow.pages!==2 || flow.freeReference ||
     !measured || Object.keys(measured).length<2 || Object.keys(measured).length>4)return;
  const cut=part.blocks.findIndex(b=>b.kind==="page-break");
  if(cut<0 || part.blocks[cut].id!=="cv.classic.page.2" ||
     part.blocks.slice(cut+1).some(b=>b.kind==="page-break"))return;
  const main=part.blocks.slice(0,cut);
  if(main.some(b=>(b.kind==="image" && b.id!=="cv.person.photo") || b.kind==="paragraph-frame" || b.kind==="parallel-flow")) return;
  const section=main.find(b=>b.id==="cv.section.erfahrung");
  if(section?.kind!=="section" || section.width!=="full" || section.contentIndentMm ||
    section.startPage!==1 || section.blocks.length<5 || section.blocks.length>10)return;
  const actions:{p:Paragraph;prefix:string;suffix:string;pct:number}[]=[];
  for(const e of section.blocks){
    const field=e.id+".description";
    const proof=measured[field];
    if(!proof)continue;
    const q=e.kind==="entry" && e.blocks.length===1?e.blocks[0]:undefined;
    if(!TAG.test(field)||q?.kind!=="table" || q.id!==e.id+".dateRail" || q.position ||
      q.bodyBoundary || q.rows.length!==1 || q.rows[0].cells.length!==2 ||
      q.rows[0].cells[1].length!==3 || q.rows[0].cellRowSpans || q.rows[0].cellDecorations)return;
    const p=q.rows[0].cells[1][2];
    if(p.kind!=="paragraph"||p.id!==field||p.align!=="left"||p.role!=="body"||p.runs.length!==1 ||
      p.fieldControls || p.controlPlacement || p.flowSurface || p.list || p.rightIndentMm ||
      Math.round((p.exactLineHeightPt??0)*20)!==263)return;
    const r=p.runs[0], s=r.style;
    if(r.text!==proof.text || (r.fieldId && r.fieldId!==p.id) || Math.round(s.sizePt*2)!==21 || s.bold || s.italic ||
      s.underline || s.allCaps || s.horizontalScalePct || s.trackingPt || s.baselineLiftHalfPt)return;
    const cut=r.text.indexOf("\n")+1;
    if(!cut||r.text.indexOf("\n",cut)>=0)return;
    const suffix=r.text.slice(cut),faces=cvRegularNativeAdvance(suffix);
    if(faces?.length!==2)return;
    const page=part.page.widthMm-part.page.margins.left-part.page.margins.right;
    const width= q.widthMm??page-(q.indentMm??0);
    const [,lane]=tableColumnWidths(q,width);
    const cap=(twips(lane)-2*twips(q.decoration?.paddingXMm??2)-twips(p.indentMm??0))/20;
    if(cap<330 || cap>417 || Math.abs(cap-proof.lanePt)>9)return;
    const tre=faces[0].full*10.5, fallback=faces[1].full*10.5;
    if(tre>cap-0.5 || fallback<cap+0.1 || fallback>cap+16)return;
    const pct=Math.floor(100*(cap-0.4)/fallback);
    if(pct<95||pct>99)return;
    actions.push({p,prefix:r.text.slice(0,cut),suffix,pct});
  }
  if(actions.length!==Object.keys(measured).length)return;
  for(const {p,prefix,suffix,pct} of actions){
    const r=p.runs[0];
    p.runs=[{...r,text:prefix},{...r,id:r.id+".last-authored-line",fieldId:undefined,text:suffix,style:{...r.style,horizontalScalePct:pct}}];
  }
}
