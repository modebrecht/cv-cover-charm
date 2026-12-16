import { cvPinnedBoldWordAdvance } from "./cv-bold-advance";
import type { Paragraph,TextRun } from "./model";

type Evidence={text:string;targetWordPt:number;authoredSizePt:number;nativeNamePt:number;
  trackingPt:number;nativeBaselinePt:number;authoredBaselinePt:number;availablePt:number;profile:string};
const supported=new Set(["colorful","neon","verlauf","citrus","studio","studio3"]);
export function planMeasuredStockName(e:Evidence) {
 const {text,targetWordPt,authoredSizePt,nativeNamePt,trackingPt,nativeBaselinePt,authoredBaselinePt,availablePt,profile}=e;
 if(!supported.has(profile)||![targetWordPt,authoredSizePt,nativeNamePt,trackingPt,nativeBaselinePt,authoredBaselinePt,availablePt].every(Number.isFinite)||
   targetWordPt<28||targetWordPt>140||availablePt<185||nativeNamePt<28.5||nativeNamePt>29.5||
   trackingPt<-.95||trackingPt>-.5||
   !/^[\p{L}\p{M}’'-]{2,24} [\p{L}\p{M}’'-]{2,30}$/u.test(text))return;
 const nativeGap=authoredBaselinePt-nativeBaselinePt;
 const wideNative=profile==="studio3"&&authoredSizePt>=24&&authoredSizePt<=26&&nativeNamePt-authoredSizePt>=2.5;
 const ordinary=!wideNative&&authoredSizePt>=31&&authoredSizePt<=33&&nativeGap>=2.8&&nativeGap<=8.1;
 const studio=profile==="studio"&&authoredSizePt>=31&&authoredSizePt<=33&&Math.abs(nativeGap)<1.9;
 if(!wideNative&&!ordinary&&!studio)return;
 const lift=ordinary?-Math.max(4,Math.min(5,Math.round(nativeGap*.62))):0;
 if(profile==="neon")return ordinary?{lift,width:100,prefixRuns:2}:undefined;
 const prefix=text.slice(0,text.indexOf(" ")+1);
 const naked=(s:string)=>cvPinnedBoldWordAdvance(s,1)?.map(v=>v.full*nativeNamePt+s.length*trackingPt);
 const widths=naked(prefix), whole=naked(text);
 if(!widths||!whole||whole.some(w=>w>availablePt-20))return lift?{lift,width:100,prefixRuns:2}:undefined;
 const init=widths.map(w=>w-targetWordPt);
 const expand=init.every(v=>v< -3.0);
 const compress=init.every(v=>v>3.4);
 if(!expand&&!compress)return lift?{lift,width:100,prefixRuns:2}:undefined;
 const lo=wideNative?85:studio?94:nativeGap<4.6?93:94, hi=wideNative?90:98;
 const movable=studio?naked(prefix.slice(0,-1)):widths;
 if(!movable)return;
 let best:{width:number;cost:number}|undefined;
 for(let pct=expand?101:lo;pct<=(expand?109:hi);pct++){
  const next=widths.map((w,i)=>w+movable[i]*(pct/100-1)-targetWordPt);
  if(next.some((v,i)=>Math.abs(v)>Math.abs(init[i])-1.0||
     Math.sign(v)!==Math.sign(init[i])&&Math.abs(v)>2.4)||
    whole.some((w,i)=>w+movable[i]*(pct/100-1)>availablePt-20))continue;
  const cost=next[0]**2+.6*next[1]**2+.045*(pct-100)**2;
  if(!best||cost<best.cost)best={width:pct,cost};
 }
 return best?{lift,width:best.width,prefixRuns:studio?1:2}:lift?{lift,width:100,prefixRuns:2}:undefined;
}

type Memo={profile:string; before:Evidence; planned:NonNullable<ReturnType<typeof planMeasuredStockName>>;
 runs:TextRun[]; pitch:number};
const proof=new WeakMap<Paragraph,Memo>();

export function applyMeasuredStockName(p:Paragraph,e:Evidence) {
 if(p.id!=="cv.person.name"||p.role!=="heading"||p.align!=="left"||p.flowSurface||p.list||
    !p.exactLineHeightPt||p.runs.length!==3||p.runs[1].text!==" "||
    p.runs.map(r=>r.text).join("")!==e.text||
    p.runs.some(r=>!r.style.bold||r.style.italic||r.style.underline||r.style.allCaps||
      r.style.backgroundColor||r.style.baselineLiftHalfPt!==undefined||r.style.horizontalScalePct!==undefined||
      Math.round(r.style.sizePt*2)/2!==e.nativeNamePt||
      Math.round((r.style.trackingPt??0)*20)/20!==e.trackingPt))return;
 const step=planMeasuredStockName(e);
 if(!step||(!step.lift&&step.width===100))return;
 proof.set(p,{profile:e.profile,before:e,planned:step,runs:[...p.runs],pitch:p.exactLineHeightPt});
 for(const [i,r] of p.runs.entries()){
   if(step.lift)r.style.baselineLiftHalfPt=step.lift;
   if(i<step.prefixRuns&&step.width!==100)r.style.horizontalScalePct=step.width;
 }
}
export function validMeasuredStockName(p:Paragraph,profile:string|undefined){
 const q=proof.get(p);
 if(!q||q.profile!==profile||p.id!=="cv.person.name"||p.role!=="heading"||
   p.align!=="left"||p.list||p.flowSurface||p.runs.length!==3||p.exactLineHeightPt!==q.pitch||
   p.runs.map(r=>r.text).join("")!==q.before.text)return false;
 const recalc=planMeasuredStockName(q.before);
 if(!recalc||recalc.lift!==q.planned.lift||recalc.width!==q.planned.width||recalc.prefixRuns!==q.planned.prefixRuns)return false;
 return p.runs.every((r,i)=>r===q.runs[i]&&!!r.style.bold&&!r.style.italic&&!r.style.underline&&!r.style.allCaps&&
   Math.round(r.style.sizePt*2)/2===q.before.nativeNamePt&&
   Math.round((r.style.trackingPt??0)*20)/20===q.before.trackingPt&&
   (r.style.baselineLiftHalfPt??0)===recalc.lift&&
   (r.style.horizontalScalePct??100)===(i<recalc.prefixRuns?recalc.width:100));
}
export function provenNarrowMeasuredStockName(run:TextRun,p:Paragraph){
 const q=proof.get(p);
 return !!q&&q.profile==="studio3"&&validMeasuredStockName(p,q.profile)&&
   (p.runs[0]===run||p.runs[1]===run)&&
   (run.style.horizontalScalePct??100)>=85&&(run.style.horizontalScalePct??100)<90;
}
