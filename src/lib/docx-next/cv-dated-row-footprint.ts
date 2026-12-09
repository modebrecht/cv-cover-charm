import { walkBlocks, type DocumentPart, type Paragraph, type TableBlock } from "./model";
import { twips } from "./xml";

export type CvDatedRowFootprint = {
  heightMm: number;
  preserveDenseFootprint?: true;
  /** Measured advance of a two-line Web description for native line verification. */
  oneLineNative?: { advancePerPt: number; widthMm: number };
  body: { id: string; text: string; lines: number }[];
};

type FootprintPacket = { inkBottomMm: number; rows: Record<string, CvDatedRowFootprint> };
type NativeFootprint = { table: TableBlock; height: number; added: number };

/** Keep the authored footprint if a narrower Word font wraps the editable
 * description to fewer lines. A native minimum may grow normally after edits. */
export function applyMeasuredCvDatedRowFootprints(
  part: DocumentPart,
  packet: FootprintPacket | undefined,
  compactReserveMm?: number,
): void {
  if (
    part.id !== "cv" ||
    part.layout.mode !== "classic" ||
    !packet ||
    !Number.isFinite(packet.inkBottomMm) ||
    packet.inkBottomMm <= 0
  )
    return;
  let remaining = twips(part.page.heightMm - part.page.margins.bottom - packet.inkBottomMm - 2);
  const tight = compactReserveMm !== undefined;
  const blocks = walkBlocks(part.blocks);
  const affected: NativeFootprint[] = [];
  const denseRows: NativeFootprint[] = [];
  const proofCount = Object.values(packet.rows).filter((row) => row.preserveDenseFootprint).length;
  const pageRoomMm = part.page.heightMm - part.page.margins.bottom - packet.inkBottomMm;
  const allowDense =
    tight && proofCount === 1 && pageRoomMm >= -0.5 && pageRoomMm <= 12 &&
    Number.isFinite(compactReserveMm) && (compactReserveMm ?? 0) >= 6;
  if (
    tight &&
    ((remaining < twips(2) && !allowDense) ||
      blocks.some(
        (block) =>
          block.kind === "image" ||
          (block.kind === "table" && !!block.position) ||
          block.kind === "page-break",
      ))
  )
    return;
  for (const table of blocks) {
    if (
      table.kind !== "table" ||
      table.position ||
      table.bodyBoundary ||
      table.firstCellStartParagraph ||
      table.compactReadingBoundaries !== "one-twip" ||
      !/^cv\.entry\.(schule|erfahrung):.+\.dateRail$/.test(table.id) ||
      table.rows.length !== 1 ||
      table.decoration?.paddingYMm
    )
      continue;
    const proof = packet.rows[table.id.slice(0, -".dateRail".length)];
    const row = table.rows[0];
    const body = row.cells[1];
    if (
      !proof ||
      !Number.isFinite(proof.heightMm) ||
      proof.heightMm <= 0 ||
      proof.heightMm > 40 ||
      row.minimumHeightMm !== undefined ||
      row.cells.length !== 2 ||
      !body?.length ||
      body.length !== proof.body.length ||
      row.cellDecorations ||
      row.cellRowSpans ||
      row.spanContactColumns ||
      tight !== Boolean(proof.oneLineNative || (allowDense && proof.preserveDenseFootprint)) ||
      (tight && !proof.preserveDenseFootprint && remaining < twips(2))
    )
      continue;
    let height = 1,
      added = 0; // the existing one-twip empty cell ending
    const valid = body.every((p, i) => {
      const m = proof.body[i];
      const last = i === body.length - 1;
      if (
        p.kind !== "paragraph" ||
        p.id !== m.id ||
        p.runs.length !== 1 ||
        p.runs[0].text.trim() !== m.text ||
        !m.text ||
        /[\r\n]/.test(m.text) ||
        p.beforeMm ||
        p.list ||
        p.flowSurface ||
        p.bottomRule ||
        p.leadingRule ||
        p.ruleColor ||
        !Number.isFinite(p.exactLineHeightPt) ||
        !p.exactLineHeightPt ||
        p.exactLineHeightPt < 7 ||
        !Number.isFinite(p.afterMm) ||
        p.afterMm < 0 ||
        (last ? !p.id.endsWith(".description") || !(proof.preserveDenseFootprint ? [4] : [2, 3]).includes(m.lines) : m.lines !== 1)
      )
        return false;
      const line = Math.round(p.exactLineHeightPt * 20);
      height += line * m.lines + twips(p.afterMm);
      added += line * (m.lines - 1);
      return true;
    });
    if (!valid || !added || Math.abs(height - twips(proof.heightMm)) > twips(1.8)) continue;
    if (tight && proof.preserveDenseFootprint) {
      denseRows.push({ table, height: twips(proof.heightMm),
        added: Math.max(0, twips(proof.heightMm) - height) });
    } else if (tight) {
      const p = body.at(-1) as Paragraph;
      const run = p.runs[0];
      const railWidth = table.columnWidthsMm?.[0];
      if (!railWidth || !proof.oneLineNative || run.style.trackingPt || run.style.bold) continue;
      const outerWidth =
        table.widthMm ?? part.page.widthMm - part.page.margins.left - part.page.margins.right;
      const nativeWidth =
        outerWidth -
        railWidth -
        (table.indentMm ?? 0) -
        (p.indentMm ?? 0) -
        (p.rightIndentMm ?? 0) -
        2 * (table.decoration?.paddingXMm ?? 0);
      const width = Math.min(nativeWidth, proof.oneLineNative.widthMm);
      const sizePt = Math.round(run.style.sizePt * 2) / 2;
      const scale = (run.style.horizontalScalePct ?? 100) / 100;
      const advanceMm = (proof.oneLineNative.advancePerPt * sizePt * scale * 25.4) / 72;
      // A near-fit in the common fallback can fit on one line in the
      // requested Word face. The only change is a floor equal to the
      // proven two-line Web footprint; a real two-line row still flows.
      if (!(advanceMm > 0 && advanceMm <= width * 1.065)) continue;
      // This footprint is already reserved on the Web sheet. Charge only
      // any amount above its measured row instead of charging the line twice.
      affected.push({ table, height, added: Math.max(0, height - twips(proof.heightMm)) });
    } else if (remaining >= added) {
      row.minimumHeightMm = (height * 25.4) / 1440;
      remaining -= added;
    }
  }
  if (!tight || (!affected.length && !denseRows.length) || affected.length > 2) return;
  const headings = blocks.filter(
    (block): block is Paragraph =>
      block.kind === "paragraph" &&
      /^cv\.section\..+\.heading$/.test(block.id) &&
      !block.flowSurface?.paddingYMm,
  );
  const descriptions = blocks.filter(
    (block): block is Paragraph =>
      block.kind === "paragraph" &&
      /^cv\.entry\.(schule|erfahrung|custom:).+\.description$/.test(block.id),
  );
  if (denseRows.length === 1 && headings.length >= 4 && headings.length <= 8 &&
      descriptions.length >= 8 && descriptions.length <= 12) {
    // Reuse only the reserve removed from this measured page. A minimum
    // preserves its footprint without forcing a break inside editable text.
    const lead = 1.5, tail = 0.52;
    const dense = denseRows[0];
    const tailCount = descriptions.filter((p) => !p.id.startsWith("cv.entry.custom:")).length;
    const cost = headings.length * twips(lead) + tailCount * twips(tail) + dense.added;
    if (cost <= twips((compactReserveMm ?? 0) + Math.max(0, pageRoomMm - 1))) {
      dense.table.rows[0].minimumHeightMm = ((dense.height + twips(tail)) * 25.4) / 1440;
      for (const p of headings) p.beforeMm += lead;
      for (const p of descriptions) if (!p.id.startsWith("cv.entry.custom:")) p.afterMm += tail;
      return;
    }
  }
  if (!affected.length) return;
  const lead = 1;
  const tail = 0.38;
  const cost =
    affected.reduce((total, row) => total + row.added, 0) +
    headings.length * twips(lead) +
    descriptions.length * twips(tail);
  // The compact pass already removed native whitespace from this
  // actual page. Reuse only its measured-out allowance plus spare space.
  if (cost > remaining + twips(compactReserveMm ?? 0)) return;
  for (const { table, height } of affected) table.rows[0].minimumHeightMm = (height * 25.4) / 1440;
  for (const p of headings) p.beforeMm += lead;
  for (const p of descriptions) p.afterMm += tail;
}
