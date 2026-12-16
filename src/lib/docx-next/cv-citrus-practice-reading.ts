import type { Paragraph } from "./model";

const practiceReadingRole = /^cv\.entry\.erfahrung:[^.]+\.(title|description)$/;
type Witness = Readonly<{
  text: string;
  pitch: number;
  oldWidth: number;
  oldLift: number;
  newSize: number;
  newWidth: number;
  newLift: number;
}>;
const witnesses = new WeakMap<Paragraph, Witness>();

function recipe(p: Paragraph, oldWidth: number, oldLift: number) {
  const role = practiceReadingRole.exec(p.id)?.[1];
  const title = role === "title";
  if (!role || p.role !== "body" || p.align !== "left" || p.runs.length !== 1 ||
      p.list || p.flowSurface || p.fieldControls || p.controlPlacement || p.ruleColor ||
      p.bottomRule || p.leadingRule || p.rightIndentMm || ![141,255].includes(Math.round((p.indentMm ?? 0)*1440/25.4)) ||
      !(title?[18]:[0,12]).includes(Math.round(p.afterMm*1440/25.4)) ||
      !Number.isInteger(oldWidth) || oldWidth < (title ? 106 : 100) || oldWidth > (title ? 112 : 108) ||
      !Number.isInteger(oldLift) || (title ? Math.abs(oldLift)>2 : oldLift!==0)) return;
  const { text, style } = p.runs[0];
  const pitch = Math.round((p.exactLineHeightPt??0)*20);
  if (pitch !== (title ? 281 : 254) || !text || text.trim()!==text ||
      /[\r\n\t]/u.test(text) || Boolean(style.bold)!==title || style.trackingPt ||
      style.italic || style.underline || style.allCaps || style.backgroundColor ||
      !/^(Trebuchet MS|Arial|Cabin)$/.test(style.font) || style.color!=="111111") return;
  const from=title?10.5:9.5, newSize=from+1;
  const newWidth=Math.round(oldWidth*from/newSize), newLift=oldLift-(title?2:1);
  if (newWidth<90 || newWidth>=oldWidth || Math.abs(newSize*newWidth/(from*oldWidth)-1)>.006) return;
  return {text,pitch,oldWidth,oldLift,newSize,newWidth,newLift};
}
export function planCitrusPracticeReading(p: Paragraph, we: { text: string; lines: number; sizePt?: number; firstWidthPt?:number; baselinePt: number; }, availablePt: number,
    advances: ReadonlyArray<{ full:number }> | undefined) {
  const s=p.runs[0]?.style;
  const oldWidth=s?.horizontalScalePct??100, oldLift=s?.baselineLiftHalfPt??0;
  const w=recipe(p,oldWidth,oldLift);
  if (!w || !s || Math.round(s.sizePt*2)!==(w.newSize-1)*2 || we.lines!==1 ||
      we.text!==w.text || !Number.isFinite(we.baselinePt) ||
      !we.sizePt || we.sizePt-w.newSize<1 || !we.firstWidthPt || we.firstWidthPt<55 ||
      !Number.isFinite(availablePt) || we.firstWidthPt+10>availablePt || advances?.length!==2 ||
      advances.some(a=> !Number.isFinite(a.full) ||
        a.full*Math.max(w.newSize*w.newWidth,(w.newSize-1)*w.oldWidth)/100 + 10 > availablePt))
    return;
  return w;
}
export function applyCitrusPracticeReading(p: Paragraph,w: Witness) {
  witnesses.set(p,Object.freeze({...w}));
  const r=p.runs[0];
  r.style={...r.style,sizePt:w.newSize,horizontalScalePct:w.newWidth,
    baselineLiftHalfPt:w.newLift||undefined};
}
export function validCitrusPracticeReading(p: Paragraph) {
  const w=witnesses.get(p), s=p.runs[0]?.style;
  if (!w || !s || s.sizePt!==w.newSize || s.horizontalScalePct!==w.newWidth ||
      (s.baselineLiftHalfPt??0)!==w.newLift) return false;
  const recomputed=recipe(p,w.oldWidth,w.oldLift);
  return !!recomputed && w.text===recomputed.text && w.pitch===recomputed.pitch &&
    w.newSize===recomputed.newSize && w.newWidth===recomputed.newWidth && w.newLift===recomputed.newLift;
}
