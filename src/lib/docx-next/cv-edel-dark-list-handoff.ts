import type { InteriorTextMetrics } from "./interior-metrics";
import { type DocumentPart, type Paragraph, walkBlocks } from "./model";
import { twips } from "./xml";

type Flow=NonNullable<InteriorTextMetrics["cvPageFlow"]>;

/** After restoring the two displaced long practice headings, remove only
 * the two repeated overlong list-to-rubric gaps witnessed in Edel Dark.
 * Preserve list styling, paragraph pitch and the first-page document story. */
export function restoreEdelDarkListHandoff(part: DocumentPart, flow: Flow) {
  if (part.id!=="cv" || part.layout.mode!=="classic" || flow.pages!==2 ||
      flow.measuredBaselinesByPage?.length!==2 || flow.freeReference) return;
  const seam=part.blocks.findIndex(b=>b.kind==="page-break");
  if(seam<0||part.blocks[seam].id!=="cv.classic.page.2")return;
  const later=part.blocks.slice(seam+1), practice=later[0];
  if(practice?.kind!=="section" || !practice.id.startsWith("cv.section.erfahrung.continuation.") ||
     practice.heading || practice.width!=="full"||practice.contentIndentMm)return;
  const models=walkBlocks(practice.blocks).filter(b=>b.kind==="paragraph" &&
     /^cv\.entry\.erfahrung:[^.]+\.title$/.test(b.id) && (b.rightIndentMm??0)>=40);
  if(models.length!==2)return;
  const ids=["sprachen","hobbys","staerken","referenzen"].map(k=>"cv.section."+k);
  const index=later.findIndex(b=>b.id===ids[0]);
  if(index<1)return;
  const chain=later.slice(index,index+ids.length);
  if(chain.length!==ids.length || chain.some((b,i)=>b.kind!=="section"||b.id!==ids[i]||
     b.width!=="full"||b.contentIndentMm||b.startPage!==1))return;
  const page=flow.measuredBaselinesByPage[1], fields=new Map(page.map(f=>[f.id,f]));
  if(fields.size!==page.length)return;
  const plan:{row:Paragraph;before:number;gap:number}[]=[];
  for(const k of [1,2]){
    const group=chain[k],next=chain[k+1];
    if(group.kind!=="section"||next.kind!=="section"||group.blocks.length!==2||!next.heading)return;
    const [first,last]=group.blocks;
    if(first.kind!=="paragraph"||last.kind!=="paragraph"||
      ![first,last].every(p=>p.list==="bullet"&&p.runs.length===1&&p.beforeMm===0&&!p.flowSurface&&
        twips(p.afterMm)===34&&Math.round((p.exactLineHeightPt??0)*20)===292))return;
    const h=next.heading;
    if(h.runs.length!==1||h.list||h.align!=="left"||h.fieldControls||h.controlPlacement||
       h.flowSurface||h.ruleColor!=="5E656F"||Math.round((h.exactLineHeightPt??0)*20)!==237||
       twips(h.beforeMm)<147||twips(h.beforeMm)>166)return;
    const f=fields.get(last.id),g=fields.get(h.id);
    const lastInkPt=f && "lastBottomPt" in f ? f.lastBottomPt : undefined;
    const nextInkPt=g && "firstTopPt" in g ? g.firstTopPt : undefined;
    if(!f||!g||f.lines!==1||g.lines!==1||f.text.trim()!==last.runs[0].text.trim()||
      g.text.trim().toUpperCase()!==h.runs[0].text.trim().toUpperCase()||
      typeof lastInkPt!=="number"||typeof nextInkPt!=="number"||
      !Number.isFinite(lastInkPt)||!Number.isFinite(nextInkPt))return;
    const gap=(nextInkPt-lastInkPt)*25.4/72;
    if(gap<1.18||gap>1.62||h.beforeMm-gap<1.05||h.beforeMm-gap>1.52)return;
    plan.push({row:h,before:twips(gap)*25.4/1440,gap});
  }
  if(Math.abs(plan[0].gap-plan[1].gap)>.14)return;
  for(const p of plan)p.row.beforeMm=p.before;
}
