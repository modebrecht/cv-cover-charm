import { expect, test } from "bun:test";
import { groupCvLayoutSections, type CvLayoutSection } from "../../src/lib/cv-layout-plan";

const section = (
  id: string,
  width: CvLayoutSection["width"],
  packing: CvLayoutSection["packing"],
  page = 1,
) => ({ id, page, width, packing });

test("Masonry never swallows the chronological flow or joins across sheets", () => {
  const sections = [
    section("schule", "full", "rows"),
    section("erfahrung", "full", "rows"),
    section("sprachen", "half", "masonry"),
    section("hobbys", "half", "masonry"),
    section("staerken", "half", "masonry", 2),
    section("referenzen", "full", "rows", 2),
  ];
  const planned = groupCvLayoutSections(sections, (item) => item);
  expect(
    planned.map(({ kind, page, sections }) => [kind, page, sections.map((s) => s.id)]),
  ).toEqual([
    ["full", 1, ["schule"]],
    ["full", 1, ["erfahrung"]],
    ["masonry", 1, ["sprachen", "hobbys"]],
    ["masonry", 2, ["staerken"]],
    ["full", 2, ["referenzen"]],
  ]);
});

test("ordinary half-width rubrics pair without reordering authored items", () => {
  const rows = ["a", "b", "c", "d", "e"].map((id) => section(id, "half", "rows"));
  expect(
    groupCvLayoutSections(rows, (item) => item).map((g) => g.sections.map((r) => r.id)),
  ).toEqual([["a", "b"], ["c", "d"], ["e"]]);
});
