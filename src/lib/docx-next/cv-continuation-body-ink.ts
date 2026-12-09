import type { Paragraph } from "./model";

type Ink = Readonly<{text:string; lift:number; pitch:number; profile?:"studio-tail"|"sunrise-project"|"edel-dark-tail"|"plain-classic-project"|"plain-edel-project"|"plain-edel-tail"|"plain-classic-tail"|"studio-wrapped-project"; lines?: 2; advancePct?: 91 | 92 | 93 | 94 | 95 | 96 | 97 | 99 }>;
const seen = new WeakMap<Paragraph,Ink>();
const role = /^cv\.entry\.(sprachen|hobbys|staerken|referenzen|custom):[^.]+(?:\.(?:name|level|role|contact|date|title|place|description))?$/;

function sane(p: Paragraph, w: Ink, old: number | undefined): boolean {
  const group = role.exec(p.id)?.[1];
  const run = p.runs[0], s=run?.style;
  if (!group || !s || p.role !== "body" || p.align !== "left" ||
      p.flowSurface || p.bottomRule || p.ruleColor || p.fieldControls || p.controlPlacement ||
      p.runs.length !== 1 || run.text !== w.text || !w.text.trim() || /[\r\n\t]/.test(w.text) ||
      !p.exactLineHeightPt || Math.round(p.exactLineHeightPt*20)!==w.pitch ||
      w.pitch<230 || w.pitch>324 || !Number.isInteger(w.lift) || !w.lift || Math.abs(w.lift)>(w.profile === "studio-tail" ? 8 : w.profile === "studio-wrapped-project" ? 5 : w.profile === "plain-classic-tail" ? 4 : 3) ||
      s.baselineLiftHalfPt !== old || !Number.isFinite(s.sizePt) || s.sizePt<9 || s.sizePt>14 ||
      s.allCaps || s.backgroundColor || s.underline || s.italic ||
      !((w.profile === "edel-dark-tail" || w.profile === "plain-classic-project" ||
          w.profile === "plain-edel-project" || w.profile === "plain-edel-tail" || w.profile === "plain-classic-tail") ? /^(Times New Roman|Arial)$/.test(s.font) :
        /^(Arial|Trebuchet MS|Cabin)$/.test(s.font))) return false;
  const plain = w.profile === "plain-classic-project" || w.profile === "plain-edel-project";
  const edelTail = w.profile === "plain-edel-tail";
  const classicTail = w.profile === "plain-classic-tail";
  if (w.advancePct !== undefined && !plain && !edelTail && !classicTail && w.profile !== "sunrise-project") return false;
  if (classicTail) {
    const field = p.id.split(".").at(-1);
    const list = group === "hobbys" || group === "staerken";
    const pattern = list ? [263,21,4,false] :
      group === "sprachen" ? field === "name" ? [249,22,2,true,97] :
        field === "level" ? [252,21,3,false,93] : undefined :
      group === "referenzen" ? field === "name" ? [264,23,3,true,99] :
        field === "role" ? [249,21,3,false,94] : field === "contact" ? [258,21,3,false,96] : undefined :
      group === "custom" ? field === "place" ? [249,21,2,false,97] :
        field === "date" ? [239,20,1,false] : undefined : undefined;
    if (!pattern || w.pitch !== pattern[0] || Math.round(s.sizePt * 2) !== pattern[1] ||
        w.lift !== pattern[2] || !!s.bold !== pattern[3] || w.advancePct !== pattern[4] ||
        s.trackingPt || p.leadingRule ||
        (list && (!(p.listIndentMm && p.tabStopsMm?.length === 1) ||
          Math.abs(p.listIndentMm - p.tabStopsMm[0]) > .01 || p.listIndentMm < 3.25 || p.listIndentMm > 3.5)) ||
        (s.horizontalScalePct ?? 100) !== (old === undefined ? 100 : (w.advancePct ?? 100))) return false;
  }
  if (edelTail) {
    const field = p.id.split(".").at(-1);
    const pattern = group === "sprachen"
      ? field === "name" ? [249,22,2,true] : field === "level" ? [252,21,2,false,91] : undefined
      : group === "referenzen"
        ? field === "name" ? [264,23,2,true] : field === "role" ? [249,21,2,false,91]
          : field === "contact" ? [258,21,3,false,95] : undefined
        : group === "custom" && field === "place" ? [249,21,1,false] : undefined;
    if (!pattern || w.pitch !== pattern[0] || Math.round(s.sizePt * 2) !== pattern[1] ||
        w.lift !== pattern[2] || !!s.bold !== pattern[3] || w.advancePct !== pattern[4] ||
        s.trackingPt || p.leadingRule ||
        (s.horizontalScalePct ?? 100) !== (old === undefined ? 100 : (w.advancePct ?? 100))) return false;
  }
  if (plain) {
    const title = p.id.endsWith(".title"), desc = p.id.endsWith(".description");
    if (group !== "custom" || (!title && !desc) || p.leadingRule ||
        w.lift !== (w.profile === "plain-edel-project" ? 1 : title ? 2 : 3) ||
        w.pitch !== (title ? 281 : 263) || Math.round(s.sizePt*2) !== (title ? 25 : 21) ||
        !!s.bold !== title || s.trackingPt ||
        (w.advancePct !== undefined && w.advancePct !== (title ? 95 : 92)) ||
        (s.horizontalScalePct ?? 100) !== (old === undefined ? 100 : (w.advancePct ?? 100))) return false;
  }
  if (w.profile === "edel-dark-tail") {
    const field = p.id.replace(/\.continuation\.2(?=\.|$)/g, "").split(".").at(-1);
    const planned = group === "sprachen" ?
      field === "name" ? [277, 1, true] : field === "level" ? [280, 2, false] : undefined :
      group === "hobbys" || group === "staerken" ? [292, 2, false] :
      group === "referenzen" ?
        field === "name" ? [293, 2, true] : field === "role" ? [277, 2, false] :
          field === "contact" ? [286, 2, false] : undefined :
      group === "custom" ?
        field === "title" ? [312, 2, true] : field === "place" ? [277, 2, false] :
          field === "description" ? [292, 1, false] : undefined : undefined;
    // This nominal serif is overridden to Trebuchet by the ordinary native export.
    const maxWidth = group === "sprachen" && field === "name" ? 118 :
      group === "referenzen" && field === "name" ? 124 :
      group === "custom" && field === "title" ? 129 : 116;
    if (!planned || Math.round(s.sizePt * 2) !== 21 || w.pitch !== planned[0] ||
        w.lift !== planned[1] || s.bold !== planned[2] || s.trackingPt ||
        (s.horizontalScalePct ?? 100) < 90 || (s.horizontalScalePct ?? 100) > maxWidth) return false;
  }
  if (w.profile === "sunrise-project") {
    const field = /[.](date|description)$/.exec(p.id)?.[1];
    const date = field === "date";
    if (group !== "custom" || !field || w.lift !== -1 || s.bold || s.trackingPt ||
        w.pitch !== (date ? 264 : 291) || Math.round(s.sizePt * 2) !== (date ? 22 : 24) ||
        (w.advancePct === undefined
          ? (s.horizontalScalePct ?? 100) < 97 || (s.horizontalScalePct ?? 100) > 103
          : date || w.advancePct !== 95 || (s.horizontalScalePct ?? 100) !== (old === undefined ? 100 : 95))) return false;
  }
  if (w.profile === "studio-wrapped-project") {
    if (group !== "custom" || !p.id.endsWith(".description") || w.lines !== 2 || w.lift !== 5 ||
        w.pitch !== 263 || Math.round(s.sizePt * 2) !== 21 || s.bold || s.trackingPt ||
        s.horizontalScalePct !== undefined || p.leadingRule) return false;
  }
  if (w.profile === "studio-tail") {
    const lift = { sprachen: 4, hobbys: 3, staerken: 8, referenzen: 8, custom: 3 }[group];
    if (s.sizePt !== 10.5 || lift !== w.lift || w.pitch < 239 || w.pitch > 281) return false;
  }
  const bullet=group==="hobbys"||group==="staerken";
  // The original Word bullet, hanging indent and spacing are not rewritten.
  return bullet ? p.list==="bullet" && !!p.listGroupId && !p.authoredListTabMm : !p.list;
}

export function canProjectContinuationBodyInk(p:Paragraph, w:Ink) {
  return sane(p,w,undefined);
}
export function applyVerifiedContinuationBodyInk(p:Paragraph,w:Ink) {
  if (!sane(p,w,undefined)) return;
  seen.set(p,Object.freeze({...w}));
  p.runs[0].style={...p.runs[0].style, baselineLiftHalfPt:w.lift,
    ...(w.advancePct === undefined ? {} : { horizontalScalePct: w.advancePct }) };
}
export function validContinuationBodyInk(p:Paragraph):boolean {
  const w=seen.get(p);
  return !!w && sane(p,w,w.lift);
}

// Extend a previously validated native baseline witness without changing its lift.
export function applyMeasuredSunriseDescriptionAdvance(p: Paragraph): boolean {
  const w = seen.get(p), style = p.runs[0]?.style;
  if (!w || w.profile !== "sunrise-project" || w.advancePct !== undefined ||
      !p.id.endsWith(".description") || !style || !sane(p, w, w.lift) ||
      (style.horizontalScalePct ?? 100) !== 100) return false;
  const updated = { ...w, advancePct: 95 as const };
  p.runs[0].style = { ...style, horizontalScalePct: 95 };
  if (!sane(p, updated, w.lift)) {
    p.runs[0].style = style;
    return false;
  }
  seen.set(p, Object.freeze(updated));
  return true;
}
