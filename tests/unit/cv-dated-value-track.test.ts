import { expect, test } from "bun:test";
import {
  projectDatedValueTracks,
  type CvDatedValueTrack,
} from "../../src/lib/docx-next/cv-layout-projection";
import type {
  DocumentPart,
  Paragraph,
  SectionBlock,
  TableBlock,
} from "../../src/lib/docx-next/model";

function fixture(disagree = false) {
  const proof: Record<string, CvDatedValueTrack> = {};
  const tables: TableBlock[] = [];
  const mm = (pt: number) => (pt * 25.4) / 72;
  const p = (id: string, text: string, indent?: number): Paragraph => ({
    kind: "paragraph",
    id,
    role: "body",
    align: "left",
    beforeMm: 0,
    afterMm: 1,
    lineHeight: 1,
    ...(indent ? { indentMm: mm(indent) } : {}),
    runs: [{ id, text, style: { font: "Trebuchet MS", sizePt: 10.5, color: "111111" } }],
  });
  for (let i = 0; i < 4; i += 1) {
    const id = `cv.entry.erfahrung:r${i}`;
    const date = i === 3 ? "September 2026" : "Juni 2026";
    const datePt = i === 3 ? 82.3 : 76.55;
    const fields = ["title", "place", "description"].map((kind) => ({
      id: id + "." + kind,
      text: "Praxiseinsatz am Bach",
    }));
    const r: TableBlock = {
      kind: "table",
      id: id + ".dateRail",
      widths: [1, 1],
      columnWidthsMm: [mm(datePt), null],
      rows: [
        { cells: [[p(id + ".date", date)], fields.map((f) => p(f.id, f.text, 90.7 - datePt))] },
      ],
    };
    tables.push(r);
    proof[id] = { date, offsetPt: i === 3 && disagree ? 82.5 : 81.65, fields };
  }
  const section: SectionBlock = {
    kind: "section",
    id: "cv.section.erfahrung",
    width: "full",
    startPage: 1,
    placement: "main",
    blocks: tables.map((t) => ({ kind: "entry", id: t.id.slice(0, -9), blocks: [t] })),
  };
  const part = {
    id: "cv",
    layout: { mode: "classic" },
    blocks: [section],
    page: { widthMm: 210, heightMm: 297, margins: { left: 20, right: 20 } },
  } as DocumentPart;
  return { part, tables, proof };
}

test("aligns a repeated date/content track without narrowing a long word date", () => {
  const { part, tables, proof } = fixture();
  const old = tables.map((t) => structuredClone(t.columnWidthsMm));
  projectDatedValueTracks(part, proof);
  expect(tables.map((t) => t.columnWidthsMm)).toEqual(old);
  const offsets = tables
    .map((t) => t.rows[0].cells[1][0])
    .map((p) => (p.kind === "paragraph" ? p.indentMm : 0));
  expect(offsets[0]).toBeCloseTo((5.1 * 25.4) / 72, 6);
  expect(offsets[3]).toBeUndefined();
});
test("does not move a group whose measured x positions disagree", () => {
  const { part, proof } = fixture(true);
  const old = structuredClone(part);
  projectDatedValueTracks(part, proof);
  expect(part).toEqual(old);
});

test("keeps the same rounded Word wrap width even with compressed native text", () => {
  const { part, tables, proof } = fixture();
  const before = tables.map((t) =>
    t.rows[0].cells[1].map((p) =>
      p.kind === "paragraph" ? Math.round(((p.indentMm ?? 0) * 1440) / 25.4) : 0,
    ),
  );
  const para = tables[2].rows[0].cells[1][2];
  if (para.kind !== "paragraph") throw Error("Expected a native paragraph");
  para.runs[0].style.horizontalScalePct = 91;
  projectDatedValueTracks(part, proof);
  const after = tables.map((t) =>
    t.rows[0].cells[1].map((p) =>
      p.kind === "paragraph"
        ? Math.round(((p.indentMm ?? 0) * 1440) / 25.4) +
          Math.round(((p.rightIndentMm ?? 0) * 1440) / 25.4)
        : 0,
    ),
  );
  expect(after).toEqual(before);
  expect(para.runs[0].style.horizontalScalePct).toBe(91);
});
