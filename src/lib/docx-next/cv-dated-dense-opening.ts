import type { DocBlock, DocumentPart, Paragraph } from "./model";
import { twips } from "./xml";

export type CvDatedOpeningRhythm = {
  schoolLeadMm: number;
  experienceLeadMm: number;
  rows: { id: string; pitchMm: number; fields: { id: string; text: string; lines: number }[] }[];
};

const millimetres = (value: number) => (value * 25.4) / 1440;

/** A dense opening already split by the measured page plan may lose spacing
 * at both the rubric boundary and each native dated row. Preserve the common
 * part of those measured gaps, not the whole apparent font-dependent deficit. */
export function applyCvDatedOpeningRhythm(
  part: DocumentPart,
  first: DocBlock[],
  inkMm: number | undefined,
  proof: CvDatedOpeningRhythm | undefined,
) {
  if (part.layout.mode !== "classic" || !proof || !inkMm || !Number.isFinite(inkMm)) return;
  const clearance = part.page.heightMm - part.page.margins.bottom - inkMm;
  if (
    clearance < 0.9 ||
    clearance > 8 ||
    first.some((item) => item.kind === "image" || (item.kind === "table" && item.position))
  )
    return;

  const school = first.find((item) => item.id === "cv.section.schule");
  const experience = first.find((item) => item.id === "cv.section.erfahrung");
  if (
    school?.kind !== "section" ||
    experience?.kind !== "section" ||
    school.width !== "full" ||
    experience.width !== "full" ||
    !school.heading ||
    !experience.heading ||
    experience.blocks.length !== proof.rows.length ||
    proof.rows.length < 7 ||
    proof.rows.length > 13 ||
    first.some(
      (item) =>
        item.kind === "section" &&
        !["cv.section.person", school.id, experience.id].includes(item.id),
    )
  )
    return;
  // There may be styled optical padding in a native heading in addition to
  // paragraph-before. Only assign a bounded fraction of the visible Web
  // separation. A normal opening without a separated masthead is unchanged.
  if (
    !Number.isFinite(proof.schoolLeadMm) ||
    proof.schoolLeadMm < 8 ||
    proof.schoolLeadMm > 14 ||
    !Number.isFinite(proof.experienceLeadMm) ||
    proof.experienceLeadMm < 1 ||
    proof.experienceLeadMm > 4
  )
    return;

  const gaps: number[] = [];
  const descriptions: Paragraph[] = [];
  let long = 0;
  for (const [index, entry] of experience.blocks.entries()) {
    const measured = proof.rows[index];
    const table = entry.kind === "entry" && entry.blocks.length === 1 ? entry.blocks[0] : undefined;
    if (
      entry.id !== measured.id ||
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
      row.cellDecorations ||
      row.cellRowSpans ||
      row.spanContactColumns ||
      row.minimumHeightMm !== undefined ||
      measured.fields.length !== 4
    )
      return;
    let fieldIndex = 0;
    const heights: number[] = [];
    for (const cell of row.cells) {
      let height = 1; // trailing paragraph in each one-twip cell
      for (const p of cell) {
        const index = fieldIndex++;
        const field = measured.fields[index];
        if (
          p.kind !== "paragraph" ||
          p.id !== field.id ||
          p.runs.length !== 1 ||
          p.runs[0].text.trim() !== field.text ||
          !field.text ||
          /[\r\n]/.test(field.text) ||
          !p.exactLineHeightPt ||
          !Number.isFinite(p.exactLineHeightPt) ||
          p.exactLineHeightPt < 7 ||
          !Number.isFinite(p.afterMm) ||
          p.afterMm < 0 ||
          p.beforeMm ||
          p.list ||
          p.flowSurface ||
          p.leadingRule ||
          p.bottomRule ||
          p.ruleColor ||
          (index === 3 ? ![1, 2, 3, 4].includes(field.lines) : field.lines !== 1)
        )
          return;
        height += Math.round(p.exactLineHeightPt * 20) * field.lines + twips(p.afterMm);
      }
      heights.push(height);
    }
    const tail = row.cells[1][2];
    if (tail.kind !== "paragraph" || tail.id !== entry.id + ".description") return;
    descriptions.push(tail);
    if (measured.fields[3].lines > 1) long++;
    if (!Number.isFinite(measured.pitchMm) || measured.pitchMm < 12 || measured.pitchMm > 32)
      return;
    const pitch = millimetres(Math.max(...heights) + 1 + twips(table.afterMm ?? 0));
    gaps.push(measured.pitchMm - pitch);
  }
  const low = Math.min(...gaps);
  const high = Math.max(...gaps);
  if (
    !long ||
    long > 3 ||
    descriptions.length - long < 4 ||
    low < 0.8 ||
    high > 1.4 ||
    high - low > 0.24
  )
    return;

  const cadence = 0.75 * low;
  const schoolLead = Math.min(3, Math.max(0, proof.schoolLeadMm - school.heading.beforeMm) / 4);
  const experienceLead = Math.min(
    1.3,
    Math.max(0, proof.experienceLeadMm - experience.heading.beforeMm) / 2,
  );
  // Charge the recovered whitespace against only the measured dated
  // deficit, a discounted part of the separate heading deficit, and the
  // remaining physical clearance. The original trims still own the break.
  const budget =
    clearance +
    0.9 * gaps.reduce((sum, gap) => sum + gap, 0) +
    0.75 * (schoolLead + experienceLead);
  if (descriptions.length * cadence + schoolLead + experienceLead > budget) return;
  school.heading.beforeMm += schoolLead;
  experience.heading.beforeMm += experienceLead;
  for (const p of descriptions) p.afterMm += cadence;
}
