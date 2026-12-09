import { expect, test } from "bun:test";
import { projectMeasuredSidebarBulletPitch } from "../../src/lib/docx-next/cv-sidebar-bullet-pitch";
import type { InteriorTextMetrics } from "../../src/lib/docx-next/interior-metrics";
import type {
  DocumentPart,
  Paragraph,
  SectionBlock,
  TableBlock,
} from "../../src/lib/docx-next/model";

type Flow = NonNullable<InteriorTextMetrics["cvPageFlow"]>;

function fixture(twoPages = false, left = false) {
  const line = (id: string, text: string, bullet: boolean): Paragraph => ({
    kind: "paragraph",
    id,
    align: "left",
    role: bullet ? "body" : "heading",
    beforeMm: 0,
    afterMm: bullet ? 0 : (1.7 * 25.4) / 72,
    lineHeight: 1,
    exactLineHeightPt: bullet ? 15 : 11.8,
    runs: [
      { id: id + ".value", text, style: { font: "Trebuchet MS", sizePt: 11, color: "222222" } },
    ],
    ...(bullet
      ? {
          list: "bullet" as const,
          listGroupId: "cv.section.staerken.list",
          listIndentMm: (9 * 25.4) / 72,
        }
      : {}),
  });
  const heading = line("cv.section.staerken.heading", "Stärken", false);
  const a = line("cv.entry.staerken:0", "Pünktlich und zuverlässig", true);
  const b = line("cv.entry.staerken:1", "Arbeite gern im Team", true);
  const section: SectionBlock = {
    kind: "section",
    id: "cv.section.staerken",
    heading,
    placement: "side",
    width: "full",
    startPage: 1,
    blocks: [a, b],
  };
  const width = 47.5,
    passage = twoPages ? ".continuation" : "";
  const side: TableBlock = {
    id: "cv.sidebar.side-story" + passage,
    kind: "table",
    widths: [1],
    widthMm: width,
    decoration: { paddingXMm: 0 },
    rows: [{ cells: [[section]] }],
  };
  const table: TableBlock = {
    id: "cv.sidebar" + passage,
    kind: "table",
    widths: left ? [width, 7.5, 120] : [120, 7.5, width],
    widthMm: 175,
    decoration: { paddingXMm: 0 },
    rows: [{ cells: left ? [[side], [], []] : [[], [], [side]] }],
  };
  const part = {
    id: "cv",
    page: { heightMm: 297, widthMm: 210, margins: { left: 20, right: 15, bottom: 10 } },
    layout: { mode: "sidebar", side: left ? "left" : "right" },
    blocks: [table],
  } as DocumentPart;
  const flow: Flow = {
    pages: twoPages ? 2 : 1,
    fields: {},
    sidebarBulletPitch: {
      page: twoPages ? 2 : 1,
      heading: "STÄRKEN",
      headingBoxPt: 19.53,
      first: { id: a.id, text: a.runs[0].text, widthPt: 117.71, advancePerPt: 11.943981 },
      second: { id: b.id, text: b.runs[0].text },
      pitchPt: 17.266,
      sideWidthMm: width,
      inkBottomPt: 670,
    },
  };
  return { part, flow, a, b, side, heading };
}

test("preserves native bullets and matches sighted line cadence on both page stories", () => {
  for (const [second, left] of [
    [false, false],
    [false, true],
    [true, true],
  ]) {
    const { part, flow, a, b, heading } = fixture(second, left);
    const saved = structuredClone([a, b, heading]);
    projectMeasuredSidebarBulletPitch(part, flow);
    expect(a.runs[0].style.horizontalScalePct).toBe(95);
    expect(a.afterMm).toBeCloseTo((2.15 * 25.4) / 72, 6);
    expect(a.runs[0].text).toBe(saved[0].runs[0].text);
    expect(a.list).toBe("bullet");
    expect(b).toEqual(saved[1]);
    expect(heading.afterMm - saved[2].afterMm).toBeCloseTo(
      !second && left ? (7.75 * 25.4) / 72 : 0,
      6,
    );
  }
});

test("keeps authored wraps, customised spacing and stale geometry out of this projection", () => {
  for (const reason of [
    "wide capacity",
    "overset",
    "wrong owner",
    "stale text",
    "already fitted",
    "custom gap",
  ]) {
    const { part, flow, a, side } = fixture(true);
    if (reason === "wide capacity") flow.sidebarBulletPitch!.first.advancePerPt = 10;
    if (reason === "overset") flow.sidebarBulletPitch!.inkBottomPt = 795;
    if (reason === "wrong owner") side.id = "cv.sidebar.side-story";
    if (reason === "stale text") flow.sidebarBulletPitch!.first.text = "Alte Zeile";
    if (reason === "already fitted") a.runs[0].style.horizontalScalePct = 97;
    if (reason === "custom gap") a.afterMm = 1;
    const before = structuredClone(part);
    projectMeasuredSidebarBulletPitch(part, flow);
    expect(part).toEqual(before);
  }
});
