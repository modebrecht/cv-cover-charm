import type { InteriorTextMetrics } from "./interior-metrics";
import { tableColumnWidths } from "./layouts";
import { walkBlocks, type DocumentPart } from "./model";
import { cvPinnedBoldWordAdvance } from "./cv-bold-advance";
import { cvPinnedRegularWordAdvance } from "./cv-regular-advance";
import type { Paragraph } from "./model";
import { twips } from "./xml";

type Sample = Readonly<{ text: string; lines: number; residualPt: number }>;
const witnessed=new WeakMap<Paragraph,Sample>();
const id=/^cv\.entry\.(?:hobbys|staerken):[^.]+$/;
function fits(p:Paragraph,m:Sample) {
  const s=p.runs[0]?.style;
  return id.test(p.id) && p.role==="body" && p.align==="left" &&
    p.list==="bullet" && p.runs.length===1 && !p.flowSurface && !p.controlPlacement && !p.fieldControls &&
    !p.beforeMm && twips(p.afterMm)===31 && Math.round((p.exactLineHeightPt??0)*20)===263 &&
    m.lines===1 && m.text.trim()===p.runs[0].text.trim() && m.residualPt>=1.04 && m.residualPt<=1.36 &&
    !!s && Math.round(s.sizePt*2)===19 && s.horizontalScalePct===113 && !s.bold && !s.italic &&
    !s.underline && !s.allCaps && !s.backgroundColor && !s.trackingPt &&
    /^(Arial|Trebuchet MS)$/.test(s.font) && !/[\t\r\n]/.test(m.text);
}
export function applyLedgerContinuationBullets(items:ReadonlyArray<{p:Paragraph;proof:Sample}>) {
  if (items.length!==4 || new Set(items.map(x=>x.p.id)).size!==4 ||
      items.filter(x=>x.p.id.startsWith("cv.entry.hobbys:")).length!==2 ||
      items.some(({p,proof})=>!fits(p,proof)||p.runs[0].style.baselineLiftHalfPt!==undefined)) return false;
  for(const {p,proof} of items) {
    witnessed.set(p,Object.freeze({...proof}));
    p.runs[0].style={...p.runs[0].style,baselineLiftHalfPt:2};
  }
  return true;
}
export function validLedgerContinuationBullet(p:Paragraph) {
  const m=witnessed.get(p);
  if (!m || p.runs[0]?.style.baselineLiftHalfPt!==2) return false;
  const e=extraBullets.get(p);
  if(!e)return fits(p,m);
  if(twips(p.authoredListTabMm??0)!==e.tab || p.runs[0].style.horizontalScalePct!==e.width)return false;
  return fits({...p,runs:[{...p.runs[0],style:{...p.runs[0].style,horizontalScalePct:113}}]},m);
}

type ExtraSample=Readonly<{text:string;lines:number;residualPt:number;xPt?:number}>;
const extraBullets=new WeakMap<Paragraph,{tab:number;width:number}>();
const extraText=new WeakMap<Paragraph,{sample:ExtraSample;beforeWidth:number|undefined;beforeLift:number|undefined}>();
type ExtraWitness={p:Paragraph;sample:ExtraSample};
export function ledgerContinuationMarkerWidth(p:Paragraph) {
  return extraBullets.has(p)&&validLedgerContinuationBullet(p)?113:undefined;
}
function extraRecipe(p:Paragraph,m:ExtraSample,bw:number|undefined,bl:number|undefined) {
  const s=p.runs[0]?.style,pitch=Math.round((p.exactLineHeightPt??0)*20);
  if(p.role!=="body" || p.align!=="left" || p.list || p.flowSurface ||
     p.runs.length!==1 || p.beforeMm || m.lines!==1 || p.runs[0].text.trim()!==m.text.trim() ||
     !s || s.italic || s.underline || s.allCaps || s.backgroundColor || s.trackingPt ||
     Math.round(s.sizePt*2)!==19 || !/^(Arial|Trebuchet MS)$/.test(s.font) ||
     !m.text.trim() || /[\n\r\t]/.test(m.text))return;
  if(/^cv\.entry\.sprachen:[^.]+\.name$/.test(p.id) && pitch===249 && bw===116 && bl===undefined &&
     m.residualPt>=.35 && m.residualPt<=.85 && s.bold)
    return {width:bw,lift:1,group:"language"};
  if(/^cv\.entry\.referenzen:[^.]+\.name$/.test(p.id) && pitch===264 && bw===123 && bl===undefined &&
     m.residualPt>=.25 && m.residualPt<=.68 && s.bold)
    return {width:119,lift:1,group:"ref"};
  if(/^cv\.entry\.referenzen:[^.]+\.role$/.test(p.id) && pitch===249 && bw===110 && bl===1 && !s.bold)
    return {width:102,lift:bl,group:"ref"};
  if(/^cv\.entry\.referenzen:[^.]+\.contact$/.test(p.id) && pitch===258 && bw===110 && bl===2 && !s.bold)
    return {width:106,lift:bl,group:"ref"};
  if(/^cv\.entry\.custom:[^.]+\.place$/.test(p.id) && pitch===249 && bw===110 && bl===undefined &&
     !s.bold && m.residualPt>=.76 && m.residualPt<=1.38)
    return {width:bw,lift:2,group:"custom"};
  if(/^cv\.entry\.custom:[^.]+\.description$/.test(p.id) && pitch===263 && bw===undefined &&
     bl===undefined && !s.bold && m.residualPt>=.65 && m.residualPt<=1.42)
    return {width:bw,lift:2,group:"custom"};
}
export function validLedgerExtraText(p:Paragraph) {
  const w=extraText.get(p);
  if(!w)return false;
  const v=extraRecipe(p,w.sample,w.beforeWidth,w.beforeLift),s=p.runs[0]?.style;
  return !!v && s.horizontalScalePct===v.width && s.baselineLiftHalfPt===v.lift;
}

/** Reconcile a complete custom-continuation tail, or leave the whole
 * confirmed base Ledger recipe intact. */
export function applyLedgerCustomContinuationTail(rows:readonly ExtraWitness[],
  bullets:readonly ExtraWitness[],marginPt:number) {
  const plan=rows.flatMap(({p,sample})=>{
    const s=p.runs[0]?.style, bw=s?.horizontalScalePct, bl=s?.baselineLiftHalfPt;
    const v=extraRecipe(p,sample,bw,bl);
    return v?[{p,sample,bw,bl,v}]:[];
  });
  if(plan.length!==6 || plan.filter(p=>p.v.group==="custom").length!==2 ||
      plan.filter(p=>p.v.group==="ref").length!==3 || plan.filter(p=>p.v.group==="language").length!==1 ||
      new Set(plan.map(x=>x.p.id)).size!==6 || bullets.length!==4) return;
  const tabs=bullets.map(({p,sample})=>{
    const tab=Math.round(((sample.xPt??NaN)-marginPt)*20);
    return validLedgerContinuationBullet(p) && !p.authoredListTabMm && p.listGroupId &&
      [190,191,192,193,194].includes(tab)?tab:undefined;
  });
  if(tabs.some(x=>x===undefined||x!==tabs[0]))return;
  for(const {p,sample,bw,bl,v} of plan){
    extraText.set(p,{sample:Object.freeze({...sample}),beforeWidth:bw,beforeLift:bl});
    p.runs[0].style={...p.runs[0].style,horizontalScalePct:v.width,baselineLiftHalfPt:v.lift};
  }
  for(const {p} of bullets){
    const tab=tabs[0]!,width=p.id.startsWith("cv.entry.staerken:")?105:113;
    extraBullets.set(p,{tab,width});
    p.authoredListTabMm=tab*25.4/1440;
    p.runs[0].style={...p.runs[0].style,horizontalScalePct:width};
  }
}

type ProjectOptics = { text: string; pitch: number; sizePt: number; width: number };
const projectOptics = new WeakMap<Paragraph, ProjectOptics>();

/** The reviewed stock project table keeps its line boxes. Improve legibility
 * only when all four editable lines fit both native faces, and preserve
 * their horizontal advances while changing glyph height. */
export function projectMeasuredLedgerProjectType(
  part: DocumentPart,
  flow: NonNullable<InteriorTextMetrics["cvPageFlow"]>,
) {
  const page = flow.measuredBaselinesByPage?.[1];
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.pages !== 2 ||
      flow.freeReference || flow.measuredBaselinesByPage?.length !== 2 || !page) return;
  const seams = part.blocks.flatMap((b,i)=>b.kind==="page-break" && b.id==="cv.classic.page.2" ? [i] : []);
  if (seams.length !== 1) return;
  const tail=part.blocks.slice(seams[0]+1);
  const tables=walkBlocks(tail).filter(b=>b.kind==="table" &&
    /^cv\.entry\.custom:[^.]+\.dateRail$/.test(b.id));
  if(tables.length!==1)return;
  const table=tables[0];
  if(table.kind!=="table"||table.position||table.indentMm||table.widths.length!==2||
     table.rows.length!==1||table.decoration?.paddingXMm!==0)return;
  const row=table.rows[0];
  if(row.cells.length!==2||row.cells[0].length!==1||row.cells[1].length!==3||
     row.cellDecorations||row.cellRowSpans||row.spanContactColumns)return;
  const point=72/25.4;
  const tracks=tableColumnWidths(table, table.widthMm ??
    part.page.widthMm-part.page.margins.left-part.page.margins.right);
  if(tracks[0]<22||tracks[0]>29||tracks[1]<128)return;
  const authored=new Map(page.map(m=>[m.id,m]));
  if(authored.size!==page.length)return;
  const spec=[
    {role:"date", pitch:239, min:95,max:108, delta:.5, italic:true,bold:false},
    {role:"title",pitch:281, min:113,max:129, delta:1.5,italic:false,bold:true},
    {role:"place",pitch:249, min:96,max:120, delta:.5,italic:false,bold:false},
    {role:"description",pitch:263, min:100,max:119, delta:1,italic:false,bold:false},
  ];
  const edits:{p:Paragraph;proof:ProjectOptics}[]=[];
  const data=row.cells.flat();
  for(const [i,v] of spec.entries()){
    const p=data[i];
    if(p?.kind!=="paragraph"||p.id!==table.id.slice(0,-9)+"."+v.role||
       p.role!=="body"||p.align!=="left"||p.runs.length!==1||p.list||p.flowSurface||
       p.rightIndentMm||p.beforeMm||!p.exactLineHeightPt||
       Math.round(p.exactLineHeightPt*20)!==v.pitch)return;
    const s=p.runs[0].style,text=p.runs[0].text;
    const originalScale=s.horizontalScalePct??100;
    if(Math.round(s.sizePt*2)!==19||originalScale<v.min||originalScale>v.max||
       !!s.bold!==v.bold||!!s.italic!==v.italic||s.underline||s.allCaps||s.backgroundColor||s.trackingPt||
       s.baselineLiftHalfPt!==undefined||!/^Arial$|^Trebuchet MS$/.test(s.font)||/[\t\r\n]/.test(text))return;
    const measure=authored.get(p.id);
    if(!measure||measure.lines!==1||measure.text.trim().normalize("NFC")!==text.trim().normalize("NFC")||
       !measure.sizePx||measure.sizePx*.75<9.5+v.delta+0.2||!measure.firstWidthPt||
       !Number.isFinite(measure.baselinePt)||measure.baselinePt<180||measure.baselinePt>680)return;
    const lane=(tracks[i===0?0:1]-(p.indentMm??0))*point;
    const widths=v.bold?cvPinnedBoldWordAdvance(text):cvPinnedRegularWordAdvance(text);
    if(!widths||widths.length!==2)return;
    const sizePt=9.5+v.delta,width=Math.round(originalScale*9.5/sizePt);
    if(width<90||width>129||sizePt*1.16>p.exactLineHeightPt||
       Math.abs(sizePt*width/(9.5*originalScale)-1)>.01)return;
    const envelope=Math.max(...widths.map(f=>f.full))*sizePt*width/100*(v.italic?1.11:1);
    if(Math.max(envelope,measure.firstWidthPt)+5>lane)return;
    edits.push({p,proof:{text,pitch:v.pitch,sizePt,width}});
  }
  for(const {p,proof} of edits){
    projectOptics.set(p,Object.freeze(proof));
    p.runs[0].style={...p.runs[0].style,sizePt:proof.sizePt,horizontalScalePct:proof.width,baselineLiftHalfPt:1};
  }
}

export function validMeasuredLedgerProjectType(p:Paragraph) {
  const proof=projectOptics.get(p),r=p.runs[0];
  return Boolean(proof && /^cv\.entry\.custom:[^.]+\.(date|title|place|description)$/.test(p.id) &&
    p.role==="body"&&p.align==="left"&&p.runs.length===1&&!p.list&&!p.flowSurface&&
    !p.rightIndentMm&&!p.beforeMm&&p.exactLineHeightPt&&Math.round(p.exactLineHeightPt*20)===proof.pitch&&
    r.text===proof.text&&r.style.sizePt===proof.sizePt&&r.style.horizontalScalePct===proof.width&&
    r.style.baselineLiftHalfPt===1);
}
