import type { Paragraph } from "./model";
import { cvPinnedBoldWordAdvance } from "./cv-bold-advance";

type DateProof = Readonly<{ text: string; width: number; lift: number; boxPt:number; writtenPt:number; authoredWidth:number; lanePt:number; }>;
const witnesses = new WeakMap<Paragraph,DateProof>();
const min=(a:number,b:number)=>Math.min(a,b), max=(a:number,b:number)=>Math.max(a,b);
const dateRole = /^cv\.entry\.erfahrung:[^.]+\.date$/u;
const months = /^(?:Januar|Februar|März|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember) (?:19|20)\d\d$/u;

function shape(p:Paragraph,prior:boolean) {
  if (!dateRole.test(p.id) || p.runs.length!==1 || p.role!=="body" || p.align!=="left" ||
      p.fieldControls || p.controlPlacement || p.leadingRule || p.bottomRule ||
      p.ruleColor || p.list || p.flowSurface || p.indentMm || p.rightIndentMm || p.beforeMm ||
      Math.round((p.exactLineHeightPt??0)*20)!==239 || Math.round(p.afterMm*1440/25.4)!==26)
    return;
  const r = p.runs[0], s=r.style;
  if (!months.test(r.text) || !/^(Arial|Trebuchet MS)$/u.test(s.font) || s.allCaps ||
      s.underline || s.trackingPt || s.backgroundColor) return;
  if (prior
    ? !s.italic || s.bold || s.baselineLiftHalfPt || s.horizontalScalePct || s.color!=="111111" ||
      Math.round(s.sizePt*2)!==19
    : s.italic || !s.bold || s.color!=="1A1020" || s.sizePt!==10) return;
  return r.text;
}

function resolve(text:string,boxPt:number,writtenPt:number,authoredWidth:number,lanePt:number):DateProof|undefined {
  if (![boxPt,writtenPt,authoredWidth,lanePt].every(Number.isFinite) ||
      authoredWidth<25 || authoredWidth>77 || authoredWidth+1.5>lanePt) return;
  const d=boxPt-writtenPt;
  if(d>-.6 || d< -3.05)return;
  const metrics=cvPinnedBoldWordAdvance(text);
  if (!metrics || metrics.length!==2)return;
  const [treb,noto]=metrics.map(f=>f.full*10);
  const width=max(90,min(112,Math.round(authoredWidth/(.75*treb+.25*noto)*100)));
  if (max(treb,noto)*width/100+1.5>lanePt ||
      Math.abs(treb*width/100-authoredWidth)>authoredWidth*.12 ||
      Math.abs(noto*width/100-authoredWidth)>authoredWidth*.12) return;
  return {text,width,lift:max(-5,Math.round(d*2)),boxPt,writtenPt,authoredWidth,lanePt};
}

function isStockCitrusDateInk(color:unknown) {
  if(typeof color!=="string")return false;
  const m=/^color\(srgb ([\d.]+) ([\d.]+) ([\d.]+)\)$/u.exec(color);
  return !!m && m.slice(1).map(x=>Math.round(Number(x)*255)).join(",")==="26,16,32";
}
export function planCitrusDateInk(p:Paragraph,field:{text:string;lines:number;firstWidthPt?:number;baselinePt:number;weight?:string;color?:string},boxPt:number,lanePt:number) {
  const text=shape(p,true);
  if(!text || text!==field.text || field.lines!==1 || field.weight!=="650" || !isStockCitrusDateInk(field.color) ||
       field.firstWidthPt===undefined) return;
  return resolve(text,boxPt,field.baselinePt,field.firstWidthPt,lanePt);
}
export function applyCitrusDateInk(p:Paragraph,m:DateProof) {
  if(shape(p,true)!==m.text)return;
  const r=p.runs[0];
  r.style={...r.style,sizePt:10,bold:true,italic:false,color:"1A1020",horizontalScalePct:m.width,baselineLiftHalfPt:m.lift};
  witnesses.set(p,Object.freeze({...m}));
}
export function validCitrusDateInk(p:Paragraph) {
  const w=witnesses.get(p);
  if(!w || shape(p,false)!==w.text)return false;
  const n=resolve(w.text,w.boxPt,w.writtenPt,w.authoredWidth,w.lanePt),s=p.runs[0].style;
  return !!n && s.horizontalScalePct===n.width && s.baselineLiftHalfPt===n.lift;
}
