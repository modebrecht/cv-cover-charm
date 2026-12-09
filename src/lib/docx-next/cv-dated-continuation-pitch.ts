import type { DocBlock, DocumentPart, Paragraph, SectionBlock } from "./model";
import { twips } from "./xml";

export type CvDatedContinuationPitch = {
  stepMm: number;
  rows: { id: string; fields: { id: string; text: string }[] }[];
};

/** Preserve the measured pitch of a complete dated continuation without
 * forcing breaks into the editable content. Only an explicitly split,
 * roomy page and a consistent run of ordinary one-line native rows qualifies. */
export function applyCvDatedContinuationPitch(
  part: DocumentPart,
  blocks: DocBlock[],
  inkBottomMm: number | undefined,
  measured: CvDatedContinuationPitch | undefined,
): void {
  if (
    part.layout.mode !== "classic" ||
    !measured ||
    !Number.isFinite(inkBottomMm) ||
    !inkBottomMm ||
    part.page.heightMm - part.page.margins.bottom - inkBottomMm < 18 ||
    !Number.isFinite(measured.stepMm) ||
    measured.stepMm < 12 ||
    measured.stepMm > 22 ||
    measured.rows.length < 4 ||
    measured.rows.length > 12 ||
    blocks.some((block) => block.kind === "image" || (block.kind === "table" && block.position))
  )
    return;
  const section = blocks.find(
    (block) =>
      block.kind === "section" && /^cv\.section\.erfahrung(?:\.continuation\.2)?$/.test(block.id),
  );
  if (
    section?.kind !== "section" ||
    section.width !== "full" ||
    section.blocks.length !== measured.rows.length
  )
    return;

  const rows = nativeDatedPitch(section, measured);
  if (!rows) return;
  const { tails, differences } = rows;
  if (differences.some((gap) => gap < 0.5 || gap > 1.3)) return;
  if (Math.max(...differences) - Math.min(...differences) > 0.2) return;
  // Writer can already devote a fraction of the measured discrepancy to
  // rounding and sentence flow. Restore only three quarters of the gap.
  const extra = 0.75 * Math.min(...differences);
  if (
    tails.length * extra >
    Math.min(9, (part.page.heightMm - part.page.margins.bottom - inkBottomMm) / 2)
  )
    return;
  for (const tail of tails) tail.afterMm += extra;
}

/** Derive the native pitch from the exact editable paragraph lines and
 * table boundaries. Reject incomplete or transformed rows as a group. */
export function nativeDatedPitch(section: SectionBlock, measured: CvDatedContinuationPitch) {
  if (section.width !== "full" || section.blocks.length !== measured.rows.length) return;
  const tails: Paragraph[] = [];
  const differences: number[] = [];
  for (const [index, entry] of section.blocks.entries()) {
    const proof = measured.rows[index];
    const table = entry.kind === "entry" && entry.blocks.length === 1 ? entry.blocks[0] : undefined;
    if (
      entry.id !== proof.id ||
      table?.kind !== "table" ||
      table.id !== entry.id + ".dateRail" ||
      table.position ||
      table.bodyBoundary ||
      table.firstCellStartParagraph ||
      table.compactReadingBoundaries !== "one-twip" ||
      table.decoration?.paddingYMm ||
      table.rows.length !== 1
    )
      return;
    const row = table.rows[0];
    if (
      row.cells.length !== 2 ||
      row.cells[0].length !== 1 ||
      row.cells[1].length !== 3 ||
      row.cellRowSpans ||
      row.spanContactColumns ||
      row.cellDecorations ||
      row.minimumHeightMm !== undefined
    )
      return;
    const fields = row.cells.flat();
    if (proof.fields.length !== fields.length) return;
    let fieldNo = 0;
    const heights: number[] = [];
    for (const cell of row.cells) {
      let height = 1; // compact native cell ending
      for (const p of cell) {
        const field = proof.fields[fieldNo++];
        if (
          p.kind !== "paragraph" ||
          p.runs.length !== 1 ||
          p.id !== field.id ||
          p.runs[0].text.trim() !== field.text ||
          !field.text ||
          /[\r\n]/.test(field.text) ||
          !Number.isFinite(p.exactLineHeightPt) ||
          !p.exactLineHeightPt ||
          p.exactLineHeightPt < 7 ||
          !Number.isFinite(p.afterMm) ||
          p.afterMm < 0 ||
          p.beforeMm ||
          p.list ||
          p.flowSurface ||
          p.leadingRule ||
          p.bottomRule ||
          p.ruleColor
        )
          return;
        height += Math.round(p.exactLineHeightPt * 20) + twips(p.afterMm);
      }
      heights.push(height);
    }
    const tail = row.cells[1][2];
    if (tail.kind !== "paragraph" || tail.id !== entry.id + ".description") return;
    const nativeTwips = Math.max(...heights) + 1 + twips(table.afterMm ?? 0); // after-table boundary
    const difference = measured.stepMm - (nativeTwips * 25.4) / 1440;
    if (!Number.isFinite(difference)) return;
    tails.push(tail);
    differences.push(difference);
  }
  return { tails, differences };
}
