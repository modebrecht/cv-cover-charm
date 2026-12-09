import { CONTACT_GRID_IDS } from "./cv-classic-contact-grid-fit";
import { projectMeasuredPortraitPracticePitch } from "./cv-portrait-practice-pitch";
import { cvPinnedRegularWordAdvance } from "./cv-regular-advance";
import type { InteriorTextMetrics } from "./interior-metrics";
import { tableColumnWidths } from "./layouts";
import type { DocumentPart, Paragraph } from "./model";
import { twips } from "./xml";

type Flow = NonNullable<InteriorTextMetrics["cvPageFlow"]>;
const MM_PER_PT = 25.4 / 72;
const fromTw = (n:number) => n * 25.4 / 1440;
const same=(a:string,b:string)=>a.normalize("NFKC").trim()===b.normalize("NFKC").trim();

/** Reuse the visible left address lane rather than deriving it from the
 * email's full native width. A long email already owns two lines in the
 * browser; it must not squeeze the editable address, phone and date label
 * into extra lines and create a third page. */
export function projectLongPortraitContactGrid(part:DocumentPart, flow:Flow) {
  if(part.id!=="cv"||part.layout.mode!=="classic"||flow.pages!==2||flow.freeReference||
     flow.measuredBaselinesByPage?.length!==2||
     !part.blocks.some(b=>b.kind==="image"&&b.placement==="left"))return;
  const who=part.blocks.find(b=>b.id==="cv.section.person");
  const t=who?.kind==="section"&&who.startPage===1&&who.blocks.length===1?who.blocks[0]:undefined;
  if(t?.kind!=="table"||t.id!=="cv.person.contact"||t.position||!t.widthMm||
     t.widths.length!==2||t.rows.length!==3||t.decoration?.borderWidthMm||
     t.rows.some(r=>r.cells.length!==2||r.cells.some(c=>c.length!==1)||
         r.cellDecorations||r.spanContactColumns||r.cellRowSpans))return;
  const [oldLeft]=tableColumnWidths(t,t.widthMm);
  const inset=t.indentMm??0,pad=t.decoration?.paddingXMm??2;
  if(oldLeft/MM_PER_PT<66||oldLeft/MM_PER_PT>81||inset<31||inset>38||pad<.75||pad>1.5)return;
  const observed=flow.measuredBaselinesByPage[0], sample=new Map(observed.map(m=>[m.id,m]));
  if(sample.size!==observed.length)return;
  const grid:Paragraph[][]=[];
  for(const [i,row] of t.rows.entries()){
    const siblings:Paragraph[]=[];
    for(const [j,[p]] of row.cells.entries()){
      if(p.kind!=="paragraph"||p.id!==CONTACT_GRID_IDS[i][j]||p.runs.length!==1||
         p.align!=="left"||p.indentMm||p.rightIndentMm||p.flowSurface||p.list||p.bottomRule||
         p.runs[0].style.bold||p.runs[0].style.italic||p.runs[0].style.horizontalScalePct||
         p.runs[0].style.trackingPt||Math.round(p.runs[0].style.sizePt*2)!==21)return;
      siblings.push(p);
    }
    grid.push(siblings);
  }
  const [[address,place],[phone,email],[label,birth]]=grid;
  const addr=sample.get(address.id), placeMark=sample.get(place.id),
    phoneMark=sample.get(phone.id),date=sample.get(birth.id);
  if(!addr||!placeMark||!phoneMark||!date||![
    [addr,address],[placeMark,place],[phoneMark,phone],[date,birth],
  ].every(([m,p])=>"lines" in m&&"runs" in p&&m.lines===1&&same(m.text,p.runs[0].text))||
     label.runs[0].text!=="Geburtsdatum:"||sample.has(email.id)||
     !/^\S{20,45}@[^\s@]{5,25}$/u.test(email.runs[0].text))return;
  const dx=(part.page.margins.left+inset+pad)/MM_PER_PT-(addr.xPt??NaN);
  const offset=(placeMark.xPt??NaN)-(addr.xPt??NaN);
  const authoredWidth=addr.firstWidthPt??NaN;
  const emailRowHeight=date.baselinePt-phoneMark.baselinePt;
  if(![dx,offset,authoredWidth,emailRowHeight].every(Number.isFinite)||
     dx<4.5||dx>7.5||offset<90||offset>99.5||authoredWidth<84||authoredWidth>94||
     emailRowHeight<29||emailRowHeight>33||
     Math.abs((date.xPt??Infinity)-(placeMark.xPt??0))>.15 ||
     Math.abs((phoneMark.xPt??Infinity)-(addr.xPt??0))>.15)return;
  const width=(p:Paragraph)=>{
    const a=cvPinnedRegularWordAdvance(p.runs[0].text);
    return a?Math.max(...a.map(m=>m.full))*p.runs[0].style.sizePt:Infinity;
  };
  const widthPt=Math.round((offset+11.4)*20)/20;
  const rightPt=t.widthMm/MM_PER_PT-widthPt;
  const compact=offset>=97 && oldLeft/MM_PER_PT>=77;
  if((offset>95 || oldLeft/MM_PER_PT>75 || authoredWidth>90) && !compact)return;
  const reserve=2*pad/MM_PER_PT;
  const compressed=width(address)*.90;
  if(widthPt<103.5||widthPt>(compact?111:107)||rightPt<(compact?108:113)||rightPt>121||
     compressed+1.5>Math.min(offset,widthPt-reserve)||
     [phone,label].some(p=>width(p)+3>Math.min(offset,widthPt-reserve))||
     [place,birth].some(p=>width(p)+2>rightPt-reserve))return;
  const rightInk=widthPt-offset;
  const emailWidth=width(email);
  // Keep the real two-line email in the right track. If the stricter
  // text-only translation ran out of room, reuse its existing cell rather
  // than squeezing the email or forcing a particular substring break.
  const shortCapacity=rightPt-reserve;
  const releaseEmailWidth=compact||emailWidth+6>2*shortCapacity;
  if(!Number.isFinite(emailWidth)||emailWidth+6>2*(shortCapacity+rightInk)||
     (placeMark.xPt??Infinity)+shortCapacity+rightInk>
       (part.page.widthMm-part.page.margins.right)/MM_PER_PT)return;
  if(!projectMeasuredPortraitPracticePitch(part,flow,compact?"compact":true))return;
  t.columnWidthsMm=[widthPt*MM_PER_PT,null];
  t.indentMm=fromTw(twips(inset)-Math.round(dx*20));
  address.runs[0].style={...address.runs[0].style,horizontalScalePct:90};
  for(const p of [place,email,birth]){
    p.indentMm=-rightInk*MM_PER_PT;
    p.rightIndentMm=p===email&&releaseEmailWidth?0:rightInk*MM_PER_PT;
  }
}
