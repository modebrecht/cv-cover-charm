import { expect, test } from "bun:test";
import { fitMeasuredSidebarPersonalLines, projectMeasuredNarrowSidebarRhythm, projectMeasuredPhotoContactLead, projectMeasuredPhotoSidebarNamePitch, projectMeasuredSidebarHeadingInsets, projectTwoPageSidebarOpening } from "../../src/lib/docx-next/cv-sidebar-opening-projection";
import type { InteriorTextMetrics } from "../../src/lib/docx-next/interior-metrics";
import type { DocumentPart, ImageBlock, Paragraph, SectionBlock, TableBlock } from "../../src/lib/docx-next/model";

type Flow = NonNullable<InteriorTextMetrics["cvPageFlow"]>;
function fixture() {
  const fields: NonNullable<Flow["sidebarOpening"]>["fields"] = [];
  const practice: SectionBlock = {
    id: "cv.section.erfahrung", kind: "section", blocks: [], placement: "main", startPage: 1, width: "full",
  };
  const school: SectionBlock = {
    id: "cv.section.schule", kind: "section", blocks: [], placement: "main", startPage: 1, width: "full",
  };
  const paragraphs: Paragraph[] = [];
  const measure = (section: SectionBlock, id: string, start: number) => {
    const blocks = ["date", "title", "place", "description"].map((label, i): Paragraph => {
      const field = id + "." + label;
      const text = label + " " + id;
      fields.push({ id: field, text, lines: i === 3 ? 2 : 1, baselinePt: start + i * 0.4 });
      return {
        kind: "paragraph", id: field, runs: [{
          id: field + ".text", text, style: { font: "Arial", sizePt: 10, color: "222222" },
        }], role: "body", align: "left", exactLineHeightPt: [11.95, 13.9, 12.45, 13.15][i],
        lineHeight: 1, beforeMm: 0, afterMm: i === 2 ? (9 * 25.4) / 1440 : 0,
        keepNext: false, keepLines: false,
      };
    });
    paragraphs.push(...blocks.slice(1));
    section.blocks.push({
      id, kind: "entry", blocks: [{
        id: id + ".dateRail", kind: "table", widths: [1, 2],
        rows: [{ cells: [[blocks[0]], blocks.slice(1)], keepTogether: false }],
      }],
    });
  };
  measure(school, "cv.entry.schule:sek", 190);
  for (let i = 0; i < 10; i++) measure(practice, "cv.entry.erfahrung:a-" + i, 250 + 57.5 * i);
  const main: TableBlock = {
    id: "cv.sidebar", kind: "table", widths: [3, 1, 2], rows: [{ keepTogether: false, cells: [[school, practice], [], []] }],
  };
  const seam = { id: "cv.sidebar.page-break", kind: "page-break", pageBreakBefore: true } as const;
  const part = {
    id: "cv", layout: { mode: "sidebar", side: "right" },
    page: { heightMm: 297, footerDistanceMm: 12, margins: { bottom: 5 } },
    footer: [], firstFooter: [], blocks: [main, seam, { ...main, id: "cv.sidebar.continuation" }],
  } as unknown as DocumentPart;
  const flow: Flow = { pages: 2, fields: {}, sidebarOpening: { fields, bottomPt: 815.7 } };
  return { part, flow, paragraphs, seam };
}

test("measured compact opening reuses body space reserved by an empty footer story", () => {
  const { part, flow, paragraphs, seam } = fixture();
  const before = structuredClone(paragraphs);
  projectTwoPageSidebarOpening(part, flow);
  expect(part.page.footerDistanceMm).toBe(0);
  expect(part.blocks[1]).toBe(seam);
  for (const [i, paragraph] of paragraphs.entries()) {
    expect(paragraph.afterMm - before[i].afterMm).toBeCloseTo(16 * 25.4 / 1440, 6);
    expect(paragraph.runs).toEqual(before[i].runs);
    expect(paragraph.exactLineHeightPt).toBe(before[i].exactLineHeightPt);
  }
});

test("do not reclaim the footer for edited, stale or unproven geometry", () => {
  for (const reason of ["text footer", "stale", "too tight", "no proven break"] as const) {
    const { part, flow, paragraphs } = fixture();
    if (reason === "text footer") part.footer.push(paragraphs[0]);
    if (reason === "stale") flow.sidebarOpening!.fields[1].text = "Different text";
    if (reason === "too tight") flow.sidebarOpening!.bottomPt = 825;
    if (reason === "no proven break") part.blocks.splice(1, 1);
    const before = structuredClone(part);
    projectTwoPageSidebarOpening(part, flow);
    expect(part).toEqual(before);
  }
});

test("preserve a proven two-line sidebar rubric when restoring a right-side contact line", () => {
  for (const caseName of ["both measured", "stale rubric", "no contact advance", "left sidebar"]) {
    const text = "Geburtsdatum: 24.03.2011";
    const contactLine: Paragraph = {
      id: "cv.person.geburtsdatum", kind: "paragraph", align: "left", role: "contact",
      runs: [{ id: "birth", text, style: { font: "Trebuchet MS", color: "222222", sizePt: 10 } }],
      lineHeight: 1, exactLineHeightPt: 12.4, beforeMm: 0, afterMm: 1,
    };
    const heading: Paragraph = {
      ...contactLine, id: "cv.section.hobbys.heading", role: "heading", exactLineHeightPt: 12.35,
      bottomRule: { color: "222222", heightMm: 0.25, gapMm: 0.5 },
      runs: [{ id: "hobby", text: "Hobbys & Interessen", style: { font: "Trebuchet MS", sizePt: 11, color: "222222", bold: true } }],
    };
    const contact: SectionBlock = {
      id: "cv.section.person", kind: "section", blocks: [contactLine], placement: "side", width: "full",
    };
    const hobbies: SectionBlock = {
      id: "cv.section.hobbys", kind: "section", heading, blocks: [], placement: "side", width: "full",
    };
    const table: TableBlock = {
      id: "cv.sidebar", kind: "table", columnWidthsMm: [120, 8, 44], widths: [1, 1, 1], widthMm: 172,
      rows: [{ cells: [[], [], [contact, hobbies]], cellDecorations: [{}, {}, { paddingXMm: 2 }] }],
    };
    const part = {
      ...fixture().part, layout: { mode: "sidebar", side: caseName === "left sidebar" ? "left" : "right" },
      page: { widthMm: 210, margins: { left: 19, right: 19 } }, blocks: [table],
    } as DocumentPart;
    const flow: Flow = {
      pages: 1, fields: {}, sidebarRightContactRubric: caseName === "stale rubric" ? "Andere Rubrik" : "HOBBYS & INTERESSEN",
      sidebarPersonalLines: [{ id: contactLine.id, text, widthMm: 40,
        advancePerPt: caseName === "no contact advance" ? 10 : 11.84, bold: false }],
    };
    fitMeasuredSidebarPersonalLines(part, flow);
    if (caseName === "both measured") {
      expect(heading.rightIndentMm).toBeCloseTo(260 * 25.4 / 1440, 6);
      expect(contactLine.runs[0].style.horizontalScalePct).toBeGreaterThan(92);
    } else {
      expect(heading.rightIndentMm).toBeUndefined();
      expect(contactLine.runs[0].style.horizontalScalePct).toBeUndefined();
    }
    expect(heading.runs[0].text).toBe("Hobbys & Interessen");
    expect(contactLine.runs[0].text).toBe(text);
  }
});

test("measured narrow sidebar projects both stories only when all heading roles are proven", () => {
  for (const branch of ["match", "stale heading", "wide sidebar", "different chronology"]) {
    const paragraph = (id: string, text: string): Paragraph => ({
      id, kind: "paragraph", role: "heading", align: "left", lineHeight: 0.95,
      beforeMm: 0, afterMm: 0.6,
      runs: [{ id: id + ".run", text, style: { font: "Arial", sizePt: 9.7, bold: true, color: "123456" } }],
    });
    const surface: NonNullable<Paragraph["flowSurface"]> = {
      variant: "rule", widthMm: 12, rowWidthMm: 40, heightMm: 4, paddingXMm: 0,
      paddingYMm: 0, outlineMm: 0, ink: "123456", spacingOwner: "previous-block",
      rule: { color: "132435", gapMm: 2, heightMm: 0.5, opacity: 0.8 },
    };
    const birth: Paragraph = { ...paragraph("cv.person.geburtsdatum", "Geburtsdatum: 24.03.2011"),
      role: "body", exactLineHeightPt: 12.4, afterMm: 1.4 };
    const language = { ...paragraph("cv.section.sprachen.heading", "Sprachen"), flowSurface: surface };
    const hobby: Paragraph = { ...paragraph("cv.section.hobbys.heading", "Hobbys & Interessen"),
      exactLineHeightPt: 10.4, bottomRule: { color: "123456", gapMm: 2, heightMm: 0.5 } };
    const strength = paragraph("cv.section.staerken.heading", "Stärken");
    const main = ["schule", "erfahrung", "referenzen"].map((id) => {
      const heading = paragraph(`cv.section.${id}.heading`, id);
      heading.runs[0].style.sizePt = 10.8;
      return { ...heading, flowSurface: surface };
    });
    const part = { ...fixture().part, layout: { mode: "sidebar", side: "left" },
      blocks: [{ kind: "table", id: "cv.sidebar", rows: [{ cells: [
        branch === "different chronology" ? [birth, hobby, language, strength] : [birth, language, hobby, strength],
        [], main,
      ] }] }] } as DocumentPart;
    const flow: Flow = { pages: 1, fields: {}, narrowSidebarRhythm: {
      birthText: "24.03.2011", languageTitle: "SPRACHEN", hobbyTitle: "HOBBYS & INTERESSEN",
      sideWidthMm: branch === "wide sidebar" ? 60 : 40, contactToLanguagesPt: 17.863,
      mainTitles: main.map((title, i) => ({ id: title.id,
        text: branch === "stale heading" && i === 1 ? "andere Rubrik" : title.runs[0].text, sizePt: 10.8 })),
    } };
    const before = structuredClone(part);
    projectMeasuredNarrowSidebarRhythm(part, flow);
    if (branch === "match") {
      expect(language.beforeMm).toBe(0);
      expect(birth.afterMm).toBeCloseTo(155 * 25.4 / 1440, 7);
      expect(hobby.rightIndentMm).toBeCloseTo(260 * 25.4 / 1440, 7);
      expect(main.map((p) => (p as Paragraph).exactLineHeightPt)).toEqual([9.6, 9.6, 9.6]);
      expect(hobby.runs[0].text).toBe("Hobbys & Interessen");
      expect(main.every((p) => p.runs[0].style.sizePt === 10.8)).toBe(true);
    } else expect(part).toEqual(before);
  }
});

test("an inset page portrait preserves its measured contact gap without resizing the photo or moving it", () => {
  for (const mode of ["verified", "unmeasured", "free placement", "stale height"]) {
    const heading: Paragraph = {
      kind: "paragraph", id: "cv.section.person.heading", role: "heading", align: "left",
      beforeMm: 0, afterMm: 0.6, lineHeight: 1, exactLineHeightPt: 11.8,
      runs: [{ id: "contact.title", text: "Kontakt", style: { font: "Trebuchet MS", sizePt: 11, color: "111111" } }],
    };
    const image: ImageBlock = {
      kind: "image", id: "cv.person.photo", source: "data:image/png;base64,a", alt: "",
      widthMm: 28, maxHeightMm: 297, placement: "free", xMm: 143, yMm: 73.5, gapMm: 0,
      nativeOwner: "page-picture", coordinateOrigin: "page", wrapMode: "none",
      ...(mode !== "free placement" ? { measuredPageAnchor: true } : {}),
      frame: { heightRatio: 1.25, radiusMm: 1.5, zoom: 1, xPct: 50, yPct: 50,
        borderWidthMm: 0.3, borderColor: "111111" },
      sourceLayout: { xMm: 143, yMm: 73.5, widthMm: 28, minimumHeightMm: 35 },
    };
    const contact: SectionBlock = { kind: "section", id: "cv.section.person", placement: "side",
      width: "full", startPage: 1, heading, blocks: [] };
    const table: TableBlock = { kind: "table", id: "cv.sidebar", widths: [120, 10, 52],
      rows: [{ cells: [[], [], [contact]] }] };
    const part: DocumentPart = { ...fixture().part, blocks: [image, table, { ...table, id: "cv.sidebar.continuation" }] };
    const oldImage = structuredClone(image);
    projectMeasuredPhotoContactLead(part, mode === "unmeasured" ? undefined :
      { xMm: 143, yMm: 73.5, widthMm: 27, heightMm: mode === "stale height" ? 32 : 33.75,
        nextTextTopMm: 112.5 });
    if (mode === "verified") expect(heading.beforeMm).toBeCloseTo(1.65, 7);
    else expect(heading.beforeMm).toBe(0);
    expect(image).toEqual(oldImage);
    expect(heading.runs[0].text).toBe("Kontakt");
  }
});

test("one-page photo sidebar uses the measured name pitch only within its proven native story", () => {
  for (const scenario of ["same story", "stale name", "tight gap", "already exact", "two pages", "right photo", "long text"]) {
    const line = (id: string, text: string, sizePt: number): Paragraph => ({
      id, kind: "paragraph", role: "heading", align: "left", lineHeight: 0.86, beforeMm: 0, afterMm: 9.45,
      runs: [{ id: id + ".text", text, style: { font: "Trebuchet MS", sizePt, color: "222222", bold: true } }],
    });
    const name = line("cv.person.name", "Nora Meier", 32.5);
    if (scenario === "already exact") name.exactLineHeightPt = 31;
    const heading = line("cv.section.schule.heading", "Schulbildung", 11);
    heading.runs[0].style.allCaps = true;
    const section: SectionBlock = { id: "cv.section.schule", kind: "section", placement: "main",
      width: "full", startPage: 1, heading, blocks: [] };
    const table: TableBlock = { id: "cv.sidebar", kind: "table", widths: [47, 12, 116], widthMm: 175,
      rows: [{ cells: [[], [], [name, section]], keepTogether: false }] };
    const part = { ...fixture().part, layout: { mode: "sidebar", side: scenario === "right photo" ? "right" : "left" },
      page: { ...fixture().part.page, widthMm: 210, margins: { left: 20, right: 15, top: 20, bottom: 10 } },
      blocks: [table] } as DocumentPart;
    const proof: Flow = { pages: scenario === "two pages" ? 2 : 1, fields: {}, photoSidebarNamePitch: {
      name: scenario === "stale name" ? "Nora Keller" : "Nora Meier", school: "SCHULBILDUNG",
      leadingPt: 35.64, sizePt: 36, gapPt: scenario === "tight gap" ? 8 : 26,
      textWidthPt: scenario === "long text" ? 300 : 169,
    } };
    const before = structuredClone(part);
    projectMeasuredPhotoSidebarNamePitch(part, proof);
    if (scenario === "same story") {
      expect(name.exactLineHeightPt).toBe(35);
      expect(name.runs[0].text).toBe("Nora Meier");
      expect(name.runs[0].style.sizePt).toBe(32.5);
      expect(name.afterMm).toBe(9.45);
      expect(heading.exactLineHeightPt).toBeUndefined();
    } else expect(part).toEqual(before);
  }
});


test("editable sidebar heading inset preserves the total text width and the paint origin", () => {
  for (const scenario of ["match", "stale ink", "narrow reserve", "second page", "already indented"]) {
    const keys = ["sprachen", "staerken", "schule", "erfahrung", "referenzen"];
    const headings: Paragraph[] = keys.map((key) => ({
      kind: "paragraph", id: `cv.section.${key}.heading`, role: "heading",
      align: "left", beforeMm: 0, afterMm: 1, exactLineHeightPt: 11, lineHeight: 1.1,
      rightIndentMm: 12, runs: [{ id: key, text: key,
        style: { font: "Trebuchet MS", sizePt: 10, color: "333333", bold: true } }],
      flowSurface: { variant: "rule", widthMm: 20, rowWidthMm: 50, heightMm: 4,
        paddingXMm: 0, paddingYMm: 0, outlineMm: 0, ink: "333333",
        rule: { color: "333333", gapMm: 2, heightMm: 0.4, opacity: 0.7 } },
    }));
    const table: TableBlock = { kind: "table", id: "cv.sidebar", widths: [1, 1, 2],
      rows: [{ cells: [headings.slice(0, 2), [], headings.slice(2)] }] };
    const part: DocumentPart = { ...fixture().part,
      layout: { mode: "sidebar", side: "left" }, blocks: [table] };
    const flow: Flow = { pages: scenario === "second page" ? 2 : 1, fields: {},
      sidebarHeadingInsets: headings.map((h) => ({
        id: h.id, text: h.runs[0].text.toUpperCase(), insetPt: 9.8,
      })) };
    if (scenario === "stale ink") flow.sidebarHeadingInsets![4].text += " ÜBERARBEITET";
    if (scenario === "narrow reserve") headings[4].rightIndentMm = 6;
    if (scenario === "already indented") headings[4].indentMm = 2;
    const before = structuredClone(part);
    const prior = structuredClone(headings);
    projectMeasuredSidebarHeadingInsets(part, flow);
    if (scenario !== "match") expect(part).toEqual(before);
    else for (const [i, heading] of headings.entries()) {
      expect(heading.indentMm).toBeCloseTo(196 * 25.4 / 1440, 7);
      expect(Math.round((heading.indentMm! + heading.rightIndentMm!) * 1440 / 25.4))
        .toBe(Math.round(prior[i].rightIndentMm! * 1440 / 25.4));
      expect(heading.flowSurface).toEqual({ ...prior[i].flowSurface, paintIndentMm: 0 });
      expect(heading.runs).toEqual(prior[i].runs);
      expect(heading.exactLineHeightPt).toBe(prior[i].exactLineHeightPt);
    }
  }
});
