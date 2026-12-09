import { walkBlocks, type DocumentPart } from "./model";
import { twips } from "./xml";

type Marker = { id:string; text:string; yPt:number };
export type SidebarStrengthCadence = {previous:Marker; heading:Marker; first:Marker; last:Marker};

const normalize = (s:string) => s.normalize("NFKC").toLocaleUpperCase("de-CH").replace(/\s+/gu," ").trim();
const mm = (tw:number) => tw*25.4/1440;

/** Move an early strength heading within the two existing neighboring
 * gaps and allow only a small shared displacement of its editable list. */
export function projectSidebarStrengthCadence(part:DocumentPart, proof:SidebarStrengthCadence|undefined) {
  if(!proof || part.id!=="cv" || part.layout.mode!=="sidebar" || part.layout.side!=="left" ||
    ![proof.previous,proof.heading,proof.first,proof.last].every(m=>Number.isFinite(m.yPt)) ||
    !proof.previous.id.startsWith("cv.entry.hobbys:") ||
    proof.heading.id!=="cv.section.staerken.heading" ||
    !proof.first.id.startsWith("cv.entry.staerken:") || !proof.last.id.startsWith("cv.entry.staerken:") ||
    proof.first.id===proof.last.id || proof.last.yPt>(part.page.heightMm-part.page.margins.bottom-14)*72/25.4) return;
  const table=part.blocks.find(p=>p.id==="cv.sidebar");
  if(table?.kind!=="table" || table.position || table.rows.length!==1 ||
     table.rows[0].cells.length!==3 || table.rows[0].cellRowSpans || table.rows[0].spanContactColumns ||
     part.blocks.some(p=>p.kind==="page-break")) return;
  const track=walkBlocks(table.rows[0].cells[0]).filter(p=>p.kind==="paragraph");
  const i=track.findIndex(p=>p.id===proof.previous.id);
  const rows=track.slice(i,i+4);
  const source=[proof.previous,proof.heading,proof.first,proof.last];
  if(i<0 || rows.length!==4 || i+4!==track.length || rows.some((p,j)=>p.id!==source[j].id ||
    p.runs.length!==1 || normalize(p.runs[0].text)!==normalize(source[j].text) ||
    p.align!=="left" || !p.exactLineHeightPt || p.beforeMm ||
    Boolean(p.flowSurface?.spacingOwner) || p.flowSurface?.paddingYMm ||
    p.bottomRule || p.leadingRule || p.ruleColor))return;
  const [previous,heading,first,last]=rows;
  if(heading.role!=="heading" || heading.list || previous.list || !first.list || !last.list ||
    twips(previous.afterMm)<95 || twips(previous.afterMm)>130 ||
    twips(heading.afterMm)<150 || twips(heading.afterMm)>214) return;
  const [p,h,b,c]=rows.map(row=>Math.round(row.exactLineHeightPt!*20));
  if(p<268 || p>283 || h<230 || h>242 || b<294 || b>307 || b!==c) return;
  const lead = p*.2+twips(previous.afterMm)+h*.8;
  const tail = h*.2+twips(heading.afterMm)+b*.8;
  const add=Math.round((proof.heading.yPt-proof.previous.yPt)*20-lead);
  const cut=Math.round(tail-(proof.first.yPt-proof.heading.yPt)*20);
  if(add<65 || add>118 || cut<53 || cut>105 || add-cut < 0 || add-cut>36 ||
    twips(heading.afterMm)-cut<72) return;
  previous.afterMm=mm(twips(previous.afterMm)+add);
  heading.afterMm=mm(twips(heading.afterMm)-cut);
}
