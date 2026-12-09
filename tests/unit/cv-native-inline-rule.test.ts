import { expect, test } from "bun:test";
import { buildDossierDocModel } from "../../src/lib/docx-next/build-model";
import { walkBlocks, type Paragraph } from "../../src/lib/docx-next/model";
import { measuredInlineRuleRun } from "../../src/lib/docx-next/native-inline-cv-rule";
import { renderDossierDocx } from "../../src/lib/docx-next/renderer";
import { validateDossierDocModel } from "../../src/lib/docx-next/validation";
import { briefFixture } from "../fixtures/docx-next/brief";

function fixture() {
  const model = buildDossierDocModel(briefFixture("normal"));
  const row = walkBlocks(model.cv.blocks).find((p): p is Paragraph =>
    p.kind === "paragraph" && p.role === "heading" && p.id.startsWith("cv.section."),
  );
  if (!row) throw Error("Expected editable Brief rubric");
  delete row.ruleColor;
  delete row.bottomRule;
  delete row.leadingRule;
  delete row.flowSurface;
  row.measuredInlineRule = { xMm: 35, yMm: 2, widthMm: 120, heightMm: 0.34, color: "1F2937", opacity: 0.72 };
  return { model, row };
}

test("native rule is a non-wrapping decorative rectangle, never a text frame or bitmap", () => {
  const { model, row } = fixture();
  expect(() => validateDossierDocModel(model)).not.toThrow();
  const shape = measuredInlineRuleRun(row, 0, 1);
  expect(shape).toContain('<wp:positionV relativeFrom="paragraph">');
  expect(shape).toContain("<wp:wrapNone/>");
  expect(shape).toContain('<a:alpha val="72000"/>');
  expect(shape).not.toContain("<w:t");
  expect(shape).not.toContain("a:blip");
});

test("does not co-exist with a legacy paragraph border or paint outside the column", () => {
  const a = fixture();
  a.row.ruleColor = "111111";
  expect(() => validateDossierDocModel(a.model)).toThrow("invalid measured inline rule");

  const b = fixture();
  const r = b.row.measuredInlineRule!;
  r.widthMm = 200;
  expect(() => validateDossierDocModel(b.model)).toThrow("invalid measured inline rule");
});

test("native inline rule remains behind the explicit candidate gate", async () => {
  const { model } = fixture();
  model.issues = [];
  await expect(renderDossierDocx(model)).rejects.toThrow(
    "measured interior composition requires the explicit candidate gate",
  );
});
