import { expect, test } from "bun:test";
import {
  coverTextPresentation,
  coverTextPresentationForDocx,
} from "@/components/cover/presentation";
import { withUserStyleKeys } from "@/components/cover/user-style-precedence";
import type { Block, TemplateId } from "@/components/cover/types";
import { glowFixture } from "../fixtures/docx-next/glow";

const fixture = glowFixture().cover.blocks.find(({ id }) => id === "name")!;

test("Verlauf 2 and 3 share fully opaque detail ink across preview and native cover", () => {
  for (const [id, ink] of [["verlauf2", "#102d4a"], ["verlauf3", "#351b32"]]) {
    const template = id as TemplateId;
    for (const role of ["kontaktTitel", "kontakt", "beilagenTitel", "beilagen", "lehrbeginn"]) {
      const field: Block = { ...fixture, id: role, style: { ...fixture.style, bg: "secondary" } };
      for (const present of [coverTextPresentation, coverTextPresentationForDocx]) {
        const result = present(field, template, {});
        expect(result.style).toMatchObject({ color: ink, opacity: 1 });
        expect(result.paintOpacity).toBe(1);
        expect(present(field, template, { coverInk: "#112233" }).style.color).toBe("#112233");
        const edited = { color: "#aabbcc", opacity: 0.75 };
        expect(
          present(withUserStyleKeys({ ...field, style: { ...field.style, ...edited } }, edited), template, {})
            .style,
        ).toMatchObject(edited);
      }
    }
    expect(coverTextPresentation(fixture, template, {}).style.color).toBe(fixture.style.color);
  }
});
