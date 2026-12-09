import { expect, test } from "bun:test";
import { projectDenseClassicOpeningLead } from "../../src/lib/docx-next/cv-native-baseline";
import type { InteriorTextMetrics } from "../../src/lib/docx-next/interior-metrics";
import type { DocumentPart, Paragraph, SectionBlock } from "../../src/lib/docx-next/model";
const mm = (v: number) => (v * 25.4) / 1440;

function fixture(contactMatches = false) {
  const p = (
    id: string,
    text: string,
    line: number,
    before: number,
    after: number,
    head = false,
  ): Paragraph => ({
    id,
    kind: "paragraph",
    role: head ? "heading" : "body",
    align: "left",
    lineHeight: 1,
    beforeMm: mm(before),
    afterMm: mm(after),
    exactLineHeightPt: line,
    runs: (id === "cv.person.name" ? ["Yanik", " ", "Kunz"] : [text]).map((name, i) => ({
      id: id + i,
      text: name,
      style: { font: "Trebuchet MS", sizePt: head ? 23 : 10.5, bold: head, color: "111111" },
    })),
  });
  const title = p("cv.documentTitle", "Lebenslauf", 22.25, 0, 143, true);
  title.role = "title";
  const name = p("cv.person.name", "Yanik Kunz", 29, 0, 14, true);
  const address = p("cv.person.address", "Rosenweg 18", 14.45, 0, 0);
  const phone = p("cv.person.phone", "079 555 18 23", 14.45, 0, 0);
  const birth = p("cv.person.geburtsdatum", "24.03.2011", 14.45, 0, 0);
  const school = p("cv.section.schule.heading", "Schulbildung", 11.05, 644, 0, true);
  const work = p("cv.section.erfahrung.heading", "Praktika", 11.05, 0, 0, true);
  const sec = (id: string, blocks: Paragraph[], heading?: Paragraph): SectionBlock => ({
    id,
    kind: "section",
    placement: "main",
    width: "full",
    startPage: 1,
    heading,
    blocks,
  });
  const part = {
    id: "cv",
    page: { widthMm: 210, heightMm: 297, margins: { left: 20, right: 20, top: 20, bottom: 20 } },
    layout: { mode: "classic" },
    blocks: [
      title,
      name,
      sec("cv.section.person", [address, phone, birth]),
      sec("cv.section.schule", [p("edu", "Schulbildung", 14, 0, 0)], school),
      sec("cv.section.erfahrung", [p("job", "Einblick", 14, 0, 0)], work),
    ],
  } as DocumentPart;
  const flow: NonNullable<InteriorTextMetrics["cvPageFlow"]> = {
    pages: 1,
    fields: {},
    measuredBaselines: [
      [name, 115.05],
      [address, 136],
      [phone, 149.5],
      [birth, contactMatches ? 156.26 : 163.6],
      [school, 200.19],
      [work, 225.24],
    ].map(([a, b]) => ({
      id: (a as Paragraph).id,
      text: (a as Paragraph).runs.map((r) => r.text).join(""),
      lines: 1,
      baselinePt: b as number,
    })),
  };
  return { part, flow, title, name, school, work };
}
test("moves only the dense native name/contact opening and keeps schooling anchored", () => {
  const { part, flow, title, name, school, work } = fixture();
  const amount = title.afterMm + school.beforeMm;
  projectDenseClassicOpeningLead(part, flow);
  expect(title.afterMm).toBeGreaterThan(mm(220));
  expect(title.afterMm + school.beforeMm).toBeCloseTo(amount, 7);
  expect(name.exactLineHeightPt).toBe(29);
  expect(work.beforeMm).toBe(0);
});
test("does not move contacts if one already matches the authored page", () => {
  const { part, flow } = fixture(true);
  const before = structuredClone(part);
  projectDenseClassicOpeningLead(part, flow);
  expect(part).toEqual(before);
});
