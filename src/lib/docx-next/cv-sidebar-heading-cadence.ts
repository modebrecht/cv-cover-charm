import { walkBlocks, type DocumentPart, type Paragraph } from "./model";

export const CV_SIDEBAR_HEADING_LANES = [
  ["person", "sprachen", "hobbys", "staerken"],
  ["schule", "erfahrung", "referenzen"],
] as const;

export type CvSidebarHeadingCadence = {
  id: string;
  text: string;
  leadingPt: number;
  sourceSizePt: number;
}[][];

/** Preserve the authored compact headings in both real Word font stacks.
 * This opts out of fallback-dependent automatic line boxes; it never changes
 * runs, glyph sizes, paragraphs, page reserves or decorative surfaces. */
export function projectCvSidebarHeadingCadence(
  part: DocumentPart,
  proof: CvSidebarHeadingCadence | undefined,
) {
  if (
    part.id !== "cv" ||
    part.layout.mode !== "sidebar" ||
    part.layout.side !== "left" ||
    !proof ||
    proof.length !== 2
  )
    return;
  const table = part.blocks.find((block) => block.id === "cv.sidebar");
  const row = table?.kind === "table" && table.rows.length === 1 ? table.rows[0] : undefined;
  if (!row || row.cells.length !== 3 || row.cellRowSpans || row.spanContactColumns) return;
  const changes: { paragraph: Paragraph; pitch: number }[] = [];
  for (const [i, keys] of CV_SIDEBAR_HEADING_LANES.entries()) {
    const content = walkBlocks(row.cells[i * 2]);
    const fields = proof[i];
    if (fields.length !== keys.length || content.some((b) => b.kind === "image")) return;
    for (const [j, key] of keys.entries()) {
      const id = `cv.section.${key}.heading`;
      const f = fields[j];
      const paragraph = content.find((b) => b.id === id);
      if (
        !f ||
        f.id !== id ||
        paragraph?.kind !== "paragraph" ||
        paragraph.align !== "left" ||
        paragraph.role !== "heading" ||
        paragraph.list ||
        paragraph.runs.length !== 1 ||
        paragraph.exactLineHeightPt !== undefined ||
        paragraph.minimumLineHeightPt !== undefined ||
        paragraph.beforeMm > 0.25 ||
        paragraph.afterMm < 0.51 ||
        paragraph.afterMm > 0.65 ||
        paragraph.lineHeight < 0.91 ||
        paragraph.lineHeight > 0.96 ||
        !paragraph.rightIndentMm ||
        paragraph.rightIndentMm < 6 ||
        (paragraph.flowSurface && paragraph.flowSurface.paddingYMm)
      )
        return;
      const { text, style } = paragraph.runs[0];
      if (
        text.trim().normalize("NFC") !== f.text.trim().normalize("NFC") ||
        !style.bold ||
        style.italic ||
        style.horizontalScalePct ||
        style.baselineLiftHalfPt ||
        (style.trackingPt ?? 0) < 0.35 ||
        (style.trackingPt ?? 0) > 0.45 ||
        ![f.leadingPt, f.sourceSizePt, style.sizePt].every(Number.isFinite)
      )
        return;
      const size = Math.round(style.sizePt * 2) / 2;
      const ratio = f.leadingPt / f.sourceSizePt;
      if (
        size < 10.5 ||
        size > 11.5 ||
        ratio < 1.05 ||
        ratio > 1.1 ||
        (i === 0
          ? f.sourceSizePt < 10.7 || f.sourceSizePt > 11.5
          : f.sourceSizePt < 11.8 || f.sourceSizePt > 12.7)
      )
        return;
      // In the main column, the following editable date rail owns the
      // remaining inter-row lead. Keep that gap instead of counting it twice.
      const pitch = Math.round((ratio * size - (i ? 0.25 : 0)) * 2) / 2;
      if (pitch < size + 0.5 || pitch > size + 1) return;
      changes.push({ paragraph, pitch });
    }
  }
  for (const { paragraph, pitch } of changes) paragraph.exactLineHeightPt = pitch;
}

export type CvPhotoSidebarNameCadence = {
  name: string;
  school: string;
  namePt: number;
  nameLeadPt: number;
  gapPt: number;
};

/** The photo panel already reserves the long lead to the body. Project the
 * single editable name line without any font-dependent automatic height. */
export function projectPhotoSidebarNameCadence(
  part: DocumentPart,
  proof: CvPhotoSidebarNameCadence | undefined,
) {
  if (
    !proof ||
    part.id !== "cv" ||
    part.layout.mode !== "sidebar" ||
    part.layout.side !== "left" ||
    ![proof.namePt, proof.nameLeadPt, proof.gapPt].every(Number.isFinite) ||
    proof.namePt < 23 ||
    proof.namePt > 27 ||
    proof.gapPt < 90 ||
    proof.gapPt > 115
  )
    return;
  const table = part.blocks.find((block) => block.id === "cv.sidebar");
  const row = table?.kind === "table" && table.rows.length === 1 ? table.rows[0] : undefined;
  if (!row || row.cells.length !== 3 || row.cellRowSpans || row.spanContactColumns) return;
  const main = walkBlocks(row.cells[2]);
  const name = main.find((p) => p.id === "cv.person.name");
  const school = main.find((p) => p.id === "cv.section.schule.heading");
  if (
    name?.kind !== "paragraph" ||
    name.role !== "heading" ||
    name.align !== "left" ||
    name.list ||
    name.flowSurface ||
    name.exactLineHeightPt !== undefined ||
    name.minimumLineHeightPt !== undefined ||
    name.beforeMm > 0.1 ||
    name.lineHeight < 0.82 ||
    name.lineHeight > 0.89 ||
    name.runs.length < 1 ||
    name.runs.length > 3 ||
    name.runs
      .map((r) => r.text)
      .join("")
      .trim()
      .normalize("NFC") !== proof.name.trim().normalize("NFC") ||
    school?.kind !== "paragraph" ||
    !school.exactLineHeightPt ||
    school.exactLineHeightPt > 11 ||
    school.runs
      .map((r) => (r.style.allCaps ? r.text.toLocaleUpperCase("de-CH") : r.text))
      .join("")
      .trim()
      .toLocaleUpperCase("de-CH") !== proof.school.trim().toLocaleUpperCase("de-CH") ||
    main.indexOf(name) >= main.indexOf(school) ||
    main.slice(main.indexOf(name) + 1, main.indexOf(school)).some((b) => b.kind === "paragraph")
  )
    return;
  const size = Math.round(name.runs[0].style.sizePt * 2) / 2;
  if (
    Math.abs(size - proof.namePt) > 0.35 ||
    !name.runs.every(
      ({ style }) =>
        style.bold &&
        !style.italic &&
        !style.horizontalScalePct &&
        !style.baselineLiftHalfPt &&
        Math.abs(style.sizePt - size) < 0.26,
    )
  )
    return;
  if (Math.abs((name.afterMm * 72) / 25.4 - proof.gapPt) > 0.65) return;
  const measured = (proof.nameLeadPt * size) / proof.namePt;
  const pitch = Math.round(measured * 2) / 2;
  if (pitch < size - 0.75 || pitch > size) return;
  name.exactLineHeightPt = pitch;
  // Preserve its lead to the body in native twips. A quarter-point reserve
  // accounts for the boundary between the two editable paragraph boxes.
  name.afterMm = (Math.round((proof.gapPt + 0.25) * 20) * 25.4) / 1440;
}

export const CV_RIGHT_PHOTO_RUBRICS = ["person", "sprachen", "staerken"] as const;

/** A one-page right photo panel owns its distinct compact rubric cadence.
 * Do not apply that first-sheet cadence to a continuous or left-side story. */
export function projectRightPhotoRubricCadence(
  part: DocumentPart,
  proof: CvSidebarHeadingCadence[number] | undefined,
) {
  if (
    !proof ||
    proof.length !== CV_RIGHT_PHOTO_RUBRICS.length ||
    part.id !== "cv" ||
    part.layout.mode !== "sidebar" ||
    part.layout.side !== "right"
  )
    return;
  const raw = part.blocks.find((block) => block.id === "cv.sidebar");
  const row = raw?.kind === "table" && raw.rows.length === 1 ? raw.rows[0] : undefined;
  if (!row || row.cells.length !== 3 || row.cellRowSpans || row.spanContactColumns) return;
  const panel = walkBlocks(row.cells[2]);
  const next: { p: Paragraph; pitch: number }[] = [];
  for (const [index, role] of CV_RIGHT_PHOTO_RUBRICS.entries()) {
    const field = proof[index];
    const id = `cv.section.${role}.heading`;
    const p = panel.find((b) => b.id === id);
    if (
      p?.kind !== "paragraph" ||
      p.role !== "heading" ||
      p.align !== "left" ||
      p.list ||
      p.runs.length !== 1 ||
      p.exactLineHeightPt !== undefined ||
      p.minimumLineHeightPt !== undefined ||
      p.beforeMm > 0.15 ||
      p.afterMm < 0.5 ||
      p.afterMm > 0.68 ||
      p.lineHeight < 0.92 ||
      p.lineHeight > 1.02 ||
      (p.flowSurface && p.flowSurface.paddingYMm) ||
      field.id !== id ||
      ![field.leadingPt, field.sourceSizePt].every(Number.isFinite)
    )
      return;
    const run = p.runs[0];
    if (
      !run.style.bold ||
      run.style.italic ||
      run.style.horizontalScalePct ||
      run.style.baselineLiftHalfPt ||
      run.text.trim().toLocaleUpperCase("de-CH") !== field.text.trim().toLocaleUpperCase("de-CH")
    )
      return;
    const size = Math.round(run.style.sizePt * 2) / 2;
    const ratio = field.leadingPt / field.sourceSizePt;
    if (
      size !== 11 ||
      field.sourceSizePt < 10.8 ||
      field.sourceSizePt > 11.3 ||
      ratio < 1.05 ||
      ratio > 1.14
    )
      return;
    const pitch = Math.ceil(ratio * size * 2) / 2;
    if (pitch < 12 || pitch > 12.5) return;
    next.push({ p, pitch });
  }
  if (new Set(next.map((v) => v.pitch)).size !== 1) return;
  for (const { p, pitch } of next) p.exactLineHeightPt = pitch;
}
