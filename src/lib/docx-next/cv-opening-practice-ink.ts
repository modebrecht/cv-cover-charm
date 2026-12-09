import { cvRegularNativeAdvance } from "./cv-regular-advance";
import type { Paragraph } from "./model";

const fieldRole = /^cv\.entry\.erfahrung:[^.]+\.(date|title|place|description)$/;
export type PracticeInkRole = "date" | "title" | "place" | "description";
type Witness = Readonly<{ text: string; pitch: number; lift: number; profile?: "studio-dense" | "measured-date-line"; lines?: 1 | 2 }>;
const witnesses = new WeakMap<Paragraph, Witness>();

export function openingPracticeInkRole(id: string): PracticeInkRole | undefined {
  return fieldRole.exec(id)?.[1] as PracticeInkRole | undefined;
}
function fits(p: Paragraph, witness: Witness, expected: number | undefined): boolean {
  const run = p.runs[0];
  const style = run?.style;
  const role=openingPracticeInkRole(p.id);
  const denseLift=role && {date:2,title:3,place:5,description:5}[role];
  const dateLine = witness.profile === "measured-date-line" && role === "date" &&
    witness.lift === -2 && [238,239,264].includes(witness.pitch) &&
    !!style && !style.bold && !style.trackingPt && style.sizePt >= 9.5 && style.sizePt <= 11;
  const liftOkay=witness.profile === "measured-date-line" ? dateLine :
    witness.profile==="studio-dense"
    ? witness.lift===denseLift && witness.lines===(role==="description"?2:1) && (style?.sizePt??0)>=10
    : Math.abs(witness.lift)>=1 && Math.abs(witness.lift)<=3;
  return !!role && p.role === "body" && p.align === "left" &&
    !p.list && !p.flowSurface && !p.bottomRule && !p.ruleColor && !p.fieldControls &&
    !p.controlPlacement && p.runs.length === 1 && run.text === witness.text &&
    !!witness.text.trim() && !/[\n\r\t]/.test(witness.text) &&
    Math.round((p.exactLineHeightPt ?? 0) * 20) === witness.pitch &&
    witness.pitch >= 225 && witness.pitch <= 330 &&
    Number.isInteger(witness.lift) && liftOkay &&
    !!style && style.baselineLiftHalfPt === expected && Number.isFinite(style.sizePt) &&
    style.sizePt >= 8.5 && style.sizePt <= 14 && !style.allCaps && !style.backgroundColor &&
    !style.underline &&
    (!style.italic || dateLine || (witness.profile==="studio-dense" && role==="date" && !style.bold)) &&
    /^(Arial|Trebuchet MS|Cabin)$/.test(style.font);
}

export function canApplyOpeningPracticeInk(p: Paragraph, witness: Witness): boolean {
  // A certified sub-90% width relies on the run retaining its original
  // baseline. Applying a lift would invalidate that serializer evidence.
  return (p.runs[0]?.style.horizontalScalePct ?? 100) >= 90 &&
    fits(p, witness, undefined);
}
export function applyOpeningPracticeInk(p: Paragraph, witness: Witness): boolean {
  if (!canApplyOpeningPracticeInk(p, witness)) return false;
  witnesses.set(p, Object.freeze({ ...witness }));
  p.runs[0].style = { ...p.runs[0].style, baselineLiftHalfPt: witness.lift };
  return true;
}
export function validOpeningPracticeInk(p: Paragraph): boolean {
  const witness = witnesses.get(p);
  return !!witness && fits(p, witness, witness.lift);
}


/** Below a line-layout change, the stock Friendly rail advances about .13 pt
 * too quickly in Word. Keep the first optical anchor; quantize only the
 * evidenced accumulation to half-points and cap at one point. */
export function planFriendlyPracticeTitleDrift(residuals: readonly number[]): number[] | undefined {
  if (residuals.length !== 8 || residuals.some(r => !Number.isFinite(r))) return;
  const start = residuals[0], drift = start - residuals.at(-1)!;
  if (start < -.52 || start > -.30 || drift < .80 || drift > 1.03) return;
  if (residuals.some((r, i) => Math.abs(r - (start - drift * i / 7)) > .10 ||
      (i > 0 && (residuals[i - 1] - r < .10 || residuals[i - 1] - r > .17)))) return;
  return residuals.map((r, i) => i ? Math.max(-2, Math.round(-.48 + (r - start) * 2)) || 0 : 0);
}

/** A mixed stock rail has a distinct phase at the wrap transition and at
 * its final anchor. The middle of the wrapped band does not have joint
 * Preview/PDF evidence, so we leave it unchanged. */
export function planBlockigMixedPracticeTitlePhase(
  residuals: readonly number[], descriptionLines: readonly number[],
): number[] | undefined {
  if (residuals.length !== 8 || descriptionLines.length !== residuals.length ||
      residuals.some(r => !Number.isFinite(r))) return;
  const start = residuals[0], end = residuals.at(-1)!;
  const transition = descriptionLines.indexOf(2);
  if (transition < 0 || transition !== 2 ||
      descriptionLines.some((count, i) => count !== (i < transition ? 1 : 2)) ||
      start < -.26 || start > -.07 || start - end < .82 || start - end > 1.0 ||
      residuals.some((r, i) => i > 0 && (residuals[i - 1] - r < .10 || residuals[i - 1] - r > .16))) return;
  if (residuals[transition] < -.55 || residuals[transition] > -.34 ||
      residuals[transition + 1] < -.68 || residuals[transition + 1] > -.45 ||
      end < -1.16 || end > -.95) return;
  return residuals.map((_, i) => i === residuals.length - 1 ? -3 :
    i === transition || i === transition + 1 ? -1 : 0);
}

/** Match only a witnessed steady drift on an otherwise stable opening rail.
 * Half-point native run offsets are centred on the section, not the page. */
export function planOpticalPracticeTitleDrift(residuals: readonly number[]): number[] | undefined {
  if (residuals.length !== 8 || residuals.some(r => !Number.isFinite(r))) return;
  const start = residuals[0], end = residuals.at(-1)!;
  const drift = start - end;
  if (start < -.8 || start > -.2 || drift < 1.02 || drift > 1.42) return;
  if (residuals.some((r, i) => Math.abs(r - (start - drift * i / 7)) > .14 ||
      (i > 0 && (residuals[i - 1] - r < .10 || residuals[i - 1] - r > .25)))) return;
  return residuals.map(r => Math.round((r - (start + end) / 2) * 3.2) || 0);
}


/** Correct over-wide single-line regular prose in the stock 113% practice rail.
 * Both native faces must fit before the change and improve after it. */
export function planCitrusOneLinePracticeAdvance(
  p: Paragraph,
  authored: Readonly<{ text: string; lines: number; firstWidthPt?: number; toLastOriginPt?: number }>,
  laneWidthMm: number,
) {
  const r = p.runs[0], s = r?.style;
  if (openingPracticeInkRole(p.id) !== "description" || p.role !== "body" || p.align !== "left" ||
      p.runs.length !== 1 || !s || !r || s.bold || s.italic || s.allCaps || s.underline || s.trackingPt ||
      s.backgroundColor || s.baselineLiftHalfPt || s.horizontalScalePct !== 113 ||
      !/^(Arial|Trebuchet MS)$/.test(s.font) || Math.round(s.sizePt * 2) !== 19 ||
      Math.round((p.exactLineHeightPt ?? 0) * 20) !== 254 ||
      p.list || p.flowSurface || p.fieldControls || p.controlPlacement ||
      r.text !== authored.text || authored.lines !== 1 || /[\r\n\t]/u.test(r.text)) return;
  const w = authored.firstWidthPt, prefix = authored.toLastOriginPt, lane = laneWidthMm * 72 / 25.4;
  if (w === undefined || prefix === undefined || ![w,prefix,lane].every(Number.isFinite) ||
      w < 90 || w > 300 || prefix <= 0 || w < prefix || w - prefix > 12 || lane - w < 55) return;
  const metrics = cvRegularNativeAdvance(r.text, 24);
  if (!metrics || metrics.length !== 2) return;
  const widths = metrics.map(x => x.full * 9.5 * 1.13);
  if (widths.some(x => x < w * 1.075 || x > w * 1.29 || lane - x < 24)) return;
  // Favour the chosen Trebuchet face, but never worsen the fallback.
  const target = w / (.7 * widths[0] + .3 * widths[1]);
  const pct = Math.round(113 * Math.max(.87, Math.min(.985, target ** .7)));
  if (pct < 98 || pct > 107 || widths.some(x => Math.abs(x * pct / 113 - w) >= Math.abs(x - w))) return;
  return pct;
}
