import type { Paragraph } from "./model";

type RailRole = "date" | "title" | "place";
export type RailProfile = Readonly<{ role: RailRole; pitch: number; size: number; step: number }>;
export const phaseProfiles: Readonly<Record<string, RailProfile>> = {
  aurora: {role:"place",pitch:249,size:19,step:2},
  studio3: {role:"title",pitch:268,size:21,step:1},
  ledger: {role:"place",pitch:249,size:19,step:2},
};

export type MeasuredRailPhase = Readonly<{
  template: string; role: RailRole; text: string; pitch: number; sizeHalfPt: number;
  beforeHalfPt: number; measurePt: number; adjustmentHalfPt: number;
}>;
const proofs = new WeakMap<Paragraph, MeasuredRailPhase>();

function validWitness(p: Paragraph, w: MeasuredRailPhase, currentHalfPt: number) {
  const cfg = phaseProfiles[w.template];
  const role = /^cv\.entry\.erfahrung:[^.]+\.(date|title|place)$/.exec(p.id)?.[1];
  const run = p.runs[0], style = run?.style;
  const step = w.adjustmentHalfPt;
  const remaining = w.measurePt - step / 2;
  return !!cfg && cfg.role === role && role === w.role && cfg.step === step &&
    cfg.pitch === w.pitch && cfg.size === w.sizeHalfPt &&
    (p.exactLineHeightPt !== undefined && Math.round(p.exactLineHeightPt * 20) === cfg.pitch) &&
    p.role === "body" && p.align === "left" && !p.list && !p.flowSurface && !p.leadingRule &&
    !p.ruleColor && !p.bottomRule && !p.fieldControls && !p.controlPlacement && p.runs.length === 1 &&
    !!style && run.text === w.text && /^[^\t\r\n]{3,150}$/u.test(run.text) &&
    Math.round(style.sizePt * 2) === cfg.size && !style.allCaps && !style.backgroundColor &&
    !style.underline && (!style.italic || role === "date") && (role === "title") === !!style.bold &&
    Math.abs(style.trackingPt ?? 0) <= .14 && (style.horizontalScalePct ?? 100) >= 90 &&
    Number.isInteger(w.beforeHalfPt) && Math.abs(w.beforeHalfPt) <= 2 &&
    Number.isInteger(step) && Math.abs(step) <= 3 && Math.abs(w.beforeHalfPt + step) <= 4 &&
    (style.baselineLiftHalfPt ?? 0) === currentHalfPt &&
    Number.isFinite(w.measurePt) && Math.abs(w.measurePt) <= 3.0 &&
    Math.sign(w.measurePt) === Math.sign(step) && Math.abs(w.measurePt) >= Math.abs(step)/4 + .06 &&
    Math.abs(remaining) <= Math.abs(w.measurePt) - .09;
}

export function canApplyMeasuredRailPhase(p: Paragraph, w: MeasuredRailPhase) {
  return validWitness(p, w, w.beforeHalfPt);
}
export function applyMeasuredRailPhase(p: Paragraph, w: MeasuredRailPhase) {
  if (!canApplyMeasuredRailPhase(p, w)) return;
  proofs.set(p, Object.freeze({...w}));
  p.runs[0].style = {...p.runs[0].style, baselineLiftHalfPt: w.beforeHalfPt + w.adjustmentHalfPt || undefined};
}
export function validMeasuredRailPhase(p: Paragraph, template: string | undefined) {
  const w = proofs.get(p);
  return !!w && w.template === template && validWitness(p, w, w.beforeHalfPt + w.adjustmentHalfPt);
}
