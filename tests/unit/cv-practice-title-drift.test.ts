import { expect, test } from "bun:test";
import { planOpticalPracticeTitleDrift } from "../../src/lib/docx-next/cv-opening-practice-ink";

const track = Array.from({ length: 8 }, (_, i) => -.43 - .172 * i);

test("steadily drifting native titles get complementary, bounded half-point shifts", () => {
  expect(planOpticalPracticeTitleDrift(track)).toEqual([2, 1, 1, 0, 0, -1, -1, -2]);
});

test("stable, rewrapped or already shifted title tracks are left alone", () => {
  for (const invalid of [
    track.slice(0, 6), track.map(() => -.4), track.map((p, i) => p - 0.5 * (i >= 4 ? 1 : 0)),
    track.map(p => p - 1), track.map((p, i) => i === 5 ? Infinity : p),
  ]) expect(planOpticalPracticeTitleDrift(invalid)).toBeUndefined();
});
