import { expect, test } from "bun:test";
import { FONT } from "../../src/default-config";
import { normalizeDossierCoverLayout } from "../../src/lib/dossier-project";
import { countLines } from "../../src/lib/text-fit";
import { isSelectableDossierTemplate } from "../../src/components/cover/fresh-templates";
import { buildBlocks } from "../../src/components/cover/layouts";
import { coverTextPresentationForDocx } from "../../src/components/cover/presentation";
import { DEMO_DATA, TEMPLATES } from "../../src/components/cover/types";

test("cover contact and attachments default to at least 14 pt on every template", () => {
  expect(TEMPLATES.length).toBeGreaterThanOrEqual(38);
  for (const { id, slots } of TEMPLATES.filter(({ id }) => isSelectableDossierTemplate(id))) {
    const blocks = buildBlocks(id, { ...DEMO_DATA, showBeilagenOnCover: true }, [], {}, slots);
    for (const part of ["kontakt", "beilagen"]) {
      const block = blocks.find((value) => value.id === part)!;
      expect(block, id + " " + part).toBeDefined();
      expect(block.style.size * FONT.DEFAULT_SCALE, id + " " + part).toBeGreaterThanOrEqual(14);
      expect(coverTextPresentationForDocx(block, id, {}).style.size * FONT.DEFAULT_SCALE).toBeGreaterThanOrEqual(14);
    }
  }
});

test("smaller and larger explicit cover footer sizes remain authoritative", () => {
  for (const { id, slots } of TEMPLATES) {
    const blocks = buildBlocks(id, { ...DEMO_DATA, showBeilagenOnCover: true }, [],
      { kontakt: { size: 8 }, beilagen: { size: 20 } }, slots);
    expect(blocks.find((block) => block.id === "kontakt")?.style.size).toBe(8);
    expect(blocks.find((block) => block.id === "beilagen")?.style.size).toBe(20);
  }
});

test("legacy hidden Warm designs keep their original footer typography", () => {
  for (const { id, slots } of TEMPLATES.filter(({ id }) => !isSelectableDossierTemplate(id))) {
    const data = { ...DEMO_DATA, showBeilagenOnCover: true };
    expect(buildBlocks(id, data, [], {}, slots)).toEqual(
      buildBlocks(id, data, [], {}, slots, { legacyFooterTextDefaults: true }),
    );
  }
});

test("long unbroken contact tokens can wrap without enforcing it for other text", () => {
  expect(countLines("Mail\nname@example.ch", 8, text => text.length)).toBe(2);
  expect(countLines("Mail\nname@example.ch", 8, text => text.length, true)).toBe(3);
});


test("Lehrbeginn defaults to at least 14 pt on every selectable cover and preserves overrides", () => {
  for (const { id, slots } of TEMPLATES.filter(({ id }) => isSelectableDossierTemplate(id))) {
    const get = (overrides: Parameters<typeof buildBlocks>[3] = {}) =>
      buildBlocks(id, DEMO_DATA, [], overrides, slots).find((block) => block.id === "lehrbeginn")!;
    const block = get();
    expect(block?.lines.length, id).toBeGreaterThan(0);
    expect(block.style.size * FONT.DEFAULT_SCALE, id).toBeGreaterThanOrEqual(14);
    expect(coverTextPresentationForDocx(block, id, {}).style.size * FONT.DEFAULT_SCALE, id)
      .toBeGreaterThanOrEqual(14);
    expect(get({ lehrbeginn: { size: 8 } }).style.size, id).toBe(8);
    expect(get({ lehrbeginn: { size: 20 } }).style.size, id).toBe(20);
  }
});

test("old flat projects inherit the new Lehrbeginn default unless they saved a different size", () => {
  const { id, slots } = TEMPLATES.find(({ id }) => id === "klassisch")!;
  const oldDefault = buildBlocks(id, DEMO_DATA, [], {}, slots, { legacyFooterTextDefaults: true })
    .find((block) => block.id === "lehrbeginn")!.style;
  const restored = (size: number) => normalizeDossierCoverLayout({
    template: id, data: DEMO_DATA, layout: { lehrbeginn: { ...oldDefault, size } },
  }).layout;
  expect(restored(oldDefault.size)).toEqual({ [id]: {} });
  expect(restored(7)).toEqual({ [id]: { lehrbeginn: { size: 7 } } });
});
