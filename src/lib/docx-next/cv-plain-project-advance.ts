import { cvPinnedBoldWordAdvance } from "./cv-bold-advance";
import { cvRegularNativeAdvance } from "./cv-regular-advance";

/** Preserve native single-line editability. Both supported Word faces have
 * to agree that the measured Browser prefix is narrower, and both must
 * improve after the bounded compression. Shapes and line boxes are untouched. */
export function planPlainProjectAdvance(
  role: "title" | "description", text: string, sizeHalfPt: number,
  authoredPrefixPt: number | undefined, authoredWidthPt: number | undefined, lanePt: number,
): 95 | 92 | undefined {
  const title = role === "title", pct = title ? 95 : 92;
  if (!authoredPrefixPt || !authoredWidthPt ||
      ![authoredPrefixPt, authoredWidthPt, lanePt].every(Number.isFinite) ||
      sizeHalfPt !== (title ? 25 : 21) || /[\r\n\t]/.test(text) ||
      authoredWidthPt <= authoredPrefixPt || authoredPrefixPt < (title ? 50 : 130) ||
      authoredWidthPt > lanePt - 12) return;
  const faces = title ? cvPinnedBoldWordAdvance(text, 13) : cvRegularNativeAdvance(text, 24);
  if (faces?.length !== 2) return;
  const sizePt = sizeHalfPt / 2;
  if (faces.some(({ prefix, full }) => {
    const predicted = prefix * sizePt, fullPt = full * sizePt;
    const before = predicted - authoredPrefixPt;
    return fullPt > lanePt - 6 || before < 2.5 ||
      Math.abs(predicted * pct / 100 - authoredPrefixPt) > before - .75;
  })) return;
  return pct;
}

export function planMeasuredProjectAdvance(
  profile: "sunrise" | "diagonal", role: "title" | "description", text: string,
  sizeHalfPt: number, current: number, prefixPt: number | undefined,
  widthPt: number | undefined, lanePt: number,
): number | undefined {
  const title = role === "title", sunrise = profile === "sunrise";
  if (sizeHalfPt !== (title ? (sunrise ? 21 : 28) : 24) ||
      current !== (title && sunrise ? 129 : 100) || !prefixPt || !widthPt ||
      ![prefixPt, widthPt, lanePt].every(Number.isFinite) ||
      prefixPt < (title ? 50 : 130) || widthPt <= prefixPt || widthPt > lanePt - 12 ||
      /[\r\n\t]/.test(text)) return;
  const candidate = Math.round(current * (title ? .94 : .95));
  const faces = title ? cvPinnedBoldWordAdvance(text, 13) : cvRegularNativeAdvance(text, 24);
  if (faces?.length !== 2 || faces.some(({ prefix, full }) => {
    const sizePt = sizeHalfPt / 2;
    const unscaled = prefix * sizePt;
    const original = unscaled * current / 100;
    return full * sizePt * current / 100 > lanePt - 6 || original - prefixPt < 2.5 ||
      Math.abs(unscaled * candidate / 100 - prefixPt) > original - prefixPt - .75;
  })) return;
  return candidate;
}
