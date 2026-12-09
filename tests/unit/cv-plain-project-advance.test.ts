import { expect, test } from "bun:test";
import { planPlainProjectAdvance as plan, planMeasuredProjectAdvance as measured } from "@/lib/docx-next/cv-plain-project-advance";

test("narrows one-line native project ink only with joint font and lane evidence", () => {
  const name = "Messprojekt für die Schulklasse";
  const body = "Resultate gesammelt und im Team kurz besprochen.";
  expect(plan("title", name, 25, 165, 171, 400)).toBe(95);
  expect(plan("description", body, 21, 225, 230, 400)).toBe(92);
  expect(plan("title", name, 25, 165, 171, 187)).toBeUndefined();
  expect(plan("title", name, 25, 174, 180, 400)).toBeUndefined();
  expect(plan("title", name, 25, 218, 224, 400)).toBeUndefined();
  expect(plan("title", "kurz", 25, 26, 30, 400)).toBeUndefined();
  expect(plan("description", body, 24, 205, 211, 400)).toBeUndefined();
});

test("measured Sunrise and Diagonal project rows retain native font sizes", () => {
  const name = "Messprojekt für die Schulklasse";
  const body = "Resultate gesammelt und im Team kurz besprochen.";
  expect(measured("sunrise", "title", name, 21, 129, 177, 185, 400)).toBe(121);
  expect(measured("diagonal", "title", name, 28, 100, 185, 193, 400)).toBe(94);
  for (const profile of ["sunrise", "diagonal"] as const) {
    expect(measured(profile, "description", body, 24, 100, 263, 270, 410)).toBe(95);
    expect(measured(profile, "description", body, 24, 100, 263, 270, 284)).toBeUndefined();
    expect(measured(profile, "description", body, 24, 100, 277, 283, 410)).toBeUndefined();
    expect(measured(profile, "description", body + "\n" + body, 24, 100, 263, 270, 410)).toBeUndefined();
  }
  expect(measured("sunrise", "title", name, 21, 100, 177, 185, 400)).toBeUndefined();
});
