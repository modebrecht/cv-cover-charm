import type { InteriorTextMetrics } from "./interior-metrics";
import { tableColumnWidths } from "./layouts";
import { walkBlocks, type DocumentPart, type Paragraph } from "./model";

type Flow = NonNullable<InteriorTextMetrics["cvPageFlow"]>;
export type CvSidebarBulletPitch = {
  page: number;
  heading: string;
  headingBoxPt: number;
  first: { id: string; text: string; advancePerPt: number; widthPt: number };
  second: { id: string; text: string };
  pitchPt: number;
  sideWidthMm: number;
  inkBottomPt: number;
};
const ptPerMm = 72 / 25.4;
const textOf = (p: Paragraph) =>
  p.runs
    .map((r) => r.text)
    .join("")
    .normalize("NFKC")
    .trim();

export function projectMeasuredSidebarBulletPitch(part: DocumentPart, flow: Flow) {
  const proof = flow.sidebarBulletPitch;
  if (
    !proof ||
    part.id !== "cv" ||
    part.layout.mode !== "sidebar" ||
    proof.page !== flow.pages ||
    proof.page < 1 ||
    proof.page > 2 ||
    flow.freeReference ||
    ![
      proof.headingBoxPt,
      proof.first.advancePerPt,
      proof.first.widthPt,
      proof.pitchPt,
      proof.sideWidthMm,
      proof.inkBottomPt,
    ].every(Number.isFinite) ||
    proof.first.advancePerPt <= 0 ||
    proof.first.widthPt < 85 ||
    proof.pitchPt < 16 ||
    proof.pitchPt > 19 ||
    proof.sideWidthMm < 44 ||
    proof.sideWidthMm > 54 ||
    (part.page.heightMm - part.page.margins.bottom - 8) * ptPerMm < proof.inkBottomPt
  )
    return;
  const table = part.blocks.find(
    (b) => b.id === (proof.page === 1 ? "cv.sidebar" : "cv.sidebar.continuation"),
  );
  if (
    table?.kind !== "table" ||
    table.position ||
    table.rows.length !== 1 ||
    table.rows[0].cells.length !== 3 ||
    table.rows[0].cellRowSpans ||
    table.rows[0].spanContactColumns
  )
    return;
  const side = part.layout.side === "right" ? 2 : 0;
  const edge = table.rows[0].cellDecorations?.[side],
    outerPad = table.decoration?.paddingXMm ?? 2;
  const doc = part.page;
  const width =
    table.widthMm ?? doc.widthMm - doc.margins.left - doc.margins.right - (table.indentMm ?? 0);
  let track =
    tableColumnWidths(table, width)[side] -
    (edge?.paddingLeftMm ?? edge?.paddingXMm ?? outerPad) -
    (edge?.paddingRightMm ?? edge?.paddingXMm ?? outerPad);
  let lane = table.rows[0].cells[side];
  if (lane.length === 1 && lane[0].kind === "table") {
    const inset = lane[0];
    if (
      inset.id !==
        (proof.page === 1 ? "cv.sidebar.side-story" : "cv.sidebar.side-story.continuation") ||
      inset.position ||
      inset.rows.length !== 1 ||
      inset.rows[0].cells.length !== 1 ||
      inset.rows[0].cellRowSpans
    )
      return;
    const pad = inset.decoration?.paddingXMm ?? 2;
    const cell = inset.rows[0].cellDecorations?.[0];
    track =
      (inset.widthMm ?? track - (inset.indentMm ?? 0)) -
      (cell?.paddingLeftMm ?? cell?.paddingXMm ?? pad) -
      (cell?.paddingRightMm ?? cell?.paddingXMm ?? pad);
    lane = inset.rows[0].cells[0];
  }
  const items = walkBlocks(lane);
  const heading = items.find((b) => b.id === "cv.section.staerken.heading");
  const first = items.find((b) => b.id === proof.first.id);
  const second = items.find((b) => b.id === proof.second.id);
  if (
    heading?.kind !== "paragraph" ||
    first?.kind !== "paragraph" ||
    second?.kind !== "paragraph" ||
    !/^cv\.entry\.staerken:[^\s]+$/u.test(first.id) ||
    !/^cv\.entry\.staerken:[^\s]+$/u.test(second.id) ||
    items.indexOf(first) !== items.indexOf(heading) + 1 ||
    items.indexOf(second) !== items.indexOf(first) + 1 ||
    first.list !== "bullet" ||
    second.list !== "bullet" ||
    first.listGroupId !== second.listGroupId ||
    first.align !== "left" ||
    second.align !== "left" ||
    first.runs.length !== 1 ||
    second.runs.length !== 1 ||
    !first.listIndentMm ||
    first.listIndentMm !== second.listIndentMm ||
    first.afterMm > 0.1 ||
    !first.exactLineHeightPt ||
    first.exactLineHeightPt !== second.exactLineHeightPt ||
    first.exactLineHeightPt < 14 ||
    first.exactLineHeightPt > 16 ||
    textOf(first) !== proof.first.text.normalize("NFKC").trim() ||
    textOf(second) !== proof.second.text.normalize("NFKC").trim() ||
    textOf(heading).toLocaleUpperCase("de-CH") !== proof.heading.toLocaleUpperCase("de-CH")
  )
    return;
  const r = first.runs[0];
  if (
    r.style.bold ||
    r.style.italic ||
    r.style.trackingPt ||
    r.style.horizontalScalePct ||
    /[\t\r\n]/.test(r.text)
  )
    return;
  const capacity =
    (track - first.listIndentMm - (first.indentMm ?? 0) - (first.rightIndentMm ?? 0)) * ptPerMm;
  if (
    !Number.isFinite(capacity) ||
    Math.abs(track - proof.sideWidthMm) > 1.3 ||
    proof.first.widthPt > capacity + 1 ||
    proof.first.widthPt < capacity - 12
  )
    return;
  const advance = (proof.first.advancePerPt * Math.round(r.style.sizePt * 2)) / 2;
  if (advance <= capacity + 1 || advance > capacity * 1.075) return;
  const pct = Math.min(95, Math.floor(((capacity - 0.3) * 100) / advance));
  const afterPt = Math.floor((proof.pitchPt - first.exactLineHeightPt - 0.1) * 20) / 20;
  if (pct < 94 || afterPt < 1.5 || afterPt > 3) return;
  r.style = { ...r.style, horizontalScalePct: pct };
  first.afterMm = afterPt / ptPerMm;
  // A padded coloured heading owns more vertical space than its native
  // exact text line. On the first-page photographed rail the missing pad
  // is not already included in the continuation reading track.
  const headingPadding = proof.headingBoxPt - (heading.exactLineHeightPt ?? proof.headingBoxPt);
  if (proof.page === 1 && part.layout.side === "left" && headingPadding > 6 && headingPadding < 10)
    heading.afterMm += Math.round(headingPadding * 20) / 20 / ptPerMm;
}
