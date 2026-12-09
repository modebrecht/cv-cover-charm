import { expect, test } from "bun:test";
import { planBlockigMixedPracticeTitlePhase } from "@/lib/docx-next/cv-opening-practice-ink";

test("protects the established rail and limits phase to witnessed transitions", () => {
  const measures = [-.157, -.295, -.434, -.559, -.684, -.81, -.935, -1.06];
  const lines = [1, 1, 2, 2, 2, 2, 2, 2];
  expect(planBlockigMixedPracticeTitlePhase(measures, lines)).toEqual([0, 0, -1, -1, 0, 0, 0, -3]);
  expect(planBlockigMixedPracticeTitlePhase(measures, lines.map(() => 1))).toBeUndefined();
  expect(planBlockigMixedPracticeTitlePhase(measures, [2, 2, 2, 2, 2, 2, 2, 2])).toBeUndefined();
  expect(planBlockigMixedPracticeTitlePhase(measures.map((r,i)=>i===4?r+.15:r), lines)).toBeUndefined();
});
