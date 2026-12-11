import { describe, expect, test } from "bun:test";
import { FRESH_TEMPLATE_REGISTRY } from "../../src/components/cover/fresh-template-registry";
import type {
  CoverPdfDocument,
  CvPdfDocument,
  LetterPdfDocument,
} from "../../src/lib/dossier-pdf-document";
import { resolveDossierDocxProfile } from "../../src/lib/dossier-docx-export";
import { dossierDocxTemplateRecipe } from "../../src/lib/dossier-docx-template-recipes";

import { paintOrbitCompactMasthead } from "../../src/lib/docx-next/compact-masthead";

function documentsFor(templateId: string) {
  const cover = { template: templateId } as CoverPdfDocument;
  const letter = { design: { template: templateId } } as LetterPdfDocument;
  const cv = { design: { template: templateId } } as CvPdfDocument;
  return { cover, letter, cv };
}

type LightSurface = { contentSurface?: "light" };

describe("Fresh DOCX recipe registry", () => {
  test("all active Fresh templates are connected to an individual Word recipe", () => {
    expect(FRESH_TEMPLATE_REGISTRY).toHaveLength(21);
    for (const template of FRESH_TEMPLATE_REGISTRY) {
      const recipe = dossierDocxTemplateRecipe(template.id);
      expect(recipe?.templateId).toBe(template.id);
      expect(recipe?.label).toBe(template.name);
    }
    expect(dossierDocxTemplateRecipe("frame")).toBeNull();
  });

  test("Fresh templates resolve through template-recipe instead of family-fallback", () => {
    for (const template of FRESH_TEMPLATE_REGISTRY) {
      const { cover, letter, cv } = documentsFor(template.id);
      const profile = resolveDossierDocxProfile(cover, letter, cv);
      expect(profile?.label).toBe(template.name);
      expect(profile?.architecture).toBe(
        template.id === "studio3" ? "native+transform+polish" : "template-recipe",
      );
    }
  });

  test("reviewed Fresh Word geometry keeps the visual QA fixes", () => {
    const forest = dossierDocxTemplateRecipe("forestFlow");
    const ribbon = dossierDocxTemplateRecipe("ribbon");
    const verlauf2 = dossierDocxTemplateRecipe("verlauf2");
    const verlauf3 = dossierDocxTemplateRecipe("verlauf3");

    expect(forest?.cover.shapes[0].w).toBe(46);
    expect(ribbon?.cover.shapes[0].w).toBe(210);

    for (const recipe of [verlauf2, verlauf3]) {
      expect((recipe?.cover as LightSurface)?.contentSurface).toBe("light");
      expect((recipe?.letter as LightSurface)?.contentSurface).toBe("light");
      expect((recipe?.cv as LightSurface)?.contentSurface).toBe("light");
    }
  });

  test("Orbit rings belong only to the clipped native masthead", () => {
    const orbit = dossierDocxTemplateRecipe("orbit");
    expect(orbit?.letter.shapes).toEqual([]);
    expect(orbit?.cv.shapes).toEqual([]);

    const base = {
      id: "orbit.compact.header", kind: "decorative-shape", shape: "rect",
      semanticText: false, xMm: 0, yMm: 0, widthMm: 210, heightMm: 4,
      fill: { color: "24204F" },
    } as const;
    const [, ...rings] = paintOrbitCompactMasthead(base, { secondary: "625FE8" }, 1);
    expect(rings.map((ring) => ring.widthMm)).toEqual([42, 13]);
    for (const ring of rings) {
      expect(ring.shape).toBe("circle");
      expect(ring.heightMm).toBe(ring.widthMm);
      expect(ring.fill).toBeUndefined();
      expect(ring.clipFrame).toMatchObject({ xMm: 0, yMm: 0, widthMm: 210, heightMm: 4 });
    }
    expect(paintOrbitCompactMasthead(base, {}, 0)).toHaveLength(1);
  });
});
