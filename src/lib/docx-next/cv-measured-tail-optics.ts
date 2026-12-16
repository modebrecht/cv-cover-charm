import type { Paragraph } from "./model";

type Template = "diagonal" | "sunrise" | "citrus";
type Pose = readonly [halfSize: number, priorWidth: number, priorLift: number, width: number, lift: number, bold: boolean];
const presets: Readonly<Record<Template, Readonly<Record<string, Pose>>>> = {
  diagonal: {
    "sprachen.name": [24,100,0,98,0,true],
    "sprachen.level": [24,100,1,94,2,false],
    "referenzen.name": [26,100,0,96,0,true],
    "referenzen.role": [23,100,1,98,1,false],
    "referenzen.contact": [23,100,1,99,1,false],
    "custom.title": [28,94,0,90,1,true],
    "custom.place": [23,100,0,99,2,false],
    "custom.description": [24,95,0,92,1,false],
  },
  citrus: {
    "referenzen.name": [19,100,0,109,3,true],
  },
  sunrise: {
    "sprachen.name": [21,116,0,112,-3,true],
    "sprachen.level": [23,102,0,97,-1,false],
    "referenzen.name": [21,123,0,118,-3,true],
    "referenzen.role": [23,101,0,94,-1,false],
    "referenzen.contact": [23,101,0,96,-1,false],
  },
};
const observed = new WeakMap<Paragraph, Readonly<{template: Template; text: string; pitch: number}>>();

export function measuredTailPose(p: Paragraph, template: Template) {
  const key = /^cv[.]entry[.](sprachen|referenzen|custom):[^.]+[.](name|level|role|contact|title|place|description)$/.exec(p.id);
  return key ? presets[template][key[1] + "." + key[2]] : undefined;
}

function keepsShape(p: Paragraph, measure: {text: string; pitch: number}, wanted: Pose, after: boolean) {
  const [size, priorWidth, priorLift, width, lift, bold] = wanted;
  const r = p.runs[0], s = r?.style;
  return p.role === "body" && p.align === "left" && p.runs.length === 1 && !!s &&
    p.exactLineHeightPt !== undefined && Math.round(p.exactLineHeightPt * 20) === measure.pitch &&
    measure.pitch >= 228 && measure.pitch <= 328 && !p.flowSurface && !p.list && !p.fieldControls &&
    !p.controlPlacement && !p.bottomRule && !p.leadingRule && !p.ruleColor &&
    r.text === measure.text && !!r.text.trim() && !/[\r\n\t]/.test(r.text) &&
    !s.italic && !s.allCaps && !s.underline && !s.backgroundColor && !s.trackingPt &&
    !!s.bold === bold && Math.round(s.sizePt*2) === size &&
    (s.horizontalScalePct ?? 100) === (after ? width : priorWidth) &&
    (s.baselineLiftHalfPt ?? 0) === (after ? lift : priorLift);
}

export function canUseMeasuredTailOptics(p: Paragraph, template: Template, text: string, pitch: number) {
  const pose = measuredTailPose(p,template);
  return !!pose && keepsShape(p,{text,pitch},pose,false);
}
export function useMeasuredTailOptics(p: Paragraph, template: Template, text: string, pitch: number) {
  const pose = measuredTailPose(p,template);
  if (!pose || !keepsShape(p,{text,pitch},pose,false)) return;
  const run = p.runs[0];
  observed.set(p,Object.freeze({template,text,pitch}));
  run.style = {...run.style,horizontalScalePct:pose[3],baselineLiftHalfPt:pose[4] || undefined};
}
export function validMeasuredTailOptics(p: Paragraph, template?: string) {
  const m=observed.get(p);
  if (!m || m.template !== template) return false;
  const pose=measuredTailPose(p,m.template);
  return !!pose && keepsShape(p,m,pose,true);
}
