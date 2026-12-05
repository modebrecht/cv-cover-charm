import { walkBlocks, type DocumentPart } from "./model";
import { twips } from "./xml";

export type CvDatedRowFootprint = {
  heightMm: number;
  body: { id: string; text: string; lines: number }[];
};

/** Keep the authored footprint if a narrower Word font wraps the editable
 * description to fewer lines. A native minimum may grow normally after edits. */
export function applyMeasuredCvDatedRowFootprints(
  part: DocumentPart,
  packet: { inkBottomMm: number; rows: Record<string, CvDatedRowFootprint> } | undefined,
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
  for (const table of walkBlocks(part.blocks)) {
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
      row.spanContactColumns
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
        (last ? !p.id.endsWith(".description") || ![2, 3].includes(m.lines) : m.lines !== 1)
      )
        return false;
      const line = Math.round(p.exactLineHeightPt * 20);
      height += line * m.lines + twips(p.afterMm);
      added += line * (m.lines - 1);
      return true;
    });
    if (
      !valid ||
      !added ||
      remaining < added ||
      Math.abs(height - twips(proof.heightMm)) > twips(1.8)
    )
      continue;
    row.minimumHeightMm = (height * 25.4) / 1440;
    remaining -= added; // charge the worst case: Word used one line for each field
  }
}
