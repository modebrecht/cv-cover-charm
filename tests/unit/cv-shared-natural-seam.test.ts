import { describe, expect, test } from "bun:test";
import { chooseCvSharedNaturalSeam, type CvAuthoredSeamSample } from "../../src/lib/cv-shared-natural-seam";
import type { CvNaturalWrapLine } from "../../src/lib/cv-natural-wrap-plan";

const text = "Wir sammeln heute viele kleine Muster und dokumentieren dann die Ergebnisse im Heft. Danach stellen wir sie dem Team kurz vor.";
const lanes = { sourcePt: 391.2, nativePt: 391.2, fontSizePt: 10.5 };
const words = text.split(" ");
function scenario(counts: number[], trackingPt: number, stems: number[], joints: number[]): CvAuthoredSeamSample {
  let offset = 0;
  const bits: CvNaturalWrapLine[] = counts.map((count, i) => {
    const line = words.slice(offset, offset + count).join(" ");
    offset += count;
    const next = words[offset];
    return {
      graphemes: Array.from(line).length,
      authoredAdvancePt: stems[i] * 10.5 * .90,
      nativeAdvancePerPt: [stems[i] - .15, stems[i]],
      ...(next ? { withNext: { graphemes: Array.from(line + " " + next).length, nativeAdvancePerPt: [joints[i], joints[i] + .15] } } : {}),
    };
  });
  return { text, trackingPt, wordsPerLine: counts, lines: bits };
}
const feasible = scenario([6,5,5,5], -.095, [40.5,39.5,40,32], [43,43,43.1]);
const impossible = scenario([5,6,5,5], 0, [41.5,42,40.4,31], [41.7,42.2,41.3]);

describe("shared natural CV word seam", () => {
  test("keeps the authored reading when the two native faces can fit it", () => {
    const current = { ...feasible, trackingPt: 0 };
    const choice = chooseCvSharedNaturalSeam(current, [feasible], lanes);
    expect(choice?.authored).toBe(current);
    expect(choice?.native.horizontalScalePct).toBeGreaterThanOrEqual(90);
  });

  test("only offers a bounded, equal-height actual reading of the same text", () => {
    const choice = chooseCvSharedNaturalSeam(impossible, [feasible], lanes);
    expect(choice?.authored).toBe(feasible);
    expect(choice?.native.rightInsetTwips).toBeLessThanOrEqual(200);
    expect(chooseCvSharedNaturalSeam(impossible, [{ ...feasible, trackingPt: -.2 }], lanes)).toBeUndefined();
    expect(chooseCvSharedNaturalSeam(impossible, [{ ...feasible, text: text.replace("Team", "Büro") }], lanes)).toBeUndefined();
    expect(chooseCvSharedNaturalSeam(impossible, [{ ...feasible, wordsPerLine: [6,5,4,6] }], lanes)).toBeUndefined();
  });
});
