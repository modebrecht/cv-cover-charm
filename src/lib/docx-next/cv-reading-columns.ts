import { cvSectionLayout, cvSectionOrder, type CvData } from "@/components/cv/types";
import { CV_LAYOUT_GUTTER_MM, groupCvLayoutSections } from "@/lib/cv-layout-plan";
import { cvFlowColumns } from "@/lib/cv-flow-columns";
import type { InteriorTextMetrics } from "./interior-metrics";
import { tableColumnWidths } from "./layouts";
import { parallelFlowTable } from "./parallel-flow";
import { walkBlocks, type DocBlock, type DocumentPart, type SectionBlock } from "./model";

/** Lower the saved compact sections to native cells using the Web column capture when supplied. */
export function composeCvReadingColumns(
  part: DocumentPart,
  data: CvData,
  measuredGroups?: InteriorTextMetrics["cvMasonryColumns"],
) {
  const layouts = new Map(
    cvSectionOrder(data).map((key) => [`cv.section.${key}`, cvSectionLayout(data, key)]),
  );
  const width = part.page.widthMm - part.page.margins.left - part.page.margins.right;
  const gap = CV_LAYOUT_GUTTER_MM;
  const trackWidth = (width - gap) / 2;
  const result: DocBlock[] = [];
  const layoutGroups = groupCvLayoutSections(part.blocks, (block) =>
    block.kind === "section"
      ? {
          width: block.width,
          page: block.startPage,
          packing: layouts.get(block.id)?.packing ?? "rows",
        }
      : { width: "full", page: 1, packing: "rows" },
  );
  for (const group of layoutGroups) {
    const [first] = group.sections;
    if (group.kind === "full" || first.kind !== "section") {
      result.push(first);
      continue;
    }
    const masonry = group.kind === "masonry";
    const items = group.sections.filter((block): block is SectionBlock => block.kind === "section");
    let columns = [items.slice(0, 1), items.slice(1)];
    if (masonry && items.length > 1) {
      if (measuredGroups) {
        const sections = new Map(items.map((section) => [section.id, section]));
        const measured = measuredGroups.find((group) => {
          const ids = group.flat();
          return (
            ids.length === sections.size &&
            new Set(ids).size === sections.size &&
            ids.every((id) => sections.has(id))
          );
        });
        if (!measured)
          throw Error(
            "DOCX Next: Gemessene Masonry-Spalten stimmen nicht mit den Rubriken überein.",
          );
        columns = measured.map((column) => column.map((id) => sections.get(id)!));
      } else {
        columns = cvFlowColumns(
          items,
          (section) =>
            (section.heading ? 1 : 0) + section.blocks.filter((b) => b.kind !== "rule").length,
        );
      }
    }
    const tracks = columns.map((sections) => ({
      weight: 1,
      blocks: sections.map((section) => {
        const copy = { ...section, width: "full" as const, startPage: 1 as const };
        for (const block of walkBlocks([copy]))
          if (block.kind === "paragraph" && block.flowSurface) {
            block.flowSurface.rowWidthMm = trackWidth - (block.indentMm ?? 0);
            if (block.flowSurface.widthMm > block.flowSurface.rowWidthMm + 0.001)
              throw Error(
                `DOCX Next: Rubrik überschreitet die gespeicherte Spaltenbreite (${block.id}).`,
              );
          }
        return copy;
      }),
    }));
    const id = `cv.reading-columns:${items.map((s) => s.id).join("|")}`;
    const table = parallelFlowTable({ kind: "parallel-flow", id, gapMm: gap, tracks }, width);
    result.push({ kind: "group", id: `${id}.flow`, startPage: first.startPage, blocks: [table] });
  }
  part.blocks = result;
}

type CvLanguageTrackField = { id: string; text: string; advancePerPt: number };
export type CvMasonryLanguageTrack = {
  offsetPt: number;
  rows: { name: CvLanguageTrackField; level: CvLanguageTrackField }[];
};

/** Project the visible level start inside an already accepted Masonry track.
 * Shorten the bold language-label rail only when every existing single-line
 * label and level still has breathing room in each native font stack. */
export function projectMasonryLanguageTrack(
  part: DocumentPart,
  proof: CvMasonryLanguageTrack | undefined,
) {
  if (!proof || part.id !== "cv" || part.layout.mode !== "classic" ||
    proof.rows.length < 3 || proof.rows.length > 6 ||
    !Number.isFinite(proof.offsetPt) || proof.offsetPt < 60 || proof.offsetPt > 75) return;
  const grouped = part.blocks.filter((b) => b.kind === "group" && b.startPage === 1 &&
    b.id.startsWith("cv.reading-columns:") && b.id.includes("cv.section.sprachen"));
  if (grouped.length !== 1 || grouped[0].kind !== "group") return;
  const outer = grouped[0].blocks.length === 1 ? grouped[0].blocks[0] : undefined;
  if (outer?.kind !== "table" || outer.position || outer.rows.length !== 1 ||
    outer.rows[0].cells.length !== 3 || outer.rows[0].cellRowSpans ||
    outer.rows[0].spanContactColumns) return;
  const width = part.page.widthMm - part.page.margins.left - part.page.margins.right;
  const lanes = tableColumnWidths(outer, width);
  const candidates = outer.rows[0].cells.flatMap((blocks, i) => blocks
    .filter((b): b is SectionBlock => b.kind === "section" && b.id === "cv.section.sprachen")
    .map((section) => ({ section, laneMm: lanes[i], decoration: outer.rows[0].cellDecorations?.[i] })));
  if (candidates.length !== 1) return;
  const { section, laneMm, decoration } = candidates[0];
  if (!Number.isFinite(laneMm) || laneMm < 72 || laneMm > 91 || section.contentIndentMm ||
    decoration && (decoration.paddingXMm || decoration.paddingLeftMm || decoration.paddingRightMm) ||
    section.blocks.length !== proof.rows.length) return;

  const normalize = (text: string) => text.trim().normalize("NFC");
  const changes: { row: Extract<DocBlock, { kind: "table" }>; targetPt: number; minimumPt: number; oldLabelMm: number }[] = [];
  for (const [index, entry] of section.blocks.entries()) {
    const expected = proof.rows[index];
    const row = entry.kind === "entry" && entry.blocks.length === 1 ? entry.blocks[0] : undefined;
    if (row?.kind !== "table" || row.position || row.indentMm || row.rows.length !== 1 ||
      row.id !== entry.id + ".languageRow" || row.rows[0].cellDecorations ||
      row.rows[0].cellRowSpans || row.rows[0].spanContactColumns ||
      row.rows[0].cells.length !== 2 || row.decoration?.paddingXMm ||
      row.widths.length !== 2 || !row.columnWidthsMm ||
      row.widthMm !== undefined && Math.abs(row.widthMm - laneMm) > 0.3) return;
    const [label, level] = row.rows[0].cells.map((cell) => cell.length === 1 ? cell[0] : undefined);
    if (label?.kind !== "paragraph" || level?.kind !== "paragraph" || label.indentMm ||
      !level.indentMm || level.indentMm < 3.5 || level.indentMm > 5.5) return;
    const targetPt = Math.round((proof.offsetPt - level.indentMm * 72 / 25.4) * 20) / 20;
    const targetMm = targetPt * 25.4 / 72;
    const [oldLabelMm, oldLevelMm] = tableColumnWidths(row, row.widthMm ?? laneMm);
    if (!Number.isFinite(oldLabelMm) || !Number.isFinite(oldLevelMm) ||
      oldLabelMm - targetMm < 3 || oldLabelMm - targetMm > 5.5 || targetMm < 18) return;
    const content = [label, level];
    const fields = [expected.name, expected.level];
    const levelCapacityPt = (oldLevelMm - level.indentMm) * 72 / 25.4;
    let minimumPt = 0;
    for (const [j, p] of content.entries()) {
      const m = fields[j], run = p.runs[0];
      if (p.id !== m.id || p.align !== "left" || p.flowSurface || p.list || p.rightIndentMm ||
        p.runs.length !== 1 || !run || normalize(run.text) !== normalize(m.text) ||
        Boolean(run.style.bold) !== (j === 0) || run.style.italic || run.style.trackingPt ||
        run.style.horizontalScalePct || run.style.allCaps || !Number.isFinite(m.advancePerPt) ||
        m.advancePerPt <= 0) return;
      const needPt = m.advancePerPt * Math.round(run.style.sizePt * 2) / 2 + 1.4;
      if (j === 0) minimumPt = needPt;
      else if (needPt > levelCapacityPt) return;
    }
    changes.push({ row, targetPt, minimumPt, oldLabelMm });
  }
  const target = Math.max(...changes.map((c) => c.targetPt));
  if (target - Math.min(...changes.map((c) => c.targetPt)) > 0.05) return;
  const safe = Math.ceil(Math.max(target, ...changes.map((c) => c.minimumPt)) * 20) / 20;
  const widthMm = safe * 25.4 / 72;
  // The longest label can claim shared space. Never shrink it or let a
  // short name move its level farther left than its neighbours.
  if (safe - target > 7 || changes.some((c) => c.oldLabelMm - widthMm < 1.5)) return;
  for (const { row } of changes) row.columnWidthsMm = [widthMm, null];
}

/** Existing half-width language rows can reserve a gutter twice. Transfer
 * an equal number of twips from leading to trailing indent; this shifts
 * only the level text, even if either font uses the full available measure. */
export function projectMasonryLanguageInset(
  part: DocumentPart,
  flow: NonNullable<InteriorTextMetrics["cvPageFlow"]>,
  allowWiderGutter = false,
  allowPair = false,
  allowCompactTrack = false,
) {
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.pages !== 1 ||
    flow.freeReference || !flow.measuredBaselines?.length) return;
  const groups = part.blocks.filter((b) => b.kind === "group" && b.startPage === 1 &&
    b.id.startsWith("cv.reading-columns:") && b.id.includes("cv.section.sprachen"));
  const group = groups[0];
  if (groups.length !== 1 || group.kind !== "group" || group.blocks.length !== 1) return;
  const outer = group.blocks[0];
  if (outer.kind !== "table" || outer.position || outer.rows.length !== 1 ||
    outer.rows[0].cells.length !== 3 || outer.rows[0].cellRowSpans ||
    outer.rows[0].spanContactColumns) return;
  const available = part.page.widthMm - part.page.margins.left - part.page.margins.right;
  const lanes = tableColumnWidths(outer, available);
  const owners = outer.rows[0].cells.flatMap((blocks, lane) => walkBlocks(blocks)
    .filter((b): b is SectionBlock => b.kind === "section" && b.id === "cv.section.sprachen")
    .map((b) => ({ b, lane })));
  if (owners.length !== 1) return;
  const { b, lane } = owners[0], laneMm = lanes[lane];
  const source = new Map(flow.measuredBaselines.map((f) => [f.id, f]));
  if (!Number.isFinite(laneMm) || laneMm < 74 || laneMm > 90 || b.contentIndentMm ||
    source.size !== flow.measuredBaselines.length) return;
  const mmToTwips = (mm: number) => Math.round(mm * 1440 / 25.4);
  const norm = (s: string) => s.trim().normalize("NFC");
  const rows = walkBlocks(b.blocks).filter((r) => r.kind === "table" &&
    /^cv\.entry\.sprachen:.+\.languageRow$/.test(r.id));
  const pair = allowPair && rows.length === 2;
  if ((!pair && rows.length < 3) || rows.length > 6) return;
  const ops: {
    row: Extract<DocBlock,{ kind: "table" }>;
    level: Extract<DocBlock,{ kind: "paragraph" }>;
    label: Extract<DocBlock,{ kind: "paragraph" }>;
    inset: number; shift: number; target: number; labelPt: number; labelNeedPt: number;
    compactTrack: boolean; labelDelay: number;
  }[] = [];
  for (const row of rows) {
    if (row.kind !== "table" || row.position || row.indentMm || row.rows.length !== 1 ||
      row.rows[0].cells.length !== 2 || row.rows[0].cellDecorations ||
      row.rows[0].spanContactColumns || row.rows[0].cellRowSpans || row.decoration?.paddingXMm ||
      row.widths.length !== 2 || !row.columnWidthsMm ||
      (row.widthMm !== undefined && Math.abs(row.widthMm - laneMm) > 0.4)) return;
    const [label, level] = row.rows[0].cells.map((c) => c.length === 1 ? c[0] : undefined);
    if (label?.kind !== "paragraph" || level?.kind !== "paragraph" || label.indentMm ||
      label.rightIndentMm || level.rightIndentMm || label.list || level.list ||
      label.flowSurface || level.flowSurface || label.align !== "left" || level.align !== "left" ||
      label.runs.length !== 1 || level.runs.length !== 1 || !level.indentMm) return;
    const authoredLabel = source.get(label.id), authoredLevel = source.get(level.id);
    if (!authoredLabel || !authoredLevel || authoredLabel.lines !== 1 || authoredLevel.lines !== 1 ||
      norm(label.runs[0].text) !== norm(authoredLabel.text) ||
      norm(level.runs[0].text) !== norm(authoredLevel.text)) return;
    if (typeof authoredLabel.xPt !== "number" || typeof authoredLevel.xPt !== "number") return;
    const offsetPt = authoredLevel.xPt - authoredLabel.xPt;
    const [labelMm] = tableColumnWidths(row, row.widthMm ?? laneMm);
    const inset = mmToTwips(level.indentMm);
    const target = Math.round(offsetPt * 20);
    const shift = mmToTwips(labelMm) + inset - target;
    const baselineOffset = authoredLevel.baselinePt - authoredLabel.baselinePt;
    const compactTrack = allowCompactTrack && !pair && inset >= 280 && inset <= 286 &&
      offsetPt >= 70.2 && offsetPt <= 70.8 && shift >= 117 && shift <= 135 &&
      labelMm * 72 / 25.4 >= 61.5 && labelMm * 72 / 25.4 <= 64 && inset - shift >= 125;
    let labelDelay = 0;
    if (Math.abs(baselineOffset) > 0.25) {
      if (!compactTrack || baselineOffset < -.95 || baselineOffset > -.55 ||
          label.beforeMm || level.beforeMm || !label.exactLineHeightPt || !level.exactLineHeightPt ||
          Math.abs(label.exactLineHeightPt-level.exactLineHeightPt) > .25 ||
          mmToTwips(label.afterMm) < 25) return;
      labelDelay = Math.min(12, Math.round(-baselineOffset*20));
    }
    if (!Number.isFinite(shift) || (!compactTrack && (offsetPt < 62 || offsetPt > 66 ||
      inset < 230 || inset > (pair ? 286 : 280) || shift < 165 ||
      shift > (pair ? 385 : allowWiderGutter ? 365 : 225)))) return;
    const measuredLabel = flow.masonryLanguageTrack?.rows.find((m) => m.name.id === label.id)?.name;
    const labelNeedPt = measuredLabel && norm(measuredLabel.text) === norm(label.runs[0].text) &&
      label.runs[0].style.bold && !label.runs[0].style.italic && !label.runs[0].style.horizontalScalePct &&
      !label.runs[0].style.trackingPt
      ? measuredLabel.advancePerPt * (Math.round(label.runs[0].style.sizePt * 2) / 2) + 1.4
      : Number.POSITIVE_INFINITY;
    ops.push({ row, label, level, inset, shift, target, labelPt: mmToTwips(labelMm) / 20,
      labelNeedPt, compactTrack, labelDelay });
  }
  if (ops.some(({target, shift}) => Math.abs(target - ops[0].target) > 2 ||
    Math.abs(shift - ops[0].shift) > 1)) return;
  if (ops.every(({compactTrack,labelDelay}) => compactTrack && labelDelay === ops[0].labelDelay)) {
    for (const {label,level,inset,shift,labelDelay} of ops) {
      level.indentMm = (inset-shift) * 25.4 / 1440;
      level.rightIndentMm = shift * 25.4 / 1440;
      if (labelDelay > 0) {
        label.beforeMm = labelDelay * 25.4 / 1440;
        label.afterMm = (mmToTwips(label.afterMm)-labelDelay) * 25.4 / 1440;
      }
    }
    return;
  }
  if (pair && ops.every(({inset,shift,labelPt,labelNeedPt}) => {
    const reduction = shift - (inset - 10);
    return inset >= 275 && shift >= 355 && reduction >= 65 && reduction <= 112 &&
      labelPt >= 66 && labelPt <= 74 && Number.isFinite(labelNeedPt) &&
      labelNeedPt > 0 && labelNeedPt <= labelPt - reduction / 20;
  })) {
    for (const {row,level,inset,shift,labelPt} of ops) {
      const reduction = shift - (inset - 10);
      row.columnWidthsMm = [(labelPt * 20 - reduction) * 25.4 / 1440, null];
      level.indentMm = 10 * 25.4 / 1440;
      level.rightIndentMm = shift * 25.4 / 1440;
    }
    return;
  }
  if (pair) return;
  const wide = allowWiderGutter && ops[0].shift >= 330 &&
    ops.every(({inset, shift, labelPt, labelNeedPt}) =>
      inset === 255 && shift >= 330 && labelPt >= 67.5 && labelPt <= 71 &&
      Number.isFinite(labelNeedPt) && labelNeedPt > 0 && labelNeedPt <= labelPt - 3.25);
  if (wide) {
    // Borrow 3.25pt from the existing proven label area; pay it back to
    // the level's right indent so that no native line can gain room.
    for (const {row,level,labelPt} of ops) {
      row.columnWidthsMm = [(labelPt - 3.25) * 25.4 / 72, null];
      level.indentMm = 10 * 25.4 / 1440;
      level.rightIndentMm = (245 + 65) * 25.4 / 1440;
    }
  } else if (ops.every(({inset,shift}) => shift <= 225 && inset - shift >= 28)) {
    for (const {level, inset, shift} of ops) {
      level.indentMm = (inset - shift) * 25.4 / 1440;
      level.rightIndentMm = shift * 25.4 / 1440;
    }
  }
}
