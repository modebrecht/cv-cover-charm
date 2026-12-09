import { expect, test } from "bun:test";
import {
  projectMeasuredClassicMastheadPitch,
  projectMeasuredClassicCompactNamePitch,
  type ClassicMastheadPitch,
} from "../../src/lib/docx-next/cv-classic-masthead-pitch";
import { projectMeasuredClassicShortNamePitch } from "../../src/lib/docx-next/cv-native-baseline";
import type { InteriorTextMetrics } from "../../src/lib/docx-next/interior-metrics";
import type {
  DocumentPart,
  Paragraph,
  SectionBlock,
  TableBlock,
} from "../../src/lib/docx-next/model";

const mm = 25.4 / 72;
function setup() {
  const p = (
    id: string,
    text: string,
    role: Paragraph["role"],
    pt: number,
    exact: number,
    after = 0,
    before = 0,
  ): Paragraph => ({
    id,
    kind: "paragraph",
    align: "left",
    role,
    beforeMm: before * mm,
    afterMm: after * mm,
    lineHeight: 1,
    exactLineHeightPt: exact,
    runs: [
      { id: id + ".text", text, style: { sizePt: pt, font: "Arial", color: "222222", bold: true } },
    ],
  });
  const title = p("cv.documentTitle", "Lebenslauf", "title", 13.5, 13.5, 7.5);
  const name = p("cv.person.name", "Alina Roth", "heading", 28.5, 39.7, 7.1);
  const address = p("cv.person.address", "Rosenweg 18", "contact", 11.5, 16.05);
  const contact: TableBlock = {
    kind: "table",
    id: "cv.person.contact",
    widths: [1, 1],
    rows: [{ cells: [[address], []] }, { cells: [[], []] }, { cells: [[], []] }],
  };
  const heading = p("cv.section.schule.heading", "Schulbildung", "heading", 11.5, 12.2, 1.4, 10.6);
  heading.leadingRule = { widthMm: 0.5, gapMm: 2, color: "112233" };
  const school: SectionBlock = {
    kind: "section",
    id: "cv.section.schule",
    width: "full",
    placement: "main",
    startPage: 1,
    blocks: [],
    heading,
  };
  const part = {
    id: "cv",
    layout: { mode: "classic" },
    blocks: [title, name, contact, school],
    page: { widthMm: 210, heightMm: 297, margins: { left: 20, right: 20 } },
  } as DocumentPart;
  const proof: ClassicMastheadPitch = {
    title: "LEBENSLAUF",
    name: "Alina Roth",
    contact: "Rosenweg 18",
    school: "SCHULBILDUNG",
    namePt: 25,
    namePitchPt: 24.5,
    titlePt: 9,
    nameWidthPt: 110,
    contactGapPt: 7.83,
    contactSizePt: 11.6,
    contactPitchPt: 16.06,
  };
  return { part, proof, title, name, heading, address };
}
test("authored name, title and preceding contact cadence preserve the anchored body budget", () => {
  const { part, proof, title, name, heading, address } = setup();
  const oldBudget = (name.exactLineHeightPt ?? 0) * mm + name.afterMm + heading.beforeMm;
  const originalAddress = structuredClone(address);
  projectMeasuredClassicMastheadPitch(part, proof);
  expect(title.runs[0].style.sizePt).toBe(9);
  expect(name.runs[0].style.sizePt).toBe(25);
  expect(name.exactLineHeightPt).toBe(25);
  expect(name.afterMm).toBeCloseTo(5.5 * mm, 7);
  expect((name.exactLineHeightPt ?? 0) * mm + name.afterMm + heading.beforeMm).toBeCloseTo(
    oldBudget,
    7,
  );
  expect(address).toEqual(originalAddress);
});
test("a saved custom flow or a stale text measurement is not recalibrated", () => {
  for (const reason of ["wide", "different name", "floating contact", "bad lead"]) {
    const { part, proof } = setup();
    if (reason === "wide") proof.nameWidthPt = 320;
    if (reason === "different name") proof.name = "Anderer Name";
    if (reason === "floating contact")
      (part.blocks[2] as TableBlock).position = { xMm: 10, yMm: 10 };
    if (reason === "bad lead") proof.contactGapPt = 18;
    const before = structuredClone(part);
    projectMeasuredClassicMastheadPitch(part, proof);
    expect(part).toEqual(before);
  }
});

test("a measured compact name line transfers its surplus to the next unchanged body rubric", () => {
  const { part, name, heading } = setup();
  part.blocks[2].id = "cv.section.person";
  name.exactLineHeightPt = 37.75;
  name.runs[0].style.sizePt = 32.5;
  const oldBudget = name.exactLineHeightPt * mm + heading.beforeMm;
  projectMeasuredClassicCompactNamePitch(part, {
    name: "Alina Roth",
    school: "SCHULBILDUNG",
    sizePt: 32.4,
    linePt: 32.06,
    textWidthPt: 135,
    titleToNamePt: 40.48,
    contactGapPt: 7.82,
  });
  expect(name.exactLineHeightPt).toBe(32);
  expect(name.runs[0].style.sizePt).toBe(32.5);
  expect(name.exactLineHeightPt * mm + heading.beforeMm).toBeCloseTo(oldBudget, 7);
});

test("the larger measured name box and contact lead keep the school starting at the same twip", () => {
  for (const stale of [false, true]) {
    const { part, title, name, heading, address } = setup();
    part.page.margins.top = 20;
    part.blocks = [title, name, address, heading];
    title.exactLineHeightPt = 20;
    title.afterMm = 4 * mm;
    name.exactLineHeightPt = 29;
    name.afterMm = 7 * mm;
    address.exactLineHeightPt = 16;
    address.afterMm = 0;
    heading.beforeMm = 4 * mm;
    heading.exactLineHeightPt = 12;
    const flow: NonNullable<InteriorTextMetrics["cvPageFlow"]> = {
      pages: 1,
      fields: {},
      classicCompactNamePitch: {
        name: "Alina Roth",
        school: "Schulbildung",
        sizePt: 32.4,
        linePt: 32.06,
        textWidthPt: 135,
        titleToNamePt: 39.7,
        contactGapPt: 7.25,
      },
      measuredBaselines: [title, name, address, heading].map((row, i) => ({
        id: row.id,
        text: row.runs[0].text,
        lines: 1,
        baselinePt: [72.7, 109.9, 133.0, stale ? 150.3 : 146.3][i],
      })),
    };
    const before = structuredClone(part);
    const budget =
      title.afterMm + name.afterMm + (name.exactLineHeightPt ?? 0) * mm + heading.beforeMm;
    projectMeasuredClassicShortNamePitch(part, flow);
    if (stale) expect(part).toEqual(before);
    else {
      expect(name.runs[0].style.sizePt).toBe(32);
      expect(name.exactLineHeightPt).toBe(32);
      expect(
        title.afterMm + name.afterMm + name.exactLineHeightPt * mm + heading.beforeMm,
      ).toBeCloseTo(budget, 7);
      expect(name.runs[0].text).toBe("Alina Roth");
    }
  }
});
