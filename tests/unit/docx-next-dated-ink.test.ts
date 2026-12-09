import { expect, test } from "bun:test";
import { buildDossierDocModel } from "../../src/lib/docx-next/build-model";
import { walkBlocks, type Paragraph } from "../../src/lib/docx-next/model";
import { paragraph } from "../../src/lib/docx-next/native-text";
import { validateDossierDocModel } from "../../src/lib/docx-next/validation";
import { briefFixture } from "../fixtures/docx-next/brief";
import { sidebarFixture } from "../fixtures/docx-next/sidebar";

function candidate() {
  const model = buildDossierDocModel(briefFixture("long-cv"));
  const p = walkBlocks(model.cv.blocks).find(
    (node): node is Paragraph =>
      node.kind === "paragraph" && /^cv\.entry\.(schule|erfahrung):.+\.title$/.test(node.id),
  );
  if (!p) throw Error("missing fixture practice title");
  p.exactLineHeightPt = 14;
  p.runs[0].style.baselineLiftHalfPt = 4;
  return { model, p };
}

test("Word-native ink lift preserves the editable text and existing exact line height", () => {
  const { model, p } = candidate();
  expect(() => validateDossierDocModel(model)).not.toThrow();
  const xml = paragraph(p);
  expect(xml).toContain('<w:position w:val="4"/>');
  expect(xml).toContain('w:line="280" w:lineRule="exact"');
  expect(xml).toContain("<w:t");
});

test("reject optical lift for variable leading or out-of-range values", () => {
  const variable = candidate();
  delete variable.p.exactLineHeightPt;
  expect(() => validateDossierDocModel(variable.model)).toThrow("invalid typography");
  const excessive = candidate();
  excessive.p.runs[0].style.baselineLiftHalfPt = 7;
  expect(() => validateDossierDocModel(excessive.model)).toThrow("invalid typography");
});

test("negative optical movement must not leak from the sidebar name to a classic entry", () => {
  const { model, p } = candidate();
  p.runs[0].style.baselineLiftHalfPt = -5;
  expect(() => validateDossierDocModel(model)).toThrow("invalid typography");
});

test("right portrait prose lift is not a general permission for sidebar prose", () => {
  const input = sidebarFixture("both-long");
  input.settings.sidebarSide = "right";
  const model = buildDossierDocModel(input, { cvSidebarComposition: "body-stories" });
  const p = walkBlocks(model.cv.blocks).find((node): node is Paragraph =>
    node.kind === "paragraph" && /^cv\.entry\.erfahrung:[^.]+\.description$/.test(node.id));
  if (!p) throw Error("missing fixture practice prose");
  p.exactLineHeightPt = 13.15;
  p.runs[0].style = { ...p.runs[0].style, sizePt: 10.5, horizontalScalePct: 91, baselineLiftHalfPt: 3 };
  expect(() => validateDossierDocModel(model)).toThrow("invalid typography");
  p.stockRightPortraitProseBaseline = true;
  expect(() => validateDossierDocModel(model)).toThrow("invalid typography"); // no owned right portrait
});
