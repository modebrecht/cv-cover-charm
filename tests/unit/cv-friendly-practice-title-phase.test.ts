import { expect, test } from "bun:test";
import { planFriendlyPracticeTitleDrift } from "@/lib/docx-next/cv-opening-practice-ink";

test("preserves Friendly's first title and corrects only measured cumulative drift", () => {
  const evidence = Array.from({length: 8}, (_, i) => -.394 - .1305 * i);
  expect(planFriendlyPracticeTitleDrift(evidence)).toEqual([0, -1, -1, -1, -2, -2, -2, -2]);
  expect(planFriendlyPracticeTitleDrift(evidence.slice(1))).toBeUndefined();
  expect(planFriendlyPracticeTitleDrift(evidence.map((r,i) => i === 4 ? r + .2 : r))).toBeUndefined();
  expect(planFriendlyPracticeTitleDrift(evidence.map(r => r + .25))).toBeUndefined();
  expect(planFriendlyPracticeTitleDrift(evidence.map(r => r * 1.4))).toBeUndefined();
});
