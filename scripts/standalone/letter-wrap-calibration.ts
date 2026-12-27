// Standalone-only native letter optics. An editable paragraph may fit an
// extra word when Word uses unhinted glyph metrics or compresses justified
// spaces, while the browser's actual A4 lines use hinted advances.
import type {Paragraph} from "../../src/lib/docx-next/model";
export type LetterWrapLine={
  text:string; advancePt:number; webAdvancePt:number;
  nextText?:string; nextAdvancePt?:number;
};
export type LetterWrapWitness={
  text:string;widthPt:number;fontSizePt:number;face:"Arial"|"Times New Roman";
  align:"left"|"justify";spacePt:number;lines:LetterWrapLine[];
};
type Optics={pct:number;track:number};
const nSpaces=(s:string)=>s.split(" ").length-1;
const nChars=(s:string)=>Array.from(s).length;
const mmToPt=72/25.4;
export function projectStandaloneLetterWrap(p:Paragraph,w:LetterWrapWitness,nativeWidthMm:number) {
  if(p.runs.length!==1||p.runs[0].text!==w.text||!w.lines.length||
    p.list||p.align!==w.align||Math.abs(nativeWidthMm*mmToPt-w.widthPt)>1||
    !Number.isFinite(w.spacePt)||w.spacePt<1||w.spacePt>6)return false;
  const run=p.runs[0],s=run.style;
  if(s.font!==w.face||s.bold||s.italic||s.allCaps||s.underline||run.fieldId||p.fieldControls||
    s.baselineLiftHalfPt||s.horizontalScalePct||
    Math.abs(s.sizePt-w.fontSizePt)>.08||Math.abs((s.trackingPt??0))>.051||
    !/^\S+( \S+)*$/.test(w.text)||w.lines.map(l=>l.text).join(" ")!==w.text)return false;
  const width=nativeWidthMm*mmToPt,base={pct:100,track:Math.round((s.trackingPt??0)*20)};
  const quant=(o:Optics)=>.0012*Math.abs(o.pct-100)+.002*Math.abs(o.track-base.track);
  const advance=(text:string,raw:number,o:Optics,compression=0)=>
    (raw-w.spacePt*nSpaces(text)*compression)*o.pct/100+nChars(text)*o.track/20;
  const lines=w.lines;
  for(const [i,l] of lines.entries()){
    if(!Number.isFinite(l.advancePt)||!Number.isFinite(l.webAdvancePt)||l.advancePt<=0||l.webAdvancePt<=0)return false;
    if(i<lines.length-1&&(!l.nextText||!Number.isFinite(l.nextAdvancePt)||!l.nextText.startsWith(l.text+" ")))return false;
  }
  const comp=w.align==="justify"?.20:0;
  // Establish both a fit and a non-fit at a word boundary. Keep a small
  // guard covering native application-specific rounding and normal variation
  // in justification compression; the final line is not justified.
  const occupied=(i:number,o:Optics,c:number)=>advance(lines[i].text,lines[i].advancePt,o,i===lines.length-1?0:c);
  const added=(i:number,a:Optics,b:Optics,c:number)=>{
    const l=lines[i],word=l.nextText!.slice(l.text.length+1);
    const extra=l.nextAdvancePt!-l.advancePt-w.spacePt;
    return w.spacePt*(1-c)*a.pct/100+a.track/20+advance(word,extra,b);
  };
  const lineError=(i:number,o:Optics)=>Math.abs(advance(lines[i].text,lines[i].advancePt,o)-lines[i].webAdvancePt);
  let baseSlack=Infinity;
  for(const [i] of lines.entries()){
    const x=occupied(i,base,comp);
    baseSlack=Math.min(baseSlack,width-x);
    if(i+1<lines.length)baseSlack=Math.min(baseSlack,x+added(i,base,base,comp)-width);
  }
  const baseLast=lineError(lines.length-1,base);
  if(baseSlack>=0&&baseLast<2.8346)return false;
  const stressFit=comp?comp-.02:0,stressBreak=comp?comp+.05:0;
  const oCandidates:Optics[]=[];
  const minPct=lines.every(l=>l.webAdvancePt/l.advancePt>=1.005)?100:96;
  for(let pct=minPct;pct<=104;pct++)for(let track=-2;track<=3;track++)
    if(Math.abs(track-base.track)<=3)oCandidates.push({pct,track});
  const fits=(i:number,o:Optics)=>occupied(i,o,stressFit)<=width-.05;
  const breaks=(i:number,a:Optics,b:Optics)=>{
    const c=stressBreak;
    const x=occupied(i,a,c)+added(i,a,b,c);
    return x>=width+(comp?.75:.05);
  };
  const costAt=(i:number,o:Optics)=>{
    const err=lineError(i,o);
    return err/Math.max(1,lines[i].advancePt)+quant(o)+(i===lines.length-1?.0025*err:0);
  };
  let uniform:Optics|undefined,uniformCost=Infinity;
  for(const o of oCandidates){
    if(!lines.every((_,i)=>fits(i,o)&&(i===lines.length-1||breaks(i,o,o))))continue;
    const cost=lines.reduce((sum,_,i)=>sum+costAt(i,o),0)/lines.length;
    if(cost<uniformCost){uniform=o;uniformCost=cost;}
  }
  // First prefer one normal editable run. The fallback still consists of a
  // single ordinary paragraph, with text-preserving native run boundaries
  // (spaces, not line breaks) at measured lines. Word remains free to reflow
  // after edits. Never insert controls or blank text or force line endings.
  let choices:Optics[]|undefined=uniform?lines.map(()=>uniform!):undefined;
  // In an almost full browser line, Word's normal justification cannot
  // tolerate an additional global reserve. Prefer a single normal run
  // over a more severe split adjustment if the relaxed line fit exists.
  const nearlyFull=lines.some((l,i)=>i+1<lines.length&&l.advancePt/width>=.97);
  if(!choices&&comp&&nearlyFull){
    const tightCompression=.165;
    let relaxed:Optics|undefined,relaxedCost=Infinity;
    for(const o of oCandidates){
      if(!lines.every((_,i)=>occupied(i,o,tightCompression)<=width-.05&&
        (i===lines.length-1||occupied(i,o,tightCompression)+added(i,o,o,tightCompression)>=width+.05)))continue;
      const cost=lines.reduce((sum,_,i)=>sum+costAt(i,o),0)/lines.length;
      if(cost<relaxedCost){relaxed=o;relaxedCost=cost;}
    }
    if(relaxed)choices=lines.map(()=>relaxed!);
  }
  if(!choices||lineError(lines.length-1,choices.at(-1)!)>2.8346){
    type Entry={cost:number;seq:Optics[]};
    let prev:Entry[]=oCandidates.filter(o=>fits(0,o)).map(o=>({cost:costAt(0,o),seq:[o]}));
    for(let i=1;i<lines.length&&prev.length;i++){
      const next:Entry[]=[];
      for(const o of oCandidates){
        if(!fits(i,o))continue;
        let best:Entry|undefined;
        for(const old of prev){
          const last=old.seq.at(-1)!;
          if(!breaks(i-1,last,o))continue;
          const cost=old.cost+costAt(i,o)+.002*Math.abs(last.pct-o.pct)+.002*Math.abs(last.track-o.track);
          if(!best||cost<best.cost)best={cost,seq:[...old.seq,o]};
        }
        if(best)next.push(best);
      }
      prev=next;
    }
    const best=prev.sort((a,b)=>a.cost-b.cost)[0];
    if(best&&(!choices||lineError(lines.length-1,best.seq.at(-1)!)<lineError(lines.length-1,choices.at(-1)!)-1.4173))choices=best.seq;
  }
  if(!choices||baseSlack>=0&&lineError(lines.length-1,choices.at(-1)!)>baseLast-1.4173)return false;
  const asStyle=(o:Optics)=>({...s,horizontalScalePct:o.pct===100?undefined:o.pct,trackingPt:o.track/20});
  if(choices.every(o=>o.pct===choices![0].pct&&o.track===choices![0].track)){
    run.style=asStyle(choices[0]);
  }else{
    p.runs=lines.map((l,i)=>({...run,id:run.id+".measured-advance-"+i,text:l.text+(i+1<lines.length?" ":""),style:asStyle(choices![i])}));
  }
  return true;
}
