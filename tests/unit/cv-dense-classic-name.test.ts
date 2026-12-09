import { expect, test } from "bun:test";
import { projectDenseClassicName } from "../../src/lib/docx-next/cv-layout-projection";
import type { DocumentPart, Paragraph } from "../../src/lib/docx-next/model";

function fixture() {
  const name: Paragraph = {
    kind: "paragraph",
    id: "cv.person.name",
    role: "heading",
    align: "left",
    beforeMm: 0,
    afterMm: 4,
    lineHeight: 1.15,
    exactLineHeightPt: 33.2,
    runs: ["Alina", " ", "Roth"].map((text, i) => ({
      id: String(i),
      text,
      style: { font: "Trebuchet MS", sizePt: 24, bold: true, color: "111111" },
    })),
  };
  const part = {
    id: "cv",
    layout: { mode: "classic" },
    blocks: [name],
    page: { widthMm: 210, heightMm: 297, margins: { left: 20, right: 20 } },
  } as DocumentPart;
  return { part, name, proof: { text: "Alina Roth", sizePt: 32.39, advancePerPt: 5.05 } };
}

test("restores a modest native name size while preserving its exact line and text", () => {
  const { part, name, proof } = fixture();
  projectDenseClassicName(part, proof);
  expect(name.runs.map((r) => r.style.sizePt)).toEqual([27.5, 27.5, 27.5]);
  expect(name.runs.map((r) => r.text).join("")).toBe(proof.text);
  expect(name.exactLineHeightPt).toBe(33.2);
  expect(name.afterMm).toBe(4);
});

test("keeps the original for near-full size, a too-wide face or a tight exact line", () => {
  for (const reason of ["size", "face", "line"]) {
    const { part, name, proof } = fixture();
    if (reason === "size") proof.sizePt = 29;
    if (reason === "face") proof.advancePerPt = 15;
    if (reason === "line") name.exactLineHeightPt = 29.9;
    const old = structuredClone(part);
    projectDenseClassicName(part, proof);
    expect(part).toEqual(old);
  }
});
