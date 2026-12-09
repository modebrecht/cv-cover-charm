import { expect, test } from "bun:test";
import { fitMeasuredMultilinePractice } from "../../src/lib/docx-next/cv-layout-projection";
import type { CvMultilineReadingTrack } from "../../src/lib/docx-next/cv-two-line-reading.browser";
import type {
  DocBlock,
  DocumentPart,
  Paragraph,
  SectionBlock,
  TableBlock,
} from "../../src/lib/docx-next/model";

function fixture(proofCount: number, unsafe?: "font-window" | "styled" | "width" | "too-narrow") {
  const bodies: Paragraph[] = [];
  const entries: Extract<DocBlock, { kind: "entry" }>[] = [];
  const proof: Record<string, CvMultilineReadingTrack> = {};
  const text =
    "Geplanter und überprüfter Praxiseinsatz mit Aufgaben, Rückmeldungen und einer kurzen Dokumentation. Die Gruppe hat den Ablauf überarbeitet und die Ergebnisse für das nächste Treffen vorbereitet.";
  for (let i = 0; i < 3; i += 1) {
    const id = `cv.entry.erfahrung:work-${i}`;
    const body: Paragraph = {
      id: id + ".description",
      kind: "paragraph",
      role: "body",
      align: "left",
      beforeMm: 0,
      afterMm: 1,
      lineHeight: 1.25,
      exactLineHeightPt: 13.15,
      runs: [
        {
          id,
          text,
          style: {
            font: "Trebuchet MS",
            sizePt: 10.5,
            color: "000000",
            ...(unsafe === "styled" && i === 1 ? { horizontalScalePct: 95 } : {}),
          },
        },
      ],
    };
    const mm = (pt: number) => (pt * 25.4) / 72;
    const rail: TableBlock = {
      id: id + ".dateRail",
      kind: "table",
      widthMm: mm(465),
      widths: [mm(65), mm(400)],
      columnWidthsMm: [mm(65), mm(400)],
      decoration: { paddingXMm: 0, paddingYMm: 0, borderWidthMm: 0 },
      rows: [{ cells: [[], [body]] }],
    };
    entries.push({ id, kind: "entry", blocks: [rail] });
    bodies.push(body);
    if (i < proofCount) {
      proof[body.id] = {
        text,
        lines: 4,
        widthPt: unsafe === "width" && i === 1 ? 375 : 400,
        longestInkPt: 378,
        longestLinePerPt: unsafe === "too-narrow" && i === 1 ? 42 : 41,
        firstWordOverflowPerPt: unsafe === "font-window" && i === 1 ? 42 : 44,
      };
    }
  }
  const section: SectionBlock = {
    id: "cv.section.erfahrung",
    kind: "section",
    placement: "main",
    startPage: 1,
    width: "full",
    blocks: entries,
  };
  const part = {
    id: "cv",
    layout: { mode: "classic" },
    page: { widthMm: 210, heightMm: 297, margins: { left: 20, right: 20 } },
    blocks: [section],
  } as DocumentPart;
  return { part, proof, bodies };
}

test("retains native text and exact pitch while fitting consecutive measured body rows", () => {
  const { part, proof, bodies } = fixture(2);
  const original = structuredClone(bodies);
  fitMeasuredMultilinePractice(part, proof);
  expect(bodies.map((p) => p.runs[0].style.horizontalScalePct)).toEqual([90, 90, undefined]);
  expect(bodies.map((p) => p.runs[0].text)).toEqual(original.map((p) => p.runs[0].text));
  expect(bodies.map((p) => p.exactLineHeightPt)).toEqual(original.map((p) => p.exactLineHeightPt));
  expect(bodies.map((p) => p.runs[0].style.sizePt)).toEqual([10.5, 10.5, 10.5]);
  expect(bodies.every((p) => p.rightIndentMm === undefined)).toBe(true);
});

test("does not retune an isolated row, an incompatible fallback or authored style", () => {
  const samples = [
    fixture(1),
    fixture(2, "font-window"),
    fixture(2, "styled"),
    fixture(2, "width"),
    fixture(2, "too-narrow"),
  ];
  for (const { part, proof } of samples) {
    const old = structuredClone(part);
    fitMeasuredMultilinePractice(part, proof);
    expect(part).toEqual(old);
  }
});
