/** Evidence from the authored sheet and the two supported native font metrics.
 * The break belongs to the authored layout, not a hard break written into Word.
 */
export type CvNaturalWrapLine = {
  graphemes: number;
  /** Physical authored ink advance (points), including real browser advances. */
  authoredAdvancePt: number;
  /** Whole-word advance per font point, stable across native measurement. */
  nativeAdvancePerPt: readonly [number, number];
  withNext?: {
    graphemes: number;
    nativeAdvancePerPt: readonly [number, number];
  };
};

export type CvNaturalWrapProof = {
  nativeFontSizePt: number;
  sourceLanePt: number;
  nativeLanePt: number;
  lines: readonly CvNaturalWrapLine[];
};

export type CvNaturalWrapPlan = {
  horizontalScalePct: number;
  trackingTwips: number;
  rightInsetTwips: number;
  fillLimitPt: number;
  overflowFloorPt: number;
  /** Largest modeled difference from authored per-line advance in either face. */
  maxLineAdvanceErrorPt: number;
};

const pt = (twips: number) => twips / 20;
const bounded = (n: number, min: number, max: number) =>
  Number.isFinite(n) && n >= min && n <= max;
const validPair = (x: readonly [number, number]) =>
  x.length === 2 && x.every((n) => bounded(n, 0.8, 145));
const validCount = (n: number) => Number.isSafeInteger(n) && n >= 10 && n <= 135;

/** Find one native lane/spacing choice that keeps the same words on the same
 * lines with both real face metrics. Never mutate authored line ownership,
 * Word text, line heights, or the physical right boundary of the lane.
 */
export function planCvNaturalWrap(
  { nativeFontSizePt: size, sourceLanePt, nativeLanePt, lines }: CvNaturalWrapProof,
): CvNaturalWrapPlan | undefined {
  if (!bounded(size, 9, 14) || !bounded(nativeLanePt, 84, 460) ||
      !bounded(sourceLanePt, 84, 460) ||
      Math.abs(sourceLanePt - nativeLanePt) > Math.min(52, nativeLanePt * 0.18) ||
      lines.length < 2 || lines.length > 5 ||
      lines.some((line, index) => {
        const join = line.withNext;
        return !validCount(line.graphemes) ||
          !bounded(line.authoredAdvancePt, 14, sourceLanePt + 1) ||
          !validPair(line.nativeAdvancePerPt) ||
          (index < lines.length - 1
            ? !join || !validCount(join.graphemes) || join.graphemes <= line.graphemes ||
              !validPair(join.nativeAdvancePerPt) ||
              join.nativeAdvancePerPt.some((w, face) => w <= line.nativeAdvancePerPt[face])
            : join !== undefined);
      }))
    return;

  const laneTwips = Math.floor(nativeLanePt * 20);
  // No more than 12% or 16 mm of trailing blank space is handed back to the lane.
  const permittedInset = Math.min(Math.floor(laneTwips * 0.12), 907);
  const desiredLane = laneTwips;
  const tolerance = 1.4;
  let best: CvNaturalWrapPlan | undefined;
  let bestCost = Infinity;

  // Native properties have integer percent and integer twip precision.
  for (let scale = 90; scale <= 100; scale++) {
    for (let tracking = -4; tracking <= 1; tracking++) {
      const advances = (n: number, widths: readonly [number, number]) =>
        widths.map((w) => w * size * scale / 100 + (n - 1) * pt(tracking));
      let fillLimit = -Infinity, overflowFloor = Infinity, worstInk = 0, sumInk = 0;
      for (const line of lines) {
        const fits = advances(line.graphemes, line.nativeAdvancePerPt);
        fillLimit = Math.max(fillLimit, ...fits);
        if (line.withNext) {
          overflowFloor = Math.min(overflowFloor,
            ...advances(line.withNext.graphemes, line.withNext.nativeAdvancePerPt));
        }
        for (const fit of fits) {
          const error = Math.abs(fit - line.authoredAdvancePt);
          worstInk = Math.max(worstInk, error);
          sumInk += error;
        }
      }
      const minTwips = Math.max(laneTwips - permittedInset, Math.ceil((fillLimit + tolerance) * 20));
      const maxTwips = Math.min(laneTwips, Math.floor((overflowFloor - tolerance) * 20));
      if (maxTwips < minTwips || worstInk > Math.max(15, sourceLanePt * 0.085)) continue;
      const capacity = Math.min(maxTwips, Math.max(minTwips, desiredLane));
      const inset = laneTwips - capacity;
      const cost = worstInk + sumInk / (2 * lines.length) * 0.2 +
        (100 - scale) * 0.16 + Math.abs(tracking) * 0.32 + pt(inset) * 0.15;
      if (cost >= bestCost) continue;
      bestCost = cost;
      best = {
        horizontalScalePct: scale,
        trackingTwips: tracking,
        rightInsetTwips: inset,
        fillLimitPt: fillLimit,
        overflowFloorPt: overflowFloor,
        maxLineAdvanceErrorPt: worstInk,
      };
    }
  }
  return best;
}
