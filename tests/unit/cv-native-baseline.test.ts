import { expect, test } from "bun:test";
import {
  projectBriefMasonryHeadingInk,
  projectAuthoredMasonryRubricRules,
  projectDenseLedgerDatedInk,
  projectCompactLedgerRubricInk,
  projectSerioesSidebarDatedTitleWidth,
  projectTwoPageLedgerDatedTitleInk,
  projectClassicCvRulePaint,
  projectLocalPracticeBandSpacing,
  projectMeasuredCvContinuation,
  projectStockClassicNameInk,
  projectNativeCvBaselines,
  projectSidebarContinuationReadingRhythm,
} from "../../src/lib/docx-next/cv-native-baseline";
import type { InteriorTextMetrics } from "../../src/lib/docx-next/interior-metrics";
import type { DocumentPart, Paragraph, SectionBlock, TableBlock } from "../../src/lib/docx-next/model";

type Flow = NonNullable<InteriorTextMetrics["cvPageFlow"]>;
const makeHeading = (index: number): Paragraph => ({
  kind: "paragraph",
  id: `cv.section.field${index}.heading`,
  role: "heading",
  runs: [
    {
      id: `run.${index}`,
      text: `Rubrik ${index}`,
      style: { font: "Trebuchet MS", sizePt: 10, color: "0A0A0A" },
    },
  ],
  align: "left",
  beforeMm: 0,
  afterMm: 0,
  lineHeight: 1,
  keepNext: true,
  keepLines: true,
});

function fixture() {
  const headings = Array.from({ length: 4 }, (_, i) => makeHeading(i));
  const blocks = headings.map(
    (heading, i): SectionBlock => ({
      kind: "section",
      id: `cv.section.field${i}`,
      placement: "main",
      width: "full",
      startPage: 1,
      blocks: [],
      heading,
    }),
  );
  const part = {
    id: "cv",
    layout: { mode: "classic" },
    page: { widthMm: 210, heightMm: 297, margins: { top: 20, right: 20, bottom: 20, left: 20 } },
    blocks,
  } as DocumentPart;
  const flow: Flow = {
    pages: 1,
    fields: {},
    measuredBaselines: headings.map((p, i) => ({
      id: p.id,
      text: p.runs[0].text,
      lines: 1,
      baselinePt: 72 + i * 15,
    })),
  };
  return { part, headings, flow };
}

test("measured baselines shift native leads and retain all editable field content", () => {
  const { part, headings, flow } = fixture();
  const original = structuredClone(headings.map((p) => p.runs));
  projectNativeCvBaselines(part, flow);
  expect(headings[0].beforeMm).toBeGreaterThan(1);
  expect(headings[3].exactLineHeightPt).toBeCloseTo(11.6, 1);
  expect(headings.map((p) => p.runs)).toEqual(original);
});

test("stale measurements, multipage material and extra-page risk remain unchanged", () => {
  for (const reason of ["stale", "page", "overflow"] as const) {
    const { part, headings, flow } = fixture();
    if (reason === "stale") flow.measuredBaselines![2].text = "Alt";
    if (reason === "page") flow.pages = 2;
    if (reason === "overflow") part.page.heightMm = 59;
    const before = structuredClone(headings);
    projectNativeCvBaselines(part, flow);
    expect(headings).toEqual(before);
  }
});

test("native contact labels fit modest overruns without shrinking type or changing content", () => {
  for (const [track, expectedScale] of [
    [32, undefined],
    [23.65, 92],
    [19, undefined],
  ] as const) {
    const { part, flow } = fixture();
    const id = "cv.person.geburtsdatum";
    const value: Paragraph = {
      ...makeHeading(9),
      id,
      role: "contact",
      exactLineHeightPt: 13,
      runs: [{ ...makeHeading(9).runs[0], text: "24.03.2011" }],
    };
    const label: Paragraph = {
      ...makeHeading(10),
      id: id + ".label",
      role: "contact",
      lineHeight: 1.2,
      runs: [{ ...makeHeading(10).runs[0], text: "Geburtsdatum:" }],
    };
    part.blocks.unshift({
      kind: "table",
      id: "cv.person.contact",
      widths: [1, 1],
      columnWidthsMm: [track, null],
      decoration: { borderColor: "000000", borderWidthMm: 0, paddingXMm: 0, paddingYMm: 0 },
      rows: [{ cells: [[label], [value]], keepTogether: false }],
    });
    flow.measuredBaselines!.unshift({ id, text: "24.03.2011", lines: 1, baselinePt: 67.1 });
    flow.measuredLabelAdvances = { [label.id]: { text: "Geburtsdatum:", advancePerPt: 7.136 } };
    for (const heading of flow.measuredBaselines!.slice(1)) heading.baselinePt += 20;
    projectNativeCvBaselines(part, flow);
    if (track > 20) expect(label.exactLineHeightPt).toBeCloseTo(13.95, 1);
    else expect(label.exactLineHeightPt).toBeUndefined();
    expect(label.runs[0].style.horizontalScalePct).toBe(expectedScale);
    expect(label.runs[0].style.sizePt).toBe(10);
    expect(label.runs[0].text).toBe("Geburtsdatum:");
    expect(value.exactLineHeightPt).toBe(13);
  }
});

test("a large positive gap is restored in local steps, never by one unsafe jump", () => {
  const { part, headings, flow } = fixture();
  for (const row of flow.measuredBaselines!) row.baselinePt += 12;
  projectNativeCvBaselines(part, flow);
  expect((headings[0].beforeMm * 72) / 25.4).toBeCloseTo(12, 4);
  expect(headings[1].beforeMm).toBeGreaterThan(0);
  expect(Math.max(...headings.map((p) => (p.beforeMm * 72) / 25.4))).toBeLessThanOrEqual(12.01);
});

test("measured dated entries restore only the lost pitch, leaving the final tail and semantic text alone", () => {
  const { part, headings, flow } = fixture();
  const tail: Paragraph[] = [];
  const entries: SectionBlock["blocks"] = [];
  for (let i = 0; i < 6; i++) {
    const id = `cv.entry.erfahrung:${i}`;
    const row = (role: string): Paragraph => ({
      ...makeHeading(i),
      id: id + "." + role,
      role: "body",
      exactLineHeightPt: 10,
      runs: [{ ...makeHeading(i).runs[0], text: `${role} ${i}` }],
    });
    const date = row("date");
    const [title, place, description] = ["title", "place", "description"].map(row);
    tail.push(description);
    entries.push({
      kind: "entry",
      id,
      blocks: [
        {
          kind: "table",
          id: id + ".dateRail",
          widths: [1, 4],
          compactReadingBoundaries: "one-twip",
          rows: [{ cells: [[date], [title, place, description]], keepTogether: true }],
          decoration: { borderColor: "000000", borderWidthMm: 0, paddingXMm: 0, paddingYMm: 0 },
        },
      ],
    });
    for (const [j, field] of [date, title, place, description].entries()) {
      flow.measuredBaselines!.push({
        id: field.id,
        text: field.runs[0].text,
        lines: 1,
        baselinePt: 100 + 31.6 * i + Math.max(0, j - 1) * 10,
      });
    }
  }
  const body = part.blocks[1] as SectionBlock;
  body.id = "cv.section.erfahrung";
  body.blocks = entries;
  flow.measuredBaselines!.find((f) => f.id === headings[1].id)!.baselinePt = 85;
  flow.measuredBaselines!.find((f) => f.id === headings[2].id)!.baselinePt = 304;
  flow.measuredBaselines!.find((f) => f.id === headings[3].id)!.baselinePt = 321;
  projectNativeCvBaselines(part, flow);
  for (const p of tail.slice(0, -1)) expect((p.afterMm * 72) / 25.4).toBeCloseTo(1.5, 1);
  expect(tail.at(-1)!.afterMm).toBe(0);
  expect(tail[0].runs[0].text).toBe("description 0");
});

test("a measured straight decorative rule keeps native text editable and retains the flow footprint", () => {
  const { part, headings, flow } = fixture();
  const p = headings[0];
  p.ruleColor = "345678";
  p.runs[0].style.font = "Arial";
  flow.measuredRuleGeometry = {
    [p.id]: {
      text: p.runs[0].text,
      surface: {
        variant: "rule",
        widthMm: 35,
        rowWidthMm: 170,
        heightMm: 4.2,
        paddingXMm: 0,
        paddingYMm: 0,
        outlineMm: 0,
        ink: "0A0A0A",
        rule: { color: "345678", gapMm: 2, heightMm: 0.4, opacity: 1 },
      },
    },
  };
  const unsupported = structuredClone(part);
  const unsupportedSection = unsupported.blocks[0] as SectionBlock;
  unsupportedSection.heading!.runs[0].style.font = "Trebuchet MS";
  projectNativeCvBaselines(unsupported, flow);
  expect(unsupportedSection.heading!.flowSurface).toBeUndefined();

  projectNativeCvBaselines(part, flow);
  expect(p.ruleColor).toBeUndefined();
  expect(p.flowSurface?.rule).toEqual({ color: "345678", gapMm: 2, heightMm: 0.4, opacity: 1 });
  expect((p.afterMm * 72) / 25.4).toBeCloseTo(2.5, 4);
  expect(p.runs[0].text).toBe("Rubrik 0");
});

test("a continuation can use its own physical baseline proof without moving the native break", () => {
  const first = fixture();
  const second = fixture();
  const seam = {
    id: "cv.classic.page.2",
    kind: "page-break" as const,
    pageBreakBefore: true as const,
  };
  for (const p of second.headings) p.id += ".continuation.2";

  const flow: Flow = {
    pages: 2,
    fields: {},
    measuredBaselinesByPage: [first.flow.measuredBaselines!, second.flow.measuredBaselines!],
  };
  const part = { ...first.part, blocks: [...first.part.blocks, seam, ...second.part.blocks] };
  const noBreak = structuredClone(part);
  noBreak.blocks[4] = { ...seam, id: "other.break" };
  const before = structuredClone(noBreak);
  projectMeasuredCvContinuation(noBreak, flow);
  expect(noBreak).toEqual(before);

  projectMeasuredCvContinuation(part, flow);
  expect(part.blocks[4]).toBe(seam);
  expect(first.headings[0].beforeMm).toBeGreaterThan(1);
  expect(second.headings[0].beforeMm).toBeGreaterThan(1);
  expect(second.headings[0].exactLineHeightPt).toBeCloseTo(11.6, 1);
});

test("a dense opening uses only the evidenced cadence and leaves its native seam and last row alone", () => {
  const sample = fixture();
  const heading = makeHeading(0);
  heading.id = "cv.section.erfahrung.heading";
  const section: SectionBlock = {
    kind: "section", id: "cv.section.erfahrung", placement: "main", width: "full", startPage: 1,
    heading, blocks: [],
  };
  const open: NonNullable<Flow["measuredBaselines"]> = [
    { id: heading.id, text: heading.runs[0].text, lines: 1, baselinePt: 65 },
  ];
  const tails: Paragraph[] = [];
  let trackY = 80;
  for (let i = 0; i < 9; i++) {
    const id = "cv.entry.erfahrung:test-" + i;
    const body = ["date", "title", "place", "description"].map((tag) => {
      const p: Paragraph = {
        ...makeHeading(i), id: id + "." + tag, role: "body", exactLineHeightPt: 12,
        runs: [{ ...heading.runs[0], text: tag + " " + i }],
        keepNext: false, afterMm: 0,
      };
      open.push({ id: p.id, text: p.runs[0].text, lines: tag === "description" && i === 4 ? 4 : 1,
        baselinePt: trackY + (tag === "place" ? 12 : tag === "description" ? 24 : 0),
      });
      return p;
    });
    trackY += (i === 4 ? 72 : 36) + 1.3;
    tails.push(body[3]);
    section.blocks.push({
      id, kind: "entry", keepTogether: false,
      blocks: [{
        id: id + ".dateRail", kind: "table", widths: [0.2, 0.8], compactReadingBoundaries: "one-twip",
        rows: [{ cells: [[body[0]], body.slice(1)], keepTogether: true }],
      }],
    });
  }
  const seam = { kind: "page-break" as const, id: "cv.classic.page.2", pageBreakBefore: true as const };
  const part = { ...sample.part, blocks: [section, seam, ...sample.part.blocks] };
  const flow: Flow = { pages: 2, fields: {}, measuredBaselinesByPage: [open, sample.flow.measuredBaselines!],
    pageInkBottomMm: [277, 170],
  };
  const noOptIn = structuredClone(part);
  projectMeasuredCvContinuation(noOptIn, flow);
  const tracks = (doc: DocumentPart) => (doc.blocks[0] as SectionBlock).blocks.map((entry) =>
    entry.kind === "entry" && entry.blocks[0].kind === "table" ? entry.blocks[0].rows[0].cells[1][2] : null,
  );
  expect(tracks(noOptIn)).toEqual(tails);
  const stale = structuredClone(flow);
  stale.measuredBaselinesByPage![0][4].text = "no longer the text";
  const untouched = structuredClone(part);
  projectMeasuredCvContinuation(untouched, stale, true);
  expect(tracks(untouched)).toEqual(tails);
  const values = tails.map((p) => p.runs);
  projectMeasuredCvContinuation(part, flow, true);
  expect(tails.slice(0, -1).every((t) => t.afterMm > 0)).toBeTrue();
  expect(tails.at(-1)?.afterMm).toBe(0);
  expect(part.blocks[1]).toBe(seam);
  expect(tails.map((p) => p.runs)).toEqual(values);
});

test("a repeated physical rule offset changes existing paint, not native text rhythm", () => {
  const { part, headings, flow } = fixture();
  flow.measuredRuleGeometry = {};
  for (const [i, paragraph] of headings.entries()) {
    paragraph.exactLineHeightPt = 10;
    paragraph.flowSurface = {
      widthMm: 35, rowWidthMm: 170, heightMm: 4, paddingXMm: 0, paddingYMm: 0,
      ink: "0A0A0A", outlineMm: 0, fillOpacity: 0, outlineOpacity: 0,
      rule: { color: "345678", gapMm: 2, heightMm: 0.45, opacity: 1 },
    };
    flow.measuredRuleGeometry[paragraph.id] = {
      text: paragraph.runs[0].text,
      centrePt: 56.7 + i * 10 + 2 * 72 / 25.4 + 1.15,
      surface: structuredClone(paragraph.flowSurface),
    };
  }
  // A wrong, nonrepeating shift must not be mistaken for consistent paint geometry.
  const unsafe = structuredClone(flow);
  unsafe.measuredRuleGeometry![headings[2].id].centrePt! -= 3;
  const before = structuredClone(part);
  projectClassicCvRulePaint(part, unsafe);
  expect(part).toEqual(before);

  const native = headings.map((p) => ({ ...p, flowSurface: undefined }));
  projectClassicCvRulePaint(part, flow);
  expect(headings.map((p) => ({ ...p, flowSurface: undefined }))).toEqual(native);
  for (const paragraph of headings)
    expect(paragraph.flowSurface?.rule?.opticalOffsetMm).toBeCloseTo(25.4 / 72, 6);
});

test("secondary sidebar restores both measured rubric transitions without touching native text or page breaks", () => {
  for (const variant of ["match", "stale", "full page"]) {
    const lang = { ...makeHeading(1), id: "cv.section.sprachen.heading", exactLineHeightPt: 11.8, afterMm: 0.6 };
    const hobby = { ...makeHeading(2), id: "cv.section.hobbys.heading", exactLineHeightPt: 11.8, afterMm: 0.6 };
    const strength = { ...makeHeading(3), id: "cv.section.staerken.heading", exactLineHeightPt: 11.8, afterMm: 0.6 };
    const row = (id: string): Paragraph => ({ ...makeHeading(4), id, role: "body", exactLineHeightPt: 13.4 });
    const langs = ["de.name", "de.level", "en.name", "en.level"].map((id) => row("cv.entry.sprachen:" + id));
    const hobbies = [row("cv.entry.hobbys:0"), row("cv.entry.hobbys:1")];
    const last = [row("cv.entry.staerken:0"), row("cv.entry.staerken:1")];
    const side = [lang, hobby, strength].map((heading, i): SectionBlock => ({
      id: heading.id.replace(".heading", ""), kind: "section", heading,
      blocks: [langs, hobbies, last][i], placement: "side", width: "full", startPage: 1,
    }));
    const seam = { kind: "page-break", id: "cv.sidebar.page-break", pageBreakBefore: true } as const;
    const part = { id: "cv", layout: { mode: "sidebar", side: "right" },
      page: { widthMm: 210, heightMm: 297, margins: { top: 20, bottom: 20, left: 20, right: 20 } },
      blocks: [seam, {kind: "table", id: "cv.sidebar.continuation",
        widths: [110, 7, 53], rows: [{ cells: [[], [], side] }] }],
    } as DocumentPart;
    const all = [lang, ...langs, hobby, ...hobbies, strength, ...last];
    const tops = [85,104,117,132,146,162,177,190,210,225,247];
    const measurement = all.map((p, i) => ({ id: p.id, lines: 1,
      text: variant === "stale" && i === 4 ? "Changed field" : p.runs[0].text,
      baselinePt: tops[i] }));
    const flow: Flow = {
      pages: 2, fields: {}, measuredBaselinesByPage: [[], measurement],
      sidebarContinuationInkBottomMm: variant === "full page" ? 276 : 100,
    };
    const before = structuredClone(part);
    projectSidebarContinuationReadingRhythm(part, flow);
    if (variant === "match") {
      expect(lang.afterMm).toBeGreaterThan(0.6);
      expect(hobby.afterMm).toBeGreaterThan(0.6);
      expect(part.blocks[0]).toBe(seam);
      expect(part.page).toEqual(before.page);
      expect(lang.runs).toEqual(before.blocks[1].kind === "table" &&
        before.blocks[1].rows[0].cells[2][0].kind === "section" &&
        before.blocks[1].rows[0].cells[2][0].heading?.runs);
    } else expect(part).toEqual(before);
  }
});

test("editable practice rows borrow only the spare gap before the following rubric", () => {
  const { part, headings, flow } = fixture();
  const asMm = (twips: number) => twips * 25.4 / 1440;
  const branch = part.blocks[0] as SectionBlock;
  const sink = part.blocks[1] as SectionBlock;
  branch.id = "cv.section.erfahrung";
  branch.heading = undefined;
  part.blocks = [branch, sink];
  headings[1].exactLineHeightPt = 10;
  headings[1].beforeMm = asMm(208);
  const descriptions: Paragraph[] = [];
  const fields: NonNullable<Flow["measuredBaselines"]> = [];
  for (let i = 0; i < 5; i++) {
    const id = `cv.entry.erfahrung:${i}`;
    const paragraph = (role: string): Paragraph => ({
      ...makeHeading(i),
      id: id + "." + role,
      role: "body",
      exactLineHeightPt: 10,
      afterMm: role === "description" ? asMm(13) : 0,
      runs: [{ ...makeHeading(i).runs[0], text: `${role} ${i}` }],
    });
    const [date, title, place, desc] = ["date", "title", "place", "description"].map(paragraph);
    descriptions.push(desc);
    branch.blocks.push({
      kind: "entry",
      id,
      blocks: [{
        kind: "table",
        id: id + ".dateRail",
        widths: [1,4],
        compactReadingBoundaries: "one-twip",
        rows: [{ cells: [[date],[title,place,desc]], keepTogether: true }],
      }],
    });
    for (const [j,p] of [date,title,place,desc].entries()) fields.push({
      id: p.id,
      text: p.runs[0].text,
      lines: 1,
      baselinePt: 64.7 + 32.5 * i + Math.max(0,j-1)*10,
    });
  }
  fields.push({
    id: headings[1].id,
    text: headings[1].runs[0].text,
    lines: 1,
    baselinePt: 64.7 + 30.75*5 + 10.4,
  });
  flow.measuredBaselines=fields;
  const old=structuredClone(part);
  const stale=structuredClone(flow);
  stale.measuredBaselines![5].text="Different editable content";
  projectLocalPracticeBandSpacing(part,stale);
  expect(part).toEqual(old);
  projectLocalPracticeBandSpacing(part,flow);
  expect(descriptions.map(p=>Math.round(p.afterMm*1440/25.4))).toEqual([48,48,48,48,13]);
  expect(Math.round(headings[1].beforeMm*1440/25.4)).toBe(68);
  for (const [i,p] of descriptions.entries()) {
    expect(p.runs[0].text).toBe(`description ${i}`);
    expect(p.exactLineHeightPt).toBe(10);
  }
});

test("Brief Masonry uses native editable heading ink only when the complete authored proof matches", () => {
  for (const variant of ["all active", "colour only", "stale heading"]) {
    const { part, flow } = fixture();
    const heading = (key: string): Paragraph => ({
      ...makeHeading(0), id: `cv.section.${key}.heading`, exactLineHeightPt: 11.7,
      ruleColor: "F43F5E", beforeMm: 1,
      runs: [{ id: key, text: key, style: { font: "Trebuchet MS", sizePt: 10.5, color: "F43F5E", bold: true } }],
    });
    const title: Paragraph = {
      ...heading("titel"), id: "cv.documentTitle", role: "title", ruleColor: undefined,
    };
    const [school, practice, languages, hobbies] = ["schule","erfahrung","sprachen","hobbys"].map(heading);
    const section = (key: string, p: Paragraph): SectionBlock => ({
      kind: "section", id: "cv.section."+key, width: "full", placement: "main",
      startPage: 1, heading: p, blocks: [],
    });
    const table: TableBlock = { kind: "table", id: "cv.reading-columns:sprachen|hobbys",
      widthMm: 170, widths: [1,1,1], columnWidthsMm: [82,6,82],
      rows: [{ cells: [[section("sprachen",languages)],[],[section("hobbys",hobbies)]],
        cellDecorations: [{paddingXMm:0},{paddingXMm:0},{paddingXMm:0}] }] };
    part.blocks = [
      title, section("schule",school), section("erfahrung",practice),
      { kind: "group", id: table.id + ".flow", blocks: [table], startPage: 1 },
    ];
    const all = [title,school,practice,languages,hobbies];
    flow.briefMasonryInk = all.map((p, i) => ({
      id: p.id, text: variant === "stale heading" && i === 4 ? "Anderer Text" : p.runs[0].text,
      color: i ? "1F2937" : "5D5D5D", caps: true, trackingPt: i ? 0.5 : 2.16,
      nameAdvancePerPt: 5,
      ...(i ? { rule: { color: "152030", opacity: 0.45, xMm: 24, yMm: 1.5,
        widthMm: (i > 2 ? 82 : 170)-24, heightMm: 0.2 } } : {}),
    }));
    const before = structuredClone(part);
    projectBriefMasonryHeadingInk(part,flow,variant === "all active");
    if (variant === "stale heading") expect(part).toEqual(before);
    else {
      expect(title.runs[0].text).toBe("titel");
      expect(title.runs[0].style).toMatchObject({font:"Trebuchet MS",sizePt:10.5,
        color:"5D5D5D",allCaps:true,trackingPt:2.16});
      expect(languages.runs[0].text).toBe("sprachen");
      expect(languages.runs[0].style.color).toBe("1F2937");
      for(const p of all) {
        expect(p.beforeMm).toBe(1);
        expect(p.exactLineHeightPt).toBe(11.7);
        if (p === title) continue;
        if (variant === "all active") {
          expect(p.ruleColor).toBeUndefined();
          expect(p.measuredInlineRule?.masonryTrackWidthMm).toBe([school,practice].includes(p) ? 170 : 82);
          expect(p.afterMm).toBeCloseTo(2.5*25.4/72,7);
        } else {
          expect(p.ruleColor).toMatch(/^[0-9A-F]{6}$/);
          expect(p.ruleColor).not.toBe("F43F5E");
          expect(p.measuredInlineRule).toBeUndefined();
          expect(p.afterMm).toBe(0);
        }
      }
    }
  }
});

test("tight native Ledger dated lines move ink without consuming any vertical flow", () => {
  for (const branch of ["consistent early ink", "not tight", "no consistent optical error", "stale fields"]) {
    const {part}=fixture();
    const proof: NonNullable<Flow["measuredBaselines"]>=[];
    const paragraphs: Paragraph[]=[];
    const start=Math.round(20*1440/25.4)/20;
    for(let i=0;i<28;i++){
      const id=`cv.entry.erfahrung:record-${i}.${i<10?"title":i<20?"date":"description"}`;
      const text=`Tätigkeit ${i}`;
      paragraphs.push({ ...makeHeading(i), id,role:"body", exactLineHeightPt:10.1,
        runs:[{id:id+".run",text,style:{font:"Trebuchet MS",sizePt:8,color:"111111"}}] });
      proof.push({id,text:branch==="stale fields" && i<6 ? "Andere Tätigkeit" : text,
        lines:1,sizePt:10.5,baselinePt:start+10.1*i+10.1*.8+(branch==="no consistent optical error"?0.3:1.8)});
    }
    part.blocks=paragraphs;
    const before=structuredClone(part);
    projectDenseLedgerDatedInk(part,{pages:1,fields:{},measuredBaselines:proof,
      tightPages:branch==="not tight"?[]:[1]});
    if(branch!=="consistent early ink") expect(part).toEqual(before);
    else for(const [i,p] of paragraphs.entries()){
      expect(p.runs[0].style).toMatchObject({font:"Trebuchet MS",sizePt:8,baselineLiftHalfPt:-3});
      expect(p.runs[0].text).toBe(proof[i].text);
      expect(p.beforeMm).toBe(0);
      expect(p.exactLineHeightPt).toBe(10.1);
    }
  }
});

test("compact Ledger preserves editable text and exact spacing when restoring measured uppercase", () => {
  for (const stale of [false, true]) {
    const { part, flow } = fixture();
    const headings = Array.from({ length: 6 }, (_, i) => {
      const h = makeHeading(i);
      h.beforeMm = 85 * 25.4 / 1440;
      h.afterMm = 26 * 25.4 / 1440;
      h.indentMm = 179 * 25.4 / 1440;
      h.exactLineHeightPt = 10.1;
      h.leadingRule = { color: "111111", widthMm: .99, gapMm: 2.16 };
      h.runs[0].style = { ...h.runs[0].style, sizePt: 8, bold: true, trackingPt: .6 };
      return h;
    });
    part.blocks = [{ kind: "group", id: "cv.reading-columns:example", blocks: headings }];
    flow.measuredBaselines = headings.map(h => ({
      id: h.id, text: h.runs[0].text.toUpperCase(), lines: 1, baselinePt: 140, sizePt: 10.5,
    }));
    if (stale) flow.measuredBaselines[1].lines = 2;
    const expected = structuredClone(headings);
    if (!stale)
      for (const h of expected)
        Object.assign(h.runs[0].style, { sizePt: 9.5, allCaps: true, trackingPt: .7 });
    projectCompactLedgerRubricInk(part, flow);
    expect(headings).toEqual(expected);
  }
});

test("stock right-sidebar title width changes only the validated native text runs", () => {
  for (const stale of [false, true]) {
    const { part, flow } = fixture();
    part.layout = { mode: "sidebar", side: "right" } as typeof part.layout;
    const paragraphs = Array.from({ length: 7 }, (_, i): Paragraph => ({
      ...makeHeading(i), id: `cv.entry.example${i}.title`, role: "body",
      exactLineHeightPt: 13.9, afterMm: 18 * 25.4 / 1440,
      runs: [{ id: `run.${i}`, text: `Einblick ins Atelier ${i}`,
        style: { font: "Trebuchet MS", sizePt: 12.5, color: "111111", bold: true } }],
    }));
    const rails = paragraphs.map((p): TableBlock => ({
      kind: "table", id: `${p.id}.dateRail`, widths: [1, 3],
      rows: [{ cells: [[], [p]], keepTogether: true }],
    }));
    const sections = ["schule", "erfahrung"].map((id, i): SectionBlock => ({
      kind: "section", id: `cv.section.${id}`, placement: "main", width: "full",
      startPage: 1, blocks: i === 0 ? rails.slice(0, 1) : rails.slice(1),
    }));
    part.blocks = [{
      kind: "table", id: "cv.sidebar", widths: [3, 0.2, 1],
      rows: [{ cells: [sections, [], []], keepTogether: true }],
    }];
    flow.photoSidebarDatedInk = paragraphs.map(h => ({
      id: h.id, text: h.runs[0].text, lines: 1, baselinePt: 140, sizePt: 13,
    }));
    if (stale) flow.photoSidebarDatedInk[1].text = "Veraltet";
    const expected = structuredClone(paragraphs);
    if (!stale)
      for (const p of expected) p.runs[0].style.horizontalScalePct = 90;
    projectSerioesSidebarDatedTitleWidth(part, flow);
    expect(paragraphs).toEqual(expected);
  }
});

test("two-page Ledger restores native proportions strictly on the authored first sheet", () => {
  for (const stale of [false, true]) {
    const { part, flow } = fixture();
    const rows = Array.from({ length: 15 }, (_, i): Paragraph => ({
      ...makeHeading(i), id: `cv.entry.fixture${i}.title`, role: "body",
      exactLineHeightPt: 14.05, afterMm: 26 * 25.4 / 1440,
      runs: [{ id: `title.${i}`, text: `Werkstatt ${i}`,
        style: { font: "Trebuchet MS", sizePt: 9.5, horizontalScalePct: 129,
          color: "111111", bold: true } }],
    }));
    const rails = rows.map((p): TableBlock => ({
      kind: "table", id: `${p.id}.dateRail`, widths: [1, 3],
      rows: [{ cells: [[], [p]], keepTogether: true }],
    }));
    const sections = ["schule", "erfahrung"].map((id, i): SectionBlock => ({
      kind: "section", id: `cv.section.${id}`, placement: "main", width: "full",
      startPage: 1, blocks: i === 0 ? rails.slice(0, 1) : rails.slice(1, 14),
    }));
    part.blocks = [makeHeading(22), ...sections,
      { kind: "page-break", id: "cv.page-2", pageBreakBefore: true }, rails[14]];
    flow.pages = 2;
    flow.measuredBaselinesByPage = [
      rows.slice(0, 14).map(h => ({
        id: h.id, text: h.runs[0].text, lines: 1, baselinePt: 140, sizePt: 13.8,
      })),
      [{ id: rows[14].id, text: rows[14].runs[0].text, lines: 1, baselinePt: 72, sizePt: 13.8 }],
    ];
    if (stale) flow.measuredBaselinesByPage[0][1].text = "Veraltet";
    const expected = structuredClone(rows);
    if (!stale)
      for (const p of expected.slice(0, 14))
        Object.assign(p.runs[0].style, { sizePt: 11.5, horizontalScalePct: 100 });
    projectTwoPageLedgerDatedTitleInk(part, flow);
    expect(rows).toEqual(expected);
  }
});

test("Ledger keeps its native vertical bar when adding six measured horizontal rules", () => {
  for (const custom of [false, true]) {
    const { part, flow } = fixture();
    const keys = ["schule", "erfahrung", "sprachen", "hobbys", "staerken", "referenzen"];
    const headings = keys.map((key, i) => {
      const h = makeHeading(i);
      h.id = `cv.section.${key}.heading`;
      h.leadingRule = { color: "111111", widthMm: .99, gapMm: 2.16 };
      h.indentMm = 3.15;
      h.exactLineHeightPt = 10.1;
      h.beforeMm = 85 * 25.4 / 1440;
      h.afterMm = .45;
      h.runs[0].style = { ...h.runs[0].style, sizePt: 9.5, bold: true, allCaps: true, trackingPt: .7 };
      return h;
    });
    part.blocks = headings.map((heading, i): SectionBlock => ({
      kind: "section", id: `cv.section.${keys[i]}`, placement: "main", width: "full",
      startPage: 1, blocks: [], heading,
    }));
    flow.measuredBaselines = headings.map(h => ({
      id: h.id, text: h.runs[0].text.toUpperCase(), baselinePt: 80, lines: 1,
    }));
    flow.masonryRubricRules = headings.map((h, i) => ({
      id: h.id, text: h.runs[0].text.toUpperCase(), nameAdvancePerPt: 5,
      authoredTopPt: (1134 + i * 287) / 20 + 8,
      rule: { xMm: 35, yMm: 1.5, widthMm: 135, heightMm: .55, opacity: .72, color: "111111" },
    }));
    if (custom) headings[1].leadingRule!.widthMm = 1.7;
    const original = structuredClone(headings);
    projectAuthoredMasonryRubricRules(part, flow, true);
    if (custom) {
      expect(headings).toEqual(original);
    } else {
      for (const [i, h] of headings.entries()) {
        expect(h.measuredInlineRule?.stockLedgerSideBar).toBe(true);
        expect(h.measuredInlineRule!.xMm + h.measuredInlineRule!.widthMm).toBeCloseTo(170, 5);
        const { measuredInlineRule: _ink, ...rest } = h;
        expect(rest).toEqual(original[i]);
      }
    }
  }
});

test("a stock Brief row with already placed rules keeps its geometry while restoring authored ink", () => {
  for (const edited of [false,true]) {
    const {part,flow}=fixture();
    const keys=["schule","erfahrung","sprachen","hobbys","staerken","referenzen"];
    const mk=(key:string):Paragraph=>({
      ...makeHeading(0),id:`cv.section.${key}.heading`,exactLineHeightPt:11.7,
      runs:[{id:key,text:key,style:{font:"Trebuchet MS",sizePt:9,color:"F43F5E",bold:true}}],
    });
    const full=[keys[0],keys[1],keys[2],keys[5]];
    const art={color:"1F2937",opacity:.72,xMm:38,widthMm:85,yMm:2,heightMm:.335};
    const hs=keys.map(k=>{
      const p=mk(k);
      if (full.includes(k)) p.measuredInlineRule={...art};
      else p.ruleColor="F43F5E";
      return p;
    });
    const title:Paragraph={...mk("Brief"),id:"cv.documentTitle",role:"title",exactLineHeightPt:20.15};
    title.runs[0].style.sizePt=13.5;
    part.blocks=[title,{kind:"group",id:"cv.reading-columns:test",blocks:hs}];
    flow.briefMasonryInk=[title,...hs].map((p,i)=>({
      id:p.id,text:p.runs[0].text,color:i?"1F2937":"5D5D5D",
      caps:true,trackingPt:i?.89:2.16,nameAdvancePerPt:5,
      ...(i?{rule:{...art}}:{}),
    }));
    if (edited) hs[0].runs[0].style.color="234567";
    const expectBlocks=structuredClone(part.blocks);
    projectBriefMasonryHeadingInk(part,flow,true,true);
    if (edited) expect(part.blocks).toEqual(expectBlocks);
    else {
      expect(title.runs[0].style).toMatchObject({color:"5D5D5D",allCaps:true,sizePt:13.5});
      for(const h of hs) expect(h.runs[0].style).toMatchObject({color:"1F2937",allCaps:true,sizePt:10.5});
      expect(hs[0].measuredInlineRule).toEqual(art);
      expect(hs[3].ruleColor).not.toBe("F43F5E");
      for(const h of hs) expect(h.exactLineHeightPt).toBe(11.7);
    }
  }
});

test("a measured classic name can lower only its ink within an exact existing opening", () => {
  for (const stale of [false, true]) {
    const {part,flow}=fixture();
    const title:Paragraph={...makeHeading(1),id:"cv.documentTitle",role:"title",
      exactLineHeightPt:20,beforeMm:0,afterMm:3};
    const name:Paragraph={...makeHeading(2),id:"cv.person.name",exactLineHeightPt:32,
      beforeMm:0,afterMm:4, runs:["Fina"," ","Meier"].map((text,i)=>({
        id:`name.${i}`,text,style:{font:"Trebuchet MS",sizePt:32,bold:true,
          color:"111111",trackingPt:-.55},
      }))};
    const address:Paragraph={...makeHeading(3),id:"cv.person.address",role:"contact",
      exactLineHeightPt:12,beforeMm:0,afterMm:0};
    part.blocks=[title,name,{kind:"section",id:"cv.section.person",width:"full",
      placement:"main",startPage:1,blocks:[address]}];
    flow.measuredBaselines=[{id:title.id,text:title.runs[0].text,lines:1,xPt:82.4,baselinePt:72.7},
      {id:name.id,text:stale?"Veraltet":"Fina Meier",lines:1,xPt:82.4,baselinePt:112.36,sizePt:32.4},
      {id:address.id,text:address.runs[0].text,lines:1,xPt:82.4,baselinePt:140}];
    const expected=structuredClone(part.blocks);
    if (!stale) {
      const target=expected[1] as Paragraph;
      target.stockClassicNameOptics=true;
      for (const r of target.runs) r.style.baselineLiftHalfPt=-4;
    }
    projectStockClassicNameInk(part,flow,false);
    expect(part.blocks).toEqual(expected);
  }
});
