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
