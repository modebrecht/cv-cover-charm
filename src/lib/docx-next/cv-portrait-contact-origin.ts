import { CONTACT_GRID_IDS } from "./cv-classic-contact-grid-fit";
import { cvPinnedRegularWordAdvance } from "./cv-regular-advance";
import type { InteriorTextMetrics } from "./interior-metrics";
import { tableColumnWidths } from "./layouts";
import type { DocumentPart, Paragraph } from "./model";

type Flow = NonNullable<InteriorTextMetrics["cvPageFlow"]>;
const MM_PER_PT = 25.4 / 72;
const same = (a:string,b:string) => a.normalize("NFKC").trim() === b.normalize("NFKC").trim();

/** Align the two editable contact tracks with the live preview without making
 * the text lanes narrower. Resizing the native table instead may wrap a label
 * in the replacement font and displace the entire opening body. */
export function projectMeasuredPortraitContactOrigin(part: DocumentPart, flow: Flow) {
  if(part.id!=="cv" || part.layout.mode!=="classic" || flow.pages!==2 || flow.freeReference ||
     flow.measuredBaselinesByPage?.length!==2 ||
     !part.blocks.some(p=>p.kind==="image"&&p.placement==="left"))return;
  const who=part.blocks.find(p=>p.id==="cv.section.person");
  const t=who?.kind==="section"&&who.startPage===1&&who.blocks.length===1?who.blocks[0]:undefined;
  if(t?.kind!=="table" || t.id!=="cv.person.contact" || t.position || !t.widthMm ||
     t.rows.length!==3 || t.widths.length!==2 || t.decoration?.borderWidthMm ||
     t.rows.some(r=>r.cells.length!==2||r.cells.some(x=>x.length!==1)||
       r.spanContactColumns||r.cellDecorations||r.cellRowSpans))return;
  const base=t.indentMm??0, pad=t.decoration?.paddingXMm??2;
  if(base<31||base>38||pad<.75||pad>1.5)return;
  const [left,right]=tableColumnWidths(t,t.widthMm);
  const current=[part.page.margins.left+base+pad,part.page.margins.left+base+pad+left];
  const actual=flow.measuredBaselinesByPage[0];
  const a=new Map(actual.map(mark=>[mark.id,mark]));
  if(a.size!==actual.length)return;
  const keys=CONTACT_GRID_IDS;
  const x=(key:string)=>a.get(key)?.xPt ?? NaN;
  const target=[x(keys[0][0]),x(keys[0][1])];
  const offset=target[1]-target[0];
  const dx=current.map((v,i)=>Math.round(20*(v/MM_PER_PT-target[i]))/20);
  if(![offset,...dx].every(Number.isFinite) || offset<67 || offset>75 ||
     dx[0]<4.5||dx[0]>7.5||dx[1]<20||dx[1]>27)return;
  const edits:{p:Paragraph;dxPt:number}[]=[];
  // The birth label has its own line flow and can be wider than the
  // browser's first track in the fallback font. Leave that row untouched.
  for(const [i,row] of t.rows.slice(0,2).entries()){
    for(const [j,cell] of row.cells.entries()){
      const p=cell[0],key=keys[i][j];
      const src=a.get(key);
      if(p.kind!=="paragraph"||p.id!==key||p.align!=="left"||p.runs.length!==1||
         p.indentMm||p.rightIndentMm||p.flowSurface||p.bottomRule||p.list||
         !src||src.lines!==1||Math.abs(x(key)-target[j])>.15||
         !same(src.text,p.runs[0].text))return;
      const run=p.runs[0], s=run.style, measured=cvPinnedRegularWordAdvance(run.text);
      if(!measured || s.bold||s.italic||s.trackingPt||s.horizontalScalePct||
         s.sizePt<9.5||s.sizePt>11.5)return;
      const maxWidth=Math.max(...measured.map(q=>q.full))*s.sizePt;
      const available=(j?right:left)/MM_PER_PT-2*pad/MM_PER_PT;
      if(maxWidth+2.75>available || (!j&&maxWidth+2>offset) ||
         (j && target[j]+maxWidth >= (part.page.widthMm-part.page.margins.right)/MM_PER_PT))
        return;
      edits.push({p,dxPt:dx[j]});
    }
  }
  for(const {p,dxPt} of edits){
    p.indentMm=-dxPt*MM_PER_PT;
    p.rightIndentMm=dxPt*MM_PER_PT;
  }
}
