import { buildBlocks } from "../../src/components/cover/layouts";
import { DEMO_DATA, TEMPLATES } from "../../src/components/cover/types";
import { expect, test } from "bun:test";
import { applyForestFlowCoverDefaults } from "../../src/components/cover/forest-flow-cover-defaults";
import { graphicCandidateFixture } from "../fixtures/docx-next/graphic-candidate";

test("the legacy Gallery date uses a safe default inset without moving saved positions", () => {
  const date = graphicCandidateFixture("gallery").cover.blocks.find((b) => b.id === "ortDatum");
  if (!date) throw Error("Gallery fixture must include the date block");
  const standard = applyForestFlowCoverDefaults("gallery", date, {});
  expect(standard.style.x).toBe(24);
  expect(standard.style.w).toBe(150);
  const edited = { ...date, style: { ...date.style, x: 104 } };
  expect(applyForestFlowCoverDefaults("gallery", edited, { ortDatum: { x: 104 } }).style.x).toBe(104);
});

test("Gallery places the job on paper below the name band and keeps the date linked", () => {
  const blocks = graphicCandidateFixture("gallery").cover.blocks;
  for (const [id, parent, gap] of [
    ["beruf", null, undefined],
    ["lehrbeginn", "beruf", 5.5],
  ] as const) {
    const block = blocks.find((b) => b.id === id)!;
    expect(applyForestFlowCoverDefaults("gallery", block, {}).style).toMatchObject(
      gap === undefined ? { follows: parent, y: 151 } : { follows: parent, gap },
    );
    const moved = { ...block, style: { ...block.style, y: 120 } };
    expect(applyForestFlowCoverDefaults("gallery", moved, { [id]: { y: 120 } }).style).toMatchObject({
      y: 120, follows: null,
    });
  }
});

test("Gallery keeps the standard photo block and the name lane with and without a photo", () => {
  const { id, slots } = TEMPLATES.find((template) => template.id === "gallery")!;
  const noPhoto = buildBlocks(id, { ...DEMO_DATA, foto: null }, [], {}, slots);
  const photo = noPhoto.find(({ id }) => id === "foto")!;
  expect(photo.style.hidden).not.toBe(true);
  expect(photo.style).toMatchObject({ x: 144, y: 65, w: 46, fill: "bg", color: "primary" });
  const withPhoto = buildBlocks(id, { ...DEMO_DATA, foto: "data:image/png;base64,fixture" }, [], {}, slots);
  expect(withPhoto.find(({ id }) => id === "foto")?.style).toEqual(photo.style);
  expect(withPhoto.find(({ id }) => id === "name")?.style)
    .toEqual(noPhoto.find(({ id }) => id === "name")?.style);
  const hidden = buildBlocks(id, { ...DEMO_DATA, foto: null }, [], { foto: { hidden: true } }, slots);
  expect(hidden.find(({ id }) => id === "foto")?.style.hidden).toBe(true);
});
