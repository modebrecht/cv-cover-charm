import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const route = readFileSync(new URL("../../src/routes/lebenslauf.tsx", import.meta.url), "utf8");
const resetDesign = route.match(
  /const resetDesign = \(\) => \{([\s\S]*?)\n {2}\};\n\n {2}const resetEverything/,
)?.[1];

test("CV design reset restores geometry, typography and the selected template defaults", () => {
  expect(resetDesign).toBeDefined();
  expect(resetDesign).toContain("colors: defaultColors(current.template)");
  expect(resetDesign).toContain("font: DEFAULTS.DOCUMENT_FONT");
  expect(resetDesign).toContain("nameStyle: undefined");
  expect(resetDesign).toContain("sectionLayouts: {}");
  expect(resetDesign).toContain("setElementStyles({})");
  expect(resetDesign).toContain("...current.person");
  expect(resetDesign).not.toContain("setElements(");
});
