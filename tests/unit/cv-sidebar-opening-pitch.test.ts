import { expect, test } from "bun:test";
import {
  projectMeasuredSidebarCompactOpeningPitch,
  projectMeasuredSidebarMainHeadingPitch,
  projectMeasuredSidebarPaddedMainPitch,
  projectMeasuredSidebarPaddedHobbyLead,
} from "../../src/lib/docx-next/cv-sidebar-opening-projection";
import { projectMeasuredSidebarTwoPageOpeningPitch } from "../../src/lib/docx-next/cv-native-baseline";
import type { InteriorTextMetrics } from "../../src/lib/docx-next/interior-metrics";
import type { DocumentPart, Paragraph, TableBlock } from "../../src/lib/docx-next/model";

type Flow = NonNullable<InteriorTextMetrics["cvPageFlow"]>;

function situation(pages: number, stableName: boolean) {
  const line = (id: string, text: string, sizePt: number): Paragraph => ({
    kind: "paragraph",
    id,
    role: "heading",
    align: "left",
    lineHeight: 1,
    afterMm: sizePt > 30 ? (12 * 25.4) / 72 : (31 * 25.4) / 1440,
    beforeMm: 0,
    runs: [
      { id: id + ".text", text, style: { color: "111111", font: "Arial", bold: true, sizePt } },
    ],
  });
  const name = line("cv.person.name", "Lena Meier", 32.4);
  if (stableName) name.exactLineHeightPt = 33.35;
  const headings = [
    ["schule", "Schulbildung"],
    ["erfahrung", "Praktika"],
    ["referenzen", "Referenzen"],
  ].map(([field, text]) => {
    const heading = line(`cv.section.${field}.heading`, text, 11);
    heading.runs[0].style.allCaps = true;
    heading.flowSurface = {
      variant: "rule",
      widthMm: 38,
      rowWidthMm: 115,
      heightMm: 4,
      paddingXMm: 0,
      paddingYMm: 0,
      outlineMm: 0,
      ink: "111111",
      rule: { color: "111111", gapMm: 2, heightMm: 0.3, opacity: 1 },
    };
    return heading;
  });
  const table: TableBlock = {
    id: "cv.sidebar",
    kind: "table",
    widths: [120, 7.5, 47.5],
    widthMm: 175,
    rows: [{ cells: [[name, ...headings.slice(0, pages === 1 ? 3 : 2)], [], []] }],
  };
  const part = {
    id: "cv",
    layout: { mode: "sidebar", side: "right" },
    blocks: [table],
    page: { widthMm: 210, heightMm: 297, margins: { left: 20, right: 15 } },
  } as DocumentPart;
  if (pages === 2)
    part.blocks.push(
      { kind: "page-break", id: "cv.sidebar.page-break", pageBreakBefore: true },
      { ...table, id: "cv.sidebar.continuation", rows: [{ cells: [[headings[2]], [], []] }] },
    );
  const flow: Flow = {
    pages,
    fields: {},
    sidebarCompactOpeningPitch: {
      name: name.runs[0].text,
      nameSizePt: 36,
      nameWidthPt: 140,
      gapPt: 10.46,
      headingFields: headings.slice(0, pages === 1 ? 3 : 2).map((h) => ({
        id: h.id,
        text: h.runs[0].text.toUpperCase(),
        nominalSizePt: 12.24,
        leadingPt: 13.1,
      })),
    },
    sidebarMainHeadingPitch: headings.map((h) => ({
      id: h.id,
      text: h.runs[0].text.toUpperCase(),
      sourceSizePt: 12.24,
      sourceLeadingPt: 13.7,
      sourceBoxPt: 12.33,
    })),
  };
  return { part, name, headings, flow };
}

test("measured stable masthead permits precise native rule-heading pitch without changing the rules", () => {
  const { part, name, headings, flow } = situation(1, true);
  const old = structuredClone(headings);
  projectMeasuredSidebarMainHeadingPitch(part, flow);
  expect(name.exactLineHeightPt).toBe(33.35);
  for (const [i, h] of headings.entries()) {
    expect(h).toEqual({ ...old[i], exactLineHeightPt: 12 });
  }
});

test("a compact native name and neighbouring heading group share authored cadence, without altering continuation", () => {
  for (const pages of [1, 2]) {
    const { part, name, headings, flow } = situation(pages, false);
    const old = structuredClone(headings);
    projectMeasuredSidebarCompactOpeningPitch(part, flow);
    expect(name.exactLineHeightPt).toBe(32.5);
    expect(name.afterMm).toBeCloseTo((10 * 25.4) / 72, 6);
    for (const [i, h] of headings.entries()) {
      expect(h).toEqual(pages === 2 && i === 2 ? old[i] : { ...old[i], exactLineHeightPt: 12 });
    }
  }
});

test("stale rules, a wide name, or an unowned seam do not change any part of the group", () => {
  for (const reason of ["stale", "wide", "seam", "decorated"]) {
    const { part, flow } = situation(reason === "seam" ? 2 : 1, reason === "decorated");
    if (reason === "stale") flow.sidebarCompactOpeningPitch!.headingFields[2].text = "Stale";
    if (reason === "wide") flow.sidebarCompactOpeningPitch!.nameWidthPt = 259;
    if (reason === "seam") part.blocks.splice(1, 1);
    if (reason === "decorated") flow.sidebarMainHeadingPitch![0].sourceBoxPt = 18;
    const before = structuredClone(part);
    if (reason === "decorated") projectMeasuredSidebarMainHeadingPitch(part, flow);
    else projectMeasuredSidebarCompactOpeningPitch(part, flow);
    expect(part).toEqual(before);
  }
});

test("padded left headings preserve geometry without moving the sidebar or photograph", () => {
  for (const scenario of ["padded", "old masthead", "flat rule", "right side"]) {
    const { part, name, headings, flow } = situation(1, true);
    part.layout = { mode: "sidebar", side: scenario === "right side" ? "right" : "left" };
    const main = part.blocks[0] as TableBlock;
    main.rows[0].cells.reverse();
    name.exactLineHeightPt = scenario === "old masthead" ? 33.35 : 35;
    flow.photoSidebarNamePitch = {
      name: name.runs[0].text,
      school: "SCHULBILDUNG",
      leadingPt: 35.64,
      sizePt: 36,
      gapPt: 26,
      textWidthPt: 170,
    };
    flow.sidebarPaddedMainPitch = headings.map((h) => ({
      id: h.id,
      text: h.runs[0].text.toUpperCase(),
      leadingPt: 13.1,
      boxPt: scenario === "flat rule" ? 13 : 18.87,
    }));
    const old = structuredClone(part);
    projectMeasuredSidebarPaddedMainPitch(part, flow);
    if (scenario === "padded") {
      expect(headings.map((h) => h.exactLineHeightPt)).toEqual([14, 14, 14]);
      expect(headings[2].afterMm).toBeCloseTo((31 * 25.4) / 1440 + (3 * 25.4) / 72, 7);
      expect(main.rows[0].cells[0]).toEqual([]);
      expect(name.exactLineHeightPt).toBe(35);
    } else expect(part).toEqual(old);
  }
});

test("a measured two-line heading borrows only the tail space of its own hobby group", () => {
  const { part, name, headings, flow } = situation(1, true);
  part.layout = { mode: "sidebar", side: "left" };
  const table = part.blocks[0] as TableBlock;
  const heading = {
    ...headings[0],
    id: "cv.section.hobbys.heading",
    exactLineHeightPt: 11.8,
    afterMm: (1.7 * 25.4) / 72,
    runs: [{ ...headings[0].runs[0], text: "Hobbys & Interessen" }],
  };
  const line = (id: string, text: string): Paragraph => ({
    ...heading,
    id,
    role: "body",
    exactLineHeightPt: 13.8,
    afterMm: (9.35 * 25.4) / 72,
    runs: [{ id: id + ".text", text, style: { font: "Arial", sizePt: 11, color: "111111" } }],
  });
  const a = line("cv.entry.hobbys:0", "Schwimmen");
  const b = line("cv.entry.hobbys:1", "Zeichnen");
  table.rows[0].cells = [[heading, a, b], [], [name, ...headings]];
  flow.photoSidebarNamePitch = {
    name: name.runs[0].text,
    school: "SCHULBILDUNG",
    leadingPt: 35.64,
    sizePt: 36,
    gapPt: 26,
    textWidthPt: 170,
  };
  flow.sidebarPaddedMainPitch = headings.map((h) => ({
    id: h.id,
    text: h.runs[0].text.toUpperCase(),
    leadingPt: 13.1,
    boxPt: 18.87,
  }));
  flow.sidebarPaddedHobbyLead = {
    title: "HOBBYS & INTERESSEN",
    boxPt: 31.32,
    first: { id: a.id, text: "Schwimmen" },
    second: { id: b.id, text: "Zeichnen" },
  };
  const saved = structuredClone(heading);
  const budget = heading.afterMm + b.afterMm;
  projectMeasuredSidebarPaddedHobbyLead(part, flow);
  expect(heading.afterMm - saved.afterMm).toBeCloseTo((3.85 * 25.4) / 72, 7);
  expect(heading.afterMm + b.afterMm).toBeCloseTo(budget, 7);
  expect(heading.runs).toEqual(saved.runs);
  expect(a.runs[0].text).toBe("Schwimmen");
  expect(b.runs[0].text).toBe("Zeichnen");
});

test("padded photo opening uses native line pitch without touching its page-two owner", () => {
  for (const cramped of [false, true]) {
    const { part, name, headings, flow } = situation(2, false);
    const main = part.blocks[0] as TableBlock;
    const [schoolTitle, practiceTitle] = headings;
    const text = {
      ...schoolTitle,
      id: "cv.entry.schule:sek.title",
      role: "body" as const,
      flowSurface: undefined,
      exactLineHeightPt: 14,
    };
    main.rows[0].cells[0] = [
      name,
      {
        kind: "section",
        id: "cv.section.schule",
        placement: "main",
        width: "full",
        startPage: 1,
        heading: schoolTitle,
        blocks: [text],
      },
      {
        kind: "section",
        id: "cv.section.erfahrung",
        placement: "main",
        width: "full",
        startPage: 1,
        heading: practiceTitle,
        blocks: Array.from({ length: 8 }, (_, i) => ({
          ...text,
          id: `cv.entry.erfahrung:${i}.title`,
        })),
      },
    ];
    name.afterMm = (21.1 * 25.4) / 72;
    part.page.margins.top = 20;
    part.page.margins.bottom = cramped ? 280 : 5;
    part.page.footerDistanceMm = 0;
    flow.sidebarTwoPageOpeningPitch = {
      name: name.runs[0].text,
      nameWidthPt: 140,
      nameLeadingPt: 35.6,
      gapPt: 26.01,
      bottomPt: 815.7,
      headings: [schoolTitle, practiceTitle].map((p) => ({
        id: p.id,
        text: p.runs[0].text,
        boxPt: 18.87,
        leadingPt: 13.1,
      })),
    };
    flow.measuredBaselinesByPage = [
      [name, schoolTitle, practiceTitle].map((p) => ({
        id: p.id,
        text: p.runs[0].text,
        lines: 1,
        baselinePt: 10,
      })),
      [],
    ];
    const before = structuredClone(part);
    projectMeasuredSidebarTwoPageOpeningPitch(part, flow);
    if (cramped) expect(part).toEqual(before);
    else {
      expect(name.exactLineHeightPt).toBe(35);
      expect(schoolTitle.exactLineHeightPt).toBe(16);
      expect(practiceTitle.exactLineHeightPt).toBe(16);
      expect(name.afterMm).toBeCloseTo((23.6 * 25.4) / 72, 7);
      expect(part.blocks.slice(1)).toEqual(before.blocks.slice(1));
    }
  }
});
