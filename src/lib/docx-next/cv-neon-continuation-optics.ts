import type { Paragraph } from "./model";

type OpticalProof = Readonly<{ text: string; pitch: number; lift: number; oldScale?: number; newScale?: number; cohort?: "modern" | "violetPulse" | "studio3" | "warm3" | "ribbon" | "freundlich" }>;
const verified = new WeakMap<Paragraph, OpticalProof>();
const entry = /^cv\.entry\.(sprachen|hobbys|staerken|referenzen|custom):[^.]+(?:\.(?:name|level|role|contact|date|title|place|description))?$/;
const heading = /^cv\.section\.(referenzen|custom:[^.]+)\.heading$/;
export const withoutContinuationOrdinal = (id: string) => id.replace(/\.continuation\.2(?=\.|$)/g, "");

function matches(p: Paragraph, w: OpticalProof, applied: boolean) {
  const id = withoutContinuationOrdinal(p.id);
  const role = entry.exec(id)?.[1];
  const isHeading = heading.test(id);
  const run = p.runs[0], style = run?.style;
  if ((!role && !isHeading) || !style || p.runs.length !== 1 ||
      p.role !== (isHeading ? "heading" : "body") ||
      p.align !== "left" || p.flowSurface || p.fieldControls || p.controlPlacement ||
      !w.text.trim() || run.text !== w.text || /[\r\n\t]/.test(w.text) ||
      Math.round((p.exactLineHeightPt ?? 0) * 20) !== w.pitch ||
      w.pitch < 215 || w.pitch > 324 ||
      !Number.isInteger(w.lift) || (!w.lift && !w.newScale) || Math.abs(w.lift) > 2 ||
      style.baselineLiftHalfPt !== (applied && w.lift ? w.lift : undefined) || !Number.isFinite(style.sizePt) ||
      style.sizePt < 8.5 || style.sizePt > 14 || style.backgroundColor ||
      style.underline || style.italic || !/^(Arial|Trebuchet MS|Cabin)$/.test(style.font)) return false;
  if (w.newScale !== undefined &&
      (isHeading || !w.cohort || !Number.isInteger(w.newScale) ||
       w.newScale < 89 || w.newScale > 103 || w.newScale >= (w.oldScale ?? 100) ||
       (w.oldScale ?? 100) - w.newScale > 4 ||
       style.horizontalScalePct !== (applied ? w.newScale : w.oldScale))) return false;
  if (!isHeading && (p.bottomRule || p.ruleColor || style.allCaps)) return false;
  return role === "hobbys" || role === "staerken"
    ? p.list === "bullet" && !!p.listGroupId && !p.authoredListTabMm
    : !p.list;
}

export function canApplyNeonContinuationOptics(p: Paragraph, w: OpticalProof) {
  return matches(p, w, false);
}
export function applyNeonContinuationOptics(p: Paragraph, w: OpticalProof) {
  if (!canApplyNeonContinuationOptics(p, w)) return false;
  verified.set(p, Object.freeze({ ...w }));
  p.runs[0].style = {
    ...p.runs[0].style,
    ...(w.lift ? { baselineLiftHalfPt: w.lift } : {}),
    ...(w.newScale === undefined ? {} : { horizontalScalePct: w.newScale }),
  };
  return true;
}
export function validNeonContinuationOptics(p: Paragraph, template?: string) {
  const w = verified.get(p);
  return !!w && (w.cohort ?? "neon") === template && matches(p, w, true);
}

/** The marker layout still owns its original measured tab and run width.
 * A separate, proven optical correction changes only the visible text run. */
export function continuesMeasuredAdvance(p: Paragraph, width: number) {
  const w = verified.get(p);
  return !!w && w.newScale !== undefined && (w.oldScale ?? 100) === width &&
    matches(p, w, true);
}
