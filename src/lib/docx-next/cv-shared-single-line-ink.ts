import type { Paragraph } from "./model";

type Witness = Readonly<{ text: string; authoredBaselinePt: number; boxBaselinePt: number;
  pitchTwips: number; originalHalfPt: number }>;
const measurements = new WeakMap<Paragraph, Witness>();
export const singleLineReadingRole =
  /^cv\.entry\.(schule|erfahrung|sprachen|referenzen):[^.]+\.(date|title|description|place|name|level|role|contact)$/;

function recipe(p: Paragraph, w: Witness): number | undefined {
  if (!singleLineReadingRole.test(p.id) || p.role !== "body" || p.align !== "left" ||
      p.list || p.flowSurface || p.ruleColor || p.bottomRule || p.fieldControls ||
      p.controlPlacement || p.runs.length !== 1 || p.exactLineHeightPt === undefined ||
      Math.round(p.exactLineHeightPt * 20) !== w.pitchTwips ||
      w.pitchTwips < 230 || w.pitchTwips > 320 ||
      ![w.authoredBaselinePt, w.boxBaselinePt].every(x => Number.isFinite(x) && x >= 0 && x <= 842) ||
      !Number.isInteger(w.originalHalfPt) || Math.abs(w.originalHalfPt) > 5) return;
  const {text, style:s} = p.runs[0];
  if (text !== w.text || /[\r\n\t]/.test(text) || text.replace(/[^\p{L}\p{N}]/gu, "").length < 8 ||
      !Number.isFinite(s.sizePt) || s.sizePt < 9 || s.sizePt > 14 || s.backgroundColor ||
      s.allCaps || s.underline || s.italic) return;
  const d = w.boxBaselinePt - w.originalHalfPt / 2 - w.authoredBaselinePt;
  if (Math.abs(d) < .60 || Math.abs(d) > 3.0) return;
  const adjustment = Math.max(-3, Math.min(3, Math.round(d * 1.6)));
  const lift = w.originalHalfPt + adjustment;
  if (adjustment && Math.abs(lift) <= 5 && Math.abs(d - adjustment / 2) <= Math.abs(d) - .22)
    return lift;
}

export function plannedSharedSingleLineLift(p: Paragraph, w: Witness): number | undefined {
  if ((p.runs[0]?.style.baselineLiftHalfPt ?? 0) !== w.originalHalfPt) return;
  return recipe(p, w);
}

export function applyVerifiedSharedSingleLineLift(p: Paragraph, w: Witness): void {
  const lift = plannedSharedSingleLineLift(p, w);
  if (lift === undefined) return;
  measurements.set(p, Object.freeze({...w}));
  p.runs[0].style = {...p.runs[0].style, baselineLiftHalfPt: lift || undefined};
}

export function validSharedSingleLineLift(p: Paragraph): boolean {
  const w = measurements.get(p);
  if (!w) return false;
  const expected = recipe(p, w);
  return expected !== undefined && expected === (p.runs[0]?.style.baselineLiftHalfPt ?? 0);
}
