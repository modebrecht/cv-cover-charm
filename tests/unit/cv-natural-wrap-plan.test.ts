import { describe, expect, test } from "bun:test";
import { planCvNaturalWrap, type CvNaturalWrapProof } from "../../src/lib/cv-natural-wrap-plan";

const proof: CvNaturalWrapProof = {
  nativeFontSizePt: 10,
  sourceLanePt: 400,
  nativeLanePt: 401,
  lines: [
    { graphemes: 70, authoredAdvancePt: 376, nativeAdvancePerPt: [37.7, 39.5],
      withNext: { graphemes: 78, nativeAdvancePerPt: [42, 44] } },
    { graphemes: 45, authoredAdvancePt: 236, nativeAdvancePerPt: [23.2, 24.2] },
  ],
};

describe("shared editable CV natural wrap plan", () => {
  test("reserves one safe Word lane for both measured faces", () => {
    const plan = planCvNaturalWrap(proof)!;
    expect(plan).toBeDefined();
    const lane = proof.nativeLanePt - plan.rightInsetTwips / 20;
    expect(lane).toBeGreaterThanOrEqual(plan.fillLimitPt + 1.4 - 0.001);
    expect(lane).toBeLessThanOrEqual(plan.overflowFloorPt - 1.4 + 0.001);
    expect(plan.maxLineAdvanceErrorPt).toBeLessThan(18);
    expect(plan.horizontalScalePct).toBeGreaterThanOrEqual(90);
    expect(Number.isInteger(plan.trackingTwips)).toBeTrue();
  });

  test("does not force incompatible native line advances", () => {
    const impossible: CvNaturalWrapProof = {
      ...proof,
      lines: [{
        ...proof.lines[0], nativeAdvancePerPt: [37, 46],
        withNext: { graphemes: 76, nativeAdvancePerPt: [38, 47] },
      }, proof.lines[1]],
    };
    expect(planCvNaturalWrap(impossible)).toBeUndefined();
  });

  test("rejects incomplete evidence, different lane geometry, and invalid font metrics", () => {
    expect(planCvNaturalWrap({ ...proof, lines: [proof.lines[0]] })).toBeUndefined();
    expect(planCvNaturalWrap({ ...proof, nativeLanePt: 459 })).toBeUndefined();
    expect(planCvNaturalWrap({
      ...proof,
      lines: [{ ...proof.lines[0], withNext: undefined }, proof.lines[1]],
    })).toBeUndefined();
    expect(planCvNaturalWrap({
      ...proof,
      lines: [{ ...proof.lines[0], nativeAdvancePerPt: [39, NaN] }, proof.lines[1]],
    })).toBeUndefined();
  });
});
