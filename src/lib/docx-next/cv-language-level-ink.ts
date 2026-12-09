import { cvPinnedRegularWordAdvance } from "./cv-regular-advance";
import { tableColumnWidths } from "./layouts";
import { walkBlocks, type DocumentPart, type Paragraph } from "./model";

export type CvLanguageLevelProof = { id: string; text: string; widthPt: number };

/** Fit proven single-line language levels in ordinary full-width two-cell
 * rows. Labels, table widths, fonts, paragraph heights and page ownership
 * stay unchanged. Do not widen a line or use a fallback-only correction. */
export function projectLanguageLevelInk(part: DocumentPart, evidence: CvLanguageLevelProof[] | undefined) {
  if (part.id !== "cv" || part.layout.mode !== "classic" || !evidence?.length) return;
  const lookup = new Map(evidence.map((p) => [p.id, p]));
  if (lookup.size !== evidence.length) return;
  const contentMm = part.page.widthMm - part.page.margins.left - part.page.margins.right;
  for (const section of part.blocks) {
    if (section.kind !== "section" || section.id !== "cv.section.sprachen" ||
      section.width !== "full" || section.contentIndentMm) continue;
    const rows = walkBlocks(section.blocks).filter((x) => x.kind === "table");
    const edits: { level: Paragraph; pct: number }[] = [];
    for (const row of rows) {
      if (row.kind !== "table" || !/^cv\.entry\.sprachen:.+\.languageRow$/.test(row.id) ||
        row.position || row.indentMm || row.rows.length !== 1 ||
        row.rows[0].cells.length !== 2 || row.rows[0].cellRowSpans || row.rows[0].cellDecorations ||
        row.rows[0].spanContactColumns || !row.columnWidthsMm || row.widths.length !== 2 ||
        (row.widthMm !== undefined && Math.abs(row.widthMm - contentMm) > .4)) break;
      const [label, level] = row.rows[0].cells.map((c) => c.length === 1 ? c[0] : undefined);
      if (label?.kind !== "paragraph" || level?.kind !== "paragraph" ||
        level.runs.length !== 1 || level.align !== "left" || level.list || !level.exactLineHeightPt ||
        level.flowSurface || level.fieldControls || level.controlPlacement ||
        level.id !== row.id.replace(/\.languageRow$/, ".level") ||
        label.id !== row.id.replace(/\.languageRow$/, ".name")) break;
      const run = level.runs[0], s = run.style, m = lookup.get(level.id);
      if (!m || m.text !== run.text.trim() || !Number.isFinite(m.widthPt) || m.widthPt < 30 ||
        s.bold || s.italic || s.allCaps || s.horizontalScalePct !== undefined || s.trackingPt ||
        s.baselineLiftHalfPt || /[\r\n\t]/.test(run.text) || !/^(Arial|Trebuchet MS)$/.test(s.font)) continue;
      const a = cvPinnedRegularWordAdvance(run.text);
      const size = Math.round(s.sizePt * 2) / 2;
      const [, levelMm] = tableColumnWidths(row, row.widthMm ?? contentMm);
      const trackPt = (levelMm - (row.decoration?.paddingXMm ?? 0) * 2 -
        (level.indentMm ?? 0) - (level.rightIndentMm ?? 0)) * 72 / 25.4;
      if (!a || size < 8 || size > 13 || a.some((w) => w.full * size > trackPt - 16)) continue;
      const [native, fallback] = a.map((w) => w.prefix * size);
      const preferred = m.widthPt / native, reserve = m.widthPt / fallback;
      if (preferred < .87 || preferred > .98 || reserve < .80 || reserve > .98) continue;
      const combined = m.widthPt / (.65 * native + .35 * fallback);
      const pct = Math.max(90, Math.round(combined * 100));
      if (pct <= 98) edits.push({ level, pct });
    }
    for (const {level, pct} of edits) {
      const run = level.runs[0];
      run.style = { ...run.style, horizontalScalePct: pct };
    }
  }
}
