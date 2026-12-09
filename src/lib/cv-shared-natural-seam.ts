import {
  planCvNaturalWrap,
  type CvNaturalWrapLine,
  type CvNaturalWrapPlan,
} from "./cv-natural-wrap-plan";

/**
 * An actual DOM reading of the same editable paragraph at a proposed browser
 * tracking value. A sample describes normal wraps, not characters to freeze.
 */
export type CvAuthoredSeamSample = {
  text: string;
  trackingPt: number;
  wordsPerLine: readonly number[];
  lines: readonly CvNaturalWrapLine[];
};

export type CvSharedNaturalSeamChoice = {
  authored: CvAuthoredSeamSample;
  native: CvNaturalWrapPlan;
};

/** Prefer the authored wrap. Consider a tiny browser tracking adjustment only
 * if two-face native fitting cannot retain it and an actual equal-height
 * reading of the same paragraph fits. Return measurements, never edited text. */
export function chooseCvSharedNaturalSeam(
  current: CvAuthoredSeamSample,
  alternatives: readonly CvAuthoredSeamSample[],
  lanes: { sourcePt: number; nativePt: number; fontSizePt: number },
): CvSharedNaturalSeamChoice | undefined {
  const words = current.text.split(" ");
  if (
    words.length < 20 || words.length > 70 || words.some((w) => !w) ||
    /[\t\r\n\u00ad\u00a0]/u.test(current.text) ||
    current.trackingPt !== 0 || current.lines.length < 3 || current.lines.length > 5 ||
    ![lanes.sourcePt, lanes.nativePt, lanes.fontSizePt].every(Number.isFinite) ||
    Math.abs(lanes.sourcePt - lanes.nativePt) > 12
  ) return;

  const fit = (sample: CvAuthoredSeamSample): CvSharedNaturalSeamChoice | undefined => {
    if (sample.text !== current.text || sample.lines.length !== current.lines.length ||
        sample.wordsPerLine.length !== current.lines.length ||
        sample.wordsPerLine.some((n) => !Number.isSafeInteger(n) || n < 2)) return;
    let offset = 0;
    for (const [index, count] of sample.wordsPerLine.entries()) {
      const line = words.slice(offset, offset + count).join(" ");
      offset += count;
      if (offset > words.length || Array.from(line).length !== sample.lines[index].graphemes) return;
      if (index + 1 < sample.lines.length &&
          Array.from(line + " " + words[offset]).length !== sample.lines[index].withNext?.graphemes)
        return;
    }
    if (offset !== words.length) return;
    const native = planCvNaturalWrap({
      sourceLanePt: lanes.sourcePt,
      nativeLanePt: lanes.nativePt,
      nativeFontSizePt: lanes.fontSizePt,
      lines: sample.lines,
    });
    return native && native.rightInsetTwips <= 200 ? { authored: sample, native } : undefined;
  };
  const existing = fit(current);
  if (existing) return existing;
  let best: { c: CvSharedNaturalSeamChoice; penalty: number } | undefined;
  for (const sample of alternatives) {
    if (!Number.isFinite(sample.trackingPt) || sample.trackingPt >= 0 || sample.trackingPt < -0.12)
      continue;
    const c = fit(sample);
    if (!c) continue;
    const penalty = -c.authored.trackingPt * 18 + c.native.maxLineAdvanceErrorPt + c.native.rightInsetTwips * 0.025;
    if (!best || penalty < best.penalty) best = { c, penalty };
  }
  return best?.c;
}
