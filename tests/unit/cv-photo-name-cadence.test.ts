import { expect, test } from "bun:test";
import { projectPhotoSidebarNameCadence } from "../../src/lib/docx-next/cv-sidebar-heading-cadence";
import type { DocumentPart, Paragraph, TableBlock } from "../../src/lib/docx-next/model";

function fixture() {
  const name: Paragraph = {
    id: "cv.person.name",
    kind: "paragraph",
    role: "heading",
    align: "left",
    beforeMm: 0,
    afterMm: (103 * 25.4) / 72,
    lineHeight: 205 / 240,
    runs: [
      {
        id: "person-name",
        text: "Selin Steiner",
        style: { font: "Trebuchet MS", sizePt: 25, bold: true, color: "111111" },
      },
    ],
  };
  const heading: Paragraph = {
    ...name,
    id: "cv.section.schule.heading",
    lineHeight: 1,
    exactLineHeightPt: 9.6,
    afterMm: 0.6,
    runs: [
      {
        id: "school",
        text: "Schulbildung",
        style: { font: "Trebuchet MS", sizePt: 11, bold: true, color: "111111", allCaps: true },
      },
    ],
  };
  const table: TableBlock = {
    kind: "table",
    id: "cv.sidebar",
    widths: [56, 8, 110],
    rows: [{ cells: [[], [], [name, heading]] }],
  };
  const part = {
    id: "cv",
    layout: { mode: "sidebar", side: "left" },
    blocks: [table],
  } as DocumentPart;
  const proof = {
    name: "Selin Steiner",
    school: "SCHULBILDUNG",
    namePt: 24.991,
    nameLeadPt: 24.49,
    gapPt: 102.987,
  };
  return { part, name, heading, proof };
}

test("keeps the measured photo lead and assigns native line height without editing text", () => {
  const { part, name, heading, proof } = fixture();
  const old = structuredClone(heading);
  projectPhotoSidebarNameCadence(part, proof);
  expect(name.exactLineHeightPt).toBe(24.5);
  expect(name.afterMm).toBeCloseTo((103.25 * 25.4) / 72, 6);
  expect(name.runs[0].text).toBe("Selin Steiner");
  expect(heading).toEqual(old);
});

test("does not alter a user-adjusted name or incompatible portrait distance", () => {
  for (const change of ["name", "lead"]) {
    const { part, name, proof } = fixture();
    if (change === "name") name.lineHeight = 1.15;
    else proof.gapPt = 95;
    const old = structuredClone(part);
    projectPhotoSidebarNameCadence(part, proof);
    expect(part).toEqual(old);
  }
});
