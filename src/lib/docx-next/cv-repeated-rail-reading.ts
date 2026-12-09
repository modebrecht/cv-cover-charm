import type { Paragraph } from "./model";

const inputs = {
  "sprachen.name": [116, 96, -1],
  "sprachen.level": [102, 94, 0],
  "hobbys": [99, 96, 0],
  "staerken": [99, 94, 0],
  "referenzen.name": [123, 96, -1],
  "referenzen.role": [101, 92, 1],
  "referenzen.contact": [101, 94, -1],
  "custom.date": [100, 100, -1],
  "custom.title": [129, 92, 0],
  "custom.place": [101, 96, 0],
  "custom.description": [100, 92, -1],
} as const;

const field=/^cv[.]entry[.](sprachen|hobbys|staerken|referenzen|custom):[^.]+(?:[.](name|level|role|contact|date|title|place|description))?$/;
type Proof = Readonly<{ text:string; pitch:number }>;
const checked=new WeakMap<Paragraph,Proof>();

function calibrate(p:Paragraph,w:Proof,applied:boolean) {
  const id=p.id.replace(/[.]continuation[.]2(?=[.]|$)/g,"");
  const m=field.exec(id);
  const name=m && [m[1],m[2]].filter(Boolean).join(".") as keyof typeof inputs|undefined;
  if(!name || !Object.prototype.hasOwnProperty.call(inputs,name))return;
  const [oldWidth,factor,delta]=inputs[name];
  const width=Math.round(oldWidth*factor/100), shift=3+delta;
  const r=p.runs[0], s=r?.style, list=name==="hobbys"||name==="staerken";
  const oldDefined=oldWidth!==100;
  if(!r || !s || p.runs.length!==1 || p.role!=="body" || p.align!=="left" || p.flowSurface ||
     p.fieldControls || p.controlPlacement || p.bottomRule || p.ruleColor || p.leadingRule ||
     r.text!==w.text || !r.text.trim() || /[\r\n\t]/.test(r.text) ||
     Math.round((p.exactLineHeightPt??0)*20)!==w.pitch || w.pitch<215 || w.pitch>350 ||
     s.baselineLiftHalfPt!==(applied?shift:3) || s.backgroundColor || s.underline || s.italic || s.allCaps ||
     typeof s.sizePt!=="number" || s.sizePt<10 || s.sizePt>13 ||
     !/^(Arial|Trebuchet MS|Cabin)$/.test(s.font) ||
     s.horizontalScalePct!==(applied ? (width===100&&!oldDefined?undefined:width) : (oldDefined?oldWidth:undefined)) ||
     (list?!p.listGroupId || p.list!=="bullet" : !!p.list))return;
  return { oldWidth, width:(width===100&&!oldDefined?undefined:width), shift };
}

export function canApplyRepeatedRailReading(p:Paragraph,w:Proof) {
  return !!calibrate(p,w,false);
}
export function applyRepeatedRailReading(p:Paragraph,w:Proof) {
  const c=calibrate(p,w,false);
  if(!c)return false;
  checked.set(p,Object.freeze({...w}));
  p.runs[0].style={...p.runs[0].style,horizontalScalePct:c.width,baselineLiftHalfPt:c.shift};
  return true;
}
export function validRepeatedRailReading(p:Paragraph,template:string|undefined) {
  const w=checked.get(p);
  return template==="colorful"&&!!w&&!!calibrate(p,w,true);
}
export function repeatedRailReadingWidth(p:Paragraph,width:number) {
  const w=checked.get(p);
  return !!w&&calibrate(p,w,true)?.oldWidth===width;
}
