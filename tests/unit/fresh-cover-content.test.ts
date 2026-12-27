import { describe, expect, test } from "bun:test";
import { buildBlocks } from "../../src/components/cover/layouts";
import { coverTextPresentation, coverTextRole } from "../../src/components/cover/presentation";
import { FRESH_TEMPLATE_IDS } from "../../src/components/cover/fresh-template-registry";
import { DEMO_DATA, TEMPLATES, lineText, type TemplateId } from "../../src/components/cover/types";

function slotsFor(template: TemplateId) {
  const definition = TEMPLATES.find(({ id }) => id === template);
  if (!definition) throw new Error(`Missing template definition for ${template}`);
  return definition.slots;
}

const candidateData = {
  ...DEMO_DATA,
  eyebrow: "Hallo, schön Sie kennenzulernen",
  kicker: "Bewerbung um eine Lehrstelle als",
};

describe("Fresh cover content contract", () => {
  test("all templates 21-42 use a stable cover label instead of leaking legacy eyebrow copy", () => {
    for (const id of FRESH_TEMPLATE_IDS) {
      const template = id as TemplateId;
      const blocks = buildBlocks(template, candidateData, [], {}, slotsFor(template));
      const eyebrow = blocks.find((block) => block.id === "eyebrow");

      expect(eyebrow?.lines.map(lineText)).toEqual(["Bewerbung"]);
      expect(eyebrow?.lines.map(lineText).join(" ")).not.toContain("kennenzulernen");
    }
  });

  test("every built-in example omits redundant top labels and location/date", () => {
    for (const { id, slots } of TEMPLATES) {
      const blocks = buildBlocks(id, { ...DEMO_DATA, kicker: "Bewerbung um eine Lehrstelle als" }, [], {}, slots);
      expect(blocks.find(block => block.id === "eyebrow")?.lines ?? []).toEqual([]);
      expect(blocks.find(block => block.id === "ortDatum")?.lines ?? []).toEqual([]);
      expect(blocks.flatMap(block => block.lines.map(lineText)).join(" ")).toContain(DEMO_DATA.beruf);
    }
  });

  test("optional custom headings and location/date still work on existing human covers", () => {
    const blocks = buildBlocks("human", { ...candidateData, ort: "Bern", datum: "27.12.2026" }, [], {}, slotsFor("human"));
    expect(blocks.find(block => block.id === "eyebrow")?.lines.map(lineText)).toEqual([candidateData.eyebrow]);
    expect(blocks.find(block => block.id === "ortDatum")?.lines.map(lineText)).toEqual(["Bern, 27.12.2026"]);
  });

  test("all templates 21-42 keep application kicker and profession on separate logical lines", () => {
    for (const id of FRESH_TEMPLATE_IDS) {
      const template = id as TemplateId;
      const blocks = buildBlocks(template, candidateData, [], {}, slotsFor(template));
      const profession = blocks.find((block) => block.id === "beruf");

      expect(profession?.lines).toHaveLength(2);
      expect(profession?.lines.map(lineText)).toEqual([
        "Bewerbung um eine Lehrstelle als",
        "Informatiker/in EFZ",
      ]);
      expect(profession?.style.maxLines).toBeGreaterThanOrEqual(3);
    }
  });

  test.each(["prism", "orbit", "cove", "sunrise", "violetPulse"])("%s shows the start date as plain text unless a background was chosen", (id) => {
    const template = id as TemplateId;
    const date = (overrides: Parameters<typeof buildBlocks>[3], lehrbeginn = "August 2027") =>
      buildBlocks(template, { ...candidateData, lehrbeginn }, [], overrides, slotsFor(template))
        .find(({ id }) => id === "lehrbeginn");
    expect(date({})?.lines.map(lineText)).toEqual(["Lehrbeginn: August 2027"]);
    expect(date({})?.style.bg).toBeNull();
    expect(date({}, "")?.lines).toEqual([]);
    expect(date({ lehrbeginn: { bg: "#654321" } })?.style.bg).toBe("#654321");
  });

  test("Horizon centres its portrait and uses the existing light-blue slot for the start-date pill", () => {
    const template = "horizon" as TemplateId;
    const render = (overrides: Parameters<typeof buildBlocks>[3] = {}, lehrbeginn = "August 2027") =>
      buildBlocks(template, { ...candidateData, lehrbeginn }, [], overrides, slotsFor(template));
    const get = (id: string, overrides?: Parameters<typeof buildBlocks>[3], date?: string) =>
      render(overrides, date).find(block => block.id === id)!;
    const photo = get("foto").style;
    expect(photo.x + photo.w / 2).toBeCloseTo(105);
    expect(photo.y).toBe(75);
    expect(get("foto", { foto: { x: 31, y: 98, w: 44 } }).style).toMatchObject({ x: 31, y: 98, w: 44 });
    expect(get("lehrbeginn").lines.map(lineText)).toEqual(["Lehrbeginn · August 2027"]);
    expect(get("lehrbeginn").style).toMatchObject({ bg: "accent", bgRadius: 999, opacity: 1 });
    expect(coverTextRole(get("lehrbeginn"), template)).toBe("badge");
    expect(coverTextPresentation(get("lehrbeginn"), template, {}).paintOpacity).toBe(1);
    expect(get("lehrbeginn", { lehrbeginn: { bg: null } }).style.bg).toBeNull();
    expect(get("lehrbeginn", { lehrbeginn: { bg: "#654321", color: "#FFFFFF" } }).style.bg).toBe("#654321");
    expect(get("lehrbeginn", {}, "").lines).toEqual([]);
  });

  test("Sunrise uses dark default title ink without losing explicit colours", () => {
    const template = "sunrise" as TemplateId;
    const render = (overrides: Parameters<typeof buildBlocks>[3]) =>
      buildBlocks(template, candidateData, [], overrides, slotsFor(template));
    const get = (id: string, overrides: Parameters<typeof buildBlocks>[3] = {}) =>
      render(overrides).find(block => block.id === id)!;
    expect(get("beruf").lines[1]).toMatchObject([{ color: "ink" }]);
    expect(get("beruf", { beruf: { color: "#123456" } }).lines[1]).toMatchObject([{ color: "#123456" }]);
    expect(coverTextPresentation(get("beilagenTitel"), template, {}).style.color).toBe("#3a2a24");
    expect(coverTextPresentation(get("beilagenTitel", { beilagenTitel: { color: "#123456" } }), template, {}).style.color).toBe("#123456");
  });

  test("legacy templates retain their editable eyebrow and established Warm profession line", () => {
    const blocks = buildBlocks("freundlich", candidateData, [], {}, slotsFor("freundlich"));
    const eyebrow = blocks.find((block) => block.id === "eyebrow");
    const profession = blocks.find((block) => block.id === "beruf");

    expect(eyebrow?.lines.map(lineText)).toEqual(["Hallo, schön Sie kennenzulernen"]);
    expect(profession?.lines).toHaveLength(1);
    expect(profession?.lines.map(lineText)).toEqual([
      "Bewerbung um eine Lehrstelle als Informatiker/in EFZ",
    ]);
  });
});
