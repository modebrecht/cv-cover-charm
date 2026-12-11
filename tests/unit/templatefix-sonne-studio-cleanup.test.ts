import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { LetterSheetBackground } from "../../src/components/letter/LetterSheetBackground";
import { templateDecorations } from "../../src/components/cover/template-decorations";
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const stationery = readFileSync(
  new URL("../../src/components/dossier/edel-stationery.css", import.meta.url),
  "utf8",
);
const cvRules = readFileSync(
  new URL("../../src/components/cv/full-section-rules.css", import.meta.url),
  "utf8",
);

describe("Sonne and Studio template cleanup", () => {
  test("Sonne drops the oversized lower cover circle and uses a calmer letter header", () => {
    const cover = templateDecorations("sonne", {});
    expect(cover.map(({ id }) => id)).toEqual(["decor-top-field", "decor-photo-circle"]);
    expect(cover[0].style.w * cover[0].style.ratio).toBeCloseTo(148.5);
    const letter = renderToStaticMarkup(createElement(LetterSheetBackground, {
      template: "sonne", colors: { primary: "#fbbf24", bg: "#ffffff" }, headerMode: "compact",
    }));
    expect(letter).not.toContain("data-letter-motif=");
  });

  test("Studio keeps the sender accent on its rail without floating dashes", () => {
    expect(templateDecorations("studio", {}).some(({ id }) => id === "decor-accent-bar")).toBe(false);
    const letter = (pageIndex: number) => renderToStaticMarkup(createElement(LetterSheetBackground, {
      template: "studio", colors: { primary: "#232b3a", accent: "#f5d547" }, pageIndex,
    }));
    expect(letter(0)).toContain('data-letter-motif="rail"');
    expect(letter(0)).toContain('data-letter-motif="accent-block"');
    expect(letter(0)).toContain('top:24mm;height:24mm;width:20mm');
    expect(letter(0)).not.toContain('data-letter-motif="rail-rule"');
    expect(letter(1)).toContain('data-letter-motif="rail"');
    expect(letter(1)).not.toContain('data-letter-motif="accent-block"');
  });

  test("Studio suppresses the legacy CV footer and modern CV micro-dashes stay hidden", () => {
    expect(stationery).toContain('[data-dossier-document="cv"]');
    expect(stationery).toContain("> .absolute.inset-x-0.bottom-0");
    expect(cvRules).toContain('[data-cv-section="sidebar"]');
    expect(cvRules).toContain('[data-cv-accent="header"]');
  });
});
