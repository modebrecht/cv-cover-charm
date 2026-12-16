import { phaseProfiles, applyMeasuredRailPhase, canApplyMeasuredRailPhase, type MeasuredRailPhase } from "./cv-measured-rail-phase";
import { planCitrusDateInk, applyCitrusDateInk } from "./cv-citrus-date-ink";
import { planCitrusPracticeReading, applyCitrusPracticeReading } from "./cv-citrus-practice-reading";
import { planLedgerTailGapReduction } from "./cv-ledger-tail-gaps";
import { applyMeasuredBirthLabel } from "./cv-measured-birth-label";
import { applyMeasuredStockName } from "./cv-measured-stock-name";
import { fitMeasuredReferenceName, expandMeasuredCompactReferenceName, fitMildMeasuredReferenceName } from "./cv-measured-reference-name";
import { planPlainProjectAdvance, planMeasuredProjectAdvance } from "./cv-plain-project-advance";
import { applyStockFollowup, canProjectStockFollowup, countStockFollowup, matchStockFollowup, isGradientFollowup, type StockFollowup } from "./cv-stock-followup-ink";
import { setMeasuredColorfulRun, provenMeasuredColorfulRun, provenTwoPageNarrowPracticeRun } from "./cv-two-page-practice-width";
import { applyRepeatedRailReading, canApplyRepeatedRailReading } from "./cv-repeated-rail-reading";
import { applyOpeningRoleOptics, canApplyOpeningRoleOptics, type OpeningRole } from "./cv-opening-role-optics";
import { applyNeonContinuationOptics, canApplyNeonContinuationOptics, withoutContinuationOrdinal } from "./cv-neon-continuation-optics";
import { applyOpeningPracticeInk, canApplyOpeningPracticeInk, openingPracticeInkRole, type PracticeInkRole, planCitrusOneLinePracticeAdvance, planOpticalPracticeTitleDrift, planFriendlyPracticeTitleDrift, planBlockigMixedPracticeTitlePhase } from "./cv-opening-practice-ink";
import { applyMeasuredSunriseDescriptionAdvance, applyVerifiedContinuationBodyInk, canProjectContinuationBodyInk } from "./cv-continuation-body-ink";
import { planStockIdentityAdvance, stockIdentityRole } from "./cv-stock-identity-advance";
import { applyPairedContactInk } from "./cv-paired-contact-ink";
import { applyNeonContactInk } from "./cv-neon-contact-ink";
import { validMeasuredContinuationListIndent } from "./cv-continuation-list-indent";
import { applyLedgerContinuationBullets, applyLedgerCustomContinuationTail } from "./cv-ledger-continuation-ink";
import { applyMeasuredBriefContactBand } from "./cv-brief-contact-optical-band";
import { applyVerifiedSharedSingleLineLift, plannedSharedSingleLineLift, singleLineReadingRole } from "./cv-shared-single-line-ink";
import {cvPinnedBoldWordAdvance} from "./cv-bold-advance";
import {isStableContactRun, stockContactInkIds} from "./cv-contact-row-optics";
import { cvPinnedRegularWordAdvance, cvRegularNativeAdvance } from "./cv-regular-advance";
import { nativeTextWidthMm, tableColumnWidths } from "./layouts";
import type { InteriorTextMetrics } from "./interior-metrics";
import {
  walkBlocks,
  type DocBlock,
  type DocumentPart,
  type Paragraph,
  type TableBlock,
} from "./model";
import { parallelFlowTable } from "./parallel-flow";
import { twips } from "./xml";
import { canUseMeasuredTailOptics, measuredTailPose, useMeasuredTailOptics } from "./cv-measured-tail-optics";

type Flow = NonNullable<InteriorTextMetrics["cvPageFlow"]>;
type Authored = NonNullable<Flow["measuredBaselines"]>[number];
const TWIPS_PER_POINT = 20;
const TREBUCHET_NORMAL = 2378 / 2048;
const TREBUCHET_FIRST_BASELINE = 0.938;
const FIXED_LINE_BASELINE = 0.8;
const asMm = (value: number) => (value * 25.4) / 1440;
const normalize = (text: string) =>
  text
    .replace(/[\s\u00ad\u200b]/g, "")
    .normalize("NFKC")
    .toUpperCase();

/** Model the physical rhythm of the supported editable one-page native CV.
 * Lengths are twips, including structural cell endings and the collapsed
 * space between successive paragraphs. The estimate is not a paginator. */
function measureNativeFlow(part: DocumentPart, authored: Map<string, Authored>, captureTableWidths = false) {
  const tableBoxes = new Map<string, number>();
  const result = new Map<string, {
    baseline: number; row: Paragraph; pitch: number; lineTop: number;
    previousAfter: number; originalBefore: number; laneWidthMm?: number;
  }>();
  let supported = true;
  type Cursor = { top: number; after: number };

  function gap(c: Cursor, height: number, before = 0, after = 0) {
    c.top += Math.max(before, c.after);
    const start = c.top;
    c.top += height;
    c.after = after;
    return start;
  }

  function emittedParagraph(row: Paragraph, c: Cursor, laneWidthMm?: number) {
    const styles = row.runs.map((r) => Math.round(r.style.sizePt * 2) / 2);
    const maxPt = Math.max(2, ...styles),
      max = maxPt * TWIPS_PER_POINT;
    const exact = row.exactLineHeightPt;
    const intrinsic = max * TREBUCHET_NORMAL;
    const pitch =
      exact !== undefined
        ? Math.round(exact * 20)
        : row.minimumLineHeightPt !== undefined
          ? Math.max(intrinsic, Math.round(row.minimumLineHeightPt * 20))
          : (intrinsic * Math.round(row.lineHeight * 240)) / 240;
    const baseline =
      exact !== undefined
        ? pitch * FIXED_LINE_BASELINE
        : row.minimumLineHeightPt !== undefined
          ? pitch - (TREBUCHET_NORMAL - TREBUCHET_FIRST_BASELINE) * max
          : max * TREBUCHET_FIRST_BASELINE;
    const surface = row.flowSurface;
    const before = twips(row.beforeMm + (surface?.spacingOwner ? 0 : (surface?.paddingYMm ?? 0)));
    const rule = row.bottomRule;
    const ruleAfter = rule
      ? Math.round((rule.gapMm * 72) / 25.4) * 20 +
        Math.max(2, Math.round((rule.heightMm * 72 * 8) / 25.4)) * 2.5
      : row.ruleColor
        ? 50
        : 0;
    const after = twips(row.afterMm + (surface?.paddingYMm ?? 0)) + ruleAfter;
    const source = authored.get(row.id);
    const text = row.runs.map((r) => r.text).join("");
    const textMatches = source && normalize(source.text) === normalize(text);
    const lines = textMatches ? source.lines : Math.max(1, text.split("\n").length);
    const previousAfter = c.after;
    const top = gap(c, lines * pitch, before, after);
    result.set(row.id, { row, baseline: top + baseline, pitch, lineTop: top,
      previousAfter, originalBefore: before, ...(captureTableWidths ? {laneWidthMm}: {}) });
  }

  function emittedTable(t: TableBlock, c: Cursor, width: number) {
    let widthOfCells: number[] | undefined;
    let fullWidth: number | undefined;
    if (captureTableWidths) {
      fullWidth = t.widthMm ?? width - (t.indentMm ?? 0);
      try {
        widthOfCells = tableColumnWidths(t,fullWidth);
      } catch {
        supported = false;
        return;
      }
      tableBoxes.set(t.id, tableBoxes.has(t.id) ? NaN : fullWidth);
    }
    if (t.position || t.rows.some((r) => r.cellRowSpans) || t.decoration?.borderWidthMm)
      supported = false;
    if (t.bodyBoundary === "paragraph") gap(c, 20 + twips(t.bodyBoundaryLeadMm ?? 0));
    const start = c.top + c.after;
    c.top = start;
    c.after = 0;
    const boundary =
      t.compactReadingBoundaries === "one-twip"
        ? 1
        : t.compactReadingBoundaries === "half-point"
          ? 10
          : 20;
    for (const [i, r] of t.rows.entries()) {
      const heights = r.cells.flatMap((cell, j) => {
        if (r.spanContactColumns && j !== 0) return [];
        const paint = r.cellDecorations?.[j],
          padding = t.decoration?.paddingYMm ?? 0;
        const cursor = {
          top: c.top + twips(paint?.paddingTopMm ?? paint?.paddingYMm ?? padding),
          after: 0,
        };
        if (i === 0 && cell.length && t.bodyBoundary === "section-start")
          gap(cursor, 20 + twips(t.bodyBoundaryLeadByCellMm?.[j] ?? t.bodyBoundaryLeadMm ?? 0));
        else if (i === 0 && j === 0 && t.firstCellStartParagraph === "one-twip") gap(cursor, 1);
        const padX = t.decoration?.paddingXMm ?? 2;
        const cellWidth = r.spanContactColumns ? fullWidth : widthOfCells?.[j];
        const textWidth = cellWidth === undefined ? width : Math.max(10, cellWidth -
          (paint?.paddingLeftMm ?? paint?.paddingXMm ?? padX) -
          (paint?.paddingRightMm ?? paint?.paddingXMm ?? padX));
        emit(cell, cursor, textWidth);
        gap(cursor, boundary);
        return [cursor.top - c.top + twips(paint?.paddingBottomMm ?? paint?.paddingYMm ?? padding)];
      });
      c.top += Math.max(twips(r.minimumHeightMm ?? 0), ...heights);
    }
    gap(c, boundary, 0, twips(t.afterMm ?? 0));
  }

  function emit(blocks: DocBlock[], c: Cursor, width: number) {
    for (let i = 0; i < blocks.length; i++) {
      const b = blocks[i];
      switch (b.kind) {
        case "paragraph":
          emittedParagraph(b, c, width);
          break;
        case "table":
          emittedTable(b, c, width);
          break;
        case "spacer":
          gap(c, Math.max(1, twips(b.heightMm)));
          break;
        case "section":
          if (b.startPage !== 1 || b.width !== "full") supported = false;
          if (b.heading) emittedParagraph(b.heading, c, width - (b.contentIndentMm ?? 0));
          emit(b.blocks, c, width - (b.contentIndentMm ?? 0));
          break;
        case "group":
          emit(b.blocks, c, width);
          break;
        case "entry":
          if (b.keepTogether)
            emittedTable(
              {
                kind: "table",
                id: b.id,
                widths: [1],
                rows: [{ cells: [b.blocks], keepTogether: true }],
                decoration: {
                  borderColor: "FFFFFF",
                  borderWidthMm: 0,
                  paddingXMm: 0,
                  paddingYMm: 0,
                },
              },
              c,
              width,
            );
          else emit(b.blocks, c, width);
          break;
        case "parallel-flow":
          emittedTable(parallelFlowTable(b, width), c, width);
          break;
        case "columns":
          emittedTable(
            {
              kind: "table",
              id: b.id,
              widths: b.widths,
              rows: [{ cells: b.columns, keepTogether: false }],
            },
            c,
            width,
          );
          break;
        case "image":
        case "decorative-shape": {
          if (b.kind === "image" && b.placement === "inline") {
            supported = false;
            break;
          }
          let following = i + 1;
          let standalone = b.kind === "image" && b.standalonePageAnchor;
          while (
            blocks[following]?.kind === "decorative-shape" ||
            blocks[following]?.kind === "image"
          ) {
            const drawing = blocks[following++];
            if (drawing.kind === "image" && drawing.placement === "inline") supported = false;
            if (drawing.kind === "image" && drawing.standalonePageAnchor) standalone = true;
          }
          const next = blocks[following];
          if (standalone) gap(c, 1);
          else if (
            next?.kind !== "paragraph" &&
            !(next?.kind === "table" && next.bodyBoundary === "section-start")
          )
            gap(c, 20);
          i = following - 1;
          break;
        }
        case "rule":
          gap(
            c,
            20 +
              (b.strokeWidthMm === undefined
                ? 10
                : Math.max(2, Math.round((b.strokeWidthMm * 72 * 8) / 25.4)) * 2.5),
            0,
            twips(b.afterMm),
          );
          break;
        default:
          supported = false;
      }
    }
  }
  const c = { top: twips(part.page.margins.top), after: 0 };
  emit(part.blocks, c, part.page.widthMm - part.page.margins.left - part.page.margins.right);
  return supported ? { fields: result, tableBoxes, bottom: c.top + c.after } : undefined;
}

/** Strong geometric guard for the lab: no multipage, fragmented prose or
 * unplaced material. The same original gaps are replaced, not added twice. */
export function projectNativeCvBaselines(
  part: DocumentPart,
  flow: Flow,
  headingsOnly = false,
  measuredFourLineOpening = false,
) {
  if (
    part.id !== "cv" ||
    part.layout.mode !== "classic" ||
    flow.pages !== 1 ||
    !flow.measuredBaselines?.length ||
    flow.freeReference
  )
    return;
  const authored = new Map(flow.measuredBaselines.map((r) => [r.id, r]));
  if (
    authored.size !== flow.measuredBaselines.length ||
    flow.measuredBaselines.some((r) => !Number.isFinite(r.baselinePt) ||
      r.lines > (measuredFourLineOpening && headingsOnly ? 4 : 3))
  )
    return;
  const headingTargets = flow.measuredBaselines
    .filter((r) => r.lines === 1 && /^cv\.section\..+\.heading(?:\.continuation\.2)?$/.test(r.id))
    .sort((a, b) => a.baselinePt - b.baselinePt);
  if (headingTargets.length < (headingsOnly ? 1 : 4) || headingTargets.length > 15) return;
  const original = measureNativeFlow(part, authored);
  if (!original) return;
  const read = (id: string) => original.fields.get(id);
  const sameText = (row: Paragraph, text: string) =>
    normalize(row.runs.map((r) => r.text).join("")) === normalize(text);
  if (
    headingTargets.some((r) => {
      const field = read(r.id);
      return !field || !sameText(field.row, r.text);
    })
  )
    return;
  const previous = new Map<
    Paragraph,
    {
      beforeMm: number;
      exactLineHeightPt?: number;
      firstAdvance?: number;
      afterMm: number;
      ruleColor?: string;
      flowSurface?: Paragraph["flowSurface"];
    }
  >();
  const register = (r: Paragraph) => {
    if (!previous.has(r))
      previous.set(r, {
        beforeMm: r.beforeMm,
        exactLineHeightPt: r.exactLineHeightPt,
        firstAdvance: r.runs[0]?.style.horizontalScalePct,
        afterMm: r.afterMm,
        ruleColor: r.ruleColor,
        flowSurface: r.flowSurface,
      });
  };
  for (const r of walkBlocks(part.blocks)) {
    const source = authored.get(r.id),
      estimate = read(r.id);
    if (
      r.kind !== "paragraph" ||
      !source ||
      !estimate ||
      !sameText(r, source.text) ||
      source.lines !== 1 ||
      r.exactLineHeightPt !== undefined ||
      !/^(cv\.person\.|cv\.section\..+\.heading(?:\.continuation\.2)?$)/.test(r.id)
    )
      continue;
    register(r);
    r.exactLineHeightPt = Math.round(estimate.pitch) / TWIPS_PER_POINT;
  }
  if (!headingsOnly) {
    // A contact label may be a separate editable cell while the Web previews
    // it together with its value. A variable label line otherwise expands the
    // entire native row even after its measured value was made exact.
    for (const block of walkBlocks(part.blocks)) {
      if (block.kind !== "table" || block.id !== "cv.person.contact" || block.position) continue;
      const width =
        block.widthMm ??
        part.page.widthMm -
          part.page.margins.left -
          part.page.margins.right -
          (block.indentMm ?? 0);
      if (width <= 30 || block.widths.length !== 2) continue;
      for (const row of block.rows) {
        const [label, value] = row.cells.map((cell) => (cell.length === 1 ? cell[0] : undefined));
        if (
          label?.kind !== "paragraph" ||
          value?.kind !== "paragraph" ||
          !label.id.endsWith(".label") ||
          label.id !== value.id + ".label" ||
          label.runs.length !== 1 ||
          label.list ||
          label.flowSurface ||
          !/^.{1,24}:$/u.test(label.runs[0].text) ||
          value.exactLineHeightPt === undefined ||
          label.exactLineHeightPt !== undefined ||
          authored.get(value.id)?.lines !== 1
        )
          continue;
        const pitch = read(label.id)?.pitch;
        const paint = row.cellDecorations?.[0];
        const padding = block.decoration?.paddingXMm ?? 2;
        const track =
          tableColumnWidths(block, width)[0] -
          (paint?.paddingLeftMm ?? paint?.paddingXMm ?? padding) -
          (paint?.paddingRightMm ?? paint?.paddingXMm ?? padding) -
          (label.indentMm ?? 0) -
          (label.rightIndentMm ?? 0);
        const proof = flow.measuredLabelAdvances?.[label.id];
        const font = label.runs[0].style;
        const advance =
          proof &&
          proof.text === label.runs[0].text &&
          !font.italic &&
          !font.trackingPt &&
          font.horizontalScalePct === undefined
            ? ((((font.bold ? (proof.boldAdvancePerPt ?? proof.advancePerPt) : proof.advancePerPt) *
                Math.round(font.sizePt * 2)) /
                2) *
                25.4) /
              72
            : NaN;
        if (!pitch || !Number.isFinite(advance) || advance <= 0) continue;
        const scale = Math.min(100, Math.floor(((track - 0.35) * 100) / advance));
        // Long labels or a deliberate wrap still flow natively. For a small
        // separator overflow preserve the measured point size and keep one line.
        if (scale < 90) continue;
        register(label);
        if (scale < 100) label.runs[0].style = { ...font, horizontalScalePct: scale };
        label.exactLineHeightPt = Math.round(pitch) / TWIPS_PER_POINT;
      }
    }
    // In a compact run the dominant error can be dilution of a tiny
    // spacing loss over every dated entry, not missing gap at the next rubric.
    // Restore the measured pitch before projecting the following headings.
    const practice = part.blocks.find((b) => b.id === "cv.section.erfahrung");
    if (
      practice?.kind === "section" &&
      practice.width === "full" &&
      practice.blocks.length >= 5 &&
      practice.blocks.length <= 12
    ) {
      const plan = measureNativeFlow(part, authored);
      const tracks = practice.blocks.map((entry) => {
        const rail =
          entry.kind === "entry" && entry.blocks.length === 1 ? entry.blocks[0] : undefined;
        if (
          rail?.kind !== "table" ||
          rail.position ||
          rail.rows.length !== 1 ||
          rail.id !== entry.id + ".dateRail" ||
          rail.compactReadingBoundaries !== "one-twip"
        )
          return;
        const [date, body] = rail.rows[0].cells;
        if (date?.length !== 1 || body?.length !== 3) return;
        if (
          [...date, ...body].some((p) => {
            const field = authored.get(p.id);
            return (
              p.kind !== "paragraph" ||
              !field ||
              field.lines !== 1 ||
              !sameText(p, field.text) ||
              p.exactLineHeightPt === undefined ||
              p.flowSurface ||
              p.list
            );
          })
        )
          return;
        const first = body[0],
          last = body[2];
        const estimate = plan?.fields.get(first.id),
          actual = authored.get(first.id);
        if (
          !estimate ||
          !actual ||
          last.kind !== "paragraph" ||
          first.id !== entry.id + ".title" ||
          last.id !== entry.id + ".description"
        )
          return;
        return { native: estimate.baseline, web: actual.baselinePt * TWIPS_PER_POINT, last };
      });
      if (tracks.every((row) => row !== undefined)) {
        const gaps = tracks
          .slice(0, -1)
          .map((row, i) => tracks[i + 1].web - row.web - (tracks[i + 1].native - row.native));
        const lower = Math.min(...gaps),
          upper = Math.max(...gaps);
        if (
          lower >= 20 &&
          upper <= 34 &&
          upper - lower <= 4 &&
          tracks.every((r) => r.last.afterMm <= 0.12)
        ) {
          for (const [i, row] of tracks.slice(0, -1).entries()) {
            register(row.last);
            row.last.afterMm += asMm(Math.round(gaps[i]));
          }
        }
      }
    }
  }
  for (const target of headingTargets) {
    const f = read(target.id);
    const source = flow.measuredRuleGeometry?.[target.id];
    if (
      !f?.row.ruleColor ||
      f.row.flowSurface ||
      f.row.leadingRule ||
      f.row.bottomRule ||
      f.row.align !== "left" ||
      f.row.role !== "heading" ||
      f.row.list ||
      f.row.runs.some((r) => r.style.font !== "Arial" || /[\r\n\t]/.test(r.text)) ||
      !source ||
      source.text !== target.text ||
      !source.surface.rule
    )
      continue;
    const nativeWidth =
      part.page.widthMm - part.page.margins.left - part.page.margins.right - (f.row.indentMm ?? 0);
    const { widthMm, rowWidthMm, rule, heightMm } = source.surface;
    if (
      Math.abs(rowWidthMm - nativeWidth) > 1 ||
      widthMm + rule.gapMm > nativeWidth - 6 ||
      nativeTextWidthMm(f.row) > widthMm + rule.gapMm ||
      heightMm <= rule.heightMm ||
      rule.gapMm <= 0
    )
      continue;
    register(f.row);
    // Keep the same flow footprint: Word's old border occupied a two-point
    // gap plus a half-point rule. The new line is nonsemantic, just paint.
    f.row.flowSurface = { ...source.surface, rowWidthMm: nativeWidth };
    f.row.afterMm += asMm(50);
    delete f.row.ruleColor;
  }
  const opticalCadenceRows = headingTargets.flatMap((target) => {
    const row = read(target.id)?.row;
    const source = flow.measuredRuleGeometry?.[target.id]?.surface;
    return row && row.flowSurface?.variant === "rule" && row.flowSurface.rule && source?.rule &&
      source.rule.color === row.flowSurface.rule.color && row.flowSurface.paddingYMm === 0 &&
      Math.abs(row.afterMm - asMm(50)) <= asMm(2) ? [row] : [];
  });
  if (import.meta.env.VITE_CV_FLOW_RULE_CADENCE_LAB === "1" &&
      !headingsOnly && !flow.tightPages?.includes(1) && opticalCadenceRows.length >= 5 &&
      opticalCadenceRows.length === headingTargets.length) {
    // The source ruler is now independent paint. Retain a measured spacer
    // without repeating the full intrinsic legacy Word-rule reservation.
    const conventional = measureNativeFlow(part, authored);
    const sum = (plan: NonNullable<ReturnType<typeof measureNativeFlow>>) =>
      headingTargets.reduce((total, target) =>
        total + Math.abs(target.baselinePt * TWIPS_PER_POINT - plan.fields.get(target.id)!.baseline), 0);
    if (conventional && headingTargets.slice(1).every((target) =>
          conventional.fields.get(target.id)!.baseline > target.baselinePt * TWIPS_PER_POINT)) {
      for (const row of opticalCadenceRows) {
        register(row);
        row.afterMm -= asMm(25);
      }
      const corrected = measureNativeFlow(part, authored);
      if (!corrected || sum(conventional) - sum(corrected) < 2 * TWIPS_PER_POINT)
        for (const row of opticalCadenceRows) row.afterMm += asMm(25);
    }
  }
  for (const target of headingTargets) {
    const plan = measureNativeFlow(part, authored);
    const f = plan?.fields.get(target.id);
    if (!f) continue;
    const shift = Math.round(target.baselinePt * TWIPS_PER_POINT - f.baseline);
    if (Math.abs(shift) < 3) continue;
    // Restore at most one local spacing increment even when earlier native
    // rows are short. Later rubrics see the updated plan and their own
    // residual. The end-of-sheet budget below still governs the whole fit.
    const usualLimit = (headingsOnly ? 9 : 12) * TWIPS_PER_POINT;
    let limit = usualLimit;
    if (import.meta.env.VITE_CV_FLOW_OPENING_LEAD_LAB === "1" &&
        !headingsOnly && target.id === "cv.section.schule.heading" &&
        flow.tightPages?.includes(1) && shift > usualLimit && shift <= 30 * TWIPS_PER_POINT &&
        !walkBlocks(part.blocks).some((block) => block.kind === "image" || block.kind === "paragraph-frame")) {
      // A large missing opening lead must be visible across the whole school
      // row, not merely an isolated differently drawn heading. Later
      // headings still solve from the updated plan and the same page budget.
      const school = part.blocks.find((block) => block.id === "cv.section.schule");
      const practice = part.blocks.find((block) => block.id === "cv.section.erfahrung");
      const schoolFields = flow.measuredBaselines.filter((item) => item.lines === 1 &&
        /^cv\.entry\.schule:.+\.(date|title|description)$/.test(item.id));
      const paired = schoolFields.map((item) => {
        const expected = plan?.fields.get(item.id);
        if (!expected || !expected.row.exactLineHeightPt || !sameText(expected.row, item.text)) return NaN;
        return item.baselinePt * TWIPS_PER_POINT - expected.baseline;
      });
      if (school?.kind === "section" && school.width === "full" && school.blocks.length === 1 &&
          practice?.kind === "section" && practice.width === "full" && practice.blocks.length >= 8 &&
          part.blocks.indexOf(practice) === part.blocks.indexOf(school) + 1 &&
          paired.length === 3 && paired.every((delta) =>
            Number.isFinite(delta) && delta > usualLimit && Math.abs(shift - delta) <= 3 * TWIPS_PER_POINT))
        limit = Math.min(26 * TWIPS_PER_POINT, shift);
    }
    const collapsedLead =
      limit > usualLimit && f.previousAfter - f.originalBefore <= 18 * TWIPS_PER_POINT
        ? Math.max(0, f.previousAfter - f.originalBefore)
        : 0;
    const increment = Math.max(-limit, Math.min(limit, shift)) + collapsedLead;
    register(f.row);
    f.row.beforeMm = Math.max(0, f.row.beforeMm + asMm(increment));
  }
  const modified = measureNativeFlow(part, authored);
  const projectedResidual = (plan: NonNullable<ReturnType<typeof measureNativeFlow>>) =>
    headingTargets.reduce(
      (total, target) =>
        total +
        Math.abs(target.baselinePt * TWIPS_PER_POINT - plan.fields.get(target.id)!.baseline),
      0,
    );
  if (
    !modified ||
    modified.bottom > twips(part.page.heightMm - part.page.margins.bottom - 1.5) ||
    projectedResidual(original) - projectedResidual(modified) < 2 * TWIPS_PER_POINT
  ) {
    for (const [row, prior] of previous) {
      row.beforeMm = prior.beforeMm;
      row.afterMm = prior.afterMm;
      if (prior.ruleColor === undefined) delete row.ruleColor;
      else row.ruleColor = prior.ruleColor;
      if (prior.flowSurface === undefined) delete row.flowSurface;
      else row.flowSurface = prior.flowSurface;
      if (prior.exactLineHeightPt === undefined) delete row.exactLineHeightPt;
      else row.exactLineHeightPt = prior.exactLineHeightPt;
      if (row.runs[0] && row.runs[0].style.horizontalScalePct !== prior.firstAdvance) {
        if (prior.firstAdvance === undefined) delete row.runs[0].style.horizontalScalePct;
        else row.runs[0].style.horizontalScalePct = prior.firstAdvance;
      }
    }
  }
}

/** Apply the same proof independently to already-owned physical pages.
 * The only supported seam is the one-point native pageBreakBefore marker.
 * Do not invent a new break, join sections or move editable body content. */
export function projectMeasuredCvContinuation(part: DocumentPart, flow: Flow, projectOpening = false) {
  if (
    part.id !== "cv" ||
    part.layout.mode !== "classic" ||
    flow.pages !== 2 ||
    flow.freeReference ||
    flow.measuredBaselinesByPage?.length !== 2
  )
    return;
  const seams = part.blocks.flatMap((b, i) =>
    b.kind === "page-break" && b.pageBreakBefore && b.id === "cv.classic.page.2" ? [i] : [],
  );
  if (seams.length !== 1 || seams[0] === 0 || seams[0] + 1 >= part.blocks.length) return;
  const [seam] = seams;
  const sheets = [part.blocks.slice(0, seam), part.blocks.slice(seam + 1)];
  if (
    sheets.some((blocks) =>
      walkBlocks(blocks).some(
        (p) => p.kind === "page-break" || (p.kind === "section" && p.startPage !== 1),
      ),
    )
  )
    return;

  const stableDualSheetRubrics =
    import.meta.env.VITE_CV_FLOW_DUAL_SHEET_RUBRIC_LAB === "1" &&
    flow.measuredBaselinesByPage.every((page) => page.some((field) =>
      /^cv\.entry\.erfahrung:.+\.description$/.test(field.id) && field.lines === 4));
  for (const [index, blocks] of sheets.entries()) {
    const own = walkBlocks(blocks);
    const physicalIds = new Map(
      own
        .filter((p) => p.kind === "paragraph")
        .map((p) => [p.id.replace(/\.continuation\.2(?=\.|$)/g, ""), p.id]),
    );
    const measuredBaselines = flow.measuredBaselinesByPage[index].flatMap((field) => {
      const id = physicalIds.get(field.id);
      return id ? [{ ...field, id }] : [];
    });
    const shadow: DocumentPart = {
      ...part,
      blocks,
      page: {
        ...part.page,
        margins: {
          ...part.page.margins,
          top: part.page.margins.top + (index === 1 ? asMm(TWIPS_PER_POINT) : 0),
        },
      },
    };
    if (index === 0 && projectOpening) projectDenseMeasuredOpening(shadow, { ...flow, measuredBaselines });
    // Only tune headings where the compact first page contains a small
    // measured group of four-line dated descriptions and the continuation
    // has no equally long blocks. Keep independently flowing long prose
    // on both sheets on the established native spacing path.
    const long = measuredBaselines.filter((field) => field.lines > 3);
    const measuredFourLineOpening =
      import.meta.env.VITE_CV_FLOW_LONG_OPENING_LAB === "1" && index === 0 &&
      flow.measuredBaselinesByPage[1].every((field) => field.lines <= 3) &&
      long.length > 0 && long.length <= 3 &&
      long.every((field) => {
        const paragraph = own.find((p) => p.kind === "paragraph" && p.id === field.id);
        return field.lines === 4 && /^cv\.entry\.erfahrung:[^.]+\.description$/.test(field.id) &&
          paragraph?.kind === "paragraph" && paragraph.runs.length === 1 &&
          paragraph.exactLineHeightPt !== undefined && !paragraph.list && !paragraph.flowSurface &&
          normalize(paragraph.runs[0].text) === normalize(field.text) && !/[\r\n]/.test(field.text);
      });
    projectNativeCvBaselines(shadow, { ...flow, pages: 1, measuredBaselines }, true, measuredFourLineOpening);
    if (index === 0 && import.meta.env.VITE_CV_FLOW_DATED_INK_LAB === "1")
      projectMeasuredDatedInk(shadow, { ...flow, pages: 1, measuredBaselines }, true);
    if (stableDualSheetRubrics) {
      const headings = measuredBaselines.filter((field) =>
        /^cv\.section\..+\.heading$/.test(field.id));
      const measured = headings.map((field) => {
        const row = own.find((block): block is Paragraph =>
          block.kind === "paragraph" && block.id === field.id);
        const run = row?.runs[0];
        if (field.lines !== 1 || !row || !run || row.runs.length !== 1 || row.list ||
            row.exactLineHeightPt !== undefined || !row.flowSurface?.rule ||
            normalize(run.text) !== normalize(field.text) ||
            !field.leadingPx || !field.sizePx || !field.sizePt) return;
        const supplied = field.leadingPx * field.sizePt / field.sizePx;
        const nominal = Math.round(run.style.sizePt * 2) / 2;
        const exactPitch = Math.round((supplied - 1) * 20) / 20;
        const nativeScale = nominal / field.sizePt;
        if (!Number.isFinite(supplied) || !Number.isFinite(nominal) ||
            supplied / field.sizePt < 1.055 || supplied / field.sizePt > 1.095 ||
            nativeScale < 0.88 || nativeScale > 0.93 ||
            exactPitch < nominal + 0.5 || exactPitch > nominal + 1.2 ||
            nominal < 8.5 || nominal > 12.5) return;
        // A one-line authored heading with a separate paint rule does not
        // need the native automatic fallback-font leading. Practice text
        // on both pages retains its measured height and original wrapping.
        return {row, pitch: exactPitch};
      });
      if (measured.length >= 2 && measured.length <= 8 && measured.every((item) => item !== undefined))
        for (const {row, pitch} of measured) row.exactLineHeightPt = pitch;
    }
  }
}


/** Restore only a deficit demonstrated on an already-owned dense opening.
 * A repeated per-row deficit is distinct from a masthead offset; recover it
 * without changing fonts, adding breaks or forcing the last item to expand. */
function projectDenseMeasuredOpening(part: DocumentPart, flow: Flow) {
  const observed = flow.measuredBaselines;
  if (!observed || flow.freeReference || part.page.heightMm !== 297) return;
  const authored = new Map(observed.map((f) => [f.id, f]));
  if (authored.size !== observed.length || observed.some((f) => !Number.isFinite(f.baselinePt)))
    return;
  const section = part.blocks.find((b) => b.id === "cv.section.erfahrung");
  if (section?.kind !== "section" || section.width !== "full" ||
    section.blocks.length < 8 || section.blocks.length > 14 ||
    part.blocks.some((b) => b.kind === "section" &&
      !["cv.section.person", "cv.section.schule", section.id].includes(b.id))) return;
  const original = measureNativeFlow(part, authored);
  if (!original) return;
  const matched: { firstId: string; last: Paragraph; lines: number; desired: number; predicted: number }[] = [];
  for (const row of section.blocks) {
    const rail = row.kind === "entry" && row.blocks.length === 1 ? row.blocks[0] : undefined;
    if (rail?.kind !== "table" || rail.id !== row.id + ".dateRail" || rail.position ||
      rail.compactReadingBoundaries !== "one-twip" || rail.rows.length !== 1 || rail.bodyBoundary ||
      rail.rows[0].cellDecorations || rail.rows[0].cellRowSpans) return;
    const [date, body] = rail.rows[0].cells;
    if (date?.length !== 1 || body?.length !== 3) return;
    const tags = ["date", "title", "place", "description"];
    const fields = [...date, ...body];
    for (const [i, f] of fields.entries()) {
      const m = authored.get(f.id);
      if (f.kind !== "paragraph" || f.id !== row.id + "." + tags[i] ||
        !m || f.runs.length !== 1 || normalize(f.runs[0].text) !== normalize(m.text) ||
        /[\r\n]/.test(f.runs[0].text) || f.list || f.flowSurface ||
        f.exactLineHeightPt === undefined || (i < 3 ? m.lines !== 1 : m.lines < 1 || m.lines > 4))
        return;
    }
    const first = body[0];
    const last = body[2];
    const predicted = original.fields.get(first.id);
    if (last.kind !== "paragraph" || !predicted || !Number.isFinite(last.afterMm) ||
      last.afterMm < 0 || last.afterMm > 0.9) return;
    matched.push({ firstId: first.id, last, predicted: predicted.baseline,
      desired: authored.get(first.id)!.baselinePt * TWIPS_PER_POINT, lines: authored.get(last.id)!.lines });
  }
  if (matched.filter((r) => r.lines > 1).length < 1 ||
    matched.filter((r) => r.lines === 1).length < 4) return;
  const increments = matched.slice(0, -1).map((r, i) =>
    Math.round(matched[i + 1].desired - r.desired - (matched[i + 1].predicted - r.predicted)));
  const low = Math.min(...increments), high = Math.max(...increments);
  if (low < 12 || high > 44 || high - low > 5) return;
  // Confirm the author’s actual ink bottom plus room for the print seam.
  const latest = flow.pageInkBottomMm?.[0];
  if (latest === undefined || !Number.isFinite(latest) || latest < 264 ||
    latest > part.page.heightMm - 3) return;
  const cadence = Math.min(19, Math.round(low * 0.7));
  const previous = matched.slice(0, -1).map((r) => r.last.afterMm);
  for (const r of matched.slice(0, -1)) r.last.afterMm += asMm(cadence);
  const result = measureNativeFlow(part, authored);
  const expectedSlack = twips(part.page.heightMm - latest);
  const last = matched.at(-1)!;
  const n = result?.fields.get(last.firstId)?.baseline;
  const previousError = Math.abs(last.predicted - last.desired);
  // Do not overshoot the physical page, the proven last text baseline or the
  // half-point uncertainty in native font emulation.
  if (!result || n === undefined || previousError - Math.abs(n - last.desired) < 40 ||
    result.bottom > twips(part.page.heightMm) - Math.min(expectedSlack, twips(3)))
    matched.slice(0, -1).forEach((r, i) => { r.last.afterMm = previous[i]; });
}


/** Restore a small, repeated Word row-cadence deficit on a first
 * sheet whose authored contents and following page already agree. */
function measuredUniformBirthLabel(
  part: DocumentPart,
  opening: DocumentPart["blocks"],
  auth: Flow["classicMeasuredContactTrack"],
) {
  const listing = opening.find((b) => b.id === "cv.section.person");
  const table = listing?.kind === "section" && listing.blocks.length === 1
    ? listing.blocks[0] : undefined;
  if (!auth || table?.kind !== "table" || table.id !== "cv.person.contact" || !table.widthMm ||
      table.position || table.rows.length !== 3 || table.rows[2].cells.length !== 2 ||
      table.rows[2].cellDecorations || table.rows[2].cellRowSpans ||
      table.rows[2].spanContactColumns || table.rows[2].cells.some((cell) => cell.length !== 1))
    return;
  const [left,right] = table.rows[2].cells;
  const label = left[0], value = right[0];
  if (label.kind !== "paragraph" || value.kind !== "paragraph" ||
      label.id !== "cv.person.geburtsdatum.label" || value.id !== "cv.person.geburtsdatum" ||
      label.exactLineHeightPt !== undefined || label.minimumLineHeightPt !== undefined ||
      value.exactLineHeightPt === undefined || value.exactLineHeightPt < 14.5 ||
      value.exactLineHeightPt > 15.2 || label.lineHeight < 1.15 || label.lineHeight > 1.25 ||
      label.beforeMm !== value.beforeMm || label.afterMm !== value.afterMm ||
      [label,value].some((p) => p.runs.length !== 1 || p.flowSurface || p.list ||
        p.runs[0].style.bold || p.runs[0].style.italic || p.runs[0].style.horizontalScalePct) ||
      label.runs[0].text !== "Geburtsdatum:" || auth.fields[label.id]?.text !== label.runs[0].text ||
      normalize(auth.fields[value.id]?.text ?? "") !== normalize(value.runs[0].text)) return;
  const widths = tableColumnWidths(table,table.widthMm);
  const pad = table.decoration?.paddingXMm ?? 2;
  const nativeNeed = auth.fields[label.id].advancePerPt * Math.round(label.runs[0].style.sizePt*2)/2;
  if (!Number.isFinite(nativeNeed) || nativeNeed+2>(widths[0]-2*pad)*72/25.4 ||
      table.widthMm >= part.page.widthMm-part.page.margins.left-part.page.margins.right) return;
  return { label, pitch:value.exactLineHeightPt };
}

export function projectTerminalDatedCadence(part: DocumentPart, flow: Flow) {
  const measured = flow.measuredBaselinesByPage?.[0];
  const ink = flow.pageInkBottomMm?.[0];
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.pages !== 2 ||
      !measured || flow.freeReference || ink === undefined ||
      !Number.isFinite(ink) || ink < 264 || ink > 292) return;
  const seam = part.blocks.flatMap((b,i) => b.kind === "page-break" && b.pageBreakBefore ? [i] : []);
  if (seam.length !== 1 || seam[0] < 3) return;
  const opening = part.blocks.slice(0,seam[0]);
  const recent = opening.at(-1);
  if (recent?.kind !== "section" || recent.id !== "cv.section.erfahrung" ||
      recent.width !== "full" || recent.contentIndentMm ||
      recent.blocks.length < 8 || recent.blocks.length > 14) return;
  if (opening.some((b) => b.kind === "section" &&
      !["cv.section.person", "cv.section.schule", recent.id].includes(b.id))) return;
  const shadow: DocumentPart = { ...part, blocks: opening };
  const authored = new Map(measured.map((f) => [f.id,f]));
  if (authored.size !== measured.length) return;
  const old = measureNativeFlow(shadow, authored);
  if (!old) return;
  const rowProof: { id: string; before: number; target: number; afterMm: number;
    body: Paragraph; lines: number; leadingError: number }[] = [];
  for (const entry of recent.blocks) {
    const rail = entry.kind === "entry" && entry.blocks.length === 1 ? entry.blocks[0] : undefined;
    if (rail?.kind !== "table" || rail.id !== entry.id + ".dateRail" || rail.position ||
        rail.compactReadingBoundaries !== "one-twip" || rail.rows.length !== 1 ||
        rail.rows[0].cells.length !== 2 || rail.rows[0].cellRowSpans ||
        rail.rows[0].spanContactColumns || rail.rows[0].cellDecorations) return;
    const date = rail.rows[0].cells[0], body = rail.rows[0].cells[1];
    if (date.length !== 1 || body.length !== 3) return;
    const tags = ["date","title","place","description"];
    const paragraphs = [...date,...body];
    if (paragraphs.some((p,i) => {
      const face = authored.get(p.id);
      return p.kind !== "paragraph" || p.id !== entry.id+"."+tags[i] ||
        !face || p.runs.length !== 1 || !p.exactLineHeightPt || p.list || p.flowSurface ||
        normalize(p.runs[0].text) !== normalize(face.text) || /[\r\n\t]/.test(p.runs[0].text) ||
        (i < 3 ? face.lines !== 1 : ![1,2,4].includes(face.lines));
    })) return;
    const title = body[0], desc = body[2];
    if (desc.kind !== "paragraph" || !desc.exactLineHeightPt || desc.afterMm < (entry === recent.blocks.at(-1) ? 0.05 : 0.33) ||
        desc.afterMm > 1.05) return;
    const target = authored.get(title.id), physical = old.fields.get(title.id);
    const descProof = authored.get(desc.id);
    if (!target || !physical || !descProof?.leadingPx || !descProof.sizePt ||
        !descProof.sizePx || !Number.isFinite(target.baselinePt)) return;
    const leadingError = descProof.leadingPx * descProof.sizePt / descProof.sizePx -
      Math.round(desc.exactLineHeightPt * 20) / 20;
    rowProof.push({ id:title.id, before:physical.baseline, target:target.baselinePt*20,
      afterMm:desc.afterMm, body:desc, lines:descProof.lines, leadingError });
  }
  const set = rowProof.slice(0,-1), last = rowProof.at(-1)!;
  const deficits = set.map((r,i) =>
    Math.round(rowProof[i+1].target-r.target - (rowProof[i+1].before-r.before)));
  const low=Math.min(...deficits), high=Math.max(...deficits);
  const allSingle = ink >= 284 && rowProof.length >= 11 && rowProof.every((r) => r.lines === 1) &&
    rowProof[0].afterMm < .55 && low >= 7 && high <= 11 && high-low <= 3;
  const pitchMatchedLong = ink >= 284 && rowProof.length <= 11 && rowProof.filter((r) => r.lines === 4).length >= 2 &&
    rowProof.every((r) => [1,4].includes(r.lines) && Math.abs(r.leadingError) < .1 && r.afterMm >= .7) &&
    low >= 4 && high <= 7 && high-low <= 3;
  const matchedContact = import.meta.env.VITE_CV_FLOW_CONTACT_OWNED_CADENCE_LAB === "1" &&
    ink >= 268 && ink < 283 && low >= 11 && high <= 16 && high-low <= 4 &&
    rowProof.length >= 9 && rowProof.length <= 12 &&
    rowProof.filter((r) => r.lines === 2).length >= 2 &&
    rowProof.every((r) => r.lines <= 2 && r.leadingError >= 0 && r.leadingError < .15)
      ? measuredUniformBirthLabel(part, opening, flow.classicMeasuredContactTrack)
      : undefined;
  if (!allSingle && !pitchMatchedLong && !matchedContact) return;
  const median=[...deficits].sort((a,b)=>a-b)[Math.floor(deficits.length/2)];
  const amount = matchedContact ? Math.min(10, Math.floor(median * .8)) :
    allSingle ? Math.min(8, Math.floor(median * .82)) : Math.min(7,median);
  const stepBudget = amount * set.length;
  if (amount < 4 || stepBudget > twips(part.page.heightMm-ink-2.4)) return;
  // Normalize only the proven one-line birth label to its same-row value's
  // exact pitch. This removes the fallback face's implicit contact-row lead.
  if (matchedContact) matchedContact.label.exactLineHeightPt = matchedContact.pitch;
  const normalized = matchedContact ? measureNativeFlow(shadow, authored) : old;
  if (!normalized) {
    if (matchedContact) delete matchedContact.label.exactLineHeightPt;
    return;
  }
  const rowStart = normalized.fields.get(rowProof[0].id)?.baseline;
  if (rowStart === undefined) {
    if (matchedContact) delete matchedContact.label.exactLineHeightPt;
    return;
  }
  const originOffset = rowStart-rowProof[0].target;
  const beforeError = Math.abs((normalized.fields.get(last.id)?.baseline ?? last.before)-last.target-originOffset);
  for (const q of set) q.body.afterMm = asMm(twips(q.afterMm)+amount);
  const next = measureNativeFlow(shadow, authored);
  const lastAfter = next?.fields.get(last.id)?.baseline;
  if (!next || lastAfter === undefined ||
      Math.abs(next.bottom-normalized.bottom-stepBudget) > 2 ||
      Math.abs(lastAfter-last.target-originOffset) > beforeError - 25 ||
      next.bottom > twips(part.page.heightMm-2.4))
    {
      for (const q of set) q.body.afterMm=q.afterMm;
      if (matchedContact) delete matchedContact.label.exactLineHeightPt;
    }
}

/** Keep the native title track, line pitch and baseline, while sharing
 * the authored relative ink height of already correctly positioned titles. */
export function projectDatedTitleInkHeight(part: DocumentPart, flow: Flow) {
  const proof = flow.measuredBaselines;
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.pages !== 1 ||
      flow.freeReference || !proof?.length) return;
  const authored = new Map(proof.map((f) => [f.id, f]));
  if (authored.size !== proof.length) return;
  const practice = part.blocks.find((b) => b.id === "cv.section.erfahrung");
  if (practice?.kind !== "section" || practice.width !== "full" ||
      practice.blocks.length < 6 || practice.blocks.length > 12) return;
  const native = measureNativeFlow({ ...part, blocks: [practice] },authored);
  if (!native) return;
  const picked: { row: Paragraph; cssBaselinePt: number; wordBaselinePt: number;
    size: number; pct: number }[] = [];
  for (const b of practice.blocks) {
    const rail=b.kind==="entry" && b.blocks.length===1 ? b.blocks[0] : undefined;
    if (rail?.kind !== "table" || rail.position || rail.id !== b.id+".dateRail" ||
        rail.rows.length !== 1 || rail.rows[0].cells.length !== 2 ||
        rail.rows[0].cellRowSpans || rail.rows[0].spanContactColumns) return;
    const f=authored.get(b.id+".title"), shape=native.fields.get(b.id+".title");
    if (!f || !shape || f.lines!==1 || f.sizePt===undefined || !Number.isFinite(f.sizePt) ||
        !Number.isFinite(f.baselinePt) || shape.row.runs.length!==1 || shape.row.list ||
        shape.row.flowSurface || !shape.row.exactLineHeightPt) return;
    const run=shape.row.runs[0], s=run.style;
    const nominal=Math.round(s.sizePt*2)/2, width=s.horizontalScalePct;
    if (normalize(run.text)!==normalize(f.text) || !s.bold || s.italic || s.trackingPt ||
        s.allCaps || s.baselineLiftHalfPt || width===undefined || width<104 || width>114 ||
        nominal<9 || nominal>11 || f.sizePt-nominal<2.2) return;
    const size=nominal+Math.min(1.5,Math.floor((f.sizePt-nominal)*1.04)/2);
    const pct=Math.floor(width*nominal/size);
    if (shape.row.exactLineHeightPt<size+1.3 || pct<90 || f.sizePt-size<.65) return;
    picked.push({ row:shape.row,cssBaselinePt:f.baselinePt,
      wordBaselinePt:shape.baseline/20,size,pct });
  }
  const errors = picked.map((v) => v.cssBaselinePt-v.wordBaselinePt);
  // A baseline deficit must be solved in the shared flow, not hidden by
  // enlarging text. This projection only treats already consistent cadence.
  if (Math.max(...errors)-Math.min(...errors) > 0.8) return;
  for (const {row,size,pct} of picked) {
    const first=row.runs[0];
    first.style={...first.style,sizePt:size,horizontalScalePct:pct};
  }
}

/** Capture the actual Brief appearance even when the regular full-width
 * typography path cannot own the Masonry track. Do not alter line metrics. */
export function projectBriefMasonryHeadingInk(
  part: DocumentPart,
  flow: Flow,
  nativeRules = false,
  restoreCompactMixedRules = false,
) {
  const proof = flow.briefMasonryInk;
  if (!proof || part.id !== "cv" || part.layout.mode !== "classic" || flow.freeReference ||
    !part.blocks.some((b) => b.kind === "group" && b.id.startsWith("cv.reading-columns:"))) return;
  const blocks = walkBlocks(part.blocks);
  if (restoreCompactMixedRules && flow.pages === 1 && proof.length === 7) {
    const edits: { p: Paragraph; m: (typeof proof)[number] }[] = [];
    let placed = 0, bordered = 0;
    for (const m of proof) {
      const matches = blocks.filter(b => b.id === m.id), p = matches[0];
      const title = m.id === "cv.documentTitle";
      if (matches.length !== 1 || p?.kind !== "paragraph" || p.role !== (title ? "title" : "heading") ||
          p.runs.length !== 1 || p.align !== "left" || p.list || p.flowSurface ||
          p.leadingRule || p.bottomRule || p.runs[0].style.color !== "F43F5E" ||
          !p.runs[0].style.bold || p.runs[0].style.italic || p.runs[0].style.allCaps ||
          p.runs[0].style.trackingPt || p.runs[0].style.horizontalScalePct || !p.exactLineHeightPt ||
          normalize(p.runs[0].text) !== normalize(m.text) || !m.caps ||
          m.color !== (title ? "5D5D5D" : "1F2937") || !Number.isFinite(m.trackingPt) ||
          Math.round(m.trackingPt * 20) !== (title ? 43 : 18) ||
          Math.round(p.runs[0].style.sizePt * 2) !== (title ? 27 : 18)) break;
      if (title) {
        if (m.rule || p.ruleColor || p.measuredInlineRule) break;
      } else {
        const rule = m.rule;
        if (!rule || Math.round(p.exactLineHeightPt*20) !== 234 || rule.color !== "1F2937" ||
            !Number.isFinite(rule.opacity) || Math.abs(rule.opacity-.72) > .03 ||
            !Number.isFinite(rule.xMm) || !Number.isFinite(m.nameAdvancePerPt)) break;
        const ink=(m.nameAdvancePerPt*10.5+(Array.from(m.text).length-1)*m.trackingPt)*25.4/72;
        if (ink > rule.xMm + 3) break;
        if (p.measuredInlineRule && !p.ruleColor &&
            p.measuredInlineRule.color===rule.color && Math.abs(p.measuredInlineRule.xMm-rule.xMm)<.3) {
          placed++;
        } else if (!p.measuredInlineRule && p.ruleColor==="F43F5E" &&
            /^cv\.section\.(hobbys|staerken)\.heading$/.test(p.id)) {
          bordered++;
        } else break;
      }
      edits.push({p,m});
    }
    if (placed===4 && bordered===2 && edits.length===7) {
      for (const {p,m} of edits) {
        const run=p.runs[0];
        run.style={...run.style, color:m.color, allCaps:true, trackingPt:m.trackingPt,
          ...(p.role==="heading" ? {sizePt:10.5} : {})};
        if (p.ruleColor && m.rule) {
          p.ruleColor=[0,2,4].map(at=>Math.round(parseInt(m.rule!.color.slice(at,at+2),16)*m.rule!.opacity+
            255*(1-m.rule!.opacity)).toString(16).padStart(2,"0")).join("").toUpperCase();
        }
      }
      return;
    }
  }
  const contentWidth = part.page.widthMm - part.page.margins.left - part.page.margins.right;
  const laneWidths = new Map<string, number>();
  for (const block of part.blocks) {
    if (block.kind === "section" && block.heading)
      laneWidths.set(block.heading.id, contentWidth - (block.heading.indentMm ?? 0));
    if (block.kind !== "group" || !block.id.startsWith("cv.reading-columns:") ||
      block.blocks.length !== 1) continue;
    const table = block.blocks[0];
    if (table.kind !== "table" || table.position || table.rows.length !== 1 ||
      table.rows[0].cells.length !== 3 || table.rows[0].cellRowSpans ||
      table.rows[0].spanContactColumns || table.decoration?.borderWidthMm) continue;
    const cols = tableColumnWidths(table, table.widthMm ?? contentWidth);
    const defaultPadding = table.decoration?.paddingXMm ?? 2;
    for (const [i, cell] of table.rows[0].cells.entries()) {
      const box = table.rows[0].cellDecorations?.[i];
      const left = box?.paddingLeftMm ?? box?.paddingXMm ?? defaultPadding;
      const right = box?.paddingRightMm ?? box?.paddingXMm ?? defaultPadding;
      if (left !== 0 || right !== 0 || (box?.border?.widthMm ?? 0) !== 0) continue;
      for (const section of cell)
        if (section.kind === "section" && section.heading)
          laneWidths.set(section.heading.id, cols[i] - (section.heading.indentMm ?? 0));
    }
  }
  const rows: { p: Paragraph; m: (typeof proof)[number] }[] = [];
  for (const m of proof) {
    const found = blocks.filter((b) => b.id === m.id), p = found[0];
    const title = m.id === "cv.documentTitle";
    if (found.length !== 1 || p?.kind !== "paragraph" || p.role !== (title ? "title" : "heading") ||
      p.runs.length !== 1 || p.align !== "left" || p.list || p.flowSurface ||
      p.leadingRule || p.bottomRule || p.measuredInlineRule ||
      !p.exactLineHeightPt || !p.runs[0].style.bold || p.runs[0].style.italic ||
      !/^[0-9A-F]{6}$/.test(m.color) ||
      normalize(p.runs[0].text) !== normalize(m.text) || !m.caps ||
      !Number.isFinite(m.trackingPt) || m.trackingPt < 0 || m.trackingPt > (title ? 2.8 : 1.5) ||
      (!title && (!m.rule || !p.ruleColor || !/^[0-9A-F]{6}$/.test(m.rule.color)))) return;
    if (m.rule) {
      const style = p.runs[0].style;
      const textWidthPt = m.nameAdvancePerPt * Math.round(style.sizePt*2)/2 +
        Array.from(m.text).length * m.trackingPt;
      if (!Number.isFinite(textWidthPt) || m.rule.xMm < 14 ||
        textWidthPt * 25.4 / 72 > m.rule.xMm + 4.5) return;
    }
    rows.push({p,m});
  }
  for (const {p,m} of rows) {
    const run = p.runs[0];
    run.style = { ...run.style, allCaps: true, color: m.color, trackingPt: m.trackingPt };
    if (p.ruleColor && m.rule) {
      const blend = [0,2,4].map((i) =>
        Math.round(parseInt(m.rule!.color.slice(i,i+2),16)*m.rule!.opacity + 255*(1-m.rule!.opacity))
          .toString(16).padStart(2,"0")).join("").toUpperCase();
      const track = laneWidths.get(p.id);
      const end = m.rule.xMm + m.rule.widthMm;
      const usedMm = (m.nameAdvancePerPt * Math.round(run.style.sizePt*2)/2 +
        (Array.from(m.text).length - 1) * m.trackingPt) * 25.4 / 72;
      const start = Math.max(m.rule.xMm,usedMm + 0.7);
      const usableEnd = Math.min(end,track ?? 0);
      if (nativeRules && track && Math.abs(end - track) < 1.4 &&
        [end,start,usedMm,m.rule.yMm,m.rule.heightMm].every(Number.isFinite) &&
        m.rule.yMm >= 0 && m.rule.yMm + m.rule.heightMm <= 8 &&
        m.rule.heightMm >= 0.14 && m.rule.heightMm <= 0.6 &&
        m.rule.opacity >= 0.1 && m.rule.opacity <= 1 &&
        start >= 14 && usableEnd - start >= 25 && start - m.rule.xMm <= 3.2) {
        // The border's old height is still owned by the paragraph. The rule
        // itself is a native, non-wrapping Word rectangle; no raster is used.
        p.measuredInlineRule = { ...m.rule, xMm: start, widthMm: usableEnd - start,
          masonryTrackWidthMm: track };
        p.afterMm += 2.5 * 25.4 / 72;
        delete p.ruleColor;
      } else p.ruleColor = blend;
    }
  }
}

/** Keep the authored rule in its actual Masonry lane rather than using
 * a native bottom border that spans unrelated columns and sits too low. */
export function projectAuthoredMasonryRubricRules(part: DocumentPart,flow: Flow, ledgerSideBar = false) {
  const proof=flow.masonryRubricRules;
  if(!proof?.length || part.id!=="cv" || part.layout.mode!=="classic" ||
     flow.pages!==1 || flow.freeReference)return;
  const layout = ledgerSideBar && flow.measuredBaselines
    ? measureNativeFlow(part, new Map(flow.measuredBaselines.map(f => [f.id, f])))
    : undefined;
  if (ledgerSideBar && !layout) return;
  const all=walkBlocks(part.blocks), lanes=new Map<string,number>();
  const contentWidth=part.page.widthMm-part.page.margins.left-part.page.margins.right;
  for(const b of part.blocks){
    if(b.kind==="section" && b.heading)lanes.set(b.heading.id,contentWidth-(b.heading.indentMm??0));
    if(b.kind!=="group" || !b.id.startsWith("cv.reading-columns:") || b.blocks.length!==1)continue;
    const table=b.blocks[0];
    if(table.kind!=="table" || table.position || table.rows.length!==1 || table.rows[0].cells.length!==3 ||
       table.rows[0].cellRowSpans || table.rows[0].spanContactColumns || table.decoration?.borderWidthMm)continue;
    const cols=tableColumnWidths(table,table.widthMm??contentWidth);
    for(const [i,cell] of table.rows[0].cells.entries()){
      const box=table.rows[0].cellDecorations?.[i],pad=table.decoration?.paddingXMm??2;
      if((box?.paddingLeftMm??box?.paddingXMm??pad)!==0 ||
         (box?.paddingRightMm??box?.paddingXMm??pad)!==0 || box?.border?.widthMm)continue;
      for(const s of cell)if(s.kind==="section" && s.heading)
        lanes.set(s.heading.id,cols[i]-(s.heading.indentMm??0));
    }
  }
  const edits:{p:Paragraph;rule:NonNullable<Paragraph["measuredInlineRule"]>}[]=[];
  for(const m of proof){
    const list=all.filter(b=>b.id===m.id),p=list[0],w=lanes.get(m.id),s=m.rule;
    if(list.length!==1 || p?.kind!=="paragraph" || p.role!=="heading" || p.runs.length!==1 ||
      p.align!=="left" || p.list || p.bottomRule || p.flowSurface ||
      (ledgerSideBar
        ? !p.leadingRule || p.ruleColor || Math.abs(p.leadingRule.widthMm - .99) > .03 ||
          Math.round((p.exactLineHeightPt ?? 0) * 20) !== 202 || twips(p.beforeMm) !== 85 ||
          Math.round(p.runs[0].style.sizePt * 2) !== 19
        : !p.ruleColor || Boolean(p.leadingRule)) ||
      p.measuredInlineRule || !p.runs[0].style.bold || p.runs[0].style.italic ||
      !p.runs[0].style.allCaps || p.exactLineHeightPt===undefined ||
      normalize(p.runs[0].text)!==normalize(m.text) || !w || w<70 || w>contentWidth ||
      ![s.xMm,s.yMm,s.widthMm,s.heightMm,s.opacity,m.nameAdvancePerPt].every(Number.isFinite))continue;
    const glyph=p.runs[0].style,lead=(m.nameAdvancePerPt*(Math.round(glyph.sizePt*2)/2)+
      Math.max(0,Array.from(m.text).length-1)*(glyph.trackingPt??0))*25.4/72;
    const inheritedIndent = ledgerSideBar ? (p.indentMm ?? 0) : 0;
    const laneWidth = w + inheritedIndent;
    const from=Math.max(s.xMm,lead+inheritedIndent+0.7,14);
    const to=Math.min(laneWidth,s.xMm+s.widthMm);
    const line = layout?.fields.get(p.id);
    // Word's paragraph-relative shape origin includes the lead before the text
    // line. The flow model tracks the line top, so subtract that owned lead.
    const yMm = ledgerSideBar && line
      ? ((m.authoredTopPt ?? NaN) - (line.lineTop - twips(p.beforeMm)) / 20) * 25.4 / 72
      : s.yMm;
    if (ledgerSideBar && (!line || !Number.isFinite(yMm) || yMm < 1 || yMm > 5)) continue;
    const sourceEndDelta = s.xMm + s.widthMm - w;
    if ((ledgerSideBar
        ? Math.abs(sourceEndDelta - (p.indentMm ?? 0)) > .45
        : Math.abs(sourceEndDelta) > 1.4) || from-s.xMm>3.5 || to-from<25 ||
      yMm<0 || yMm+s.heightMm>8 || s.heightMm<.14 || s.heightMm>.6 ||
      s.opacity<.1 || s.opacity>1 || !/^[0-9A-F]{6}$/.test(s.color))continue;
    edits.push({p,rule:{...s,xMm:from,yMm,widthMm:to-from,masonryTrackWidthMm:laneWidth,
      ...(ledgerSideBar ? { stockLedgerSideBar: true } : {}) }});
  }
  if (ledgerSideBar ? edits.length !== 6 : edits.length < 2) return;
  for(const {p,rule} of edits){
    p.measuredInlineRule=rule;
    if (!ledgerSideBar) {
      p.afterMm+=asMm(50);
      delete p.ruleColor;
    }
  }
}

/** Nonsemantic rules follow the measured browser optical centre. The editable
 * native heading and the entire text flow stay byte-stable. */
export function projectClassicCvRulePaint(part: DocumentPart, flow: Flow, finalNarrowProjection = false) {
  const proof = flow.measuredBaselines;
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.pages !== 1 ||
    !proof?.length || !flow.measuredRuleGeometry || flow.freeReference) return;
  const authored = new Map(proof.map((item) => [item.id, item]));
  if (authored.size !== proof.length || proof.some((f) => !Number.isFinite(f.baselinePt))) return;
  const native = measureNativeFlow(part, authored);
  if (!native) return;
  const supported: { surface: NonNullable<Paragraph["flowSurface"]>; shift: number }[] = [];
  for (const [id, target] of Object.entries(flow.measuredRuleGeometry)) {
    const item = native.fields.get(id), surface = item?.row.flowSurface;
    const sourceRule = target.surface.rule;
    if (!item || !surface?.rule || !sourceRule ||
      !Number.isFinite(target.centrePt) || item.row.runs.length !== 1 ||
      normalize(item.row.runs[0].text) !== normalize(target.text) ||
      Math.abs(surface.rowWidthMm - target.surface.rowWidthMm) > 1.1 ||
      Math.abs(surface.rule.heightMm - sourceRule.heightMm) > 0.25 ||
      surface.rule.color !== sourceRule.color) continue;
    const centreMm = surface.heightMm / 2 - surface.paddingYMm + (surface.rule.opticalOffsetMm ?? 0);
    const prediction = item.lineTop / TWIPS_PER_POINT + centreMm * 72 / 25.4;
    supported.push({ surface, shift: target.centrePt! - prediction });
  }
  if (supported.length < 4) return;
  const shifts = supported.map((item) => item.shift).sort((a, b) => a - b);
  const mid = shifts[Math.floor(shifts.length / 2)];
  if (finalNarrowProjection) {
    // A late spacing pass can move the already projected paragraph. Compare
    // the final narrow lane with the same painted browser rule, rather than
    // interpreting its first-pass coordinates as stable.
    if (supported.length !== 6 || supported.length !== Object.keys(flow.measuredRuleGeometry).length ||
      supported.some(({ surface, shift }) =>
        surface.rowWidthMm < 109.5 || surface.rowWidthMm > 110.5 || surface.paddingYMm ||
        surface.rule!.opticalOffsetMm === undefined || shift < 2.75 || shift > 3.75 ||
        Math.abs(shift - mid) > 0.6)) return;
  }
  // A series of shallow residuals from the same authored baseline may fall
  // below the normal tolerance for individual rows. Move the decorative rule
  // only when the whole unpadded group agrees and no earlier correction owns it.
  const coherentShallowLead =
    !finalNarrowProjection && import.meta.env.VITE_CV_FLOW_SMALL_CLASSIC_RUBRIC_CADENCE_LAB === "1" &&
    mid >= 0.60 && mid < 0.90 && supported.length >= 6 &&
    supported.length === Object.keys(flow.measuredRuleGeometry).length &&
    supported.every(({ surface, shift }) =>
      surface.paddingYMm === 0 && surface.rule!.opticalOffsetMm === undefined &&
      surface.rowWidthMm >= 168 && surface.rowWidthMm <= 172 &&
      shift >= 0.55 && shift <= 0.90 && Math.abs(shift - mid) <= 0.17);
  if (coherentShallowLead) {
    for (const { surface } of supported)
      surface.rule!.opticalOffsetMm = Math.round(mid) * 25.4 / 72;
    return;
  }
  if (Math.abs(mid) < 0.9 || Math.abs(mid) > 4.5 ||
    shifts.some((shift) => Math.sign(shift) !== Math.sign(mid) || Math.abs(shift - mid) > 1.35)) return;
  for (const { surface, shift } of supported) {
    const rounded = Math.round(shift * 2) / 2;
    const rule = surface.rule!;
    const existing = rule.opticalOffsetMm ?? 0;
    const limit = (surface.heightMm - rule.heightMm) / 2;
    rule.opticalOffsetMm = Math.max(-limit, Math.min(limit, existing + rounded * 25.4 / 72));
  }
}


/** Continue an already assigned two-page sidebar at the visible heading
 * datum. Use native cell padding, without moving its page or filling text. */
export function projectMeasuredSidebarContinuation(part: DocumentPart, flow: Flow) {
  if (part.id !== "cv" || part.layout.mode !== "sidebar" || flow.pages !== 2 ||
      !flow.measuredBaselinesByPage || flow.freeReference) return;
  const index = part.blocks.findIndex((block) => block.id === "cv.sidebar.continuation");
  const table = part.blocks[index], seam = part.blocks[index - 1];
  if (table?.kind !== "table" || table.position || table.bodyBoundary ||
      table.rows.length !== 1 || table.rows[0].cellRowSpans || table.rows[0].spanContactColumns ||
      table.rows[0].cells.length !== 3 || !table.rows[0].cellDecorations ||
      seam?.kind !== "page-break" || seam.id !== "cv.sidebar.page-break" || !seam.pageBreakBefore)
    return;
  const evidence = flow.measuredBaselinesByPage[1];
  const authored = new Map(evidence.map((field) => [field.id, field]));
  if (authored.size !== evidence.length || evidence.some((f) => !Number.isFinite(f.baselinePt) || f.lines > 2))
    return;
  const shadow = {...part, blocks: [table], page: {...part.page,
    margins: {...part.page.margins, top: part.page.margins.top + asMm(TWIPS_PER_POINT)}}};
  const native = measureNativeFlow(shadow, authored);
  if (!native) return;
  const shifts: number[] = [];
  for (const lane of [0, 2]) {
    const heading = walkBlocks(table.rows[0].cells[lane]).find((item) =>
      item.kind === "paragraph" && /^cv\.section\..+\.heading$/.test(item.id));
    if (heading?.kind !== "paragraph" || heading.runs.length !== 1) return;
    const first = authored.get(heading.id), predicted = native.fields.get(heading.id);
    if (!first || first.lines !== 1 || !predicted ||
        normalize(first.text) !== normalize(heading.runs[0].text)) return;
    shifts.push(Math.round(first.baselinePt * TWIPS_PER_POINT - predicted.baseline));
  }
  const before = table.rows[0].cellDecorations;
  if (shifts.some((shift) => shift < 100 || shift > 245) ||
      Math.abs(shifts[0] - shifts[1]) > 48 || !before[0] || !before[2]) return;
  const leadTwips = Math.min(...shifts) - 15;
  if (native.bottom + leadTwips + twips(5) >= twips(part.page.heightMm - part.page.margins.bottom) ||
      (flow.sidebarContinuationInkBottomMm ?? Infinity) + 5 >= part.page.heightMm - part.page.margins.bottom)
    return;
  table.rows[0].cellDecorations = before.map((paint, lane) =>
    (lane === 0 || lane === 2) && paint ? {
      ...paint, paddingTopMm: (paint.paddingTopMm ?? paint.paddingYMm ??
        table.decoration?.paddingYMm ?? 0) + asMm(leadTwips),
    } : paint);
}

/** Align the two opening rules in their existing continuation lanes.
 * Only the nonsemantic optical position is projected from the authored page. */
export function projectModernSidebarContinuationRulePaint(part: DocumentPart, flow: Flow) {
  const geometry = flow.measuredContinuationRuleGeometry, page = flow.measuredBaselinesByPage?.[1];
  if (part.id !== "cv" || part.layout.mode !== "sidebar" || part.layout.side !== "left" ||
      flow.pages !== 2 || flow.freeReference || !page || !geometry) return;
  const index = part.blocks.findIndex(b => b.id === "cv.sidebar.continuation");
  const table = part.blocks[index], seam = part.blocks[index - 1];
  if (table?.kind !== "table" || table.position || table.bodyBoundary || table.rows.length !== 1 ||
      table.rows[0].cells.length !== 3 || table.rows[0].cellRowSpans ||
      table.rows[0].spanContactColumns || !table.rows[0].cellDecorations ||
      table.rows[0].cells[1].length || seam?.kind !== "page-break" ||
      seam.id !== "cv.sidebar.page-break" || !seam.pageBreakBefore) return;
  const [left,, main] = table.rows[0].cells;
  if (left[0]?.id !== "cv.sidebar.side-story.continuation" ||
      main.length !== 1 || main[0].id !== "cv.section.referenzen") return;
  const fields = new Map(page.map(f => [f.id, f]));
  if (fields.size !== page.length) return;
  const shadow = {...part, blocks:[table], page:{...part.page,
    margins:{...part.page.margins, top:part.page.margins.top + asMm(TWIPS_PER_POINT)}}};
  const native = measureNativeFlow(shadow, fields);
  if (!native) return;
  const edits = [left, main].flatMap((lane, i) => {
    const id = i === 0 ? "cv.section.sprachen.heading" : "cv.section.referenzen.heading";
    const row = walkBlocks(lane).find(b => b.id === id);
    const d = native.fields.get(id), a = fields.get(id), target = geometry[id];
    const s = d?.row.flowSurface, desired = target?.surface;
    const rule = s?.rule, expected = desired?.rule;
    if (row?.kind !== "paragraph" || row !== d?.row || row.role !== "heading" ||
        row.runs.length !== 1 || !row.runs[0].style.allCaps || a?.lines !== 1 ||
        !target || !Number.isFinite(target.centrePt) || normalize(target.text) !== normalize(row.runs[0].text) ||
        !s || s.variant !== "rule" || s.spacingOwner !== "previous-block" || s.paddingXMm || s.paddingYMm ||
        !desired || !rule || !expected || rule.opticalOffsetMm !== undefined ||
        rule.color !== "1F2937" || expected.color !== rule.color ||
        Math.abs(s.rowWidthMm - (i === 0 ? 47.5 : 119)) > .2 ||
        Math.abs(s.rowWidthMm - desired.rowWidthMm) > .25 ||
        Math.abs(s.heightMm - desired.heightMm) > .15 ||
        Math.abs(rule.gapMm - expected.gapMm) > .11 ||
        Math.abs(rule.heightMm - expected.heightMm) > .08 ||
        Math.abs(rule.opacity - expected.opacity) > .02) return [];
    const centre = d.lineTop / TWIPS_PER_POINT + s.heightMm * 36 / 25.4;
    const lagPt = target.centrePt! - centre;
    if (lagPt < 2.3 || lagPt > 3.1) return [];
    // The native decorative canvas paints its geometry on an 8 px/mm grid.
    // Cap the compensation at the verified seven-pixel phase correction.
    const offset = Math.min(7, Math.round(lagPt * 25.4 / 72 * 8)) / 8;
    return [{rule, offset}];
  });
  if (edits.length !== 2) return;
  for (const {rule,offset} of edits) rule.opticalOffsetMm = offset;
}

/** Fit the visible width of short language/reference runs without
 * changing authored text, boldness, paragraph spacing, or line count. */
export function projectStockContinuationIdentityAdvance(part: DocumentPart, flow: Flow) {
  const source=flow.measuredBaselinesByPage?.[1];
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.pages !== 2 ||
      flow.freeReference || !source?.length) return;
  const cuts=part.blocks.flatMap((b,i)=>b.kind==="page-break" ? [i] : []);
  if (cuts.length!==1 || part.blocks[cuts[0]].id!=="cv.classic.page.2") return;
  const rows=walkBlocks(part.blocks.slice(cuts[0]+1));
  if (rows.filter(b=>b.kind==="paragraph" && validMeasuredContinuationListIndent(b)).length!==4) return;
  const data=new Map(source.map(f=>[f.id,f]));
  if (data.size !== source.length) return;
  const previous=new Set(walkBlocks(part.blocks.slice(0,cuts[0])).map(b=>b.id));
  const edits: {r: Paragraph["runs"][number]; pct: number}[]=[];
  for (const p of rows) {
    if (p.kind!=="paragraph" || p.runs.length!==1 || !p.exactLineHeightPt ||
        p.align!=="left" || p.role!=="body" || p.flowSurface || p.list ||
        p.controlPlacement || p.fieldControls || previous.has(p.id) ||
        !/^cv\.entry\.(sprachen:[^.]+\.(name|level)|referenzen:[^.]+\.(name|role|contact))$/.test(p.id))
      continue;
    const r=p.runs[0],s=r.style,m=data.get(p.id),pct=s.horizontalScalePct ?? 100;
    if (!m || m.lines!==1 || m.text!==r.text || m.firstWidthPt===undefined ||
        !Number.isFinite(m.firstWidthPt) || m.firstWidthPt<32 || m.firstWidthPt>123 ||
        pct!==100 || s.italic || s.underline || s.allCaps || s.backgroundColor || s.trackingPt ||
        /[\r\n\t]/.test(r.text)) continue;
    const adv=(s.bold ? cvPinnedBoldWordAdvance : cvPinnedRegularWordAdvance)(r.text);
    if (!adv) continue;
    const size=Math.round(s.sizePt*2)/2;
    if (size<9.5 || size>13) continue;
    const widths=adv.map(v=>v.full*size);
    const short=m.firstWidthPt;
    if (Math.min(...widths)<short+0.7 || Math.max(...widths)<short+2.8 ||
        Math.max(...widths)>short*1.23) continue;
    edits.push({r,pct:p.id.endsWith(".name") ? 97 : 96});
  }
  if (edits.length>7) return;
  for (const {r,pct} of edits) r.style={...r.style,horizontalScalePct:pct};
}

/** Check the full-width opening in front of the authored Masonry columns.
 * A sudden jump between immediately adjacent titles is not evidence that
 * every title needs the same optical lift. */
export function measuredMasonryOpeningTitleEvidence(part:DocumentPart, flow:Flow) {
  if (part.id!=="cv" || part.layout.mode!=="classic" || flow.pages!==1 || flow.freeReference ||
    !flow.measuredBaselines?.length) return;
  const split=part.blocks.findIndex(b=>
    (b.kind==="group" || b.kind==="table") && b.id.startsWith("cv.reading-columns:"));
  if (split<3) return;
  const before=part.blocks.slice(0,split);
  const found=flow.measuredBaselines;
  const map=new Map(found.map(p=>[p.id,p]));
  if (map.size!==found.length) return;
  const layout=measureNativeFlow({...part,blocks:before},map);
  if (!layout) return;
  const titleRows=[...layout.fields.values()].flatMap(({baseline,row})=>{
    const m=map.get(row.id);
    if (!m || m.lines!==1 || !Number.isFinite(m.baselinePt) || !row.exactLineHeightPt ||
      row.runs.length!==1 || !/^cv\.entry\.(schule|erfahrung):.+\.title$/.test(row.id) ||
      normalize(row.runs[0].text)!==normalize(m.text)) return [];
    return [{id:row.id,shift:baseline/20-m.baselinePt}];
  });
  const observed=titleRows.filter(x=>x.id.startsWith("cv.entry.erfahrung:"));
  if (observed.length<5 || observed.length>13) return;
  const steps=observed.slice(1).map((x,i)=>Math.abs(x.shift-observed[i].shift));
  const order=observed.map(x=>x.shift).sort((a,b)=>a-b), middle=order[Math.floor(order.length/2)];
  if (Math.max(...steps)>.66 || order[0]<-.65 || order.at(-1)!>2.2 ||
      middle<.08 || middle>1.65) return;
  return new Set(titleRows.filter((x)=>x.shift>=-.25 && x.shift<=1.8).map(x=>x.id));
}

/** Make text sit optically on its authored baseline within existing exact
 * editable lines. The immutable line heights still own page flow. */
export function projectMeasuredDatedInk(part: DocumentPart, flow: Flow, continuationOpening = false) {
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.pages !== 1 ||
      !flow.measuredBaselines || flow.freeReference) return;
  const proof = flow.measuredBaselines;
  const lookup = new Map(proof.map((r) => [r.id, r]));
  if (lookup.size !== proof.length || proof.some((e) => !Number.isFinite(e.baselinePt))) return;
  const plan = measureNativeFlow(part, lookup);
  if (!plan) return;
  const targets: { paragraph: Paragraph; shift: number; role: string }[] = [];
  for (const evidence of proof) {
    const name = evidence.id.match(/^cv\.entry\.(schule|erfahrung):.+\.(date|title|place|description)$/);
    if (!name || evidence.lines !== 1) continue;
    const datum = plan.fields.get(evidence.id);
    const p = datum?.row, run = p?.runs[0];
    if (!datum || !p || !run || p.runs.length !== 1 || !p.exactLineHeightPt ||
        p.list || p.flowSurface || run.style.baselineLiftHalfPt ||
        normalize(run.text) !== normalize(evidence.text) || /[\r\n]/.test(run.text))
      continue;
    targets.push({paragraph:p, role:name[2], shift:datum.baseline / 20 - evidence.baselinePt});
  }
  const body = targets.filter((item) => item.role === "title");
  if (body.length < 6 || body.length > 16) return;
  const sorted = body.map((item) => item.shift).sort((a,b)=>a-b);
  const median = sorted[Math.floor(sorted.length/2)];
  const range = sorted.at(-1)! - sorted[0];
  // An explicitly split opening can have a small cumulative drift, unlike
  // a compact single sheet. Accept that pattern only when all observed ink
  // is too low, not when the title median hides rows which already align.
  const distributedDrift = continuationOpening && range <= 3.7 && sorted[0] >= 1 &&
    body.length >= 8 && targets.every((item) => item.shift >= 0.65);
  if (median < 1 || median > 4.75 || (range > 2.7 && !distributedDrift) ||
      targets.some((item) => item.shift < -0.45 || item.shift > 6)) return;
  for (const { paragraph, shift, role } of targets) {
    const lift = Math.max(0, Math.min(role === "description" ? 5 : role === "date" ? 3 : 4,
      Math.round(shift * 1.7)));
    if (lift > 0)
      paragraph.runs[0].style = { ...paragraph.runs[0].style, baselineLiftHalfPt: lift };
  }
}

/** Correct jointly observed small single-line body type and low ink in
 * ordinary native date-table rows. Leave the exact flow, page assignment,
 * word boundaries and field ownership intact. */
export function projectReservedDatedDescriptionInk(part: DocumentPart, flow: Flow) {
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.freeReference ||
    ![1, 2].includes(flow.pages) || !flow.singleLineProseInk) return;
  const geometry = flow.measuredBaselinesByPage?.[0] ?? flow.measuredBaselines;
  if (!geometry?.length) return;
  const authored = new Map(geometry.map(x => [x.id,x]));
  if (authored.size !== geometry.length) return;
  const seam = part.blocks.findIndex(b=>b.kind === "page-break" && b.pageBreakBefore);
  if (flow.pages === 2 && seam < 4) return;
  const blocks = seam === -1 ? part.blocks : part.blocks.slice(0,seam);
  const model = measureNativeFlow({...part,blocks},authored);
  if (!model) return;
  const edits: { p: Paragraph; pct: number; sizePt: number }[] = [];
  for (const section of blocks) {
    if (section.kind !== "section" || section.width !== "full" || section.contentIndentMm ||
      !/^cv\.section\.(schule|erfahrung)$/.test(section.id)) continue;
    for (const table of walkBlocks(section.blocks)) {
      if (table.kind !== "table" || !table.id.endsWith(".dateRail") || table.position ||
        table.indentMm || table.rows.length !== 1 || table.rows[0].cells.length !== 2 ||
        table.rows[0].cellDecorations || table.rows[0].cellRowSpans || table.rows[0].spanContactColumns ||
        !table.columnWidthsMm?.[0]) continue;
      const p = table.rows[0].cells[1].at(-1);
      if (p?.kind !== "paragraph" || !p.id.endsWith(".description") || p.runs.length !== 1 ||
        !p.exactLineHeightPt || p.align !== "left" || p.list || p.flowSurface || p.fieldControls ||
        p.controlPlacement || !p.id.startsWith("cv.entry.")) continue;
      const f = authored.get(p.id), evidence = flow.singleLineProseInk[p.id], datum = model.fields.get(p.id);
      const r = p.runs[0], s = r.style;
      if (!f || !evidence || !datum || f.lines !== 1 || f.sizePt === undefined ||
        !Number.isFinite(f.sizePt) || !Number.isFinite(f.baselinePt) || evidence.text !== r.text ||
        !Number.isFinite(evidence.originToLastPt) || evidence.originToLastPt < 95 ||
        s.bold || s.italic || s.allCaps || s.baselineLiftHalfPt || Math.abs(s.trackingPt ?? 0) > .15 ||
        !/^(Arial|Trebuchet MS)$/.test(s.font) || /[\t\r\n]/.test(r.text)) continue;
      const size = Math.round(s.sizePt * 2) / 2;
      const next = size + .5;
      if (size < 9 || size > 11 || f.sizePt - size < .74 || f.sizePt - next < .24 ||
        p.exactLineHeightPt - next < 1.7) continue;
      const shift = datum.baseline / 20 - f.baselinePt;
      if (shift < .46 || shift > 1.6) continue;
      const w = cvPinnedRegularWordAdvance(r.text);
      if (!w) continue;
      const width = table.widthMm ?? part.page.widthMm - part.page.margins.left - part.page.margins.right;
      const [, valueWidth] = tableColumnWidths(table,width);
      const padding = table.decoration?.paddingXMm ?? 2;
      const useful = (valueWidth - 2 * padding - (p.indentMm ?? 0) - (p.rightIndentMm ?? 0)) * 72 / 25.4;
      const target = Math.round(evidence.originToLastPt / (next * (.7*w[0].prefix+.3*w[1].prefix))*100);
      const pct = Math.max(90,Math.min(108,target));
      if (useful < 298 || target < 86 || target > 113 ||
        w.some(a => a.full * next * pct /100 > useful-20)) continue;
      edits.push({p,pct,sizePt:next});
    }
  }
  // Very long descriptions with no paragraph tail already occupy a
  // compressed run of rows. Preserve this reserved compact rhythm rather
  // than adding heavier ink to all of its tightly spaced lines.
  const longCompact = edits.filter(({p})=>p.id.startsWith("cv.entry.erfahrung:"));
  if (longCompact.length >= 3 && longCompact.every(({p}) =>
    twips(p.afterMm) === 0 && (flow.singleLineProseInk?.[p.id]?.originToLastPt ?? 0) >= 320))
    return;
  // One isolated optical boundary isn't evidence of a consistent flow.
  if (edits.length < 2) return;
  for (const {p,pct,sizePt} of edits) {
    const r = p.runs[0];
    r.style = {...r.style,sizePt,horizontalScalePct:pct,baselineLiftHalfPt:1};
  }
}

/** Preserve the authored single-line rhythm in a dense, already fitted
 * full-width practice list. Refit only the ink: both native faces must fit
 * the same editable cell without affecting its exact line box. */
export function projectDensePracticeDescriptionInk(part: DocumentPart, flow: Flow) {
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.pages !== 1 ||
      flow.freeReference || !flow.singleLineProseInk ||
      part.blocks.some(b => b.kind === "page-break" && b.pageBreakBefore)) return;
  const geometry = flow.measuredBaselinesByPage?.[0] ?? flow.measuredBaselines;
  if (!geometry?.length) return;
  const authored = new Map(geometry.map(x => [x.id, x]));
  if (authored.size !== geometry.length) return;
  for (const section of part.blocks) {
    if (section.kind !== "section" || section.id !== "cv.section.erfahrung" ||
        section.width !== "full" || section.contentIndentMm) continue;
    const rows = walkBlocks(section.blocks).filter((node): node is TableBlock =>
      node.kind === "table" && /^cv\.entry\.erfahrung:.+\.dateRail$/.test(node.id));
    if (rows.length < 8) continue;
    const edits = rows.flatMap(table => {
      const row = table.rows[0];
      if (table.position || table.indentMm || table.rows.length !== 1 || row.cells.length !== 2 ||
          row.cellDecorations || row.cellRowSpans || row.spanContactColumns ||
          !table.columnWidthsMm?.[0]) return [];
      const p = row.cells[1].at(-1);
      if (p?.kind !== "paragraph" || p.id !== table.id.replace(/\.dateRail$/, ".description") ||
          p.runs.length !== 1 || !p.exactLineHeightPt || p.align !== "left" ||
          p.list || p.flowSurface || p.fieldControls || p.controlPlacement) return [];
      const r = p.runs[0], s = r.style, f = authored.get(p.id),
        ink = flow.singleLineProseInk?.[p.id];
      if (!f || f.lines !== 1 || f.sizePt === undefined || !Number.isFinite(f.sizePt) || !Number.isFinite(f.baselinePt) ||
          f.text !== r.text || !ink || ink.text !== r.text || !Number.isFinite(ink.originToLastPt) ||
          ink.originToLastPt <= 60 || s.bold || s.italic || s.allCaps ||
          s.baselineLiftHalfPt !== 1 || !/^(Arial|Trebuchet MS)$/.test(s.font) ||
          s.trackingPt || /[\t\r\n]/.test(r.text)) return [];
      const size = Math.round(s.sizePt * 2) / 2, next = size + .5;
      if (size < 9.5 || next > 10.5 || f.sizePt - size < .85 ||
          p.exactLineHeightPt - next < 1.8) return [];
      const adv = cvPinnedRegularWordAdvance(r.text);
      if (!adv) return [];
      const width = table.widthMm ?? part.page.widthMm - part.page.margins.left - part.page.margins.right;
      const [, cell] = tableColumnWidths(table, width);
      const useful = (cell - 2 * (table.decoration?.paddingXMm ?? 2) -
        (p.indentMm ?? 0) - (p.rightIndentMm ?? 0)) * 72 / 25.4;
      const existingScale = s.horizontalScalePct ?? 100;
      const existing = adv.map(a => a.prefix * size * existingScale / 100);
      const native = .68 * existing[0] + .32 * existing[1];
      if (Math.abs(existing[0] - existing[1]) > 28 ||
          (Math.abs(native - ink.originToLastPt) > 16 &&
           Math.abs(existing[0] - ink.originToLastPt) > 14)) return [];
      const pct = Math.round(existingScale * ink.originToLastPt / native * size / next);
      if (pct < 90 || pct > 112 || useful < 298 ||
          adv.some(a => a.full * next * pct / 100 > useful - 13)) return [];
      return [{ r, sizePt: next, pct }];
    });
    // Do not alter isolated runs among unproven or genuinely wrapped rows.
    if (edits.length < Math.max(7, Math.ceil(rows.length * .8))) continue;
    for (const {r, sizePt, pct} of edits)
      r.style = {...r.style, sizePt, horizontalScalePct: pct, baselineLiftHalfPt: 2};
  }
}

/** Dense single-sheet Ledger uses short native line boxes. Reconcile only
 * the optically early ink, not the font, line height or editable text. */
export function projectDenseLedgerDatedInk(part: DocumentPart, flow: Flow) {
  if (part.id!=="cv" || part.layout.mode!=="classic" || flow.pages!==1 ||
      flow.freeReference || !flow.tightPages?.includes(1) || !flow.measuredBaselines?.length ||
      walkBlocks(part.blocks).some((b)=>b.kind==="image" || b.kind==="page-break")) return;
  const seen=new Map(flow.measuredBaselines.map((e)=>[e.id,e]));
  if (seen.size!==flow.measuredBaselines.length) return;
  const model=measureNativeFlow(part,seen);
  if (!model) return;
  const candidates:{p:Paragraph; amount:number; title:boolean}[]=[];
  for (const [id,row] of model.fields) {
    const m=id.match(/^cv\.entry\.(schule|erfahrung):.+\.(date|title|place|description)$/);
    if (!m) continue;
    const f=seen.get(id), p=row.row, r=p.runs[0];
    if (!f || !Number.isFinite(f.baselinePt) || !Number.isFinite(f.sizePt) ||
       f.sizePt!<9 || f.sizePt!>12 || f.lines!==1 || p.role!=="body" ||
       p.align!=="left" || p.runs.length!==1 || !r || p.list || p.flowSurface ||
       r.style.baselineLiftHalfPt!==undefined || r.style.horizontalScalePct || r.style.trackingPt ||
       Math.round(r.style.sizePt*2)!==16 || !p.exactLineHeightPt ||
       p.exactLineHeightPt<10 || p.exactLineHeightPt>12.1 ||
       normalize(r.text)!==normalize(f.text) || /[\r\n\t]/.test(r.text)) continue;
    const deficit=row.baseline/20-f.baselinePt;
    if (deficit>-.68 || deficit<-3.65) continue;
    const amount=Math.round(deficit*1.6);
    if (amount<-6 || amount>-2) continue;
    candidates.push({p,amount,title:m[2]==="title"});
  }
  const titles=candidates.filter((r)=>r.title).map((r)=>r.amount);
  if (titles.length<9 || titles.length>12 || candidates.length<24 || candidates.length>34 ||
     Math.min(...titles)<-4 || Math.max(...titles)>-2) return;
  for (const {p,amount} of candidates) {
    p.runs[0].style={...p.runs[0].style,baselineLiftHalfPt:amount};
  }
}

/** Repeated one-line practice labels in a measured photo sidebar may sit
 * a couple of points low. Move only native ink in the visually proven rows. */
export function projectPhotoSidebarDatedInk(part:DocumentPart, flow:Flow) {
  const measured=flow.photoSidebarDatedInk;
  if(part.id!=="cv" || part.layout.mode!=="sidebar" ||
    !measured || flow.pages<1 || flow.pages>2 || flow.freeReference ||
    (flow.pages===1 ? part.layout.side!=="right" : part.layout.side!=="left")) return;
  const table=part.blocks.find((b)=>b.id==="cv.sidebar");
  if(table?.kind!=="table" || table.position || table.rows.length!==1 ||
    table.rows[0].cells.length!==3 || table.rows[0].cellRowSpans ||
    table.rows[0].spanContactColumns) return;
  const main=walkBlocks(table.rows[0].cells[part.layout.side==="right"?0:2]);
  const expected=main.find((b)=>b.id==="cv.section.erfahrung");
  if(expected?.kind!=="section" || expected.width!=="full" ||
      expected.blocks.length<6 || expected.blocks.length>9) return;
  const proof=new Map(measured.map((q)=>[q.id,q]));
  if(proof.size!==measured.length) return;
  const seam=part.blocks.findIndex((b)=>b.kind==="page-break" && b.pageBreakBefore);
  if((flow.pages===1 && seam>=0) || (flow.pages===2 && seam<1)) return;
  const native=measureNativeFlow(flow.pages===1 ? part :
    {...part,blocks:part.blocks.slice(0,seam)},proof);
  const name=native?.fields.get("cv.person.name"), nameMark=proof.get("cv.person.name");
  if(!native || !name || !nameMark || nameMark.lines!==1 ||
    Math.abs(name.baseline/20-nameMark.baselinePt)>2.6) return;
  const candidates:{p:Paragraph;diff:number;role:string}[]=[];
  let neutralFront=false;
  for(const p of walkBlocks(expected.blocks)){
    if(p.kind!=="paragraph" || p.runs.length!==1 || p.role!=="body" ||
      p.align!=="left" || !p.exactLineHeightPt || p.list || p.flowSurface) continue;
    const type=p.id.match(/^cv\.entry\.erfahrung:.+\.(date|title|place)$/)?.[1];
    const f=proof.get(p.id), predicted=native.fields.get(p.id), r=p.runs[0];
    if(!type || !f || f.lines!==1 || !predicted || r.style.baselineLiftHalfPt!==undefined ||
      normalize(f.text)!==normalize(r.text) || /[\r\n\t]/.test(r.text) ||
      Math.abs(p.exactLineHeightPt-(type==="date"?11.95:type==="title"?13.91:12.45))>0.08)
      continue;
    const diff=predicted.baseline/20-f.baselinePt;
    if(!Number.isFinite(diff)) return;
    if(type==="title" && Math.abs(diff)<0.85) neutralFront=true;
    if(diff>=1.25&&diff<=3.75) candidates.push({p,diff,role:type});
  }
  const titles=candidates.filter((x)=>x.role==="title").map((x)=>x.diff);
  const dates=candidates.filter((x)=>x.role==="date").map((x)=>x.diff);
  // A neutral lead and repeated following onset distinguish a real styling
  // mismatch from moving the whole section or overwriting a user's edit.
  if(!neutralFront || titles.length<4 || titles.length!==dates.length ||
      Math.max(...titles)-Math.min(...titles)>0.5 ||
      Math.max(...dates)-Math.min(...dates)>0.55 ||
      candidates.length<10 || candidates.length>25) return;
  for(const {p,diff} of candidates)
    p.runs[0].style={...p.runs[0].style,baselineLiftHalfPt:Math.max(2,Math.min(6,Math.round(diff*1.45)))};
}

/** Preserve the authored width of short bold titles in the stock right
 * photo sidebar without changing their editable row heights or pitch. */
export function projectSerioesSidebarDatedTitleWidth(part: DocumentPart, flow: Flow) {
  if (part.id !== "cv" || part.layout.mode !== "sidebar" || part.layout.side !== "right" ||
      flow.pages !== 1 || flow.freeReference || !flow.photoSidebarDatedInk?.length) return;
  const table = part.blocks.find(b => b.id === "cv.sidebar");
  if (table?.kind !== "table" || table.position || table.rows.length !== 1 ||
      table.rows[0].cells.length !== 3 || table.rows[0].cellRowSpans ||
      table.rows[0].spanContactColumns) return;
  const main = walkBlocks(table.rows[0].cells[0]);
  const scope = main.filter(b => b.id === "cv.section.schule" || b.id === "cv.section.erfahrung");
  if (scope.length !== 2 || scope.some(b => b.kind !== "section" || b.width !== "full")) return;
  const candidates: Paragraph[] = [];
  for (const section of scope) {
    if (section.kind !== "section") return;
    for (const rail of walkBlocks(section.blocks)) {
      if (rail.kind !== "table" || !rail.id.endsWith(".dateRail")) continue;
      if (rail.position || rail.rows.length !== 1 || rail.rows[0].cells.length !== 2 ||
          rail.rows[0].cellRowSpans || rail.rows[0].spanContactColumns) return;
      const p = rail.rows[0].cells[1][0];
      if (p?.kind !== "paragraph" || !p.id.endsWith(".title") || p.runs.length !== 1 ||
          p.role !== "body" || p.align !== "left" || p.list || p.flowSurface ||
          Math.round((p.exactLineHeightPt ?? 0) * 20) !== 278 || twips(p.afterMm) !== 18) return;
      const r = p.runs[0], proof = flow.photoSidebarDatedInk.filter(b => b.id === p.id);
      const width = cvRegularNativeAdvance(r.text, 12.5);
      if (proof.length !== 1 || proof[0].lines !== 1 || proof[0].text.trim() !== r.text.trim() ||
          !(proof[0].sizePt && proof[0].sizePt >= 12.5 && proof[0].sizePt <= 14) ||
          Math.round(r.style.sizePt * 2) !== 25 || !r.style.bold || r.style.italic ||
          r.style.trackingPt || r.style.horizontalScalePct || r.style.allCaps ||
          !/^(Trebuchet MS|Arial)$/i.test(r.style.font) || !width ||
          width.some(f => f.full * 12.5 * 1.18 > 215)) return;
      candidates.push(p);
    }
  }
  if (candidates.length !== 7) return;
  for (const p of candidates) {
    const r = p.runs[0];
    r.style = { ...r.style, horizontalScalePct: 90 };
  }
}

/** Match relative spacing between the continuation's short editable rubrics.
 * Both transitions must be measured. Leave a custom or incomplete story alone. */
export function projectSidebarContinuationReadingRhythm(part: DocumentPart, flow: Flow) {
  if (part.id !== "cv" || part.layout.mode !== "sidebar" || flow.pages !== 2 ||
    !flow.measuredBaselinesByPage?.[1] || flow.freeReference) return;
  const side = part.layout.side === "right" ? 2 : 0;
  const i = part.blocks.findIndex((b) => b.id === "cv.sidebar.continuation");
  const table = part.blocks[i], seam = part.blocks[i - 1];
  if (table?.kind !== "table" || table.position || table.bodyBoundary || table.rows.length !== 1 ||
      table.rows[0].cells.length !== 3 || table.rows[0].cellRowSpans || table.rows[0].spanContactColumns ||
      seam?.kind !== "page-break" || !seam.pageBreakBefore || seam.id !== "cv.sidebar.page-break") return;
  const story = walkBlocks(table.rows[0].cells[side]);
  const sectionIds = story.filter((b) => b.kind === "section").map((b) => b.id);
  if (sectionIds.join("|") !== "cv.section.sprachen|cv.section.hobbys|cv.section.staerken") return;
  const headings = ["sprachen", "hobbys", "staerken"].map((key) =>
    story.find((b) => b.id === `cv.section.${key}.heading`));
  const [lang, hobby, strength] = headings;
  if (lang?.kind !== "paragraph" || hobby?.kind !== "paragraph" || strength?.kind !== "paragraph" ||
    ![lang, hobby, strength].every((heading) =>
      heading.exactLineHeightPt !== undefined && !heading.flowSurface) ||
    ![lang, hobby, strength].every((h) => h.align === "left" && !h.list && h.runs.length === 1)) return;
  if (story.indexOf(lang) >= story.indexOf(hobby) || story.indexOf(hobby) >= story.indexOf(strength)) return;
  const langParagraphs = story.slice(story.indexOf(lang) + 1, story.indexOf(hobby))
    .filter((b): b is Paragraph => b.kind === "paragraph");
  const hobbyParagraphs = story.slice(story.indexOf(hobby) + 1, story.indexOf(strength))
    .filter((b): b is Paragraph => b.kind === "paragraph");
  const firstLang = langParagraphs[0], lastLang = langParagraphs.at(-1), firstHobby = hobbyParagraphs[0];
  if (langParagraphs.length !== 4 || hobbyParagraphs.length !== 2 ||
      !firstLang?.id.endsWith(".name") || !lastLang?.id.endsWith(".level") ||
      !firstHobby?.id.startsWith("cv.entry.hobbys:")) return;
  const evidence = flow.measuredBaselinesByPage[1];
  const authored = new Map(evidence.map((field) => [field.id, field]));
  if (authored.size !== evidence.length) return;
  const shadow = {...part, blocks: [table], page: {...part.page,
    margins: {...part.page.margins, top: part.page.margins.top + asMm(TWIPS_PER_POINT)}}};
  const native = measureNativeFlow(shadow, authored);
  if (!native) return;
  const pairedGap = (a: Paragraph, b: Paragraph) => {
    const ca = authored.get(a.id), cb = authored.get(b.id);
    const na = native.fields.get(a.id), nb = native.fields.get(b.id);
    if (!ca || !cb || !na || !nb || ca.lines !== 1 || cb.lines !== 1 ||
        normalize(ca.text) !== normalize(a.runs.map((r) => r.text).join("")) ||
        normalize(cb.text) !== normalize(b.runs.map((r) => r.text).join(""))) return;
    return Math.round((cb.baselinePt - ca.baselinePt) * TWIPS_PER_POINT - (nb.baseline - na.baseline));
  };
  const first = pairedGap(lang, firstLang), second = pairedGap(lastLang, firstHobby);
  // Tight ordinary sidebars do not have room for these optional transitions.
  if (first === undefined || second === undefined || first < 45 || first > 160 ||
    second < 40 || second > 145 || !Number.isFinite(flow.sidebarContinuationInkBottomMm)) return;
  // The grouped native lane spends part of a paragraph gap at the first
  // boundary. Recover at most 1.5 pt there; the second budget is raw.
  const a = Math.min(135, first + 30), b = Math.min(80, second);
  if (native.bottom + a + b + twips(5) >= twips(part.page.heightMm - part.page.margins.bottom) ||
      (flow.sidebarContinuationInkBottomMm ?? Infinity) + asMm(a + b) + 5 >=
        part.page.heightMm - part.page.margins.bottom) return;
  lang.afterMm += asMm(a);
  hobby.afterMm += asMm(b);
}

/** Reproject a visibly undersized name and its adjacent contact group only
 * after the same native flow model proves that the body stays anchored. */
export function projectMeasuredClassicShortNamePitch(part: DocumentPart, flow: Flow) {
  const proof = flow.classicCompactNamePitch;
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.pages !== 1 ||
      !proof || !flow.measuredBaselines?.length || flow.freeReference ||
      ![proof.sizePt, proof.linePt, proof.textWidthPt].every(Number.isFinite) ||
      proof.sizePt < 31.8 || proof.sizePt > 33 || proof.linePt < 31.5 || proof.linePt > 34 ||
      walkBlocks(part.blocks).some((b) => b.kind === "image" || b.kind === "page-break")) return;
  const authored = new Map(flow.measuredBaselines.map((r) => [r.id,r]));
  if (authored.size !== flow.measuredBaselines.length) return;
  const estimated = measureNativeFlow(part, authored);
  if (!estimated) return;
  const titleId = "cv.documentTitle", nameId = "cv.person.name", addrId = "cv.person.address",
    schoolId = "cv.section.schule.heading";
  const [title,name,address,school] = [titleId,nameId,addrId,schoolId].map((id) => estimated.fields.get(id));
  if (!title || !name || !address || !school) return;
  for (const [id, field] of [[titleId,title],[nameId,name],[addrId,address],[schoolId,school]] as const) {
    const text = field.row.runs.map((r) => r.text).join("");
    const wanted = authored.get(id);
    if (!wanted || wanted.lines !== 1 || !Number.isFinite(wanted.baselinePt) ||
        normalize(text) !== normalize(wanted.text)) return;
  }
  const targetTop = (id: string) => authored.get(id)!.baselinePt * TWIPS_PER_POINT;
  if (Math.abs(targetTop(schoolId) - school.baseline) > 26 ||
      normalize(name.row.runs.map((r) => r.text).join("")) !== normalize(proof.name) ||
      normalize(school.row.runs.map((r) => r.text).join("")) !== normalize(proof.school) ||
      school.row.flowSurface?.spacingOwner || school.row.beforeMm < 0 ||
      title.row.role !== "title" || name.row.role !== "heading" ||
      name.row.align !== "left" || name.row.list || name.row.flowSurface ||
      !name.row.exactLineHeightPt || name.row.exactLineHeightPt < 28 || name.row.exactLineHeightPt > 32.5 ||
      name.row.runs.length < 1 || name.row.runs.length > 3 ||
      name.row.runs.some((r) => !r.style.bold || r.style.italic || r.style.baselineLiftHalfPt ||
        r.style.horizontalScalePct || r.style.sizePt > proof.sizePt - 2 || r.style.sizePt < proof.sizePt - 4.5))
    return;
  const spanPt = (part.page.widthMm - part.page.margins.left - part.page.margins.right) * 72 / 25.4;
  if (!Number.isFinite(spanPt) || proof.textWidthPt < 65 || proof.textWidthPt > spanPt * 0.55) return;
  const size = Math.floor(proof.sizePt);
  const nextPitch = Math.max(name.row.exactLineHeightPt, size);
  const pitchDelta = Math.round(nextPitch * TWIPS_PER_POINT) - name.pitch;
  const nameDeficit = targetTop(nameId) - name.baseline;
  const contactDeficit = targetTop(addrId) - address.baseline;
  if (nameDeficit < 70 || nameDeficit > 175 || contactDeficit < 30 || contactDeficit > 150) return;
  const nameLead = Math.min(92, Math.max(64, Math.round(nameDeficit - pitchDelta * FIXED_LINE_BASELINE)));
  const desiredContact = Math.min(40, Math.max(30, Math.round((contactDeficit - 20) / 5) * 5));
  const nameAfter = twips(name.row.afterMm) - nameLead - pitchDelta + desiredContact;
  const priorSchool = twips(school.row.beforeMm);
  if (nameAfter < 20 || priorSchool - desiredContact < 0 || pitchDelta < 0 || pitchDelta > 80) return;
  const saved = {
    titleAfter: title.row.afterMm, pitch: name.row.exactLineHeightPt,
    nameAfter: name.row.afterMm, schoolBefore: school.row.beforeMm, styles: name.row.runs.map((r) => r.style),
  };
  title.row.afterMm += asMm(nameLead);
  name.row.exactLineHeightPt = nextPitch;
  name.row.afterMm = asMm(nameAfter);
  school.row.beforeMm = asMm(priorSchool - desiredContact);
  for (const r of name.row.runs) r.style = { ...r.style, sizePt: size };
  const revised = measureNativeFlow(part, authored);
  const finalSchool = revised?.fields.get(schoolId);
  const finalName = revised?.fields.get(nameId);
  const finalAddress = revised?.fields.get(addrId);
  if (!revised || !finalSchool || !finalName || !finalAddress ||
      Math.abs(finalSchool.baseline - school.baseline) > 1 ||
      Math.abs(revised.bottom - estimated.bottom) > 1 ||
      Math.abs(targetTop(nameId) - finalName.baseline) >= Math.abs(nameDeficit) ||
      Math.abs(targetTop(addrId) - finalAddress.baseline) >= Math.abs(contactDeficit)) {
    title.row.afterMm = saved.titleAfter;
    name.row.exactLineHeightPt = saved.pitch;
    name.row.afterMm = saved.nameAfter;
    school.row.beforeMm = saved.schoolBefore;
    name.row.runs.forEach((r,i) => {r.style = saved.styles[i];});
  }
}

/** Position the stock editable name ink from the authored opening's baseline
 * while retaining its exact row, font, neighboring contacts and portrait. */
export function projectStockClassicNameInk(part: DocumentPart, flow: Flow, portrait: boolean) {
  const proof=flow.measuredBaselines;
  if (part.id!=="cv" || part.layout.mode!=="classic" || flow.pages!==1 || flow.freeReference ||
      !proof?.length) return;
  const authored=new Map(proof.map(f=>[f.id,f]));
  if (authored.size!==proof.length) return;
  const index=part.blocks.findIndex(b=>b.id==="cv.person.name");
  const title=part.blocks[index-1], name=part.blocks[index], contact=part.blocks[index+1];
  const img=walkBlocks(part.blocks).filter(b=>b.kind==="image");
  if (portrait ? img.length!==1 || img[0].id!=="cv.person.photo" : img.length!==0) return;
  if (title?.kind!=="paragraph" || title.id!=="cv.documentTitle" ||
      name?.kind!=="paragraph" || name.role!=="heading" || name.align!=="left" ||
      name.list || name.flowSurface || name.beforeMm || name.runs.length!==3 ||
      contact?.kind!=="section" || contact.id!=="cv.section.person") return;
  const pitch=Math.round((name.exactLineHeightPt??0)*20);
  if (portrait ? ![580,640].includes(pitch) : pitch!==640) return;
  const ink=pitch===580?58:64;
  if (name.runs.some(({style})=>!style.bold || style.italic || style.allCaps ||
      style.horizontalScalePct || style.baselineLiftHalfPt!==undefined ||
      Math.round(style.sizePt*2)!==ink || !/^(Arial|Trebuchet MS)$/i.test(style.font) ||
      !Number.isFinite(style.trackingPt) || style.trackingPt! > -.5 || style.trackingPt! < -1.1)) return;
  const tt=authored.get(title.id),tn=authored.get(name.id),ta=authored.get("cv.person.address");
  if (!tt || !tn || !ta || [tt,tn,ta].some(f=>f.lines!==1 || !Number.isFinite(f.baselinePt+f.xPt!)) ||
      normalize(tn.text)!==normalize(name.runs.map(r=>r.text).join("")) ||
      normalize(tt.text)!==normalize(title.runs.map(r=>r.text).join("")) ||
      Math.abs(tt.xPt!-tn.xPt!)>.4 || Math.abs(ta.xPt!-tn.xPt!)>.4 ||
      (portrait ? tn.xPt!<140 || tn.xPt!>158 : tn.xPt!<78 || tn.xPt!>86) ||
      !(tn.sizePt && tn.sizePt>=32 && tn.sizePt<=33)) return;
  const native=measureNativeFlow(part,authored);
  const here=native?.fields.get(name.id), next=native?.fields.get("cv.person.address");
  if (!here || !next || next.baseline<=here.baseline) return;
  const deficit=tn.baselinePt-here.baseline/20;
  if (portrait ? deficit<3.6 || deficit>4.55 : deficit<1.3 || deficit>1.75) return;
  const shift=portrait ? (pitch===640?7:6) : 4;
  if ((next.baseline-here.baseline)/20-shift*.6<19 ||
      Math.abs(ta.baselinePt-next.baseline/20)>3.2) return;
  name.stockClassicNameOptics=true;
  for (const r of name.runs) r.style={...r.style,baselineLiftHalfPt:-shift};
}


/** Keep the school title within its authored lane in the decorated Edel
 * Dark CV. Existing line box and native alignment remain unchanged. */
export function projectEdelDarkSchoolTitleWidth(part: DocumentPart, flow: Flow): void {
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.pages !== 2 ||
      flow.freeReference || flow.measuredBaselinesByPage?.length !== 2) return;
  const seam = part.blocks.findIndex(b => b.kind === "page-break" && b.id === "cv.classic.page.2");
  if (seam < 1) return;
  const opening = part.blocks.slice(0,seam);
  const school = opening.find(b => b.id === "cv.section.schule");
  if (school?.kind !== "section" || school.width !== "full" || school.blocks.length !== 1 ||
      walkBlocks(opening).some(b => b.kind === "image")) return;
  const item = school.blocks[0];
  if (item.kind !== "entry") return;
  const row = walkBlocks(item.blocks).find(b => b.id === item.id + ".title");
  if (row?.kind !== "paragraph" || row.runs.length !== 1 || row.align !== "left" || row.list ||
      row.flowSurface || Math.round((row.exactLineHeightPt ?? 0) * 20) !== 312) return;
  const fields = flow.measuredBaselinesByPage[0], authored = fields.find(f => f.id === row.id);
  const run = row.runs[0], st = run.style;
  if (!authored || authored.lines !== 1 || !authored.firstWidthPt ||
      normalize(authored.text) !== normalize(run.text) || st.sizePt !== 10.5 ||
      !st.bold || st.allCaps || st.italic || st.underline || st.trackingPt || st.backgroundColor ||
      st.baselineLiftHalfPt != null || st.horizontalScalePct !== 129) return;
  const advance = cvPinnedBoldWordAdvance(run.text);
  if (!advance) return;
  const target = authored.firstWidthPt, current = 129;
  const unscaled = advance.map(face => face.full * st.sizePt);
  const fit = Math.round(target * 100 / unscaled[0]);
  if (target < 115 || fit < 115 || fit > 123 || unscaled.some(w =>
      w * current / 100 < target + 4 || w * current / 100 > target + 34 ||
      Math.abs(w * fit / 100 - target) > Math.abs(w * current / 100 - target) - 2)) return;
  const geometry = measureNativeFlow({...part,blocks:opening},new Map(fields.map(f => [f.id,f])),true);
  const position = geometry?.fields.get(row.id);
  const lane = position?.laneWidthMm;
  if (!lane || unscaled.some(w => w * current / 100 + 5 > lane * 72 / 25.4)) return;
  run.style = {...st,horizontalScalePct:fit};
  // Both supported faces showed the same residual on this fixed line box.
  // Use the visible DOM baseline, not the PDF's selectable-text overlay.
  if (import.meta.env.VITE_CV_EDEL_DARK_SCHOOL_GRID_PILOT !== "1" || !position) return;
  const boxBaselinePt = position.baseline / 20;
  const residualPt = boxBaselinePt - authored.baselinePt;
  if (residualPt < .95 || residualPt > 1.32 || position.pitch !== 312) return;
  applyVerifiedSharedSingleLineLift(row, {text:authored.text,
    authoredBaselinePt:authored.baselinePt, boxBaselinePt,
    pitchTwips:position.pitch, originalHalfPt:0});
}

/** Match the small Human CV eyebrow without altering its editable line box.
 * The browser renders the default heading in spaced uppercase muted text. */
export function projectHumanClassicTitle(part: DocumentPart, flow: Flow): void {
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.pages !== 2 ||
      flow.freeReference || flow.measuredBaselinesByPage?.length !== 2) return;
  const seam = part.blocks.findIndex(b => b.kind === "page-break" && b.id === "cv.classic.page.2");
  if (seam < 1) return;
  const blocks = walkBlocks(part.blocks.slice(0,seam));
  if (blocks.some(b => b.kind === "image")) return;
  const title = blocks.find(b => b.id === "cv.documentTitle");
  const observed = flow.measuredBaselinesByPage[0].find(b => b.id === "cv.documentTitle");
  if (title?.kind !== "paragraph" || title.role !== "title" || title.align !== "left" ||
      title.runs.length !== 1 || !title.exactLineHeightPt || title.rightIndentMm ||
      !observed || observed.lines !== 1 || !observed.firstWidthPt ||
      observed.firstWidthPt < 75 || observed.firstWidthPt > 105) return;
  const run = title.runs[0], st = run.style;
  if (run.text !== "Lebenslauf" || normalize(observed.text) !== normalize(run.text) ||
      st.sizePt !== 13.5 || !st.bold || st.italic || st.underline || st.allCaps ||
      st.backgroundColor || st.trackingPt || st.baselineLiftHalfPt != null) return;
  run.style = { ...st, color: "757575", allCaps: true, trackingPt: 1 };
}

/** Retain the fixed title line and contact rhythm when the native Human
 * name glyphs are undersized. Derive the fallback-safe width from the
 * actual authored name, not a fixed name string or manually fitted title. */
export function projectHumanMeasuredOpeningName(part:DocumentPart,flow:Flow) {
  const page=flow.measuredBaselinesByPage?.[0];
  if(part.id!=="cv"||part.layout.mode!=="classic"||flow.pages!==2||
     flow.freeReference||!page||flow.measuredBaselinesByPage?.length!==2)return;
  const seam=part.blocks.findIndex(b=>b.kind==="page-break"&&b.id==="cv.classic.page.2");
  if(seam<0)return;
  const all=walkBlocks(part.blocks.slice(0,seam));
  if(all.some(b=>b.kind==="image"))return;
  const para=all.find(b=>b.id==="cv.person.name");
  if(para?.kind!=="paragraph"||para.role!=="heading"||para.align!=="left"||
     para.list||para.flowSurface||![1,3].includes(para.runs.length)||para.rightIndentMm||
     Math.round((para.exactLineHeightPt??0)*20)!==601)return;
  const text=para.runs.map(r=>r.text).join("");
  if(para.runs.some(({style})=>Math.round(style.sizePt*2)!==48||!style.bold||style.italic||style.allCaps||
     style.underline||style.backgroundColor||style.trackingPt||style.horizontalScalePct||
     style.baselineLiftHalfPt!==undefined||!/^Arial$|^Trebuchet MS$/.test(style.font)))return;
  const source=page.find(f=>f.id==="cv.person.name"),addr=page.find(f=>f.id==="cv.person.address");
  if(!source||!addr||source.lines!==1||addr.lines!==1||normalize(source.text)!==normalize(text)||
     !source.firstWidthPt||!source.sizePt||source.sizePt<30||
     source.xPt==null||addr.xPt==null||Math.abs(addr.xPt-source.xPt)>.4||
     addr.baselinePt-source.baselinePt<20)return;
  const advance=cvPinnedBoldWordAdvance(text);
  if(!advance||advance.length!==2)return;
  const target=27, expected=advance[0].full*target;
  const scale=Math.round(source.firstWidthPt*100/expected);
  const available=(part.page.widthMm-part.page.margins.left-part.page.margins.right-(para.indentMm??0))*72/25.4;
  if(scale<93||scale>106||Math.abs(source.firstWidthPt-expected*scale/100)>1.25||
     Math.abs(source.firstWidthPt-advance[0].full*24)<6||
     advance.some(a=>Math.max(a.full*24,a.full*target*scale/100)+9>available)||
     source.firstWidthPt+9>available)return;
  for(const run of para.runs)run.style={...run.style,sizePt:target,horizontalScalePct:scale};
}

/** When the author has one measured name line, do not let a wider native
 * font create a second header line and move every subsequent entry. */
export function fitHumanObservedLongOpeningName(part:DocumentPart,flow:Flow) {
  const page=flow.measuredBaselinesByPage?.[0];
  if(part.id!=="cv"||part.layout.mode!=="classic"||flow.pages!==2||
     flow.freeReference||!page||flow.measuredBaselinesByPage?.length!==2)return;
  const seam=part.blocks.findIndex(b=>b.kind==="page-break"&&b.id==="cv.classic.page.2");
  if(seam<0)return;
  const all=walkBlocks(part.blocks.slice(0,seam));
  if(all.some(b=>b.kind==="image"))return;
  const title=all.find(b=>b.id==="cv.person.name");
  if(title?.kind!=="paragraph"||title.role!=="heading"||title.align!=="left"||
     title.list||title.flowSurface||![1,3].includes(title.runs.length)||
     Math.round((title.exactLineHeightPt??0)*20)!==480)return;
  const text=title.runs.map(r=>r.text).join("");
  if(title.runs.some(({style})=>Math.round(style.sizePt*2)!==48||!style.bold||style.italic||style.allCaps||
     style.underline||style.backgroundColor||style.trackingPt||style.horizontalScalePct||
     style.baselineLiftHalfPt!==undefined||!/^Arial$|^Trebuchet MS$/.test(style.font)))return;
  const phrase=page.find(f=>f.id==="cv.person.name");
  if(!phrase||phrase.lines!==1||!phrase.firstWidthPt||normalize(phrase.text)!==normalize(text))return;
  const authoredWidthPt=phrase.firstWidthPt;
  const advance=cvPinnedBoldWordAdvance(text,18);
  if(!advance||advance.length!==2)return;
  const lane=(part.page.widthMm-part.page.margins.left-part.page.margins.right-
      (title.indentMm??0)-(title.rightIndentMm??0))*72/25.4;
  if(!Number.isFinite(lane)||lane<420||authoredWidthPt<lane*.72||
    authoredWidthPt+8>lane||advance[0].full*24<lane+4)return;
  const options=[24,23.5,23,22.5,22].flatMap(size=>{
    const pct=Math.round(100*authoredWidthPt/(advance[0].full*size));
    if(pct<90||pct>100||advance.some(a=>a.full*size*pct/100+8>lane))return [];
    return [{size,pct}];
  });
  const next=options[0];
  if(!next)return;
  for(const r of title.runs)r.style={...r.style,sizePt:next.size,horizontalScalePct:next.pct};
}
/** Reconcile shrunken native name ink without changing the story height.
 * The editable name retains its paragraph, font, size, and wrap geometry. */
export function projectMeasuredCompactNameInk(part: DocumentPart, flow: Flow) {
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.freeReference ||
      flow.pages < 1 || flow.pages > 2) return;
  const authored = flow.measuredBaselinesByPage?.[0] ?? flow.measuredBaselines;
  if (!authored?.length || part.blocks.some((b) => b.kind === "image")) return;
  const firstBreak = part.blocks.findIndex((b) => b.kind === "page-break" && b.pageBreakBefore);
  if (flow.pages === 2 && firstBreak < 4) return;
  const index = part.blocks.findIndex((b) => b.id === "cv.person.name");
  const title = part.blocks[index - 1], name = part.blocks[index], contact = part.blocks[index + 1];
  if (title?.kind !== "paragraph" || title.id !== "cv.documentTitle" || title.role !== "title" ||
    name?.kind !== "paragraph" || name.role !== "heading" || name.align !== "left" ||
    name.list || name.flowSurface || name.bottomRule || name.beforeMm !== 0 ||
    name.runs.length < 1 || name.runs.length > 3 || !name.exactLineHeightPt ||
    name.exactLineHeightPt < 28.95 || name.exactLineHeightPt > 30.15 ||
    name.afterMm < 1.7 || name.afterMm > 2.6 ||
    contact?.kind !== "section" || contact.id !== "cv.section.person" ||
    contact.blocks.length !== 1 || contact.blocks[0].kind !== "table" ||
    contact.blocks[0].id !== "cv.person.contact" || contact.blocks[0].rows.length !== 3)
    return;

  const field = (id: string) => {
    const matches = authored.filter((f) => f.id === id && f.lines === 1);
    return matches.length === 1 ? matches[0] : undefined;
  };
  const targetName = field(name.id), targetTitle = field(title.id), address = field("cv.person.address");
  if (!targetName || !targetTitle || !address || !Number.isFinite(targetName.sizePt) ||
    targetName.sizePt! < 32 || targetName.sizePt! > 32.8 ||
    normalize(targetName.text) !== normalize(name.runs.map((r) => r.text).join("")) ||
    normalize(targetTitle.text) !== normalize(title.runs.map((r) => r.text).join("")) ||
    ![targetName.xPt,targetTitle.xPt,address.xPt].every(Number.isFinite) ||
    Math.abs(targetName.xPt! - targetTitle.xPt!) > 0.3 || Math.abs(targetName.xPt! - address.xPt!) > 0.3)
    return;
  const titlePitch = targetName.baselinePt - targetTitle.baselinePt;
  const contactPitch = address.baselinePt - targetName.baselinePt;
  if (titlePitch < 35.5 || titlePitch > 40.5 || contactPitch < 20.5 || contactPitch > 22)
    return;
  const ink = Math.round(name.runs[0].style.sizePt * 2) / 2;
  if (ink < 28.5 || ink > 29 || name.runs.some((r) => !r.style.bold ||
    r.style.italic || r.style.baselineLiftHalfPt !== undefined || r.style.horizontalScalePct ||
    Math.round(r.style.sizePt * 2) / 2 !== ink)) return;
  const byId = new Map(authored.map((f) => [f.id,f]));
  const shadow = flow.pages === 1 ? part : { ...part, blocks: part.blocks.slice(0,firstBreak) };
  const model = measureNativeFlow(shadow, byId);
  const a = model?.fields.get(title.id), b = model?.fields.get(name.id), c = model?.fields.get(address.id);
  if (!a || !b || !c) return;
  const deficit = titlePitch - (b.baseline - a.baseline) / TWIPS_PER_POINT;
  const reserve = (c.baseline - b.baseline) / TWIPS_PER_POINT - contactPitch;
  if (deficit < 3 || deficit > 9 || reserve < 0.75 || reserve > 5.25) return;
  const shift = Math.min(6, Math.round(Math.min(deficit,reserve)*2));
  if (shift < 3) return;
  for (const run of name.runs) run.style = { ...run.style, baselineLiftHalfPt: -shift };
}

/** Reproject only the padded opening of a dense, photographed first page.
 * Source proof covers the physical leading and the fixed continuation seam. */
export function projectMeasuredSidebarTwoPageOpeningPitch(part: DocumentPart, flow: Flow) {
  const m = flow.sidebarTwoPageOpeningPitch;
  if (!m || part.id !== "cv" || part.layout.mode !== "sidebar" || part.layout.side !== "right" ||
    flow.pages !== 2 || flow.freeReference || part.page.footerDistanceMm !== 0 ||
    !flow.measuredBaselinesByPage?.[0]?.length || m.headings.length !== 2 ||
    ![m.nameWidthPt,m.nameLeadingPt,m.gapPt,m.bottomPt].every(Number.isFinite) ||
    m.nameLeadingPt < 34 || m.nameLeadingPt > 37 || m.gapPt < 24 || m.gapPt > 29 ||
    (part.page.heightMm - m.bottomPt * 25.4 / 72) < 8) return;
  const i = part.blocks.findIndex((b) => b.id === "cv.sidebar");
  const t = part.blocks[i], seam = part.blocks[i+1], next = part.blocks[i+2];
  if (t?.kind !== "table" || t.position || t.rows.length !== 1 || t.rows[0].cells.length !== 3 ||
    t.rows[0].cellRowSpans || t.rows[0].spanContactColumns ||
    seam?.kind !== "page-break" || !seam.pageBreakBefore || seam.id !== "cv.sidebar.page-break" ||
    next?.kind !== "table" || next.id !== "cv.sidebar.continuation") return;
  const body = walkBlocks(t.rows[0].cells[0]);
  const name = body.find((b) => b.id === "cv.person.name");
  const topSchool = body.find((b) => b.id === "cv.section.schule");
  const practice = body.find((b) => b.id === "cv.section.erfahrung");
  if (name?.kind !== "paragraph" || name.role !== "heading" || name.exactLineHeightPt !== undefined ||
    name.align !== "left" || name.flowSurface || name.list || name.runs.length < 1 || name.runs.length > 3 ||
    topSchool?.kind !== "section" || practice?.kind !== "section" ||
    topSchool.blocks.length !== 1 || practice.blocks.length < 8 || practice.blocks.length > 12 ||
    name.runs.some((r) => !r.style.bold || r.style.italic || r.style.baselineLiftHalfPt || r.style.horizontalScalePct) ||
    normalize(name.runs.map((r)=>r.text).join("")) !== normalize(m.name)) return;
  const doc = part.page, fullWidth = t.widthMm ?? doc.widthMm - doc.margins.left - doc.margins.right;
  const lanePt = tableColumnWidths(t, fullWidth)[0] * 72 / 25.4;
  const namePt = Math.round(Math.max(...name.runs.map((r) => r.style.sizePt))*2)/2;
  const namePitch = Math.floor(m.nameLeadingPt);
  const padPt = Math.round(m.gapPt - name.afterMm * 72 / 25.4) / 2;
  if (!Number.isFinite(lanePt) || m.nameWidthPt < 75 || m.nameWidthPt > lanePt * 0.65 ||
    namePitch < namePt + 1.5 || namePitch > namePt + 4 || padPt < 1.5 || padPt > 3) return;
  const headings: {row: Paragraph; pitch: number}[] = [];
  for (const [i,h] of m.headings.entries()) {
    const id = i === 0 ? "cv.section.schule.heading" : "cv.section.erfahrung.heading";
    const row = body.find((b)=>b.id===id);
    if (h.id !== id || row?.kind !== "paragraph" || row.role !== "heading" || row.align !== "left" ||
      row.list || row.runs.length !== 1 || row.exactLineHeightPt !== undefined || !row.flowSurface?.rule ||
      row.flowSurface.paddingYMm !== 0 || ![h.boxPt,h.leadingPt].every(Number.isFinite) ||
      h.leadingPt < 12.5 || h.leadingPt > 13.6 || h.boxPt - h.leadingPt < 4.5 || h.boxPt - h.leadingPt > 7.5 ||
      normalize(row.runs[0].text) !== normalize(h.text)) return;
    const pitch = Math.round(h.boxPt + h.leadingPt)/2;
    if (pitch < 14.5 || pitch > 16.5) return;
    headings.push({row,pitch});
  }
  // The first table has a fixed next-page owner; do not steal a space from it.
  // Check the remaining native physical line budget before keeping any change.
  const shadow = {...part, blocks:[...part.blocks.slice(0, i),t]};
  const fields = new Map(flow.measuredBaselinesByPage[0].map((field) => [field.id,field]));
  const native = measureNativeFlow(shadow, fields);
  if (!native) return;
  const nameAfter = name.afterMm;
  name.exactLineHeightPt = namePitch;
  name.afterMm += padPt * 25.4 / 72;
  const limit = twips(doc.heightMm - doc.margins.bottom - 0.6);
  // Spend the available headroom evenly. If the full optical lead does
  // not fit, try at most one point less on each heading rather than
  // sending rows to a new page or compressing their font.
  for (const reduction of [0, 0.5, 1]) {
    if (headings.some(({pitch}) => pitch - reduction < 14.5)) break;
    for (const {row,pitch} of headings) row.exactLineHeightPt = pitch - reduction;
    const candidate = measureNativeFlow(shadow, fields);
    if (candidate && candidate.bottom - native.bottom <= 320 && candidate.bottom < limit) return;
  }
  name.afterMm = nameAfter;
  delete name.exactLineHeightPt;
  for (const {row} of headings) delete row.exactLineHeightPt;
}

/** Use authored contact columns only if every editable native value fits
 * with both measurement faces. Belt-and-braces check the separate birth
 * label as well: an orphaned colon expands the entire next section. */
export function projectMeasuredClassicContactTracks(part: DocumentPart, flow: Flow, safeWiderProof = false) {
  const portrait = walkBlocks(part.blocks).find((b) => b.kind === "image" && b.id === "cv.person.photo");
  if (portrait && (!safeWiderProof || portrait.kind !== "image" ||
    !["left","right"].includes(portrait.placement) || portrait.standalonePageAnchor)) return;
  const m = flow.classicMeasuredContactTrack;
  if (!m || part.id !== "cv" || part.layout.mode !== "classic" || flow.pages < 1 || flow.pages > 2 ||
    flow.freeReference || ![m.leftPt,m.offsetPt].every(Number.isFinite) ||
    m.offsetPt < (safeWiderProof ? 65 : 68) || m.offsetPt > 90)
    return;
  const parts = part.blocks;
  const who = parts.find((b) => b.id === "cv.section.person");
  const school = parts.find((b) => b.id === "cv.section.schule");
  const practice = parts.find((b) => b.id === "cv.section.erfahrung");
  const name = parts.find((b) => b.id === "cv.person.name");
  if (who?.kind !== "section" || who.blocks.length !== 1 || who.width !== "full" ||
      school?.kind !== "section" || school.width !== "full" || name?.kind !== "paragraph") return;
  const t = who.blocks[0];
  if (t?.kind !== "table" || t.id !== "cv.person.contact" || t.position || !t.widthMm ||
      t.rows.length !== 3 || t.widths.length !== 2 || t.decoration?.borderWidthMm ||
      !(t.decoration?.paddingXMm && t.decoration.paddingXMm < 1.5) ||
      t.rows.some((r)=>r.cells.length!==2 || r.cellDecorations || r.cellRowSpans || r.spanContactColumns)) return;

  const inset = t.indentMm ?? 0;
  // An automatically left-wrapped portrait can shift the native contact
  // table into the same inset already used by the visible authored grid.
  // The table itself stays put: the two column widths are the only owner.
  if (!Number.isFinite(inset) ||
    (inset !== 0 && (!safeWiderProof || portrait?.kind !== "image" ||
      portrait.placement !== "left" || inset < 33 || inset > 43)) ||
    Math.abs((part.page.margins.left + inset) * 72 / 25.4 - m.leftPt) > 0.75)
    return;

  const expected = [["cv.person.address","cv.person.place"],["cv.person.phone","cv.person.email"],
    ["cv.person.geburtsdatum.label","cv.person.geburtsdatum"]];
  const groups: Paragraph[][] = [];
  let birthWidthPatch: { paragraph: Paragraph; pct: number } | undefined;
  const sourceWidth = t.widthMm;
  const left = Math.round(m.offsetPt * 20) * 25.4 / 1440;
  const old = tableColumnWidths(t, sourceWidth)[0];
  if (!Number.isFinite(old) || old-left < (safeWiderProof ? 2.6 : 2.75) || old-left > (safeWiderProof ? 7.75 : 5.5) || left > sourceWidth * 0.46) return;
  for (const [i,row] of t.rows.entries()) {
    const group: Paragraph[] = [];
    for (const [j,cell] of row.cells.entries()) {
      const p = cell.length === 1 ? cell[0] : undefined;
      const source = m.fields[expected[i][j]];
      if (p?.kind !== "paragraph" || p.id !== expected[i][j] ||
          !source || !Number.isFinite(source.advancePerPt) || source.advancePerPt <= 0 ||
          p.runs.length !== 1 || normalize(p.runs[0].text) !== normalize(source.text) ||
          p.list || p.flowSurface || p.indentMm || p.rightIndentMm || p.runs[0].style.trackingPt ||
          p.runs[0].style.horizontalScalePct || p.runs[0].style.italic || p.runs[0].style.bold) return;
      const capacity = (j===0 ? left : sourceWidth-left) * 72 / 25.4;
      const need = source.advancePerPt * Math.round(p.runs[0].style.sizePt*2)/2;
      if (need + 2 > capacity) {
        // Dense contact grids may need a touch of horizontal reserve for the
        // ordinary birth label, not a narrower overall typeface or line pitch.
        if (import.meta.env.VITE_CV_FLOW_CLASSIC_NAME_CONTACT_LAB !== "1" ||
            i !== 2 || j !== 0 || portrait || p.id !== "cv.person.geburtsdatum.label" ||
            p.runs[0].text !== "Geburtsdatum:" || need > capacity + 2 || capacity < 70)
          return;
        const pct = Math.floor((capacity - 2) * 100 / need);
        if (pct < 94 || pct > 98) return;
        birthWidthPatch = { paragraph: p, pct };
      }
      group.push(p);
    }
    groups.push(group);
  }

  if (birthWidthPatch) {
    const run = birthWidthPatch.paragraph.runs[0];
    run.style = { ...run.style, horizontalScalePct: birthWidthPatch.pct };
  }
  t.columnWidthsMm = [left,null];
  t.decoration = {...t.decoration,paddingXMm:0};
  // A wrapping portrait owns vertical passage around the table. A
  // separately proven horizontal projection must not consume that lead.
  // A name-only masthead proves horizontal ownership, not the optional
  // vertical pitch calibrated against a separate document title.
  if ((m.alignedByName || birthWidthPatch) && !portrait) {
    if (import.meta.env.VITE_CV_FLOW_NAME_CONTACT_PITCH_LAB === "1" && flow.pages === 1)
      projectNameContactPitch(part, flow, m, name, groups);
    return;
  }
  if (portrait) return;

  // On the dense variants only, match the measured adjacent-row pitch.
  // Borrow just from the existing lead to schooling; never repeat its gap.
  if (practice?.kind !== "section" || (practice.blocks.length < 6 && flow.pages !== 2)) return;
  const firstPage = flow.pages === 1 ? parts : parts.slice(0, parts.findIndex((b) =>
    b.kind === "page-break" && b.pageBreakBefore));
  if (flow.pages === 2 && firstPage.length >= parts.length - 1) return;
  const authored = new Map((flow.measuredBaselinesByPage?.[0] ?? flow.measuredBaselines ?? []).map((f) => [f.id,f]));
  const target = (id: string) => (m.fields[id]?.baselinePt ?? Number.NaN)*TWIPS_PER_POINT;
  const studyId = "cv.section.schule.heading";
  const shadow = {...part,blocks:firstPage};
  const original = measureNativeFlow(shadow,authored);
  const body = original?.fields.get(studyId);
  const addrId = expected[0][0], phoneId = expected[1][0], birthId = expected[2][1];
  const address = original?.fields.get(addrId), phone = original?.fields.get(phoneId);
  if (!body || !address || !phone || body.row.flowSurface?.spacingOwner ||
      groups.slice(0,2).flat().some((p) => p.exactLineHeightPt !== groups[0][0].exactLineHeightPt)) return;
  const spacing = [target(addrId),target(phoneId),target(birthId)];
  if (!spacing.every(Number.isFinite)) return;
  const firstPitch = Math.round((spacing[1]-spacing[0])-(phone.baseline-address.baseline)+address.pitch);
  if (firstPitch < 250 || firstPitch > 285) return;

  const prevName = name.afterMm, prevSchool = body.row.beforeMm;
  const previous = groups.flat().map((p) => ({p,before:p.beforeMm,pitch:p.exactLineHeightPt}));
  const stop = () => {
    name.afterMm = prevName; body.row.beforeMm = prevSchool;
    for (const {p,before,pitch} of previous) { p.beforeMm = before; p.exactLineHeightPt = pitch; }
  };

  for (const p of groups.slice(0,2).flat()) p.exactLineHeightPt = firstPitch/TWIPS_PER_POINT;
  const adjusted = measureNativeFlow(shadow,authored)?.fields.get(addrId);
  if (!adjusted) return stop();
  const initialLead = Math.round(target(addrId)-adjusted.baseline);
  if (initialLead < 120 || initialLead > 183) return stop();
  name.afterMm += asMm(initialLead);
  const byBirth = measureNativeFlow(shadow,authored)?.fields.get(birthId);
  if (!byBirth) return stop();
  const birthAdvance = Math.round(target(birthId)-byBirth.baseline);
  if (birthAdvance < -75 || birthAdvance > 15 ||
      groups[2].some((p) => twips(p.beforeMm)+birthAdvance < 0)) return stop();
  for (const p of groups[2]) p.beforeMm += asMm(birthAdvance);
  const needBody = measureNativeFlow(shadow,authored)?.fields.get(studyId);
  if (!needBody) return stop();
  const compound = Math.round(body.baseline-needBody.baseline);
  if (twips(body.row.beforeMm)+compound<0 || Math.abs(compound)>65) return stop();
  body.row.beforeMm += asMm(compound);
  const end = measureNativeFlow(shadow,authored)?.fields.get(studyId);
  if (!end || Math.abs(end.baseline-body.baseline)>1) stop();
}

/** Keep the later document fixed while changing the pitch of a measured
 * single-sheet contact table, never moving the name or the table sideways. */
function projectNameContactPitch(
  part: DocumentPart,
  flow: Flow,
  proof: NonNullable<Flow["classicMeasuredContactTrack"]>,
  name: Paragraph,
  groups: Paragraph[][],
) {
  if (groups.length !== 3 || groups.some((row) => row.length !== 2) ||
      !flow.measuredBaselines || twips(name.afterMm) !== 0) return;
  const a = groups[0][0], b = groups[1][0], last = groups[2][1];
  const firstTwo = groups.slice(0, 2).flat();
  const lastTwo = groups[2];
  if (!a.exactLineHeightPt || firstTwo.some((p) => p.exactLineHeightPt !== a.exactLineHeightPt) ||
      lastTwo.some((p) => twips(p.beforeMm) < 45 || twips(p.afterMm) < 23)) return;
  const authored = new Map(flow.measuredBaselines.map((f) => [f.id, f]));
  const read = () => measureNativeFlow(part, authored);
  const before = read();
  const y = (p: Paragraph) => (proof.fields[p.id]?.baselinePt ?? Number.NaN) * TWIPS_PER_POINT;
  const prevA = before?.fields.get(a.id), prevB = before?.fields.get(b.id);
  const prevTail = before?.fields.get(last.id);
  if (!before || !prevA || !prevB || !prevTail ||
      ![a,b,last].every((p) => Number.isFinite(y(p))) ||
      y(a) - prevA.baseline < 50 || y(a) - prevA.baseline > 135) return;
  const pitchDelta = Math.round(y(b) - y(a) - (prevB.baseline - prevA.baseline));
  if (pitchDelta < -72 || pitchDelta > -32 || prevA.pitch + pitchDelta < 245) return;
  const oldAfter = name.afterMm;
  const backup = [...firstTwo, ...lastTwo].map((p) => ({
    p, before: p.beforeMm, after: p.afterMm, exact: p.exactLineHeightPt,
  }));
  const restore = () => {
    name.afterMm = oldAfter;
    for (const row of backup) {
      row.p.beforeMm = row.before;
      row.p.afterMm = row.after;
      row.p.exactLineHeightPt = row.exact;
    }
  };
  for (const p of firstTwo) p.exactLineHeightPt = (prevA.pitch + pitchDelta) / TWIPS_PER_POINT;
  const narrowed = read()?.fields.get(a.id);
  if (!narrowed) return restore();
  const lead = Math.round(y(a) - narrowed.baseline);
  if (lead < 105 || lead > 180) return restore();
  name.afterMm = asMm(lead);
  const interimTail = read()?.fields.get(last.id);
  if (!interimTail) return restore();
  const offset = Math.round(y(last) - interimTail.baseline);
  const after = lead + 2 * pitchDelta + offset;
  if (offset < -63 || offset > -12 || Math.abs(after) > 22 ||
      lastTwo.some((p) => twips(p.beforeMm) + offset < 8 || twips(p.afterMm) - after < 8)) return restore();
  for (const p of lastTwo) {
    p.beforeMm = asMm(twips(p.beforeMm) + offset);
    p.afterMm = asMm(twips(p.afterMm) - after);
  }
  const end = read();
  const contacts = new Set(groups.flat().map((p) => p.id));
  if (!end || Math.abs(before.bottom - end.bottom) > 1 ||
      [...before.fields].some(([id, f]) => !contacts.has(id) &&
        Math.abs((end.fields.get(id)?.baseline ?? Infinity)-f.baseline) > 1) ||
      [a,b,last].some((p) => Math.abs((end.fields.get(p.id)?.baseline ?? Infinity)-y(p)) > 2))
    restore();
}

/** If a physical opening reserves the same lead twice, move only schooling
 * toward its authored position and restore the time before the next section.
 * Use the existing native row estimator and verify the following row is fixed. */
export function projectMeasuredSchoolOpeningWindow(part: DocumentPart, flow: Flow) {
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.pages !== 1 ||
    !flow.measuredBaselines?.length || flow.freeReference ||
    flow.tightPages?.includes(1) || walkBlocks(part.blocks).some((b) => b.kind === "image"))
    return;
  const school = part.blocks.find((b) => b.id === "cv.section.schule");
  const practice = part.blocks.find((b) => b.id === "cv.section.erfahrung");
  if (school?.kind !== "section" || practice?.kind !== "section" ||
    school.width !== "full" || practice.width !== "full" ||
    school.startPage !== 1 || practice.startPage !== 1 ||
    part.blocks.indexOf(practice) !== part.blocks.indexOf(school) + 1 ||
    school.blocks.length !== 1 || practice.blocks.length < 2 || !school.heading || !practice.heading)
    return;
  const a = school.heading, b = practice.heading;
  const oldA = a.beforeMm, oldB = b.beforeMm;
  if (a.exactLineHeightPt === undefined || a.exactLineHeightPt !== b.exactLineHeightPt ||
    a.exactLineHeightPt < 11.5 || a.exactLineHeightPt > 12.5 ||
    a.flowSurface?.paddingYMm || b.flowSurface?.paddingYMm ||
    a.flowSurface?.spacingOwner || b.flowSurface?.spacingOwner ||
    twips(oldA) < 100 || twips(oldA) > 125 || twips(oldB) > 5) return;
  const authored = new Map(flow.measuredBaselines.map((f) => [f.id, f]));
  const expectedA = authored.get(a.id), expectedB = authored.get(b.id);
  if (!expectedA || !expectedB || expectedA.lines !== 1 || expectedB.lines !== 1 ||
    !sameFlowHeading(a, expectedA.text) || !sameFlowHeading(b, expectedB.text)) return;
  const original = measureNativeFlow(part, authored);
  const oldSchool = original?.fields.get(a.id), oldPractice = original?.fields.get(b.id);
  if (!original || !oldSchool || !oldPractice) return;
  const delta = oldSchool.baseline - expectedA.baselinePt * 20;
  if (delta < 43 || delta > 145 || Math.abs(oldPractice.baseline - expectedB.baselinePt * 20) > 71)
    return;
  const wanted = Math.min(twips(oldA) - 5, Math.round(delta - 5));
  const test = (shift: number) => {
    a.beforeMm = asMm(twips(oldA) - shift);
    b.beforeMm = asMm(twips(oldB) + shift);
    const now = measureNativeFlow(part, authored);
    const yA = now?.fields.get(a.id), yB = now?.fields.get(b.id);
    if (!now || !yA || !yB ||
      Math.abs(yB.baseline - oldPractice.baseline) > 2 ||
      Math.abs(now.bottom - original.bottom) > 2 ||
      Math.abs(yA.baseline - expectedA.baselinePt * 20) >= delta - 30) {
      a.beforeMm = oldA;
      b.beforeMm = oldB;
      return false;
    }
    return true;
  };
  for (let move = wanted; move >= 38; move -= 4) if (test(move)) return;
}

function sameFlowHeading(p: Paragraph, source: string) {
  return p.role === "heading" && p.align === "left" && !p.list && p.runs.length === 1 &&
    normalize(p.runs[0].text) === normalize(source);
}

/** Give an early exact-height name and contact block its authored breathing
 * room by transferring existing space before schooling. The date rail,
 * school start and all following block positions must remain unchanged. */
export function projectDenseClassicOpeningLead(part: DocumentPart, flow: Flow) {
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.pages !== 1 ||
    !flow.measuredBaselines?.length || flow.freeReference ||
    walkBlocks(part.blocks).some((b) => b.kind === "image")) return;
  const title = part.blocks.find((b) => b.id === "cv.documentTitle");
  const name = part.blocks.find((b) => b.id === "cv.person.name");
  const contact = part.blocks.find((b) => b.id === "cv.section.person");
  const school = part.blocks.find((b) => b.id === "cv.section.schule");
  if (title?.kind !== "paragraph" || name?.kind !== "paragraph" ||
    title.role !== "title" || name.role !== "heading" ||
    title.flowSurface || name.flowSurface || title.list || name.list ||
    title.align !== "left" || name.align !== "left" || name.runs.length !== 3 ||
    !name.runs.every((r) => r.style.bold && !r.style.italic && !r.style.baselineLiftHalfPt) ||
    !title.exactLineHeightPt || title.exactLineHeightPt < 21 || title.exactLineHeightPt > 24 ||
    !name.exactLineHeightPt || name.exactLineHeightPt < 25 || name.exactLineHeightPt > 30 ||
    title.afterMm < 2.2 || title.afterMm > 2.9 || name.beforeMm > 0.1 || name.afterMm > 0.65 ||
    contact?.kind !== "section" || school?.kind !== "section" ||
    contact.width !== "full" || school.width !== "full" || !school.heading ||
    school.heading.beforeMm < 10 || school.heading.beforeMm > 13.5 ||
    part.blocks.indexOf(name) !== part.blocks.indexOf(title) + 1 ||
    part.blocks.indexOf(contact) !== part.blocks.indexOf(name) + 1 ||
    part.blocks.indexOf(school) !== part.blocks.indexOf(contact) + 1) return;
  const required = [name.id, "cv.person.address", "cv.person.phone",
    "cv.person.geburtsdatum", school.heading.id, "cv.section.erfahrung.heading"];
  const authored = new Map(flow.measuredBaselines.map((f) => [f.id,f]));
  const initial = measureNativeFlow(part, authored);
  if (!initial) return;
  const aim = (id: string) => (authored.get(id)?.baselinePt ?? Number.NaN) * 20;
  const difference = (id: string) => aim(id) - (initial.fields.get(id)?.baseline ?? Number.NaN);
  for (const id of required) {
    const src = authored.get(id), native = initial.fields.get(id);
    if (!src || src.lines !== 1 || !native ||
      normalize(native.row.runs.map((r) => r.text).join("")) !== normalize(src.text)) return;
  }
  const gaps = required.slice(0,4).map(difference);
  if (!gaps.every(Number.isFinite) || gaps.some((x) => x < 73 || x > 209) ||
    Math.abs(difference(required[4])) > 47 || Math.abs(difference(required[5])) > 16) return;
  const lead = Math.min(125, Math.max(100, Math.round(gaps[0] / 5) * 5));
  const oldT = title.afterMm, oldS = school.heading.beforeMm;
  title.afterMm = asMm(twips(oldT) + lead);
  school.heading.beforeMm = asMm(twips(oldS) - lead);
  const next = measureNativeFlow(part, authored);
  if (!next || Math.abs(next.bottom-initial.bottom)>2 ||
    required.slice(0,4).some((id) => {
      const first = initial.fields.get(id)!, after = next.fields.get(id);
      return !after || Math.abs(after.baseline - first.baseline - lead) > 2 ||
        Math.abs(after.baseline - aim(id)) >= Math.abs(first.baseline - aim(id));
    }) ||
    [...initial.fields].some(([id, f]) =>
      f.lineTop >= initial.fields.get(school.heading!.id)!.lineTop &&
      Math.abs((next.fields.get(id)?.baseline ?? Number.POSITIVE_INFINITY) - f.baseline) > 2)) {
    title.afterMm = oldT;
    school.heading.beforeMm = oldS;
  }
}


// Unkerned em advances for these stock labels, rounded up across the
// independently verified native Trebuchet and Noto faces and Liberation Sans.
// Use the ordinary estimator for edited headings or different text styles.
const STOCK_CV_RUBRIC_ADVANCES = new Map<string, number>([
  ["Schulbildung", 6.51], ["SCHULBILDUNG", 8],
  ["Praktika & Schnuppertage", 13.15], ["PRAKTIKA & SCHNUPPERTAGE", 15.51],
  ["Sprachen", 4.67], ["SPRACHEN", 5.62],
  ["Hobbys & Interessen", 10.35], ["HOBBYS & INTERESSEN", 11.95],
  ["Stärken", 3.92], ["STÄRKEN", 4.84],
  ["Referenzen", 5.67], ["REFERENZEN", 6.78],
]);

function reviewedCvRubricWidthMm(heading: Paragraph, finalFaceIsTrebuchet = false): number | undefined {
  const run = heading.runs[0];
  if (!run || heading.runs.length !== 1 || run.style.italic ||
      run.style.horizontalScalePct !== undefined ||
      !Number.isFinite(run.style.trackingPt ?? 0) || Math.abs(run.style.trackingPt ?? 0) > 1 ||
      (!finalFaceIsTrebuchet && !/^(Arial|Trebuchet MS)$/i.test(run.style.font)) ||
      run.style.sizePt < 8 || run.style.sizePt > 15 ||
      !/^cv\.section\.(schule|erfahrung|sprachen|hobbys|staerken|referenzen)\.heading$/.test(heading.id))
    return;
  const text = run.style.allCaps ? run.text.toLocaleUpperCase("de-CH") : run.text;
  const advance = STOCK_CV_RUBRIC_ADVANCES.get(text);
  if (advance === undefined) return;
  const trackingPt = Math.max(0, Math.round((run.style.trackingPt ?? 0) * 20) / 20);
  return (advance * (Math.round(run.style.sizePt * 2) / 2) +
    trackingPt * (Array.from(text).length - 1)) * 25.4 / 72;
}

export function projectMeasuredInlineCvRules(
  part: DocumentPart, flow: Flow, editorialWordFace = false, minimumCandidates: 2 | 4 = 4,
  serifStockAdvance = false,
) {
  const proof = flow.measuredBaselines;
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.pages !== 1 ||
      !proof?.length || !flow.measuredRuleGeometry || flow.freeReference) return;
  const authored = new Map(proof.map((f) => [f.id, f]));
  if (authored.size !== proof.length || proof.some((x) => !Number.isFinite(x.baselinePt))) return;
  const initial = measureNativeFlow(part, authored);
  if (!initial) return;
  const candidates: { row: Paragraph; after: number; color: string; surface: NonNullable<Paragraph["measuredInlineRule"]> }[] = [];
  for (const b of part.blocks) {
    if (b.kind !== "section" || b.width !== "full" || b.startPage !== 1 || !b.heading) continue;
    const row = b.heading;
    if (!row.ruleColor || row.bottomRule || row.leadingRule || row.flowSurface || row.measuredInlineRule) continue;
    const f = authored.get(row.id);
    const drawn = flow.measuredRuleGeometry[row.id];
    const native = initial.fields.get(row.id);
    const rule = drawn?.surface.rule;
    if (!f || f.lines !== 1 || !drawn || !rule || !native ||
      row.runs.length !== 1 || row.align !== "left" || row.list || row.role !== "heading" ||
      normalize(row.runs[0].text) !== normalize(f.text) ||
      normalize(drawn.text) !== normalize(f.text) || drawn.centrePt === undefined ||
      !Number.isFinite(drawn.centrePt) ||
      Math.abs(f.baselinePt * TWIPS_PER_POINT - native.baseline) > 95 ||
      row.afterMm < 0 || row.afterMm > 4) return;
    const width = part.page.widthMm - part.page.margins.left - part.page.margins.right -
      (row.indentMm ?? 0) - (row.rightIndentMm ?? 0);
    const { widthMm, rowWidthMm, heightMm } = drawn.surface;
    const authoredStart = widthMm + rule.gapMm;
    const certifiedWidth = import.meta.env.VITE_CV_FLOW_STOCK_RUBRIC_RULE_WIDTH_LAB === "1"
      ? reviewedCvRubricWidthMm(row, editorialWordFace)
      : undefined;
    const stockRun = row.runs[0];
    const nativeScale = stockRun.style.horizontalScalePct ?? 100;
    const pinnedStock = serifStockAdvance && stockRun.style.bold && !stockRun.style.italic &&
      !stockRun.style.allCaps && stockRun.style.font === "Times New Roman" &&
      Math.abs(stockRun.style.sizePt - 9.45) < .01 &&
      Math.abs((stockRun.style.trackingPt ?? 0) + .04725) < .002 &&
      nativeScale >= 96 && nativeScale <= 100
      ? cvPinnedBoldWordAdvance(stockRun.text, 4) : undefined;
    if (serifStockAdvance && !pinnedStock) return;
    // The final native renderer replaces the preview's serif face. Reserve
    // the wider editable bold run measured in both actual native faces.
    const pinnedWidth = pinnedStock && Math.max(...pinnedStock.map(m =>
      m.full * 9.5 * nativeScale / 100 * 25.4 / 72));
    const reservedWidth = pinnedWidth ?? certifiedWidth ?? nativeTextWidthMm(row);
    // An extra one-line section can also put a short heading before the
    // rule. Keep the ordinary conservative native advance as the bound;
    // use the measured drawing only if it still fits the narrow reserve.
    const shortExtra = editorialWordFace && certifiedWidth === undefined &&
      /^cv\.section\.custom:[^.]+\.heading$/.test(row.id) &&
      reservedWidth > 0 && reservedWidth <= 20 && row.runs[0].style.bold &&
      !row.runs[0].style.italic && !row.runs[0].style.horizontalScalePct && authoredStart < 20;
    const minimumStart = 20;
    const start = certifiedWidth === undefined && !shortExtra && pinnedWidth === undefined
      ? authoredStart
      : Math.max(authoredStart, reservedWidth + 1.3, minimumStart);
    // Reserve ink for the final Word face without moving the rule end or text.
    // Editorial uses a narrower preview font; allow the verified stock labels
    // up to 6.5 mm of extra separation, but not a guessed or edited label.
    const maxReservation = pinnedWidth !== undefined ||
      (editorialWordFace && certifiedWidth !== undefined) ? 6.5 : 5;
    if (start - authoredStart > maxReservation) return;
    if (Math.abs(width - rowWidthMm) > 1.25 || heightMm < 2.5 || heightMm > 8 ||
      rule.heightMm < 0.14 || rule.heightMm > 0.6 || rule.opacity <= 0 || rule.opacity > 1 ||
      reservedWidth > start - 1.25 ||
      start < minimumStart || start > width - 45 || rule.gapMm < 1.7) return;
    const desired = drawn.centrePt - native.lineTop / TWIPS_PER_POINT;
    const shiftMm = desired * 25.4 / 72 - heightMm / 2;
    if (Math.abs(shiftMm) > 1.1 || Math.abs(shiftMm) + rule.heightMm / 2 >= heightMm / 2) return;
    candidates.push({ row, after: row.afterMm, color: row.ruleColor,
      surface: { xMm: start, yMm: (heightMm - rule.heightMm) / 2 + shiftMm,
        widthMm: width - start, heightMm: rule.heightMm, color: rule.color, opacity: rule.opacity } });
  }
  if (candidates.length < minimumCandidates) return;
  for (const {row, surface} of candidates) {
    row.measuredInlineRule = surface;
    row.afterMm += asMm(50);
    delete row.ruleColor;
  }
  const corrected = measureNativeFlow(part, authored);
  if (!corrected || Math.abs(corrected.bottom - initial.bottom) > 1 ||
    [...initial.fields].some(([key, old]) => !corrected.fields.has(key) ||
      Math.abs(corrected.fields.get(key)!.baseline - old.baseline) > 1)) {
    for (const {row, after, color} of candidates) {
      delete row.measuredInlineRule;
      row.afterMm = after;
      row.ruleColor = color;
    }
  }
}


/** Give a short school opening its own measured lead while preserving the
 * following practice rail. Word collapses the preceding table's after-gap
 * and the heading's before-gap; use the true owner of that effective space. */
export function projectEarlierClassicSchoolWindow(part: DocumentPart, flow: Flow) {
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.pages !== 1 ||
    !flow.measuredBaselines?.length || flow.freeReference ||
    walkBlocks(part.blocks).some((b) => b.kind === "image")) return;
  const title = part.blocks.find((b) => b.id === "cv.documentTitle");
  const name = part.blocks.find((b) => b.id === "cv.person.name");
  const contact = part.blocks.find((b) => b.id === "cv.section.person");
  const school = part.blocks.find((b) => b.id === "cv.section.schule");
  const practice = part.blocks.find((b) => b.id === "cv.section.erfahrung");
  if (title?.kind !== "paragraph" || title.role !== "title" || title.align !== "left" ||
    name?.kind !== "paragraph" || name.role !== "heading" || name.align !== "left" ||
    contact?.kind !== "section" || contact.width !== "full" ||
    school?.kind !== "section" || practice?.kind !== "section" || !school.heading ||
    !practice.heading || school.blocks.length !== 1 || practice.blocks.length < 2 ||
    school.width !== "full" || practice.width !== "full" || school.startPage !== 1 ||
    practice.startPage !== 1 || ![name, contact, school, practice].every((b, i) =>
      part.blocks.indexOf(b) === part.blocks.indexOf(title) + i + 1)) return;
  const a = school.heading, b = practice.heading;
  const pad = a.flowSurface?.paddingYMm ?? 0;
  const padAfter = b.flowSurface?.paddingYMm ?? 0;
  if (title.flowSurface || name.flowSurface ||
    ![pad,padAfter].every((x) => Number.isFinite(x) && x >= 0 && x <= 1.5) ||
    a.flowSurface?.spacingOwner || b.flowSurface?.spacingOwner ||
    a.exactLineHeightPt === undefined || a.exactLineHeightPt !== b.exactLineHeightPt ||
    a.exactLineHeightPt < 10.8 || a.exactLineHeightPt > 11.4 ||
    !title.exactLineHeightPt || title.exactLineHeightPt < 21 || title.exactLineHeightPt > 23 ||
    !name.exactLineHeightPt || name.exactLineHeightPt < 27 || name.exactLineHeightPt > 31 ||
    twips(b.beforeMm + padAfter) < 230 || twips(b.beforeMm + padAfter) > 310) return;
  const authored = new Map(flow.measuredBaselines.map((f) => [f.id, f]));
  if (authored.size !== flow.measuredBaselines.length) return;
  const before = measureNativeFlow(part, authored);
  const start = before?.fields.get(a.id), end = before?.fields.get(b.id);
  if (!before || !start || !end) return;
  const need = (id: string) => {
    const f = authored.get(id), r = before.fields.get(id);
    if (!f || f.lines !== 1 || !r || !Number.isFinite(f.baselinePt) ||
      normalize(f.text) !== normalize(r.row.runs.map((run) => run.text).join("")))
      return Number.NaN;
    return f.baselinePt * TWIPS_PER_POINT - r.baseline;
  };
  const schoolNeed = need(a.id), practiceNeed = need(b.id);
  const collapse = start.previousAfter - start.originalBefore;
  if (!Number.isFinite(schoolNeed) || !Number.isFinite(practiceNeed) ||
    schoolNeed < 115 || schoolNeed > 196 || Math.abs(practiceNeed) > 38 ||
    collapse < 65 || collapse > 165) return;
  const move = Math.min(145, Math.round((schoolNeed - 6) / 5) * 5);
  const contactIds = ["cv.person.address", "cv.person.phone", "cv.person.geburtsdatum"];
  const mastheadNeed = need(name.id);
  const contactNeeds = contactIds.map(need);
  const open = Number.isFinite(mastheadNeed) && mastheadNeed >= 100 && mastheadNeed <= 170 &&
    contactNeeds.every((x) => Number.isFinite(x) && x >= 47 && x <= 95);
  const nameMove = open ? Math.min(105, Math.round(mastheadNeed / 5) * 5) : 0;
  const contactMove = open ? Math.min(50, Math.round(Math.min(...contactNeeds) / 5) * 5) : 0;
  const prev = [title.afterMm, name.afterMm, a.beforeMm, b.beforeMm] as const;
  if (twips(name.afterMm) + contactMove - nameMove < 30 || (twips(b.beforeMm) - move < 28 || end.originalBefore - move < 72)) return;
  title.afterMm = asMm(twips(title.afterMm) + nameMove);
  name.afterMm = asMm(twips(name.afterMm) + contactMove - nameMove);
  a.beforeMm = asMm(start.previousAfter + move - contactMove) - pad;
  b.beforeMm = asMm(twips(b.beforeMm) - move);
  const after = measureNativeFlow(part, authored);
  const good = (id: string, by: number) => Math.abs(
    (after?.fields.get(id)?.baseline ?? Infinity) - (before.fields.get(id)?.baseline ?? -Infinity) - by,
  ) <= 2;
  if (!after || Math.abs(after.bottom - before.bottom) > 2 ||
    !good(a.id, move) || (open && (!good(name.id, nameMove) || !contactIds.every((id) => good(id, contactMove)))) ||
    [...before.fields].some(([id, f]) => f.lineTop >= end.lineTop && !good(id, 0))) {
    [title.afterMm, name.afterMm, a.beforeMm, b.beforeMm] = prev;
  }
}

/** Restore the source's uppercase rubric ink within Ledger's existing compact
 * paragraph boxes. The text, border geometry and one-page flow stay native. */
export function projectCompactLedgerRubricInk(part: DocumentPart, flow: Flow) {
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.pages !== 1 ||
      flow.freeReference || !flow.measuredBaselines?.length ||
      !part.blocks.some(b => b.kind === "group" && b.id.startsWith("cv.reading-columns:"))) return;
  const headings = walkBlocks(part.blocks).filter((b): b is Paragraph =>
    b.kind === "paragraph" && b.role === "heading" && /^cv\.section\.[^.]+\.heading$/.test(b.id));
  if (headings.length !== 6) return;
  for (const p of headings) {
    const matching = flow.measuredBaselines.filter(b => b.id === p.id);
    const run = p.runs[0];
    const width = cvPinnedRegularWordAdvance(run?.text.toLocaleUpperCase("de-CH") ?? "");
    if (matching.length !== 1 || p.runs.length !== 1 || !run || !width || !p.leadingRule || p.ruleColor ||
        p.bottomRule || Math.abs(p.leadingRule.widthMm - .99) > .03 || p.measuredInlineRule || p.list || p.flowSurface ||
        p.align !== "left" || Math.round((p.exactLineHeightPt ?? 0) * 20) !== 202 ||
        twips(p.beforeMm) !== 85 || twips(p.afterMm) !== 26 ||
        twips(p.indentMm ?? 0) !== 179 || p.rightIndentMm ||
        !run.style.bold || run.style.italic || run.style.allCaps || run.style.horizontalScalePct ||
        run.style.baselineLiftHalfPt || Math.round(run.style.sizePt * 2) !== 16 ||
        Math.round((run.style.trackingPt ?? 0) * 20) !== 12 ||
        !/^(Trebuchet MS|Arial)$/i.test(run.style.font)) return;
    const [m] = matching;
    if (m.lines !== 1 || m.text !== run.text.toLocaleUpperCase("de-CH") ||
        m.text === run.text || !(m.sizePt && m.sizePt > 10.3 && m.sizePt < 10.7) ||
        width.some(a => a.full * 9.5 * 1.18 + (Array.from(m.text).length - 1) * .7 > 180)) return;
  }
  for (const p of headings) {
    const run = p.runs[0];
    run.style = { ...run.style, allCaps: true, sizePt: 9.5, trackingPt: .7 };
  }
}

/** Undo overstretching in the dense two-page Ledger's already reserved
 * first-page dated titles. Keep the exact native row/page flow. */
export function projectTwoPageLedgerDatedTitleInk(part: DocumentPart, flow: Flow) {
  const measured = flow.measuredBaselinesByPage?.[0];
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.pages !== 2 ||
      flow.freeReference || !measured?.length) return;
  const split = part.blocks.findIndex(b => b.kind === "page-break" && b.pageBreakBefore);
  if (split < 3) return;
  const scope = part.blocks.slice(0, split).filter(b =>
    b.id === "cv.section.schule" || b.id === "cv.section.erfahrung");
  if (scope.length !== 2 || scope.some(b => b.kind !== "section" || b.width !== "full")) return;
  const jobs: Paragraph[] = [];
  for (const section of scope) {
    if (section.kind !== "section") return;
    for (const rail of walkBlocks(section.blocks)) {
      if (rail.kind !== "table" || !rail.id.endsWith(".dateRail")) continue;
      if (rail.position || rail.rows.length !== 1 || rail.rows[0].cells.length !== 2 ||
          rail.rows[0].cellRowSpans || rail.rows[0].spanContactColumns) return;
      const p = rail.rows[0].cells[1][0];
      if (p?.kind !== "paragraph" || !p.id.endsWith(".title") || p.runs.length !== 1 ||
          p.role !== "body" || p.align !== "left" || p.list || p.flowSurface ||
          Math.round((p.exactLineHeightPt ?? 0) * 20) !== 281 || twips(p.afterMm) !== 26) return;
      const r = p.runs[0], proof = measured.filter(b => b.id === p.id);
      const width = cvPinnedRegularWordAdvance(r.text);
      if (proof.length !== 1 || proof[0].lines !== 1 || proof[0].text.trim() !== r.text.trim() ||
          !(proof[0].sizePt && proof[0].sizePt >= 13 && proof[0].sizePt <= 14.5) ||
          Math.round(r.style.sizePt * 2) !== 19 || r.style.horizontalScalePct !== 129 ||
          !r.style.bold || r.style.italic || r.style.trackingPt || r.style.allCaps ||
          r.style.baselineLiftHalfPt || !/^(Trebuchet MS|Arial)$/i.test(r.style.font) ||
          !width || width.some(f => f.full * 11.5 * 1.18 > 205)) return;
      jobs.push(p);
    }
  }
  if (jobs.length !== 14) return;
  for (const p of jobs) p.runs[0].style = { ...p.runs[0].style, sizePt: 11.5, horizontalScalePct: 100 };
}

/** Move only the measured short education block within the stock
 * portrait-page gap, returning its lead to the same dated rail's tail.
 * Keep the portrait itself positioned independently of editable text. */
export function projectPortraitSchoolWindow(part:DocumentPart,flow:Flow){
  if(part.id!=="cv" || part.layout.mode!=="classic" || flow.pages!==1 ||
     !flow.measuredBaselines?.length || flow.freeReference)return;
  const images=walkBlocks(part.blocks).filter(b=>b.kind==="image");
  if(images.length!==1 || images[0].kind!=="image" || images[0].placement==="inline")return;
  const section=part.blocks.find(b=>b.id==="cv.section.schule");
  const practice=part.blocks.find(b=>b.id==="cv.section.erfahrung");
  if(section?.kind!=="section" || practice?.kind!=="section" || !section.heading || !practice.heading ||
     section.width!=="full" || practice.width!=="full" || section.blocks.length!==1 ||
     part.blocks.indexOf(practice)!==part.blocks.indexOf(section)+1)return;
  const a=section.heading,b=practice.heading;
  if(Math.round((a.exactLineHeightPt??0)*20)!==244 ||
     Math.round((b.exactLineHeightPt??0)*20)!==244 ||
     a.flowSurface?.spacingOwner || b.flowSurface?.spacingOwner)return;
  const pad=twips(a.flowSurface?.paddingYMm??0);
  if(pad>20 || twips(a.beforeMm)+pad!==115 || twips(b.beforeMm+(b.flowSurface?.paddingYMm??0))!==0)return;
  const entry=section.blocks[0],rail=entry.kind==="entry"&&entry.blocks.length===1?entry.blocks[0]:null;
  if(rail?.kind!=="table" || rail.position || !rail.id.endsWith(".dateRail") ||
     rail.rows.length!==1 || rail.rows[0].cells.length!==2 || rail.rows[0].cellRowSpans ||
     rail.rows[0].spanContactColumns || rail.rows[0].cells[1].length!==3)return;
  const tail=rail.rows[0].cells[1].at(-1);
  if(tail?.kind!=="paragraph" || !tail.id.endsWith(".description") ||
     Math.round((tail.exactLineHeightPt??0)*20)!==292 || twips(tail.afterMm)!==34 ||
     tail.runs.length!==1 || tail.list || tail.flowSurface || tail.beforeMm || tail.ruleColor ||
     tail.leadingRule || tail.bottomRule)return;
  const measured=[a,tail,b].map(q=>flow.measuredBaselines?.find(v=>v.id===q.id&&v.lines===1&&
    normalize(v.text)===normalize(q.runs.map(r=>r.text).join("")))?.baselinePt??NaN);
  const schoolSpan=measured[1]-measured[0], window=measured[2]-measured[1];
  if(![schoolSpan,window].every(Number.isFinite) || schoolSpan<44 || schoolSpan>51 ||
      window<15 || window>20)return;
  a.beforeMm=asMm(20-pad);
  tail.afterMm=asMm(124);
}

/** Spend excess space between two measured rubrics on the dated entries
 * that already belong above it. Nothing after the receiving heading moves. */
export function projectLocalPracticeBandSpacing(part: DocumentPart, flow: Flow) {
  const proof = flow.measuredBaselines;
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.pages !== 1 ||
      flow.freeReference || !proof?.length) return;
  const authored = new Map(proof.map((f) => [f.id, f]));
  if (authored.size !== proof.length) return;
  const index = part.blocks.findIndex((b) => b.id==="cv.section.erfahrung");
  if (index < 0) return;
  const practice = part.blocks[index], following = part.blocks[index+1];
  if (practice.kind !== "section" || practice.width !== "full" ||
      practice.contentIndentMm || practice.startPage !== 1 ||
      practice.blocks.length < 4 || practice.blocks.length > 7 ||
      following?.kind !== "section" || following.width !== "full" ||
      following.startPage !== 1 || !following.heading) return;
  if (part.blocks.some((b) => b.kind === "parallel-flow" || b.kind === "columns")) return;
  const sink = following.heading;
  if (!sink.exactLineHeightPt || sink.list ||
      (sink.flowSurface?.paddingYMm && !sink.flowSurface.spacingOwner) ||
      twips(sink.beforeMm) < 135 || !Number.isFinite(authored.get(sink.id)?.baselinePt)) return;
  const old = measureNativeFlow(part,authored);
  if (!old) return;
  const rows: { p: Paragraph; id: string; target: number; word: number }[] = [];
  for (const entry of practice.blocks) {
    const t = entry.kind === "entry" && entry.blocks.length === 1 ? entry.blocks[0] : undefined;
    if (t?.kind !== "table" || t.id !== entry.id+".dateRail" || t.position ||
        t.compactReadingBoundaries !== "one-twip" || t.rows.length !== 1 ||
        t.rows[0].cells.length !== 2 || t.rows[0].cellRowSpans ||
        t.rows[0].spanContactColumns || t.rows[0].cellDecorations) return;
    const [date,detail] = t.rows[0].cells;
    if (date.length !== 1 || detail.length < 2 || detail.length > 3) return;
    const id=entry.id+".date";
    const fields=[...date,...detail];
    if (fields.some((p) => {
      const f=authored.get(p.id);
      return p.kind!=="paragraph" || !p.id.startsWith(entry.id+".") ||
        p.list || p.flowSurface || !p.exactLineHeightPt || p.runs.length!==1 ||
        !f || ![1,2].includes(f.lines) || !Number.isFinite(f.baselinePt) ||
        normalize(p.runs[0].text)!==normalize(f.text);
    })) return;
    const desc=detail.at(-1);
    const pos=old.fields.get(id), css=authored.get(id);
    if (desc?.kind!=="paragraph" || desc.id!==entry.id+".description" ||
        twips(desc.afterMm)<8 || twips(desc.afterMm)>35 ||
        !pos || css?.lines!==1) return;
    rows.push({p:desc,id,target:css.baselinePt*TWIPS_PER_POINT,word:pos.baseline});
  }
  const deficits=rows.slice(0,-1).map((e,i) =>
    Math.round(rows[i+1].target-e.target - (rows[i+1].word-e.word)));
  const lo=Math.min(...deficits), hi=Math.max(...deficits);
  const ordinary=lo>=28 && hi<=40 && hi-lo<=2;
  // A short, densely serialized block can hide a larger repeated pitch
  // in an existing gap above its next rubric. Reserve that page space only
  // when all four native entries and the same receiving rubric prove it.
  const compressed=rows.length===4 && twips(sink.beforeMm)>=240 &&
    rows.every(({p})=>twips(p.afterMm)>=8 && twips(p.afterMm)<=11) &&
    lo>=49 && hi<=55 && hi-lo<=2;
  if (!ordinary && !compressed) return;
  const spend=deficits.reduce((x,y)=>x+y,0);
  if (spend>twips(sink.beforeMm)-62) return;
  const oldHeading=old.fields.get(sink.id);
  const originalSink=sink.beforeMm, restore=rows.map(({p})=>p.afterMm);
  const restoreAll=()=>{
    sink.beforeMm=originalSink;
    for (const [i,{p}] of rows.entries()) p.afterMm=restore[i];
  };
  if (!oldHeading || Math.abs(oldHeading.baseline-(authored.get(sink.id)!.baselinePt*TWIPS_PER_POINT))>41) return;
  for (const [i,n] of deficits.entries()) rows[i].p.afterMm=asMm(twips(rows[i].p.afterMm)+n);
  sink.beforeMm=asMm(twips(originalSink)-spend);
  const next=measureNativeFlow(part,authored);
  if (!next || Math.abs(old.bottom-next.bottom)>2) return restoreAll();
  const practiceIds=new Set(walkBlocks(practice.blocks).filter((b)=>b.kind==="paragraph").map(b=>b.id));
  for (const [id,field] of old.fields) if (!practiceIds.has(id) &&
      Math.abs((next.fields.get(id)?.baseline??Infinity)-field.baseline)>1)
    return restoreAll();
  for (const row of rows.slice(1)) {
    const position=next.fields.get(row.id);
    if (!position || Math.abs(position.baseline-row.target-(rows[0].word-rows[0].target))>2)
      return restoreAll();
  }
}
/** In a tightly fitted single sheet, move only surplus contact-row
 * tail space to its lead. The table rows that follow keep their Y positions. */
export function projectCompactContactOpening(part: DocumentPart, flow: Flow) {
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.pages !== 1 ||
      flow.freeReference || !flow.measuredBaselines ||
      !part.blocks.some((b) => b.kind === "parallel-flow" || (
        b.kind === "group" && b.id.startsWith("cv.reading-columns:") &&
        b.id.endsWith(".flow")
      ))) return;
  const contact = part.blocks.find((b) => b.id === "cv.section.person");
  if (contact?.kind !== "section" || contact.startPage !== 1 ||
      contact.width !== "full" || contact.blocks.length !== 1) return;
  const grid = contact.blocks[0];
  if (grid.kind !== "table" || grid.id !== "cv.person.contact" ||
      grid.position || grid.bodyBoundary || grid.firstCellStartParagraph ||
      grid.compactReadingBoundaries || grid.decoration?.paddingYMm ||
      grid.decoration?.borderWidthMm || grid.rows.length !== 3) return;
  const expected = [["cv.person.address","cv.person.place"],["cv.person.phone","cv.person.email"]];
  const rows = grid.rows.slice(0,2);
  const authored = new Map(flow.measuredBaselines.map((f) => [f.id,f]));
  const pairs: {p: Paragraph; y: number}[][] = [];
  for (const [i,r] of rows.entries()) {
    if (r.cells.length !== 2 || r.spanContactColumns || r.minimumHeightMm ||
        r.cellDecorations || r.cellRowSpans) return;
    const pair: {p: Paragraph; y: number}[] = [];
    for (const [j,cell] of r.cells.entries()) {
      const p = cell.length === 1 ? cell[0] : undefined;
      const a = authored.get(expected[i][j]);
      if (p?.kind !== "paragraph" || p.id !== expected[i][j] || p.list ||
        p.flowSurface || p.bottomRule || p.ruleColor || !p.exactLineHeightPt ||
        p.runs.length !== 1 || !a || a.lines !== 1 || !Number.isFinite(a.baselinePt) ||
        normalize(p.runs[0].text) !== normalize(a.text)) return;
      pair.push({p,y:a.baselinePt});
    }
    if (Math.abs(pair[0].y-pair[1].y)>0.1) return;
    pairs.push(pair);
  }
  const [first,next] = pairs;
  const line = first[0].p.exactLineHeightPt!;
  const before = twips(first[0].p.beforeMm), after = twips(first[0].p.afterMm);
  if (pairs.flat().some(({p})=>p.exactLineHeightPt!==line) || before!==0 ||
      next.some(({p})=>twips(p.beforeMm)!==0) ||
      first.some(({p})=>twips(p.beforeMm)!==before || twips(p.afterMm)!==after) ||
      after<32 || after>45 || line<12.5 || line>15.5) return;
  // Ordinary editable Word contact cells close with a one-point
  // paragraph boundary. Do not add pitch if the observed rows already align.
  const deficit = Math.round(line * TWIPS_PER_POINT) + after + 20 -
    Math.round((next[0].y-first[0].y)*TWIPS_PER_POINT);
  if (deficit<46 || deficit>65) return;
  const carry = Math.min(after - 2, Math.round(deficit * 0.58));
  for (const {p} of first) {
    p.beforeMm = asMm(before + carry);
    p.afterMm = asMm(after - carry);
  }
}
/** Correct a systematic downward body shift at its narrow native source:
 * the final contact row's unused lead. Do not move the name or earlier rows. */
export function projectMeasuredContactTailLead(part: DocumentPart, flow: Flow) {
  const proof=flow.measuredBaselines;
  if (part.id!=="cv" || part.layout.mode!=="classic" || flow.pages!==1 ||
      flow.freeReference || !proof?.length ||
      part.blocks.some(b=>["parallel-flow","columns","image","page-break"].includes(b.kind))) return;
  const authored=new Map(proof.map(f=>[f.id,f]));
  if (authored.size!==proof.length) return;
  const c=part.blocks.find(b=>b.id==="cv.section.person");
  const school=part.blocks.find(b=>b.id==="cv.section.schule");
  if (c?.kind!=="section" || c.width!=="full" || c.blocks.length!==1 ||
      school?.kind!=="section" || school.width!=="full" ||
      part.blocks.indexOf(school)!==part.blocks.indexOf(c)+1) return;
  const grid=c.blocks[0];
  if (grid.kind!=="table" || grid.id!=="cv.person.contact" || grid.rows.length!==3 ||
      grid.position || grid.bodyBoundary || grid.firstCellStartParagraph ||
      grid.compactReadingBoundaries || grid.decoration?.borderWidthMm ||
      grid.decoration?.paddingYMm || grid.rows.some(
        r=>r.cellDecorations || r.cellRowSpans || r.minimumHeightMm
      )) return;
  const tail=grid.rows[2];
  if (tail.spanContactColumns || tail.cells.length!==2 ||
      tail.cells.some(cell=>cell.length!==1)) return;
  const [label,value]=tail.cells.map(cell=>cell[0]);
  if (label.kind!=="paragraph" || value.kind!=="paragraph" ||
      label.id!=="cv.person.geburtsdatum.label" || value.id!=="cv.person.geburtsdatum" ||
      [label,value].some(p=>p.runs.length!==1 || p.list || p.flowSurface ||
        !p.exactLineHeightPt || twips(p.beforeMm)<72 || twips(p.beforeMm)>80 ||
        twips(p.afterMm)!==0) || twips(label.beforeMm)!==twips(value.beforeMm)) return;
  const old=measureNativeFlow(part,authored);
  const delta=(id:string)=>{
    const f=authored.get(id), k=old?.fields.get(id);
    if (!f || f.lines!==1 || !k || !Number.isFinite(f.baselinePt) ||
        normalize(f.text)!==normalize(k.row.runs.map(r=>r.text).join(""))) return Number.NaN;
    return k.baseline-f.baselinePt*TWIPS_PER_POINT;
  };
  const name=delta("cv.person.name"), addr=delta("cv.person.address");
  const birth=delta(value.id);
  const firstHeading=delta("cv.section.schule.heading");
  if (![name,addr,birth,firstHeading].every(Number.isFinite) ||
      Math.abs(name)>29 || addr<37 || addr>65 || birth<78 || birth>112 ||
      firstHeading<46 || firstHeading>96) return;
  const peers=[...authored.keys()].filter(id=>/^cv\.(?:section|entry)\./.test(id))
    .map(delta).filter(Number.isFinite).sort((a,b)=>a-b);
  if (peers.length<18 || peers[0]<-21 || peers[Math.floor(peers.length/4)]<25) return;
  const mid=peers[Math.floor(peers.length/2)];
  if (mid<40 || mid>77) return;
  const amount=Math.max(46,Math.min(65,Math.round(mid)));
  const before=[label.beforeMm,value.beforeMm];
  for (const p of [label,value]) p.beforeMm=asMm(twips(p.beforeMm)-amount);
  const changed=measureNativeFlow(part,authored);
  if (!changed || !old ||
      Math.abs(old.bottom-changed.bottom-amount)>1 ||
      [...old.fields].some(([id,base])=>{
        const next=changed.fields.get(id);
        const earlier=id==="cv.person.name" || id==="cv.documentTitle" ||
          id.startsWith("cv.person.") && !id.startsWith(value.id);
        return !next || Math.abs(base.baseline-next.baseline-(earlier?0:amount))>1;
      })) {
    label.beforeMm=before[0];
    value.beforeMm=before[1];
  }
}

/** Align the whole right contact track without narrowing native table
 * cells. A signed paragraph inset is allowed only with measured clearance
 * to the left sibling in both editable Word font stacks. */
export function projectMeasuredPairedContactTracks(
  part: DocumentPart, flow: Flow,
  allowContinuation = import.meta.env.VITE_CV_FLOW_TWO_PAGE_PAIRED_CONTACT_LAB === "1",
) {
  if (part.id!=="cv" || part.layout.mode!=="classic" || flow.freeReference) return;
  let blocks = part.blocks;
  let proof = flow.measuredBaselines;
  if (flow.pages===2 && allowContinuation && flow.measuredBaselinesByPage?.length===2) {
    // A physical continuation is already owned by the export. Restrict the
    // first-page heading grid to its real page and do not project its geometry
    // onto a repeated table or any continuation content.
    const seams = part.blocks.flatMap((b,i) =>
      b.kind==="page-break" && b.pageBreakBefore && b.id==="cv.classic.page.2" ? [i] : []);
    if (seams.length!==1 || seams[0]<3 || seams[0]>=part.blocks.length-1 ||
        walkBlocks(part.blocks.slice(seams[0]+1)).some(b=>b.kind==="page-break" ||
          /^cv\.person\.contact(?:\.|$)/.test(b.id)) ||
        flow.measuredBaselinesByPage[1].some(f=>f.id.startsWith("cv.person."))) return;
    blocks = part.blocks.slice(0,seams[0]);
    proof = flow.measuredBaselinesByPage[0];
  } else if (flow.pages!==1) return;
  if (!proof?.length || walkBlocks(blocks).some(b=>b.kind==="image" || b.kind==="page-break"))
    return;
  const authored=new Map(proof.map(f=>[f.id,f]));
  if (authored.size!==proof.length) return;
  const who=blocks.find(b=>b.id==="cv.section.person");
  const grid=who?.kind==="section" && who.width==="full" && who.blocks.length===1
    ? who.blocks[0] : undefined;
  if (grid?.kind!=="table" || grid.id!=="cv.person.contact" || !grid.widthMm ||
      grid.position || grid.decoration?.borderWidthMm || grid.compactReadingBoundaries ||
      !grid.widths || grid.widths.length!==2 || grid.rows.length!==3 ||
      grid.rows.some(r=>r.cellRowSpans || r.cellDecorations || r.minimumHeightMm)) return;

  const keys=[["cv.person.address","cv.person.place"],["cv.person.phone","cv.person.email"],
    ["cv.person.geburtsdatum.label","cv.person.geburtsdatum"]];
  const a=authored.get(keys[0][0]), city=authored.get(keys[0][1]);
  if (!a || !city || a.lines!==1 || city.lines!==1 || a.xPt===undefined || city.xPt===undefined)
    return;
  const authoredOffset=city.xPt-a.xPt;
  const [leftMm,rightMm]=tableColumnWidths(grid,grid.widthMm);
  const delta=Math.round(leftMm*72/25.4*20)-Math.round(authoredOffset*20);
  if (!Number.isFinite(delta) || delta<170 || delta>280 ||
      authoredOffset<65 || authoredOffset>73 ||
      leftMm*72/25.4<78 || leftMm*72/25.4>84) return;
  const jobs:{left:Paragraph;right:Paragraph;pct:number;size:number}[]=[];
  for (const [i,row] of grid.rows.entries()) {
    if (i===1 && row.spanContactColumns) {
      if (row.cells.length!==2 || row.cells[0].length!==1 || row.cells[1].length!==0 ||
          row.cells[0][0].id!==keys[i][1]) return;
      continue;
    }
    if (row.spanContactColumns || row.cells.length!==2 || row.cells.some(c=>c.length!==1)) return;
    const [l,r]=row.cells.map(c=>c[0]);
    if (l.kind!=="paragraph" || r.kind!=="paragraph" || l.id!==keys[i][0] || r.id!==keys[i][1] ||
       [l,r].some(p=>p.list || p.flowSurface || p.align!=="left" ||
        p.runs.length!==1 || (!p.exactLineHeightPt &&
          !(flow.pages===2 && allowContinuation && i===2 && p===l &&
            p.minimumLineHeightPt && p.minimumLineHeightPt >= p.runs[0].style.sizePt*1.27 &&
            p.minimumLineHeightPt <= 16)) ||
        p.indentMm || p.rightIndentMm || p.runs[0].style.trackingPt ||
        p.runs[0].style.horizontalScalePct!==undefined || p.runs[0].style.bold ||
        p.runs[0].style.italic || p.runs[0].style.allCaps ||
        !/^(Trebuchet MS|Arial)$/i.test(p.runs[0].style.font))) return;
    const lt=l.runs[0].text, rt=r.runs[0].text;
    const lr=authored.get(l.id), rr=authored.get(r.id);
    if (!rr || rr.lines!==1 || rr.xPt===undefined || Math.abs(rr.xPt-city.xPt)>.3 ||
        rr.text!==rt || (i!==2 ? !lr || lr.lines!==1 || lr.xPt===undefined ||
          Math.abs(lr.xPt-a.xPt)>.25 || lr.text!==lt ||
          Math.abs(rr.baselinePt-lr.baselinePt)>.2 : lt!=="Geburtsdatum:")) return;
    const ll=cvRegularNativeAdvance(lt,10), rl=cvRegularNativeAdvance(rt,10);
    if (!ll || !rl) return;
    const ls=Math.round(l.runs[0].style.sizePt*2)/2, rs=Math.round(r.runs[0].style.sizePt*2)/2;
    const leftInk=Math.max(...ll.map(f=>f.full))*ls;
    const rightInk=Math.max(...rl.map(f=>f.full))*rs;
    const pp=(grid.decoration?.paddingXMm??0)*72/25.4;
    const preferredClearance=2.25+Math.min(1.55,Math.max(0,(authoredOffset-67)*.38));
    const allowed=i===2 ? [ls,ls-.5,ls-1] : [ls];
    let clearance=preferredClearance, limit=authoredOffset-clearance;
    let size=allowed.find(v=>v>=9.5 && leftInk*v/ls*.9<=limit);
    if (size===undefined) {
      // The same physical minimum still applies when a preferred extra
      // breathing allowance would veto an otherwise safe one-line pair.
      clearance=2.25;
      limit=authoredOffset-clearance;
      size=allowed.find(v=>v>=9.5 && leftInk*v/ls*.9<=limit);
    }
    if (size===undefined || rightInk>rightMm*72/25.4-2*pp-3) return;
    const widthAtSize=leftInk*size/ls;
    const pct=Math.min(100,Math.floor(limit*100/widthAtSize));
    if (pct<90 || widthAtSize*pct/100+clearance>authoredOffset) return;
    jobs.push({left:l,right:r,pct,size});
  }
  if (jobs.length<2) return;
  for (const {left,right,pct,size} of jobs) {
    if (pct<100 || size!==left.runs[0].style.sizePt) {
      left.runs[0].style={...left.runs[0].style,sizePt:size,
        ...(pct<100?{horizontalScalePct:pct}:{})};
    }
    right.indentMm=asMm(-delta);
    right.rightIndentMm=asMm(delta);
  }
}

/** Keep the three values on the measured right-hand axis without moving a
 * table edge or changing line heights. Verify clearance on both native faces. */
export function projectObservedContactValueAxis(part:DocumentPart,flow:Flow) {
  const first=flow.measuredBaselinesByPage?.[0];
  if(part.id!=="cv"||part.layout.mode!=="classic"||flow.pages!==2||!first||
     flow.freeReference||flow.measuredBaselinesByPage?.length!==2)return;
  const seam=part.blocks.findIndex(b=>b.kind==="page-break"&&b.id==="cv.classic.page.2");
  if(seam<0)return;
  const opening=part.blocks.slice(0,seam);
  if(walkBlocks(opening).some(b=>b.kind==="image"))return;
  const section=opening.find(b=>b.id==="cv.section.person");
  const grid=section?.kind==="section"&&section.width==="full"&&section.blocks.length===1
    ?section.blocks[0]:undefined;
  if(grid?.kind!=="table"||grid.id!=="cv.person.contact"||!grid.widthMm||grid.position||
     grid.decoration?.borderWidthMm||grid.decoration?.paddingXMm||
     grid.widths.length!==2||grid.rows.length!==3)return;
  const matches=new Map(first.map(f=>[f.id,f]));
  if(matches.size!==first.length)return;
  const street=matches.get("cv.person.address"), city=matches.get("cv.person.place");
  if(!street||!city||street.xPt==null||city.xPt==null||street.lines!==1||city.lines!==1)return;
  const measuredOffset=city.xPt-street.xPt;
  const [leftMm,rightMm]=tableColumnWidths(grid,grid.widthMm);
  const delta=Math.round(leftMm*72/25.4*20)-Math.round(measuredOffset*20);
  if(!Number.isFinite(delta)||delta<35||delta>95||measuredOffset<65||measuredOffset>86)return;
  const jobs:{left:Paragraph;right:Paragraph;labelWidth:number}[]=[];
  for(const [i,[k,v]] of [["address","place"],["phone","email"],["geburtsdatum.label","geburtsdatum"]].entries()){
    const row=grid.rows[i];
    if(row.spanContactColumns||row.cellDecorations||row.cellRowSpans||
       row.cells.length!==2||row.cells.some(c=>c.length!==1))return;
    const [l,r]=row.cells.map(c=>c[0]);
    if(l.kind!=="paragraph"||r.kind!=="paragraph"||
       l.id!=="cv.person."+k||r.id!=="cv.person."+v||
       [l,r].some(p=>p.runs.length!==1||p.align!=="left"||p.indentMm||p.rightIndentMm||p.flowSurface||
         p.list||(!p.exactLineHeightPt&&!p.minimumLineHeightPt)))return;
    const lt=l.runs[0],rt=r.runs[0], lm=matches.get(l.id),rm=matches.get(r.id);
    if(!rm||rm.lines!==1||rm.xPt==null||Math.abs(rm.xPt-city.xPt)>.35||
       normalize(rt.text)!==normalize(rm.text)||!rm.firstWidthPt||
       (i<2?(!lm||lm.lines!==1||lm.xPt==null||Math.abs(lm.xPt-street.xPt)>.35||
         normalize(lt.text)!==normalize(lm.text)||!lm.firstWidthPt):lt.text!=="Geburtsdatum:"))return;
    const estimate=(a:typeof lt)=>{
      if(a.style.bold||a.style.italic||a.style.underline||a.style.allCaps||a.style.backgroundColor||
         a.style.trackingPt||!/^Arial$|^Trebuchet MS$/.test(a.style.font))return;
      const metrics=cvRegularNativeAdvance(a.text,8);
      const size=Math.round(a.style.sizePt*2)/2;
      if(!metrics||metrics.length!==2||size<9.5||size>12)return;
      return Math.max(...metrics.map(f=>f.full))*size;
    };
    const leftFull=estimate(lt),rightFull=estimate(rt);
    if(!leftFull||!rightFull)return;
    const leftScale=lt.style.horizontalScalePct??100,rightScale=rt.style.horizontalScalePct??100;
    const leftLimit=measuredOffset-2.25;
    if(rightFull*rightScale/100>rightMm*72/25.4-4||
       rm.firstWidthPt>rightMm*72/25.4-4)return;
    const labelWidth=i===2?Math.min(leftScale,Math.floor(leftLimit*100/leftFull)):leftScale;
    if(labelWidth<90||leftFull*labelWidth/100>leftLimit||
       (i<2&&lm!.firstWidthPt!>leftLimit))return;
    jobs.push({left:l,right:r,labelWidth});
  }
  for(const {left,right,labelWidth} of jobs){
    if(labelWidth!==(left.runs[0].style.horizontalScalePct??100))
      left.runs[0].style={...left.runs[0].style,horizontalScalePct:labelWidth};
    right.indentMm=asMm(-delta);
    right.rightIndentMm=asMm(delta);
  }
}
/** Share the measured caption-to-body gap for two independent lanes on a
 * roomy continuation. No page, title, item or lane widths are changed. */
export function projectMeasuredSidebarTailGaps(part: DocumentPart, flow: Flow) {
  const proof=flow.measuredBaselinesByPage?.[1];
  const ink=flow.sidebarContinuationInkBottomMm;
  if (part.id!=="cv" || part.layout.mode!=="sidebar" || part.layout.side!=="right" ||
      flow.pages!==2 || flow.freeReference || !proof?.length || !ink || !Number.isFinite(ink))
    return;
  const i=part.blocks.findIndex(b=>b.id==="cv.sidebar.continuation");
  const table=part.blocks[i], seam=part.blocks[i-1];
  if (table?.kind!=="table" || table.position || table.bodyBoundary ||
      table.rows.length!==1 || table.rows[0].cells.length!==3 ||
      table.rows[0].cellRowSpans || table.rows[0].spanContactColumns ||
      seam?.kind!=="page-break" || seam.id!=="cv.sidebar.page-break" || !seam.pageBreakBefore)
    return;
  const source=new Map(proof.map(f=>[f.id,f]));
  if (source.size!==proof.length) return;
  const shadow={...part,blocks:[table]};
  const before=measureNativeFlow(shadow,source);
  const bottom=part.page.heightMm-part.page.margins.bottom;
  if (!before || ink+7>=bottom) return;
  const changes:{row:Paragraph;add:number}[]=[];
  for (const [lane,section] of [[2,"staerken"],[0,"referenzen"]] as const) {
    const list=walkBlocks(table.rows[0].cells[lane]);
    const title=list.find(b=>b.id===`cv.section.${section}.heading`);
    const children=list.filter(b=>b.kind==="paragraph" &&
      b.id.startsWith(`cv.entry.${section}:`));
    const child=children[0];
    if (title?.kind!=="paragraph" || child?.kind!=="paragraph" || child.beforeMm ||
        title.runs.length!==1 || child.runs.length!==1 || !child.exactLineHeightPt ||
        child.flowSurface || (section==="staerken" &&
          (!title.exactLineHeightPt || children.length!==2 || !child.list)) ||
        (section==="referenzen" && (children.length!==3 || child.list ||
          !child.id.endsWith(".name")))) return;
    const a=source.get(title.id), b=source.get(child.id);
    const ac=before.fields.get(title.id), bc=before.fields.get(child.id);
    if (!a || !b || !ac || !bc || a.lines!==1 || b.lines!==1 ||
        normalize(a.text)!==normalize(title.runs[0].text) ||
        normalize(b.text)!==normalize(child.runs[0].text)) return;
    const deficit=Math.round((b.baselinePt-a.baselinePt)*TWIPS_PER_POINT-(bc.baseline-ac.baseline));
    if (!Number.isFinite(deficit) || deficit<48 || deficit>110) return;
    changes.push({row:child,add:Math.min(75,Math.round(deficit*.95))});
  }
  for (const {row,add} of changes) row.beforeMm=asMm(add);
  const after=measureNativeFlow(shadow,source);
  if (!after || after.bottom-before.bottom>100 || after.bottom>twips(bottom-5))
    for (const {row} of changes) row.beforeMm=0;
}
/** Split a measured local practice pitch loss between its own trailing
 * editable gaps and a following, short, parallel group. The group is never
 * repacked or split, and the existing page budget is still mandatory. */
export function projectMeasuredMasonryPracticeLead(part: DocumentPart, flow: Flow) {
  const proof=flow.measuredBaselines;
  if (part.id!=="cv" || part.layout.mode!=="classic" || flow.pages!==1 ||
      flow.freeReference || !proof?.length || !flow.pageInkBottomMm?.[0] ||
      walkBlocks(part.blocks).some(b=>b.kind==="image" || b.kind==="page-break")) return;
  const source=new Map(proof.map(f=>[f.id,f]));
  if (source.size!==proof.length) return;
  const index=part.blocks.findIndex(b=>b.id==="cv.section.erfahrung");
  if (index<0) return;
  const main=part.blocks[index], next=part.blocks[index+1], trailing=part.blocks[index+2];
  if (main.kind!=="section" || main.width!=="full" || main.contentIndentMm ||
      main.blocks.length!==7 || next?.kind!=="group" ||
      !next.id.startsWith("cv.reading-columns:") || !next.id.endsWith(".flow") ||
      next.blocks.length!==1 || trailing?.kind!=="section" || trailing.id!=="cv.section.referenzen")
    return;
  const box=next.blocks[0];
  if (box.kind!=="table" || box.position || box.rows.length!==1 ||
      box.rows[0].cellRowSpans || box.rows[0].minimumHeightMm || box.rows[0].spanContactColumns)
    return;
  const cells=box.rows[0].cells.filter(cell=>cell.length);
  if (cells.length<2 || cells.length>3 || cells.some(c=>c.length!==1 && c.length!==2)) return;
  const rubrics=cells.flat();
  if (rubrics.length!==3 || rubrics.some(b=>b.kind!=="section" || !b.heading ||
      !["cv.section.sprachen","cv.section.hobbys","cv.section.staerken"].includes(b.id) ||
      b.heading.list || !b.heading.beforeMm || b.heading.beforeMm<1.25)) return;
  const sinks=rubrics.map(b=>(b as Extract<DocBlock,{kind:"section"}>).heading!);
  const old=measureNativeFlow(part,source);
  if (!old) return;
  const rows: {date:string; borrowed:Paragraph; before:number; y:number; lines:number}[]=[];
  for (const e of main.blocks) {
    const t=e.kind==="entry" && e.blocks.length===1?e.blocks[0]:undefined;
    if (t?.kind!=="table" || !t.id.endsWith(".dateRail") || t.position ||
        t.compactReadingBoundaries!=="one-twip" || t.rows.length!==1 ||
        t.rows[0].cells.length!==2 || t.rows[0].cellRowSpans || t.rows[0].cellDecorations) return;
    const [a,b]=t.rows[0].cells;
    if (a.length!==1 || b.length!==3) return;
    const d=a[0], p=b[2], hit=source.get(d.id), hint=source.get(p.id);
    const model=old.fields.get(d.id);
    if (d.kind!=="paragraph" || p.kind!=="paragraph" || !p.exactLineHeightPt ||
        p.flowSurface || p.list || p.runs.length!==1 || !hit || hit.lines!==1 || !model ||
        !hint || ![1,2].includes(hint.lines) || normalize(hint.text)!==normalize(p.runs[0].text) ||
        !Number.isFinite(hit.baselinePt) || twips(p.afterMm)<22 || twips(p.afterMm)>31)
      return;
    rows.push({date:d.id,borrowed:p,before:model.baseline,y:hit.baselinePt*TWIPS_PER_POINT,lines:hint.lines});
  }
  const losses=rows.slice(0,-1).map((r,i)=>
    Math.round(rows[i+1].y-r.y-(rows[i+1].before-r.before)));
  const mixed=rows.slice(0,2).every(r=>r.lines===2) && rows.slice(2).every(r=>r.lines===1);
  if (!((mixed && losses.slice(0,2).every(x=>x>=25 && x<=35) &&
      losses.slice(2).every(x=>x>=7 && x<=13)) ||
      losses.every(x=>x>=7 && x<=13))) return;
  const adds=losses.map(x=>Math.round(x*.55));
  const total=adds.reduce((a,b)=>a+b,0);
  const cut=Math.round(total*(mixed ? .60 : .70));
  const moves=new Map<Paragraph,{before:number;after:number}>();
  for (const r of rows.slice(0,-1)) moves.set(r.borrowed,{before:r.borrowed.beforeMm,after:r.borrowed.afterMm});
  for (const s of sinks) moves.set(s,{before:s.beforeMm,after:s.afterMm});
  if (sinks.some(s=>twips(s.beforeMm)-cut<52)) return;
  for (const [i,t] of rows.slice(0,-1).entries())
    t.borrowed.afterMm=asMm(twips(t.borrowed.afterMm)+adds[i]);
  for (const s of sinks) s.beforeMm=asMm(twips(s.beforeMm)-cut);
  const adjusted=measureNativeFlow(part,source);
  const open=old.fields.get(rows[0].date)?.baseline;
  const close=adjusted?.fields.get(rows.at(-1)!.date)?.baseline;
  if (!adjusted || open===undefined || close===undefined ||
      Math.abs(adjusted.bottom-old.bottom)>45 ||
      adjusted.bottom>twips(part.page.heightMm-2.6) ||
      Math.abs((close-open)-(rows.at(-1)!.y-rows[0].y))>losses.reduce((a,b)=>a+b,0)*.62) {
    for (const [p,earlier] of moves) {
      p.beforeMm=earlier.before;
      p.afterMm=earlier.after;
    }
  }
}
/** Reallocate the internal spacing of proven dated native cells while
 * conserving the cell footprint. The authored short-line baseline is a
 * target, not a license to move the section or alter a wrapped line. */
export function projectMeasuredDatedCellGaps(part: DocumentPart, flow: Flow) {
  const proof=flow.measuredBaselines;
  if (part.id!=="cv" || part.layout.mode!=="classic" || flow.pages!==1 ||
      !proof?.length || flow.freeReference) return;
  const source=new Map(proof.map(f=>[f.id,f]));
  if (source.size!==proof.length) return;
  const i=part.blocks.findIndex(b=>b.id==="cv.section.erfahrung");
  const practice=part.blocks[i], next=part.blocks[i+1];
  if (practice?.kind!=="section" || practice.width!=="full" || practice.contentIndentMm ||
      practice.blocks.length!==7 || !practice.heading ||
      next?.kind!=="group" || !next.id.startsWith("cv.reading-columns:") ||
      !["sprachen","hobbys","staerken"].every(k=>next.id.includes("cv.section."+k))) return;
  const old=measureNativeFlow(part,source);
  const heading=source.get(practice.heading.id);
  const oldHead=old?.fields.get(practice.heading.id);
  if (!old || !heading || heading.lines!==1 || !oldHead ||
      normalize(heading.text)!==normalize(practice.heading.runs.map(r=>r.text).join("")) ||
      !Number.isFinite(heading.baselinePt)) return;
  const firstLines=practice.blocks.map(e=>source.get(e.id+".description")?.lines);
  const leadingPair=firstLines.slice(0,2).every(l=>l===2) && firstLines.slice(2).every(l=>l===1);
  const separatedPair=firstLines[0]===1 && firstLines.filter(l=>l===2).length===2 &&
    firstLines.every((l,i)=>(l===1 || l===2) && !(l===2 && firstLines[i-1]===2));
  if (!leadingPair && !separatedPair) return;
  const origin=oldHead.baseline-heading.baselinePt*TWIPS_PER_POINT;
  // Consecutive leading wrapped rows consume a native table boundary
  // earlier than the simplified footprint. Use their smaller verified
  // common lead rather than treating every remaining cell as shifted alike.
  const conservativelyLostBoundary=21;
  const relativeTarget=new Map<string,number>();
  const changes=new Map<Paragraph,{offset:number;oldBefore:number;oldAfter:number;before:number;after:number}>();
  for (const [i,e] of practice.blocks.entries()) {
    const t=e.kind==="entry" && e.blocks.length===1 ? e.blocks[0] : undefined;
    if (t?.kind!=="table" || t.position || !t.id.endsWith(".dateRail") ||
      t.compactReadingBoundaries!=="one-twip" || t.rows.length!==1 ||
      t.rows[0].cells.length!==2 || t.rows[0].cellDecorations ||
      t.rows[0].spanContactColumns || t.rows[0].cellRowSpans) return;
    const [left,right]=t.rows[0].cells;
    if (left.length!==1 || right.length!==3) return;
    for (const details of [left,right]) {
      const cell: { p:Paragraph; shift:number; after:number }[]=[];
      for (const p of details) {
        if (p.kind!=="paragraph" || p.runs.length!==1 || p.list || p.flowSurface ||
            !p.exactLineHeightPt || p.beforeMm || twips(p.afterMm)<24 || twips(p.afterMm)>36)
          return;
        const f=source.get(p.id), model=old.fields.get(p.id);
        if (!f || !model || ![1,2].includes(f.lines) || !Number.isFinite(f.baselinePt) ||
            normalize(f.text)!==normalize(p.runs[0].text)) return;
        const reference=f.baselinePt*TWIPS_PER_POINT+origin+(leadingPair && i>0?conservativelyLostBoundary:0);
        relativeTarget.set(p.id,reference);
        const delta=reference-model.baseline;
        const shift=f.lines===1 && Math.abs(delta)>=9 ? Math.max(-24,Math.min(24,Math.round(delta*.8))) : 0;
        cell.push({p,shift,after:twips(p.afterMm)});
      }
      if (cell[0].shift<0) cell[0].shift=0;
      const weights=cell.map((r,k)=>r.after-r.shift+(cell[k+1]?.shift??0));
      if (weights.some(w=>w<2 || w>58)) continue;
      for (const [k,r] of cell.entries()) {
        const before=k===0?r.shift:0, after=weights[k];
        if (r.shift!==0 || after!==r.after)
          changes.set(r.p,{offset:r.shift,oldBefore:r.p.beforeMm,oldAfter:r.p.afterMm,before,after});
      }
    }
  }
  if ([...changes.values()].filter(x=>x.offset!==0).length<4) return;
  for (const [p,q] of changes) {
    p.beforeMm=asMm(q.before);
    p.afterMm=asMm(q.after);
  }
  const final=measureNativeFlow(part,source);
  let improves=0;
  for (const [id,f] of old.fields) if (final?.fields.has(id)) {
    const g=final.fields.get(id)!;
    const delta=g.baseline-f.baseline, expected=changes.get(f.row)?.offset??0;
    if (Math.abs(delta-expected)>1) {improves=-Infinity;break;}
    if (expected) {
      const target=relativeTarget.get(id)!;
      improves+=Math.abs(f.baseline-target)-Math.abs(g.baseline-target);
    }
  }
  if (!final || Math.abs(final.bottom-old.bottom)>1 || improves<45) {
    for (const [p,q] of changes) {
      p.beforeMm=q.oldBefore;
      p.afterMm=q.oldAfter;
    }
  }
}
/** Share the masked space after the last main-column entry with its
 * authored opening caption gap. A tight two-page sheet receives no extra
 * height and its existing page-boundary owner stays in place. */
export function projectSidebarBalancedPracticeGap(part: DocumentPart, flow: Flow) {
  const source=flow.measuredBaselinesByPage?.[0];
  if (part.id!=="cv" || part.layout.mode!=="sidebar" || part.layout.side!=="right" ||
      flow.pages!==2 || flow.freeReference || !source?.length) return;
  const i=part.blocks.findIndex(b=>b.id==="cv.sidebar");
  const opening=part.blocks[i], seam=part.blocks[i+1], continuation=part.blocks[i+2];
  if (opening?.kind!=="table" || opening.position || opening.rows.length!==1 ||
      opening.rows[0].cells.length!==3 || opening.rows[0].cellRowSpans ||
      opening.rows[0].spanContactColumns || seam?.kind!=="page-break" ||
      seam.id!=="cv.sidebar.page-break" || !seam.pageBreakBefore ||
      continuation?.kind!=="table" || continuation.id!=="cv.sidebar.continuation") return;
  const body=opening.rows[0].cells[0];
  const practice=body.at(-1);
  if (practice?.kind!=="section" || practice.id!=="cv.section.erfahrung" ||
      practice.width!=="full" || practice.contentIndentMm) return;
  const h=practice.heading??walkBlocks(practice.blocks).find(q=>q.id==="cv.section.erfahrung.heading");
  if (h?.kind!=="paragraph" || h.id!=="cv.section.erfahrung.heading") return;
  // Typography can lower semantic entries into their owned native rails
  // before the export model reaches this last geometry pass.
  const contents=walkBlocks(practice.blocks).filter((c):c is TableBlock=>c.kind==="table");
  if (contents.length<7 || contents.length>13 ||
      contents.some(c=>c.position || !c.id.startsWith("cv.entry.erfahrung:") ||
        !c.id.endsWith(".dateRail") || c.rows.length!==1 ||
        c.rows[0].cells.length!==2 || c.rows[0].cellRowSpans ||
        c.rows[0].spanContactColumns)) return;
  const first=contents[0], last=contents.at(-1);
  if (first?.kind!=="table" || last?.kind!=="table" ||
      !h.exactLineHeightPt || h.exactLineHeightPt<14.8 || h.exactLineHeightPt>15.2 ||
      twips(h.afterMm)<28 || twips(h.afterMm)>34 ||
      twips(last.afterMm??0)<115 || twips(last.afterMm??0)>145) return;
  const text=first.rows[0].cells[1][0];
  const date=first.rows[0].cells[0][0];
  if (text?.kind!=="paragraph" || !text.id.endsWith(".title") ||
      date?.kind!=="paragraph" || !date.id.endsWith(".date") ||
      !text.exactLineHeightPt || !date.exactLineHeightPt || text.flowSurface || date.flowSurface) return;
  const authored=new Map(source.map(f=>[f.id,f]));
  if (authored.size!==source.length) return;
  const shadow={...part,blocks:body};
  const original=measureNativeFlow(shadow,authored);
  const target=(p:Paragraph)=>{
    const f=authored.get(p.id), n=original?.fields.get(p.id);
    if (!f || !n || f.lines!==1 || !Number.isFinite(f.baselinePt) ||
      normalize(f.text)!==normalize(p.runs.map(r=>r.text).join(""))) return NaN;
    return f.baselinePt*TWIPS_PER_POINT-n.baseline;
  };
  const head=target(h), bodyText=target(text)-head, bodyDate=target(date)-head;
  if (!original || !Number.isFinite(bodyText) || !Number.isFinite(bodyDate) ||
      bodyText<55 || bodyText>104 || bodyDate<40 || bodyDate>86 ||
      Math.abs(bodyText-bodyDate)>22) return;
  const carry=Math.min(50,Math.floor(Math.min(bodyText,bodyDate)*.9));
  const a=h.afterMm,b=last.afterMm;
  h.afterMm=asMm(twips(a)+carry);
  last.afterMm=asMm(twips(b??0)-carry);
  const moved=measureNativeFlow(shadow,authored);
  if (!moved || Math.abs(original.bottom-moved.bottom)>1 ||
      Math.abs((moved.fields.get(h.id)?.baseline??Infinity)-original.fields.get(h.id)!.baseline)>1 ||
      Math.abs((moved.fields.get(text.id)?.baseline??Infinity)-original.fields.get(text.id)!.baseline-carry)>1) {
    h.afterMm=a;
    last.afterMm=b;
  }
}

/** A dense native contact grid can borrow part of the isolated final-row
 * lead without moving that last row or increasing the document footprint. */
export function projectBalancedCompactContactGroup(part: DocumentPart, flow: Flow) {
  const measured=flow.measuredBaselines;
  if (part.id!=="cv" || part.layout.mode!=="classic" || flow.pages!==1 ||
      flow.freeReference || !measured?.length ||
      !part.blocks.some(b=>b.kind==="group" && b.id.startsWith("cv.reading-columns:"))) return;
  const authored=new Map(measured.map(f=>[f.id,f]));
  if (authored.size!==measured.length) return;
  const who=part.blocks.find(b=>b.id==="cv.section.person");
  const block=who?.kind==="section" && who.blocks.length===1 && who.width==="full"
    ? who.blocks[0]:undefined;
  if (block?.kind!=="table" || block.id!=="cv.person.contact" || block.position ||
      block.rows.length!==3 || block.compactReadingBoundaries ||
      block.decoration?.paddingYMm || block.decoration?.borderWidthMm ||
      block.rows.some(r=>r.cellDecorations || r.cellRowSpans || r.spanContactColumns ||
        r.cells.length!==2 || r.cells.some(c=>c.length!==1))) return;
  const rows=block.rows.map(r=>r.cells.map(c=>c[0]));
  const expected=[["cv.person.address","cv.person.place"],["cv.person.phone","cv.person.email"],
    ["cv.person.geburtsdatum.label","cv.person.geburtsdatum"]];
  const group:Paragraph[][]=[];
  for (const [i,r] of rows.entries()) {
    const pair:Paragraph[]=[];
    for (const [j,p] of r.entries()) {
      if (p.kind!=="paragraph" || p.id!==expected[i][j] ||
          p.list || p.flowSurface || !p.exactLineHeightPt ||
          p.runs.length!==1 || p.bottomRule || p.ruleColor) return;
      const f=authored.get(p.id);
      if (i!==2 || j!==0) {
        if (!f || f.lines!==1 || !Number.isFinite(f.baselinePt) ||
            normalize(f.text)!==normalize(p.runs[0].text)) return;
      }
      pair.push(p);
    }
    if (twips(pair[0].beforeMm)!==twips(pair[1].beforeMm)) return;
    group.push(pair);
  }
  const [first,second,final]=group;
  const beforeFirst=twips(first[0].beforeMm), beforeLast=twips(final[0].beforeMm);
  // The single first-row projection has already proved the actual, early
  // compact contact pattern; avoid shifting a correctly authored group.
  if (beforeFirst<24 || beforeFirst>34 || twips(second[0].beforeMm)!==0 ||
      beforeLast<72 || beforeLast>82 ||
      first.some(p=>twips(p.afterMm)>12) ||
      second.some(p=>twips(p.afterMm)<30 || twips(p.afterMm)>38)) return;
  const pre=measureNativeFlow(part,authored);
  if (!pre) return;
  const wanted=(p:Paragraph)=>authored.get(p.id)!.baselinePt*TWIPS_PER_POINT;
  const need=(p:Paragraph)=>wanted(p)-(pre.fields.get(p.id)?.baseline??Infinity);
  const goal=(p:Paragraph)=>need(p)-need(final[1]);
  const firstGap=goal(first[0]), secondGap=goal(second[0]);
  if (!Number.isFinite(firstGap) || !Number.isFinite(secondGap) ||
      firstGap<48 || firstGap>110 || secondGap<35 || secondGap>100 ||
      Math.abs(firstGap-secondGap)>38) return;
  const carry=Math.min(48,beforeLast-22,Math.floor(Math.min(firstGap,secondGap)*.85));
  if (carry<29) return;
  for (const p of first) p.beforeMm=asMm(beforeFirst+carry);
  for (const p of final) p.beforeMm=asMm(beforeLast-carry);
  const post=measureNativeFlow(part,authored);
  const owned=new Set([...first,...second].map(p=>p.id));
  if (!post || Math.abs(post.bottom-pre.bottom)>1 ||
      [...pre.fields].some(([k,v])=>
        Math.abs((post.fields.get(k)?.baseline??Infinity)-v.baseline-(owned.has(k)?carry:0))>1)) {
    for (const p of first) p.beforeMm=asMm(beforeFirst);
    for (const p of final) p.beforeMm=asMm(beforeLast);
  }
}

/** Rebalance two neighboring reserved gaps; never expand the total reading
 * track or move the remaining CV. Only apply to ordinary stock first pages
 * whose authored school data shares one consistently early native origin. */
export function projectSchoolGapTransfer(part:DocumentPart,flow:Flow) {
  if (part.id!=="cv" || part.layout.mode!=="classic" || flow.pages!==1 || flow.freeReference) return;
  const proof=flow.measuredBaselinesByPage?.[0]??flow.measuredBaselines;
  if (!proof?.length) return;
  const fields=new Map(proof.map(x=>[x.id,x]));
  if (fields.size!==proof.length || walkBlocks(part.blocks).some(p=>p.kind==="image"||p.kind==="page-break"))return;
  const k=part.blocks.findIndex(b=>b.id==="cv.section.person");
  const [who,school,practice]=part.blocks.slice(k,k+3);
  if(k<0 || who?.kind!=="section" || who.blocks.length!==1 || school?.kind!=="section" ||
    school.id!=="cv.section.schule" || school.width!=="full" || !school.heading ||
    practice?.kind!=="section" || practice.id!=="cv.section.erfahrung" || practice.width!=="full" ||
    !practice.heading || school.blocks.length!==1 || practice.blocks.length<2 ||
    [school.heading,practice.heading].some(h=>h.flowSurface?.spacingOwner||h.list||h.role!=="heading"||
      !h.exactLineHeightPt||h.align!=="left"||h.runs.length!==1))return;
  const grid=who.blocks[0];
  if(grid.kind!=="table" || grid.id!=="cv.person.contact" || grid.position || grid.rows.length!==3 ||
    grid.rows.some(r=>r.cellRowSpans) || !grid.afterMm)return;
  const schoolRows=walkBlocks(school.blocks).filter((p):p is Paragraph=>p.kind==="paragraph"&&/^cv\.entry\.schule:/.test(p.id));
  if(schoolRows.length<3 || schoolRows.length>4 ||
    schoolRows.some(p=>!p.exactLineHeightPt||p.runs.length!==1||p.list||p.flowSurface))return;
  const names=[school.heading.id,...schoolRows.map(p=>p.id)];
  const start=measureNativeFlow(part,fields);
  if(!start)return;
  const expected=(id:string)=>{
    const x=fields.get(id),y=start.fields.get(id);
    return x && y && x.lines === 1 &&
      normalize(y.row.runs.map(r => r.text).join("")) === normalize(x.text)
      ? x.baselinePt * 20 - y.baseline : undefined;
  };
  const following=expected(practice.heading.id);
  const lead=twips(grid.afterMm), tail=twips(practice.heading.beforeMm);
  const deltas=names.map(expected);
  if(following===undefined || Math.abs(following)>23 || deltas.some(x=>x===undefined) ||
    lead<310 || lead>465 || lead<twips(school.heading.beforeMm)+45 || tail<145 || tail>234)return;
  const wanted=deltas.map(x=>x!-following).sort((a,b)=>a-b);
  if(wanted[0]<55 || wanted.at(-1)!>147 || wanted.at(-1)!-wanted[0]>40)return;
  const move=Math.min(110,Math.max(74,Math.round(wanted.reduce((a,b)=>a+b)/wanted.length)));
  if(tail-move<48)return;
  const oldLead=grid.afterMm, oldTail=practice.heading.beforeMm;
  grid.afterMm=asMm(lead+move);
  practice.heading.beforeMm=asMm(tail-move);
  const after=measureNativeFlow(part,fields);
  const moving=new Set(names);
  if(!after || [...start.fields].some(([id,value])=>{
    const dst=after.fields.get(id);
    return !dst || Math.abs(dst.baseline-value.baseline-(moving.has(id)?move:0))>2;
  })) {
    grid.afterMm=oldLead;
    practice.heading.beforeMm=oldTail;
  }
}

/** Preserve jointly over-wide, already fitted Modern practice runs as
 * one editable line. Adjust only horizontal advance, not optical baseline,
 * page layout, font size or text. Both pinned faces must show an overrun. */
export function projectMeasuredModernPracticeAdvance(part: DocumentPart, flow: Flow) {
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.pages !== 1 ||
      flow.freeReference || part.blocks.some(b => b.kind === "page-break")) return;
  const source = flow.measuredBaselinesByPage?.[0] ?? flow.measuredBaselines;
  if (!source?.length) return;
  const measured = new Map(source.map(f => [f.id, f]));
  if (measured.size !== source.length) return;
  const groups = part.blocks.filter(b => b.id === "cv.section.erfahrung");
  const group = groups.length === 1 ? groups[0] : undefined;
  if (group?.kind !== "section" || group.width !== "full" || group.contentIndentMm) return;
  const rails = walkBlocks(group.blocks).filter((b): b is TableBlock =>
    b.kind === "table" && /^cv\.entry\.erfahrung:[^.]+\.dateRail$/.test(b.id));
  if (rails.length < 7 || rails.length > 10) return;
  const edits: { run: Paragraph["runs"][number]; pct: number }[] = [];
  for (const table of rails) {
    if (table.position || table.indentMm || table.rows.length !== 1 || table.rows[0].cells.length !== 2 ||
        table.rows[0].cellDecorations || table.rows[0].cellRowSpans || table.rows[0].spanContactColumns) return;
    const p = table.rows[0].cells[1].at(-1);
    if (p?.kind !== "paragraph" || p.id !== table.id.replace(/\.dateRail$/, ".description") ||
        p.runs.length !== 1 || p.align !== "left" || p.role !== "body" || !p.exactLineHeightPt ||
        p.flowSurface || p.list || p.controlPlacement || p.fieldControls) return;
    const f = measured.get(p.id), run = p.runs[0], s = run.style, pct0 = s.horizontalScalePct ?? 100;
    if (!f || f.lines !== 1 || f.text !== run.text || !Number.isFinite(f.firstWidthPt) ||
        f.firstWidthPt === undefined || f.firstWidthPt < 215 || f.firstWidthPt > 385 ||
        Math.round(s.sizePt * 2) !== 21 || s.baselineLiftHalfPt !== 5 ||
        s.trackingPt || s.bold || s.italic || s.allCaps || s.underline || s.backgroundColor ||
        pct0 < 91 || pct0 > 99 || /[\r\n\t]/.test(run.text)) return;
    const adv = cvRegularNativeAdvance(run.text, 55);
    if (!adv) continue;
    const [trebuchet, fallback] = adv.map(a => a.full * 10.5 * pct0 / 100 - f.firstWidthPt!);
    if (trebuchet < 6.5 || fallback < 16 || trebuchet > 25 || fallback > 48) continue;
    const delta = trebuchet >= 15 && fallback >= 32 ? 5 : 1;
    const pct = Math.max(90, pct0 - delta);
    edits.push({ run, pct });
  }
  if (edits.length > 2) return;
  for (const { run, pct } of edits) run.style = { ...run.style, horizontalScalePct: pct };
}

/** Compress only editable Strengths text where both native faces exceed
 * the measured authored advance. The list marker and line box are unchanged. */
export function projectStudioContinuationStrengthAdvance(part: DocumentPart, flow: Flow) {
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.pages !== 2 ||
      flow.freeReference || flow.measuredBaselinesByPage?.length !== 2) return;
  const breaks = part.blocks.flatMap((b, i) => b.kind === "page-break" ? [i] : []);
  if (breaks.length !== 1 || part.blocks[breaks[0]].id !== "cv.classic.page.2") return;
  const opening = walkBlocks(part.blocks.slice(0, breaks[0]));
  const tail = part.blocks.slice(breaks[0] + 1);
  const own = tail.filter(b => b.id === "cv.section.staerken");
  const group = own.length === 1 ? own[0] : undefined;
  if (opening.some(b => b.id === "cv.section.staerken" || b.id.startsWith("cv.entry.staerken:")) ||
      group?.kind !== "section" || group.startPage !== 1 || group.width !== "full" ||
      group.contentIndentMm || group.blocks.length !== 2) return;
  const measured = flow.measuredBaselinesByPage[1];
  const practiceLine = /^cv\.entry\.erfahrung:[^.]+\.description$/;
  if (measured.filter(f => practiceLine.test(f.id)).length !== 1 ||
      !flow.measuredBaselinesByPage[0].some(f => practiceLine.test(f.id))) return;
  const fields = new Map(measured.map(f => [f.id, f]));
  if (fields.size !== measured.length || flow.measuredBaselinesByPage[0].some(f =>
    f.id.startsWith("cv.entry.staerken:") || f.id === "cv.section.staerken.heading")) return;
  const edits = group.blocks.flatMap(p => {
    if (p.kind !== "paragraph" || !/^cv\.entry\.staerken:[^.]+$/.test(p.id) ||
        p.role !== "body" || p.align !== "left" || p.list !== "bullet" || !p.listGroupId ||
        p.runs.length !== 1 || !p.exactLineHeightPt || p.controlPlacement || p.fieldControls ||
        p.flowSurface || p.tabStopsMm?.length) return [];
    const a = fields.get(p.id), r = p.runs[0], s = r.style;
    if (!a || a.lines !== 1 || a.text !== r.text || a.firstWidthPt === undefined ||
        !Number.isFinite(a.firstWidthPt) || a.firstWidthPt < 85 || a.firstWidthPt > 125 ||
        a.sizePt === undefined || Math.abs(a.sizePt - 10.5) > .17 ||
        Math.round(s.sizePt * 2) !== 21 || (s.horizontalScalePct ?? 100) !== 100 ||
        s.trackingPt || s.baselineLiftHalfPt || s.bold || s.italic || s.underline ||
        s.backgroundColor || s.allCaps || /[\r\n\t]/.test(r.text)) return [];
    const authoredWidth = a.firstWidthPt;
    const advances = cvRegularNativeAdvance(r.text, 18)?.map(ink => ink.full * 10.5);
    if (!advances || advances.some(width => width < authoredWidth * 1.065 ||
        width > authoredWidth * 1.16)) return [];
    const pct = Math.max(90, Math.round(100 * authoredWidth / Math.max(...advances)));
    if (pct > 92 || advances.some(width => width * pct / 100 > authoredWidth * 1.035)) return [];
    return [{ r, pct }];
  });
  if (edits.length !== group.blocks.length) return;
  for (const { r, pct } of edits) r.style = { ...r.style, horizontalScalePct: pct };
}

/** Retain a measured exact two-cell contact row; translate only the text ink.
 * The reconstructed physical baseline uses the actual staged native row
 * pitches and previous gaps, not any template name or fixed screen zoom. */
export function projectClassicExactContactInk(part: DocumentPart, flow: Flow) {
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.freeReference ||
      ![1, 2].includes(flow.pages)) return;
  const original = flow.measuredBaselinesByPage?.[0] ?? flow.measuredBaselines;
  if (!original?.length) return;
  const anchors = new Map(original.map(v => [v.id, v]));
  if (anchors.size !== original.length) return;
  const owner = part.blocks.findIndex(b => b.id === "cv.section.person");
  if (owner < 0) return;
  const opening = part.blocks.slice(0, owner + 1);
  const section = opening.at(-1);
  if (section?.kind !== "section" || section.startPage !== 1 || section.width !== "full" ||
      section.blocks.length !== 1 || section.contentIndentMm) return;
  const t = section.blocks[0];
  if (t.kind !== "table" || t.id !== "cv.person.contact" || t.position ||
      !t.widthMm || t.rows.length !== 3 || t.widths.length !== 2 || t.decoration?.borderWidthMm ||
      (t.decoration?.paddingYMm ?? 0) !== 0 || t.rows.some(r=>r.cellDecorations ||
        r.spanContactColumns || r.cellRowSpans || r.cells.length !== 2)) return;
  const native = measureNativeFlow({...part, blocks: opening}, anchors);
  if (!native) return;
  const widths = tableColumnWidths(t, t.widthMm);
  for (const [i, ids] of stockContactInkIds.entries()) {
    const [a, b] = t.rows[i].cells;
    if (a.length !== 1 || b.length !== 1) continue;
    const p = a[0], q = b[0];
    if (p.kind !== "paragraph" || q.kind !== "paragraph" || p.id !== ids[0] || q.id !== ids[1] ||
        ![p,q].every(isStableContactRun) || [p,q].some(x => x.runs[0].style.baselineLiftHalfPt)) continue;
    const points = [p,q].map((x,j) => {
      const r = x.runs[0], predicted = native.fields.get(x.id);
      // The fixed birth label shares the adjacent value's baseline; it
      // deliberately is not an authored editable field with its own datum.
      const label = i === 2 && j === 0;
      const src = anchors.get(label ? q.id : x.id);
      if (!predicted || !src || src.lines !== 1 || !Number.isFinite(src.baselinePt) ||
          (label ? r.text !== "Geburtsdatum:" : normalize(src.text) !== normalize(r.text))) return;
      const fontAdvances = cvPinnedRegularWordAdvance(r.text);
      const pad = t.decoration?.paddingXMm ?? 2;
      const available = (widths[j] - 2*pad - (x.indentMm ?? 0) - (x.rightIndentMm ?? 0)) * 72 / 25.4;
      const opticScale = (r.style.horizontalScalePct ?? 100) / 100;
      const sizePt = Math.round(r.style.sizePt * 2) / 2;
      if (!fontAdvances || !Number.isFinite(available) ||
          fontAdvances.some(a => a.full * sizePt * opticScale > available - .25)) return;
      return predicted.baseline / 20 - src.baselinePt;
    });
    if (points[0] === undefined || points[1] === undefined) continue;
    const lower = Math.min(points[0],points[1]), higher = Math.max(points[0],points[1]);
    if (lower < 1.6 || higher > 4.82 || higher - lower > .35) continue;
    const halfPoints = Math.min(4, Math.floor((lower - .04) * 1.6));
    if (halfPoints < 2) continue;
    for (const row of [p,q]) {
      row.stockContactRowOptics = true;
      row.runs[0].style = {...row.runs[0].style, baselineLiftHalfPt: halfPoints};
    }
  }
}

/** Keep the language rubric's correctly placed heading and original table
 * flow. Align only pairs of one-line native glyphs already proven too low
 * all the way down the same stock section. */
export function projectFixedLanguageRowInk(part: DocumentPart, flow: Flow, allowContinuation = false) {
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.freeReference) return;
  if (flow.pages === 1) {
    projectFixedLanguagePageInk(part, flow.measuredBaselines, false);
    return;
  }
  if (!allowContinuation || flow.pages !== 2 || flow.measuredBaselinesByPage?.length !== 2) return;
  const seams = part.blocks.flatMap((b,i) => b.kind === "page-break" && b.pageBreakBefore &&
      b.id === "cv.classic.page.2" ? [i] : []);
  if (seams.length !== 1 || seams[0] === 0 || seams[0] + 1 >= part.blocks.length) return;
  const blocks = part.blocks.slice(seams[0]+1);
  const physical = new Map(walkBlocks(blocks).flatMap(p=>p.kind!=="paragraph" ? [] :
    [[p.id.replace(/\.continuation\.2(?=\.|$)/g, ""),p.id] as const]));
  if (!physical.has("cv.section.sprachen.heading")) return;
  const page = {...part.page,margins:{...part.page.margins,top:part.page.margins.top+asMm(20)}};
  const anchors = flow.measuredBaselinesByPage[1].flatMap(f=>{
    const id=physical.get(f.id);
    return id ? [{...f,id}] : [];
  });
  projectFixedLanguagePageInk({...part,blocks,page},anchors,true);
}
function projectFixedLanguagePageInk(part: DocumentPart, baselines: Flow["measuredBaselines"],
    allowConsecutiveTail: boolean) {
  if (!baselines?.length) return;
  const observed = new Map(baselines.map(x=>[x.id,x]));
  if (observed.size !== baselines.length) return;
  const shadow = measureNativeFlow(part, observed, true);
  const rubric = "cv.section.sprachen.heading";
  const heading = shadow?.fields.get(rubric), target = observed.get(rubric);
  if (!shadow || !heading || !target || target.lines !== 1 ||
      !Number.isFinite(target.baselinePt) ||
      Math.abs(heading.baseline/20 - target.baselinePt) > .85) return;
  const r = walkBlocks(part.blocks).filter((x): x is TableBlock =>
    x.kind === "table" && /^cv\.entry\.sprachen:.+\.languageRow$/.test(x.id));
  if (r.length < 3 || r.length > 7) return;
  const edits: {p:Paragraph; displacement:number}[] = [];
  for (const table of r) {
    const lanes = table.rows[0];
    const box = shadow.tableBoxes.get(table.id);
    if (table.position || table.rows.length !== 1 || lanes.cells.length !== 2 ||
        lanes.spanContactColumns || lanes.cellDecorations || lanes.cellRowSpans ||
        box === undefined || !Number.isFinite(box) || box < 50 ||
        table.widths.length !== 2 || !table.columnWidthsMm) return;
    const width = tableColumnWidths(table, box);
    for (const [i, role] of ["name","level"].entries()) {
      if (lanes.cells[i].length !== 1) return;
      const p = lanes.cells[i][0];
      const id = table.id.replace(/\.languageRow$/, "."+role);
      if (p.kind !== "paragraph" || p.id !== id || p.runs.length !== 1 ||
          p.align !== "left" || !p.exactLineHeightPt || p.exactLineHeightPt < 11.5 ||
          p.exactLineHeightPt > 14.5 || p.controlPlacement || p.fieldControls || p.flowSurface || p.list) return;
      const s = p.runs[0].style, text = p.runs[0].text, authored = observed.get(id), native = shadow.fields.get(id);
      if (!authored || !native || authored.lines !== 1 || !Number.isFinite(authored.baselinePt) ||
          authored.text !== text || s.baselineLiftHalfPt || s.italic || s.allCaps || s.trackingPt ||
          !/^(Arial|Trebuchet MS)$/.test(s.font) || /[\t\r\n]/.test(text)) return;
      const size = Math.round(s.sizePt * 2) / 2;
      if (size < 7.5 || size > 11.5 || (p.exactLineHeightPt-size < 1.10 || (p.exactLineHeightPt-size < 1.25 &&
          (p.exactLineHeightPt < 12.15 || size > 11)))) return;
      const pad = table.decoration?.paddingXMm ?? 2;
      const capacity = (width[i] - 2*pad - (p.indentMm??0) - (p.rightIndentMm??0))*72/25.4;
      // Prove both actual text weights in the unchanged native tracks.
      const adv = s.bold ? cvPinnedBoldWordAdvance(text,1) : cvPinnedRegularWordAdvance(text);
      if (!adv || adv.some(a=>a.full*size*(s.horizontalScalePct??100)/100>capacity-.75))
        return;
      edits.push({p,displacement:native.baseline/20-authored.baselinePt});
    }
  }
  const selected = allowConsecutiveTail && edits[0].displacement < 1.62 &&
      edits[1].displacement < 1.82 && edits.length >= 8 ? edits.slice(2) : edits;
  const offsets = selected.map(x=>x.displacement).sort((a,b)=>a-b);
  const low=offsets[0], high=offsets.at(-1)!, mid=offsets[Math.floor(offsets.length/2)];
  if (low < 1.62 || high > 3.95 || high-low > .84) return;
  const half = low >= 2.61 && mid >= 2.85 ? 5 : (low>=2.1 && mid >= 2.35 ? 4 : 3);
  for (const {p} of selected) {
    p.stockLanguageRowOptics = true;
    p.runs[0].style = {...p.runs[0].style,baselineLiftHalfPt:half};
  }
}

/** Strengths stay in their existing native numbering and exact line boxes.
 * Only restore an undersized, horizontally compressed run if both pinned
 * face advances fit the original measured text lane and the baseline is
 * already close. Do not lift the run alone: it would leave its bullet low. */
export function projectCompactStrengthRunInk(part:DocumentPart,flow:Flow) {
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.pages !== 1 ||
      flow.freeReference || !flow.measuredBaselines?.length) return;
  const seen = new Map(flow.measuredBaselines.map(f=>[f.id,f]));
  if (seen.size !== flow.measuredBaselines.length) return;
  const native = measureNativeFlow(part,seen,true);
  if (!native) return;
  const groups = walkBlocks(part.blocks).filter(x=>x.kind==="section" && x.id==="cv.section.staerken");
  for(const group of groups){
    if(group.kind!=="section")continue;
    const ps = walkBlocks(group.blocks).filter((p):p is Paragraph =>
      p.kind==="paragraph" && /^cv\.entry\.staerken:[^.]+$/.test(p.id));
    if (ps.length<2 || ps.length>5) continue;
    const edits=ps.flatMap(p=>{
      const r=p.runs[0],s=r?.style,a=seen.get(p.id),m=native.fields.get(p.id);
      if (!r || !s || !a || !m || a.lines!==1 || a.text!==r.text ||
          a.sizePt===undefined || !Number.isFinite(a.sizePt) ||
          a.toLastOriginPt===undefined || !Number.isFinite(a.toLastOriginPt) ||
          a.toLastOriginPt<42 || a.toLastOriginPt>225 || !Number.isFinite(a.baselinePt) ||
          m.laneWidthMm===undefined || !Number.isFinite(m.laneWidthMm) ||
          p.role!=="body" || p.list!=="bullet" || !p.listGroupId ||
          p.align!=="left" || p.runs.length!==1 || !p.exactLineHeightPt ||
          p.flowSurface || p.controlPlacement || p.fieldControls || s.bold || s.italic || s.allCaps ||
          s.underline || s.trackingPt || s.baselineLiftHalfPt || s.backgroundColor ||
          !/^(Arial|Trebuchet MS)$/.test(s.font) || /[\r\n\t]/.test(r.text))return [];
      const old=Math.round(s.sizePt*2)/2,next=old+.5;
      const current=s.horizontalScalePct??100;
      if (old<8 || old>10.5 || a.sizePt-old<1.25 || p.exactLineHeightPt-next<1.15 ||
          current<89 || current>96 || Math.abs(m.baseline/20-a.baselinePt)>1.6) return [];
      const adv=cvPinnedRegularWordAdvance(r.text);
      if(!adv)return [];
      const mixed=.65*adv[0].prefix+.35*adv[1].prefix;
      const pct=Math.round(a.toLastOriginPt/(mixed*next)*100);
      const prior=adv.map(e=>e.prefix*old*current/100);
      const room=m.laneWidthMm*72/25.4-Math.max(18,
        twips(p.listIndentMm??0)/20,twips(p.authoredListTabMm??0)/20,twips(p.indentMm??0)/20)-
        twips(p.rightIndentMm??0)/20;
      if(pct<96 || pct>114 || a.toLastOriginPt-Math.max(...prior)<4 ||
         adv.some(e=>e.full*next*pct/100>room-9))return [];
      return [{r,next,pct}];
    });
    if (edits.length!==ps.length) continue;
    for(const {r,next,pct} of edits)r.style={...r.style,sizePt:next,horizontalScalePct:pct};
  }
}

/** High-density single sheets can reserve a stable pitch while understating
 * every short bold practice title. Give the native text its optical size
 * and measured width without touching line height, cell widths or content. */
export function projectVeryDensePracticeTitleInk(part:DocumentPart,flow:Flow) {
  if(part.id!=="cv" || part.layout.mode!=="classic" || flow.pages!==1 || flow.freeReference ||
     !flow.measuredBaselines?.length) return;
  const authored=new Map(flow.measuredBaselines.map(f=>[f.id,f]));
  if(authored.size!==flow.measuredBaselines.length)return;
  const m=measureNativeFlow(part,authored,true);
  if(!m)return;
  for(const section of part.blocks){
    if(section.kind!=="section" || section.id!=="cv.section.erfahrung" || section.width!=="full" ||
       section.contentIndentMm) continue;
    const tables=walkBlocks(section.blocks).filter((b):b is TableBlock=>
      b.kind==="table" && /^cv\.entry\.erfahrung:[^.]+\.dateRail$/.test(b.id));
    if(tables.length<8 || tables.length>13)continue;
    const edits=tables.flatMap(b=>{
      const width=m.tableBoxes.get(b.id),row=b.rows[0];
      if(!width || !Number.isFinite(width) || width<144 || b.position || b.indentMm ||
         b.rows.length!==1 || !row || row.cells.length!==2 || row.cellDecorations ||
         row.cellRowSpans || row.spanContactColumns || !b.columnWidthsMm?.[0]) return [];
      const id=b.id.replace(/\.dateRail$/,".title");
      const p=row.cells[1].find(x=>x.id===id),a=authored.get(id),d=m.fields.get(id);
      if(p?.kind!=="paragraph" || !p.exactLineHeightPt || p.exactLineHeightPt<12 ||
         p.exactLineHeightPt>15 || p.runs.length!==1 || p.align!=="left" || p.list ||
         p.flowSurface || p.controlPlacement || p.fieldControls ||
         !a || !d || a.lines!==1 || a.text!==p.runs[0].text ||
         a.sizePt===undefined || !Number.isFinite(a.sizePt) || !Number.isFinite(a.baselinePt) ||
         a.toLastOriginPt===undefined || !Number.isFinite(a.toLastOriginPt) ||
         a.toLastOriginPt<50 || a.toLastOriginPt>170 ||
         Math.abs(d.baseline/20-a.baselinePt)>1.5) return [];
      const r=p.runs[0],s=r.style,old=Math.round(s.sizePt*2)/2,next=old+1;
      if(!s.bold || s.italic || s.allCaps || s.underline || s.baselineLiftHalfPt || s.trackingPt ||
         s.backgroundColor || !/^(Arial|Trebuchet MS)$/.test(s.font) || /[\r\n\t]/.test(r.text) ||
         old!==8.5 || a.sizePt-old<2.75 || p.exactLineHeightPt-next<2.15 ||
         (s.horizontalScalePct??100)!==100) return [];
      const advance=cvPinnedBoldWordAdvance(r.text);
      if(!advance)return [];
      const [x,y]=advance;
      const current=[x.prefix*old,y.prefix*old];
      const fit=Math.round(a.toLastOriginPt/(next*(.65*x.prefix+.35*y.prefix))*100);
      const [,cell]=tableColumnWidths(b,width);
      const room=(cell-2*(b.decoration?.paddingXMm??2)-(p.indentMm??0)-(p.rightIndentMm??0))*72/25.4;
      if(a.toLastOriginPt-Math.max(...current)<7.5 || fit<94 || fit>112 ||
        advance.some(v=>v.full*next*fit/100>room-13))return [];
      return [{r,fit,next}];
    });
    if(edits.length<Math.max(7,Math.ceil(.8*tables.length)))continue;
    for(const {r,fit,next}of edits)r.style={...r.style,sizePt:next,horizontalScalePct:fit};
  }
}

/** Move both semantic bullet and text by re-allocating the existing
 * heading-to-list gap, never by raising only the run. The last list row
 * gives back the same flow space so following content keeps its position. */
export function projectStockListLeadTransfer(part:DocumentPart,flow:Flow) {
  if(part.id!=="cv" || part.layout.mode!=="classic" || flow.freeReference)return;
  if(flow.pages===1){
    transferStockListLeadOnPage(part,flow.measuredBaselines);
    return;
  }
  if(flow.pages!==2 || flow.measuredBaselinesByPage?.length!==2)return;
  const seams=part.blocks.flatMap((b,i)=>b.kind==="page-break" && b.pageBreakBefore &&
    b.id==="cv.classic.page.2" ? [i]:[]);
  if(seams.length!==1 || seams[0]===0 || seams[0]+1>=part.blocks.length)return;
  const blocks=part.blocks.slice(seams[0]+1);
  const physical=new Map(walkBlocks(blocks).flatMap(p=>p.kind!=="paragraph" ? []:
    [[p.id.replace(/\.continuation\.2(?=\.|$)/g,""),p.id]as const]));
  const anchors=flow.measuredBaselinesByPage[1].flatMap(f=>{
    const id=physical.get(f.id);
    return id ? [{...f,id}]:[];
  });
  const page={...part.page,margins:{...part.page.margins,top:part.page.margins.top+asMm(20)}};
  transferStockListLeadOnPage({...part,blocks,page},anchors);
}

function transferStockListLeadOnPage(part:DocumentPart,baselines:Flow["measuredBaselines"]) {
  if(!baselines?.length)return;
  const proof=new Map(baselines.map(p=>[p.id,p]));
  if(proof.size!==baselines.length)return;
  const sections=walkBlocks(part.blocks).filter(x=>x.kind==="section" &&
    ["cv.section.hobbys","cv.section.staerken"].includes(x.id));
  if(sections.length>2)return;
  for(const group of sections) {
    if(group.kind!=="section" || group.startPage!==1 || group.contentIndentMm ||
       !group.heading || group.blocks.length!==2 ||
       group.blocks[0].kind!=="paragraph" || group.blocks[1].kind!=="paragraph")continue;
    const heading=group.heading,[first,last]=group.blocks;
    const cls=group.id.split(".").at(-1);
    if(heading.id!==group.id+".heading" ||
       [first,last].some(p=>!p.id.startsWith(`cv.entry.${cls}:`) || p.beforeMm ||
         p.list!=="bullet" || !p.listGroupId || p.listGroupId!==first.listGroupId ||
         p.flowSurface || p.fieldControls || p.controlPlacement) ||
       [heading,first,last].some(p=>p.align!=="left" || !p.exactLineHeightPt ||
          p.runs.length!==1 || /^["\s]*$/.test(p.runs[0].text)))continue;
    const available=twips(heading.afterMm),reserve=twips(last.afterMm);
    if(available<35 || available>90 || reserve<8 || reserve>45 ||
       Math.abs(first.exactLineHeightPt!-last.exactLineHeightPt!)>.10)continue;
    const before=measureNativeFlow(part,proof);
    if(!before)continue;
    const scores=[heading,first,last].map(p=>{
      const a=proof.get(p.id),m=before.fields.get(p.id);
      return a && m && a.lines===1 && Number.isFinite(a.baselinePt) &&
        (p===heading ? normalize(a.text)===normalize(p.runs[0].text) : a.text===p.runs[0].text)
        ? m.baseline/20-a.baselinePt:undefined;
    });
    const [h,f,l]=scores;
    if(h===undefined || f===undefined || l===undefined || h< -1.15 || h>1.3 ||
       Math.min(f,l)<1.65 || Math.max(f,l)>4.3 || Math.abs(f-l)>1)continue;
    const transfer=Math.min(Math.round(Math.min(f,l)*20*.90),available-12,62);
    if(transfer<23)continue;
    const oldHead=heading.afterMm,oldTail=last.afterMm;
    heading.afterMm=asMm(available-transfer);
    last.afterMm=asMm(reserve+transfer);
    const after=measureNativeFlow(part,proof);
    const shifted=new Set([first.id,last.id]);
    if(!after || before.fields.size!==after.fields.size ||
       Math.abs(before.bottom-after.bottom)>2 ||
       Array.from(before.fields).some(([id,datum])=>{
         const next=after.fields.get(id);
         return !next || Math.abs(next.baseline-datum.baseline+(shifted.has(id)?transfer:0))>2;
       })) {
      heading.afterMm=oldHead;last.afterMm=oldTail;
    }
  }
}

/** Reduce excess optical width of fixed single-line practice titles on the
 * stock right portrait layout. Keep the original text size, pitch, and cell. */
export function projectRightPortraitPracticeTitleWidth(part: DocumentPart, flow: Flow) {
  if (part.id !== "cv" || part.layout.mode !== "sidebar" || part.layout.side !== "right" ||
      flow.pages !== 1 || flow.freeReference || !flow.rightPortraitPracticeInk?.length) return;
  const proof = new Map(flow.rightPortraitPracticeInk.map(f => [f.id, f]));
  if (proof.size !== flow.rightPortraitPracticeInk.length) return;
  const table = part.blocks.find(b => b.id === "cv.sidebar");
  if (table?.kind !== "table" || table.position || table.rows.length !== 1 ||
      table.rows[0].cells.length !== 3 || table.rows[0].cellRowSpans ||
      table.rows[0].spanContactColumns) return;
  const [main, , sidebar] = table.rows[0].cells;
  const inFlowPhoto = walkBlocks(sidebar).some(b => b.kind === "image" && b.id === "cv.person.photo");
  const bodyRailPhoto = part.blocks.some(b => b.kind === "image" && b.id === "cv.person.photo" &&
    b.nativeOwner === "page-picture" && b.placement === "free" && b.wrapMode === "none" &&
    (b.xMm ?? 0) > part.page.widthMm / 2);
  if (!inFlowPhoto && !bodyRailPhoto) return;
  const practice = walkBlocks(main).find(b => b.id === "cv.section.erfahrung");
  if (practice?.kind !== "section" || practice.width !== "full" || practice.contentIndentMm) return;
  const rails = walkBlocks(practice.blocks).filter((r): r is TableBlock =>
    r.kind === "table" && /^cv\.entry\.erfahrung:[^.]+\.dateRail$/.test(r.id));
  if (rails.length < 5 || rails.length > 8) return;
  const pageTrack = part.page.widthMm - part.page.margins.left - part.page.margins.right;
  const outerWidth = table.widthMm ?? pageTrack - (table.indentMm ?? 0);
  let mainLane: number;
  try {
    [mainLane] = tableColumnWidths(table, outerWidth);
  } catch { return; }
  const paint = table.rows[0].cellDecorations?.[0];
  const inset = paint?.paddingXMm ?? table.decoration?.paddingXMm ?? 2;
  mainLane -= (paint?.paddingLeftMm ?? inset) + (paint?.paddingRightMm ?? inset);
  if (!Number.isFinite(mainLane) || mainLane < 55) return;
  const changes = rails.flatMap(rail => {
    const avail = rail.widthMm ?? mainLane - (rail.indentMm ?? 0);
    const row = rail.rows[0];
    if (!avail || rail.position || rail.rows.length !== 1 || row.cells.length !== 2 ||
        row.cellRowSpans || row.cellDecorations || row.spanContactColumns) return [];
    const p = row.cells[1][0], id = rail.id.replace(/\.dateRail$/, ".title");
    if (p?.kind !== "paragraph" || p.id !== id || p.role !== "body" || p.align !== "left" ||
        p.list || p.flowSurface || p.controlPlacement || p.fieldControls || p.runs.length !== 1 ||
        Math.round((p.exactLineHeightPt ?? 0) * 20) !== 278 || twips(p.afterMm) !== 18) return [];
    const a = proof.get(id), r = p.runs[0], s = r.style;
    if (!a || a.lines !== 1 || a.text !== r.text || !a.sizePt || a.sizePt < 12.75 ||
        a.sizePt > 14.25 || !a.toLastOriginPt || a.toLastOriginPt < 70 || !s.bold || s.italic ||
        s.underline || s.trackingPt || s.allCaps || s.baselineLiftHalfPt !== 3 ||
        (s.horizontalScalePct ?? 100) !== 100 || Math.round(s.sizePt * 2) !== 25 ||
        !/^(Arial|Trebuchet MS)$/.test(s.font) || /[\r\n\t]/.test(r.text)) return [];
    const advances = cvPinnedBoldWordAdvance(r.text);
    if (!advances) return [];
    const [x, y] = advances.map(f => f.prefix * 12.5), target = a.toLastOriginPt;
    if (Math.min(x, y) - target < 5 || Math.max(x, y) - target > 26.4 ||
        Math.abs(x - y) > 12) return [];
    const avg = (x + y) / 2;
    const scale = Math.round(Math.max(94, Math.min(98.5, 100 * (1 - .66 * (avg - target) / avg))));
    let content: number;
    try { [, content] = tableColumnWidths(rail, avail); } catch { return []; }
    const track = (content - 2 * (rail.decoration?.paddingXMm ?? 2) -
      (p.indentMm ?? 0) - (p.rightIndentMm ?? 0)) * 72 / 25.4;
    if (!Number.isFinite(track) ||
        advances.some(f => f.full * 12.5 > track - 5 ||
          Math.abs(f.prefix * 12.5 * scale / 100 - target) >= Math.abs(f.prefix * 12.5 - target))) return [];
    return [{ r, scale }];
  });
  if (changes.length < Math.ceil(rails.length * .6)) return;
  for (const { r, scale } of changes) r.style = { ...r.style, horizontalScalePct: scale };
}

/** Reuse the authored single-line track for stock school and practice roles.
 * Native text stays in its current editable paragraph, at the same size and
 * line pitch. Compact widths are only eligible when each supported renderer
 * has excess advance and the original remains safely within its own lane. */
export function projectAuthoredOneLineRoleWidth(part: DocumentPart, flow: Flow) {
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.pages !== 1 ||
      flow.freeReference || !flow.measuredBaselines?.length) return;
  const authored = new Map<string, Authored>();
  const leaf = /^cv\.entry\.(schule|erfahrung):[^.]+\.(title|description)$/;
  for (const row of flow.measuredBaselines) {
    if (!leaf.test(row.id)) continue;
    if (authored.has(row.id)) return;
    authored.set(row.id, row);
  }
  if (!authored.size) return;
  const physical = measureNativeFlow(part, authored, true);
  if (!physical) return;
  const editable = walkBlocks(part.blocks);
  const multiplicity = new Map<string, number>();
  for (const p of editable) if (leaf.test(p.id)) multiplicity.set(p.id, (multiplicity.get(p.id) ?? 0) + 1);
  for (const [id, a] of authored) {
    const v = physical.fields.get(id), p = v?.row;
    if (multiplicity.get(id) !== 1 || !v || !p || !Number.isFinite(v.laneWidthMm) ||
        p.role !== "body" || p.align !== "left" || p.list || p.flowSurface ||
        p.fieldControls || p.controlPlacement || p.runs.length !== 1 ||
        p.exactLineHeightPt === undefined || p.exactLineHeightPt < 10 ||
        a.lines !== 1 || !a.toLastOriginPt || a.toLastOriginPt < 35) continue;
    const r = p.runs[0], s = r.style, title = id.endsWith(".title");
    const current = s.horizontalScalePct ?? 100;
    if (!(title ? [100,102] : [99,100]).includes(current)) continue;
    if (r.text !== a.text || /[\r\n\t]/.test(r.text) || Boolean(s.bold) !== title ||
        s.italic || s.underline || s.allCaps || s.trackingPt || s.baselineLiftHalfPt ||
        s.backgroundColor ||
        !/^(Trebuchet MS|Arial)$/.test(s.font)) continue;
    const estimate = title ? cvPinnedBoldWordAdvance(r.text) : cvPinnedRegularWordAdvance(r.text);
    const size = Math.round(s.sizePt * 2) / 2;
    if (!estimate || size < 9 || size > 14) continue;
    const full = (v.laneWidthMm! - (p.indentMm ?? 0) - (p.rightIndentMm ?? 0)) * 72 / 25.4;
    const predicted = estimate.map(f => f.prefix * size * current / 100);
    const tighter = Math.min(...predicted), target = a.toLastOriginPt;
    if (!Number.isFinite(full) || estimate.some(f => f.full * size * current / 100 > full - 3) ||
        tighter - target < (title ? 4 : 3) || Math.abs(predicted[0] - predicted[1]) > 26) continue;
    const lower = id.startsWith("cv.entry.schule:") && !title ? 94 : 90;
    const scale = Math.max(lower, Math.round(current * target / tighter) + 1);
    if (scale > current - 2 || predicted.some(w => w * scale / current < target - .25)) continue;
    r.style = { ...s, horizontalScalePct: scale };
  }
}

/** Apply the measured painted gutter to the stock narrow editable date rail.
 * Keep the existing 90% run width, point size, native row and both tracks. */
export function projectNativeCompactMonthGutter(part: DocumentPart, flow: Flow) {
  const proofs = flow.compactMonthGutters;
  if (part.id !== "cv" || part.layout.mode !== "sidebar" || flow.freeReference ||
      ![1, 2].includes(flow.pages) || !proofs?.length) return;
  const data = new Map(proofs.map(x => [x.id, x]));
  if (data.size !== proofs.length) return;
  for (const table of walkBlocks(part.blocks)) {
    if (table.kind !== "table" || table.position || table.rows.length !== 1 ||
        !/^cv\.entry\.erfahrung:[^.]+\.dateRail$/.test(table.id) ||
        (table.decoration?.paddingXMm ?? 0) !== 0) continue;
    const row = table.rows[0], key = table.id.replace(/\.dateRail$/, "");
    if (row.cells.length !== 2 || row.cells[0].length !== 1 || row.cellRowSpans ||
        row.spanContactColumns || row.cellDecorations?.some(c => !!c?.paddingXMm)) continue;
    const date = row.cells[0][0], title = row.cells[1][0];
    const width = table.columnWidthsMm?.[0] ?? 0;
    if (width * 72 / 25.4 < 68 || width * 72 / 25.4 > 70 || date?.kind !== "paragraph" ||
        title?.kind !== "paragraph" || date.id !== key + ".date" || title.id !== key + ".title" ||
        date.runs.length !== 1 || date.align !== "left" || date.indentMm || title.indentMm ||
        date.flowSurface || date.list || date.fieldControls || date.controlPlacement) continue;
    const a = data.get(date.id), r = date.runs[0], style = r.style;
    if (!a || !/^September[\u0020\u00a0]+\d{4}$/iu.test(a.text) ||
        r.text !== a.text || !style.bold || style.italic || style.underline || style.trackingPt ||
        style.baselineLiftHalfPt || style.horizontalScalePct !== 90 || Math.round(style.sizePt * 2) !== 19 ||
        !/^(Trebuchet MS|Arial)$/.test(style.font)) continue;
    const pointTrack = width * 72 / 25.4;
    const pinned = cvPinnedBoldWordAdvance(r.text)?.map(m => m.full * 9.5 * .90);
    const worstGap = pinned ? pointTrack - Math.max(...pinned) : NaN;
    if (!Number.isFinite(worstGap) || worstGap < -0.5 || worstGap > 1.25) continue;
    const authored = a.gapPt !== undefined && a.gapPt >= 3.8 && a.gapPt <= 5.1;
    const legacy = part.layout.side === "left" && flow.pages === 1 &&
      a.legacyTrackPt !== undefined && Math.abs(a.legacyTrackPt - pointTrack) < .55;
    if (!authored && !legacy) continue;
    r.style = { ...style, trackingPt: -0.25,
      ...(part.layout.side === "right" && flow.pages === 2 ? { baselineLiftHalfPt: 2 } : {}) };
  }
}

/** Restore the measured steady row pitch on the already-owned continuation.
 * This adjusts only the first date/title lead and the inter-row space;
 * paragraph line heights, break ownership and editable text remain intact. */
export function projectContinuationPracticePitch(part: DocumentPart, flow: Flow) {
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.pages !== 2 ||
      flow.freeReference || flow.measuredBaselinesByPage?.length !== 2) return;
  const breaks = part.blocks.flatMap((b,i) => b.kind === "page-break" && b.pageBreakBefore &&
    b.id === "cv.classic.page.2" ? [i] : []);
  if (breaks.length !== 1 || breaks[0] === 0 || breaks[0] + 1 >= part.blocks.length) return;
  const [seam] = breaks;
  if (walkBlocks(part.blocks.slice(0,seam)).some(b => b.id === "cv.section.erfahrung")) return;
  const blocks = part.blocks.slice(seam + 1);
  const group = blocks.find(b => b.id === "cv.section.erfahrung");
  if (group?.kind !== "section" || group.width !== "full" || group.contentIndentMm || group.startPage !== 1) return;
  const fields = new Map(flow.measuredBaselinesByPage[1].map(f => [f.id, f]));
  const rails = walkBlocks(group.blocks).filter((b): b is TableBlock => b.kind === "table" &&
    /^cv\.entry\.erfahrung:[^.]+\.dateRail$/.test(b.id));
  if (rails.length < 7 || rails.length > 9) return;
  const typed: { date: Paragraph; title: Paragraph; desc: Paragraph }[] = [];
  for (const rail of rails) {
    if (rail.position || rail.rows.length !== 1 || rail.rows[0].cells.length !== 2 ||
        rail.rows[0].minimumHeightMm || rail.rows[0].cellRowSpans || rail.rows[0].spanContactColumns) return;
    const [[date], [title, , desc]] = rail.rows[0].cells;
    const stem = rail.id.replace(/\.dateRail$/, "");
    if (rail.rows[0].cells[0].length !== 1 || rail.rows[0].cells[1].length !== 3 ||
        date?.kind !== "paragraph" || title?.kind !== "paragraph" || desc?.kind !== "paragraph" ||
        ![date, title, desc].every((p,i) => {
          const id = stem + [".date", ".title", ".description"][i], v = fields.get(id);
          return p.id === id && p.runs.length === 1 && p.align === "left" && !p.flowSurface &&
            !p.list && !p.fieldControls && !p.controlPlacement && p.exactLineHeightPt !== undefined &&
            v?.lines === 1 && normalize(p.runs[0].text) === normalize(v.text);
        })) return;
    typed.push({date,title,desc});
  }
  const page = {...part.page, margins:{...part.page.margins, top:part.page.margins.top + asMm(20)}};
  const estimated = measureNativeFlow({...part, blocks, page}, fields);
  if (!estimated || part.page.heightMm - part.page.margins.bottom - asMm(estimated.bottom) < 5) return;
  const slopes = typed.slice(1).map(({title}, i) => {
    const first = typed[i].title.id;
    const a = estimated.fields.get(first), b = estimated.fields.get(title.id);
    if (!a || !b) return NaN;
    return (fields.get(title.id)!.baselinePt - fields.get(first)!.baselinePt) - (b.baseline - a.baseline)/20;
  });
  if (!slopes.every(gap => Number.isFinite(gap) && gap > .2 && gap < 1.3) ||
      Math.max(...slopes) - Math.min(...slopes) > .8) return;
  typed[0].date.beforeMm += asMm(20);
  typed[0].title.beforeMm += asMm(20);
  for (const {desc} of typed.slice(0,-1)) desc.afterMm += asMm(8);
}

/** Refit the optical width of already single-line stock practice rows.
 * Only transfer strong two-face evidence; do not alter either text or flow. */
export function projectMeasuredPracticeWidth(part: DocumentPart, flow: Flow) {
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.freeReference ||
      ![1, 2].includes(flow.pages)) return;
  const seams = part.blocks.flatMap((b, i) => b.kind === "page-break" && b.pageBreakBefore ? [i] : []);
  const onePage = flow.pages === 1;
  if (onePage ? seams.length !== 0 || !flow.briefMasonryInk ||
      !part.blocks.some(b => b.kind === "group" && b.id.startsWith("cv.reading-columns:"))
    : seams.length !== 1 || part.blocks[seams[0]].id !== "cv.classic.page.2" ||
      flow.measuredBaselinesByPage?.length !== 2) return;
  const sheets = onePage ? [part.blocks] : [part.blocks.slice(0,seams[0]),part.blocks.slice(seams[0]+1)];
  const measured = onePage ? [flow.measuredBaselinesByPage?.[0] ?? flow.measuredBaselines] : flow.measuredBaselinesByPage!;
  const lookup = measured.map(rows => new Map(rows?.map(f => [f.id,f])));
  if (lookup.some((m,i) => !m.size || m.size !== measured[i]?.length)) return;
  const desc = /^cv\.entry\.erfahrung:[^.]+\.description$/;
  const all = lookup.flatMap(m => [...m.values()].filter(f => desc.test(f.id)));
  if (onePage ? all.length < 8 || all.length > 10 || all.some(f => f.lines !== 1)
    : all.length < 11 || all.filter(f => f.lines >= 3).length < 3 ||
      lookup.some(m => ![...m.values()].some(f => desc.test(f.id)))) return;
  for (const [i, blocks] of sheets.entries()) {
    for (const table of walkBlocks(blocks)) {
      if (table.kind !== "table" || table.position || table.indentMm || table.rows.length !== 1 ||
          !/^cv\.entry\.erfahrung:[^.]+\.dateRail$/.test(table.id)) continue;
      const row = table.rows[0], id = table.id.replace(/\.dateRail$/, ".description");
      if (row.cells.length !== 2 || row.cellRowSpans || row.cellDecorations || row.spanContactColumns ||
          !table.columnWidthsMm?.[0]) continue;
      const p = row.cells[1].at(-1), a = lookup[i].get(id);
      if (p?.kind !== "paragraph" || p.id !== id || p.runs.length !== 1 || p.align !== "left" ||
          !p.exactLineHeightPt || p.exactLineHeightPt < 12 || p.exactLineHeightPt > 15 ||
          p.flowSurface || p.list || p.fieldControls || p.controlPlacement ||
          a?.lines !== 1 || !a.toLastOriginPt || a.toLastOriginPt < 275 || a.toLastOriginPt > 375) continue;
      const r = p.runs[0], s = r.style, current = s.horizontalScalePct ?? 100;
      const q = Math.round(s.sizePt * 2) / 2;
      if (a.text !== r.text || /[\t\r\n]/.test(r.text) || s.bold || s.italic || s.underline || s.allCaps ||
          s.backgroundColor || !/^(Trebuchet MS|Arial)$/.test(s.font)) continue;
      const advances = cvPinnedRegularWordAdvance(r.text);
      if (!advances) continue;
      const tracking = (s.trackingPt ?? 0) * (Array.from(r.text).length - 1);
      const predicted = advances.map(f => f.prefix * q * current / 100 + tracking);
      const tight = Math.min(...predicted), wide = Math.max(...predicted), target = a.toLastOriginPt;
      const width = table.widthMm ?? part.page.widthMm - part.page.margins.left - part.page.margins.right;
      const [, cell] = tableColumnWidths(table, width);
      const lane = (cell - 2 * (table.decoration?.paddingXMm ?? 2) - (p.indentMm ?? 0) -
        (p.rightIndentMm ?? 0)) * 72 / 25.4;
      if (!Number.isFinite(lane) || lane < 370 || wide - tight > 27) continue;
      let next: number;
      if (onePage) {
        if (current !== 90 || s.baselineLiftHalfPt !== 1 || q !== 10.5 ||
            Math.round((s.trackingPt ?? 0) * 20) !== -1 ||
            target - wide < 9 || target - tight < 28) continue;
        next = 94;
      } else {
        if (current < 92 || current > 99 || s.trackingPt || s.baselineLiftHalfPt || q !== 10.5 ||
            tight - target < 2.2) continue;
        next = Math.max(90,current - Math.min(7,Math.max(1,Math.round((tight-target)/3))));
      }
      if (advances.some(f => f.full * q * next / 100 + tracking > lane - 7)) continue;
      r.style = {...s, horizontalScalePct:next};
    }
  }
}

/** Remove proved excess two-face advance from native single-line opening
 * prose. Paragraph line boxes and the stock baseline adjustments stay intact. */
export function projectDenseOpeningPracticeWidth(part: DocumentPart, flow: Flow) {
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.pages !== 2 ||
      flow.freeReference || flow.measuredBaselinesByPage?.length !== 2) return;
  const seams=part.blocks.flatMap((b,i)=>b.kind==="page-break" && b.pageBreakBefore &&
    b.id==="cv.classic.page.2"?[i]:[]);
  if (seams.length!==1 || seams[0]<4) return;
  const group=part.blocks.slice(0,seams[0]).find(b=>b.id==="cv.section.erfahrung");
  if (group?.kind!=="section" || group.width!=="full" || group.contentIndentMm) return;
  const rows=flow.measuredBaselinesByPage[0], proof=new Map(rows.map(a=>[a.id,a]));
  if (proof.size!==rows.length) return;
  const rails=walkBlocks(group.blocks).filter((b):b is TableBlock=>b.kind==="table" &&
    /^cv\.entry\.erfahrung:[^.]+\.dateRail$/.test(b.id));
  const spans=rails.map(t=>proof.get(t.id.replace(/\.dateRail$/,".description")));
  if (rails.length<8 || rails.length>12 || spans.some(a=>!a) ||
      spans.filter(a=>a?.lines===1).length<7) return;
  const narrowProse=rails.some(t=>t.rows.length===1 && t.rows[0].cells.length===2 &&
    t.rows[0].cells[1].some(p=>p.kind==="paragraph" && p.id.endsWith(".description") &&
      (p.rightIndentMm??0)>=30 && p.runs.length===1 && p.runs[0].style.horizontalScalePct===90 &&
      proof.get(p.id)?.lines===2));
  if (!narrowProse && (spans.some(a=>a?.lines!==1) ||
    flow.measuredBaselinesByPage[1].some(a=>/^cv\.entry\.erfahrung:[^.]+\.description$/.test(a.id)))) return;
  for (const rail of rails) {
    if (rail.position || rail.indentMm || !rail.columnWidthsMm?.[0] || rail.rows.length!==1) continue;
    const row=rail.rows[0];
    if (row.cells.length!==2 || row.cells[1].length!==3 || row.cellDecorations ||
        row.cellRowSpans || row.spanContactColumns || row.minimumHeightMm) continue;
    const p=row.cells[1][2],id=rail.id.replace(/\.dateRail$/,".description"), a=proof.get(id);
    if (p.kind!=="paragraph" || p.id!==id || p.runs.length!==1 || p.align!=="left" ||
        p.rightIndentMm || p.list || p.flowSurface || p.fieldControls || p.controlPlacement ||
        a?.lines!==1 || !a.toLastOriginPt || a.toLastOriginPt<275 || a.toLastOriginPt>375) continue;
    const r=p.runs[0],s=r.style, q=Math.round(s.sizePt*2)/2,
      pitch=Math.round((p.exactLineHeightPt??0)*20),current=s.horizontalScalePct??100;
    if (a.text!==r.text || /[\r\n\t]/.test(r.text) || s.bold || s.italic || s.allCaps ||
        s.underline || s.backgroundColor || s.trackingPt || !/^(Arial|Trebuchet MS)$/.test(s.font))
      continue;
    if (narrowProse ? q!==12 || pitch!==291 || s.baselineLiftHalfPt || current<94 || current>99
      : q!==10.5 || pitch<257 || pitch>289 || ![4,5].includes(s.baselineLiftHalfPt??0) ||
        current<92 || current>99) continue;
    const w=cvPinnedRegularWordAdvance(r.text);
    if (!w) continue;
    const expected=w.map(f=>f.prefix*q*current/100), extra=Math.min(...expected)-a.toLastOriginPt;
    const box=rail.widthMm??part.page.widthMm-part.page.margins.left-part.page.margins.right;
    const [,cell]=tableColumnWidths(rail,box);
    const lane=(cell-2*(rail.decoration?.paddingXMm??2)-(p.indentMm??0))*72/25.4;
    if (lane<374 || lane>411 || Math.abs(expected[0]-expected[1])>27 ||
        extra<(narrowProse?7.5:2.2) || w.some(f=>f.full*q*current/100>lane-3)) continue;
    const reduction=narrowProse?Math.min(5,Math.round(extra/4)):Math.min(7,Math.max(1,Math.round(extra/3)));
    const next=Math.max(90,current-reduction);
    r.style={...s,horizontalScalePct:next};
  }
}

/** Project a measured, regular sequence of native practice rows onto the
 * authored pitch. Start/end of the owned continuation retain their budget;
 * only safe single-line stock roles can receive an optical baseline edit. */
export function projectMeasuredPracticeRoleCadence(
  part: DocumentPart, flow: Flow, profile: "studio3" | "serioes",
) {
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.pages !== 2 ||
      flow.freeReference || flow.measuredBaselinesByPage?.length !== 2) return;
  const seams = part.blocks.flatMap((b, i) => b.kind === "page-break" && b.pageBreakBefore
    && b.id === "cv.classic.page.2" ? [i] : []);
  if (seams.length !== 1) return;
  const [seam] = seams;
  const continuation = profile === "studio3";
  if (continuation && walkBlocks(part.blocks.slice(0, seam)).some(b => b.id === "cv.section.erfahrung")) return;
  const blocks = continuation ? part.blocks.slice(seam + 1) : part.blocks.slice(0, seam);
  if (!continuation && walkBlocks(part.blocks.slice(seam + 1)).some(b => b.id.startsWith("cv.section.erfahrung")))
    return;
  const group = blocks.find(b => b.id === "cv.section.erfahrung");
  if (group?.kind !== "section" || group.width !== "full" || group.contentIndentMm ||
      group.startPage !== 1) return;
  const source = flow.measuredBaselinesByPage[continuation ? 1 : 0];
  const measured = new Map(source.map(f => [f.id, f]));
  if (source.length !== measured.size) return;
  const rails = walkBlocks(group.blocks).filter((b): b is TableBlock => b.kind === "table" &&
    /^cv\.entry\.erfahrung:[^.]+\.dateRail$/.test(b.id));
  if (continuation ? rails.length < 7 || rails.length > 9 : rails.length < 9 || rails.length > 13) return;
  const rows: { date: Paragraph; title: Paragraph; place: Paragraph; desc: Paragraph }[] = [];
  for (const rail of rails) {
    if (rail.position || rail.rows.length !== 1 || rail.rows[0].cells.length !== 2 ||
        rail.rows[0].minimumHeightMm || rail.rows[0].cellRowSpans || rail.rows[0].cellDecorations ||
        rail.rows[0].spanContactColumns || rail.compactReadingBoundaries !== "one-twip") return;
    const [[date], [title, place, desc]] = rail.rows[0].cells;
    const stem = rail.id.replace(/\.dateRail$/, "");
    if (rail.rows[0].cells[0].length !== 1 || rail.rows[0].cells[1].length !== 3 ||
        date?.kind !== "paragraph" || title?.kind !== "paragraph" || place?.kind !== "paragraph" ||
        desc?.kind !== "paragraph" ||
        ![date,title,place,desc].every((p,i) => {
          const authored = measured.get(stem + [".date",".title",".place",".description"][i]);
          return p.id === authored?.id && authored.lines === 1 && Number.isFinite(authored.baselinePt) &&
            p.runs.length === 1 && p.runs[0].text === authored.text && p.align === "left" &&
            !p.list && !p.flowSurface && !p.fieldControls && !p.controlPlacement &&
            p.exactLineHeightPt && Math.round(p.exactLineHeightPt*20) ===
              (continuation ? [248,268,248,263] : [239,281,249,263])[i] &&
            (i===0 || !p.runs[0].style.italic) && !p.runs[0].style.underline && !p.runs[0].style.allCaps;
        })) return;
    rows.push({date,title,place,desc});
  }
  const native = measureNativeFlow({...part, blocks:[group]}, measured);
  if (!native) return;
  const delta = rows.slice(2).map(({title}, i) => {
    const previous = rows[i+1].title.id;
    const a = native.fields.get(previous), b = native.fields.get(title.id);
    if (!a || !b) return NaN;
    const sourcePitch = (measured.get(title.id)!.baselinePt - measured.get(previous)!.baselinePt)*20;
    return sourcePitch - (b.baseline-a.baseline);
  });
  if (!delta.every(x => Number.isFinite(x) && (continuation ? x>=4 && x<=8 : x>=-9 && x<=-4)) ||
      Math.max(...delta)-Math.min(...delta) > 1.25) return;
  const diagnosed = Math.round(delta.reduce((a,b)=>a+b,0)/delta.length);
  const correction = continuation ? diagnosed : Math.max(-4,diagnosed);
  const final = rows.at(-1)!;
  const currentGaps = rows.slice(0,-1).map(r=>twips(r.desc.afterMm));
  if (!currentGaps.every(gap=> gap===(continuation ? 56 : 34))) return;
  if (continuation) {
    // The existing one-point lead is accounted for in the terminal gap.
    // Do not let the steady pitch change spill into the following section.
    const first = rows[0], startLead = twips(first.title.beforeMm);
    const exitGap = twips(final.desc.afterMm) + startLead - correction*(rows.length-1);
    if (startLead!==20 || twips(first.date.beforeMm)!==startLead ||
        exitGap<18 || exitGap>48 ||
        rows.some(({title,desc}) => {
          const t=title.runs[0].style, d=desc.runs[0].style;
          return !t.bold || d.bold || t.baselineLiftHalfPt || d.baselineLiftHalfPt ||
            (d.horizontalScalePct??100)<92 || (d.horizontalScalePct??100)>100 || d.trackingPt;
        })) return;
    first.title.beforeMm = 0;
    first.date.beforeMm = 0;
    final.desc.afterMm = asMm(exitGap);
    for (const {title,desc} of rows) {
      const label = title.runs[0], body = desc.runs[0];
      label.style = {...label.style, baselineLiftHalfPt:2};
      body.style = {...body.style, baselineLiftHalfPt:-2,
        horizontalScalePct:Math.max(90,Math.round((body.style.horizontalScalePct??100)*.97))};
      desc.stockContinuationPracticeBodyOptics = true;
    }
  }
  for (const {desc} of rows.slice(0,-1)) desc.afterMm = asMm(twips(desc.afterMm)+correction);
}

/** A dense measured opening can begin late and then accumulate a shorter
 * native row pitch. Move only spacing on already-owned exact-height rows;
 * never change the native word breaks or transfer text between pages. */
export function projectMeasuredMixedPracticeOpeningPhase(part: DocumentPart, flow: Flow) {
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.pages !== 2 ||
      flow.freeReference || flow.measuredBaselinesByPage?.length !== 2) return;
  const seams = part.blocks.flatMap((b,i) => b.kind === "page-break" && b.pageBreakBefore &&
    b.id === "cv.classic.page.2" ? [i] : []);
  if (seams.length !== 1 || part.blocks.some(b => b.kind === "image" && b.id === "cv.person.photo")) return;
  const [seam] = seams;
  const opening = part.blocks.slice(0,seam);
  const group = opening.find(b => b.id === "cv.section.erfahrung");
  if (group?.kind !== "section" || !group.heading || group.width !== "full" ||
      group.contentIndentMm || group.startPage !== 1 ||
      twips(group.heading.afterMm) !== 26 || Math.round((group.heading.exactLineHeightPt??0)*20)!==205 ||
      opening.indexOf(group) !== opening.length-1) return;
  const authored = flow.measuredBaselinesByPage[0], continuation = flow.measuredBaselinesByPage[1];
  const measured = new Map(authored.map(f => [f.id,f]));
  if (authored.length !== measured.size ||
      !continuation.some(f => /^cv\.entry\.erfahrung:[^.]+\.description$/.test(f.id) && f.lines>=3) ||
      !continuation.some(f => /^cv\.section\./.test(f.id))) return;
  const rails = walkBlocks(group.blocks).filter((b): b is TableBlock => b.kind === "table" &&
    /^cv\.entry\.erfahrung:[^.]+\.dateRail$/.test(b.id));
  if (rails.length < 9 || rails.length > 11) return;
  const rows: { title: Paragraph; description: Paragraph; lines: number }[] = [];
  for (const rail of rails) {
    const row = rail.rows[0];
    if (rail.position || rail.rows.length!==1 || row.cells.length!==2 ||
        row.cells[0].length!==1 || row.cells[1].length!==3 || row.minimumHeightMm ||
        row.cellRowSpans || row.cellDecorations || row.spanContactColumns ||
        rail.compactReadingBoundaries !== "one-twip") return;
    const [[date],[title,place,description]]=row.cells;
    const stem = rail.id.replace(/\.dateRail$/, "");
    if (date?.kind!=="paragraph" || title?.kind!=="paragraph" || place?.kind!=="paragraph" ||
        description?.kind!=="paragraph" || twips(description.afterMm)!==23) return;
    if (![date,title,place,description].every((r,i)=>{
      const f=measured.get(stem+[".date",".title",".place",".description"][i]);
      return r.id===f?.id && r.runs.length===1 && r.runs[0].text===f.text &&
        Number.isFinite(f.baselinePt) && r.exactLineHeightPt &&
        Math.round(r.exactLineHeightPt*20)===[239,281,249,263][i] &&
        (i===3 ? f.lines===1 || f.lines===4 : f.lines===1) && !r.beforeMm &&
        r.align==="left" && !r.controlPlacement && !r.fieldControls && !r.flowSurface && !r.list &&
        !/[\t\r\n]/.test(r.runs[0].text);
    }))return;
    rows.push({title,description,lines:measured.get(description.id)!.lines});
  }
  if(rows.filter(r=>r.lines===4).length<3 || rows.filter(r=>r.lines===1).length<4) return;
  const native=measureNativeFlow({...part,blocks:[group]}, measured);
  if(!native) return;
  const diffs=rows.slice(1).map(({title},i)=>{
    const prev=rows[i].title.id, a=native.fields.get(prev), b=native.fields.get(title.id);
    return a&&b ? 20*(measured.get(title.id)!.baselinePt-measured.get(prev)!.baselinePt)-
      (b.baseline-a.baseline) : NaN;
  });
  if(diffs.some(d=>!Number.isFinite(d)||d<4.5||d>10) ||
      Math.max(...diffs)-Math.min(...diffs)>1.45) return;
  const correction=Math.min(6,Math.round(diffs.reduce((a,b)=>a+b,0)/diffs.length));
  if(correction<5 || correction*(rows.length-1)-20>48 ||
      (flow.pageInkBottomMm?.[0]??Infinity)>part.page.heightMm-4) return;
  group.heading.afterMm=asMm(twips(group.heading.afterMm)-20);
  for(const {description} of rows.slice(0,-1))
    description.afterMm=asMm(twips(description.afterMm)+correction);
}

/** The reserved dense Studio continuation carries the start-of-rubric lead
 * twice after the final stock date rail. Keep the page owner and the rails;
 * re-use the measured gap when the three succeeding rubrics share the exact
 * authored rhythm. This changes one native paragraph gap, not its glyphs. */
export function projectStudioContinuationRubricHandoff(part: DocumentPart, flow: Flow) {
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.pages !== 2 ||
      flow.freeReference || flow.measuredBaselinesByPage?.length !== 2) return;
  const seam = part.blocks.flatMap((b, i) => b.kind === "page-break" && b.pageBreakBefore &&
    b.id === "cv.classic.page.2" ? [i] : []);
  if (seam.length !== 1 || seam[0] === 0) return;
  const tail = part.blocks.slice(seam[0] + 1);
  const groupIds = ["erfahrung", "sprachen", "hobbys", "staerken"].map(x => "cv.section." + x);
  const sectionRows = tail.filter(b => b.kind === "section");
  if (sectionRows.length !== groupIds.length ||
      sectionRows.some((b,i) => b.id !== groupIds[i] || b.width !== "full" ||
        b.startPage !== 1 || b.contentIndentMm || !b.heading?.exactLineHeightPt) ||
      walkBlocks(part.blocks.slice(0, seam[0])).some(b => groupIds.includes(b.id))) return;
  const sample = flow.measuredBaselinesByPage[1];
  const fields = new Map(sample.map(f => [f.id, f]));
  if (fields.size !== sample.length ||
      flow.measuredBaselinesByPage[0].some(f => fields.has(f.id) && groupIds.some(id => f.id === id + ".heading"))) return;
  const authoredHeadings = groupIds.map(id => fields.get(id + ".heading"));
  if (authoredHeadings.some((f,i) => !f || f.lines !== 1 || !f.xPt || Math.abs(f.xPt-66.46) > .9 ||
      !f.sizePt || Math.abs(f.sizePt-10.5) > .18 ||
      !sectionRows[i].heading || normalize(f.text) !== normalize(sectionRows[i].heading!.runs[0]?.text ?? ""))) return;
  const [practice, languages, hobbies, strengths] = authoredHeadings as Authored[];
  const rails = walkBlocks(sectionRows[0].blocks).filter((b): b is TableBlock => b.kind === "table" &&
    /^cv\.entry\.erfahrung:[^.]+\.dateRail$/.test(b.id));
  if (rails.length !== 8 || rails.some(b => b.position || b.rows.length !== 1 ||
      b.rows[0].cells.length !== 2 || b.rows[0].cellRowSpans || b.rows[0].minimumHeightMm)) return;
  const practices = rails.map(t => fields.get(t.id.replace(/\.dateRail$/, ".description")));
  if (practices.some((x,i) => !x || x.lines !== 1 || !x.xPt || Math.abs(x.xPt-147.33) > .9 ||
      !(Math.abs(x.baselinePt-(practice.baselinePt+42.56+i*43.56)) < .45))) return;
  const authoredGap = languages.baselinePt - practices.at(-1)!.baselinePt;
  if (authoredGap < 17.35 || authoredGap > 17.85 ||
      Math.abs(hobbies.baselinePt-languages.baselinePt-46.49) > .4 ||
      Math.abs(strengths.baselinePt-hobbies.baselinePt-45.95) > .4 ||
      ["sprachen", "hobbys", "staerken"].some(key => {
        const values = sample.filter(f => f.id.startsWith("cv.entry." + key + ":"));
        return values.length !== (key === "sprachen" ? 4 : 2) || values.some(f => f.lines !== 1);
      })) return;
  const heading = sectionRows[1].heading!, surface = heading.flowSurface;
  if (heading.role !== "heading" || heading.exactLineHeightPt === undefined ||
      Math.round(heading.exactLineHeightPt*20) !== 244 ||
      twips(heading.beforeMm) !== 174 || twips(heading.afterMm) !== 28 ||
      heading.runs.length !== 1 || heading.align !== "left" ||
      surface?.variant !== "rule" || surface.spacingOwner || surface.paddingXMm || surface.paddingYMm ||
      surface.outlineMm || surface.ink !== "1F625C" || surface.rule?.color !== "1F2937" ||
      Math.abs((surface.rowWidthMm ?? 0)-166.52) > .6 ||
      Math.abs(surface.rule.gapMm-3) > .20 || Math.abs(surface.rule.heightMm-.616) > .08 ||
      Math.abs(surface.rule.opacity-.72) > .025 ||
      heading.list || heading.fieldControls || heading.controlPlacement) return;
  heading.beforeMm = asMm(89);
}

/** A dense classic Studio opening needs the same native heading line
 * boxes in both Word faces. Reclaim only duplicated opening gaps while
 * keeping the measured practice entries and explicit continuation intact. */
export function projectStudioDenseHeadingPocket(part: DocumentPart, flow: Flow) {
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.pages !== 2 ||
      flow.freeReference || flow.measuredBaselinesByPage?.length !== 2) return;
  const seam=part.blocks.findIndex((b)=>b.kind==="page-break" && b.pageBreakBefore &&
    b.id==="cv.classic.page.2");
  if (seam<0 || part.blocks.slice(seam+1).some((b)=>b.kind==="page-break")) return;
  const opening=part.blocks.slice(0,seam);
  const school=opening.find((b)=>b.id==="cv.section.schule");
  const practice=opening.at(-1);
  if (school?.kind!=="section" || school.width!=="full" || school.blocks.length!==1 ||
      practice?.kind!=="section" || practice.id!=="cv.section.erfahrung" ||
      practice.width!=="full" || practice.blocks.length<9 || practice.blocks.length>12)
    return;
  const a=flow.measuredBaselinesByPage[0], map=new Map(a.map((f)=>[f.id,f]));
  if (a.length!==map.size) return;
  const heads=[school.heading,practice.heading];
  if (heads.some((p)=>!p || p.runs.length!==1 || p.align!=="left" ||
      p.exactLineHeightPt!==undefined || p.list || p.flowSurface?.variant!=="rule" ||
      p.flowSurface.paddingXMm || p.flowSurface.paddingYMm ||
      p.runs[0].style.sizePt!==10.5 || twips(p.beforeMm)!==74 || twips(p.afterMm)!==50 ||
      map.get(p.id)?.lines!==1 || Math.abs((map.get(p.id)?.sizePt??0)-10.5)>.20 ||
      Math.abs((map.get(p.id)?.leadingPx??0)-15)>.85 ||
      normalize(map.get(p.id)?.text??"")!==normalize(p.runs[0].text))) return;
  const entries=practice.blocks.map((b)=>({
    date: map.get(b.id+".date"), description:map.get(b.id+".description"),
  }));
  if (entries.some(({date,description})=>!date || date.lines!==1 ||
      !description || description.lines!==2 ||
      !Number.isFinite(date.baselinePt+description.baselinePt) ||
      Math.abs(description.baselinePt-date.baselinePt-28.9)>.85)) return;
  const last=entries.at(-1)!.description!;
  const bottom=(part.page.heightMm-part.page.margins.bottom)*72/25.4;
  const headroom=bottom-last.baselinePt;
  if (headroom<18 || headroom>30) return;
  if (entries.slice(1).some((entry,i)=>
      Math.abs(entry.date!.baselinePt-entries[i].date!.baselinePt-57.05)>.8)) return;
  for (const p of heads) {
    p!.exactLineHeightPt=12.2;
    p!.beforeMm=asMm(39);
  }

  if (import.meta.env.VITE_CV_FLOW_STUDIO_DENSE_PRACTICE_INK_LAB === "1") {
    // The ten rails have the measured common pitch; adjust ink only, without
    // changing the date lanes, rank, wrap, or consumed paragraph height.
    const edits = walkBlocks(practice.blocks).flatMap((p) => {
      if (p.kind !== "paragraph" || p.runs.length !== 1 || !p.exactLineHeightPt) return [];
      const role=openingPracticeInkRole(p.id), sample=map.get(p.id), r=p.runs[0];
      if (!role || !sample ||
          sample.lines !== (role==="description"?2:1) ||
          normalize(sample.text)!==normalize(r.text)) return [];
      const lift={date:2,title:3,place:5,description:5}[role];
      const proof={text:r.text,lift,pitch:Math.round(p.exactLineHeightPt*20),
        lines:(role==="description"?2:1) as 1|2,profile:"studio-dense" as const};
      return canApplyOpeningPracticeInk(p,proof)?[{p,proof}]:[];
    });
    if (edits.length===4*entries.length) for (const {p,proof} of edits) applyOpeningPracticeInk(p,proof);
  }

  // The same dense continuation uses three editable single-line reference
  // fields. Keep their line boxes and positions relative to one another.
  const tail=part.blocks.slice(seam+1);
  const ref=tail.find((b)=>b.id==="cv.section.referenzen");
  const page=flow.measuredBaselinesByPage[1];
  if (ref?.kind!=="section" || ref.width!=="full" || !ref.heading) return;
  const next=new Map(page.map((f)=>[f.id,f])), heading=next.get(ref.heading.id);
  if (!heading || next.size!==page.length || heading.lines!==1) return;
  const plan=walkBlocks(ref.blocks).flatMap((p)=>{
    if (p.kind!=="paragraph" || !/^cv[.]entry[.]referenzen:[^.]+[.](name|role|contact)$/.test(p.id) ||
        p.runs.length!==1 || !p.exactLineHeightPt) return [];
    const target=next.get(p.id), text=p.runs[0].text;
    if (!target || target.lines!==1 || normalize(target.text)!==normalize(text) ||
        target.baselinePt-heading.baselinePt<12 || target.baselinePt-heading.baselinePt>45) return [];
    const proof={text,lift:8,pitch:Math.round(p.exactLineHeightPt*20),profile:"studio-tail" as const};
    return canProjectContinuationBodyInk(p,proof)?[{p,proof}]:[];
  });
  if (plan.length===3 && new Set(plan.map(({p})=>p.id.split(".").at(-1))).size===3)
    for (const {p,proof} of plan) applyVerifiedContinuationBodyInk(p,proof);
}

/** Reconcile a repeated continuation inset on measured full-width language
 * rows. Transfer the removed leading inset into the trailing indent to keep
 * the exact previous Word line width and the editable two-cell table. */
export function projectStudioContinuationLanguageStart(part: DocumentPart, flow: Flow) {
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.pages !== 2 ||
      flow.freeReference || flow.measuredBaselinesByPage?.length !== 2) return;
  const cut = part.blocks.findIndex(b => b.kind === "page-break" && b.pageBreakBefore);
  if (cut < 0 || part.blocks[cut].id !== "cv.classic.page.2" ||
      part.blocks.filter(b => b.kind === "page-break").length !== 1) return;
  const section = part.blocks.slice(cut + 1).find(b => b.kind === "section");
  if (section?.kind !== "section" || section.id !== "cv.section.sprachen" ||
      section.width !== "full" || section.startPage !== 1 || section.contentIndentMm) return;
  const page = flow.measuredBaselinesByPage[1];
  const by = new Map(page.map(f => [f.id,f]));
  if (by.size !== page.length) return;
  const rows = walkBlocks(section.blocks).filter((b): b is TableBlock => b.kind === "table");
  if (rows.length !== 2) return;
  const available = part.page.widthMm - part.page.margins.left - part.page.margins.right;
  const edits: {level: Paragraph; inset: number; moved: number}[] = [];
  for (const row of rows) {
    const cells = row.rows[0]?.cells;
    if (!/^cv[.]entry[.]sprachen:[^.]+[.]languageRow$/.test(row.id) ||
        row.position || row.indentMm || row.rows.length !== 1 || !cells ||
        cells.length !== 2 || cells.some(c => c.length !== 1) ||
        row.rows[0].cellDecorations || row.rows[0].cellRowSpans ||
        row.decoration?.paddingXMm || row.columnWidthsMm?.length !== 2 ||
        row.widths.length !== 2) return;
    const [[label], [level]] = cells;
    if (label.kind !== "paragraph" || level.kind !== "paragraph" ||
        label.id !== row.id.replace(/languageRow$/, "name") ||
        level.id !== row.id.replace(/languageRow$/, "level") ||
        label.align !== "left" || label.indentMm || label.runs.length !== 1 ||
        level.align !== "left" || level.rightIndentMm || level.list || level.flowSurface ||
        level.runs.length !== 1 || level.indentMm === undefined || Math.abs(twips(level.indentMm) - 283) > 1) return;
    const a = by.get(label.id), b = by.get(level.id);
    if (!a || !b || a.lines !== 1 || b.lines !== 1 ||
        !a.xPt || !b.xPt || !b.firstWidthPt || !a.firstWidthPt ||
        normalize(a.text) !== normalize(label.runs[0].text) ||
        normalize(b.text) !== normalize(level.runs[0].text) ||
        Math.abs(a.baselinePt - b.baselinePt) > 2) return;
    const [labelLane, flex] = row.columnWidthsMm;
    const width = row.widthMm ?? available;
    if (labelLane === null || flex !== null || !Number.isFinite(width) || width < 75 || width > 180)
      return;
    const levelLane = width - labelLane;
    const labelTwips = twips(labelLane), oldInset = twips(level.indentMm);
    const newInset = Math.round((b.xPt - a.xPt) * 20) - labelTwips;
    const moved = oldInset - newInset;
    if (Math.abs(labelTwips - 1531) > 3 || newInset < 85 || newInset > 115 ||
        moved < 165 || moved > 195 || a.firstWidthPt >= labelTwips / 20 - 4 ||
        b.firstWidthPt >= (twips(levelLane) - oldInset) / 20 - 12) return;
    edits.push({level,inset:newInset,moved});
  }
  if (Math.abs(edits[0].inset - edits[1].inset) > 2) return;
  for (const {level,inset,moved} of edits) {
    level.indentMm = asMm(inset);
    level.rightIndentMm = asMm(moved);
  }
}

/** Reconcile the editable text baseline in a measured compact Studio tail.
 * Keep the original paragraph boxes, spacing, and list markers in place. */
export function projectMeasuredStudioContinuationInk(
  part: DocumentPart, flow: Flow, wrappedProjectOptics = false,
) {
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.pages !== 2 ||
      flow.freeReference || flow.measuredBaselinesByPage?.length !== 2) return;
  const seam = part.blocks.findIndex((b) => b.kind === "page-break" &&
    b.pageBreakBefore && b.id === "cv.classic.page.2");
  if (seam < 0 || part.blocks.slice(seam + 1).some((b) => b.kind === "page-break")) return;
  const second = part.blocks.slice(seam + 1);
  const page = flow.measuredBaselinesByPage[1];
  const by = new Map(page.map((m) => [m.id, m]));
  if (by.size !== page.length) return;
  const group = second.filter((b): b is Extract<DocBlock, {kind:"section"}> => b.kind === "section");
  if (group.length !== 5 || group.some((g) => g.startPage !== 1 || g.width !== "full")) return;
  const key = ["sprachen", "hobbys", "staerken", "referenzen"];
  if (key.some((id, i) => group[i].id !== "cv.section." + id) ||
      !group[4].id.startsWith("cv.section.custom:")) return;
  const headings = group.map((g) => g.heading ? by.get(g.heading.id) : undefined);
  const start = headings[0];
  // Compare physical baseline rhythm relative to the first visible rubric,
  // not a name, a browser zoom, or a literal fixture value.
  if (!start?.xPt || headings.some((m, i) => !m?.xPt || m.lines !== 1 ||
      Math.abs(m.xPt - start.xPt!) > .35 ||
      Math.abs(m.baselinePt - start.baselinePt - [0,42.63,86.36,130.08,191.52][i]) > 1.1)) return;
  if (flow.measuredBaselinesByPage[0].some((m) => by.has(m.id))) return;
  const plan: {p: Paragraph; proof: Parameters<typeof applyVerifiedContinuationBodyInk>[1]}[] = [];
  const body = walkBlocks(second).filter((b): b is Paragraph => b.kind === "paragraph");
  for (const p of body) {
    const id = /^cv[.]entry[.](sprachen|hobbys|staerken|referenzen|custom):/.exec(p.id)?.[1];
    if (!id) continue;
    const target = by.get(p.id);
    if (!target || target.lines !== 1 || p.runs.length !== 1 ||
        normalize(p.runs[0].text) !== normalize(target.text)) continue;
    const pitch = Math.round((p.exactLineHeightPt ?? 0) * 20);
    const lift = {sprachen:4,hobbys:3,staerken:8,referenzen:8,custom:3}[id as "sprachen"];
    const proof = {text:p.runs[0].text,lift,pitch,profile:"studio-tail" as const};
    if (canProjectContinuationBodyInk(p, proof)) plan.push({p,proof});
  }
  if (plan.length < 13 || plan.length > 15 ||
      key.some((id) => plan.filter(({p}) => p.id.startsWith("cv.entry." + id + ":")).length !==
        ({sprachen:4,hobbys:2,staerken:2,referenzen:3}[id as "sprachen"]))) return;
  for (const {p,proof} of plan) applyVerifiedContinuationBodyInk(p,proof);
  if (!wrappedProjectOptics) return;
  // The two naturally wrapped lines in the final project need their own
  // optical offset. Keep both native lines and their original row boxes.
  const projects = walkBlocks(group[4].blocks).filter((p): p is Paragraph =>
    p.kind === "paragraph" && /^cv\.entry\.custom:[^.]+\.description$/.test(p.id));
  if (projects.length !== 1) return;
  const project = projects[0], target = by.get(project.id);
  const place = by.get(project.id.replace(/\.description$/, ".place"));
  const run = project.runs[0];
  if (!target || !place || !target.xPt || !place.xPt || !start.xPt ||
      target.lines !== 2 || place.lines !== 1 || !run || run.text !== target.text ||
      Math.abs(target.xPt - place.xPt) > .25 ||
      Math.abs(target.xPt - start.xPt - 81.59) > .8 ||
      !target.firstWidthPt || target.firstWidthPt < 160 || target.firstWidthPt > 225 ||
      !Number.isFinite(target.baselinePt) || !Number.isFinite(place.baselinePt) ||
      Math.abs(target.baselinePt - place.baselinePt - 14.36) > .55 ||
      !target.leadingPx || target.leadingPx < 18.8 || target.leadingPx > 20.2) return;
  applyVerifiedContinuationBodyInk(project, { text: run.text, lift: 5, pitch: 263,
    profile: "studio-wrapped-project", lines: 2 });
}

/** Copy the proven beginning of an existing straight Studio rubric line
 * from the authored layout. Phase and coverage only affect decoration. */
export function projectStudioMeasuredContinuationRails(part: DocumentPart, flow: Flow) {
  const measured=flow.measuredContinuationRuleGeometry, page=flow.measuredBaselinesByPage?.[1];
  if (part.id!=="cv" || part.layout.mode!=="classic" || flow.pages!==2 ||
      flow.freeReference || !page || !measured || Object.keys(measured).length!==5) return;
  const seam=part.blocks.findIndex((b)=>b.kind==="page-break" && b.pageBreakBefore &&
    b.id==="cv.classic.page.2");
  if (seam<0 || part.blocks.slice(seam+1).some((b)=>b.kind==="page-break")) return;
  const names=["sprachen","hobbys","staerken","referenzen"];
  const groups=part.blocks.slice(seam+1).filter((b):b is Extract<DocBlock,{kind:"section"}>=>b.kind==="section");
  if (groups.length!==5 || groups.some((g,i)=>g.width!=="full" ||
      (i<4?g.id!=="cv.section."+names[i]:!g.id.startsWith("cv.section.custom:")))) return;
  const fields=new Map(page.map((f)=>[f.id,f]));
  if (fields.size!==page.length) return;
  const edits=groups.flatMap((g,i)=>{
    const h=g.heading, s=h?.flowSurface, a=h&&fields.get(h.id), m=h&&measured[h.id];
    const old=s?.rule, target=m?.surface.rule;
    if (!h || h.runs.length!==1 || a?.lines!==1 || !m || !target || !s || !old ||
        s.variant!=="rule" || s.outlineMm || s.paddingXMm || s.paddingYMm ||
        old.color!==target.color || !Number.isFinite(m.centrePt) ||
        normalize(a.text)!==normalize(h.runs[0].text) ||
        normalize(m.text)!==normalize(a.text) ||
        Math.abs(s.rowWidthMm-m.surface.rowWidthMm)>.95 ||
        Math.abs(old.heightMm-target.heightMm)>.22 ||
        Math.abs(old.opacity-target.opacity)>.06 || Math.abs((old.opticalOffsetMm??0)-.3527777778)>.015) return [];
    const targetStart=m.surface.widthMm+target.gapMm;
    const delta=s.widthMm+old.gapMm-targetStart;
    if (delta<.85 || delta>3.8 || s.rowWidthMm-targetStart<35 ||
        nativeTextWidthMm(h)+.75>targetStart) return [];
    const phase=(old.opticalOffsetMm??0)+[.25,-.125,-.375,-.625,.25][i];
    const height=target.heightMm*.86;
    if (height<.16 || Math.abs(phase)>(s.heightMm-height)/2) return [];
    return [{h, s, old, phase, width:targetStart-old.gapMm, height}];
  });
  if (edits.length!==5) return;
  for (const {h,s,old,width,phase,height} of edits)
    h.flowSurface={...s,widthMm:width,rule:{...old,heightMm:height,opticalOffsetMm:phase}};
}

/** On the owned Brief continuation, use the same measured native rubric
 * paint as on single pages instead of paragraph-bottom borders. The shared
 * projector preserves the exact rhythm and rejects any text/flow change. */
export function projectBriefContinuationRulePaint(
  part: DocumentPart, flow: Flow, calibratedPaint = false,
) {
  const proof = flow.measuredContinuationRuleGeometry;
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.pages !== 2 || flow.freeReference ||
      !proof || flow.measuredBaselinesByPage?.length !== 2) return;
  const seam = part.blocks.flatMap((b, i) => b.kind === "page-break" && b.pageBreakBefore &&
    b.id === "cv.classic.page.2" ? [i] : []);
  if (seam.length !== 1 || seam[0] === 0) return;
  const second = part.blocks.slice(seam[0] + 1);
  const headings = ["sprachen", "hobbys", "staerken", "referenzen"].map(k => "cv.section." + k + ".heading");
  const measured = flow.measuredBaselinesByPage[1];
  const paintIds = Object.keys(proof);
  if (paintIds.length !== 5 || !headings.every(id => Object.hasOwn(proof, id)) ||
      paintIds.filter(id => /^cv[.]section[.]custom:[^.]+[.]heading$/.test(id)).length !== 1 ||
      flow.measuredBaselinesByPage[0].some(f => Object.hasOwn(proof, f.id))) return;
  const owned = second.filter(b => b.kind === "section" && b.heading && Object.hasOwn(proof,b.heading.id));
  if (owned.length !== paintIds.length ||
      owned.some(b => b.kind !== "section" || b.width !== "full" || b.startPage !== 1 ||
        !b.heading || b.heading.ruleColor !== "F43F5E" || b.heading.flowSurface ||
        Math.round((b.heading.exactLineHeightPt ?? 0) * 20) !== 234)) return;
  const page2 = {...part.page, margins: {...part.page.margins, top: part.page.margins.top + asMm(20)}};
  const shadow = {...part, page: page2, blocks: second};
  projectMeasuredInlineCvRules(shadow, {...flow, pages:1, measuredBaselines:measured, measuredRuleGeometry:proof}, true);
  if (!calibratedPaint) return;
  // The thin Brief stroke is antialiased in the authored raster. A stock
  // anchored Word rectangle needs a small optical offset and less ink to
  // match that paint; paragraph cadence, heading text and size stay put.
  const rules = owned.flatMap(section => {
    if (section.kind !== "section" || !section.heading?.measuredInlineRule) return [];
    const heading = section.heading;
    const custom = /^cv[.]section[.]custom:[^.]+[.]heading$/.test(heading.id);
    // Word positions the single extra rubric in this reserved slot before
    // its longer collapsed heading gap; the four standard slots do not.
    return [{ rule: heading.measuredInlineRule!, custom, before: twips(heading.beforeMm),
      id:heading.id, lift: asMm(custom ? 135 : 35) }];
  });
  const measuredTightLead=import.meta.env.VITE_CV_FLOW_BRIEF_CONTINUATION_PHASE_LAB==="1" &&
    rules.length===5 && rules.map(r=>r.before).join(",")==="39,42,80,77,133" &&
    rules[0].id==="cv.section.sprachen.heading";
  if (rules.length !== paintIds.length || rules.filter(r => r.custom).length !== 1 ||
      rules.some(({rule, custom, before, lift}) => rule.color !== "1F2937" ||
        Math.abs(rule.opacity-.72) > .01 || Math.abs(rule.heightMm - .335) > .035 ||
        rule.yMm < 1.8 || rule.yMm > 2.25 ||
        rule.yMm + rule.heightMm + (measuredTightLead && !custom ? asMm(44) : lift) > 8 ||
        (custom ? before !== 133 : before < (measuredTightLead ? 39 : 40) || before > 90))) return;
  for (const {rule, lift, custom} of rules) {
    rule.yMm += measuredTightLead && !custom ? asMm(44) : lift;
    rule.opacity = measuredTightLead ? .50 : .54;
  }
}

/** Keep the early continuation language heading, but transfer the proven
 * excess bottom gap out of its last native row. The first pair needs a
 * separate, smaller optical lift than the three rows already corrected. */
export function projectSerioesContinuationLanguageHandoff(part: DocumentPart, flow: Flow) {
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.pages !== 2 ||
      flow.freeReference || flow.measuredBaselinesByPage?.length !== 2) return;
  const seam = part.blocks.flatMap((b, i) => b.kind === "page-break" && b.pageBreakBefore &&
    b.id === "cv.classic.page.2" ? [i] : []);
  if (seam.length !== 1 || seam[0] === 0) return;
  const before = part.blocks.slice(0, seam[0]), after = part.blocks.slice(seam[0]+1);
  const ids = ["sprachen","hobbys","staerken","referenzen"].map(k => "cv.section."+k);
  const sections = after.filter(b => b.kind === "section");
  if (sections.length !== ids.length || sections.some((b,i) => b.id !== ids[i] || b.width !== "full" ||
      b.startPage !== 1 || b.contentIndentMm || !b.heading) ||
      walkBlocks(before).some(b => ids.includes(b.id))) return;
  const authored = flow.measuredBaselinesByPage[1];
  const data = new Map(authored.map(f => [f.id, f]));
  if (data.size !== authored.length) return;
  const lang = data.get(ids[0]+".heading"), hobbies = data.get(ids[1]+".heading");
  if (lang?.lines !== 1 || hobbies?.lines !== 1 ||
      Math.abs(lang.baselinePt-79.3) > .55 ||
      Math.abs(hobbies.baselinePt-lang.baselinePt-71.3) > .55) return;
  const head = sections[0].heading!;
  if (Math.round((head.exactLineHeightPt??0)*20) !== 244 ||
      twips(head.beforeMm) !== 10 || twips(head.afterMm) !== 50 ||
      head.measuredInlineRule || head.ruleColor ||
      head.flowSurface?.variant !== "rule" || !head.flowSurface.rule ||
      head.flowSurface.paddingYMm || head.flowSurface.outlineMm) return;
  const tables = walkBlocks(sections[0].blocks).filter((x): x is TableBlock =>
    x.kind === "table" && /^cv[.]entry[.]sprachen:[^.]+[.]languageRow$/.test(x.id));
  if (tables.length !== 4) return;
  const collected: Paragraph[][] = [];
  for (const [i,table] of tables.entries()) {
    const row = table.rows[0];
    if (table.position || table.rows.length !== 1 || row.cells.length !== 2 ||
        row.cells.some(c => c.length !== 1) || row.minimumHeightMm ||
        row.cellRowSpans || row.spanContactColumns) return;
    const cell: Paragraph[] = [];
    for (const [j,[p]] of row.cells.entries()) {
      const name = table.id.replace(/languageRow$/,j===0 ? "name" : "level");
      const target = data.get(name);
      if (p.kind !== "paragraph" || p.id !== name || p.role !== "body" || p.align !== "left" ||
          p.fieldControls || p.controlPlacement || p.list || p.flowSurface ||
          twips(p.beforeMm) !== 0 || twips(p.afterMm) !== 34 ||
          Math.round((p.exactLineHeightPt??0)*20) !== (j===0 ? 249 : 252) ||
          p.runs.length !== 1 || target?.lines !== 1 || target.text !== p.runs[0].text ||
          Math.abs(target.baselinePt-lang.baselinePt-(13.33+14.104*i)) > .45) return;
      const run = p.runs[0], style = run.style;
      if (Boolean(style.bold) !== (j===0) || style.italic || style.underline || style.allCaps ||
          style.trackingPt || style.horizontalScalePct || style.backgroundColor ||
          Math.round(style.sizePt*2) !== 21 || style.color !== "111111" ||
          (style.baselineLiftHalfPt ?? 0) !== (i===0 ? 0 : 3) ||
          /[\r\n\t]/.test(run.text)) return;
      cell.push(p);
    }
    collected.push(cell);
  }
  for (const first of collected[0]) {
    first.serioesContinuationLanguageLead = true;
    first.runs[0].style = {...first.runs[0].style,baselineLiftHalfPt:2};
  }
  for (const last of collected[3]) last.afterMm = asMm(12);
}

/** The two ruled opening rubrics in a measured dense Brief own their
 * existing paragraphs and page. Replace the red, below-heading border
 * with the authored inline shape while keeping the paragraph cadence. */
export function projectBriefOpeningRulePaint(part: DocumentPart, flow: Flow) {
  const proof = flow.measuredOpeningRuleGeometry;
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.pages !== 2 ||
      flow.freeReference || !proof || flow.measuredBaselinesByPage?.length !== 2) return;
  const markers = part.blocks.flatMap((b, i) => b.kind === "page-break" && b.pageBreakBefore &&
    b.id === "cv.classic.page.2" ? [i] : []);
  if (markers.length !== 1 || markers[0] === 0) return;
  const before = part.blocks.slice(0,markers[0]);
  const ids = ["cv.section.schule.heading","cv.section.erfahrung.heading"];
  if (Object.keys(proof).length !== ids.length || !ids.every(id => Object.hasOwn(proof,id))) return;
  const heads = before.flatMap(b => b.kind === "section" && b.width === "full" &&
    b.startPage === 1 && b.heading && ids.includes(b.heading.id) ? [b.heading] : []);
  if (heads.length !== ids.length || heads.some(h => h.ruleColor !== "F43F5E" || h.flowSurface ||
      h.measuredInlineRule || Math.round((h.exactLineHeightPt ?? 0)*20) !== 234 ||
      h.runs.length !== 1 || h.runs[0].style.color !== "1F2937")) return;
  const shadow = {...part,blocks:before};
  projectMeasuredInlineCvRules(shadow, {...flow,pages:1,measuredBaselines:flow.measuredBaselinesByPage[0],
    measuredRuleGeometry:proof}, true, 2);
  const rules = heads.flatMap(h => h.measuredInlineRule ? [h.measuredInlineRule] : []);
  if (rules.length !== 2 || rules.some(r => r.color !== "1F2937" || Math.abs(r.opacity-.72) > .01 ||
      Math.abs(r.heightMm-.335) > .035 || r.yMm < 1.5 || r.yMm > 2.35 ||
      r.yMm+r.heightMm+asMm(42) > 8)) return;
  for (const rule of rules) {
    rule.yMm += asMm(42);
    rule.opacity = .54;
  }
}

/** Keep a stock single-line regular field within its measured author track.
 * Shrink only when both pinned face advances independently have spare ink;
 * never consume any line-break or paragraph-spacing headroom. */
export function projectShortCvReadingTrack(part: DocumentPart, flow: Flow) {
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.pages !== 1 ||
      flow.freeReference || !flow.measuredBaselines?.length) return;
  const authored = new Map<string, Authored>();
  for (const row of flow.measuredBaselines) {
    if (authored.has(row.id)) return;
    authored.set(row.id, row);
  }
  const physical = measureNativeFlow(part, authored, true);
  if (!physical || physical.bottom > twips(part.page.heightMm - part.page.margins.bottom - 8)) return;
  const role = /^(?:cv\.entry\.sprachen:[^.]+\.level|cv\.entry\.referenzen:[^.]+\.role|cv\.entry\.schule:[^.]+\.description)$/;
  const count = new Map<string, number>();
  for (const p of walkBlocks(part.blocks)) if (role.test(p.id)) count.set(p.id, (count.get(p.id) ?? 0) + 1);
  const next: {run: Paragraph["runs"][number]; width: number; role: string}[] = [];
  for (const [id, f] of authored) {
    if (!role.test(id) || count.get(id) !== 1 || f.lines !== 1 || f.text.length < 12 ||
        !f.toLastOriginPt || f.toLastOriginPt < 35 || f.toLastOriginPt > 220 ||
        !f.firstWidthPt || f.firstWidthPt < f.toLastOriginPt) continue;
    const v = physical.fields.get(id), p = v?.row;
    if (!v?.laneWidthMm || !p || v.pitch < 225 || v.pitch > 300 ||
        p.role !== "body" || p.align !== "left" || p.list || p.flowSurface ||
        p.fieldControls || p.controlPlacement || p.runs.length !== 1 ||
        p.exactLineHeightPt === undefined) continue;
    const run = p.runs[0], s = run.style, former = s.horizontalScalePct ?? 100;
    if (run.text !== f.text || /[\r\n\t]/.test(run.text) ||
        !/^(Arial|Trebuchet MS|Cabin)$/.test(s.font) ||
        s.bold || s.italic || s.underline || s.allCaps || s.trackingPt ||
        s.backgroundColor || s.baselineLiftHalfPt || former < 99 || former > 104) continue;
    const font = cvPinnedRegularWordAdvance(run.text);
    const size = Math.round(s.sizePt * 2) / 2;
    const lane = (v.laneWidthMm - (p.indentMm ?? 0) - (p.rightIndentMm ?? 0)) * 72 / 25.4;
    if (!font || size < 9.5 || size > 12 || lane < f.firstWidthPt + 6 ||
        font.some(m => m.full * size * former / 100 > lane - 4)) continue;
    const advances = font.map(m => m.prefix * size * former / 100);
    const narrower = Math.min(...advances), larger = Math.max(...advances);
    const target = f.toLastOriginPt;
    if (narrower < target * 1.035 || narrower - target < 2 || larger - narrower > 20) continue;
    const width = Math.max(94, former - 7, Math.ceil(former * target / narrower));
    if (width > former - 3 ||
        advances.some(a => a * width / former < target - .1)) continue;
    next.push({run, width, role: id.split(":")[0]});
  }
  if (next.length < 2 || new Set(next.map(n => n.role)).size < 2) return;
  for (const {run, width} of next) run.style = {...run.style, horizontalScalePct: width};
}


/**
 * Keep exact line boxes and editable runs. On supported one-page flows, align
 * the glyph baseline of separate, naturally single-line reading fields to the
 * measured authored baseline, without changing spacing, widths or font size.
 */
export function projectSharedSingleLineCvBaseline(part: DocumentPart, flow: Flow) {
  if (part.id !== "cv" || flow.pages !== 1 || !flow.measuredBaselines) return;
  projectSingleLineCvReadingPage(part, new Map(flow.measuredBaselines.map(f => [f.id, f])));
}

function projectSingleLineCvReadingPage(part: DocumentPart, authored: Map<string, Authored>,
    allow: (row: Paragraph) => boolean = () => true, minCategories = 2) {
  const native = measureNativeFlow(part, authored, true);
  if (!native) return;
  const distinct = new Set<string>(), duplicate = new Set<string>();
  for (const p of walkBlocks(part.blocks)) {
    if (distinct.has(p.id)) duplicate.add(p.id);
    distinct.add(p.id);
  }
  const edits = [...authored].flatMap(([id, f]) => {
    const role = singleLineReadingRole.exec(id);
    if (!role || duplicate.has(id) || f.lines !== 1) return [];
    const position = native.fields.get(id);
    if (!position || !allow(position.row)) return [];
    const p = position.row;
    const witness = {text:f.text, authoredBaselinePt:f.baselinePt, boxBaselinePt:position.baseline/20,
      pitchTwips:position.pitch, originalHalfPt:p.runs[0]?.style.baselineLiftHalfPt ?? 0};
    return plannedSharedSingleLineLift(p, witness) === undefined ? [] : [{p,witness,group:role[1]}];
  });
  if (edits.length < 3 || new Set(edits.map(e => e.group)).size < minCategories) return;
  for (const {p, witness} of edits) applyVerifiedSharedSingleLineLift(p, witness);
}


/** Retain one authored line only when both installed-face advances fit the
 * measured native date-rail cell. Never move, rasterize or rewrite the run. */
export function projectAuthoredOneLinePracticeFit(part: DocumentPart, flow: Flow) {
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.pages !== 1 ||
      flow.freeReference || !flow.measuredBaselines?.length) return;
  const authored = new Map(flow.measuredBaselines.map(f=>[f.id,f]));
  if (authored.size !== flow.measuredBaselines.length) return;
  for (const table of walkBlocks(part.blocks)) {
    if (table.kind !== "table" || table.position || table.indentMm || table.rows.length !== 1 ||
        !/^cv\.entry\.erfahrung:[^.]+\.dateRail$/.test(table.id)) continue;
    const row = table.rows[0], id = table.id.replace(/\.dateRail$/, ".description");
    if (row.cells.length !== 2 || row.cellRowSpans || row.cellDecorations || row.spanContactColumns ||
        !table.columnWidthsMm?.[0]) continue;
    const p = row.cells[1].at(-1), a = authored.get(id);
    if (p?.kind !== "paragraph" || p.id !== id || p.runs.length !== 1 || p.align !== "left" ||
        !p.exactLineHeightPt || p.exactLineHeightPt < 12 || p.exactLineHeightPt > 15 ||
        p.flowSurface || p.list || p.fieldControls || p.controlPlacement ||
        a?.lines !== 1 || !a.firstWidthPt || !a.toLastOriginPt || a.toLastOriginPt < 340) continue;
    const r = p.runs[0], s = r.style, current = s.horizontalScalePct ?? 100;
    const q = Math.round(s.sizePt * 2) / 2;
    if (a.text !== r.text || /[\t\r\n]/.test(r.text) || s.bold || s.italic || s.underline || s.allCaps ||
        s.backgroundColor || q < 10 || q > 12.5 || s.trackingPt || current !== 100 ||
        !/^(Trebuchet MS|Arial|Cabin)$/.test(s.font)) continue;
    const estimates = cvPinnedRegularWordAdvance(r.text);
    if (!estimates) continue;
    const width = table.widthMm ?? part.page.widthMm - part.page.margins.left - part.page.margins.right;
    const [,cell] = tableColumnWidths(table,width);
    const lane = (cell - 2 * (table.decoration?.paddingXMm ?? 2) -
      (p.indentMm ?? 0) - (p.rightIndentMm ?? 0)) * 72 / 25.4;
    if (!Number.isFinite(lane) || lane < 360 || lane > 435 ||
        a.firstWidthPt < lane * .91 || a.firstWidthPt > lane + 5) continue;
    const advance = estimates.map(m => m.full * q);
    const shortest=Math.min(...advance),longest=Math.max(...advance);
    if (shortest < lane + 8 || longest - shortest > 26) continue;
    const scale=Math.max(90,Math.floor(100*(lane-.75)/longest));
    if (scale > 94) continue;
    const interGlyphs=Array.from(r.text).length-1;
    const trackingTwips=Math.min(0,Math.floor(20*(lane-.75-longest*scale/100)/interGlyphs));
    if (trackingTwips < -4 || shortest*scale/100 + trackingTwips*interGlyphs/20 < a.toLastOriginPt*.91)
      continue;
    r.style={...s,horizontalScalePct:scale,trackingPt:trackingTwips/20};
  }
}


/** Give an authored two-line title the same natural word break in both Word
 * faces, by fitting its own paragraph only. All text remains one editable run. */
export function projectAuthoredTwoLinePracticeTitle(part: DocumentPart, flow: Flow) {
  if (part.id!=="cv" || part.layout.mode!=="classic" || flow.pages!==1 ||
      flow.freeReference || !flow.measuredBaselines?.length) return;
  const authored=new Map(flow.measuredBaselines.map(f=>[f.id,f]));
  if (authored.size!==flow.measuredBaselines.length) return;
  const native=measureNativeFlow(part,authored,true);
  if(!native) return;
  for(const [id,a] of authored){
    if(!/^cv\.entry\.erfahrung:[^.]+\.title$/.test(id) || a.lines!==2 || !a.firstLineWords) continue;
    const box=native.fields.get(id),p=box?.row;
    if(!p || !box?.laneWidthMm || p.role!=="body" || p.align!=="left" || p.runs.length!==1 ||
       p.exactLineHeightPt===undefined || p.list || p.flowSurface || p.fieldControls || p.controlPlacement ||
       p.rightIndentMm || p.bottomRule || p.ruleColor) continue;
    const r=p.runs[0],s=r.style,q=Math.round(s.sizePt*2)/2;
    if(r.text!==a.text || /[\r\n\t]/.test(r.text) || !s.bold || s.italic || s.underline ||
       s.trackingPt || s.allCaps || s.backgroundColor || s.baselineLiftHalfPt ||
       (s.horizontalScalePct??100)!==100 || q<9 || q>12) continue;
    const parts=r.text.split(/ +/),i=a.firstLineWords;
    if(i<1 || i>=parts.length) continue;
    const advance=(x:string)=>cvPinnedBoldWordAdvance(x,1)?.map(m=>m.full*q);
    const first=advance(parts.slice(0,i).join(" ")),next=advance(parts.slice(0,i+1).join(" ")),
      second=advance(parts.slice(i).join(" ")),total=advance(r.text);
    if(!first||!next||!second||!total) continue;
    const lane=(box.laneWidthMm-(p.indentMm??0))*72/25.4;
    if(lane<160||lane>300||Math.max(...total)>lane-2) continue;
    const lower=Math.max(...first,...second)+2,upper=Math.min(...next)-3;
    const delta=lane-upper;
    if(upper<lower+7 || delta<7 || delta>60) continue;
    p.rightIndentMm=asMm(Math.ceil(delta*20));
  }
}

/** Apply the same witnessed ink fit independently to supported native page
 * owners, after native breaks and all document geometry are established. */
export function projectSharedMultiPageCvInk(part: DocumentPart, flow: Flow, template: string) {
  if (part.id !== "cv" || flow.pages !== 2 || flow.freeReference ||
      flow.measuredBaselinesByPage?.length !== 2) return;
  const owners = part.blocks.flatMap((b, i) => b.kind === "page-break" && b.pageBreakBefore &&
      (b.id === "cv.classic.page.2" || b.id === "cv.sidebar.page-break") ? [i] : []);
  if (owners.length !== 1 || !owners[0] || owners[0] + 1 >= part.blocks.length) return;
  const [seam] = owners;
  const firstPage = part.blocks.slice(0,seam);
  const secondPage = part.blocks.slice(seam+1);
  const pages = [firstPage,secondPage];
  const hasPagePicture = walkBlocks(firstPage).some(b=>b.kind==="image" && b.id==="cv.person.photo" &&
    b.placement==="free" && (b.xMm??0)>part.page.widthMm/2);
  for (const [i,blocks] of pages.entries()) {
    let allow:(p:Paragraph)=>boolean=()=>true;
    let minCategories=2;
    if (template==="serioes") {
      const rubrics=blocks.filter(p=>p.kind==="section").map(s=>s.id);
      if(i!==1 || part.layout.mode!=="classic" ||
         rubrics.join()!==["sprachen","hobbys","staerken","referenzen"].map(x=>"cv.section."+x).join() ||
         !walkBlocks(blocks).some(p=>p.kind==="paragraph"&&p.serioesContinuationLanguageLead)) continue;
      allow=p=>/^cv\.entry\.referenzen:[^.]+\.(name|role|contact)$/.test(p.id);
      minCategories=1;
    } else if (template==="neon") {
      if(i!==0 || part.layout.mode!=="sidebar" || part.layout.side!=="right" || !hasPagePicture) continue;
    } else if (template==="ledger") {
      if(i!==1 || part.layout.mode!=="classic") continue;
      allow=p=>/^cv\.entry\.(sprachen|referenzen):/.test(p.id);
    } else if (template==="brief") {
      if(part.layout.mode!=="classic" ||
          !walkBlocks(blocks).some(p=>p.kind==="paragraph"&&p.measuredInlineRule)) continue;
    } else if (template==="modern") {
      if(part.layout.mode!=="classic" || hasPagePicture ||
        !flow.measuredBaselinesByPage[i].some(f=>f.lines>=3&&/^cv\.entry\.erfahrung:[^.]+\.description$/.test(f.id))) continue;
    } else continue;
    const own=walkBlocks(blocks);
    if(own.some(b=>b.kind==="page-break" || b.kind==="section"&&b.startPage!==1)) continue;
    const source=new Map(flow.measuredBaselinesByPage[i].map(f=>[f.id,f]));
    if(source.size!==flow.measuredBaselinesByPage[i].length) continue;
    const assigned=new Map<string,Authored>();
    for(const b of own) {
      if(b.kind!=="paragraph") continue;
      const f=source.get(b.id.replace(/\.continuation\.2(?=\.|$)/g,""));
      if(f) assigned.set(b.id,{...f,id:b.id});
    }
    const shadow={...part,blocks,page:{...part.page,margins:{...part.page.margins,
      top:part.page.margins.top+(i?asMm(TWIPS_PER_POINT):0)}}};
    projectSingleLineCvReadingPage(shadow,assigned,allow,minCategories);
  }
}


/** Match the small shared start inset in a roomy, two-lane continuation.
 * Keep the native break, repeat chrome, columns and all editable content. */
export function projectMeasuredNeonContinuationInset(part:DocumentPart,flow:Flow) {
  const rows=flow.measuredBaselinesByPage?.[1];
  const ink=flow.sidebarContinuationInkBottomMm;
  if(part.id!=="cv" || part.layout.mode!=="sidebar" || part.layout.side!=="right" ||
     flow.pages!==2 || flow.freeReference || !rows?.length || !Number.isFinite(ink) ||
     ink!+12>=part.page.heightMm-part.page.margins.bottom)return;
  const count=part.blocks.filter(b=>b.id==="cv.sidebar.continuation").length;
  const i=part.blocks.findIndex(b=>b.id==="cv.sidebar.continuation");
  if (count!==1 || i<1) return;
  const table=part.blocks[i],seam=part.blocks[i-1],body=part.blocks.slice(0,i-1);
  const rightPhoto=walkBlocks(body).some(b=>b.kind==="image" && b.id==="cv.person.photo" &&
       b.placement==="free" && (b.xMm??0)>part.page.widthMm/2);
  if(!rightPhoto || table.kind!=="table" || table.position || table.bodyBoundary ||
     table.rows.length!==1 || seam.kind!=="page-break" || seam.id!=="cv.sidebar.page-break" ||
     !seam.pageBreakBefore)return;
  const row=table.rows[0], layers=row.cellDecorations;
  if(row.cells.length!==3 || row.cellRowSpans || row.spanContactColumns || !layers?.[0] || !layers[2] ||
     twips(layers[0].paddingTopMm ?? 0)!==137 || twips(layers[2].paddingTopMm ?? 0)!==137)return;
  const content=(lane:number)=>walkBlocks(row.cells[lane]).filter(b=>b.kind==="paragraph");
  const first=content(0),second=content(2);
  if(first[0]?.id!=="cv.section.referenzen.heading" || second[0]?.id!=="cv.section.sprachen.heading" ||
     !second.some(b=>b.id==="cv.section.hobbys.heading") || !second.some(b=>b.id==="cv.section.staerken.heading"))return;
  const fields=new Map(rows.map(f=>[f.id,f]));
  if(fields.size!==rows.length)return;
  const authored=fields.get(first[0].id), languages=fields.get(second[0].id);
  if(authored?.lines!==1 || languages?.lines!==1 ||
     !Number.isFinite(authored.baselinePt+languages.baselinePt) ||
     Math.abs(authored.baselinePt-languages.baselinePt)>1.2 ||
     authored.baselinePt<83 || authored.baselinePt>91)return;
  const box={...part,blocks:[table],page:{...part.page,
    margins:{...part.page.margins,top:part.page.margins.top+asMm(TWIPS_PER_POINT)}}};
  const native=measureNativeFlow(box,fields);
  if(!native || native.bottom+twips(12)>=twips(part.page.heightMm-part.page.margins.bottom))return;
  row.cellDecorations=layers.map((c,i)=>c&&(i===0||i===2)?{...c,paddingTopMm:asMm(157)}:c);
}

/** Reconcile the measured short-address Brief contact grid without reflowing the dossier. */
export function projectMeasuredBriefContactBand(part:DocumentPart,flow:Flow) {
  if (part.id!=="cv" || part.layout.mode!=="classic" || flow.pages!==1 || flow.freeReference)return;
  const rows=flow.measuredBaselinesByPage?.[0]??flow.measuredBaselines;
  if(!rows?.length)return;
  const evidence=new Map(rows.map(v=>[v.id,v]));
  if(evidence.size!==rows.length)return;
  const i=part.blocks.findIndex(b=>b.id==="cv.section.person");
  if(i<0)return;
  const opening=part.blocks.slice(0,i+1),section=opening.at(-1);
  if(section?.kind!=="section" || section.startPage!==1 || section.width!=="full" ||
     section.blocks.length!==1)return;
  const grid=section.blocks[0];
  if(grid.kind!=="table" || grid.id!=="cv.person.contact" || grid.position || grid.rows.length!==3 ||
     grid.rows.some(r=>r.cells.length!==2 || r.cellRowSpans || r.spanContactColumns))return;
  const native=measureNativeFlow({...part,blocks:opening},evidence);
  if(!native)return;
  const own=grid.rows.slice(0,2).flatMap(r=>r.cells);
  if(own.length!==4 || own.some(c=>c.length!==1 || c[0].kind!=="paragraph"))return;
  const proof=own.flatMap(cell=>{
    const p=cell[0];
    if(p.kind!=="paragraph")return [];
    const a=evidence.get(p.id),n=native.fields.get(p.id);
    if(!a||!n||!Number.isFinite(a.baselinePt))return [];
    return [{p,sample:{text:a.text,lines:a.lines,residualPt:n.baseline/20-a.baselinePt}}];
  });
  applyMeasuredBriefContactBand(proof);
}

/** Calibrate the witnessed Ledger continuation ink, leaving its editable flow and page seam alone. */
export function projectLedgerContinuationInk(part: DocumentPart, flow: Flow, refineCustom = false) {
  const p2=flow.measuredBaselinesByPage?.[1],rules=flow.measuredContinuationRuleGeometry;
  if(part.id!=="cv" || part.layout.mode!=="classic" || flow.pages!==2 || flow.freeReference ||
     !p2 || !rules || flow.measuredBaselinesByPage?.length!==2)return;
  const seams=part.blocks.flatMap((b,i)=>b.kind==="page-break"&&b.pageBreakBefore?[i]:[]);
  if(seams.length!==1 || part.blocks[seams[0]].id!=="cv.classic.page.2")return;
  const second=part.blocks.slice(seams[0]+1);
  const observed=new Map(p2.map(a=>[a.id,a]));
  if(observed.size!==p2.length)return;
  const shadow={...part,blocks:second,page:{...part.page,margins:{...part.page.margins,
    top:part.page.margins.top+asMm(20)}}};
  const physical=measureNativeFlow(shadow,observed);
  if(!physical)return;
  const standard=["sprachen","hobbys","staerken","referenzen"].map(k=>"cv.section."+k+".heading");
  const keys=Object.keys(rules);
  if(!standard.every(k=>Object.hasOwn(rules,k)) || keys.length<4 || keys.length>5 ||
     keys.some(k=>!standard.includes(k)&&!/^cv\.section\.custom:[^.]+\.heading$/.test(k)) ||
     flow.measuredBaselinesByPage[0].some(a=>Object.hasOwn(rules,a.id)))return;
  const painted:NonNullable<NonNullable<Paragraph["flowSurface"]>["rule"]>[]=[];
  for(const k of keys){
    const data=physical.fields.get(k),source=rules[k],s=data?.row.flowSurface,ink=s?.rule;
    if(!data || !s || !ink || data.row.runs.length!==1 ||
       normalize(data.row.runs[0].text)!==normalize(source.text) ||
       Math.round(data.pitch)!==221 || s.variant!=="rule" || s.paddingYMm ||
       s.rowWidthMm<166 || s.rowWidthMm>168 || s.heightMm<3.5 || s.heightMm>3.65 ||
       ink.color!=="1F2937" || source.surface.rule?.color!==ink.color ||
       Math.abs(ink.heightMm-.554)>.03 || Math.abs(ink.opacity-.72)>.01 ||
       ink.opticalOffsetMm!==undefined || !Number.isFinite(source.centrePt))return;
    const delta=source.centrePt!-(data.lineTop/20+s.heightMm/2*72/25.4);
    if(delta<.52||delta>.68)return;
    painted.push(ink);
  }
  const all=walkBlocks(second).filter((b):b is Paragraph=>b.kind==="paragraph");
  const bullets=all.filter(p=>/^cv\.entry\.(hobbys|staerken):[^.]+$/.test(p.id)).flatMap(p=>{
    const n=physical.fields.get(p.id),a=observed.get(p.id);
    return n&&a?[{p,proof:{text:a.text,lines:a.lines,residualPt:n.baseline/20-a.baselinePt}}]:[];
  });
  const levels=all.filter(p=>/^cv\.entry\.sprachen:[^.]+\.level$/.test(p.id));
  if(![2,4].includes(levels.length)||levels.some(p=>{
    const r=p.runs[0],a=observed.get(p.id);
    return !a || a.lines!==1 || p.runs.length!==1 || r.text.trim()!==a.text.trim() ||
      Math.round((p.exactLineHeightPt??0)*20)!==252 || p.list || p.flowSurface ||
      r.style.horizontalScalePct!==111 || Math.round(r.style.sizePt*2)!==19 ||
      ![1,2].includes(r.style.baselineLiftHalfPt??0);
  }))return;
  if(!applyLedgerContinuationBullets(bullets))return;
  for(const ink of painted){ink.opticalOffsetMm=.25;ink.opacity=.6768;}
  for(const p of levels)p.runs[0].style={...p.runs[0].style,horizontalScalePct:106};
  if(!refineCustom || keys.length!==5)return;
  for(const {p} of bullets) {
    if(walkBlocks(part.blocks.slice(0,seams[0])).some(b=>b.kind==="paragraph"&&b.listGroupId===p.listGroupId))return;
  }
  const proof=(p:Paragraph)=>{
    const a=observed.get(p.id),n=physical.fields.get(p.id);
    return a&&n?[{p,sample:{text:a.text,lines:a.lines,xPt:a.xPt,residualPt:
      n.baseline/20-(p.runs[0].style.baselineLiftHalfPt??0)/2-a.baselinePt}}]:[];
  };
  applyLedgerCustomContinuationTail(all.filter(p=>/^cv\.entry\.(?:sprachen|referenzen|custom):/.test(p.id))
    .flatMap(proof),bullets.flatMap(({p})=>proof(p)),twips(part.page.margins.left)/20);

}

/** Only the owned opening contact lane below a right-hand stock portrait. */
export function projectNeonOpeningContactInk(part: DocumentPart, flow: Flow) {
  if (part.id !== "cv" || part.layout.mode !== "sidebar" || part.layout.side !== "right" ||
      flow.pages !== 2 || flow.freeReference || flow.measuredBaselinesByPage?.length !== 2) return;
  const seams = part.blocks.flatMap((b,i) => b.kind==="page-break" && b.id==="cv.sidebar.page-break" &&
    b.pageBreakBefore ? [i] : []);
  if (seams.length !== 1 || seams[0] < 2 || flow.measuredBaselinesByPage[1].some(f=>/^cv\.person\./.test(f.id))) return;
  const before = part.blocks.slice(0,seams[0]);
  const portrait = before.find(b=>b.kind==="image" && b.id==="cv.person.photo");
  const opening = before.find(b=>b.kind==="table" && b.id==="cv.sidebar");
  if (portrait?.kind!=="image" || portrait.placement!=="free" ||
      (portrait.xMm??0)<=part.page.widthMm/2 || (portrait.yMm??0)<40 ||
      opening?.kind!=="table" || opening.rows.length!==1 || opening.rows[0].cells.length!==3) return;
  const side = opening.rows[0].cells[2];
  const sideStory = side.length===1 && side[0].kind==="table" && side[0].id==="cv.sidebar.side-story" ? side[0] : undefined;
  const sideRows = sideStory?.rows[0]?.cells[0];
  const contact = sideRows?.length===1 && sideRows[0].kind==="section" ? sideRows[0] : undefined;
  if (sideStory?.rows.length!==1 || sideStory.rows[0].cells.length!==1 || contact?.id!=="cv.section.person" ||
      contact.blocks.length!==5 || contact.heading?.id!=="cv.section.person.heading" ||
      walkBlocks(part.blocks.slice(seams[0]+1)).some(b=>/^cv\.person\./.test(b.id))) return;
  const fields = flow.measuredBaselinesByPage[0];
  const source = new Map(fields.map(f=>[f.id,f]));
  if (source.size!==fields.length) return;
  const native = measureNativeFlow({ ...part, blocks:before },source,true);
  if (!native) return;
  const matches = contact.blocks.flatMap(row=>{
    if (row.kind!=="paragraph") return [];
    const authored = source.get(row.id), physical = native.fields.get(row.id);
    if (!authored || physical?.row!==row || !physical.laneWidthMm ||
        physical.laneWidthMm<46 || physical.laneWidthMm>49 || authored.xPt===undefined ||
        authored.firstWidthPt===undefined) return [];
    return [{row,source:{text:authored.text,lines:authored.lines,xPt:authored.xPt,
      widthPt:authored.firstWidthPt,residualPt:physical.baseline/TWIPS_PER_POINT-authored.baselinePt}}];
  });
  applyNeonContactInk(matches);
}

/** The first two editable paired rows, never the heading or date row. */
export function projectClassicPairedContactInk(part: DocumentPart, flow: Flow, template: string) {
  if (template!=="serioes" && template!=="modern" && template!=="ledger" &&
      template!=="gallery" && template!=="citrus") return;
  const twoPage = template==="gallery" || template==="citrus";
  if (part.id!=="cv" || part.layout.mode!=="classic" || flow.pages!==(twoPage?2:1) || flow.freeReference) return;
  const cuts=part.blocks.flatMap((b,index)=>b.kind==="page-break"?[index]:[]);
  if (cuts.length!==(twoPage?1:0)) return;
  const visible = twoPage ? flow.measuredBaselinesByPage?.[0] : flow.measuredBaselines;
  if (!visible?.length) return;
  const opening = twoPage ? part.blocks.slice(0,cuts[0]) : part.blocks;
  if (twoPage && (part.blocks[cuts[0]].id!=="cv.classic.page.2" ||
      flow.measuredBaselinesByPage?.length!==2 ||
      walkBlocks(opening).some(b=>b.kind==="image" || b.kind==="paragraph-frame"))) return;
  const group=opening.find(b=>b.id==="cv.section.person");
  const grid=group?.kind==="section" && group.width==="full" && group.blocks.length===1 ? group.blocks[0] : undefined;
  if (grid?.kind!=="table" || grid.id!=="cv.person.contact" || grid.position || grid.bodyBoundary ||
      grid.rows.length!==3 || grid.rows.slice(0,2).some(r=>r.cells.length!==2 || r.cellRowSpans ||
        r.spanContactColumns || r.cells.some(cell=>cell.length!==1))) return;
  const a=new Map(visible.map(x=>[x.id,x]));
  if (a.size!==visible.length) return;
  const native=measureNativeFlow(twoPage?{...part,blocks:opening}:part,a,twoPage);
  if (!native) return;
  const physical=grid.rows.slice(0,2).flatMap(r=>r.cells.map(c=>c[0]));
  const rows=physical.flatMap(row=>{
    if (row.kind!=="paragraph") return [];
    const f=a.get(row.id), p=native.fields.get(row.id);
    if (!f || p?.row!==row || f.xPt===undefined || f.firstWidthPt===undefined) return [];
    return [{row,sample:{text:f.text,lines:f.lines,residualPt:p.baseline/TWIPS_PER_POINT-f.baselinePt,
      xPt:f.xPt,widthPt:f.firstWidthPt}}];
  });
  applyPairedContactInk(rows,template);
}

/** Correct the position of owned straight rubric rules on matched stock pages.
 * The adjustment is paint-only; table/cell geometry and text remain untouched. */
export function projectStockOpeningRulePaint(part: DocumentPart, flow: Flow, template: string) {
  if (part.id!=="cv" || part.layout.mode!=="classic" || flow.pages!==1 || flow.freeReference ||
      !flow.measuredBaselines?.length || !flow.measuredRuleGeometry) return;
  const thin=template==="human";
  const wide=template==="edge" || template==="horizon" || template==="violetPulse";
  const medium=template==="gallery";
  if (!thin && !wide && !medium) return;
  const ordered=["schule","erfahrung","sprachen","hobbys","staerken","referenzen"]
    .map(x=>"cv.section."+x+".heading");
  const a=new Map(flow.measuredBaselines.map(f=>[f.id,f]));
  const measured=flow.measuredRuleGeometry;
  if (a.size!==flow.measuredBaselines.length || Object.keys(measured).length!==ordered.length) return;
  const n=measureNativeFlow(part,a);
  if (!n) return;
  const w=thin?170:wide?176:154;
  const h=thin?.306:.616;
  const alpha=template==="horizon"?.82:.72;
  const sourceRows=ordered.map(id=>{
    const sample=measured[id],native=n.fields.get(id),row=native?.row,s=row?.flowSurface;
    // Some stock headings use the capsule renderer with its fill set to
    // exactly zero and its outline absent. In that case the only painted
    // pixels are still from the rule; preserve the original surface kind.
    const onlyRule = s?.variant==="rule" ||
      (s?.variant===undefined && s?.fillOpacity===0 && !s.gradientFill && s.outlineMm===0);
    if (!sample?.surface.rule || !Number.isFinite(sample.centrePt) || !native || !row ||
        !s?.rule || !onlyRule || s.paddingYMm || s.paddingXMm || s.outlineMm ||
        row.runs.length!==1 || row.leadingRule || row.bottomRule || row.measuredInlineRule ||
        s.rule.opticalOffsetMm!==undefined || s.rule.color!==sample.surface.rule.color ||
        normalize(sample.text)!==normalize(row.runs[0].text) ||
        a.get(id)?.lines!==1 || Math.abs(s.rowWidthMm-w)>.7 ||
        Math.abs(s.rowWidthMm-sample.surface.rowWidthMm)>1.1 ||
        Math.abs(s.rule.heightMm-sample.surface.rule.heightMm)>.04 || Math.abs(s.rule.heightMm-h)>.03 ||
        Math.abs(s.rule.opacity-alpha)>.001 || Math.abs(s.rule.opacity-sample.surface.rule.opacity)>.001) return;
    const nominal=native.lineTop/TWIPS_PER_POINT+(s.heightMm/2)*72/25.4;
    return {row,s,rule:s.rule,residual:sample.centrePt!-nominal};
  });
  if (sourceRows.some(x=>!x)) return;
  const supported=sourceRows.filter(x=>x!==undefined);
  const residuals=supported.map(x=>x.residual);
  const keepFirst=template==="edge" || template==="violetPulse";
  if (thin ? !(residuals[0]>=.15 && residuals[0]<=.65 &&
          residuals[1]>=1.2 && residuals[1]<=1.78 &&
          residuals.slice(2).every((r,i)=>r>=2.08 && r<=4.15 && (i===0||r>=residuals[i+1]-.12)))
    : residuals.some((v,i)=>keepFirst && i===0 ? v<-.6 || v>-.2 : v<.58 || v>1.05)) return;
  for (const [i,{row,s,rule,residual}] of supported.entries()) {
    if (i===0 && (thin || keepFirst)) continue;
    const shift=thin && residual>=2.08 ? .75 : .375; // Six or three pixels at 8 px/mm.
    if (shift>(s.heightMm-rule.heightMm)/2) continue;
    row.flowSurface={...s,rule:{...rule,opticalOffsetMm:shift,opacity:rule.opacity*(wide?.9:1)}};
  }
}

/** Recheck the short line-relative Word rectangles after all reading flow edits. */
export function projectFinalBriefInlineRuleFit(part: DocumentPart, flow: Flow) {
  if (part.id!=="cv" || part.layout.mode!=="classic" || flow.pages!==1 ||
      flow.freeReference || flow.briefMasonryInk?.length!==7 ||
      !flow.measuredBaselines?.length || !part.blocks.some(b=>b.kind==="group" &&
        b.id.startsWith("cv.reading-columns:"))) return;
  const drawn=flow.briefMasonryInk.filter(f=>f.rule);
  const ids=["schule","erfahrung","sprachen","hobbys","staerken","referenzen"]
    .map(x=>"cv.section."+x+".heading");
  if (drawn.length!==ids.length || !ids.every(id=>drawn.some(r=>r.id===id)))return;
  const authored=new Map(flow.measuredBaselines.map(f=>[f.id,f]));
  if(authored.size!==flow.measuredBaselines.length)return;
  const native=measureNativeFlow(part,authored,true);
  if(!native)return;
  const edits:{p:Paragraph;rule:NonNullable<Paragraph["measuredInlineRule"]>;delta:number}[]=[];
  for(const f of drawn) {
    const p=native.fields.get(f.id),a=authored.get(f.id),rule=p?.row.measuredInlineRule,s=f.rule;
    if(!p||!a||!rule||!s||!Number.isFinite(f.ruleCentrePt)||a.lines!==1||
       p.row.role!=="heading"||p.row.align!=="left"||p.row.list||p.row.flowSurface||
       p.row.runs.length!==1 || normalize(f.text)!==normalize(p.row.runs[0].text) ||
       Math.abs(rule.opacity-.72)>.002 || rule.color!=="1F2937" || briefNativeRuleDiffersFromSource(rule,s))return;
    // The one-line stock Brief headings are rendered with a paragraph-relative
    // drawing origin. In pinned Writer this origin sits about 3.4 pt above the
    // measured editable line box for these headings (including both font arms).
    const paragraphAnchorTopPt=p.lineTop/TWIPS_PER_POINT-3.4;
    const predicted=paragraphAnchorTopPt+(rule.yMm+rule.heightMm/2)*72/25.4;
    edits.push({p:p.row,rule,delta:f.ruleCentrePt!-predicted});
  }
  const residuals=edits.map(e=>e.delta).sort((a,b)=>a-b);
  const mid=(residuals[2]+residuals[3])/2;
  const dense=residuals.every(x=>x>=2.3&&x<=5.25) && mid>=3.2&&mid<=4.4&&residuals[5]-residuals[0]<=2.7;
  // Auto-packed short sections can have a further stock tail drift while
  // leaving the authored and editable body geometry intact. Require two
  // matching inner-lane residuals and two matching lower residuals, not
  // relaxed bounds on unrelated paragraphs.
  const autoTail=import.meta.env.VITE_CV_FLOW_BRIEF_AUTO_RULE_LAB==="1" &&
    residuals[0]>=3.65 && residuals[1]<=3.95 &&
    residuals[2]>=4.3 && residuals[3]<=4.65 && residuals[3]-residuals[2]<.10 &&
    residuals[4]>=5.25 && residuals[5]<=5.6 && residuals[5]-residuals[4]<.12 &&
    edits.filter(e=>e.rule.masonryTrackWidthMm===82).length===3 &&
    edits.every(e=>e.rule.masonryTrackWidthMm===82||e.rule.masonryTrackWidthMm===170);
  if(!dense&&!autoTail)return;
  const shift=3.5*25.4/72;
  if(edits.some(({rule:r})=>r.yMm+shift+r.heightMm>8))return;
  for(const {p,rule} of edits)p.measuredInlineRule={...rule,yMm:rule.yMm+shift};
}
function briefNativeRuleDiffersFromSource(r:NonNullable<Paragraph["measuredInlineRule"]>,
  source:{xMm:number;yMm:number;widthMm:number;heightMm:number;color:string;opacity:number}) {
  return r.stockLedgerSideBar===true || r.masonryTrackWidthMm===undefined || r.widthMm<28.5 ||
    Math.abs(r.yMm*72/25.4-5.38)>.09 || Math.abs(r.yMm-source.yMm)>.07 ||
    Math.abs(r.heightMm-source.heightMm)>.04 || Math.abs(r.opacity-source.opacity)>.002 ||
    r.color!==source.color || r.xMm-source.xMm<-.1 || r.xMm-source.xMm>3.2 ||
    Math.abs((r.xMm+r.widthMm)-(source.xMm+source.widthMm))>1.4;
}

/** The stock Edel Dark browser puts its thin decorative rails beside
 * each heading. Keep the native paragraph's old 50-twip border reserve
 * when replacing the rule, so that no editable line has to move. */
export function projectFinalEdelDarkInlineRails(part: DocumentPart, flow: Flow) {
  const proof=flow.measuredBaselines;
  const geometry=flow.measuredRuleGeometry;
  if (part.id!=="cv" || part.layout.mode!=="classic" || flow.pages!==1 || flow.freeReference ||
    !proof?.length || !geometry || Object.keys(geometry).length<5 ||
    part.blocks.some(b=>b.kind==="group" && b.id.startsWith("cv.reading-columns:"))) return;
  const authored=new Map(proof.map(f=>[f.id,f]));
  if(authored.size!==proof.length)return;
  const native=measureNativeFlow(part,authored,true);
  if(!native)return;
  const width=part.page.widthMm-part.page.margins.left-part.page.margins.right;
  if (width<171.8||width>172.2)return;
  const labels={schule:"Schulbildung",erfahrung:"Praktika & Schnuppertage",sprachen:"Sprachen",
    hobbys:"Hobbys & Interessen",staerken:"Stärken",referenzen:"Referenzen"};
  const edits:{p:Paragraph;after:number;old:string;surface:NonNullable<Paragraph["measuredInlineRule"]>}[]=[];
  for (const [key,label] of Object.entries(labels)){
    const id="cv.section."+key+".heading",f=authored.get(id),n=native.fields.get(id),sample=geometry[id];
    const p=n?.row, s=sample?.surface, a=s?.rule;
    // An omitted references section must not block the five actually
    // present headings. A partially measured or renamed one still does.
    if(key==="referenzen" && !f && !n && !sample && Object.keys(geometry).length===5 &&
       import.meta.env.VITE_CV_FLOW_EDEL_OPTIONAL_INLINE_RAILS_LAB==="1" &&
       !walkBlocks(part.blocks).some(b=>b.id===id || b.id==="cv.section.referenzen")) continue;
    if(!f||!n||!p||!s||!a||!sample||f.lines!==1||!Number.isFinite(sample.centrePt)||
       normalize(f.text)!==normalize(label)||normalize(sample.text)!==normalize(label)||
       p.role!=="heading"||p.align!=="left"||p.list||p.runs.length!==1||p.ruleColor!=="5E656F"||
       p.leadingRule||p.bottomRule||p.flowSurface||p.measuredInlineRule||p.indentMm||p.rightIndentMm||
       twips(p.afterMm)!==0 || Math.abs((n.laneWidthMm??0)-width)>.2||Math.abs(s.rowWidthMm-width)>.3||
       Math.abs(a.heightMm-.2975)>.014||a.color!=="1F2937"||Math.abs(a.opacity-.72)>.005||
       Math.round((p.exactLineHeightPt??0)*20)!==237)return;
    const run=p.runs[0],style=run.style;
    if(normalize(run.text)!==normalize(label)||!style.bold||style.italic||style.allCaps||style.trackingPt||
       style.horizontalScalePct||Math.abs(style.sizePt-10.5)>.02)return;
    const advances=cvPinnedBoldWordAdvance(run.text,4);
    if(!advances || !Number.isFinite(s.widthMm+a.gapMm))return;
    const xWanted=s.widthMm+a.gapMm;
    const x=Math.max(xWanted,Math.max(...advances.map(u=>u.full))*10.5*25.4/72+.24);
    const rel=sample.centrePt!-n.lineTop/20;
    const before=n.originalBefore/20;
    // In this stock flow the two concluding headings follow a paragraph
    // with a collapsed list after-gap; only the owned leading part moves
    // the drawing origin. Earlier headings follow the contact/table flow.
    const ownedLead=(key==="staerken"||key==="referenzen")?Math.min(before,2.45):before;
    const y=(rel+ownedLead+.05)*25.4/72-a.heightMm/2;
    if(x<16||x-xWanted>.7||width-x<105||rel<6.25||rel>6.60||before<1||before>4.5||
       y<2.4||y>3.3)return;
    const ink=[0,2,4].map(at=>Math.round(parseInt(a.color.slice(at,at+2),16)*a.opacity+255*(1-a.opacity))
      .toString(16).padStart(2,"0")).join("").toUpperCase();
    edits.push({p,after:p.afterMm,old:p.ruleColor,surface:{xMm:x,yMm:y,widthMm:width-x,
      heightMm:a.heightMm,color:ink,opacity:1,stockEdelDark:true}});
  }
  for(const {p,surface} of edits){p.afterMm+=asMm(50);delete p.ruleColor;p.measuredInlineRule=surface;}
  const checked=measureNativeFlow(part,authored,true);
  if(!checked||Math.abs(checked.bottom-native.bottom)>1||[...native.fields].some(([id,v])=>
      Math.abs((checked.fields.get(id)?.baseline??Infinity)-v.baseline)>1))
    for(const {p,after,old} of edits){p.afterMm=after;p.ruleColor=old;delete p.measuredInlineRule;}
}

/** Final optical fit for the stock Brief rules on a classic full-width
 * page. Only existing non-wrapping Word decoration follows the browser. */
export function projectFinalBriefFlatInlineRules(part: DocumentPart, flow: Flow){
  const proof=flow.measuredBaselines, geometry=flow.measuredRuleGeometry;
  if(part.id!=="cv"||part.layout.mode!=="classic"||flow.pages!==1||flow.freeReference||
    flow.briefMasonryInk||!proof?.length||!geometry||
    part.blocks.some(b=>b.kind==="group"&&b.id.startsWith("cv.reading-columns:"))) return;
  const width=part.page.widthMm-part.page.margins.left-part.page.margins.right;
  const authored=new Map(proof.map(f=>[f.id,f]));
  if(Math.abs(width-170)>.15||authored.size!==proof.length)return;
  const native=measureNativeFlow(part,authored,true);
  if(!native)return;
  const labels={schule:"Schulbildung",erfahrung:"Praktika & Schnuppertage",
    sprachen:"Sprachen",hobbys:"Hobbys & Interessen",staerken:"Stärken",referenzen:"Referenzen"};
  const edits:{row:Paragraph;rule:NonNullable<Paragraph["measuredInlineRule"]>}[]=[];
  for(const [key,label] of Object.entries(labels)){
    const id="cv.section."+key+".heading", a=authored.get(id), n=native.fields.get(id), m=geometry[id];
    const row=n?.row,r=row?.measuredInlineRule,g=m?.surface.rule;
    if(key==="referenzen"&&!a&&!n&&!m&&Object.keys(geometry).length===5&&
       !walkBlocks(part.blocks).some(b=>b.id===id||b.id==="cv.section.referenzen"))continue;
    if(!a||!n||!m||!r||!g||!row||!Number.isFinite(m.centrePt)||
       a.lines!==1||normalize(a.text)!==normalize(label)||normalize(m.text)!==normalize(label)||
       row.role!=="heading"||row.align!=="left"||row.list||row.ruleColor||row.leadingRule||row.bottomRule||
       row.flowSurface||row.indentMm||row.rightIndentMm||!row.runs[0]?.style.allCaps||row.runs.length!==1||
       Math.round((row.exactLineHeightPt??0)*20)!==234||
       Math.abs((n.laneWidthMm??0)-width)>.15||Math.abs(m.surface.rowWidthMm-width)>.15||
       r.masonryTrackWidthMm!==undefined||r.stockLedgerSideBar||r.stockEdelDark||
       r.color!=="1F2937"||g.color!==r.color||Math.abs(r.opacity-.72)>.002||Math.abs(r.opacity-g.opacity)>.002||
       Math.abs(r.heightMm-.3347)>.028||Math.abs(g.heightMm-r.heightMm)>.028||
       r.widthMm<100||Math.abs(r.xMm+r.widthMm-width)>.08)return;
    const delta=m.centrePt!-n.lineTop/20;
    const currentY=key==="schule"?1.7475:2.02;
    if(Math.abs(r.yMm-currentY)>(key==="schule"?.014:.045)||
       (key==="schule"?delta<5.39||delta>5.49:delta<6.08||delta>6.29)) return;
    edits.push({row,rule:r});
  }
  if(edits.length!==Object.keys(geometry).length)return;
  const lift=1.75*25.4/72;
  for(const {row,rule} of edits)row.measuredInlineRule={...rule,yMm:rule.yMm+lift};
}

/** Keep the measured capsule where it is. Only the side rule is calibrated
 * to the separately measured browser line as this stock flow settles. */
export function projectFinalVerlaufThreeRulePhase(part: DocumentPart, flow: Flow) {
  const proof=flow.measuredBaselines, geometry=flow.measuredRuleGeometry;
  if (part.id!=="cv" || part.layout.mode!=="classic" || flow.pages!==1 || flow.freeReference ||
    !proof?.length || !geometry || part.blocks.some(b=>b.kind==="group" && b.id.startsWith("cv.reading-columns:"))) return;
  const ids=["schule","erfahrung","sprachen","hobbys","staerken","referenzen"]
    .map(s=>"cv.section."+s+".heading");
  const authored=new Map(proof.map(a=>[a.id,a]));
  if(authored.size!==proof.length)return;
  const native=measureNativeFlow(part,authored,true);
  if(!native)return;
  const edits:{row:Paragraph; s:NonNullable<Paragraph["flowSurface"]>; shift:number}[]=[];
  for(const [index,id] of ids.entries()){
    const f=authored.get(id),n=native.fields.get(id),m=geometry[id];
    if(index===5&&!f&&!n&&!m&&Object.keys(geometry).length===5&&
       !walkBlocks(part.blocks).some(b=>b.id===id||b.id==="cv.section.referenzen"))continue;
    const row=n?.row,s=row?.flowSurface,r=s?.rule,w=m?.surface.rule;
    if(!f||!n||!m||!s||!r||!w||!row||!Number.isFinite(m.centrePt)||f.lines!==1||
       row.role!=="heading"||row.align!=="left"||row.list||row.runs.length!==1||!row.runs[0]?.style.allCaps||
       normalize(f.text)!==normalize(m.text)||normalize(m.text)!==normalize(row.runs[0].text)||
       row.leadingRule||row.bottomRule||row.ruleColor||row.measuredInlineRule||s.variant!==undefined||
       s.gradientFill||Math.abs(s.paddingXMm-2.4)>.03||s.paddingYMm||s.outlineMm||
       Math.abs((s.fillOpacity??-1)-.09)>.012||
       Math.abs(s.rowWidthMm-176)>.15||Math.abs(m.surface.rowWidthMm-s.rowWidthMm)>.15||
       Math.abs(s.heightMm-3.96)>.14||Math.abs(m.surface.heightMm-s.heightMm)>.14||
       Math.abs(w.heightMm-.616)>.026||Math.abs(r.heightMm-w.heightMm)>.042||
       Math.abs(r.opacity-.72)>.002||Math.abs(w.opacity-r.opacity)>.002||r.color!=="1F2937"||w.color!==r.color||
       r.opticalOffsetMm!==undefined||Math.abs(s.widthMm+r.gapMm-m.surface.widthMm-w.gapMm)>7) return;
    const delta=m.centrePt!-(n.lineTop/20+s.heightMm*36/25.4);
    const ok=index===0?delta>=-1.36&&delta<=-.87:index===1?delta>=-1.85&&delta<=-1.36:
      delta>=.75&&delta<=1.30;
    const shift=(index===0?-2:index===1?-4:3)/8;
    if(!ok||Math.abs(shift)>(s.heightMm-r.heightMm)/2)return;
    edits.push({row,s,shift});
  }
  if(edits.length!==Object.keys(geometry).length)return;
  for(const {row,s,shift} of edits)
    row.flowSurface={...s,rule:{...s.rule!,opticalOffsetMm:shift,opacity:s.rule!.opacity*.94}};
}


/** Adjust the already measured language and reference ink, never row geometry. */
export function projectStockIdentityAdvance(part: DocumentPart, flow: Flow, template: string) {
  if (part.id!=="cv" || part.layout.mode!=="classic" || flow.pages!==1 ||
      flow.freeReference || !flow.measuredBaselines?.length ||
      !["klassisch","blockig","edge","prism","edelDark","modern"].includes(template) ||
      part.blocks.some(b=>b.kind==="page-break")) return;
  const fields=flow.measuredBaselines;
  const observed=new Map(fields.map(e=>[e.id,e]));
  if (observed.size!==fields.length) return;
  const native=measureNativeFlow(part,observed,true);
  if (!native) return;
  const edits=fields.flatMap(f=>{
    const row=native.fields.get(f.id);
    if (!row || !stockIdentityRole.test(f.id)) return [];
    const percent=planStockIdentityAdvance(row.row,{...f,laneWidthMm:row.laneWidthMm});
    return percent===undefined?[]:[{row:row.row,percent}];
  });
  if (edits.length<3 || edits.filter(({row})=>row.id.startsWith("cv.entry.sprachen:")).length<2) return;
  for (const {row,percent} of edits) row.runs[0].style={...row.runs[0].style,horizontalScalePct:percent};
}

/** For the reviewed compact two-page cohort, use one native line height
 * for repeated rubric styles. A font substitution may otherwise inflate the
 * two opening headings, shifting all following timed rows but not page 2. */
export function stabilizeTwoPageOpeningRubricPitch(
  part: DocumentPart,
  flow: Flow,
  profile: "standard" | "stock-large" = "standard",
) {
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.pages !== 2 ||
      flow.freeReference || flow.measuredBaselinesByPage?.length !== 2) return;
  const seam = part.blocks.findIndex(block => block.kind === "page-break");
  if (seam < 0 || part.blocks.slice(seam + 1).some(block => block.kind === "page-break")) return;
  const open = walkBlocks(part.blocks.slice(0, seam));
  const cont = walkBlocks(part.blocks.slice(seam + 1));
  const ids = ["cv.section.schule.heading", "cv.section.erfahrung.heading"];
  const first = ids.map(id => open.find((block): block is Paragraph => block.kind === "paragraph" && block.id === id));
  const following = cont.filter((block): block is Paragraph => block.kind === "paragraph" &&
    /^cv\.section\..+\.heading$/.test(block.id) && block.flowSurface?.rule !== undefined);
  if (following.length < 2 || first.some(row => !row)) return;
  const glyph = (row: Paragraph) => row.runs.length === 1 ? row.runs[0].style : undefined;
  const continuationPitch = following[0].exactLineHeightPt;
  const large = profile === "stock-large";
  const expectedPitch = large ? 12.2 : 11.05;
  const expectedMinimum = large ? 11.2 : 10.1;
  const expectedFontPt = large ? 10.5 : 9.5;
  if (continuationPitch === undefined || Math.abs(continuationPitch - expectedPitch) > .04) return;
  for (const row of first) {
    if (!row?.flowSurface?.rule || row.exactLineHeightPt !== undefined || row.list ||
        row.minimumLineHeightPt === undefined || Math.abs(row.minimumLineHeightPt - expectedMinimum) > .09)
      return;
    const want = (flow.measuredBaselinesByPage[0] ?? []).find(field => field.id === row.id);
    const text = row.runs[0]?.text;
    const style = glyph(row);
    if (!want || want.lines !== 1 || !text || normalize(want.text) !== normalize(text) ||
        !style?.bold || Math.abs(style.sizePt - expectedFontPt) > .26 ||
        !following.every(next => {
          const comparison = glyph(next);
          return next.exactLineHeightPt === continuationPitch && comparison?.bold &&
            comparison.font === style.font && Math.abs(comparison.sizePt - style.sizePt) < .01;
        })) return;
  }
  // The larger stock headings need a quarter point of breathing room to
  // preserve their painted Web baseline. The two native fonts must not
  // choose different initial row heights from their glyph metrics.
  const chosen = continuationPitch + (large ? .25 : 0);
  for (const row of first) row!.exactLineHeightPt = chosen;
}

/** When the authored first sheet is fully measured but emitted with
 * low emergency spacing, restore only the demonstrated repeated pitch
 * between native single-line date rows. Leave the final row and page cut alone. */
export function projectDenseSingleLineOpeningCadence(part: DocumentPart, flow: Flow) {
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.pages !== 2 ||
      flow.freeReference || !flow.tightPages?.includes(1) ||
      flow.measuredBaselinesByPage?.length !== 2 || part.page.heightMm !== 297) return;
  const seam = part.blocks.findIndex(block => block.kind === "page-break");
  if (seam < 0 || part.blocks.slice(seam + 1).some(block => block.kind === "page-break")) return;
  const first = part.blocks.slice(0, seam);
  const section = first.find(block => block.id === "cv.section.erfahrung");
  if (section?.kind !== "section" || section.width !== "full" ||
      section.blocks.length < 10 || section.blocks.length > 14 ||
      first.some(block => block.kind === "image" || (block.kind === "section" &&
        !["cv.section.person","cv.section.schule",section.id].includes(block.id)))) return;
  const ink = flow.pageInkBottomMm?.[0];
  if (ink === undefined || !Number.isFinite(ink) || ink < 268 || ink > part.page.heightMm - 4) return;
  const byPage = flow.measuredBaselinesByPage[0];
  if (!byPage?.length) return;
  const observed = new Map(byPage.map(row => [row.id, row]));
  if (observed.size !== byPage.length) return;
  const shadow = { ...part, blocks: first };
  const native = measureNativeFlow(shadow, observed);
  if (!native) return;
  const matched: { head: string; tail: Paragraph; after: number; emitted: number; desired: number }[] = [];
  for (const entry of section.blocks) {
    const rail = entry.kind === "entry" && entry.blocks.length === 1 ? entry.blocks[0] : undefined;
    if (rail?.kind !== "table" || rail.id !== entry.id + ".dateRail" || rail.position ||
        rail.compactReadingBoundaries !== "one-twip" || rail.rows.length !== 1 || rail.bodyBoundary ||
        rail.rows[0].cellDecorations || rail.rows[0].cellRowSpans || rail.rows[0].cells.length !== 2) return;
    const [lead,body] = rail.rows[0].cells;
    if (lead.length !== 1 || body.length !== 3) return;
    const fields = [...lead,...body];
    const roles = ["date","title","place","description"];
    for (const [i,field] of fields.entries()) {
      const sample = observed.get(field.id);
      if (field.kind !== "paragraph" || field.id !== entry.id+"."+roles[i] ||
          !sample || sample.lines !== 1 || !Number.isFinite(sample.baselinePt) ||
          field.runs.length !== 1 || normalize(field.runs[0].text) !== normalize(sample.text) ||
          /[\r\n]/.test(field.runs[0].text) || field.list || field.flowSurface ||
          !field.exactLineHeightPt) return;
    }
    const [head,,tail] = body;
    const emitted = native.fields.get(head.id);
    if (!emitted || tail.kind !== "paragraph" || Math.abs(twips(tail.afterMm)-1) > 1) return;
    matched.push({ head: head.id, tail, after: tail.afterMm, emitted: emitted.baseline,
      desired: observed.get(head.id)!.baselinePt * TWIPS_PER_POINT });
  }
  const errors = matched.slice(0,-1).map((row,i) =>
     Math.round((matched[i+1].desired-row.desired)-(matched[i+1].emitted-row.emitted)));
  const low = Math.min(...errors), high = Math.max(...errors);
  if (low < 24 || high > 36 || high-low > 4) return;
  const amount = asMm(Math.min(31,Math.round((low+high)/2)));
  const interiorLimit = twips(part.page.heightMm - Math.min(part.page.margins.bottom, 4));
  const last = matched.at(-1)!;
  for (const row of matched.slice(0,-1)) row.tail.afterMm = row.after + amount;
  const next = measureNativeFlow(shadow, observed);
  const ending = next?.fields.get(last.head)?.baseline;
  if (!next || ending === undefined || next.bottom > interiorLimit ||
      Math.abs(last.emitted-last.desired)-Math.abs(ending-last.desired)<7*TWIPS_PER_POINT)
    for (const row of matched.slice(0,-1)) row.tail.afterMm = row.after;
}

/** Match the already-authored two-page grid without a new table column.
 * Both pinned faces must fit the existing label cell: an isolated colon
 * otherwise creates a real extra line and displaces the full first sheet. */
export function stabilizeTwoPageDateLabel(part: DocumentPart, flow: Flow) {
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.pages !== 2 ||
      flow.freeReference || flow.measuredBaselinesByPage?.length !== 2) return;
  const section = part.blocks.find(block => block.id === "cv.section.person");
  const table = section?.kind === "section" && section.width === "full" &&
    section.blocks.length === 1 ? section.blocks[0] : undefined;
  if (table?.kind !== "table" || table.id !== "cv.person.contact" || !table.widthMm ||
      table.widths.length !== 2 || table.rows.length !== 3 || table.position ||
      table.bodyBoundary || table.decoration?.borderWidthMm ||
      table.rows.some(row => row.cells.length !== 2 || row.cellDecorations ||
        row.cellRowSpans || row.spanContactColumns)) return;
  const [left, right] = table.rows[2].cells;
  if (left.length !== 1 || right.length !== 1) return;
  const [label] = left, [value] = right;
  if (label.kind !== "paragraph" || value.kind !== "paragraph" ||
      label.id !== "cv.person.geburtsdatum.label" || value.id !== "cv.person.geburtsdatum" ||
      label.exactLineHeightPt !== undefined || label.minimumLineHeightPt === undefined ||
      value.exactLineHeightPt === undefined ||
      Math.abs(Math.round(label.minimumLineHeightPt*20)-Math.round(value.exactLineHeightPt*20))>1 ||
      label.beforeMm !== value.beforeMm || label.afterMm !== value.afterMm ||
      [label,value].some(row => row.runs.length !== 1 || row.list || row.flowSurface ||
        row.indentMm || row.rightIndentMm || row.runs[0].style.horizontalScalePct ||
        row.runs[0].style.trackingPt || row.runs[0].style.bold || row.runs[0].style.italic))
    return;
  // The label is a field caption, not a standalone editable source value.
  // In the Web DOM only the value is tagged for the ordinary baseline scan.
  const authoredLabel = flow.classicMeasuredContactTrack?.fields[label.id]?.text;
  const source = flow.measuredBaselinesByPage[0].find(field => field.id === value.id);
  const text = label.runs[0].text;
  if (text !== "Geburtsdatum:" || (authoredLabel !== undefined && authoredLabel !== text) ||
      !source || source.lines !== 1 || normalize(source.text) !== normalize(value.runs[0].text)) return;
  const native = cvPinnedRegularWordAdvance(text);
  const pointSize = Math.round(label.runs[0].style.sizePt*2)/2;
  if (!native || pointSize<9.5 || pointSize>11.5) return;
  const [track] = tableColumnWidths(table,table.widthMm);
  const padding = table.decoration?.paddingXMm ?? 2;
  const capacity = (track - 2 * padding) * 72 / 25.4;
  const need = Math.max(...native.map(face=>face.full))*pointSize;
  const pct = Math.floor((capacity - .8)*100/need);
  if (!Number.isFinite(pct) || pct < 91 || pct > 98 || capacity < 66 || capacity > 80) return;
  label.runs[0].style = {...label.runs[0].style, horizontalScalePct: Math.min(96,pct)};
  label.exactLineHeightPt = value.exactLineHeightPt;
  delete label.minimumLineHeightPt;
  return true as const;
}

/** Mono Luxe authored name uses the full masthead font while the native
 * compact story retains a smaller glyph size. Increase glyph size only;
 * the fixed line box and the dates on both sheets remain unchanged. */
export function alignTwoPageMonoName(part:DocumentPart, flow:Flow) {
  if(part.id!=="cv" || part.layout.mode!=="classic" || flow.pages!==2 ||
     flow.freeReference || flow.measuredBaselinesByPage?.length!==2)return;
  const p=part.blocks.find(b=>b.id==="cv.person.name");
  const proof=flow.measuredBaselinesByPage[0].find(b=>b.id==="cv.person.name");
  if(p?.kind!=="paragraph" || p.role!=="heading" || p.runs.length!==3 ||
     !p.exactLineHeightPt || p.exactLineHeightPt<31 || p.exactLineHeightPt>32.2 ||
     p.flowSurface || p.list || !proof || proof.lines!==1 || !Number.isFinite(proof.sizePt) ||
     !Number.isFinite(proof.firstWidthPt)||proof.firstWidthPt!<115||proof.firstWidthPt!>185||
     p.runs.some(r=>r.style.sizePt!==24 || !r.style.bold || r.style.italic ||
       r.style.horizontalScalePct || r.style.baselineLiftHalfPt))return;
  const text=p.runs.map(r=>r.text).join("");
  if(normalize(text)!==normalize(proof.text)||text.length<8||text.length>20||
     proof.sizePt!<31.5||proof.sizePt!>33)return;
  const advances=cvPinnedBoldWordAdvance(text);
  if(!advances || advances.some(face=>face.full*27>proof.firstWidthPt!+35))return;
  for(const r of p.runs)r.style={...r.style,sizePt:27};
}

/** In the compact stock dated grid a bounded under-estimate is repeated at
 * each fully measured native row. Borrow no space from the next sheet. */
export function restoreTwoPageShortDatedPitch(part: DocumentPart, flow: Flow, allowShorter = false) {
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.pages !== 2 ||
      flow.freeReference || flow.measuredBaselinesByPage?.length !== 2) return;
  const seam = part.blocks.findIndex(block => block.kind === "page-break");
  if (seam < 0 || part.blocks.slice(seam+1).some(block => block.kind === "page-break")) return;
  const opening = part.blocks.slice(0,seam);
  const experience = opening.at(-1);
  if (experience?.kind !== "section" || experience.id !== "cv.section.erfahrung" ||
      experience.width !== "full" || experience.blocks.length < (allowShorter ? 5 : 7) || experience.blocks.length > 10 ||
      opening.some(block=> block.kind==="image" || (block.kind==="section" &&
        !["cv.section.person","cv.section.schule","cv.section.erfahrung"].includes(block.id)))) return;
  const ink = flow.pageInkBottomMm?.[0];
  if (ink === undefined || ink < (allowShorter ? 145 : 180) || ink > 260 || !Number.isFinite(ink)) return;
  const proof = flow.measuredBaselinesByPage[0];
  const authored = new Map(proof.map(field=>[field.id,field]));
  if (authored.size !== proof.length) return;
  const shadow = {...part,blocks:opening};
  const native = measureNativeFlow(shadow,authored);
  if (!native) return;
  const rows: {id:string; authored:number; native:number; after:number; tail:Paragraph}[] = [];
  for (const entry of experience.blocks) {
    const table = entry.kind==="entry" && entry.blocks.length===1 ? entry.blocks[0] : undefined;
    if (table?.kind!=="table" || table.id!==entry.id+".dateRail" || table.position || table.bodyBoundary ||
        table.compactReadingBoundaries!=="one-twip" || table.rows.length!==1 || table.rows[0].cellDecorations ||
        table.rows[0].cellRowSpans || table.rows[0].cells.length!==2) return;
    const [date,body] = table.rows[0].cells;
    if (date.length!==1 || body.length!==3) return;
    const labels=["date","title","place","description"];
    for (const [i,field] of [...date,...body].entries()) {
      const m=authored.get(field.id);
      if (field.kind!=="paragraph" || field.id!==entry.id+"."+labels[i] || field.runs.length!==1 ||
          !m || m.lines!==1 || !Number.isFinite(m.baselinePt) || !field.exactLineHeightPt || field.list ||
          field.flowSurface || normalize(field.runs[0].text)!==normalize(m.text) ||
          /[\r\n]/.test(field.runs[0].text)) return;
    }
    const leader=body[0],tail=body[2],f=native.fields.get(leader.id);
    if (tail.kind!=="paragraph" || !f || Math.abs(twips(tail.afterMm)-13)>1) return;
    rows.push({id:leader.id,authored:authored.get(leader.id)!.baselinePt*TWIPS_PER_POINT,
      native:f.baseline,after:tail.afterMm,tail});
  }
  const amounts=rows.slice(0,-1).map((row,i)=>Math.round((rows[i+1].authored-row.authored)-
    (rows[i+1].native-row.native)));
  const low=Math.min(...amounts), high=Math.max(...amounts);
  if (low<29 || high>40 || high-low>4) return;
  const shift=asMm(Math.min(32,Math.round((low+high)/2)));
  for (const r of rows.slice(0,-1)) r.tail.afterMm=r.after+shift;
  const projected=measureNativeFlow(shadow,authored);
  const last=rows.at(-1)!;
  const updated=projected?.fields.get(last.id)?.baseline;
  if (!projected || updated===undefined ||
      projected.bottom>twips(part.page.heightMm-part.page.margins.bottom-2) ||
      Math.abs(last.native-last.authored)-Math.abs(updated-last.authored)<100)
    for (const r of rows.slice(0,-1))r.tail.afterMm=r.after;
}

/** Restore the measured contact-to-body origin for a two-page stock grid.
 * The unused lead is owned by the last contact row, not the running header
 * or an entire page, so preceding address and phone lines stay fixed. */
export function alignTwoPageStockContactTail(part: DocumentPart, flow: Flow) {
  if(part.id!=="cv" || part.layout.mode!=="classic" || flow.pages!==2 ||
     flow.freeReference || flow.measuredBaselinesByPage?.length!==2) return;
  const seam=part.blocks.findIndex(b=>b.kind==="page-break");
  if(seam<0 || part.blocks.slice(seam+1).some(b=>b.kind==="page-break"))return;
  const opening=part.blocks.slice(0,seam);
  const contact=opening.find(b=>b.id==="cv.section.person");
  const school=opening.find(b=>b.id==="cv.section.schule");
  if(contact?.kind!=="section" || contact.width!=="full" || contact.blocks.length!==1 ||
     school?.kind!=="section" || school.width!=="full" || !school.heading ||
     opening.indexOf(school)!==opening.indexOf(contact)+1) return;
  const grid=contact.blocks[0];
  if(grid.kind!=="table" || grid.id!=="cv.person.contact" || grid.rows.length!==3 ||
     grid.position || grid.bodyBoundary || grid.rows.some(r=>r.cellDecorations || r.cellRowSpans ||
     r.spanContactColumns || r.cells.length!==2 || r.cells.some(c=>c.length!==1)))return;
  const [label,value]=grid.rows[2].cells.map(c=>c[0]);
  if(label.kind!=="paragraph" || value.kind!=="paragraph" ||
     label.id!=="cv.person.geburtsdatum.label" || value.id!=="cv.person.geburtsdatum" ||
     label.runs[0]?.text!=="Geburtsdatum:" || label.exactLineHeightPt!==undefined ||
     label.minimumLineHeightPt===undefined || twips(label.minimumLineHeightPt*25.4/72)!==298 ||
     !value.exactLineHeightPt || Math.round(value.exactLineHeightPt*20)!==268 ||
     label.indentMm || label.rightIndentMm ||
     [label,value].some(p=>p.runs.length!==1 || p.list || p.flowSurface ||
       twips(p.beforeMm)!==76 || twips(p.afterMm)!==0 ||
       p.runs[0].style.bold || p.runs[0].style.italic))return;
  const valueInset=value.indentMm??0,valueReserve=value.rightIndentMm??0;
  // Preserve an already measured signed caption/value track; this correction
  // touches only the shared vertical lead and the label line height.
  if(twips(valueInset+valueReserve)!==0 ||
      (valueInset!==0 && (valueInset> -3.3 || valueInset< -4.1)))return;
  const measured=flow.measuredBaselinesByPage[0], authored=new Map(measured.map(p=>[p.id,p]));
  if(authored.size!==measured.length)return;
  const proof=authored.get(value.id);
  if(!proof || proof.lines!==1 || normalize(proof.text)!==normalize(value.runs[0].text))return;
  const draft={...part,blocks:opening}, before=measureNativeFlow(draft,authored);
  const native=before?.fields.get(value.id)?.baseline;
  if(!before || native===undefined || !Number.isFinite(proof.baselinePt))return;
  const error=native-proof.baselinePt*TWIPS_PER_POINT;
  if(error<65 || error>140)return;
  const old=label.minimumLineHeightPt, first=label.beforeMm, second=value.beforeMm;
  delete label.minimumLineHeightPt;
  label.exactLineHeightPt=value.exactLineHeightPt;
  label.beforeMm=0;
  value.beforeMm=0;
  const after=measureNativeFlow(draft,authored);
  const actual=after?.fields.get(value.id)?.baseline;
  if(!after || actual===undefined || Math.abs(actual-proof.baselinePt*TWIPS_PER_POINT)>Math.abs(error)-45){
    label.minimumLineHeightPt=old;
    delete label.exactLineHeightPt;
    label.beforeMm=first;
    value.beforeMm=second;
  }
}

/** For uniform, measured rows keep the native text real and recover the Web
 * cadence instead of accepting a cumulative drift on a nearly full sheet. */
export function projectUniformTwoPageDatedCadence(part:DocumentPart,flow:Flow,template:string) {
  const profile=template==="gallery"?{lines:2,after:4,low:27,high:39,cap:32,minInk:265,maxInk:292,minRecovery:110}:
    template==="studio3"?{lines:1,after:9,low:46,high:59,cap:53,minInk:225,maxInk:255,minRecovery:110}:
    template==="citrus"?{lines:1,after:0,low:14,high:17,cap:12,minInk:200,maxInk:230,minRecovery:72}:
    template==="terracottaQuiet"?{lines:2,after:5,low:18,high:29,cap:22,minInk:260,maxInk:278,minRecovery:100}:
    template==="gradientLong"?{lines:2,after:5,low:27,high:41,cap:37,minInk:245,maxInk:285,minRecovery:130}:
    undefined;
  if(!profile||part.id!=="cv"||part.layout.mode!=="classic"||flow.pages!==2||
     flow.freeReference||flow.measuredBaselinesByPage?.length!==2)return false;
  const seam=part.blocks.findIndex(b=>b.kind==="page-break");
  if(seam<0||part.blocks[seam].id!=="cv.classic.page.2"||
     part.blocks.slice(seam+1).some(b=>b.kind==="page-break"))return false;
  const opening=part.blocks.slice(0,seam), section=opening.at(-1);
  if(section?.kind!=="section"||section.id!=="cv.section.erfahrung"||section.width!=="full"||
     section.contentIndentMm||section.blocks.length<8||section.blocks.length>10)return false;
  const ink=flow.pageInkBottomMm?.[0];
  // The ninth full Citrus entry extends the same verified one-line pitch
  // just beyond the eight-row ink window; retain the spacing and page guards.
  const inkCap=template==="citrus" && section.blocks.length===9 ? 237 : profile.maxInk;
  if(ink===undefined||!Number.isFinite(ink)||ink<profile.minInk||ink>inkCap)return false;
  const measured=flow.measuredBaselinesByPage[0];
  const proof=new Map(measured.map(f=>[f.id,f]));
  if(proof.size!==measured.length)return false;
  const shadow={...part,blocks:opening};
  const current=measureNativeFlow(shadow,proof);
  if(!current)return false;
  const rows:{id:string;authored:number;native:number;after:number;tail:Paragraph}[]=[];
  const allowLastWrappedTitle = template==="gallery" &&
    import.meta.env.VITE_CV_GALLERY_LAST_TITLE_CADENCE_PILOT === "1";
  const allowSingleWrappedTitle=(template==="gallery" &&
    import.meta.env.VITE_CV_GALLERY_SINGLE_WRAPPED_TITLE_CADENCE_PILOT === "1") ||
    (template==="studio3" &&
      import.meta.env.VITE_CV_STUDIO_THREE_WRAPPED_TITLE_CADENCE_PILOT === "1");
  let wrappedTitleCount=0;
  let gradientMultiLine=0, gradientThreeLine=0, citrusTwoLine=0;
  const citrusWrap = template==="citrus" &&
    import.meta.env.VITE_CV_CITRUS_TWO_DESCRIPTION_CADENCE_PILOT === "1";
  for(const [entryIndex,e] of section.blocks.entries()){
    const t=e.kind==="entry"&&e.blocks.length===1?e.blocks[0]:undefined;
    if(t?.kind!=="table"||t.id!==e.id+".dateRail"||t.position||t.bodyBoundary||
       t.compactReadingBoundaries!=="one-twip"||t.rows.length!==1||
       t.rows[0].cellDecorations||t.rows[0].cellRowSpans||t.rows[0].cells.length!==2)return false;
    const [date,body]=t.rows[0].cells;
    if(date.length!==1||body.length!==3)return false;
    for(const [i,p]of [...date,...body].entries()){
      const f=proof.get(p.id);
      // One measured two-line title is safe only if the remaining pitch and
      // bottom-fit proofs hold. This does not apply or change any line wrap.
      const wrappedTitle=i===1 && f?.lines===2 &&
        (allowSingleWrappedTitle || (allowLastWrappedTitle && entryIndex===section.blocks.length-1));
      // With two measured wraps, keep the same row-flow, fitted prose,
      // physical bottom and page-seam checks. Never affect a three-line title.
      const wrapLimit = template==="studio3" &&
        import.meta.env.VITE_CV_STUDIO_THREE_TWO_WRAPPED_TITLES_PILOT === "1" ? 2 : 1;
      if(wrappedTitle && ++wrappedTitleCount>wrapLimit)return false;
      const gradientDescription=template==="gradientLong" && i===3 && !!f && f.lines>=1 && f.lines<=3;
      const citrusDescription = citrusWrap && i===3 && f?.lines===2;
      if(citrusDescription && ++citrusTwoLine>2)return false;
      if(gradientDescription && f.lines>1){gradientMultiLine++;if(f.lines===3)gradientThreeLine++;}
      if(p.kind!=="paragraph"||p.id!==e.id+"."+["date","title","place","description"][i]||
         !f||(!wrappedTitle && !gradientDescription && !citrusDescription && f.lines!==(i===3?profile.lines:1))||
         p.runs.length!==1||!p.exactLineHeightPt||
         p.list||p.flowSurface||normalize(f.text)!==normalize(p.runs[0].text)||
         /[\r\n]/.test(p.runs[0].text))return false;
    }
    const title=body[0],tail=body[2],native=current.fields.get(title.id);
    if(!native||tail.kind!=="paragraph"||Math.abs(twips(tail.afterMm)-profile.after)>1)return false;
    rows.push({id:title.id,authored:proof.get(title.id)!.baselinePt*20,native:native.baseline,
      after:tail.afterMm,tail});
  }
  if(template==="gradientLong" && (gradientMultiLine<4 || gradientThreeLine!==1))return false;
  const missing=rows.slice(0,-1).map((r,i)=>Math.round((rows[i+1].authored-r.authored)-
    (rows[i+1].native-r.native)));
  const min=Math.min(...missing), max=Math.max(...missing);
  if(min<profile.low||max>profile.high||max-min>6)return false;
  const shift=asMm(Math.min(profile.cap,Math.round((min+max)/2)));
  for(const r of rows.slice(0,-1))r.tail.afterMm=r.after+shift;
  const projected=measureNativeFlow(shadow,proof),last=rows.at(-1)!;
  const end=projected?.fields.get(last.id)?.baseline;
  if(!projected||end===undefined||projected.bottom>twips(part.page.heightMm-4)||
     Math.abs(last.native-last.authored)-Math.abs(end-last.authored)<profile.minRecovery){
    for(const r of rows.slice(0,-1))r.tail.afterMm=r.after;
    return false;
  }
  return true;
}


/** A native first-page opening may start an entire proven row group too early.
 * Correct only the owning paragraph's before-space; do not pad every row or
 * move the editable page seam. Use the shared, measured flow for the guard. */
export function projectMeasuredTwoPageOpeningGap(part: DocumentPart, flow: Flow) {
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.pages !== 2 ||
      flow.freeReference || flow.measuredBaselinesByPage?.length !== 2) return;
  const seam = part.blocks.findIndex(b => b.kind === "page-break");
  if (seam < 0 || part.blocks[seam].id !== "cv.classic.page.2" ||
      part.blocks.slice(seam + 1).some(b => b.kind === "page-break")) return;
  const first = part.blocks.slice(0, seam);
  const school = first.find(b => b.id === "cv.section.schule");
  const practice = first.at(-1);
  if (school?.kind !== "section" || school.width !== "full" || school.contentIndentMm ||
      school.blocks.length !== 1 || practice?.kind !== "section" || practice.width !== "full" ||
      practice.contentIndentMm || practice.id !== "cv.section.erfahrung" ||
      practice.blocks.length < 7 || practice.blocks.length > 10) return;
  const head = school.heading, following = practice.heading;
  if (!head || !following || [head, following].some(p => p.align !== "left" ||
      p.list || (p.flowSurface && (p.flowSurface.variant !== "rule" ||
        p.flowSurface.paddingXMm !== 0 || p.flowSurface.paddingYMm !== 0)) ||
      p.ruleColor || p.bottomRule || p.leadingRule ||
      p.runs.length !== 1 || !p.runs[0].style.bold ||
      Math.round((p.exactLineHeightPt ?? 0) * 20) !== 229)) return;
  const measured = flow.measuredBaselinesByPage[0];
  const source = new Map(measured.map(p => [p.id,p]));
  if (source.size !== measured.length) return;
  const sampleIds: string[] = [];
  for (const e of [...school.blocks, ...practice.blocks]) {
    const rail = e.kind === "entry" && e.blocks.length === 1 ? e.blocks[0] : undefined;
    if (rail?.kind !== "table" || rail.id !== e.id + ".dateRail" ||
        rail.position || rail.bodyBoundary || rail.rows.length !== 1 ||
        rail.rows[0].cellDecorations || rail.rows[0].cellRowSpans ||
        rail.rows[0].cells.length !== 2) return;
    const sample = rail.rows[0].cells[1][0];
    if (sample?.kind !== "paragraph" || sample.id !== e.id + ".title" ||
        sample.runs.length !== 1 || !sample.exactLineHeightPt) return;
    sampleIds.push(sample.id);
  }
  const shadow = {...part, blocks:first};
  const native = measureNativeFlow(shadow,source);
  const position = native?.fields.get(head.id);
  const bottom = flow.pageInkBottomMm?.[0];
  if (!native || !position || !Number.isFinite(bottom) ||
      bottom! + 4 > part.page.heightMm - part.page.margins.bottom) return;
  const errors = sampleIds.map(id => {
    const a=source.get(id), n=native.fields.get(id);
    if (!a || !n || a.lines !== 1 || !Number.isFinite(a.baselinePt) ||
        normalize(a.text) !== normalize(n.row.runs.map(r => r.text).join(""))) return NaN;
    return a.baselinePt * 20 - n.baseline;
  });
  const low = Math.min(...errors), high = Math.max(...errors);
  if (!Number.isFinite(low + high) || low < 17 || high > 55 || high-low > 23) return;
  // Leave at least three twips of measured clearance, with a strict cap so
  // both native faces continue to share the existing two-page continuation.
  const move = Math.min(20, Math.floor((low - 3) / 5) * 5);
  const original = head.beforeMm;
  head.beforeMm = asMm(Math.max(position.previousAfter,position.originalBefore)+move);
  const moved = measureNativeFlow(shadow,source);
  if (!moved || moved.bottom > twips(part.page.heightMm - part.page.margins.bottom) ||
      Math.abs(moved.bottom - native.bottom - move) > 2 ||
      sampleIds.some(id => Math.abs((moved.fields.get(id)?.baseline ?? Infinity) -
        (native.fields.get(id)?.baseline ?? -Infinity) - move) > 2))
    head.beforeMm = original;
}

/** Give a measured opening practice section its native heading-to-row lead.
 * The correction is shared, small, and only moves flowing paragraphs that
 * already share this explicit page boundary and fixed opening rubric track. */
export function projectMeasuredOpeningPracticeLead(
  part: DocumentPart,
  flow: Flow,
  profile: "standard" | "compact" | "reduce" = "standard",
) {
  const reduce = profile === "reduce";
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.pages !== 2 ||
      flow.freeReference || flow.measuredBaselinesByPage?.length !== 2 ||
      part.page.heightMm !== 297) return;
  const seam = part.blocks.findIndex(b => b.kind === "page-break");
  if (seam < 0 || part.blocks[seam].id !== "cv.classic.page.2" ||
      part.blocks.slice(seam + 1).some(b => b.kind === "page-break")) return;
  const opening = part.blocks.slice(0, seam);
  const school = opening.find(b => b.id === "cv.section.schule");
  const practice = opening.at(-1);
  if (school?.kind !== "section" || school.width !== "full" || school.contentIndentMm ||
      school.blocks.length !== 1 || practice?.kind !== "section" ||
      practice.id !== "cv.section.erfahrung" || practice.width !== "full" ||
      practice.contentIndentMm || practice.blocks.length < 7 || practice.blocks.length > 10) return;
  const head = practice.heading;
  if (!head || !school.heading) return;
  const pitch = Math.round((head.exactLineHeightPt ?? 0) * 20);
  const before = head.afterMm;
  if (!(profile === "compact" ? [207, 209].includes(pitch) : pitch === 244) ||
      !(reduce ? [28, 50].includes(twips(before)) : before === 0) ||
      [head, school.heading].some(p => Math.abs(p.afterMm - before) > .01 ||
        Math.round((p.exactLineHeightPt ?? 0) * 20) !== pitch || (p.flowSurface?.paddingYMm ?? 0) !== 0 ||
        p.align !== "left" || p.list || p.runs.length !== 1 || !p.runs[0].style.bold)) return;
  const page = flow.measuredBaselinesByPage[0];
  const authored = new Map(page.map(p => [p.id, p]));
  if (page.length !== authored.size) return;
  const reference = authored.get(head.id);
  if (!reference || reference.lines !== 1 ||
      normalize(reference.text) !== normalize(head.runs[0].text)) return;
  const draft = {...part, blocks: opening};
  const initial = measureNativeFlow(draft, authored);
  const nativeHead = initial?.fields.get(head.id);
  const bottom = flow.pageInkBottomMm?.[0];
  if (!initial || !nativeHead || !Number.isFinite(bottom) ||
      bottom! + 3 >= part.page.heightMm - part.page.margins.bottom) return;
  const ids: string[] = [];
  const residuals: number[] = [];
  for (const entry of practice.blocks) {
    const t = entry.kind === "entry" && entry.blocks.length === 1 ? entry.blocks[0] : undefined;
    if (t?.kind !== "table" || t.id !== entry.id + ".dateRail" || t.position ||
        t.rows.length !== 1 || t.rows[0].cells.length !== 2 || t.rows[0].cellRowSpans ||
        t.rows[0].cellDecorations || t.rows[0].spanContactColumns) return;
    const p = t.rows[0].cells[1][0];
    if (p?.kind !== "paragraph" || p.id !== entry.id + ".title" ||
        p.runs.length !== 1 || !p.exactLineHeightPt || p.list || p.flowSurface) return;
    const a = authored.get(p.id), n = initial.fields.get(p.id);
    if (!a || a.lines !== 1 || !n || normalize(a.text) !== normalize(p.runs[0].text)) return;
    residuals.push((a.baselinePt - reference.baselinePt) * 20 - (n.baseline - nativeHead.baseline));
    ids.push(p.id);
  }
  const sorted = [...residuals].sort((a, b) => a - b);
  // Match relative to the preceding heading. A global page origin would
  // unnecessarily move already-correct contact and school rows.
  const middle = sorted[Math.floor(sorted.length / 2)] * (reduce ? -1 : 1);
  if (!Number.isFinite(middle) || middle < 12 || middle > (reduce ? 150 : 100) ||
      sorted.at(-1)! - sorted[0] > (reduce ? 55 : 32)) return;
  const correction = reduce ? -15 : 15;
  head.afterMm = before + asMm(correction);
  const moved = measureNativeFlow(draft, authored);
  if (!moved || Math.abs(moved.bottom - initial.bottom - correction) > 2 ||
      moved.bottom > twips(part.page.heightMm - part.page.margins.bottom) ||
      ids.some(id => Math.abs((moved.fields.get(id)?.baseline ?? Infinity) -
        (initial.fields.get(id)?.baseline ?? -Infinity) - correction) > 2))
    head.afterMm = before;
}

/** Reallocate spare, measured masthead whitespace to the contacts and school.
 * The second sheet and beginning of the practice rubric are hard anchors.
 * Only the clean, measured full-width contact table is eligible. */
export function projectTwoPageContactSchoolWindow(part: DocumentPart, flow: Flow): void {
  const measured = flow.measuredBaselinesByPage?.[0];
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.pages !== 2 ||
      flow.freeReference || flow.measuredBaselinesByPage?.length !== 2 || !measured ||
      part.page.heightMm !== 297) return;
  const seam = part.blocks.findIndex(b => b.kind === "page-break" && b.id === "cv.classic.page.2" && b.pageBreakBefore);
  if (seam < 5 || part.blocks.filter(b => b.kind === "page-break").length !== 1) return;
  const opening = part.blocks.slice(0,seam);
  const name = opening.find(b => b.kind === "paragraph" && b.id === "cv.person.name");
  const person = opening.find(b => b.kind === "section" && b.id === "cv.section.person");
  const school = opening.find(b => b.kind === "section" && b.id === "cv.section.schule");
  const practice = opening.at(-1);
  if (name?.kind !== "paragraph" || person?.kind !== "section" || school?.kind !== "section" ||
      practice?.kind !== "section" || practice.id !== "cv.section.erfahrung" ||
      opening.indexOf(person) !== opening.indexOf(name) + 1 ||
      opening.indexOf(school) !== opening.indexOf(person) + 1 ||
      opening.indexOf(practice) !== opening.indexOf(school) + 1 ||
      [person,school,practice].some(s => s.width !== "full" || s.startPage !== 1 || s.contentIndentMm) ||
      name.align !== "left" || name.list || name.flowSurface ||
      Math.round((name.exactLineHeightPt ?? 0) * 20) !== 755 || twips(name.afterMm) !== 142 ||
      school.blocks.length !== 1 || practice.blocks.length < 7 || practice.blocks.length > 10 ||
      walkBlocks(opening).some(x => x.kind === "image")) return;
  const [contact] = person.blocks;
  const a = school.heading, b = practice.heading;
  if (person.heading || person.blocks.length !== 1 || contact?.kind !== "table" ||
      contact.id !== "cv.person.contact" || contact.position || contact.rows.length !== 3 ||
      contact.rows.some(r => r.cells.length !== 2 || r.spanContactColumns ||
        r.cellDecorations || r.cellRowSpans || r.cells.some(c => c.length !== 1)) ||
      !a || !b || [a,b].some(r => r.beforeMm || r.align !== "left" || r.list ||
        (r.flowSurface?.paddingYMm ?? 0) !== 0 ||
        Math.round((r.exactLineHeightPt ?? 0)*20) !== 244 || r.runs.length !== 1) ||
      a.afterMm || ![0,15].includes(twips(b.afterMm))) return;
  const authored = new Map(measured.map(row => [row.id,row]));
  if (authored.size !== measured.length) return;
  const draft = {...part, blocks: opening};
  const initial = measureNativeFlow(draft,authored);
  if (!initial) return;
  const contacts = ["address","place","phone","email","geburtsdatum"].map(k => "cv.person."+k);
  const contactIds = walkBlocks(person.blocks).filter(r => r.kind === "paragraph").map(r => r.id);
  if (contactIds.length !== 6 || !contacts.every(id => contactIds.includes(id)) ||
      !contactIds.includes("cv.person.geburtsdatum.label")) return;
  for (const key of [name.id,a.id,b.id,...contacts]) {
    const proof=authored.get(key), native=initial.fields.get(key);
    if (!proof || proof.lines !== 1 || !Number.isFinite(proof.baselinePt) || !native ||
        normalize(proof.text) !== normalize(native.row.runs.map(r => r.text).join(""))) return;
  }
  const phase = (id: string) => initial.fields.get(id)!.baseline -
    authored.get(id)!.baselinePt * TWIPS_PER_POINT;
  const origin = phase(b.id);
  const band = contacts.map(id => phase(id) - origin);
  if (Math.min(...band) < 72 || Math.max(...band) > 235 ||
      Math.max(...band) - Math.min(...band) > 90 ||
      phase(a.id) - origin < 40 || phase(a.id) - origin > 145) return;

  const budget = {cut:130, schoolLead:50, schoolAfter:25, practiceLead:55};
  const oldNameAfter = name.afterMm;
  name.afterMm = asMm(twips(name.afterMm) - budget.cut);
  a.beforeMm = asMm(budget.schoolLead);
  a.afterMm = asMm(budget.schoolAfter);
  b.beforeMm = asMm(budget.practiceLead);
  const moved = measureNativeFlow(draft,authored);
  const isMove = (id: string, distance: number) =>
    Math.abs((moved?.fields.get(id)?.baseline ?? Infinity) -
      (initial.fields.get(id)?.baseline ?? -Infinity) - distance) <= 2;
  const practiceRows = walkBlocks(practice.blocks).filter(r => r.kind === "paragraph");
  if (!moved || Math.abs(moved.bottom - initial.bottom) > 2 ||
      !isMove(name.id,0) || contacts.some(id => !isMove(id,-budget.cut)) ||
      !isMove(a.id,budget.schoolLead-budget.cut) || !isMove(b.id,0) ||
      practiceRows.some(row => !isMove(row.id,0))) {
    name.afterMm = oldNameAfter;
    a.beforeMm = 0;
    a.afterMm = 0;
    b.beforeMm = 0;
  }
}

/** Visually re-centre a complete measured stock continuation's writable runs
 * inside its original exact line boxes. No style from the first sheet, heading
 * rules, paragraph sizing, bullet geometry or native page break is changed. */
const continuationBodyCadence={
  broad:[3,3,3,3,3],
  broadEarly:[-2,-2,-2,-2,-2],
  sunriseProject:[0,0,0,0,-1],
  edelDarkTail:[2,2,2,2,2],
} as const;
export function projectTwoPageContinuationBodyInk(
  part:DocumentPart, flow:Flow, profile:keyof typeof continuationBodyCadence,
) {
  const page = flow.measuredBaselinesByPage?.[1];
  if (part.id!=="cv" || part.layout.mode!=="classic" || flow.pages!==2 ||
      flow.measuredBaselinesByPage?.length!==2 || !page || flow.freeReference) return;
  const seams=part.blocks.flatMap((b,i)=>b.kind==="page-break" && b.pageBreakBefore ? [i]:[]);
  if (seams.length!==1 || part.blocks[seams[0]].id!=="cv.classic.page.2") return;
  const blocks=part.blocks.slice(seams[0]+1);
  if (blocks.some(b=>b.kind==="section" && (b.startPage!==1 || b.width!=="full" || b.contentIndentMm)) ||
      walkBlocks(blocks).some(b=>b.kind==="image"||b.kind==="page-break")) return;
  const sectionRole=(id:string)=>/^cv\.section\.(sprachen|hobbys|staerken|referenzen|custom:[^.]+)$/.exec(id)?.[1].split(":")[0];
  const roles=["sprachen","hobbys","staerken","referenzen","custom"];
  const sections=blocks.filter((b):b is Extract<DocBlock,{kind:"section"}>=>b.kind==="section");
  if (sections.map(s=>sectionRole(s.id)).join()!==roles.join()) return;
  const sample=new Map(page.map(r=>[r.id,r]));
  const authored=new Map<string,Authored>();
  if (sample.size!==page.length) return;
  for (const b of walkBlocks(blocks)) if (b.kind==="paragraph") {
    const f=sample.get(b.id.replace(/\.continuation\.2(?=\.|$)/g,""));
    if (f) authored.set(b.id,{...f,id:b.id});
  }
  const native=measureNativeFlow({...part,blocks,page:{...part.page,margins:{
    ...part.page.margins, top:part.page.margins.top+asMm(20),
  }}},authored,true);
  if (!native) return;
  const edits:{p:Paragraph;w:Parameters<typeof canProjectContinuationBodyInk>[1]}[]=[];
  let evidence=0;
  sections.forEach((section,i)=>{
    if (!section.heading) return;
    const a=authored.get(section.heading.id), n=native.fields.get(section.heading.id);
    if (!a || !n || a.lines!==1 || !Number.isFinite(a.baselinePt) ||
        normalize(a.text)!==normalize(section.heading.runs.map(r=>r.text).join(""))) return;
    const heading=n.baseline - a.baselinePt*TWIPS_PER_POINT;
    const sectionLift=continuationBodyCadence[profile][i];
    if (!sectionLift) return;
    for(const p of walkBlocks(section.blocks)){
      if(p.kind!=="paragraph")continue;
      const f=authored.get(p.id), box=native.fields.get(p.id);
      if(!f||!box|| f.lines!==1 || !Number.isFinite(f.baselinePt) ||
         !f.firstWidthPt||f.firstWidthPt<16|| !box.laneWidthMm ||
         f.firstWidthPt>box.laneWidthMm*72/25.4-5)continue;
      const residual=box.baseline - f.baselinePt*TWIPS_PER_POINT-heading;
      if(!Number.isFinite(residual)||Math.abs(residual)>100)continue;
      const style = p.runs[0]?.style;
      if (profile === "edelDarkTail" && (!style || Math.round(style.sizePt * 2) !== 21 ||
          (style.horizontalScalePct ?? 100) < 90 || (style.horizontalScalePct ?? 100) > 129 ||
          style.trackingPt || Math.abs(residual) > 65)) continue;
      const role = p.id.replace(/\.continuation\.2(?=\.|$)/g, "");
      const lift = profile === "edelDarkTail" &&
        (/^cv[.]entry[.]sprachen:[^.]+[.]name$/.test(role) ||
         /^cv[.]entry[.]custom:[^.]+[.](date|description)$/.test(role)) ? 1 : sectionLift;
      const w = {text:f.text,lift,pitch:box.pitch,
        ...(profile === "sunriseProject" ? { profile: "sunrise-project" as const } :
          profile === "edelDarkTail" ? { profile: "edel-dark-tail" as const } : {})};
      if (profile === "sunriseProject" &&
          (residual < -45 || residual > -4 ||
           (p.id.endsWith(".date") && (f.firstWidthPt < 24 || f.firstWidthPt > 57)) ||
           (p.id.endsWith(".description") && (f.firstWidthPt < 125 || f.firstWidthPt > 330)))) continue;
      if(!canProjectContinuationBodyInk(p,w))continue;
      if(residual*Math.sign(lift)>=4)evidence++;
      edits.push({p,w});
    }
  });
  // Reject incomplete/contradictory geometry, and never infer in unsupported
  // list, custom element, partial group or overflow layouts.
  if (profile === "sunriseProject") {
    if (edits.length === 2 && evidence === 2 && [".date", ".description"].every(
      field => edits.some(({p}) => p.id.endsWith(field)),
    )) for (const {p,w} of edits) applyVerifiedContinuationBodyInk(p,w);
    return;
  }
  if(edits.length<12 || evidence*2<edits.length ||
     !roles.every(role=>edits.some(x=>x.p.id.startsWith("cv.entry."+role+":")))) return;
  for(const {p,w} of edits)applyVerifiedContinuationBodyInk(p,w);
}

/** Preserve the native project cell and its wrap while correcting the
 * measured, single-line serif title and description on the follow-up page. */
export function projectPlainContinuationProjectOptics(
  part: DocumentPart, flow: Flow, profile: "plain-classic-project" | "plain-edel-project",
  useMeasuredAdvance = false,
): void {
  const page = flow.measuredBaselinesByPage?.[1];
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.pages !== 2 || flow.freeReference ||
      flow.measuredBaselinesByPage?.length !== 2 || !page) return;
  const seam = part.blocks.findIndex(b => b.kind === "page-break");
  if (seam < 0 || part.blocks[seam].id !== "cv.classic.page.2" ||
      part.blocks.slice(seam + 1).some(b => b.kind === "page-break")) return;
  const blocks = part.blocks.slice(seam + 1);
  const sections = blocks.filter((b): b is Extract<DocBlock, { kind: "section" }> => b.kind === "section");
  const standard = ["sprachen", "hobbys", "staerken", "referenzen"];
  const project = sections[4];
  if (sections.length !== 5 || sections.some((q, i) => q.startPage !== 1 || q.width !== "full" ||
      q.contentIndentMm || (i < 4 && q.id !== "cv.section." + standard[i])) ||
      !/^cv\.section\.custom:[^.]+$/.test(project.id) || project.blocks.length !== 1) return;
  const observed = new Map(page.map(f => [f.id, f]));
  if (observed.size !== page.length) return;
  const fields = new Map<string, Authored>();
  for (const row of walkBlocks(blocks)) if (row.kind === "paragraph") {
    const f = observed.get(withoutContinuationOrdinal(row.id));
    if (f) fields.set(row.id, { ...f, id: row.id });
  }
  const native = measureNativeFlow({ ...part, blocks, page: { ...part.page, margins: {
    ...part.page.margins, top: part.page.margins.top + asMm(20),
  }}}, fields, true);
  if (!native) return;
  const rows = walkBlocks(project.blocks).filter((p): p is Paragraph =>
    p.kind === "paragraph" && /^cv\.entry\.custom:[^.]+\.(date|title|place|description)$/.test(withoutContinuationOrdinal(p.id)));
  if (rows.length !== 4) return;
  const [date,title,place,description] = rows;
  const measured = rows.map(r => fields.get(r.id));
  if (!measured.every((f):f is Authored=>!!f && f.lines === 1 && !!f.xPt && Number.isFinite(f.baselinePt))) return;
  const [d,t,l,b] = measured;
  if (!date.id.endsWith(".date") || !title.id.endsWith(".title") || !place.id.endsWith(".place") ||
      !description.id.endsWith(".description") || !t.xPt || !d.xPt || !l.xPt || !b.xPt ||
      Math.abs(t.xPt-d.xPt-81.59) > .7 || Math.abs(t.xPt-l.xPt) > .3 ||
      Math.abs(t.xPt-b.xPt) > .3 || Math.abs(l.baselinePt-t.baselinePt-13.42) > .45 ||
      Math.abs(b.baselinePt-l.baselinePt-14.36) > .45) return;
  const edits = [title,description].flatMap((row,i)=>{
    const authored = i ? b : t;
    const m = native.fields.get(row.id);
    if (!m?.laneWidthMm || m.row !== row || !authored.firstWidthPt ||
        authored.firstWidthPt < (i ? 180 : 70) || authored.firstWidthPt > (i ? 350 : 185) ||
        authored.firstWidthPt > m.laneWidthMm * 72/25.4 - 12 ||
        Math.abs(m.baseline/20-authored.baselinePt) > 5) return [];
    const proof = { text:authored.text, pitch:m.pitch, profile,
      lift: profile === "plain-edel-project" ? 1 : i ? 3 : 2 };
    const style = row.runs[0]?.style;
    const advancePct = useMeasuredAdvance && style
      ? planPlainProjectAdvance(i ? "description" : "title", authored.text,
          Math.round(style.sizePt * 2), authored.toLastOriginPt, authored.firstWidthPt,
          m.laneWidthMm * 72 / 25.4)
      : undefined;
    return canProjectContinuationBodyInk(row,proof) ? [{row,proof,advancePct}] : [];
  });
  if (edits.length !== 2) return;
  const haveJointAdvance = edits.every(edit => edit.advancePct !== undefined);
  for (const {row,proof,advancePct} of edits)
    applyVerifiedContinuationBodyInk(row,haveJointAdvance ? {...proof,advancePct} : proof);
}

/** Match editable continuation text only when both native faces support the
 * advance, the measured project remains single-line, and the cell has room. */
export function projectMeasuredProjectAdvance(
  part: DocumentPart, flow: Flow, profile: "sunrise" | "diagonal",
): void {
  const page = flow.measuredBaselinesByPage?.[1];
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.pages !== 2 ||
      flow.freeReference || flow.measuredBaselinesByPage?.length !== 2 || !page) return;
  const seam = part.blocks.findIndex(b => b.kind === "page-break");
  if (seam < 0 || part.blocks[seam].id !== "cv.classic.page.2") return;
  const blocks = part.blocks.slice(seam + 1);
  const sections = blocks.filter((b): b is Extract<DocBlock, { kind: "section" }> => b.kind === "section");
  const standard = ["sprachen", "hobbys", "staerken", "referenzen"];
  const project = sections[4];
  if (blocks.some(b => b.kind !== "section") || sections.length !== 5 ||
      sections.some((q, i) => q.startPage !== 1 || q.width !== "full" || q.contentIndentMm ||
        (i < 4 && q.id !== "cv.section." + standard[i])) ||
      !/^cv[.]section[.]custom:[^.]+$/.test(project.id) || project.blocks.length !== 1) return;
  const observed = new Map(page.map(f => [f.id, f]));
  if (observed.size !== page.length) return;
  const fields = new Map<string, Authored>();
  for (const p of walkBlocks(blocks)) if (p.kind === "paragraph") {
    const f = observed.get(withoutContinuationOrdinal(p.id));
    if (f) fields.set(p.id, { ...f, id: p.id });
  }
  const native = measureNativeFlow({ ...part, blocks, page: { ...part.page, margins: {
    ...part.page.margins, top: part.page.margins.top + asMm(20),
  }}}, fields, true);
  if (!native) return;
  const rows = walkBlocks(project.blocks).filter((p): p is Paragraph =>
    p.kind === "paragraph" && /^cv[.]entry[.]custom:[^.]+[.](title|description)$/.test(withoutContinuationOrdinal(p.id)));
  if (rows.length !== 2 || !rows[0].id.endsWith(".title") || !rows[1].id.endsWith(".description")) return;
  const edits = rows.map((row, i) => {
    const f = fields.get(row.id), m = native.fields.get(row.id), run = row.runs[0], style = run?.style;
    if (!f || f.lines !== 1 || !m?.laneWidthMm || m.row !== row || !style || row.runs.length !== 1 ||
        f.text !== run.text || !!style.bold !== (i === 0) || style.trackingPt || style.italic ||
        style.allCaps || row.align !== "left" || row.list || row.flowSurface || row.fieldControls) return;
    const pct = planMeasuredProjectAdvance(profile, i ? "description" : "title", f.text,
      Math.round(style.sizePt * 2), style.horizontalScalePct ?? 100, f.toLastOriginPt,
      f.firstWidthPt, m.laneWidthMm * 72 / 25.4);
    if (pct !== undefined) return { row, run, style, pct };
  });
  const [title, description] = edits;
  if (!title || !description) return;
  if (profile === "sunrise") {
    if (!applyMeasuredSunriseDescriptionAdvance(description.row)) return;
  } else {
    description.run.style = { ...description.style, horizontalScalePct: description.pct };
  }
  title.run.style = { ...title.style, horizontalScalePct: title.pct };
}

/** Fit measured short continuation reading fields to their native lanes.
 * The operation cannot change a Word row, reading order, font or line box. */
export function projectJointMeasuredTailOptics(part: DocumentPart, flow: Flow, template: "diagonal" | "sunrise") {
  const page = flow.measuredBaselinesByPage?.[1];
  if (part.id !== "cv" || part.layout.mode !== "classic" || !page || flow.pages !== 2 ||
      flow.freeReference || flow.measuredBaselinesByPage?.length !== 2) return;
  const cut = part.blocks.findIndex(b=>b.kind==="page-break"&&b.pageBreakBefore);
  if (cut<0 || part.blocks[cut].id!=="cv.classic.page.2" ||
      part.blocks.filter(b=>b.kind==="page-break").length!==1) return;
  const blocks=part.blocks.slice(cut+1);
  const sections=["sprachen","hobbys","staerken","referenzen"];
  if(blocks.length!==5 || blocks.some((b,i)=>b.kind!=="section" || b.startPage!==1 || b.width!=="full" ||
    !!b.contentIndentMm || (i<4 ? b.id!=="cv.section."+sections[i] : !b.id.startsWith("cv.section.custom:")))) return;
  const seen=new Map(page.map(f=>[f.id,f]));
  if(seen.size!==page.length) return;
  const effective={...part,blocks,page:{...part.page,margins:{...part.page.margins,top:part.page.margins.top+asMm(20)}}};
  const fitted=measureNativeFlow(effective,seen,true);
  if(!fitted) return;
  const chosen:{p:Paragraph,text:string,pitch:number}[]=[];
  for(const p of walkBlocks(blocks)) {
    if(p.kind!=="paragraph") continue;
    const pose=measuredTailPose(p,template);
    if(!pose) continue;
    const source=seen.get(p.id), normal=fitted.fields.get(p.id);
    if(!source || source.lines!==1 || !normal?.laneWidthMm ||
      !source.firstWidthPt || !source.toLastOriginPt ||
      Math.abs(normal.baseline/20-source.baselinePt)>4 ||
      !canUseMeasuredTailOptics(p,template,source.text,normal.pitch)) continue;
    const [halfSize,initial,,width,,bold]=pose;
    const faces=bold ? cvPinnedBoldWordAdvance(source.text,4) : cvPinnedRegularWordAdvance(source.text);
    const lane=normal.laneWidthMm*72/25.4;
    if(!faces || faces.length!==2 || source.firstWidthPt>=lane-8 ||
      faces.some(({full})=>full*halfSize/2*initial/100>=lane-5)) continue;
    const residual=(pct:number)=>faces.map(({prefix})=>Math.abs(prefix*halfSize/2*pct/100-source.toLastOriginPt!));
    const current=residual(initial), next=residual(width);
    if(next.some((v,i)=>v>current[i]+Math.min(2.5,source.toLastOriginPt!*.04)) ||
      next[0]+next[1]>=current[0]+current[1]) continue;
    chosen.push({p,text:source.text,pitch:normal.pitch});
  }
  if(chosen.length<(template==="diagonal"?7:6)) return;
  for(const {p,text,pitch} of chosen) useMeasuredTailOptics(p,template,text,pitch);
}

/** Keep the editable reference and language text aligned with its native
 * tail rows. Width is bounded by both installed and absent-font render paths. */
export function projectPlainEdelContinuationRoles(part: DocumentPart, flow: Flow, classic = false): void {
  const page = flow.measuredBaselinesByPage?.[1];
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.pages !== 2 ||
      flow.freeReference || flow.measuredBaselinesByPage?.length !== 2 || !page) return;
  const seam = part.blocks.findIndex(b => b.kind === "page-break" && b.pageBreakBefore);
  if (seam < 0 || part.blocks[seam].id !== "cv.classic.page.2") return;
  const blocks = part.blocks.slice(seam + 1);
  const regular = ["sprachen", "hobbys", "staerken", "referenzen"];
  if (blocks.length !== 5 || blocks.some((b, i) => b.kind !== "section" || b.startPage !== 1 ||
      b.width !== "full" || b.contentIndentMm ||
      (i < 4 ? b.id !== "cv.section." + regular[i] : !/^cv[.]section[.]custom:[^.]+$/.test(b.id))) ||
      walkBlocks(blocks).some(b => b.kind === "image")) return;
  const observed = new Map(page.map(f => [f.id, f]));
  if (observed.size !== page.length) return;
  const fields = new Map<string, Authored>();
  for (const b of walkBlocks(blocks)) if (b.kind === "paragraph") {
    const f = observed.get(withoutContinuationOrdinal(b.id));
    if (f) fields.set(b.id, { ...f, id: b.id });
  }
  const native = measureNativeFlow({ ...part, blocks, page: { ...part.page, margins: {
    ...part.page.margins, top: part.page.margins.top + asMm(20),
  }}}, fields, true);
  if (!native) return;
  const edits: Array<{p: Paragraph; w: Parameters<typeof canProjectContinuationBodyInk>[1]}> = [];
  for (const p of walkBlocks(blocks)) {
    if (p.kind !== "paragraph") continue;
    const role = /^cv[.]entry[.](sprachen|referenzen|custom):[^.]+[.](name|level|role|contact|place)$/.exec(p.id);
    const isList = classic && /^cv[.]entry[.](hobbys|staerken):[^.]+$/.test(p.id);
    const classicDate = classic && /^cv[.]entry[.]custom:[^.]+[.]date$/.test(p.id);
    if (!role && !isList && !classicDate) continue;
    const group = role?.[1] ?? (classicDate ? "custom" : "list");
    const field = role?.[2] ?? (classicDate ? "date" : "list");
    if (!(group === "sprachen" && (field === "name" || field === "level") ||
          group === "referenzen" && (field === "name" || field === "role" || field === "contact") ||
          group === "custom" && (field === "place" || (classic && field === "date")) || isList)) continue;
    const f = fields.get(p.id), m = native.fields.get(p.id), style = p.runs[0]?.style;
    if (!f || f.lines !== 1 || !m?.laneWidthMm || !f.firstWidthPt ||
        f.firstWidthPt > m.laneWidthMm * 72 / 25.4 - 10 || !style ||
        Math.abs(m.baseline / 20 - f.baselinePt) > 4.5) return;
    const narrow = field === "level" || field === "role" || field === "contact";
    if (narrow) {
      const sizes = cvPinnedRegularWordAdvance(f.text);
      if (!sizes || !f.toLastOriginPt || sizes.some(x => x.full * style.sizePt > m.laneWidthMm! * 72 / 25.4 - 5)) return;
    }
    const w: Parameters<typeof canProjectContinuationBodyInk>[1] = classic
      ? {text: f.text, pitch: m.pitch, profile: "plain-classic-tail",
          lift: isList ? 4 : field === "date" ? 1 : group === "referenzen" || field === "level" ? 3 : 2,
          advancePct: isList || field === "date" ? undefined : group === "sprachen" ?
            field === "name" ? 97 : 93 : group === "referenzen" ?
              field === "name" ? 99 : field === "role" ? 94 : 96 : 97}
      : {text: f.text, pitch: m.pitch, lift: field === "place" ? 1 : field === "contact" ? 3 : 2,
          profile: "plain-edel-tail", ...(narrow ? {advancePct: field === "contact" ? 95 as const : 91 as const} : {})};
    if (!canProjectContinuationBodyInk(p,w)) return;
    edits.push({p,w});
  }
  if (edits.length !== (classic ? 13 : 8)) return;
  for (const {p,w} of edits) applyVerifiedContinuationBodyInk(p,w);
}

/** Preserve paragraphs and native line boxes while fitting a measured
 * author-owned single-line reading run in both native Word font paths. */
export function projectJointOpeningReadingWidth(part: DocumentPart, flow: Flow, template: string): void {
  const stockSchool: Record<string, number> = {
    human: 102, terracotta: 102, warm2: 102, warm3: 102, prism: 102, horizon: 99, gallery: 99,
  };
  const stockPractice: Record<string, readonly number[]> = {
    freundlich: [99], colorful: [94, 97], sonne: [99], warm2: [99], warm3: [99], prism: [99],
  };
  if (!Object.hasOwn(stockSchool, template) && !Object.hasOwn(stockPractice, template)) return;
  const page = flow.measuredBaselinesByPage?.[0];
  const cut = part.blocks.findIndex(b => b.kind === "page-break" && b.pageBreakBefore);
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.pages !== 2 || flow.freeReference ||
      flow.measuredBaselinesByPage?.length !== 2 || !page || cut < 0 ||
      part.blocks[cut].id !== "cv.classic.page.2" ||
      part.blocks.filter(b => b.kind === "page-break").length !== 1) return;
  const opening = part.blocks.slice(0, cut);
  const practice = opening.at(-1);
  const school = opening.find(b => b.id === "cv.section.schule");
  if (practice?.kind !== "section" || practice.id !== "cv.section.erfahrung" || practice.width !== "full" ||
      practice.contentIndentMm || practice.blocks.length !== 8 || school?.kind !== "section" ||
      school.width !== "full" || school.contentIndentMm || school.blocks.length !== 1 ||
      walkBlocks(opening).some(b => b.kind === "image" || b.kind === "paragraph-frame")) return;
  const observed = new Map(page.map(f => [f.id, f]));
  if (observed.size !== page.length) return;
  const native = measureNativeFlow({ ...part, blocks: opening }, observed, true);
  if (!native || native.bottom > twips(part.page.heightMm - 4)) return;
  for (const f of page) {
    const match = /^cv[.]entry[.](schule|erfahrung):[^.]+[.]description$/.exec(f.id);
    if (!match || f.lines !== 1 || !f.toLastOriginPt || f.toLastOriginPt < 45 ||
        !f.firstWidthPt || f.firstWidthPt <= f.toLastOriginPt) continue;
    const field = native.fields.get(f.id), p = field?.row, r = p?.runs[0], style = r?.style;
    if (!field?.laneWidthMm || !p || !style || p.role !== "body" || p.align !== "left" ||
        p.runs.length !== 1 || r.text !== f.text || p.list || p.flowSurface || p.fieldControls ||
        p.controlPlacement || p.bottomRule || !p.exactLineHeightPt || style.bold || style.italic ||
        style.underline || style.backgroundColor || style.allCaps || style.trackingPt ||
        style.baselineLiftHalfPt !== undefined || Math.abs(field.baseline / 20 - f.baselinePt) > 3) continue;
    const current = style.horizontalScalePct ?? 100;
    if (match[1] === "schule" ? stockSchool[template] !== current : !stockPractice[template]?.includes(current)) continue;
    const faces = cvRegularNativeAdvance(f.text, 12);
    const lane = field.laneWidthMm * 72 / 25.4;
    const size = Math.round(style.sizePt * 2) / 2;
    if (faces?.length !== 2 || size < 9 || size > 12 || lane - f.firstWidthPt < 8 ||
        faces.some(x => x.full * size * current / 100 > lane - 4)) continue;
    const [trebuchet, fallback] = faces.map(x => x.prefix * size * current / 100);
    // Measured glyph origins can be modestly narrower than the unkerned
    // table. Bias toward retaining slightly more room before quantising.
    const authoredPrefix = f.toLastOriginPt;
    const target = authoredPrefix + .004 * authoredPrefix;
    const factor = Math.max(.92, Math.min(.985, target / (.65 * trebuchet + .35 * fallback)));
    const width = Math.max(90, Math.round(current * factor));
    if (width >= current || [trebuchet, fallback].some(w =>
      w - authoredPrefix < 1.8 ||
      Math.abs(w * width / current - authoredPrefix) > w - authoredPrefix - .45)) continue;
    r.style = { ...style, horizontalScalePct: width };
  }
}

/** Optical adjustment within an existing, editable first-sheet practice row.
 * Profiles are bounded against both target faces; the measured model below
 * rejects custom, wrapped, short, or structurally different practice tables. */
const openingPracticeInkCohorts = {
  broadCompact: { date: -2, description: -1 },
  narrowEarlyDate: { date: -3, place: -1, description: -2 },
  sunriseStock: { date: -1, place: -1, description: -1 },
  measuredDateLine: { date: -2 },
  neutralExactDateLine: { date: -2 },
  studio3Description: { description: -2 },
  horizonDescription: { description: -1 },
  auroraDescription: { description: 1 },
  ledgerDescription: { description: 1 },
  coveDescription: { description: 1 },
} satisfies Record<string, Partial<Record<PracticeInkRole, number>>>;

export function projectTwoPageOpeningPracticeInk(
  part: DocumentPart,
  flow: Flow,
  cohort: keyof typeof openingPracticeInkCohorts,
): void {
  const page = flow.measuredBaselinesByPage?.[0];
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.pages !== 2 ||
      flow.measuredBaselinesByPage?.length !== 2 || !page || flow.freeReference) return;
  const seams = part.blocks.flatMap((b, i) => b.kind === "page-break" ? [i] : []);
  if (seams.length !== 1 || part.blocks[seams[0]].id !== "cv.classic.page.2") return;
  const opening = part.blocks.slice(0, seams[0]);
  const practice = opening.at(-1);
  if (practice?.kind !== "section" || practice.id !== "cv.section.erfahrung" ||
      practice.startPage !== 1 || practice.width !== "full" || practice.contentIndentMm ||
      practice.blocks.length < 7 || practice.blocks.length > 9 ||
      walkBlocks(opening).some(b => b.kind === "image")) return;
  const authored = new Map(page.map(f => [f.id, f]));
  if (authored.size !== page.length) return;
  const geometry = measureNativeFlow({ ...part, blocks: opening }, authored, true);
  if (!geometry || geometry.bottom > twips(part.page.heightMm - 4)) return;
  const profile: Partial<Record<PracticeInkRole, number>> = openingPracticeInkCohorts[cohort];
  const measuredRoleCohort=cohort==="studio3Description" ? "studio3" :
    cohort==="horizonDescription" ? "horizon" : cohort==="auroraDescription" ? "aurora" :
    cohort==="ledgerDescription" ? "ledger" : cohort==="coveDescription" ? "cove" : undefined;
  const pairedEdits: Array<{p:Paragraph; proof:Parameters<typeof applyOpeningRoleOptics>[1]}>=[];
  const edits: Array<{ p: Paragraph; proof: Parameters<typeof applyOpeningPracticeInk>[1] }> = [];
  const seen = new Map<PracticeInkRole, number>();
  for (const entry of practice.blocks) {
    const table = entry.kind === "entry" && entry.blocks.length === 1 ? entry.blocks[0] : undefined;
    if (table?.kind !== "table" || table.id !== entry.id + ".dateRail" || table.position ||
        table.bodyBoundary || table.compactReadingBoundaries !== "one-twip" ||
        table.rows.length !== 1 || table.rows[0].cellDecorations || table.rows[0].cellRowSpans ||
        table.rows[0].cells.length !== 2) return;
    const [date, body] = table.rows[0].cells;
    if (date.length !== 1 || body.length !== 3) return;
    for (const p of [...date, ...body]) {
      if (p.kind !== "paragraph") return;
      const role = openingPracticeInkRole(p.id);
      if (!role || p.id !== entry.id + "." + role) return;
      const lift = profile[role];
      // A separately certified narrow-width run already owns its optical
      // properties. Do not disturb that serializer proof.
      if (!lift || ((cohort === "sunriseStock" || measuredRoleCohort) &&
          (p.runs[0]?.style.horizontalScalePct ?? 100) < 90)) continue;
      const f = authored.get(p.id), native = geometry.fields.get(p.id);
      if (!f || !native || f.lines !== 1 || !Number.isFinite(f.baselinePt) ||
          !f.firstWidthPt || f.firstWidthPt < 12 || !native.laneWidthMm ||
          f.firstWidthPt > native.laneWidthMm * 72 / 25.4 - 4 ||
          Math.abs(native.baseline - f.baselinePt * 20) > 150) continue;
      const style = p.runs[0]?.style;
      const neutralLine=cohort==="neutralExactDateLine";
      const dateProfile = cohort === "measuredDateLine" || neutralLine;
      if(neutralLine) {
        const delta=native.baseline/20-f.baselinePt;
        if(role!=="date" || !style || style.italic || style.bold || style.trackingPt ||
          style.color!=="5D5D5D" || style.horizontalScalePct || Math.round(style.sizePt*2)!==20 ||
          f.weight!=="400" || f.color!=="rgb(93, 93, 93)" || native.pitch!==239 ||
          delta < -1.7 || delta > -.65) continue;
      }
      if (dateProfile && (role !== "date" || !style || style.bold || style.trackingPt ||
          ![238,239,264].includes(native.pitch) ||
          Math.abs(native.baseline / 20 - f.baselinePt) > 4 ||
          p.runs.length !== 1 || f.firstWidthPt < 19)) continue;
      const proof = { text: f.text, pitch: native.pitch, lift,
        ...(dateProfile ? {profile: "measured-date-line" as const} : {}) };
      if (measuredRoleCohort) {
        const style=p.runs[0]?.style, oldWidth=style?.horizontalScalePct;
        const expectsPriorLift=measuredRoleCohort==="aurora" || measuredRoleCohort==="ledger";
        if(!style || p.runs.length!==1 ||
           style.baselineLiftHalfPt!==(expectsPriorLift?1:undefined) ||
           !f.toLastOriginPt || f.toLastOriginPt<90 ||
           f.firstWidthPt>native.laneWidthMm*72/25.4-9) continue;
        const pairs=cvRegularNativeAdvance(f.text,14);
        if(!pairs || pairs.length!==2 ||
           pairs.some(face=>face.full*style.sizePt*(oldWidth??100)/100 >
             native.laneWidthMm!*72/25.4-3)) continue;
        const paired:Parameters<typeof applyOpeningRoleOptics>[1]={...proof,cohort:measuredRoleCohort,observedLines:1,
          oldLift:style.baselineLiftHalfPt,oldWidth,factor:(oldWidth??100)===90?100:99};
        if(!canApplyOpeningRoleOptics(p,paired))continue;
        pairedEdits.push({p,proof:paired});
        seen.set(role,(seen.get(role)??0)+1);
        continue;
      }
      if (!canApplyOpeningPracticeInk(p, proof)) continue;
      seen.set(role, (seen.get(role) ?? 0) + 1);
      edits.push({ p, proof });
    }
  }
  if (Object.keys(profile).some(role => (seen.get(role as PracticeInkRole) ?? 0) < 6)) return;
  for (const { p, proof } of edits) applyOpeningPracticeInk(p, proof);
  for (const { p, proof } of pairedEdits) applyOpeningRoleOptics(p, proof);
}

/** Lift only titles on Aurora's verified, full-width opening practice rail.
 * The editable text moves half a point; line boxes and dates are unchanged. */
export function projectAuroraPracticeTitleInk(part: DocumentPart, flow: Flow, wordTextFont: string): void {
  if (wordTextFont !== "Trebuchet MS") return;
  const page = flow.measuredBaselinesByPage?.[0];
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.pages !== 2 ||
      flow.measuredBaselinesByPage?.length !== 2 || !page || flow.freeReference) return;
  const seam = part.blocks.findIndex(b => b.kind === "page-break");
  if (seam < 0 || part.blocks[seam].id !== "cv.classic.page.2" ||
      part.blocks.slice(seam + 1).some(b => b.kind === "page-break")) return;
  const opening = part.blocks.slice(0, seam), practice = opening.at(-1);
  if (practice?.kind !== "section" || practice.id !== "cv.section.erfahrung" ||
      practice.width !== "full" || practice.startPage !== 1 || practice.contentIndentMm ||
      practice.blocks.length !== 8 || walkBlocks(opening).some(b => b.kind === "image")) return;
  const authored = new Map(page.map(f => [f.id, f]));
  if (authored.size !== page.length) return;
  const native = measureNativeFlow({ ...part, blocks: opening }, authored, true);
  if (!native || native.bottom > twips(part.page.heightMm - 4)) return;
  const titles = walkBlocks(practice.blocks).filter((row): row is Paragraph =>
    row.kind === "paragraph" && openingPracticeInkRole(row.id) === "title");
  if (titles.length !== practice.blocks.length) return;
  const edits = [];
  for (const row of titles) {
    const f = authored.get(row.id), measured = native.fields.get(row.id);
    const style = row.runs[0]?.style;
    if (!f || !measured || measured.pitch !== 281 || !measured.laneWidthMm || !style?.bold ||
        style.font !== "Arial" || Math.round(style.sizePt * 2) !== 21 ||
        (style.horizontalScalePct ?? 100) < 100 || (style.horizontalScalePct ?? 100) > 112 ||
        f.lines !== 1 || !f.firstWidthPt || f.firstWidthPt < 40 ||
        f.firstWidthPt > measured.laneWidthMm * 72 / 25.4 - 12 ||
        !Number.isFinite(f.baselinePt) || Math.abs(measured.baseline - 20 * f.baselinePt) > 120) return;
    const proof = { text: f.text, pitch: measured.pitch, lift: 1 };
    if (!canApplyOpeningPracticeInk(row, proof)) return;
    edits.push({ row, proof });
  }
  for (const { row, proof } of edits) applyOpeningPracticeInk(row, proof);
}

/** The stock Neon follow-up sheet uses five fixed native rubric flows. Adjust
 * ink within verified lines only; the headers, columns and bullet geometry
 * remain where the author put them. */
export function projectNeonContinuationOptics(part: DocumentPart, flow: Flow, cohort: "neon" | "modern" | "violetPulse" | "studio3" | "warm3" | "ribbon" | "freundlich" = "neon"): void {
  const page = flow.measuredBaselinesByPage?.[1];
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.pages !== 2 ||
      flow.measuredBaselinesByPage?.length !== 2 || !page || flow.freeReference) return;
  const seams = part.blocks.flatMap((b, i) => b.kind === "page-break" ? [i] : []);
  if (seams.length !== 1 || part.blocks[seams[0]].id !== "cv.classic.page.2") return;
  const blocks = part.blocks.slice(seams[0] + 1);
  const sections = blocks.filter((b): b is Extract<DocBlock, { kind: "section" }> => b.kind === "section");
  const labels = sections.map(s => withoutContinuationOrdinal(s.id).replace(/^cv\.section\./, "").split(":")[0]);
  if (labels.join() !== "sprachen,hobbys,staerken,referenzen,custom" ||
      sections.some(s => s.width !== "full" || s.startPage !== 1 || s.contentIndentMm) ||
      walkBlocks(blocks).some(b => b.kind === "image" || b.kind === "page-break")) return;
  const source = new Map(page.map(a => [a.id, a]));
  if (source.size !== page.length) return;
  const authored = new Map<string, Authored>();
  const paragraphs = (b: DocBlock[]) => walkBlocks(b).filter((p): p is Paragraph => p.kind === "paragraph");
  for (const p of paragraphs(blocks)) {
    const a = source.get(withoutContinuationOrdinal(p.id));
    if (a) authored.set(p.id, { ...a, id: p.id });
  }
  const geometry = measureNativeFlow({ ...part, blocks }, authored, true);
  if (!geometry || geometry.bottom > twips(part.page.heightMm - 4)) return;
  const selects = sections.map(s => paragraphs(s.blocks));
  const tails = selects.map(ps => ps.map(p => withoutContinuationOrdinal(p.id).split(".").at(-1)));
  if (selects.map(ps => ps.length).join() !== "4,2,2,3,4" ||
      tails[0].join() !== "name,level,name,level" || tails[3].join() !== "name,role,contact" ||
      tails[4].join() !== "date,title,place,description") return;
  const profiles = {
    neon: { shifts: [[1,1,-1,0],[1,2],[1,1],[1,1,1],[0,0,1,1]], factor: 100 },
    modern: { shifts: [[0,0,1,1],[2,1],[1,2],[1,1,1],[0,0,1,1]], factor: 97 },
    violetPulse: { shifts: [[-1,1,-1,1],[0,-1],[0,0],[-1,0,0],[-1,0,1,0]], factor: 99 },
    studio3: { shifts: [[1,1,0,0],[1,1],[1,1],[1,1,1],[-1,1,0,-1]], factor: 98 },
    warm3: { shifts: [[-1,-1,-1,0],[0,0],[0,0],[0,-1,0],[-2,0,0,-1]], factor: 96 },
    ribbon: { shifts: [[-1,-1,-1,0],[0,0],[0,0],[0,-1,0],[-2,0,0,-1]], factor: 96 },
    freundlich: { shifts: [[-1,-1,-1,-1],[0,0],[0,-1],[-2,-1,-1],[-2,-2,-1,-1]], factor: 96 },
  } as const;
  const { shifts: rows, factor } = profiles[cohort];
  const edits: { p: Paragraph; w: Parameters<typeof applyNeonContinuationOptics>[1] }[] = [];
  const add = (p: Paragraph | undefined, lift: number) => {
    if (!p || (!lift && factor === 100)) return false;
    const f = authored.get(p.id), native = geometry.fields.get(p.id);
    if (!f || !native || f.lines !== 1 || !Number.isFinite(f.baselinePt) ||
        !f.firstWidthPt || f.firstWidthPt < (cohort === "neon" ? 8 : 12) || !native.laneWidthMm ||
        f.firstWidthPt > native.laneWidthMm * 72 / 25.4 - 2 ||
        Math.abs(native.baseline - f.baselinePt * 20) > 180) return false;
    const oldScale = p.runs[0]?.style.horizontalScalePct;
    if (factor !== 100 && ((oldScale ?? 100) < 92 || (oldScale ?? 100) > 104)) return false;
    const narrowed = factor !== 100 ? {
      oldScale, newScale: Math.round((oldScale ?? 100) * factor / 100),
      cohort: cohort === "neon" ? undefined : cohort,
    } : {};
    const w = { text: f.text, pitch: native.pitch, lift, ...narrowed };
    if (!canApplyNeonContinuationOptics(p, w)) return false;
    edits.push({ p, w });
    return true;
  };
  // These two palettes have separately authored display runs. Keep their
  // native advance and ink untouched rather than scaling them as body text.
  const warm = cohort === "warm3" || cohort === "ribbon";
  let keptWide = 0;
  for (const [i, ps] of selects.entries()) {
    for (const [j, p] of ps.entries()) {
      if (warm && ((i === 0 && (j === 0 || j === 2)) || (i === 3 && j === 0) || (i === 4 && j === 1))) {
        const expected = i === 0 ? 116 : i === 3 ? 123 : 129;
        const f = authored.get(p.id);
        if (p.runs.length !== 1 || p.runs[0].style.horizontalScalePct !== expected ||
            !f || f.lines !== 1 || f.text !== p.runs[0].text) return;
        keptWide++;
        continue;
      }
      if ((rows[i][j] || factor !== 100) && !add(p, rows[i][j])) return;
    }
  }
  if (keptWide !== (warm ? 4 : 0) || edits.length !== (cohort === "neon" ? 12 : 15 - keptWide)) return;
  // Maintain the original Neon cohort, without broadening heading permissions.
  if (cohort === "neon") {
    add(sections[3].heading, -1);
    add(sections[4].heading, -1);
  }
  for (const { p, w } of edits) applyNeonContinuationOptics(p, w);
}

/** Cross-render optical alignment for the stock editable opening. No page,
 * line box, margin, table geometry, control or user font is rewritten. */
export function projectPairedOpeningRoleOptics(part: DocumentPart, flow: Flow, cohort: OpeningRole): void {
  const page = flow.measuredBaselinesByPage?.[0];
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.pages !== 2 ||
      flow.measuredBaselinesByPage?.length !== 2 || !page || flow.freeReference) return;
  const seams = part.blocks.flatMap((b, i) => b.kind === "page-break" ? [i] : []);
  if (seams.length !== 1 || part.blocks[seams[0]].id !== "cv.classic.page.2") return;
  const opening = part.blocks.slice(0, seams[0]);
  const practice = opening.at(-1);
  const school = opening.at(-2);
  if (practice?.kind !== "section" || practice.id !== "cv.section.erfahrung" ||
      school?.kind !== "section" || school.id !== "cv.section.schule" ||
      [practice, school].some(b => b.width !== "full" || b.startPage !== 1 || b.contentIndentMm) ||
      practice.blocks.length < 7 || practice.blocks.length > 9 ||
      school.blocks.length !== 1 || walkBlocks(opening).some(b => b.kind === "image")) return;
  const authored = new Map(page.map(f => [f.id, f]));
  if (authored.size !== page.length) return;
  const native = measureNativeFlow({ ...part, blocks: opening }, authored, true);
  if (!native || native.bottom > twips(part.page.heightMm - 4)) return;
  const descriptionPhase = () => {
    const configs = {
      studio: { lines: 2, pitch: 263, selection: 8, intercept: 1, extent: 5, min: 0, max: 3 },
      terracotta: { lines: 2, pitch: 263, selection: 8, intercept: 0, extent: 4.8, min: 0, max: 3 },
      human: { lines: 1, pitch: 263, selection: 8, intercept: -.75, extent: 4.52, min: -1, max: 3 },
    } as const;
    if (cohort !== "studio" && cohort !== "terracotta" && cohort !== "human") return;
    const profile = configs[cohort];
    // Match the stock evidence before changing run phase. Line boxes,
    // run width, automatic wrapping and text content remain shared.
    const descriptions = page.filter(f => /^cv\.entry\.erfahrung:[^.]+\.description$/.test(f.id));
    if (descriptions.length !== practice.blocks.length) return;
    const studioOneLine = cohort === "studio" && descriptions.every(f => f.lines === 1);
    if (!studioOneLine && descriptions.length !== 8) return;
    const observedLines = studioOneLine ? 1 : profile.lines;
    const observed = descriptions.filter(f => f.lines === observedLines).sort((a,b) => a.baselinePt-b.baselinePt);
    if (observed.length !== (studioOneLine ? descriptions.length : profile.selection)) return;
    const span = observed.at(-1)!.baselinePt - observed[0].baselinePt;
    if (!Number.isFinite(span) || span < (studioOneLine ? 240 : 270) || span > 530) return;
    const cohortRows = observed.flatMap((f, index) => {
      const field = native.fields.get(f.id);
      if (!field || field.pitch !== profile.pitch || !field.laneWidthMm ||
          !f.firstWidthPt || f.firstWidthPt > field.laneWidthMm * 72 / 25.4 - 4 ||
          !Number.isFinite(f.baselinePt) || Math.abs(field.baseline / 20 - f.baselinePt) > 10) return [];
      const p = field.row, style = p.runs[0]?.style, text = p.runs.map(run => run.text).join("");
      if (!style || normalize(f.text) !== normalize(text) || f.text.length < 32) return [];
      const preceding = index ? observed[index-1] : undefined;
      if (preceding && (f.baselinePt - preceding.baselinePt < 32 ||
        f.baselinePt - preceding.baselinePt > 90)) return [];
      const phase = (f.baselinePt - observed[0].baselinePt) / span;
      if (studioOneLine && (!/^(Arial|Trebuchet MS)$/.test(style.font) || style.sizePt !== 10.5 ||
        style.baselineLiftHalfPt !== undefined || style.bold || style.trackingPt ||
        (style.horizontalScalePct ?? 100) > 103)) return [];
      // Studio's measured one-line descriptions use an exact editable line
      // box. The stock native baseline sits low against the rendered ink;
      // raise only the regular run, without changing the line box or width.
      const lift = studioOneLine ? 2
        : Math.max(profile.min, Math.min(profile.max, Math.round(profile.intercept + phase * profile.extent)));
      const proof = { cohort, text, pitch: field.pitch, observedLines,
        oldLift: style.baselineLiftHalfPt, oldWidth: style.horizontalScalePct, lift, factor: 100 };
      return canApplyOpeningRoleOptics(p, proof.lift ? proof : { ...proof, lift: 1 }) ? [{ p, proof }] : [];
    });
    if (cohortRows.length === observed.length)
      for (const { p, proof } of cohortRows)
        if (proof.lift) applyOpeningRoleOptics(p, proof);
  };
  if (cohort === "terracotta" || cohort === "human") {
    descriptionPhase();
    return;
  }

  type Adjustment = readonly [lift: number, factor: number];
  const fixed: Record<string, Adjustment> = cohort === "klassisch" ? {
    "cv.documentTitle": [1,100], "cv.person.name": [-2,96],
    "cv.person.address": [2,100], "cv.person.place": [2,100],
    "cv.person.phone": [3,100], "cv.person.email": [3,100], "cv.person.geburtsdatum": [3,100],
    "cv.section.schule.heading": [0,97], "cv.section.erfahrung.heading": [0,96],
  } : cohort === "colorful" ? {
    "cv.documentTitle": [-3,103], "cv.person.name": [-3,100],
    "cv.person.address": [-3,96], "cv.person.place": [-3,100],
    "cv.person.phone": [-3,100], "cv.person.email": [-3,100], "cv.person.geburtsdatum": [-3,100],
    "cv.section.schule.heading": [-3,100],
  } : cohort === "edelDark" ? {
    "cv.documentTitle": [2,100], "cv.person.address": [1,100], "cv.person.place": [1,100],
    "cv.person.phone": [3,100], "cv.person.email": [2,100], "cv.person.geburtsdatum": [3,100],
  } : cohort === "blockig" ? {
    "cv.documentTitle": [2,100], "cv.person.name": [-2,100],
    "cv.person.address": [1,96], "cv.person.geburtsdatum": [3,100],
    "cv.section.schule.heading": [1,100], "cv.section.erfahrung.heading": [1,100],
  } : cohort === "studio" ? {
    "cv.documentTitle": [0,96], "cv.person.phone": [3,100],
    "cv.person.email": [3,100], "cv.person.geburtsdatum": [2,100],
    "cv.section.schule.heading": [-3,100], "cv.section.erfahrung.heading": [-3,100],
  } : cohort === "violetPulse" ? {
    "cv.documentTitle": [2,100], "cv.person.name": [-2,96], "cv.person.address": [1,96],
  } : {
    "cv.documentTitle": [2,100], "cv.person.address": [1,100],
    "cv.person.geburtsdatum": [3,100], "cv.section.schule.heading": [-1,100],
  };
  const fieldRoles = ["date", "title", "place", "description"];
  const body: Record<string, readonly Adjustment[]> = cohort === "klassisch" ? {
    schule: [[1,100],[1,96],[1,100],[1,99]],
    erfahrung: [[0,98],[1,96],[1,96],[1,99]],
  } : cohort === "colorful" ? {
    schule: [[-3,100],[-2,100],[-2,97],[-3,96]],
    erfahrung: [[-1,100],[1,100],[1,96],[0,97]],
  } : cohort === "edelDark" ? {
    schule: [[2,100],[2,96],[2,96],[2,100]],
    erfahrung: [[0,100],[1,96],[2,96],[1,100]],
  } : cohort === "blockig" ? {
    schule: [[-1,100],[0,100],[0,97],[-1,96]],
    erfahrung: [[-1,100],[0,100],[0,96],[-1,100]],
  } : cohort === "studio" ? {
    schule: [[-1,100],[0,100],[1,100],[1,96]],
    erfahrung: [[0,100],[0,100],[0,100],[0,100]],
  } : cohort === "violetPulse" ? {
    schule: [[-2,100],[-1,96],[-1,97],[-1,96]],
    erfahrung: [[0,100],[0,96],[0,96],[-1,100]],
  } : {
    schule: [[-2,100],[-2,100],[-2,96],[-2,100]],
    erfahrung: [[0,100],[0,100],[0,96],[-1,100]],
  };
  // A shortened line must still be the same authored text and fully fit in
  // the already-measured cell. Require the native role and existing block
  // arrangement before using the single cross-render cohort.
  const edits: { p: Paragraph; proof: Parameters<typeof applyOpeningRoleOptics>[1] }[] = [];
  let requestedRows = 0;
  const groups = new Set<string>();
  // Edge's first title is already close to the visible target. Give only the
  // later proven title rows the small lead that their measured sequence needs.
  const useMeasuredTitleSpan = cohort === "edge" || cohort === "studio" || cohort === "violetPulse";
  const titleBaselines = useMeasuredTitleSpan ? page.filter(f => f.lines === 1 &&
      /^cv\.entry\.erfahrung:[^.]+\.title$/.test(f.id)).map(f => f.baselinePt).sort((x,y) => x-y) : [];
  const titleSpan = titleBaselines.length > 1 ? titleBaselines.at(-1)! - titleBaselines[0] : 0;
  if (useMeasuredTitleSpan && (titleBaselines.length !== practice.blocks.length || titleSpan < 220 || titleSpan > 540 ||
      titleBaselines.some((p, i) => !Number.isFinite(p) || i > 0 && p - titleBaselines[i - 1] < 20))) return;

  for (const p of walkBlocks(opening)) {
    if (p.kind !== "paragraph") continue;
    const match = /^cv\.entry\.(schule|erfahrung):[^.]+\.(date|title|place|description)$/.exec(p.id);
    const f = authored.get(p.id), line = native.fields.get(p.id), style = p.runs[0]?.style;
    let adjustment: Adjustment | undefined = fixed[p.id] ??
      (match ? body[match[1]][fieldRoles.indexOf(match[2])] : undefined);
    if (match?.[1] === "erfahrung" && useMeasuredTitleSpan && f?.lines === 1) {
      const phase = (f.baselinePt - titleBaselines[0]) / titleSpan;
      const role = match[2];
      if (cohort === "edge" && role === "title") adjustment = [phase > 0.42 ? -2 : 0, 100];
      if (cohort === "studio") {
        if (role === "date") adjustment = [phase < 0.3 ? -1 : phase > 0.76 ? 2 : 0, 100];
        if (role === "title" && phase > 0.38) adjustment = [phase > 0.76 ? 3 : 2, 100];
        if (role === "place") adjustment = [phase > 0.52 ? 3 : phase > 0.38 ? 2 : 1, 100];
      }
      if (cohort === "violetPulse") {
        if (role === "date") adjustment = [phase > 0.42 ? -2 : -1, 100];
        if (role === "title") adjustment = [phase > 0.42 ? -1 : 0, 96];
        if (role === "place") adjustment = [phase < 0.23 ? 1 : phase > 0.76 ? -1 : 0, 96];
      }
    }
    if (import.meta.env.VITE_CV_EDGE_SCHOOL_ADVANCE_PILOT==="1" && cohort==="edge" &&
        match?.[1]==="schule" && match[2]==="description" && f?.lines===1 &&
        p.runs.length===1 && style && !style.bold && !style.trackingPt &&
        style.horizontalScalePct===99 && style.baselineLiftHalfPt===undefined &&
        line?.pitch===291 && line.laneWidthMm && Math.round(style.sizePt*2)===24 &&
        Number.isFinite(f.firstWidthPt) && f.firstWidthPt!>=105 &&
        normalize(f.text)===normalize(p.runs[0].text)) {
      const nativeWidths=cvRegularNativeAdvance(p.runs[0].text,22)?.map(x=>x.full*12);
      const observed=f.firstWidthPt!;
      const room=line.laneWidthMm*(72/25.4);
      if (nativeWidths?.length===2 && nativeWidths.every(w=>w*.99-observed>=7 &&
        w*.99-observed<=24 && w*.95>=observed+.4 && w*.99<room-12))
        adjustment=[-2,96];
    }
    if (!adjustment) continue;
    const [lift, scale] = adjustment;
    const text = p.runs.map(run => run.text).join("");
    if (!f || !line || !style || f.lines !== 1 || !f.firstWidthPt || f.firstWidthPt < 10 ||
        !Number.isFinite(f.baselinePt) || normalize(f.text) !== normalize(text)) continue;
    const oldScale = style.horizontalScalePct ?? 100;
    // An existing 89% fit witness owns that line and prohibits moving its
    // ink. Never alter it or ask the normal serializer for a sub-90% run.
    if (oldScale < 90) continue;
    const factor = Math.round(oldScale * scale / 100) < 90 ? 100 : scale;
    if (line.laneWidthMm !== undefined && f.firstWidthPt * (factor / 100) > line.laneWidthMm * 72 / 25.4 - 1) continue;
    const proof = { cohort, text, pitch: line.pitch, observedLines: 1 as const,
      oldLift: style.baselineLiftHalfPt, oldWidth: style.horizontalScalePct, lift, factor };
    if (!canApplyOpeningRoleOptics(p, proof)) continue;
    if (match?.[1] === "erfahrung") requestedRows++;
    groups.add(match?.[1] ?? (p.id.startsWith("cv.person.") ? "contact" : "heading"));
    edits.push({ p, proof });
  }
  const minimum = cohort === "studio" ? [17, 10] : cohort === "edge" ? [20, 14] : [23, 16];
  if (edits.length < minimum[0] || requestedRows < minimum[1] || !groups.has("contact") || !groups.has("schule")) return;
  for (const { p, proof } of edits) applyOpeningRoleOptics(p, proof);
  descriptionPhase();
}


/** A stock opening title still lives in its editable native cell. Its exact
 * authored line and original native advance prove that only ink width may
 * change; no type size, font, line-box, content, or page flow is involved. */
export function projectReconciledOpeningTitleAdvance(
  part: DocumentPart, flow: Flow, cohort: "welle" | "monoLuxe" | "edelDark" | "violetPulse" | "edel" | "pastell" | "klassisch",
  edelTitleLift = false,
): void {
  const page = flow.measuredBaselinesByPage?.[0];
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.pages !== 2 || !page ||
      flow.freeReference || flow.measuredBaselinesByPage?.length !== 2) return;
  const seams = part.blocks.flatMap((block,index) => block.kind === "page-break" ? [index] : []);
  if (seams.length !== 1 || part.blocks[seams[0]].id !== "cv.classic.page.2") return;
  const opening = part.blocks.slice(0,seams[0]), practice = opening.at(-1);
  if (practice?.kind !== "section" || practice.id !== "cv.section.erfahrung" ||
      practice.width !== "full" || practice.startPage !== 1 || practice.contentIndentMm ||
      practice.blocks.length !== 8 || walkBlocks(opening).some(b => b.kind === "image")) return;
  const authored = new Map(page.map(f => [f.id, f]));
  if (authored.size !== page.length) return;
  const native = measureNativeFlow({ ...part, blocks: opening }, authored, true);
  if (!native || native.bottom > twips(part.page.heightMm - 4)) return;
  const measuredTitles = page.filter(f => /^cv\.entry\.erfahrung:[^.]+\.title$/.test(f.id));
  if (measuredTitles.length !== practice.blocks.length) return;
  const titles = measuredTitles.flatMap((f) => {
    const field = native.fields.get(f.id);
    if (!field || f.lines !== 1 || !f.firstWidthPt || !Number.isFinite(f.baselinePt) ||
        f.firstWidthPt < 28 || !field.laneWidthMm ||
        f.firstWidthPt > field.laneWidthMm * 72 / 25.4 - 8 ||
        Math.abs(field.baseline / 20 - f.baselinePt) > 10) return [];
    const p = field.row, style = p.runs[0]?.style, text = p.runs.map(r => r.text).join("");
    if (!style || normalize(text) !== normalize(f.text) || !style.bold) return [];
    // The stock serif layouts keep their original native line box and
    // font while matching the measured text run. Reject any title whose
    // advance is unsafe in either installed or fallback face.
    const factor = cohort === "klassisch" ? 96 : cohort === "monoLuxe" || cohort === "edelDark" ? 91 : 92;
    if (cohort === "edel" || cohort === "pastell" || cohort === "klassisch") {
      const faces = cvPinnedBoldWordAdvance(text, 13);
      const authoredPrefix = f.toLastOriginPt, lane = field.laneWidthMm * 72 / 25.4;
      if (!faces || !authoredPrefix || authoredPrefix < 45 || style.trackingPt ||
          p.runs.length !== 1 || f.firstWidthPt <= authoredPrefix || lane - f.firstWidthPt < 12) return [];
      const size = Math.round(style.sizePt * 2) / 2, scale = (style.horizontalScalePct ?? 100) / 100;
      const newScale = Math.round(scale * factor) / 100;
      if (faces.some(({ prefix, full }) => {
        const before = size * scale * prefix - authoredPrefix;
        return size * scale * full > lane - 8 || before < 1 ||
          Math.abs(size * newScale * prefix - authoredPrefix) > before + .5;
      })) return [];
    }
    const proof = { cohort, text, pitch: field.pitch, observedLines: 1 as const,
      oldLift: style.baselineLiftHalfPt, oldWidth: style.horizontalScalePct,
      lift: 0, ...(edelTitleLift && cohort === "edelDark" && style.baselineLiftHalfPt === undefined &&
        style.horizontalScalePct === 129 && style.sizePt === 10.5 && field.pitch === 312
          ? { edelTitleLift: 1 as const } : {}), factor };
    return canApplyOpeningRoleOptics(p, proof) ? [{ p, proof }] : [];
  });
  if (titles.length === measuredTitles.length || (cohort === "klassisch" && titles.length >= 6))
    for (const {p,proof} of titles) applyOpeningRoleOptics(p,proof);
}

/** Match one visible school description without moving the native table,
 * adjacent fields or the page seam. Wider/multi-line layouts keep their phase. */
export function projectCitrusOpeningSchoolDescription(part: DocumentPart, flow: Flow): void {
  const first = flow.measuredBaselinesByPage?.[0];
  const seam = part.blocks.findIndex(b => b.kind === "page-break");
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.pages !== 2 || flow.freeReference ||
      flow.measuredBaselinesByPage?.length !== 2 || !first || seam < 0 ||
      part.blocks[seam].id !== "cv.classic.page.2" ||
      part.blocks.slice(seam + 1).some(b => b.kind === "page-break")) return;
  const opening = part.blocks.slice(0, seam);
  if (walkBlocks(opening).some(b => b.kind === "image" || b.kind === "paragraph-frame")) return;
  const school = opening.find(b => b.id === "cv.section.schule");
  if (school?.kind !== "section" || school.width !== "full" || school.contentIndentMm ||
      school.blocks.length !== 1) return;
  const entry = school.blocks[0];
  const grid = entry.kind === "entry" && entry.blocks.length === 1 ? entry.blocks[0] : undefined;
  if (grid?.kind !== "table" || grid.id !== entry.id + ".dateRail" || grid.position ||
      grid.bodyBoundary || grid.rows.length !== 1 || grid.rows[0].cells.length !== 2 ||
      grid.rows[0].cellDecorations || grid.rows[0].cellRowSpans) return;
  const rows = grid.rows[0].cells[1];
  const row = rows[2], place = rows[1];
  if (rows.length !== 3 || row?.kind !== "paragraph" || place?.kind !== "paragraph" ||
      row.id !== entry.id + ".description" || place.id !== entry.id + ".place" ||
      row.beforeMm || row.afterMm || row.indentMm !== 4.5 || place.indentMm !== row.indentMm ||
      row.rightIndentMm || row.runs.length !== 1 || row.runs[0].style.horizontalScalePct !== 113) return;
  const source = new Map(first.map(f => [f.id, f]));
  const m = source.get(row.id), previous = source.get(place.id);
  if (source.size !== first.length || !m || !previous || m.lines !== 1 || previous.lines !== 1 ||
      m.text !== row.runs[0].text || m.xPt === undefined || previous.xPt === undefined ||
      Math.abs(m.xPt - previous.xPt) > .3 || !Number.isFinite(m.firstWidthPt) ||
      !Number.isFinite(m.baselinePt) || !Number.isFinite(previous.baselinePt) ||
      (m.firstWidthPt ?? 0) < 40 || (m.firstWidthPt ?? 0) > 340 ||
      m.baselinePt - previous.baselinePt < 14 || m.baselinePt - previous.baselinePt > 14.8) return;
  const native = measureNativeFlow({ ...part, blocks: opening }, source, true)?.fields.get(row.id);
  if (!native || native.row !== row || !native.laneWidthMm ||
      native.laneWidthMm * 72 / 25.4 - m.firstWidthPt! < 18 ||
      Math.abs(native.baseline / 20 - m.baselinePt) > 4) return;
  const style = row.runs[0].style;
  applyOpeningRoleOptics(row, { cohort: "citrus", text: m.text, pitch: native.pitch,
    observedLines: 1, oldLift: style.baselineLiftHalfPt, oldWidth: style.horizontalScalePct,
    lift: 2, factor: 100 });
}

/** Adjust optical phase along stock, equally spaced Citrus practice titles.
 * The date rail, content controls, row pitch, and page break remain unchanged. */
export function projectCitrusPracticeTitleDrift(part: DocumentPart, flow: Flow, profile: "citrus" | "friendly" | "blockig-mixed" = "citrus"): void {
  const friendly = profile === "friendly", blockig = profile === "blockig-mixed";
  const page = flow.measuredBaselinesByPage?.[0];
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.pages !== 2 || flow.freeReference ||
      flow.measuredBaselinesByPage?.length !== 2 || !page || part.page.heightMm !== 297) return;
  const seam = part.blocks.findIndex(b => b.kind === "page-break");
  if (seam < 0 || part.blocks[seam].id !== "cv.classic.page.2" ||
      part.blocks.slice(seam + 1).some(b => b.kind === "page-break")) return;
  const opening = part.blocks.slice(0, seam);
  const practice = opening.at(-1), ink = flow.pageInkBottomMm?.[0];
  if (practice?.kind !== "section" || practice.id !== "cv.section.erfahrung" ||
      practice.width !== "full" || practice.startPage !== 1 || practice.contentIndentMm ||
      practice.blocks.length !== 8 || ink === undefined || !Number.isFinite(ink) ||
      ink + 4 >= part.page.heightMm - part.page.margins.bottom ||
      walkBlocks(opening).some(b => b.kind === "image" || b.kind === "paragraph-frame")) return;
  const authored = new Map(page.map(f => [f.id, f]));
  if (authored.size !== page.length) return;
  const flowProof = measureNativeFlow({ ...part, blocks: opening }, authored, true);
  if (!flowProof) return;
  const rows: {row: Paragraph; text: string; pitch: number; residual: number; baseline: number}[] = [];
  const descriptionLines: number[] = [];
  for (const entry of practice.blocks) {
    const table = entry.kind === "entry" && entry.blocks.length === 1 ? entry.blocks[0] : undefined;
    if (table?.kind !== "table" || table.id !== entry.id + ".dateRail" || table.position ||
        table.bodyBoundary || table.compactReadingBoundaries !== "one-twip" ||
        table.rows.length !== 1 || table.rows[0].cellDecorations || table.rows[0].cellRowSpans ||
        table.rows[0].cells.length !== 2) return;
    const [date, body] = table.rows[0].cells;
    const row = body[0];
    if (date.length !== 1 || body.length !== 3 || row?.kind !== "paragraph" ||
        row.id !== entry.id + ".title" || row.runs.length !== 1) return;
    const f = authored.get(row.id), n = flowProof.fields.get(row.id), style = row.runs[0].style;
    if (!f || !n?.laneWidthMm || n.row !== row || n.pitch !== (blockig ? 310 : friendly ? 279 : 281) ||
        !style.bold || style.trackingPt || Math.round(style.sizePt * 2) !== (blockig ? 27 : friendly ? 25 : 21) ||
        ((friendly || blockig) && (style.horizontalScalePct !== 90 || style.baselineLiftHalfPt !== undefined)) ||
        !Number.isFinite(n.baseline) || !Number.isFinite(f.baselinePt) || f.lines !== 1 ||
        f.text !== row.runs[0].text || !f.firstWidthPt || f.firstWidthPt < 36 ||
        f.firstWidthPt + 16 > n.laneWidthMm * 72 / 25.4) return;
    if (blockig) {
      const desc = body[2], place = body[1];
      if (desc?.kind !== "paragraph" || desc.id !== entry.id + ".description" ||
          place?.kind !== "paragraph" || place.id !== entry.id + ".place") return;
      const d = authored.get(desc.id), p = authored.get(place.id);
      if (!d || !p || !Number.isFinite(d.baselinePt) || !Number.isFinite(p.baselinePt) ||
          d.xPt === undefined || p.xPt === undefined || f.xPt === undefined ||
          Math.abs(d.xPt - f.xPt) > .3 || Math.abs(p.xPt - f.xPt) > .3 ||
          Math.abs(p.baselinePt - f.baselinePt - 14.99) > .25 ||
          Math.abs(d.baselinePt - p.baselinePt - 16.62) > .25 ||
          normalize(d.text) !== normalize(desc.runs.map(r => r.text).join(""))) return;
      descriptionLines.push(d.lines);
    }
    const last = rows.at(-1);
    const advance = last ? f.baselinePt - last.baseline : 0;
    if (last && (blockig ? Math.abs(advance - (descriptionLines.at(-2) === 1 ? 48.59 : 63.125)) > .32
      : advance < (friendly ? 43.5 : 42.5) || advance > (friendly ? 43.9 : 43.25))) return;
    rows.push({row, text: f.text, pitch: n.pitch, residual: n.baseline / 20 - f.baselinePt, baseline: f.baselinePt});
  }
  const residuals = rows.map(r => r.residual);
  const drift = blockig ? planBlockigMixedPracticeTitlePhase(residuals, descriptionLines)
    : (friendly ? planFriendlyPracticeTitleDrift : planOpticalPracticeTitleDrift)(residuals);
  if (!drift) return;
  const edits = rows.flatMap(({ row, text, pitch }, i) => drift[i] ? [{ row, proof: { text, pitch, lift: drift[i] } }] : []);
  if (edits.some(({row,proof}) => !canApplyOpeningPracticeInk(row, proof))) return;
  for (const { row, proof } of edits) applyOpeningPracticeInk(row, proof);
}

export function projectCitrusOneLinePracticeAdvance(part: DocumentPart, flow: Flow): void {
  const page = flow.measuredBaselinesByPage?.[0];
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.pages !== 2 || flow.freeReference ||
      flow.measuredBaselinesByPage?.length !== 2 || !page || part.page.heightMm !== 297) return;
  const seam = part.blocks.findIndex(b => b.kind === "page-break");
  if (seam < 0 || part.blocks[seam].id !== "cv.classic.page.2" ||
      part.blocks.slice(seam + 1).some(b => b.kind === "page-break")) return;
  const opening = part.blocks.slice(0,seam), practice = opening.at(-1);
  if (practice?.kind !== "section" || practice.id !== "cv.section.erfahrung" ||
      practice.width !== "full" || practice.startPage !== 1 || practice.contentIndentMm ||
      practice.blocks.length < 6 || practice.blocks.length > 10 ||
      walkBlocks(opening).some(b => b.kind === "image" || b.kind === "paragraph-frame")) return;
  const authored = new Map(page.map(f => [f.id,f]));
  if (authored.size !== page.length) return;
  const native = measureNativeFlow({ ...part, blocks:opening }, authored, true);
  if (!native) return;
  const edits: { row: Paragraph; width: number }[] = [];
  for (const entry of practice.blocks) {
    const table = entry.kind === "entry" && entry.blocks.length === 1 ? entry.blocks[0] : undefined;
    if (table?.kind !== "table" || table.id !== entry.id + ".dateRail" || table.position ||
        table.bodyBoundary || table.compactReadingBoundaries !== "one-twip" ||
        table.rows.length !== 1 || table.rows[0].cellDecorations || table.rows[0].cellRowSpans ||
        table.rows[0].cells.length !== 2) return;
    const [date,body] = table.rows[0].cells;
    const row = body[2];
    if (date.length !== 1 || body.length !== 3 || row?.kind !== "paragraph" ||
        row.id !== entry.id + ".description") return;
    const f = authored.get(row.id), n = native.fields.get(row.id);
    if (!f || n?.row !== row || !n.laneWidthMm) continue;
    const width = planCitrusOneLinePracticeAdvance(row, f, n.laneWidthMm);
    if (width !== undefined) edits.push({row,width});
  }
  for (const { row,width } of edits) row.runs[0].style={ ...row.runs[0].style,horizontalScalePct:width };
}

/** Keep Neon’s three stock school text roles optically aligned, without
 * moving the table, its unchanged place label, or the two-page seam. */
export function projectNeonOpeningSchoolInk(part: DocumentPart, flow: Flow): void {
  const page = flow.measuredBaselinesByPage?.[0];
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.pages !== 2 ||
      flow.freeReference || flow.measuredBaselinesByPage?.length !== 2 || !page) return;
  const seam = part.blocks.findIndex(b => b.kind === "page-break");
  if (seam < 0 || part.blocks[seam].id !== "cv.classic.page.2" ||
      part.blocks.slice(seam+1).some(b => b.kind === "page-break")) return;
  const first = part.blocks.slice(0, seam);
  const school = first.find(b => b.id === "cv.section.schule");
  const practice = first.at(-1);
  if (school?.kind !== "section" || school.width !== "full" || school.contentIndentMm ||
      school.blocks.length !== 1 || practice?.kind !== "section" ||
      practice.id !== "cv.section.erfahrung" || practice.width !== "full" ||
      practice.contentIndentMm || practice.blocks.length < 7 || practice.blocks.length > 9) return;
  const entry = school.blocks[0];
  const rail = entry.kind === "entry" && entry.blocks.length === 1 ? entry.blocks[0] : undefined;
  if (rail?.kind !== "table" || rail.id !== entry.id + ".dateRail" || rail.position ||
      rail.bodyBoundary || rail.rows.length !== 1 || rail.rows[0].cells.length !== 2 ||
      rail.rows[0].cellDecorations || rail.rows[0].cellRowSpans) return;
  const [date, body] = rail.rows[0].cells;
  if (date.length !== 1 || body.length !== 3) return;
  const proof = new Map(page.map(field => [field.id, field]));
  if (proof.size !== page.length) return;
  const measured = measureNativeFlow({ ...part, blocks: first }, proof);
  if (!measured) return;
  const edits: { row: Paragraph; witness: Parameters<typeof applyOpeningRoleOptics>[1] }[] = [];
  for (const [row, role, pitch, size, scale] of [
    [date[0], "date", 239, 20, 100],
    [body[0], "title", 281, 25, 90],
    [body[2], "description", 263, 21, 94],
  ] as const) {
    if (row.kind !== "paragraph" || row.id !== entry.id + "." + role || row.runs.length !== 1) return;
    const run = row.runs[0], style = run.style, field = proof.get(row.id);
    const native = measured.fields.get(row.id);
    if (!field || !native || field.lines !== 1 || !field.firstWidthPt ||
        field.firstWidthPt < 30 || field.firstWidthPt > 210 ||
        normalize(field.text) !== normalize(run.text) || native.pitch !== pitch ||
        Math.round(style.sizePt * 2) !== size || (style.horizontalScalePct ?? 100) !== scale ||
        style.baselineLiftHalfPt !== undefined || style.trackingPt ||
        !!style.bold !== (role !== "description")) return;
    const witness = { cohort: "neon" as const, text: run.text, pitch, observedLines: 1 as const,
      oldLift: style.baselineLiftHalfPt, oldWidth: style.horizontalScalePct, lift: -3, factor: 100 };
    if (!canApplyOpeningRoleOptics(row, witness)) return;
    edits.push({ row, witness });
  }
  for (const { row, witness } of edits) applyOpeningRoleOptics(row, witness);
}

export function projectMeasuredOpeningDescriptionAdvance(
  part: DocumentPart, flow: Flow,
): void {
  const page = flow.measuredBaselinesByPage?.[0];
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.pages !== 2 ||
    flow.measuredBaselinesByPage?.length !== 2 || !page || flow.freeReference) return;
  const seams = part.blocks.flatMap((p,i) => p.kind === "page-break" ? [i] : []);
  if (seams.length !== 1 || part.blocks[seams[0]].id !== "cv.classic.page.2") return;
  const opening = part.blocks.slice(0,seams[0]), practice = opening.at(-1);
  if (practice?.kind !== "section" || practice.id !== "cv.section.erfahrung" ||
    practice.width !== "full" || practice.startPage !== 1 || practice.contentIndentMm ||
    practice.blocks.length !== 8 || walkBlocks(opening).some(p => p.kind === "image")) return;
  const authored = new Map(page.map(f => [f.id,f]));
  if (authored.size !== page.length) return;
  const native = measureNativeFlow({ ...part, blocks: opening }, authored, true);
  if (!native || native.bottom > twips(part.page.heightMm - 4)) return;
  const additions = page.flatMap((f) => {
    if (!/^cv\.entry\.erfahrung:[^.]+\.description$/.test(f.id) ||
      f.lines !== 1 || !f.toLastOriginPt || f.toLastOriginPt < 110 ||
      !f.firstWidthPt || f.firstWidthPt < f.toLastOriginPt) return [];
    const field = native.fields.get(f.id);
    if (!field || !field.laneWidthMm || field.pitch !== 292 || !Number.isFinite(f.baselinePt) ||
      Math.abs(field.baseline/20 - f.baselinePt) > 8) return [];
    const p = field.row, r = p.runs[0], s = r?.style, text = r?.text;
    if (!s || !text || p.runs.length !== 1 || s.bold || s.italic || s.allCaps ||
      normalize(text) !== normalize(f.text) || /[\r\n\t]/.test(text)) return [];
    const width = s.horizontalScalePct ?? 100;
    const size = Math.round(s.sizePt * 2) / 2, spacing = Math.round((s.trackingPt ?? 0)*20)/20;
    if (size !== 10.5 || width < 90 || width > 104 || Math.abs(spacing) > .15) return [];
    const metrics = cvRegularNativeAdvance(text);
    if (!metrics) return [];
    const gaps = Array.from(text).length - 1;
    const predicted = metrics.map(m => ({ prefix: m.prefix * size * width / 100 + gaps * spacing,
      full: m.full * size * width / 100 + gaps * spacing }));
    const [lo,hi] = predicted.map(m => 100*f.toLastOriginPt!/m.prefix).sort((a,b) => a-b);
    // Advance shifts are allowed only when both fonts want the same direction.
    const adjustment = lo > 101.5 ? Math.min(5, lo - 100)
      : hi < 98.5 ? -Math.min(5, 100 - hi) : 0;
    const factor = Math.round(100 + adjustment);
    const trackPt = field.laneWidthMm * 72/25.4 - 9;
    if (factor === 100 || f.firstWidthPt > trackPt ||
      predicted.some(m => m.full * Math.max(1, factor/100) > trackPt ||
        Math.abs(m.prefix * factor / 100 - f.toLastOriginPt!) >=
        Math.abs(m.prefix - f.toLastOriginPt!))) return [];
    const proof = { cohort: "edelDark" as const, text, pitch: field.pitch, observedLines: 1 as const,
      oldLift: s.baselineLiftHalfPt, oldWidth: s.horizontalScalePct, lift: 0, factor };
    return canApplyOpeningRoleOptics(p, proof) ? [{p, proof}] : [];
  });
  if (additions.length >= 4)
    for (const {p,proof} of additions) applyOpeningRoleOptics(p,proof);
}


// Reconcile the line advance to the authored browser geometry while preserving
// editable native prose and providing enough headroom for the fallback font.
export function projectNativeObservedProseWidth(part: DocumentPart, flow: Flow): void {
  const page = flow.measuredBaselinesByPage?.[0];
  if (part.id !== "cv" || part.layout.mode !== "classic" || !page ||
      flow.pages !== 2 || flow.measuredBaselinesByPage?.length !== 2 || flow.freeReference) return;
  const seams = part.blocks.flatMap((b,i) => b.kind === "page-break" ? [i] : []);
  if (seams.length !== 1 || part.blocks[seams[0]].id !== "cv.classic.page.2") return;
  const opening = part.blocks.slice(0,seams[0]), practice = opening.at(-1);
  if (practice?.kind !== "section" || practice.id !== "cv.section.erfahrung" ||
      practice.width !== "full" || practice.startPage !== 1 || practice.contentIndentMm ||
      walkBlocks(opening).some(b => b.kind === "image" || b.kind === "paragraph-frame")) return;
  const authored = new Map(page.map(f=>[f.id,f]));
  if (authored.size !== page.length) return;
  const native = measureNativeFlow({...part,blocks:opening},authored,true);
  if (!native || native.bottom > twips(part.page.heightMm-4)) return;
  for (const f of page) {
    if (!/^cv\.entry\.erfahrung:[^.]+\.description$/.test(f.id) || f.lines !== 1 ||
        !f.toLastOriginPt || f.toLastOriginPt < 130 || !f.firstWidthPt ||
        f.firstWidthPt <= f.toLastOriginPt) continue;
    const sample=native.fields.get(f.id), row=sample?.row, run=row?.runs[0], style=run?.style;
    if (!sample?.laneWidthMm || !row || row.runs.length!==1 || row.role!=="body" ||
        row.align!=="left" || !run || !style || normalize(run.text)!==normalize(f.text) ||
        Math.abs(sample.baseline/20-f.baselinePt)>8 || style.bold || style.italic ||
        style.underline || style.allCaps || style.trackingPt || /[\t\r\n]/.test(run.text)) continue;
    const size=Math.round(style.sizePt*2)/2, scale=style.horizontalScalePct??100;
    if (scale<88 || scale>108 || size<9.5 || size>12.5) continue;
    const metrics=cvRegularNativeAdvance(run.text);
    if (!metrics || metrics.length!==2) continue;
    const [trebuchet,noto]=metrics, prefix=trebuchet.prefix*size*scale/100;
    const preferred=100*f.toLastOriginPt/(trebuchet.prefix*size);
    if (Math.abs(preferred-scale)<2 || Math.abs(preferred-scale)>8) continue;
    const next=Math.max(90,Math.min(106,scale+Math.round(Math.max(-4,Math.min(4,preferred-scale)))));
    if(next===scale || next<scale && preferred>=scale)continue;
    // The column's content box is wider than the actual paragraph.
    // A per-entry display indent or right-wrap owner consumes that room.
    const lane=(sample.laneWidthMm-(row.indentMm??0)-(row.rightIndentMm??0))*72/25.4-12;
    if (f.firstWidthPt>lane || [trebuchet,noto].some(m=>m.full*size*Math.max(next,scale)/100>lane) ||
        Math.abs(trebuchet.prefix*size*next/100-f.toLastOriginPt) >= Math.abs(prefix-f.toLastOriginPt)-1) continue;
    run.style={...style,horizontalScalePct:next};
  }
}
/** Match one-line editable text by its measured prefix advance. Don't stretch
 * individual glyphs or touch the layout: both supported Writer faces must
 * benefit from the same small spacing change, with room left in the cell. */
export function projectMeasuredOpeningLetterSpacing(part: DocumentPart, flow: Flow): void {
  const page = flow.measuredBaselinesByPage?.[0];
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.pages !== 2 ||
      flow.freeReference || !page || flow.measuredBaselinesByPage?.length !== 2) return;
  const seams = part.blocks.flatMap((b,i) => b.kind === "page-break" ? [i] : []);
  if (seams.length !== 1 || part.blocks[seams[0]].id !== "cv.classic.page.2") return;
  const opening = part.blocks.slice(0, seams[0]), practice = opening.at(-1);
  if (practice?.kind !== "section" || practice.id !== "cv.section.erfahrung" ||
      practice.startPage !== 1 || practice.width !== "full" || practice.contentIndentMm ||
      practice.blocks.length < 7 || practice.blocks.length > 10 ||
      walkBlocks(opening).some(b => b.kind === "image")) return;
  const authored = new Map(page.map(f => [f.id, f]));
  if (authored.size !== page.length) return;
  const native = measureNativeFlow({ ...part, blocks: opening }, authored, true);
  if (!native || native.bottom > twips(part.page.heightMm - 4)) return;
  for (const f of page) {
    const role = /^cv\.entry\.(schule|erfahrung):[^.]+\.(title|description)$/.exec(f.id)?.[2];
    if (!role || f.lines !== 1 || !f.toLastOriginPt || !f.firstWidthPt ||
        f.toLastOriginPt < 45 || f.firstWidthPt <= f.toLastOriginPt) continue;
    const field = native.fields.get(f.id);
    if (!field?.laneWidthMm || !Number.isFinite(f.baselinePt) ||
        Math.abs(field.baseline/20 - f.baselinePt) > 9) continue;
    const p = field.row, run = p.runs[0], style = run?.style;
    if (!style || p.runs.length !== 1 || style.italic || style.underline || style.allCaps ||
        style.backgroundColor || style.trackingPt !== undefined ||
        normalize(run.text) !== normalize(f.text) || /[\r\n\t]/.test(run.text)) continue;
    const count = Array.from(run.text).length, size = Math.round(style.sizePt*2)/2;
    if (count < 18 || size < 9 || size > 15) continue;
    const faces = style.bold ? cvPinnedBoldWordAdvance(run.text) : cvRegularNativeAdvance(run.text, 18);
    if (!faces || faces.length !== 2) continue;
    const width = (style.horizontalScalePct ?? 100) / 100;
    if (width < .88 || width > 1.17) continue;
    const lane = field.laneWidthMm*72/25.4 - 10;
    if (f.firstWidthPt > lane || faces.some(face => face.full*size*width > lane)) continue;
    const errors = faces.map(face => f.toLastOriginPt! - face.prefix * size * width);
    if (errors[0] * errors[1] <= 0) continue;
    const signedLeast = Math.sign(errors[0]) * Math.min(...errors.map(e=>Math.abs(e)));
    if (Math.abs(signedLeast) < 2 || Math.abs(signedLeast) > 12) continue;
    const gap = Math.sign(signedLeast) * Math.min(4, Math.floor(Math.abs(signedLeast) * 14 / (count-1)));
    if (!gap) continue;
    const adjustment = gap/20 * (count-1);
    if (Math.abs(adjustment) > 5 ||
        errors.some(error => Math.abs(error-adjustment) > Math.abs(error)-.75) ||
        faces.some(face => face.full*size*width + Math.max(0,gap/20*count) > lane)) continue;
    run.style = { ...style, trackingPt: gap/20 };
  }
}

/** Project an explicitly visible trailing rule without replacing the
 * template's leading border or adding a paragraph to the native layout. */
export function projectForestPairedRubricRules(part: DocumentPart, flow: Flow, opening = false): void {
  const measured=flow.measuredBaselinesByPage?.[opening?0:1];
  const observed=opening?flow.measuredOpeningRuleGeometry:flow.measuredContinuationRuleGeometry;
  if (part.id!=="cv" || part.layout.mode!=="classic" || flow.pages!==2 || flow.freeReference ||
      !measured?.length || !observed || flow.measuredBaselinesByPage?.length!==2) return;
  const cuts=part.blocks.flatMap((b,i)=>b.kind==="page-break" && b.pageBreakBefore &&
    b.id==="cv.classic.page.2"?[i]:[]);
  if (cuts.length!==1) return;
  const blocks=opening?part.blocks.slice(0,cuts[0]):part.blocks.slice(cuts[0]+1);
  const authored=new Map(measured.map(f=>[f.id,f]));
  if (authored.size!==measured.length) return;
  const native=measureNativeFlow({...part,blocks},authored);
  if (!native) return;
  const marks=[];
  for (const b of blocks) {
    if (b.kind!=="section" || b.width!=="full" || b.startPage!==1 || b.contentIndentMm || !b.heading) continue;
    const row=b.heading, g=observed[row.id], f=authored.get(row.id);
    const rail=g?.surface.rule, exact=native.fields.get(row.id), lead=row.leadingRule;
    if (!g || !f || !rail || !exact || row.flowSurface || row.measuredInlineRule ||
        row.bottomRule || row.ruleColor || row.align!=="left" || row.runs.length!==1 || row.list ||
        f.lines!==1 || g.centrePt===undefined ||
        normalize(g.text)!==normalize(f.text) || normalize(row.runs[0].text)!==normalize(f.text)) continue;
    const indent=row.indentMm??0, right=row.rightIndentMm??0;
    const beforeText=lead ? lead.widthMm+lead.gapMm : 0;
    const width=part.page.widthMm-part.page.margins.left-part.page.margins.right-indent-right;
    const authoredStart=g.surface.widthMm+rail.gapMm-beforeText;
    const authoredEnd=g.surface.rowWidthMm-beforeText, end=Math.min(authoredEnd,width);
    const withinLine=(exact.baseline/20-exact.lineTop/20+g.centrePt-f.baselinePt)*25.4/72-rail.heightMm/2;
    // A paragraph-relative Word shape starts before its paragraph lead,
    // while the editable heading's measured line begins after that lead.
    const y=withinLine+asMm(exact.originalBefore);
    const run=row.runs[0], style=run.style;
    const pinned=style.bold && !style.italic && !style.allCaps
      ? cvPinnedBoldWordAdvance(run.text,4) : undefined;
    const reserved=pinned
      ? Math.max(...pinned.map(face=>face.full)) *
          (Math.round(style.sizePt*2)/2) * (style.horizontalScalePct??100)/100 * 25.4/72 +
        Math.max(0,Array.from(run.text).length-1) * Math.round((style.trackingPt??0)*20)/20 * 25.4/72
      : nativeTextWidthMm(row);
    const start=Math.max(authoredStart,reserved+1.3,lead ? 16 : 20);
    if (![start,end,width,y,reserved].every(Number.isFinite) ||
        Math.abs(width-authoredEnd)>1.25 || withinLine<0 || withinLine+rail.heightMm>g.surface.heightMm+0.7 || y+rail.heightMm>8 ||
        rail.heightMm<.14 || rail.heightMm>.6 || rail.opacity<.1 || rail.opacity>1 ||
        start-authoredStart>5 || start<16 || end-start<45) continue;
    marks.push({row,rule:{xMm:start,yMm:y,widthMm:end-start,heightMm:rail.heightMm,
      color:rail.color,opacity:rail.opacity*.66,...(lead ? {pairedForestLeading:true as const} : {})}});
  }
  if (marks.length<1) return;
  for (const {row,rule} of marks) row.measuredInlineRule=rule;
}

/** Keep the compact opening metadata legible as native text. The
 * template's stock horizontal scale can overrun the measured place labels
 * and leave dates needlessly condensed; only verified single lines qualify. */
export function projectForestOpeningMetadataAdvance(part: DocumentPart, flow: Flow): void {
  const observed=flow.measuredBaselinesByPage?.[0];
  if(part.id!=="cv" || part.layout.mode!=="classic" || flow.pages!==2 || flow.freeReference ||
     flow.measuredBaselinesByPage?.length!==2 || !observed?.length) return;
  const cuts=part.blocks.flatMap((b,i)=>b.kind==="page-break" && b.id==="cv.classic.page.2" &&
    b.pageBreakBefore?[i]:[]);
  if(cuts.length!==1)return;
  const opening=part.blocks.slice(0,cuts[0]);
  const measured=new Map(observed.map(f=>[f.id,f]));
  if(measured.size!==observed.length)return;
  for(const row of walkBlocks(opening)){
    if(row.kind!=="paragraph" || row.align!=="left" || row.role!=="body" || !row.exactLineHeightPt ||
       row.runs.length!==1 || row.list || row.flowSurface || row.fieldControls || row.controlPlacement ||
       row.tabStopsMm || row.authoredListTabMm)continue;
    const role=/^cv[.]entry[.](schule|erfahrung):[^.]+[.](place|date)$/.exec(row.id);
    const f=measured.get(row.id),r=row.runs[0],s=r.style;
    if(!role || !f || f.text!==r.text || f.lines!==1 ||
       !f.firstWidthPt || f.firstWidthPt<25 || f.firstWidthPt>90 ||
       !f.toLastOriginPt || f.toLastOriginPt<20 || f.toLastOriginPt>=f.firstWidthPt ||
       s.bold || s.allCaps || s.underline || s.trackingPt || s.baselineLiftHalfPt ||
       Math.round(s.sizePt*2)!==21 || s.color!=="5D5D5D")continue;
    const old=s.horizontalScalePct??100;
    const faces=cvPinnedRegularWordAdvance(r.text);
    if(!faces)continue;
    const target=f.toLastOriginPt, projected=faces.map(m=>10.5*m.prefix);
    if(role[2]==="place"){
      const corrected=103;
      if(s.italic || old!==110 || projected.some(x=>x*old/100<=target+.5 ||
        Math.abs(x*corrected/100-target)>Math.abs(x*old/100-target)+.2))continue;
      r.style={...s,horizontalScalePct:corrected};
    }else{
      if(!s.italic || old!==100 || !(/^[0-9]{4}[–-][0-9]{4}$/.test(r.text) ||
        /^[\p{L}]+ [0-9]{4}$/u.test(r.text)))continue;
      const cap=role[1]==="schule"?109:105;
      if(projected.some(x=>x>target+1.3 || x*cap/100>target+3))continue;
      r.style={...s,horizontalScalePct:cap};
    }
  }
}

/** Prefer each witnessed single-line run's actual reading width to the
 * template's stock stretch where both editable font faces are too wide. */
export function projectForestContinuationReadingWidth(part: DocumentPart, flow: Flow): void {
  const page=flow.measuredBaselinesByPage?.[1];
  if(part.id!=="cv" || part.layout.mode!=="classic" || flow.pages!==2 ||
     flow.measuredBaselinesByPage?.length!==2 || !page?.length || flow.freeReference) return;
  const cuts=part.blocks.flatMap((b,i)=>b.kind==="page-break" && b.id==="cv.classic.page.2" &&
    b.pageBreakBefore?[i]:[]);
  if(cuts.length!==1)return;
  const blocks=part.blocks.slice(cuts[0]+1);
  if(blocks.some(b=>b.kind==="section" && (b.startPage!==1 || b.width!=="full" || b.contentIndentMm))||
     walkBlocks(blocks).some(b=>b.kind==="image" || b.kind==="page-break"))return;
  const authored=new Map(page.map(f=>[f.id,f]));
  if(authored.size!==page.length)return;
  const native=measureNativeFlow({...part,blocks},authored,true);
  if(!native)return;
  for(const row of walkBlocks(blocks)){
    if(row.kind!=="paragraph" || row.role!=="body" || row.align!=="left" ||
       !row.exactLineHeightPt || row.runs.length!==1 || row.controlPlacement || row.fieldControls ||
       row.flowSurface || row.tabStopsMm || row.authoredListTabMm) continue;
    const id=withoutContinuationOrdinal(row.id);
    const bullet=/^cv[.]entry[.](hobbys|staerken):[^.]+$/.test(id);
    const title=/^cv[.]entry[.]custom:[^.]+[.]title$/.test(id);
    const reading=/^cv[.]entry[.](sprachen:[^.]+[.](name|level)|referenzen:[^.]+[.](name|role|contact)|custom:[^.]+[.]place)$/.test(id);
    if(!bullet && !title && !reading || (bullet?row.list!=="bullet":Boolean(row.list)))continue;
    const f=authored.get(id), box=native.fields.get(row.id),r=row.runs[0],s=r.style;
    const old=s.horizontalScalePct??100, size=Math.round(s.sizePt*2)/2;
    if(!f||f.lines!==1||!box?.laneWidthMm||!f.toLastOriginPt||!f.firstWidthPt||
       normalize(f.text)!==normalize(r.text) || f.firstWidthPt<34 || f.firstWidthPt>135 ||
       size<9.5 || size>11 || s.italic || s.underline || s.allCaps || s.trackingPt ||
       s.baselineLiftHalfPt || old<104 || old>129 ||
       (title&&!s.bold) || !Number.isFinite(f.baselinePt))continue;
    const rm=s.bold?cvPinnedBoldWordAdvance(r.text,4):cvPinnedRegularWordAdvance(r.text);
    if(!rm)continue;
    const wideLimit=box.laneWidthMm*72/25.4-(bullet?18:5);
    const raw=rm.map(a=>a.prefix*size), measured=f.toLastOriginPt;
    if(rm.some(a=>a.full*size*old/100>wideLimit) || f.firstWidthPt>wideLimit ||
       raw.some(w=>w*old/100<measured+.3))continue;
    const best=Math.round(200*measured/(raw[0]+raw[1]));
    const scale=Math.max(95,old-15,Math.min(best,old-3));
    const fit=(a:number,w:number)=>Math.abs(a*w/100-measured);
    if(scale>=old || raw.some(w=>fit(w,scale)>fit(w,old)+.1))continue;
    if(Math.max(...raw.map(w=>fit(w,old)-fit(w,scale)))<1)continue;
    r.style={...s,horizontalScalePct:scale};
  }
}

/** Align the stock Edge rule's left endpoint to the actual browser rule.
 * Keep the right endpoint, heading glyphs, row box and all styles fixed. */
export function projectEdgeContinuationRulePaint(part: DocumentPart, flow: Flow): void {
  const observed = flow.measuredContinuationRuleGeometry;
  const page = flow.measuredBaselinesByPage?.[1];
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.pages !== 2 ||
      flow.freeReference || !observed || !page || flow.measuredBaselinesByPage?.length !== 2) return;
  const seams = part.blocks.flatMap((b,i) => b.kind === "page-break" ? [i] : []);
  if (seams.length !== 1 || part.blocks[seams[0]].id !== "cv.classic.page.2") return;
  const blocks = part.blocks.slice(seams[0] + 1);
  const sections = blocks.filter(b => b.kind === "section");
  if (sections.length !== 5 || Object.keys(observed).length !== 5 ||
      sections.some((s,i) => i < 4 ? s.id !== "cv.section." + ["sprachen","hobbys","staerken","referenzen"][i]
        : !/^cv\.section\.custom:[^.]+$/.test(s.id))) return;
  const fields = new Map(page.map(f => [f.id,f]));
  if (fields.size !== page.length) return;
  const shifts = sections.flatMap(s => {
    const p=s.heading, authored=p&&fields.get(p.id), source=p&&observed[p.id];
    const native=p?.flowSurface, rule=native?.rule, other=source?.surface.rule;
    if (!p || p.runs.length !== 1 || p.role !== "heading" || p.align !== "left" ||
        authored?.lines !== 1 || !source || normalize(source.text)!==normalize(p.runs[0].text) ||
        !native || !rule || !other || native.paddingXMm || native.paddingYMm ||
        !(native.variant === "rule" || (native.fillOpacity === 0 && !native.outlineMm)) ||
        rule.color !== other.color || Math.abs(native.rowWidthMm - source.surface.rowWidthMm) > .4 ||
        Math.abs(rule.heightMm-other.heightMm) > .18 || Math.abs(rule.opacity-other.opacity) > .10) return [];
    const delta = source.surface.widthMm + other.gapMm - native.widthMm - rule.gapMm;
    if (!Number.isFinite(delta) || delta < .5 || delta > 1.4 ||
        native.widthMm + rule.gapMm + delta > native.rowWidthMm - 24) return [];
    return [{rule,delta}];
  });
  if (shifts.length!==5 || Math.max(...shifts.map(q=>q.delta)) - Math.min(...shifts.map(q=>q.delta)) > .32) return;
  for (const {rule,delta} of shifts) rule.gapMm += delta;
}

/** Keep the decorative continuation rule inside the actual inset text track.
 * Only the transparent artwork is resized; no heading or paragraph moves. */
export function projectCitrusContinuationRuleEnd(part: DocumentPart, flow: Flow): void {
  const observed=flow.measuredContinuationRuleGeometry, page=flow.measuredBaselinesByPage?.[1];
  if (part.id!=="cv" || part.layout.mode!=="classic" || flow.pages!==2 ||
      flow.freeReference || !observed || !page || flow.measuredBaselinesByPage?.length!==2) return;
  const seams=part.blocks.flatMap((b,i)=>b.kind==="page-break"&&b.pageBreakBefore&&b.id==="cv.classic.page.2"?[i]:[]);
  if (seams.length!==1) return;
  const blocks=part.blocks.slice(seams[0]+1), sections=blocks.filter(b=>b.kind==="section");
  const ids=["sprachen","hobbys","staerken","referenzen"];
  if (sections.length!==5 || Object.keys(observed).length!==5 ||
      sections.some((s,i)=>i<4?s.id!=="cv.section."+ids[i]:!/^cv[.]section[.]custom:[^.]+$/.test(s.id))) return;
  const authored=new Map(page.map(f=>[f.id,f]));
  if (authored.size!==page.length) return;
  const native=measureNativeFlow({...part,blocks},authored,true);
  const edits=sections.map(s=>{
    const row=s.heading, p=row&&native?.fields.get(row.id), capsule=row?.flowSurface,
      measured=row&&authored.get(row.id), proof=row&&observed[row.id], source=proof?.surface, rule=source?.rule;
    if (!row || !p || !capsule || !measured || !proof || !source || !rule || !capsule.rule ||
        row.role!=="heading" || row.align!=="left" || row.runs.length!==1 || !row.runs[0].style.allCaps ||
        measured.lines!==1 || normalize(proof.text)!==normalize(row.runs[0].text) ||
        normalize(measured.text)!==normalize(proof.text) || capsule.fillOpacity!==0 || capsule.gradientFill ||
        capsule.outlineMm || capsule.paddingXMm || capsule.paddingYMm || capsule.radiusMm ||
        capsule.rule.opticalOffsetMm!==undefined || Math.abs((row.indentMm??0)-3)>.12 ||
        rule.color!==capsule.rule.color || Math.abs(rule.heightMm-capsule.rule.heightMm)>.06 ||
        Math.abs(rule.opacity-capsule.rule.opacity)>.03) return;
    const width=source.rowWidthMm, shorten=capsule.rowWidthMm-width;
    if (shorten<5.75||shorten>6.25||width-capsule.widthMm-capsule.rule.gapMm<40) return;
    // The stock continuation painting anchor is one point below the
    // nominal editable line top. Both installed Writer faces share it.
    const paintedCenter=p.lineTop/20+capsule.heightMm*36/25.4+1;
    const delta=(proof.centrePt??NaN)-paintedCenter;
    const optical=Math.round(delta*25.4/72*8)/8;
    const vertical=delta>.30 && delta<2.45 && Math.abs(optical)<=(capsule.heightMm-capsule.rule.heightMm)/2
      ? optical : undefined;
    // Reserve the larger real-face upper-case reading advance plus 1.2 mm,
    // even if the browser's narrower face leaves enough room for a shorter start.
    const run=row.runs[0], ink=run.text.toUpperCase(), size=Math.round(run.style.sizePt*2)/2;
    const tracking=run.style.trackingPt??0;
    const faces=run.style.bold && !run.style.italic && !run.style.horizontalScalePct &&
      Math.abs(size-9.5)<.02 && Math.abs(tracking-.855)<.02
      ? cvPinnedBoldWordAdvance(ink,4) : undefined;
    const inkNeed=faces ? Math.max(...faces.map(f=>(f.full*size+(Array.from(ink).length-1)*tracking)*25.4/72))+1.2 : NaN;
    const start=Math.max(inkNeed,source.widthMm+rule.gapMm);
    const inset=capsule.widthMm+capsule.rule.gapMm-start;
    const left=Number.isFinite(start)&&inset>.7&&inset<4.0&&width-start>38
      ? start-capsule.rule.gapMm : undefined;
    return {capsule,width,vertical,left};
  });
  if (edits.some(x=>!x)) return;
  const align=edits.every(x=>x?.vertical!==undefined);
  const alignLeft=import.meta.env.VITE_CV_FLOW_CITRUS_CONTINUATION_RUBRIC_LEAD_LAB==="1" &&
    edits.every(x=>x?.left!==undefined);
  for (const edit of edits) if (edit) {
    edit.capsule.rowWidthMm=edit.width;
    if(alignLeft) edit.capsule.widthMm=edit.left!;
    if(align) edit.capsule.rule={...edit.capsule.rule!,opticalOffsetMm:edit.vertical};
  }
}

/** Continue authored inline section rules as independent, native Word paint.
 * The generic converter is transactional: it retains the full footprint of
 * each pre-existing paragraph border or does not replace it. */
export function projectStockTwoPageInlineRules(
  part: DocumentPart, flow: Flow, serifStockAdvance = false, edelDarkInk = false,
  traditionalInk = false, plainOpeningInk = false, plainEdelTail = false, plainClassicTail = false,
): void {
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.pages !== 2 ||
      flow.freeReference || flow.measuredBaselinesByPage?.length !== 2) return;
  const marks = part.blocks.flatMap((b, i) => b.kind === "page-break" && b.pageBreakBefore &&
    b.id === "cv.classic.page.2" ? [i] : []);
  if (marks.length !== 1 || marks[0] < 1) return;
  for (const i of [0,1] as const) {
    const proof = i === 0 ? flow.measuredOpeningRuleGeometry : flow.measuredContinuationRuleGeometry;
    const measured = flow.measuredBaselinesByPage[i];
    const blocks = i === 0 ? part.blocks.slice(0, marks[0]) : part.blocks.slice(marks[0] + 1);
    const sections = blocks.filter(b=>b.kind==="section" && b.heading && proof && Object.hasOwn(proof,b.heading.id));
    if (!proof || Object.keys(proof).length !== (i===0 ? 2 : 5) ||
        sections.length !== Object.keys(proof).length || sections.some(b=>b.kind!=="section" ||
          b.width!=="full" || b.startPage!==1 || b.heading?.ruleColor!==(serifStockAdvance?"1F2937":"5E656F") ||
          b.heading?.flowSurface || b.heading?.measuredInlineRule)) continue;
    const page = i===0 ? part.page : {...part.page,
      margins:{...part.page.margins,top:part.page.margins.top+asMm(20)}};
    const openingInk = i === 0 && plainOpeningInk;
    const edelTail = i === 1 && plainEdelTail && !serifStockAdvance && !edelDarkInk && !traditionalInk;
    const classicTail = i === 1 && plainClassicTail && serifStockAdvance && !edelDarkInk && !traditionalInk;
    const before = (edelDarkInk || traditionalInk || openingInk || edelTail || classicTail)
      ? sections.flatMap(s => s.kind === "section" && s.heading ? [{
        row:s.heading, after:s.heading.afterMm, ruleColor:s.heading.ruleColor,
      }] : []) : [];
    projectMeasuredInlineCvRules({...part,blocks,page},
      {...flow,pages:1,measuredBaselines:measured,measuredRuleGeometry:proof},true,i===0?2:4,serifStockAdvance);
    if (!edelDarkInk && !traditionalInk && !openingInk && !edelTail && !classicTail) continue;
    const corrected = before.map(({row}) => {
      const rule = row.measuredInlineRule;
      const lead = twips(row.beforeMm) / 20;
      const foldedAfterGap = /^cv[.]section[.](staerken|referenzen)[.]heading$/.test(row.id);
      const custom = /^cv[.]section[.]custom:[^.]+[.]heading$/.test(row.id);
      if (classicTail) {
        if (!rule || rule.color !== "1F2937" || Math.abs(rule.opacity - .72) > .004 ||
          Math.abs(rule.heightMm - .248) > .015 ||
          Math.round((row.exactLineHeightPt ?? 0) * 20) !== 204 ||
          Math.abs(rule.yMm * 72 / 25.4 - 4.65) > .2 ||
          (custom ? lead < 5.3 || lead > 5.8 : foldedAfterGap ? lead < 3.0 || lead > 3.5 : lead < 1.7 || lead > 3.2))
          return;
        const owned = custom ? lead + .04 : foldedAfterGap ? Math.min(lead, 1.8) : lead;
        return {row, rule: {...rule, yMm: rule.yMm + owned * 25.4 / 72, opacity: .53}};
      }
      if (openingInk && serifStockAdvance) {
        if (!rule || rule.color !== "1F2937" || Math.abs(rule.opacity - .72) > .004 ||
          Math.abs(rule.heightMm - .248) > .015 ||
          Math.round((row.exactLineHeightPt ?? 0) * 20) !== 204 ||
          Math.abs(rule.yMm * 72 / 25.4 - 4.65) > .2 || lead < 1 || lead > 3.8) return;
        return {row, rule: {...rule, yMm: rule.yMm + (lead + .08) * 25.4 / 72, opacity: .56}};
      }
      if (traditionalInk || openingInk || edelTail) {
        if (!rule || rule.color !== "1F2937" || Math.abs(rule.opacity - .72) > .004 ||
          Math.abs(rule.heightMm - .2686) > .015 ||
          Math.round((row.exactLineHeightPt ?? 0) * 20) !== 214 ||
          Math.abs(rule.yMm * 72 / 25.4 - 5.25) > .24 ||
          (custom ? lead < 5.3 || lead > 5.8 : foldedAfterGap ? lead < 3.0 || lead > 3.45 : lead < 1 || lead > 3.8))
          return;
        // Writer excludes the preceding paragraph lead from the drawing
        // origin. These two stock styles also collapse the middle list gaps.
        const ownedLead = foldedAfterGap ? Math.min(lead, 1.72) : lead;
        const yMm = rule.yMm + (ownedLead + .12) * 25.4 / 72;
        return {row, rule: {...rule, yMm, opacity: edelTail ? .52 : .48}};
      }
      if (!rule || rule.color !== "1F2937" || Math.abs(rule.opacity - .72) > .004 ||
        Math.abs(rule.heightMm - .2975) > .015 || Math.round((row.exactLineHeightPt ?? 0) * 20) !== 237 ||
        Math.abs(rule.yMm * 72 / 25.4 - 6) > .25 ||
        (custom ? lead < 6.3 || lead > 7.0 : foldedAfterGap ? lead < 3.8 || lead > 4.2 : lead < 1.4 || lead > 2.8))
        return;
      // Unlike the layout's line box, Writer's paragraph-relative shape starts
      // before the owned heading lead. This fixed stock border used a collapsed
      // preceding gap for the two middle continuation sections.
      const yMm = rule.yMm + (foldedAfterGap ? Math.min(lead, 2.35) : lead) * 25.4 / 72;
      // Native rectangle opacity is applied once; this stock browser's
      // hairline draws a visibly lighter band at the same measured height.
      return {row, rule: {...rule, yMm, opacity: .48}};
    });
    if (corrected.length !== (i === 0 ? 2 : 5) || corrected.some(x => !x)) {
      for (const {row,after,ruleColor} of before) {
        delete row.measuredInlineRule;
        row.afterMm=after;
        row.ruleColor=ruleColor;
      }
    } else for (const item of corrected) if (item) item.row.measuredInlineRule=item.rule;
  }
}

/** Align decorative opening inline rules to the measured author lines.
 * No paragraph, glyph position, margin or font changes. */
export function projectMeasuredOpeningRuleEdges(
  part: DocumentPart, flow: Flow, pair = false, maxPairedResidualPt = 3.25,
  nativeShape: "normal" | "opposedInset" | "transparentLead" = "normal",
): void {
  const fields=flow.measuredBaselinesByPage?.[0], geometry=flow.measuredOpeningRuleGeometry;
  const opposite = nativeShape === "opposedInset";
  const transparent = nativeShape === "transparentLead";
  if (part.id!=="cv" || part.layout.mode!=="classic" || flow.pages!==2 ||
    flow.freeReference || !fields || !geometry || Object.keys(geometry).length!==2) return;
  const cuts=part.blocks.flatMap((b,i)=>b.kind==="page-break"&&b.pageBreakBefore&&b.id==="cv.classic.page.2"?[i]:[]);
  if (cuts.length!==1) return;
  const blocks=part.blocks.slice(0,cuts[0]);
  const ids=["cv.section.schule.heading","cv.section.erfahrung.heading"];
  const authored=new Map(fields.map(f=>[f.id,f]));
  if (authored.size!==fields.length || ids.some(id=>!authored.has(id)||!geometry[id])) return;
  const native=measureNativeFlow({...part,blocks},authored,true);
  const displayed=ids.map(id=>{
    const proof=geometry[id], observed=authored.get(id), p=native?.fields.get(id),
      row=p?.row, actual=row?.flowSurface, rule=actual?.rule, source=proof?.surface.rule;
    if (!p || !row || row.runs.length!==1 || row.role!=="heading" || row.align!=="left" ||
      !actual || !(actual.variant==="rule" || ((pair || transparent) && actual.variant===undefined &&
        actual.fillOpacity===0 && !actual.outlineMm && !actual.radiusMm)) ||
      actual.paddingXMm || actual.paddingYMm ||
      !source || !rule || source.color!==rule.color ||
      Math.abs(actual.rowWidthMm+(opposite ? 3.5 : 0)-proof.surface.rowWidthMm)>(opposite ? .10 : .55) ||
      Math.abs(rule.heightMm-source.heightMm)>.12 || Math.abs(rule.opacity-source.opacity)>.14 ||
      observed?.lines!==1 || normalize(observed.text)!==normalize(row.runs[0].text) ||
      !Number.isFinite(proof.centrePt)) return;
    const center=p.lineTop/20 + (actual.heightMm/2+(rule.opticalOffsetMm??0))*72/25.4;
    return {rule, actual, points:proof.centrePt!-center};
  });
  const [first, second]=displayed;
  if (!first || !second) return;
  if (opposite) {
    if (!pair || first.points < 2.00 || first.points > 5.5 ||
        second.points > -.35 || second.points < -2.5) return;
  } else if (pair ? [first,second].some(x=>x.points<.3||x.points>maxPairedResidualPt) ||
      Math.abs(first.points-second.points)>1.65
    : first.points < (transparent ? .65 : 1.4) || first.points>5.8 ||
      Math.abs(second.points)>1.1) return;
  const edits=(pair?[first,second]:[first]).map(({rule,actual,points})=>{
    const available=(actual.heightMm-rule.heightMm)/2;
    const shift=Math.round(points*25.4/72*8)/8;
    const proposed=(rule.opticalOffsetMm??0)+shift;
    const safe = Math.floor(available * 8) / 8;
    const moved = opposite ? Math.max(-safe, Math.min(safe, proposed)) : proposed;
    return {rule,moved,available};
  });
  if (edits.some(x=>Math.abs(x.moved)>x.available)) return;
  for (const {rule,moved} of edits) rule.opticalOffsetMm=moved;
}

/** Shorten only the leading side of the opening line, to match the authored
 * heading reserve. Keep the capsule, editable row and pagination untouched. */
export function projectVerlaufOpeningRuleLead(part: DocumentPart, flow: Flow): void {
  const fields=flow.measuredBaselinesByPage?.[0], geometry=flow.measuredOpeningRuleGeometry;
  const ids=["cv.section.schule.heading","cv.section.erfahrung.heading"];
  if (part.id!=="cv" || part.layout.mode!=="classic" || flow.pages!==2 ||
      flow.freeReference || !fields || !geometry || Object.keys(geometry).length!==ids.length) return;
  const cuts=part.blocks.flatMap((b,i)=>b.kind==="page-break"&&b.pageBreakBefore&&b.id==="cv.classic.page.2"?[i]:[]);
  if (cuts.length!==1) return;
  const authored=new Map(fields.map(f=>[f.id,f]));
  if (authored.size!==fields.length) return;
  const blocks=part.blocks.slice(0,cuts[0]), native=measureNativeFlow({...part,blocks},authored,true);
  const edits=ids.map(id=>{
    const field=authored.get(id), sample=geometry[id], row=native?.fields.get(id)?.row,
      capsule=row?.flowSurface, source=sample?.surface, actual=capsule?.rule, desired=source?.rule;
    if (!row || !capsule || !source || !actual || !desired || !field || field.lines!==1 ||
        row.role!=="heading" || row.align!=="left" || row.runs.length!==1 || row.measuredInlineRule ||
        normalize(field.text)!==normalize(sample.text) || normalize(field.text)!==normalize(row.runs[0].text) ||
        capsule.variant!==undefined || capsule.outlineMm || capsule.fillOpacity!==0 ||
        capsule.gradientFill?.map(stop=>stop.offsetPct).join(",")!=="0,62,100" ||
        Math.abs(capsule.paddingXMm-3.06)>.05 || Math.abs(capsule.paddingYMm-1.08)>.05 ||
        desired.gapMm!==0 || !(row.runs[0].style.allCaps) ||
        desired.color!==actual.color || Math.abs(desired.opacity-actual.opacity)>.06 ||
        Math.abs(desired.heightMm-actual.heightMm)>.06 ||
        Math.abs(source.rowWidthMm-capsule.rowWidthMm)>2) return;
    const start=source.widthMm+desired.gapMm;
    const shift=start-capsule.widthMm-actual.gapMm;
    if (!Number.isFinite(shift) || shift<3 || shift>11 || capsule.rowWidthMm-start<38) return;
    const measured=native?.fields.get(id);
    const current=actual.opticalOffsetMm??0;
    const center=measured ? measured.lineTop/20 + (capsule.heightMm/2-capsule.paddingYMm+current)*72/25.4 : NaN;
    const delta=(sample.centrePt??NaN)-center;
    const isSchool=id==="cv.section.schule.heading";
    const offset=current+Math.round(delta*25.4/72*8)/8;
    const vertical=Number.isFinite(offset) && actual.opticalOffsetMm===undefined &&
      delta>=(isSchool?4.5:.7) && delta<=(isSchool?6.35:3.1) &&
      Math.abs(offset)<=(capsule.heightMm-actual.heightMm)/2 ? offset : undefined;
    return {stableCapsule:capsule, actual, shift, vertical};
  });
  if (edits.some(x=>!x)) return;
  const replaceVertical=edits.every(x=>x?.vertical!==undefined);
  for (const edit of edits) if (edit)
    edit.stableCapsule.rule={...edit.actual,gapMm:edit.actual.gapMm+edit.shift,
      ...(replaceVertical&&import.meta.env.VITE_CV_FLOW_VERLAUF_OPENING_RULE_VERTICAL_LAB==="1" ?
        {opticalOffsetMm:edit.vertical} : {})};
}

/** Match visible reading advance on stock continuation tracks. The two
 * installed native face measurements must both support tightening the run.
 * Do not change its font, text, marker, paragraph geometry or break. */
export function projectMeasuredContinuationReadingAdvance(part: DocumentPart, flow: Flow): void {
  const page=flow.measuredBaselinesByPage?.[1];
  if (part.id!=="cv"||part.layout.mode!=="classic"||flow.pages!==2||
      flow.measuredBaselinesByPage?.length!==2||!page||flow.freeReference) return;
  const cuts=part.blocks.flatMap((b,i)=>b.kind==="page-break"&&b.pageBreakBefore&&b.id==="cv.classic.page.2"?[i]:[]);
  if (cuts.length!==1) return;
  const blocks=part.blocks.slice(cuts[0]+1);
  if (walkBlocks(blocks).some(b=>b.kind==="image"||b.kind==="page-break")) return;
  const authored=new Map(page.map(f=>[f.id,f]));
  if (authored.size!==page.length) return;
  const physical=measureNativeFlow({...part,blocks},authored,true);
  if (!physical||physical.bottom>twips(part.page.heightMm-4)) return;
  const edits: {r: Paragraph["runs"][number]; width:number; role:string}[]=[];
  for (const p of walkBlocks(blocks)) {
    if(p.kind!=="paragraph"||p.role!=="body"||p.align!=="left"||p.runs.length!==1||
      !p.exactLineHeightPt||p.flowSurface||p.fieldControls||p.controlPlacement||
      p.listIndentMm||p.tabStopsMm||p.authoredListTabMm) continue;
    const id=withoutContinuationOrdinal(p.id);
    const role=/^cv\.entry\.(hobbys|staerken):[^.]+$/.test(id)?"list"
      :/^cv\.entry\.sprachen:[^.]+\.level$/.test(id)?"language"
      :/^cv\.entry\.referenzen:[^.]+\.role$/.test(id)?"reference"
      :/^cv\.entry\.custom:[^.]+\.title$/.test(id)?"title"
      :/^cv\.entry\.custom:[^.]+\.description$/.test(id)?"description":undefined;
    if (!role|| (role==="list"?p.list!=="bullet"||!p.listGroupId:Boolean(p.list))) continue;
    const r=p.runs[0],s=r.style,f=authored.get(id), measured=physical.fields.get(p.id);
    const old=s.horizontalScalePct??100,size=Math.round(s.sizePt*2)/2;
    const expected=role==="list"?102:role==="language"?101:role==="title"?129:100;
    if (!f||f.lines!==1||f.text!==r.text||!f.toLastOriginPt||f.toLastOriginPt<33||
      !f.firstWidthPt||f.firstWidthPt<f.toLastOriginPt||!measured?.laneWidthMm||
      measured.pitch<240||measured.pitch>335||!Number.isFinite(f.baselinePt)||
      Math.abs(measured.baseline/20-f.baselinePt)>8||
      old!==expected||size!==(role==="title"?9.5:10.5)||
      Boolean(s.bold)!==(role==="title")||s.italic||s.underline||s.allCaps||s.backgroundColor||
      s.trackingPt||s.baselineLiftHalfPt||/[\r\n\t]/.test(r.text)) continue;
    const faces=role==="title"?cvPinnedBoldWordAdvance(r.text,4):cvPinnedRegularWordAdvance(r.text);
    if (!faces) continue;
    const ratios=faces.map(m=>100*f.toLastOriginPt!/(m.prefix*size));
    if (Math.min(...ratios)<84 || Math.max(...ratios)>old-2 ||
      Math.max(...ratios)-Math.min(...ratios)>12) continue;
    // The longer strengths use the tighter reading lane. Only choose its
    // lower advance if the measured dual-face error also improves.
    const factor=role==="list"?(id.startsWith("cv.entry.staerken:")?88:90)
      :role==="language"?94:role==="reference"?95:93;
    const width=Math.max(90,Math.round(old*factor/100));
    const limitPt=measured.laneWidthMm*72/25.4-(role==="list"?19:4);
    if (f.firstWidthPt>limitPt||faces.some(a=>a.full*size*old/100>limitPt)) continue;
    const error=(w:number)=>Math.max(...faces.map(a=>Math.abs(a.prefix*size*w/100-f.toLastOriginPt!)));
    if (error(width)>=error(old)-.3) continue;
    edits.push({r,width,role});
  }
  const required={list:4,language:2,reference:1,title:1,description:1};
  if (Object.entries(required).some(([role,n])=>edits.filter(e=>e.role===role).length!==n)) return;
  for (const {r,width} of edits) r.style={...r.style,horizontalScalePct:width};
}

/** Recover a small, shared horizontal contact-divider offset from the
 * authored page without moving the table, changing a line box or shrinking
 * text. Both native fonts must still fit every existing cell. */
export function projectTwoPageContactDivider(part: DocumentPart, flow: Flow): void {
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.pages !== 2 ||
      flow.freeReference || flow.measuredBaselinesByPage?.length !== 2) return;
  const section = part.blocks.find(b => b.id === "cv.section.person");
  const t = section?.kind === "section" && section.width === "full" &&
    !section.contentIndentMm && section.blocks.length === 1 ? section.blocks[0] : undefined;
  if (t?.kind !== "table" || t.id !== "cv.person.contact" || t.position ||
      t.bodyBoundary || !t.widthMm || t.indentMm || t.widths.length !== 2 ||
      t.decoration?.borderWidthMm || t.rows.length !== 3 ||
      t.rows.some(r => r.cells.length !== 2 || r.cellDecorations || r.cellRowSpans ||
        r.spanContactColumns || r.cells.some(c => c.length !== 1))) return;
  const page = flow.measuredBaselinesByPage[0];
  const fields = new Map(page.map(f => [f.id, f]));
  if (fields.size !== page.length) return;
  const ids = [
    ["cv.person.address", "cv.person.place"],
    ["cv.person.phone", "cv.person.email"],
    ["cv.person.geburtsdatum.label", "cv.person.geburtsdatum"],
  ];
  const pad = t.decoration?.paddingXMm ?? 2;
  if (pad !== 0) return;
  const left = ids.slice(0, 2).map(([id]) => fields.get(id)?.xPt ?? NaN);
  const right = ids.map(([, id]) => fields.get(id)?.xPt ?? NaN);
  if (![...left, ...right].every(Number.isFinite) ||
      Math.abs(left[0] - left[1]) > .28 ||
      Math.max(...right) - Math.min(...right) > .28 ||
      Math.abs(left[0] - part.page.margins.left * 72 / 25.4) > .35) return;
  const offset = right[0] - left[0];
  const next = asMm(Math.round(offset * TWIPS_PER_POINT));
  const [old] = tableColumnWidths(t, t.widthMm);
  if (offset < 74 || offset > 81 || old - next < .6 || old - next > 1.6) return;
  const patch: Paragraph[] = [];
  for (const [i,r] of t.rows.slice(0, 2).entries()) {
    for (const [j,cell] of r.cells.entries()) {
      const p = cell[0];
      const id = ids[i][j];
      if (p.kind !== "paragraph" || p.id !== id || p.runs.length !== 1 ||
          p.flowSurface || p.list || p.indentMm || p.rightIndentMm || p.controlPlacement ||
          p.fieldControls || !p.exactLineHeightPt) return;
      const run = p.runs[0], style = run.style, f = fields.get(id);
      if (!f || f.lines !== 1 || normalize(f.text) !== normalize(run.text)) return;
      if (style.bold || style.italic || style.allCaps || style.trackingPt ||
          /[\r\n\t]/.test(run.text)) return;
      const faces = cvRegularNativeAdvance(run.text, 5);
      const need = Math.round(style.sizePt * 2) / 2 * (style.horizontalScalePct ?? 100) / 100;
      const avail = (j === 0 ? next : t.widthMm - old) * 72 / 25.4;
      if (!faces || !Number.isFinite(need) || faces.some(face => face.full * need + 2.2 > avail))
        return;
      if (j === 1) patch.push(p);
    }
  }
  // Only the address and email rows share this smaller authored divider.
  // Keep the birth label's existing reserved cell and the original line width.
  const adjustment = asMm(Math.round((old - next) * 1440 / 25.4));
  for (const p of patch) {
    p.indentMm = -adjustment;
    p.rightIndentMm = adjustment;
  }
}

/** Place a plain email on the authored baseline grid without shortening its phone cell.
 * The eye sees the same start while the fallback text keeps its native line box.
 */
export function projectTwoPageNarrowEmailLane(part: DocumentPart, flow: Flow): void {
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.pages !== 2 ||
      flow.freeReference || flow.measuredBaselinesByPage?.length !== 2 ||
      flow.measuredBaselinesByPage[1].some(f => f.id.startsWith("cv.person."))) return;
  const seam = part.blocks.findIndex(b => b.kind === "page-break" && b.id === "cv.classic.page.2");
  const person = part.blocks.slice(0, seam).find(b => b.id === "cv.section.person");
  const grid = person?.kind === "section" && person.width === "full" &&
    !person.contentIndentMm && person.blocks.length === 1 ? person.blocks[0] : undefined;
  if (seam < 0 || grid?.kind !== "table" || grid.id !== "cv.person.contact" ||
      !grid.widthMm || grid.indentMm || grid.position || grid.bodyBoundary ||
      grid.widths.length !== 2 || grid.rows.length !== 3 ||
      (grid.decoration?.paddingXMm ?? 2) !== 0 || grid.decoration?.borderWidthMm) return;
  const row = grid.rows[1];
  if (row.spanContactColumns || row.cellDecorations || row.cellRowSpans ||
      row.cells.length !== 2 || row.cells.some(cell => cell.length !== 1)) return;
  const [phone,email] = row.cells.map(cell => cell[0]);
  if (phone.kind !== "paragraph" || email.kind !== "paragraph" ||
      phone.id !== "cv.person.phone" || email.id !== "cv.person.email" ||
      [phone,email].some(p => p.runs.length !== 1 || !p.exactLineHeightPt || p.indentMm ||
        p.rightIndentMm || p.list || p.flowSurface || p.align !== "left" ||
        p.controlPlacement || p.fieldControls)) return;
  const p = phone.runs[0], e = email.runs[0];
  if (!/^[+\d() .-]+$/.test(p.text) || !/^[^\s@]+@[^\s@]+[.][^\s@]+$/.test(e.text) ||
      [p,e].some(r => r.style.bold || r.style.italic || r.style.trackingPt ||
        r.style.allCaps || r.style.horizontalScalePct != null ||
        !/^(Arial|Trebuchet MS)$/i.test(r.style.font))) return;
  const fields = flow.measuredBaselinesByPage[0];
  const bound = new Map(fields.map(f => [f.id,f]));
  const phoneField = bound.get(phone.id), emailField = bound.get(email.id);
  const phoneX = phoneField?.xPt, emailX = emailField?.xPt;
  const authoredWidth = emailField?.firstWidthPt;
  if (bound.size !== fields.length || !phoneField || !emailField ||
      phoneField.lines !== 1 || emailField.lines !== 1 ||
      phoneField.text !== p.text || emailField.text !== e.text ||
      phoneX == null || emailX == null || !Number.isFinite(phoneX) || !Number.isFinite(emailX) ||
      Math.abs(phoneField.baselinePt - emailField.baselinePt) > .3 ||
      authoredWidth == null || !Number.isFinite(authoredWidth) || authoredWidth < 50) return;
  const [leftMm,rightMm] = tableColumnWidths(grid,grid.widthMm);
  const toPt = (mm:number) => mm * 72 / 25.4;
  if (Math.abs(phoneX - toPt(part.page.margins.left)) > .35) return;
  const target = emailX - phoneX;
  const delta = Math.round((toPt(leftMm) - target) * TWIPS_PER_POINT);
  if (delta < 8 || delta > 64) return;
  const pFaces = cvRegularNativeAdvance(p.text,5), eFaces = cvRegularNativeAdvance(e.text,5);
  if (!pFaces?.length || !eFaces?.length) return;
  const fontPt = (r:Paragraph["runs"][number]) => Math.round(r.style.sizePt*2)/2;
  const phoneWidth = Math.max(...pFaces.map(f => f.full * fontPt(p)));
  const mailWidths = eFaces.map(f => f.full * fontPt(e));
  if (phoneWidth + 1.8 > target || Math.max(...mailWidths) + 4 > toPt(rightMm)) return;
  const mean = mailWidths.reduce((a,b) => a+b,0) / mailWidths.length;
  // This existing opening-row ink proof accepts native scales from 92 upward.
  // Do not disturb an unrelated earlier baseline witness.
  if (e.style.baselineLiftHalfPt != null && !email.stockContactRowOptics) return;
  const scale = Math.max(92,Math.min(98,Math.round(100*authoredWidth/mean)));
  const improvesBoth = mailWidths.every(w => Math.abs(w*scale/100-authoredWidth)+.75 <
    Math.abs(w-authoredWidth));
  const style = improvesBoth ? {...e.style,horizontalScalePct:scale} : e.style;
  if (email.stockContactRowOptics &&
      !isStableContactRun({...email, runs:[{...e,style}]})) return;
  email.indentMm = -asMm(delta);
  email.rightIndentMm = asMm(delta);
  if (improvesBoth) e.style = style;
}

/** Calibrate the editable stock Sunrise masthead and school glyphs within
 * their original native line boxes. An authored single line and adequate
 * native margins are mandatory for every member of the group. */
export function projectSunriseSchoolAndTitleInk(part: DocumentPart, flow: Flow): void {
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.pages !== 2 ||
      flow.freeReference || flow.measuredBaselinesByPage?.length !== 2) return;
  const seam = part.blocks.findIndex(b => b.kind === "page-break" && b.id === "cv.classic.page.2");
  if (seam < 1 || part.blocks.slice(seam + 1).some(b => b.kind === "page-break")) return;
  const blocks = part.blocks.slice(0,seam);
  const school = blocks.find(b => b.id === "cv.section.schule");
  const title = blocks.find(b => b.id === "cv.documentTitle");
  if (school?.kind !== "section" || school.width !== "full" ||
      school.startPage !== 1 || school.contentIndentMm || school.blocks.length !== 1 ||
      title?.kind !== "paragraph" || walkBlocks(blocks).some(b=>b.kind==="image")) return;
  const entry = school.blocks[0];
  const grid = entry.kind === "entry" && entry.blocks.length === 1 ? entry.blocks[0] : undefined;
  if (grid?.kind !== "table" || grid.id !== entry.id + ".dateRail" || grid.position ||
      grid.bodyBoundary || grid.rows.length !== 1 || grid.rows[0].cellDecorations ||
      grid.rows[0].cellRowSpans || grid.rows[0].cells.length !== 2 ||
      grid.rows[0].cells[0].length !== 1 || grid.rows[0].cells[1].length !== 3) return;
  const page = flow.measuredBaselinesByPage[0], authored = new Map(page.map(f=>[f.id,f]));
  if (authored.size !== page.length) return;
  const native = measureNativeFlow({...part,blocks}, authored, true);
  if (!native || native.bottom > twips(part.page.heightMm - 4)) return;
  const [[date],[,place,description]] = grid.rows[0].cells;
  const values = [title,date,place,description];
  const roles = ["cv.documentTitle", entry.id+".date", entry.id+".place", entry.id+".description"];
  const phase = [2,-3,-2,-2];
  const edits: {p:Paragraph; proof:Parameters<typeof applyOpeningRoleOptics>[1]}[] = [];
  for (const [i,row] of values.entries()) {
    if (row?.kind !== "paragraph" || row.id !== roles[i] || row.runs.length !== 1) return;
    const x = native.fields.get(row.id), y = authored.get(row.id), r = row.runs[0];
    if (!x?.laneWidthMm || !y || y.lines !== 1 || !Number.isFinite(y.baselinePt) ||
        !y.firstWidthPt || Math.abs(x.baseline/20-y.baselinePt) > 7 ||
        y.firstWidthPt > x.laneWidthMm * 72/25.4 - 5 || normalize(y.text)!==normalize(r.text))
      return;
    const proof = {cohort:"sunrise" as const, text:r.text, pitch:x.pitch,
      observedLines:1 as const, oldLift:r.style.baselineLiftHalfPt,
      oldWidth:r.style.horizontalScalePct, lift:phase[i], factor:100};
    if (!canApplyOpeningRoleOptics(row,proof)) return;
    edits.push({p:row,proof});
  }
  for (const {p,proof} of edits) applyOpeningRoleOptics(p,proof);
}

/** Preserve the old native border's footprint but paint the longer Mono Luxe
 * rules alongside their editable heading, without overlapping either Word face. */
export function projectMonoLuxeTwoPageInlineRules(part: DocumentPart, flow: Flow): void {
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.pages !== 2 ||
    flow.freeReference || flow.measuredBaselinesByPage?.length !== 2) return;
  const width = part.page.widthMm - part.page.margins.left - part.page.margins.right;
  if (Math.abs(width - 176) > .25) return;
  const seams = part.blocks.flatMap((b,i)=>b.kind==="page-break" && b.pageBreakBefore &&
    b.id==="cv.classic.page.2" ? [i] : []);
  if (seams.length !== 1 || walkBlocks(part.blocks).some(b=>b.kind==="image")) return;
  const edits: {row:Paragraph;after:number;ruleColor:string; run:Paragraph["runs"][number];
    beforeStyle:Paragraph["runs"][number]["style"]; surface:NonNullable<Paragraph["measuredInlineRule"]>}[]=[];
  const pages: {part:DocumentPart;authored:Map<string,Authored>;original:NonNullable<ReturnType<typeof measureNativeFlow>>}[]=[];
  for (const i of [0,1] as const) {
    const samples = i === 0 ? flow.measuredOpeningRuleGeometry : flow.measuredContinuationRuleGeometry;
    const fields = flow.measuredBaselinesByPage[i];
    const authored = new Map(fields.map(f=>[f.id,f]));
    if (authored.size !== fields.length || !samples || Object.keys(samples).length !== (i === 0 ? 2 : 5)) return;
    const blocks = i === 0 ? part.blocks.slice(0,seams[0]) : part.blocks.slice(seams[0]+1);
    const page = i === 0 ? part.page : {...part.page, margins:{...part.page.margins,top:part.page.margins.top+asMm(20)}};
    const shadow = {...part,blocks,page};
    const native = measureNativeFlow(shadow,authored,true);
    const ids = i === 0 ? ["schule","erfahrung"] : ["sprachen","hobbys","staerken","referenzen"];
    if (!native || native.bottom > twips(part.page.heightMm-4)) return;
    pages.push({part:shadow,authored,original:native});
    const sections=blocks.filter(b=>b.kind==="section" && b.heading && Object.hasOwn(samples,b.heading.id));
    if (sections.length !== (i === 0 ? 2 : 5) || sections.some((s,j)=>s.kind!=="section" ||
      (j < ids.length ? s.id!=="cv.section."+ids[j] : !/^cv[.]section[.]custom:[^.]+$/.test(s.id)))) return;
    for (const s of sections) {
      if (s.kind!=="section" || !s.heading || s.width!=="full" || s.startPage!==1) return;
      const r=s.heading,m=authored.get(r.id),ob=samples[r.id],f=native.fields.get(r.id);
      const a=ob?.surface,r0=a?.rule,run=r.runs[0],style=run?.style;
      if (!f || !m || m.lines!==1 || !a || !r0 || !run || !style || r.runs.length!==1 ||
        r.role!=="heading" || r.align!=="left" || r.ruleColor!=="8F949B" ||
        r.flowSurface || r.measuredInlineRule || r.leadingRule || r.bottomRule ||
        r.list || r.indentMm || r.rightIndentMm || twips(r.afterMm)!==0 ||
        Math.round((r.exactLineHeightPt??0)*20)!==226 || style.font!=="Times New Roman" ||
        !style.bold || style.italic || style.underline || style.allCaps ||
        style.trackingPt || style.horizontalScalePct || Math.abs(style.sizePt-10.5)>.01 ||
        normalize(m.text)!==normalize(run.text) || normalize(m.text)!==normalize(ob.text) ||
        !Number.isFinite(ob.centrePt) || Math.abs(a.rowWidthMm-width)>.3 ||
        Math.abs(a.rowWidthMm-(f.laneWidthMm??0))>.3 || r0.color!=="1F2937" ||
        Math.abs(r0.opacity-.5)>.004 || Math.abs(r0.heightMm-.2975)>.012 ||
        Math.abs(r0.gapMm-2.984)>.08) return;
      const adv=cvPinnedBoldWordAdvance(run.text,4);
      if (!adv || !Number.isFinite(m.firstWidthPt) || !Number.isFinite(m.toLastOriginPt)) return;
      // Both actual editable font faces must be wider than the same measured
      // authored heading. A bounded native width fit does not change its line box.
      const target=m.firstWidthPt!;
      const widths=adv.map(face=>10.5*face.full);
      if (target<31 || target>130 || widths.some(w=>w<target+1.8 || w>target+24 ||
        Math.abs(w*.94-target)>=Math.abs(w-target))) return;
      const authoredX=a.widthMm+r0.gapMm;
      const x=Math.max(20,authoredX,Math.max(...adv.map(w=>w.full))*10.5*25.4/72+1.25);
      const lead=f.originalBefore/20, mo=/^cv[.]section[.]custom:[^.]+[.]heading$/.test(r.id);
      const folded=i===1 && /^cv[.]section[.](staerken|referenzen)[.]heading$/.test(r.id);
      const sourcePhase=ob.centrePt!-f.lineTop/20;
      if (x-authoredX>8 || width-x<100 || sourcePhase<5.6 || sourcePhase>7.4 ||
        (mo ? lead<6.3||lead>6.9 : lead<.8||lead>4.2)) return;
      const ownership=folded?Math.min(lead,2.1):lead;
      const y=(sourcePhase+ownership+.12)*25.4/72-r0.heightMm/2;
      if (y<1.9 || y>5.5) return;
      edits.push({row:r,after:r.afterMm,ruleColor:r.ruleColor,run,beforeStyle:style,
        surface:{xMm:x,yMm:y,widthMm:width-x,heightMm:r0.heightMm,color:r0.color,opacity:.36}});
    }
  }
  if (edits.length!==7 || pages.length!==2) return;
  for (const {row,surface,run,beforeStyle} of edits) {
    run.style={...beforeStyle,horizontalScalePct:94};
    row.measuredInlineRule=surface;
    row.afterMm+=asMm(50);
    delete row.ruleColor;
  }
  if (pages.some(({part,authored,original})=>{
    const now=measureNativeFlow(part,authored,true);
    return !now || Math.abs(now.bottom-original.bottom)>1 || [...original.fields].some(([id,p])=>
      Math.abs((now.fields.get(id)?.baseline??Infinity)-p.baseline)>1);
  })) for (const {row,after,ruleColor,run,beforeStyle} of edits) {
    run.style=beforeStyle;
    delete row.measuredInlineRule;
    row.afterMm=after;
    row.ruleColor=ruleColor;
  }
}

/** Fit only the lead of a transparent stock rule. Keep the editorial text,
 * line box, current vertical placement and trailing edge exactly as authored. */
export function projectMeasuredStockOpeningRuleStarts(part: DocumentPart, flow: Flow): void {
  const source=flow.measuredOpeningRuleGeometry, page=flow.measuredBaselinesByPage?.[0];
  if (part.id!=="cv" || part.layout.mode!=="classic" || flow.pages!==2 || flow.freeReference ||
    !page || flow.measuredBaselinesByPage?.length!==2 || !source ||
    Object.keys(source).length!==2) return;
  const i=part.blocks.findIndex(b=>b.kind==="page-break" && b.pageBreakBefore && b.id==="cv.classic.page.2");
  if (i<0 || part.blocks.filter(b=>b.kind==="page-break").length!==1) return;
  const blocks=part.blocks.slice(0,i);
  if (walkBlocks(blocks).some(b=>b.kind==="image")) return;
  const authored=new Map(page.map(p=>[p.id,p]));
  const ids=["cv.section.schule.heading","cv.section.erfahrung.heading"];
  if (authored.size!==page.length || ids.some(id=>!source[id] || !authored.has(id))) return;
  const shadow={...part,blocks};
  const native=measureNativeFlow(shadow,authored,true);
  if (!native) return;
  const changes=ids.map(id=>{
    const f=native.fields.get(id), row=f?.row, m=authored.get(id), sample=source[id];
    const capsule=row?.flowSurface, rule=capsule?.rule, observed=sample.surface.rule;
    const run=row?.runs[0], s=run?.style;
    if (!row || !capsule || !rule || !observed || !m || !run || !s || !f ||
      row.role!=="heading" || row.align!=="left" || row.runs.length!==1 ||
      row.measuredInlineRule || row.bottomRule || row.list ||
      (capsule.variant!==undefined && capsule.variant!=="rule") || capsule.fillOpacity ||
      capsule.gradientFill || capsule.outlineMm || capsule.radiusMm || capsule.paddingXMm || capsule.paddingYMm ||
      normalize(run.text)!==normalize(m.text) || normalize(m.text)!==normalize(sample.text) || m.lines!==1 ||
      !s.bold || !s.allCaps || s.italic || s.underline || s.backgroundColor || s.horizontalScalePct ||
      observed.color!==rule.color || Math.abs(observed.heightMm-rule.heightMm)>.09 ||
      Math.abs(observed.opacity-rule.opacity)>.1) return;
    // The leading accent owns an inset before the editable heading and is
    // left untouched. Browser geometry is relative to the entire content row,
    // while the Word rail drawing origin already incorporates that inset.
    const inset=row.indentMm??0, accent=row.leadingRule;
    if (!accent || Math.abs(accent.widthMm+accent.gapMm-inset)>.04 ||
      !(Math.abs(inset-3.5)<.04 || Math.abs(inset-3.15)<.04) ||
      Math.abs(capsule.rowWidthMm+inset-sample.surface.rowWidthMm)>.65 ||
      Math.abs(capsule.rowWidthMm+inset-(f.laneWidthMm??0))>.65) return;
    const size=Math.round(s.sizePt*2)/2, tracking=Math.round((s.trackingPt??0)*20)/20;
    const text=run.text.toUpperCase(), faces=cvPinnedBoldWordAdvance(text);
    if (!faces || size<9.5 || size>10.5 || tracking<.6 || tracking>.8) return;
    const bound=Math.max(...faces.map(p=>p.full*size+Array.from(text).length*tracking))*25.4/72+1.35;
    const start=Math.max(bound,sample.surface.widthMm+observed.gapMm-inset);
    const current=capsule.widthMm+rule.gapMm, delta=current-start;
    const newWidth=Math.min(capsule.widthMm,start-.5);
    const gap=start-newWidth;
    if (!Number.isFinite(delta) || delta<1.7 || delta>8.5 || gap<.49 || gap>6 ||
      capsule.rowWidthMm-start<45) return;
    return {row,capsule,after:{...capsule,widthMm:newWidth,rule:{...rule,gapMm:gap}}};
  });
  if (changes.some(x=>!x)) return;
  for (const x of changes) if (x) x.row.flowSurface=x.after;
  const checked=measureNativeFlow(shadow,authored,true);
  if (!checked || checked.bottom!==native.bottom || [...native.fields].some(([id,f])=>
    checked.fields.get(id)?.baseline!==f.baseline)) {
    for (const x of changes) if (x) x.row.flowSurface=x.capsule;
  }
}

/** Tighten the four existing editable identity labels in the stock Warm 2
 * continuation only when both real Word-face advances overshoot their authored line. */
export function projectWarmTwoIdentityLabelWidths(part: DocumentPart, flow: Flow): void {
  const measured=flow.measuredBaselinesByPage?.[1];
  if (part.id!=="cv" || part.layout.mode!=="classic" || flow.pages!==2 || flow.freeReference ||
    !measured || flow.measuredBaselinesByPage?.length!==2) return;
  const breaks=part.blocks.flatMap((b,i)=>b.kind==="page-break" && b.pageBreakBefore &&
    b.id==="cv.classic.page.2" ? [i] : []);
  if (breaks.length!==1) return;
  const blocks=part.blocks.slice(breaks[0]+1);
  if (walkBlocks(blocks).some(p=>p.kind==="image" || p.kind==="page-break")) return;
  const authored=new Map(measured.map(x=>[x.id,x]));
  if (authored.size!==measured.length) return;
  const shadow={...part,blocks};
  const native=measureNativeFlow(shadow,authored,true);
  if (!native) return;
  const wanted={lang:2,refName:1,refContact:1};
  const changes: {role:keyof typeof wanted;run:Paragraph["runs"][number];next:number}[]=[];
  for (const row of walkBlocks(blocks)) {
    if (row.kind!=="paragraph") continue;
    const id=withoutContinuationOrdinal(row.id);
    const role=/^cv[.]entry[.]sprachen:[^.]+[.]name$/.test(id)?"lang"
      :/^cv[.]entry[.]referenzen:[^.]+[.]name$/.test(id)?"refName"
      :/^cv[.]entry[.]referenzen:[^.]+[.]contact$/.test(id)?"refContact":undefined;
    if (!role) continue;
    const m=authored.get(id), f=native.fields.get(row.id), run=row.runs[0], s=run?.style;
    const body=role==="refContact", old=s?.horizontalScalePct??100, expected=role==="lang"?116:role==="refName"?123:100;
    if (!run || !s || !m || m.lines!==1 || m.text!==run.text || !f?.laneWidthMm ||
      row.role!=="body" || row.align!=="left" || row.runs.length!==1 || row.list || row.flowSurface ||
      row.controlPlacement || row.fieldControls || row.beforeMm || row.indentMm || row.rightIndentMm ||
      s.italic || s.underline || s.allCaps || s.backgroundColor || s.trackingPt || s.baselineLiftHalfPt ||
      Boolean(s.bold)===body || old!==expected || Math.round(s.sizePt*2)!==(body?21:19) ||
      Math.round((row.exactLineHeightPt??0)*20)!==(role==="lang"?249:role==="refName"?264:258) ||
      twips(row.afterMm)!==(role==="lang"?31:18) ||
      !Number.isFinite(m.firstWidthPt) || !Number.isFinite(m.baselinePt) ||
      Math.abs(f.baseline/20-m.baselinePt)>6 || /[\r\n\t]/.test(run.text)) return;
    const widths=(body?cvPinnedRegularWordAdvance(run.text):cvPinnedBoldWordAdvance(run.text,4))
      ?.map(x=>x.full*Math.round(s.sizePt*2)/2*old/100);
    const target=m.firstWidthPt!, next=Math.round(old*.97);
    if (!widths || target<30 || target>84 || widths.some(w=>w<target+.75 || w>target+9 ||
      w>f.laneWidthMm!*72/25.4-4 || Math.abs(w*next/old-target)>=Math.abs(w-target))) return;
    changes.push({role,run,next});
  }
  if (Object.entries(wanted).some(([role,n])=>changes.filter(x=>x.role===role).length!==n)) return;
  for (const {run,next} of changes) run.style={...run.style,horizontalScalePct:next};
}

/** Re-centre just the five known thin continuation rules within their
 * decorative surfaces. Text, accents, images and the page break stay put. */
export function projectStockContinuationRuleCentre(part: DocumentPart, flow: Flow, profile:"studio2"|"gallery"): void {
  const page=flow.measuredBaselinesByPage?.[1], witness=flow.measuredContinuationRuleGeometry;
  if (part.id!=="cv" || part.layout.mode!=="classic" || flow.pages!==2 || flow.freeReference ||
      flow.measuredBaselinesByPage?.length!==2 || !page || !witness || Object.keys(witness).length!==5) return;
  const cuts=part.blocks.flatMap((q,i)=>q.kind==="page-break" && q.pageBreakBefore &&
    q.id==="cv.classic.page.2"?[i]:[]);
  if (cuts.length!==1) return;
  const tail=part.blocks.slice(cuts[0]+1);
  const keys=["sprachen","hobbys","staerken","referenzen"];
  if (tail.length!==5 || tail.some((b,i)=>b.kind!=="section" || b.width!=="full" ||
      b.contentIndentMm || (i<4? b.id!=="cv.section."+keys[i] : !/^cv[.]section[.]custom:[^.]+$/.test(b.id))) ||
      walkBlocks(tail).some(q=>q.kind==="image")) return;
  const source=new Map(page.map(p=>[p.id,p]));
  if (source.size!==page.length) return;
  const marks=tail.map(b=>{
    if (b.kind!=="section") return;
    const h=b.heading, s=h?.flowSurface, r=s?.rule;
    const obj=h&&witness[h.id], a=h&&source.get(h.id), w=obj?.surface.rule;
    if (!h || !s || !r || !obj || !w || a?.lines!==1 || h.runs.length!==1 || h.align!=="left" ||
        h.role!=="heading" || h.list || h.measuredInlineRule || s.paddingYMm ||
        !Number.isFinite(obj.centrePt) || normalize(h.runs[0].text)!==normalize(a.text) ||
        normalize(obj.text)!==normalize(a.text) || r.color!==w.color ||
        Math.abs(w.heightMm-r.heightMm)>.16 || Math.abs(w.opacity-r.opacity)>.15 ||
        Math.abs((r.opticalOffsetMm??0))>.42 ||
        Math.abs(s.rowWidthMm-(profile==="studio2"?119.5:154))>1 ||
        Math.abs(s.rowWidthMm + (profile==="studio2" ? 3.5 : 0) - obj.surface.rowWidthMm) > 1.3) return;
    if (profile==="studio2") {
      // The leading accent occupies its own 3.5 mm in the authored row.
      // The editable paragraph's native paint surface starts after it.
      const inset=h.indentMm??0, lead=h.leadingRule;
      if (!lead || Math.abs(inset-3.5)>.06 || Math.abs(lead.widthMm+lead.gapMm-inset)>.06 ||
          Math.abs(s.rowWidthMm+inset-obj.surface.rowWidthMm)>.25) return;
    }
    const y=obj.centrePt!, after=(r.opticalOffsetMm??0)+(profile==="studio2"?-.25:.375);
    if (Math.abs(after)>(s.heightMm-r.heightMm)/2 || y<73 || y>295) return;
    return {r,after,y};
  });
  if (marks.some(x=>!x)) return;
  const verified=marks.filter(x=>!!x);
  if (verified.slice(1).some((x,i)=>x.y-verified[i].y<44 || x.y-verified[i].y>72)) return;
  for (const {r,after} of verified) r.opticalOffsetMm=after;
}

/** Calibrate only the transparent raster paint of the measured narrow rail.
 * The CSS and native renderer place the editable heading in the same row;
 * the native raster stroke needs its own phase and ink coverage correction. */
export function projectTerracottaContinuationRailPaint(part: DocumentPart, flow: Flow): void {
  const page=flow.measuredBaselinesByPage?.[1], measured=flow.measuredContinuationRuleGeometry;
  if (part.id!=="cv" || part.layout.mode!=="classic" || flow.pages!==2 || flow.freeReference ||
      flow.measuredBaselinesByPage?.length!==2 || !page || !measured || Object.keys(measured).length!==5) return;
  const cuts=part.blocks.flatMap((b,i)=>b.kind==="page-break" && b.pageBreakBefore &&
    b.id==="cv.classic.page.2"?[i]:[]);
  if(cuts.length!==1) return;
  const tail=part.blocks.slice(cuts[0]+1), keys=["sprachen","hobbys","staerken","referenzen"];
  if(tail.length!==5 || tail.some((b,i)=>b.kind!=="section" || b.width!=="full" || b.contentIndentMm ||
      (i<4? b.id!=="cv.section."+keys[i] : !/^cv[.]section[.]custom:[^.]+$/.test(b.id))) ||
      walkBlocks(tail).some(b=>b.kind==="image")) return;
  const baselines=new Map(page.map(x=>[x.id,x]));
  if(baselines.size!==page.length) return;
  const witnessed=tail.map(b=>{
    if(b.kind!=="section") return;
    const h=b.heading, s=h?.flowSurface, rr=s?.rule, m=h&&measured[h.id],
      a=h&&baselines.get(h.id), surface=m?.surface, r=surface?.rule;
    if(!h || !s || !rr || !m || !surface || !r || a?.lines!==1 || h.runs.length!==1 ||
       h.role!=="heading" || h.align!=="left" || h.indentMm || h.leadingRule || h.list ||
       h.measuredInlineRule || s.variant!=="rule" || surface.variant!=="rule" || s.paddingXMm || s.paddingYMm ||
       s.outlineMm || !Number.isFinite(m.centrePt) || normalize(m.text)!==normalize(a.text) ||
       normalize(h.runs[0].text)!==normalize(a.text) || rr.color!==r.color || rr.color!=="111111" ||
       rr.opticalOffsetMm!==undefined || Math.abs(rr.opacity-.72)>.02 || Math.abs(r.opacity-rr.opacity)>.015 ||
       Math.abs(s.rowWidthMm-112.04)>.4 || Math.abs(s.rowWidthMm-surface.rowWidthMm)>.04 ||
       Math.abs(s.widthMm-surface.widthMm)>.04 || Math.abs(rr.gapMm-r.gapMm)>.04 ||
       Math.abs(rr.heightMm-r.heightMm)>.04 || Math.abs(rr.heightMm-.554)>.03 ||
       (s.heightMm-rr.heightMm)/2 < .75) return;
    return {rule:rr,centre:m.centrePt!,heading:h,width:s.widthMm,rowWidth:s.rowWidthMm,sourceWidth:a.firstWidthPt};
  });
  if(witnessed.some(x=>!x)) return;
  const rails=witnessed.filter(x=>!!x);
  if(rails[0].centre<72 || rails[0].centre>80 || rails.at(-1)!.centre>280 ||
    rails.slice(1).some((r,i)=>r.centre-rails[i].centre<40 || r.centre-rails[i].centre>66)) return;
  for(const {rule,heading,width,rowWidth,sourceWidth,centre} of rails) {
    rule.opticalOffsetMm=.75;
    rule.opacity=.63;
    // The first compact heading uses the same rule but two rasterisers
    // cover its stroke one fraction of a point higher than Writer does.
    if(import.meta.env.VITE_CV_FLOW_TERRACOTTA_FIRST_RAIL_INK_LAB==="1" &&
       heading.id==="cv.section.sprachen.heading" && centre>=74 && centre<=78) {
      rule.opticalOffsetMm=.50;
      rule.opacity=.70;
    }
    if(import.meta.env.VITE_CV_FLOW_TERRACOTTA_TRAILING_GAP_LAB!=="1")continue;
    // The app's light heading font is narrower than both editable Word
    // fonts for longer labels. Leave a readable gap after real native
    // glyphs without moving the heading or shortening the far edge.
    const run=heading.runs[0],s=run.style;
    if(!sourceWidth || !s.bold || s.italic || s.allCaps || s.backgroundColor || s.underline)continue;
    const faces=cvPinnedBoldWordAdvance(run.text,4);
    if(!faces)continue;
    const size=Math.round(s.sizePt*2)/2, tracking=Math.round((s.trackingPt??0)*20)/20;
    const inks=faces.map(face=>(face.full*size*(s.horizontalScalePct??100)/100 +
      tracking*Math.max(0,Array.from(run.text).length-1))*25.4/72);
    const nativeWidth=Math.max(...inks);
    if(Math.abs(width-sourceWidth*25.4/72)>.75 || nativeWidth<=width+.5)continue;
    const correction=Math.max(0,nativeWidth+2.3-(width+rule.gapMm));
    if(correction<.35 || correction>4.25 || rowWidth-width-rule.gapMm-correction<37)continue;
    rule.gapMm+=correction;
  }
}

/** Bring the measured, short continuation rows back into the compact
 * reading lane without touching the actual columns, list markers, or wraps. */
export function projectTerracottaContinuationReadWidth(part:DocumentPart,flow:Flow):void {
  const page=flow.measuredBaselinesByPage?.[1];
  if(part.id!=="cv" || part.layout.mode!=="classic" || flow.pages!==2 || flow.freeReference ||
     flow.measuredBaselinesByPage?.length!==2 || !page?.length)return;
  const cuts=part.blocks.flatMap((b,i)=>b.kind==="page-break" && b.id==="cv.classic.page.2" && b.pageBreakBefore?[i]:[]);
  if(cuts.length!==1)return;
  const tail=part.blocks.slice(cuts[0]+1),observed=new Map(page.map(f=>[f.id,f]));
  if(observed.size!==page.length || walkBlocks(tail).some(b=>b.kind==="image") ||
     tail.some(b=>b.kind==="section" && (b.width!=="full" || b.contentIndentMm)))return;
  const layout=measureNativeFlow({...part,blocks:tail},observed,true);
  if(!layout)return;
  for(const row of walkBlocks(tail)){
    if(row.kind!=="paragraph" || row.role!=="body" || row.align!=="left" || !row.exactLineHeightPt ||
       row.runs.length!==1 || row.flowSurface || row.fieldControls || row.controlPlacement || row.tabStopsMm)continue;
    const key=withoutContinuationOrdinal(row.id);
    const list=/^cv[.]entry[.](hobbys|staerken):[^.]+$/.exec(key);
    const lang=/^cv[.]entry[.]sprachen:[^.]+[.](name|level)$/.exec(key);
    const f=observed.get(key),box=layout.fields.get(row.id),r=row.runs[0],s=r.style;
    if((!list&&!lang) || (list?row.list!=="bullet":Boolean(row.list)) || !f || !box?.laneWidthMm ||
       f.lines!==1 || f.text!==r.text || !f.toLastOriginPt || f.toLastOriginPt<26 ||
       !f.firstWidthPt || f.firstWidthPt>115 || s.allCaps || s.italic || s.underline || s.trackingPt ||
       s.baselineLiftHalfPt || Boolean(s.bold)!==(lang?.[1]==="name"))continue;
    const stock=list?102:lang?.[1]==="name"?105:101, scale=list?(list[1]==="hobbys"?92:91):lang?.[1]==="name"?100:93;
    if(s.horizontalScalePct!==stock)continue;
    const faces=s.bold?cvPinnedBoldWordAdvance(r.text,4):cvPinnedRegularWordAdvance(r.text);
    if(!faces)continue;
    const size=Math.round(s.sizePt*2)/2, target=f.toLastOriginPt;
    const widths=faces.map(m=>m.prefix*size);
    const lane=box.laneWidthMm*72/25.4-(list?20:5);
    if(size<9 || size>11.5 || f.firstWidthPt>lane || faces.some(f=>f.full*size*stock/100>lane) ||
       widths.some(w=>w*stock/100<target+.3 ||
         Math.abs(w*scale/100-target)>Math.abs(w*stock/100-target)+.5))continue;
    r.style={...s,horizontalScalePct:scale};
  }
}

/** Use the author's flush rule lane, not the full Word text lane, on
 * the already editable gradient headings of the stock second sheet. */
export function projectVerlaufContinuationRailPaint(part: DocumentPart, flow: Flow): void {
  const fields=flow.measuredBaselinesByPage?.[1], geometry=flow.measuredContinuationRuleGeometry;
  if(part.id!=="cv" || part.layout.mode!=="classic" || flow.pages!==2 || flow.freeReference ||
     flow.measuredBaselinesByPage?.length!==2 || !fields || !geometry || Object.keys(geometry).length!==5) return;
  const seams=part.blocks.flatMap((b,i)=>b.kind==="page-break"&&b.pageBreakBefore&&b.id==="cv.classic.page.2"?[i]:[]);
  if(seams.length!==1)return;
  const tail=part.blocks.slice(seams[0]+1),ids=["sprachen","hobbys","staerken","referenzen"];
  if(tail.length!==5 || tail.some((b,i)=>b.kind!=="section" || b.width!=="full" || b.contentIndentMm ||
      (i<4? b.id!=="cv.section."+ids[i] : !/^cv[.]section[.]custom:[^.]+$/.test(b.id))) ||
      walkBlocks(tail).some(b=>b.kind==="image"))return;
  const authored=new Map(fields.map(f=>[f.id,f]));
  if(authored.size!==fields.length)return;
  const edits=tail.map(b=>{
    if(b.kind!=="section")return;
    const h=b.heading,p=h?.flowSurface,r=p?.rule,g=h&&geometry[h.id],s=g?.surface,w=s?.rule,a=h&&authored.get(h.id);
    if(!h || !p || !r || !g || !s || !w || a?.lines!==1 || h.runs.length!==1 ||
        h.role!=="heading" || h.align!=="left" || h.list || h.leadingRule || h.measuredInlineRule ||
        !h.runs[0].style.allCaps || normalize(g.text)!==normalize(a.text) || normalize(h.runs[0].text)!==normalize(a.text) ||
        Math.abs((h.indentMm??0)-3)>.06 || p.variant!==undefined || p.outlineMm || p.fillOpacity!==0 ||
        p.gradientFill?.map(stop=>stop.offsetPct).join(",")!=="0,62,100" ||
        Math.abs(p.paddingXMm-3.06)>.06 || Math.abs(p.paddingYMm-1.08)>.06 ||
        Math.abs((w.gapMm??1))>.06 || r.opticalOffsetMm!==undefined ||
        Math.abs(w.heightMm-r.heightMm)>.035 || r.color!==w.color || Math.abs(r.opacity-w.opacity)>.02 ||
        Math.abs(s.rowWidthMm-164.02)>.45 || Math.abs(s.widthMm-94.46)>.45 ||
        Math.abs(p.rowWidthMm-170.02)>.45 || Math.abs(p.widthMm-85.07)>.45 ||
        !Number.isFinite(g.centrePt))return;
    // These stock rows' gradient and the browser main lane start at the
    // same rendered origin; the native paint already carries the indent.
    const width=s.rowWidthMm, gap=s.widthMm+w.gapMm-p.widthMm;
    if(gap<8.9 || gap>9.9 || width-p.widthMm-gap<68 || width-p.widthMm-gap>71)return;
    return {p,r,width,gap,y:g.centrePt!};
  });
  if(edits.some(e=>!e))return;
  const ok=edits.filter(e=>!!e);
  if(ok[0].y<76 || ok[0].y>82 || ok.at(-1)!.y>310 ||
      ok.slice(1).some((e,i)=>e.y-ok[i].y<44 || e.y-ok[i].y>71))return;
  for(const {p,r,width,gap} of ok) {
    p.rowWidthMm=width;
    p.rule={...r,gapMm:gap,opticalOffsetMm:.5,opacity:r.opacity*.87};
  }
}

/** Calibrate the ink and vertical phase on shared stock continuation rails.
 * The renderer has the same text and course-of-flow geometry already, so do
 * not move paragraphs, change their widths, or restyle the heading. */
export function projectSharedContinuationRailPhase(
  part:DocumentPart, flow:Flow, profile:"aurora"|"cove"|"sunrise",
): void {
  const page=flow.measuredBaselinesByPage?.[1], measured=flow.measuredContinuationRuleGeometry;
  if (part.id!=="cv" || part.layout.mode!=="classic" || flow.pages!==2 || flow.freeReference ||
      flow.measuredBaselinesByPage?.length!==2 || !page || !measured || Object.keys(measured).length!==5) return;
  const cuts=part.blocks.flatMap((b,i)=>b.kind==="page-break" && b.pageBreakBefore &&
    b.id==="cv.classic.page.2"?[i]:[]);
  if(cuts.length!==1) return;
  const tail=part.blocks.slice(cuts[0]+1), keys=["sprachen","hobbys","staerken","referenzen"];
  if(tail.length!==5 || tail.some((b,i)=>b.kind!=="section" || b.width!=="full" || b.contentIndentMm ||
      (i<4? b.id!=="cv.section."+keys[i] : !/^cv[.]section[.]custom:[^.]+$/.test(b.id))) ||
      walkBlocks(tail).some(b=>b.kind==="image")) return;
  const baselines=new Map(page.map(x=>[x.id,x]));
  if(baselines.size!==page.length) return;
  const spec=profile==="sunrise"?{width:176.01,height:.616,opacity:.72,phase:.32,inkRatio:.835}
    :{width:170.02,height:.554,opacity:profile==="cove"?.68:.72,phase:.40,inkRatio:.89};
  const marks=tail.map(b=>{
    if(b.kind!=="section") return;
    const h=b.heading, s=h?.flowSurface, rr=s?.rule, m=h&&measured[h.id],
      a=h&&baselines.get(h.id), surface=m?.surface, r=surface?.rule;
    if(!h || !s || !rr || !m || !surface || !r || a?.lines!==1 || h.runs.length!==1 ||
       h.role!=="heading" || h.align!=="left" || h.indentMm || h.leadingRule || h.list || h.measuredInlineRule ||
       s.variant!==undefined || s.fillOpacity!==0 || s.gradientFill || surface.variant!=="rule" ||
       s.paddingXMm || s.paddingYMm || s.outlineMm || !Number.isFinite(m.centrePt) ||
       normalize(m.text)!==normalize(a.text) || normalize(h.runs[0].text)!==normalize(a.text) ||
       rr.color!==r.color || rr.color!=="1F2937" || rr.opticalOffsetMm!==undefined ||
       Math.abs(rr.opacity-spec.opacity)>.02 || Math.abs(r.opacity-rr.opacity)>.015 ||
       Math.abs(s.rowWidthMm-spec.width)>.4 || Math.abs(s.rowWidthMm-surface.rowWidthMm)>.04 ||
       Math.abs(rr.heightMm-r.heightMm)>.035 || Math.abs(rr.heightMm-spec.height)>.035 ||
       Math.abs(surface.widthMm+r.gapMm-s.widthMm-rr.gapMm)>3.5 ||
       (s.heightMm-rr.heightMm)/2 < spec.phase) return;
    return {rule:rr,centre:m.centrePt!};
  });
  if(marks.some(x=>!x)) return;
  const rails=marks.filter(x=>!!x);
  if(rails[0].centre<72 || rails[0].centre>81 || rails.at(-1)!.centre>300 ||
    rails.slice(1).some((r,i)=>r.centre-rails[i].centre<40 || r.centre-rails[i].centre>71)) return;
  for(const {rule} of rails) {
    rule.opticalOffsetMm=spec.phase;
    rule.opacity*=spec.inkRatio;
  }
}

/** Preserve the position of the three continuation rules which share the
 * authored leading phase. The two already aligned rows remain untouched. */
export function projectDiagonalContinuationRulePaint(part: DocumentPart, flow: Flow, calibrateInk = false, calibrateBody = false): void {
  const measured = flow.measuredContinuationRuleGeometry, page = flow.measuredBaselinesByPage?.[1];
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.pages !== 2 ||
      flow.freeReference || !measured || Object.keys(measured).length !== 5 || !page ||
      flow.measuredBaselinesByPage?.length !== 2) return;
  const cuts = part.blocks.flatMap((b,i) => b.kind === "page-break" &&
    b.pageBreakBefore && b.id === "cv.classic.page.2" ? [i] : []);
  if (cuts.length !== 1) return;
  const tail=part.blocks.slice(cuts[0]+1), roles=["sprachen","hobbys","staerken","referenzen"];
  if (tail.length !== 5 || tail.some((b,i) => b.kind !== "section" || b.width !== "full" ||
      b.contentIndentMm || (i < 4 ? b.id !== "cv.section."+roles[i] : !/^cv\.section\.custom:[^.]+$/.test(b.id))) ||
      walkBlocks(tail).some(b=>b.kind==="image")) return;
  const authored=new Map(page.map(f=>[f.id,f]));
  if (authored.size!==page.length) return;
  const native=measureNativeFlow({...part,blocks:tail},authored,true);
  if (!native) return;
  const rails=tail.map(b => {
    if (b.kind!=="section") return;
    const h=b.heading, surface=h?.flowSurface, r=surface?.rule;
    const source=h&&measured[h.id], author=h&&authored.get(h.id);
    const g=h&&native.fields.get(h.id), target=source?.surface.rule;
    if (!h || !surface || !r || !g || !source || !author || !target || h.runs.length!==1 ||
        h.align!=="left" || h.role!=="heading" || h.list || h.measuredInlineRule ||
        surface.fillOpacity!==0 || surface.paddingYMm || surface.outlineMm ||
        !Number.isFinite(source.centrePt) || author.lines!==1 ||
        normalize(source.text)!==normalize(author.text) ||
        normalize(h.runs[0].text)!==normalize(author.text) ||
        Math.abs(surface.rowWidthMm-176)>.5 ||
        Math.abs(surface.rowWidthMm-source.surface.rowWidthMm)>.5 ||
        Math.abs(r.heightMm-target.heightMm)>.12 || Math.abs(r.opacity-target.opacity)>.14 ||
        r.color!==target.color || r.color!=="1F2937" || r.opticalOffsetMm!==undefined ||
        (surface.heightMm-r.heightMm)/2<.25) return;
    const center=g.lineTop/20+surface.heightMm*36/25.4+1;
    return {r,delta:source.centrePt!-center,y:source.centrePt!};
  });
  if (rails.some(x=>!x)) return;
  const proved=rails.filter(x=>!!x);
  // Require the same five measured boxes, in their authored cadence. The
  // position witnesses select the three recurring rails; neither the
  // student's content nor the heading strings determine eligibility.
  if (proved[0].y<72 || proved[0].y>82 || proved.at(-1)!.y>310 ||
      proved.slice(1).some((v,i)=>v.y-proved[i].y<40 || v.y-proved[i].y>80)) return;
  if (proved.some((v,i)=>i%2===0 ? v.delta<.15 || v.delta>2.3 : Math.abs(v.delta)>1.1)) return;
  for (const [i,{r}] of proved.entries()) {
    if (i % 2 === 0) r.opticalOffsetMm = .25;
    // The same measured stock rule prints darker through the native PNG
    // path. Correct the decorative ink while leaving text and line geometry.
    if (calibrateInk && Math.abs(r.opacity - .72) <= .005) r.opacity *= .8;
  }
  if (!calibrateBody) return;
  const fields: Array<{p: Paragraph; witness: {text: string; lift: number; pitch: number}}> = [];
  for (const p of walkBlocks(tail)) {
    if (p.kind !== "paragraph") continue;
    const field = authored.get(p.id), actual = native.fields.get(p.id);
    const style = p.runs[0]?.style, width = field?.firstWidthPt, pitch = actual?.pitch;
    if (!style || !field || !actual || field.lines !== 1 || !width || !pitch ||
        !Number.isFinite(field.baselinePt) ||
        Math.abs(actual.baseline - field.baselinePt * 20) > 120 ||
        style.horizontalScalePct !== undefined || style.trackingPt ||
        style.baselineLiftHalfPt !== undefined) continue;
    const size = Math.round(style.sizePt * 2), id = p.id;
    const strength = /^cv[.]entry[.]staerken:[^.]+$/.test(id) && pitch === 292 && size === 24 && width > 85 && width < 157;
    const shortHobby = /^cv[.]entry[.]hobbys:[^.]+$/.test(id) && pitch === 292 && size === 24 && width > 26 && width < 55;
    const language = /^cv[.]entry[.]sprachen:[^.]+[.]level$/.test(id) && pitch === 280 && size === 24 && width > 55 && width < 138;
    const reference = /^cv[.]entry[.]referenzen:[^.]+[.](role|contact)$/.test(id) &&
        (pitch === 277 || pitch === 286) && size === 23 && width > 42 && width < 152;
    if (!(strength || shortHobby || language || reference)) continue;
    const witness = { text: field.text, lift: 1, pitch };
    if (canProjectContinuationBodyInk(p, witness)) fields.push({ p, witness });
  }
  if (fields.length < 6 || fields.length > 8) return;
  for (const {p, witness} of fields) applyVerifiedContinuationBodyInk(p, witness);
}

/** Calibrate the shared decorative continuation stroke without changing the
 * native heading, capsule, text, page split or the user's design settings. */
export function projectRepeatedContinuationRail(part:DocumentPart,flow:Flow,plain:boolean):void {
  const page=flow.measuredBaselinesByPage?.[1], rules=flow.measuredContinuationRuleGeometry;
  if(part.id!=="cv" || part.layout.mode!=="classic" || flow.pages!==2 || flow.freeReference ||
     flow.measuredBaselinesByPage?.length!==2 || !page || !rules || Object.keys(rules).length!==5) return;
  const split=part.blocks.flatMap((b,i)=>b.kind==="page-break" && b.pageBreakBefore &&
    b.id==="cv.classic.page.2"?[i]:[]);
  if(split.length!==1) return;
  const tail=part.blocks.slice(split[0]+1), keys=["sprachen","hobbys","staerken","referenzen"];
  if(tail.length!==5 || tail.some((b,i)=>b.kind!=="section" || b.width!=="full" ||
     b.startPage!==1 || b.contentIndentMm ||
     (i<4?b.id!=="cv.section."+keys[i]:!/^cv[.]section[.]custom:[^.]+$/.test(b.id))) ||
     walkBlocks(tail).some(b=>b.kind==="image" || b.kind==="page-break")) return;
  const text=new Map(page.map(m=>[m.id,m]));
  if(text.size!==page.length) return;
  const width=plain?170.02:176.01;
  const plan=tail.map(b=>{
    if(b.kind!=="section")return;
    const h=b.heading, id=h?.id??"", p=h?.flowSurface, r=p?.rule, m=rules[id],
      observed=m?.surface, mark=observed?.rule, a=text.get(id);
    if(!h || !p || !r || !m || !observed || !mark || !a || h.role!=="heading" ||
       h.align!=="left" || h.runs.length!==1 || h.indentMm || h.list || h.measuredInlineRule ||
       h.leadingRule || a.lines!==1 || !Number.isFinite(m.centrePt) ||
       normalize(h.runs[0].text)!==normalize(a.text) || normalize(a.text)!==normalize(m.text) ||
       r.color!=="1F2937" || r.color!==mark.color || r.opticalOffsetMm!==undefined ||
       Math.abs(r.opacity-.72)>.02 || Math.abs(mark.opacity-r.opacity)>.03 ||
       Math.abs(r.heightMm-.616)>.04 || Math.abs(mark.heightMm-r.heightMm)>.09 ||
       p.paddingYMm || p.outlineMm || p.gradientFill ||
       Math.abs(p.rowWidthMm-width)>.45 || Math.abs(observed.rowWidthMm-width)>.55 ||
       Math.abs((p.widthMm+r.gapMm)-(observed.widthMm+mark.gapMm))>4.5 ||
       Math.abs(p.heightMm-3.95)>.14 ||
       (plain?(p.variant!=="rule" || p.paddingXMm!==0 || p.fillOpacity)
       :(p.variant!==undefined || Math.abs(p.paddingXMm-2.4)>.08 ||
         Math.abs((p.fillOpacity??0)-.09)>.015)))return;
    return {r,centre:m.centrePt!};
  });
  if(plan.some(x=>!x))return;
  const verified=plan.filter(x=>!!x);
  if(verified[0].centre<74 || verified[0].centre>80 || verified.at(-1)!.centre>296 ||
     verified.slice(1).some((x,i)=>x.centre-verified[i].centre<39 || x.centre-verified[i].centre>73))return;
  for(const {r} of verified) {
    r.opticalOffsetMm=.29;
    r.opacity*=.95;
  }
  if(plain && import.meta.env.VITE_CV_FLOW_REPEATED_RAIL_READING_LAB==="1") {
    // Only the verified stock continuation may change. The exact row/line
    // boxes, pagination, paragraph settings, and semantic marker stay owned
    // by the native layout below. Both observed font faces must fit the lane.
    const blocks=walkBlocks(tail).filter((p):p is Paragraph=>p.kind==="paragraph"&&p.role==="body");
    const geometry=measureNativeFlow({...part,blocks:tail},text,true);
    if(blocks.length!==15 || !geometry || geometry.bottom>twips(part.page.heightMm-4)) return;
    const plan=blocks.flatMap(p=>{
      const a=text.get(withoutContinuationOrdinal(p.id)), g=geometry.fields.get(p.id);
      if(!a || !g || a.lines!==1 || !a.firstWidthPt || a.firstWidthPt<8 || !g.laneWidthMm ||
         a.firstWidthPt>g.laneWidthMm*72/25.4-7 || !Number.isFinite(a.baselinePt) ||
         Math.abs(g.baseline-a.baselinePt*20)>195)return [];
      const advance=cvPinnedRegularWordAdvance(p.runs[0]?.text??"");
      const old=p.runs[0]?.style;
      if(!advance || !old || advance.length!==2 ||
         advance.some(f=>f.full*old.sizePt*(old.horizontalScalePct??100)/100>g.laneWidthMm!*72/25.4-3))return [];
      const w={text:a.text,pitch:g.pitch};
      return canApplyRepeatedRailReading(p,w)?[{p,w}]:[];
    });
    if(plan.length===blocks.length) for(const {p,w} of plan) applyRepeatedRailReading(p,w);
  }
}

/** Keep an authored single-line description in its existing native table
 * track. Word and the browser do not use the same font metrics. Reserve just
 * enough horizontal advance for both checked native faces, without moving
 * the date rail, adding hard breaks, or changing any two-line paragraph. */
export function projectMeasuredStockOpeningWrap(part:DocumentPart,flow:Flow,gradient=false):void {
  const page=flow.measuredBaselinesByPage?.[0];
  if(part.id!=="cv" || part.layout.mode!=="classic" || flow.pages!==2 || flow.freeReference ||
     flow.measuredBaselinesByPage?.length!==2 || !page)return;
  const cut=part.blocks.flatMap((b,i)=>b.kind==="page-break"&&b.pageBreakBefore&&b.id==="cv.classic.page.2"?[i]:[]);
  if(cut.length!==1)return;
  const opening=part.blocks.slice(0,cut[0]), practice=opening.at(-1);
  if(practice?.kind!=="section" || practice.id!=="cv.section.erfahrung" ||
     practice.startPage!==1 || practice.width!=="full" || practice.contentIndentMm ||
     (gradient ? practice.blocks.length!==8 : practice.blocks.length<5 || practice.blocks.length>10) ||
     walkBlocks(practice.blocks).some(b=>b.kind==="image"))return;
  const measurements=new Map(page.map(f=>[f.id,f]));
  if(measurements.size!==page.length)return;
  const full=part.page.widthMm-part.page.margins.left-part.page.margins.right;
  const edits:{row:Paragraph;width:number}[]=[];
  for(const entry of practice.blocks) {
    const grid=entry.kind==="entry"&&entry.blocks.length===1?entry.blocks[0]:undefined;
    if(grid?.kind!=="table" || grid.id!==entry.id+".dateRail" || grid.position ||
       grid.bodyBoundary || grid.rows.length!==1 || grid.rows[0].cells.length!==2 ||
       grid.rows[0].cellRowSpans || grid.rows[0].cellDecorations ||
       grid.rows[0].cells[0].length!==1 || grid.rows[0].cells[1].length!==3)return;
    const row=grid.rows[0].cells[1][2];
    const r=row?.kind==="paragraph"?row.runs[0]:undefined,f=measurements.get(row?.id??"");
    if(row?.kind!=="paragraph"||row.id!==entry.id+".description"||!r||!f)return;
    if(f.lines!==1)continue;
    const style=r.style;
    if(row.role!=="body" || row.runs.length!==1 || row.align!=="left" || row.list || row.flowSurface ||
       row.controlPlacement || row.fieldControls || row.bottomRule || row.ruleColor ||
       row.rightIndentMm || Math.round((row.exactLineHeightPt??0)*20)!==(gradient?292:291) ||
       (style.trackingPt??0)!==0 || style.bold || style.italic || style.underline || style.allCaps ||
       style.backgroundColor || Math.round(style.sizePt*2)!==24 || /[\t\r\n]/.test(r.text) ||
       normalize(r.text)!==normalize(f.text) || !(f.firstWidthPt&&f.firstWidthPt>=(gradient?393:325)&&f.firstWidthPt<=(gradient?401:395)) ||
       (gradient&&style.horizontalScalePct!==undefined))
       continue;
    const [,cell]=tableColumnWidths(grid,grid.widthMm??full-(grid.indentMm??0));
    const horizontal=grid.decoration?.paddingXMm??2;
    const box=(twips(cell)-twips(row.indentMm??0)-2*twips(horizontal))/20;
    if((gradient?(box<406||box>410):(box<389||box>393)) || f.firstWidthPt>box+1)continue;
    const advances=cvRegularNativeAdvance(r.text);
    if(!advances || advances.length!==2)continue;
    const predicted=Math.max(...advances.map(m=>12*m.full)), original=style.horizontalScalePct??100;
    if(original<88 || original>100 || predicted*original/100<=box+1)continue;
    const width=Math.min(original,Math.floor((box-2)*100/predicted));
    if(width<(gradient?90:88)||width>96||width>=original)continue;
    edits.push({row,width});
  }
  for(const {row,width} of edits) {
    const r=row.runs[0];
    // The gradient run stays within the ordinary native width limits; keep
    // the already-validated optical lift of its own line.
    if(gradient)r.style={...r.style,horizontalScalePct:width};
    else setMeasuredColorfulRun(r,width);
  }
}

/** Reconcile existing, editable continuation runs with both measured native
 * faces without moving line boxes, decorations, margins or page breaks. */
export function projectStockFollowupInk(part:DocumentPart,flow:Flow,profile:StockFollowup):void {
  const page=flow.measuredBaselinesByPage?.[1];
  if(part.id!=="cv" || part.layout.mode!=="classic" || flow.pages!==2 || flow.freeReference ||
     flow.measuredBaselinesByPage?.length!==2 || !page)return;
  const cuts=part.blocks.flatMap((b,i)=>b.kind==="page-break"&&b.pageBreakBefore&&
    b.id==="cv.classic.page.2"?[i]:[]);
  if(cuts.length!==1)return;
  const tail=part.blocks.slice(cuts[0]+1), keys=["sprachen","hobbys","staerken","referenzen"];
  if(tail.length!==5 || tail.some((b,i)=>b.kind!=="section" || b.width!=="full" ||
    b.startPage!==1 || b.contentIndentMm ||
    (i<4?b.id!=="cv.section."+keys[i]:!/^cv[.]section[.]custom:[^.]+$/.test(b.id))) ||
    walkBlocks(tail).some(b=>b.kind==="image"||b.kind==="page-break"))return;
  const source=new Map(page.map(m=>[m.id,m]));
  if(source.size!==page.length)return;
  const lines=walkBlocks(tail).filter((p):p is Paragraph=>p.kind==="paragraph"&&p.role==="body");
  if(lines.length!==15)return;
  const text=new Map(lines.flatMap(p=>{
    const f=source.get(withoutContinuationOrdinal(p.id));
    return f?[[p.id,{...f,id:p.id}]]:[];
  }));
  const m=measureNativeFlow({...part,blocks:tail},text,true);
  if(!m || m.bottom>twips(part.page.heightMm-4))return;
  const orderedKinds = ["sprachen.name","sprachen.level","hobbys","staerken"] as const;
  const tailRole = (id:string) => {
    const match=/^cv[.]entry[.](sprachen|hobbys|staerken):[^.]+(?:[.](name|level))?$/.exec(withoutContinuationOrdinal(id));
    return match ? match[1]+(match[2]?"."+match[2]:"") : undefined;
  };
  const groups=new Map(orderedKinds.map(role=>[role,lines.filter(p=>tailRole(p.id)===role)]));
  if(isGradientFollowup(profile)&&[...groups.values()].some(rows=>rows.length!==2))return;
  const edits=lines.flatMap(p=>{
    const group=orderedKinds.find(role=>role===tailRole(p.id));
    const ordered=isGradientFollowup(profile)&&group!==undefined ? groups.get(group) : undefined;
    const variant=ordered?(ordered[0]===p?"first":"second") as "first"|"second":undefined;
    const plan=matchStockFollowup(p,profile,variant);
    if(!plan)return [];
    const f=text.get(p.id), g=m.fields.get(p.id), r=p.runs[0];
    if(!f||!g||!r||!g.laneWidthMm||f.lines!==1||!Number.isFinite(f.baselinePt)||!f.firstWidthPt||
       f.firstWidthPt<14||f.firstWidthPt>g.laneWidthMm*72/25.4-5||
       Math.abs(g.baseline-f.baselinePt*20)>175)return [];
    const bounds=(r.style.bold?cvPinnedBoldWordAdvance(f.text,4):cvPinnedRegularWordAdvance(f.text));
    if(!bounds||bounds.length!==2||bounds.some(a=>a.full*plan[1]/2*plan[2]/100>g.laneWidthMm!*72/25.4-2.5))return [];
    const proof={profile,text:f.text,pitch:g.pitch,size:Math.round(r.style.sizePt*2),variant};
    return canProjectStockFollowup(p,proof)?[{p,proof}]:[];
  });
  if(edits.length!==countStockFollowup[profile])return;
  for(const {p,proof} of edits) applyStockFollowup(p,proof);
}

/** Restore only the browser-proven space between dated continuation entries. */

/** Use the measured opening rhythm instead of font-specific automatic leading. */
export function projectBriefRightSidebarOpeningHeading(part: DocumentPart, flow: Flow) {
  const lines = flow.measuredBaselinesByPage?.[0];
  if (part.id !== "cv" || part.layout.mode !== "sidebar" || part.layout.side !== "right" ||
      flow.pages !== 2 || !lines || flow.freeReference || !part.blocks.some(b => b.kind === "image")) return;
  const opening = part.blocks.find(b => b.id === "cv.sidebar");
  if (opening?.kind !== "table" || opening.rows.length !== 1 || opening.rows[0].cells.length !== 3) return;
  const blocks = walkBlocks(opening.rows[0].cells[0]);
  const h = blocks.find(b=>b.id==="cv.section.erfahrung.heading");
  if (h?.kind !== "paragraph" || h.exactLineHeightPt !== undefined || h.runs.length !== 1 ||
      h.flowSurface?.variant !== "rule" || h.flowSurface.spacingOwner !== "previous-block" ||
      h.beforeMm !== 0 || !h.runs[0].style.bold || !h.runs[0].style.allCaps) return;
  const proof = lines.find(f=>f.id === h.id);
  const title = lines.find(f=>/^cv\.entry\.erfahrung:[^.]+\.title$/.test(f.id));
  const cssPt = flow.fields[h.id]?.linePt;
  if (!proof || !title || proof.lines !== 1 || title.lines !== 1 || !cssPt ||
      normalize(proof.text) !== normalize(h.runs[0].text) ||
      !Number.isFinite(proof.baselinePt) || !Number.isFinite(title.baselinePt) ||
      title.baselinePt - proof.baselinePt < cssPt || title.baselinePt - proof.baselinePt > cssPt + 5) return;
  // The native table has a required terminal-boundary line and already
  // owns the authored gap. Reserve its whole point once, not once per font.
  const size = Math.round(h.runs[0].style.sizePt * 2) / 2;
  const line = Math.max(size + .5, Math.floor((cssPt - 1) * 2) / 2);
  if (line <= cssPt - .5 && line >= cssPt - 2) h.exactLineHeightPt = line;
}

/** Keep a visibly wrapped editable heading on the same two lines in both Word faces. */
export function projectBriefWrappedSidebarHeading(part: DocumentPart, flow: Flow) {
  const page = flow.measuredBaselinesByPage?.[1];
  if (part.id !== "cv" || part.layout.mode !== "sidebar" || flow.pages !== 2 || !page ||
      flow.freeReference) return;
  const index = part.blocks.findIndex(b => b.id === "cv.sidebar.continuation");
  const table = part.blocks[index], seam = part.blocks[index - 1];
  if (table?.kind !== "table" || table.position || table.rows.length !== 1 ||
      table.rows[0].cells.length !== 3 || seam?.kind !== "page-break" ||
      !seam.pageBreakBefore || seam.id !== "cv.sidebar.page-break") return;
  const lane = walkBlocks(table.rows[0].cells[part.layout.side === "left" ? 0 : 2]);
  const hobby = lane.find(b => b.id === "cv.section.hobbys.heading");
  const proof = page.find(f => f.id === "cv.section.hobbys.heading");
  if (hobby?.kind !== "paragraph" || !hobby.bottomRule || hobby.flowSurface ||
      hobby.runs.length !== 1 || !proof || proof.lines !== 2) return;
  const split = proof.firstLineWords;
  const run = hobby.runs[0];
  const words = (run.style.allCaps ? run.text.toUpperCase() : run.text).trim().split(/\s+/);
  if (!split || split < 1 || split >= words.length || !run.style.bold ||
      normalize(run.text) !== normalize(proof.text)) return;
  const fields = new Map(page.map(f => [f.id, f]));
  if (fields.size !== page.length) return;
  const placement = measureNativeFlow({...part, blocks:[table]}, fields, true)?.fields.get(hobby.id);
  if (!placement?.laneWidthMm || placement.row !== hobby) return;
  const widthPt = (placement.laneWidthMm - (hobby.indentMm ?? 0) - (hobby.rightIndentMm ?? 0)) * 72 / 25.4;
  const size = Math.round(run.style.sizePt * 2) / 2;
  const track = Math.max(0, Math.round((run.style.trackingPt ?? 0) * 20) / 20);
  const scale = (run.style.horizontalScalePct ?? 100) / 100;
  const advance = (text: string) => cvPinnedBoldWordAdvance(text, 1)?.map(f =>
    f.full * size * scale + track * Array.from(text).length);
  const first = advance(words.slice(0, split).join(" "));
  const last = advance(words.slice(split).join(" "));
  const nextWord = advance(words.slice(0, split + 1).join(" "));
  if (!first || !last || !nextWord) return;
  const lo = Math.max(...first, ...last) + .6;
  const hi = Math.min(...nextWord) - 1;
  const nextWidth = Math.min(widthPt, hi);
  if (nextWidth >= lo && widthPt - nextWidth > .25 && widthPt - nextWidth < 24) {
    hobby.rightIndentMm = (hobby.rightIndentMm ?? 0) + (widthPt - nextWidth) * 25.4 / 72;
  }
}
export function projectBriefSidebarContinuationCadence(part: DocumentPart, flow: Flow) {
  const page = flow.measuredBaselinesByPage?.[1];
  if (part.id !== "cv" || part.layout.mode !== "sidebar" || flow.pages !== 2 ||
      !page || flow.freeReference || part.chrome.footerBackground ||
      [...part.footer, ...(part.firstFooter ?? [])].some(p =>
        p.runs.some(r => r.text.trim()) || p.flowSurface || p.bottomRule || p.ruleColor || p.fieldControls))
    return;
  // All page paint (including a bottom stripe) is page-anchored in the
  // header story. Keep the authored bottom body margin; only the otherwise
  // empty native footer story must not steal an additional line of body.
  if (part.page.footerDistanceMm > part.page.margins.bottom)
    part.page.footerDistanceMm = 0;
  const lowerInk = flow.sidebarContinuationInkBottomMm;
  const reserveMm = part.page.heightMm - part.page.margins.bottom;
  if (lowerInk === undefined || !Number.isFinite(lowerInk) || lowerInk + 1.25 > reserveMm) return;
  const index = part.blocks.findIndex(b => b.id === "cv.sidebar.continuation");
  const table = part.blocks[index], seam = part.blocks[index - 1];
  if (table?.kind !== "table" || table.position || table.rows.length !== 1 ||
      table.rows[0].cells.length !== 3 || seam?.kind !== "page-break" ||
      !seam.pageBreakBefore || seam.id !== "cv.sidebar.page-break") return;
  const effectiveMain = table.rows[0].cells[part.layout.side === "left" ? 2 : 0];
  const rows = walkBlocks(effectiveMain).filter((b): b is TableBlock =>
    b.kind === "table" && /^cv\.entry\.erfahrung:.*\.dateRail$/.test(b.id) &&
    b.rows.length === 1 && b.rows[0].cells.length === 2 && !b.position);
  if (rows.length < 3 || rows.length > 16) return;
  const authored = new Map(page.map(f => [f.id, f]));
  if (authored.size !== page.length) return;
  const shadow = {...part, blocks: [table], page: {...part.page,
    margins: {...part.page.margins, top: part.page.margins.top + asMm(TWIPS_PER_POINT)}}};
  const native = measureNativeFlow(shadow, authored);
  if (!native) return;
  const measurements = rows.map(rail => {
    const id = rail.id.slice(0, -".dateRail".length) + ".title";
    const a = authored.get(id), n = native.fields.get(id);
    return a && n && a.lines === 1 && n.row.runs.length === 1 &&
      normalize(a.text) === normalize(n.row.runs[0].text)
      ? {web: Math.round(a.baselinePt * TWIPS_PER_POINT), word: n.baseline}
      : undefined;
  });
  if (measurements.some(v => !v)) return;
  const amounts = measurements.slice(1).map((v, i) => {
    const first = measurements[i]!;
    return Math.round((v!.web - first.web) - (v!.word - first.word));
  });
  if (amounts.some(n => n < -3 || n > 60) || amounts.filter(n => n >= 12).length < 2) return;
  const edits = rows.slice(0, -1).map((row, i) => {
    const after = row.afterMm;
    row.afterMm = (after ?? 0) + asMm(Math.max(0, amounts[i]));
    return {row, after};
  });
  const next = measureNativeFlow(shadow, authored);
  if (!next || next.bottom + twips(1.25) > twips(reserveMm)) {
    edits.forEach(({row,after}) => row.afterMm = after);
    return;
  }

  const side = part.layout.side === "left" ? 0 : 2;
  const lane = walkBlocks(table.rows[0].cells[side]);
  const sideRows = lane.filter((b): b is Paragraph => b.kind === "paragraph");
  if (sideRows.length < 5 || sideRows.length > 20 ||
      !sideRows.every(b => /^cv\.(section|entry)\.(sprachen|hobbys|staerken)([:.]|$)/.test(b.id) &&
        b.runs.length === 1 && (!!b.exactLineHeightPt && !b.flowSurface ||
          (b.role === "heading" && b.flowSurface?.variant === "rule" &&
            !!b.flowSurface.spacingOwner && b.beforeMm === 0 && b.flowSurface.paddingYMm === 0)))) return;
  const paint = table.rows[0].cellDecorations;
  const box = paint?.[side];
  if (!paint || !box) return;
  const wanted = sideRows.map(row => {
    const source = authored.get(row.id), actual = next.fields.get(row.id);
    return source?.lines === 1 && actual && Number.isFinite(source.baselinePt) &&
      normalize(source.text) === normalize(row.runs[0].text)
      ? { row, actual, target: source.baselinePt * TWIPS_PER_POINT } : undefined;
  });
  if (wanted.some(v => !v)) return;
  const fit = wanted.map((v, i) => {
    if (i === 0) return Math.round(v!.target - v!.actual.baseline);
    const a = wanted[i - 1]!;
    return Math.round((v!.target - a.target) - (v!.actual.baseline - a.actual.baseline));
  });
  const oldPad = box.paddingTopMm;
  const pad = oldPad ?? box.paddingYMm ?? table.decoration?.paddingYMm ?? 0;
  if (fit[0] < -20 || fit[0] > 150 ||
      pad + asMm(fit[0]) < 0 || fit.slice(1).some(x => x < -85 || x > 100)) return;
  const orig = sideRows.map(r => r.afterMm);
  // The two logical pages initially share their authored cell paint.
  // Replace only the continuation cell wrapper; keep page one untouched.
  table.rows[0].cellDecorations = paint.map((cell, i) =>
    i === side && cell ? {...cell, paddingTopMm: pad + asMm(fit[0])} : cell);
  for (let i = 1; i < fit.length; i++)
    sideRows[i - 1].afterMm = Math.max(0, (orig[i - 1] ?? 0) + asMm(fit[i]));
  const after = measureNativeFlow(shadow, authored);
  const error = (m: typeof next) => wanted.reduce((sum, w) => {
    return sum + Math.abs((m.fields.get(w!.row.id)?.baseline ?? -10000) - w!.target);
  }, 0);
  if (!after || after.bottom + twips(1.25) > twips(reserveMm) || error(after) >= error(next)) {
    table.rows[0].cellDecorations = paint;
    sideRows.forEach((r, i) => r.afterMm = orig[i]);
  }
}

/** In plain first-page tracks that visibly underfill the author's single line,
 * reconcile two physical fonts' reading width. Keep all existing native line
 * height, spacing and body order. */
export function projectMeasuredOpeningReadingExpansion(part: DocumentPart, flow: Flow, template: string): void {
  const profiles: Record<string, Readonly<{size:number; width:readonly number[]; lift?:number}>> = {
    citrus: {size:9.5,width:[91]},
    monoLuxe: {size:10.5,width:[94]},
    edelDark: {size:10.5,width:[96,98],lift:1},
  };
  const profile = Object.hasOwn(profiles,template) ? profiles[template] : undefined;
  const first = flow.measuredBaselinesByPage?.[0];
  if (!profile || !first || flow.measuredBaselinesByPage?.length !== 2 ||
      flow.freeReference || flow.pages !== 2 || part.id !== "cv" || part.layout.mode !== "classic") return;
  const [cut,...extra] = part.blocks.flatMap((b,i)=>
    b.kind === "page-break" && b.pageBreakBefore ? [i] : []);
  if (cut == null || extra.length || part.blocks[cut].id !== "cv.classic.page.2") return;
  const blocks = part.blocks.slice(0, cut);
  const practice = blocks.at(-1);
  if (practice?.kind !== "section" || practice.id !== "cv.section.erfahrung" || practice.width !== "full" ||
      practice.contentIndentMm || practice.blocks.length !== 8 ||
      walkBlocks(blocks).some(b => b.kind === "image" || b.kind === "paragraph-frame")) return;
  const observed = new Map(first.map(f=>[f.id,f]));
  if (observed.size !== first.length) return;
  const native = measureNativeFlow({...part,blocks},observed,true);
  if (!native || native.bottom > twips(part.page.heightMm-4)) return;
  const profilesWidth = profile.width;
  for (const f of first) {
    if (!/^cv\.entry\.erfahrung:[^.]+\.description$/.test(f.id) || f.lines !== 1 || 
        f.firstWidthPt == null || f.toLastOriginPt == null || f.firstWidthPt < 358 || f.firstWidthPt > 386 ||
        f.firstWidthPt - f.toLastOriginPt < 2 || f.firstWidthPt - f.toLastOriginPt > 11) continue;
    const f2 = native.fields.get(f.id), p = f2?.row, r = p?.runs[0];
    if (!f2?.laneWidthMm || !p || !r || p.role !== "body" || p.align !== "left" ||
        p.runs.length !== 1 || r.text !== f.text || p.list || p.flowSurface || p.fieldControls ||
        p.controlPlacement || p.bottomRule || !p.exactLineHeightPt || p.rightIndentMm ||
        Math.abs(f2.baseline/20 - f.baselinePt) > 6 || /[\t\r\n]/.test(r.text)) continue;
    const s = r.style, current = s.horizontalScalePct ?? 100;
    if (!profilesWidth.includes(current) || Math.round(s.sizePt*2)/2 !== profile.size ||
        s.bold || s.italic || s.underline || s.allCaps || s.backgroundColor || s.trackingPt ||
        s.baselineLiftHalfPt !== profile.lift) continue;
    const newScale = measuredOpeningReadingExpansionFactor(r.text,profile.size,current,
      f.firstWidthPt,f.toLastOriginPt,f2.laneWidthMm*72/25.4);
    if (newScale !== undefined) r.style={...s,horizontalScalePct:newScale};
  }
}

export function measuredOpeningReadingExpansionFactor(
    text:string,size:number,current:number,full:number,prefix:number,lane:number): number | undefined {
  if (![size,current,full,prefix,lane].every(Number.isFinite) ||
      lane-full < 8 || size < 9.5 || size > 10.5 || !Number.isInteger(current) ||
      current < 91 || current > 98 || full-prefix < 2 || lane < 385) return;
  const advances=cvRegularNativeAdvance(text,32);
  if (!advances || advances.length!==2) return;
  const faces=advances.map(x=>({full:x.full*size*current/100,prefix:x.prefix*size*current/100}));
  if (faces.some(x=>full-x.full < 9 || prefix-x.prefix < 7)) return;
  const mean=(faces[0].full+faces[1].full)/2;
  const next=Math.min(108,Math.round(current*full/mean));
  if (next-current < 4 || next-current > 11 || faces.some(x=>
      x.full*next/current+7 > lane ||
      Math.abs(x.full*next/current-full)>full-x.full-1.2 ||
      Math.abs(x.prefix*next/current-prefix)>prefix-x.prefix-1)) return;
  return next;
}

/**
 * Align a terminal, measured reference group without changing its font, rule,
 * row pitch, or the total whitespace reserved to it. Use only height already
 * owned by the heading, since overlapping Word paragraph gaps collapse.
 */
export function rebalanceMeasuredTerminalReferences(part:DocumentPart, flow:Flow, profile:string) {
  if(profile!=="citrus"||part.id!=="cv"||part.layout.mode!=="classic"||flow.pages!==1||
    flow.freeReference||!flow.measuredBaselines?.length) return;
  const authored=new Map(flow.measuredBaselines.map(a=>[a.id,a]));
  if(authored.size!==flow.measuredBaselines.length) return;
  const sections=part.blocks.filter(b=>b.id==="cv.section.referenzen");
  const section=sections[0], terminal=part.blocks.at(-1);
  if(sections.length!==1||section?.kind!=="section"||section!==terminal||section.startPage!==1||
    section.width!=="full"||section.blocks.length!==1||!section.heading) return;
  const entry=section.blocks[0];
  if(entry.kind!=="entry"||entry.keepTogether||entry.blocks.length<3||entry.blocks.length>4||
    !entry.blocks.every(b=>b.kind==="paragraph")) return;
  const targets=[section.heading,...entry.blocks];
  const model=measureNativeFlow(part,authored,true);
  if(!model) return;
  const lanes=targets.map((row,i)=>{
    const measured=authored.get(row.id), native=model.fields.get(row.id);
    if(!measured||!native||native.row!==row||row.align!=="left"||row.runs.length!==1||row.list||
      (i>0&&(row.flowSurface||!row.exactLineHeightPt||!/^cv[.]entry[.]referenzen:[^.]+[.](name|role|phone|email|contact)$/.test(row.id)))||
      measured.lines!==1||!Number.isFinite(measured.baselinePt)||
      normalize(measured.text)!==normalize(row.runs[0].text))return;
    return {row, native, drift:native.baseline-measured.baselinePt*20};
  });
  if(lanes.some(a=>!a))return;
  const heading=lanes[0]!, name=lanes[1]!, ending=lanes.at(-1)!;
  if(heading.row.role!=="heading"||!heading.row.keepNext||
     !name.row.id.endsWith(".name")||typeof heading.native.laneWidthMm!=="number"||
     heading.drift<75||heading.drift>180||name.drift<75||name.drift>200||
     Math.abs(heading.drift-name.drift)>55||ending.drift<25||ending.drift>220)return;
  const owned=heading.native.originalBefore-heading.native.previousAfter;
  const shift=Math.min(owned, Math.floor(Math.min(heading.drift,name.drift)*.35),45);
  if(shift<23||twips(heading.row.beforeMm)<shift)return;
  const oldLead=heading.row.beforeMm, oldEnd=ending.row.afterMm;
  heading.row.beforeMm=asMm(twips(oldLead)-shift);
  ending.row.afterMm=asMm(twips(oldEnd)+shift);
  const reflow=measureNativeFlow(part,authored,true);
  if(!reflow||Math.abs(reflow.bottom-model.bottom)>2||
    lanes.some(q=>!q||Math.abs((reflow.fields.get(q.row.id)?.baseline??Infinity)-q.native.baseline+shift)>2)){
    heading.row.beforeMm=oldLead;
    ending.row.afterMm=oldEnd;
  }
}

export function projectMeasuredFinalContactLabel(part:DocumentPart,flow:Flow,profile:string){
  if(!["human","serioes","studio"].includes(profile)||part.id!=="cv"||part.layout.mode!=="classic"||
     flow.pages!==1||flow.freeReference||!flow.measuredBaselines?.length)return;
  const section=part.blocks.find(q=>q.id==="cv.section.person");
  const t=section?.kind==="section"&&section.blocks.length===1?section.blocks[0]:undefined;
  if(t?.kind!=="table"||t.id!=="cv.person.contact"||t.position||t.rows.length!==3)return;
  const last=t.rows[2];
  if(last.cells.length!==2||last.cellDecorations||last.cellRowSpans||last.spanContactColumns||
    last.cells.some(x=>x.length!==1||x[0].kind!=="paragraph"))return;
  const l=last.cells[0][0],v=last.cells[1][0];
  if(l.kind!=="paragraph"||v.kind!=="paragraph"||!t.widthMm)return;
  const a=new Map(flow.measuredBaselines.map(q=>[q.id,q]));
  if(a.size!==flow.measuredBaselines.length)return;
  const birth=a.get(v.id), mail=a.get("cv.person.email");
  const model=measureNativeFlow(part,a,true);
  const l0=model?.fields.get(l.id),v0=model?.fields.get(v.id);
  if(!birth||!mail||birth.lines!==1||mail.lines!==1||!l0||!v0||
    birth.baselinePt-mail.baselinePt<14||birth.baselinePt-mail.baselinePt>20||
    !l0.laneWidthMm||!v.runs[0])return;
  applyMeasuredBirthLabel(l,v,{profile,driftPt:l0.baseline/20-birth.baselinePt,
    valueDriftPt:v0.baseline/20-birth.baselinePt,labelLaneMm:l0.laneWidthMm,
    previewText:birth.text,valueText:v.runs[0].text,rowPitchPt:l.exactLineHeightPt??l.minimumLineHeightPt??NaN});
}
export function projectMeasuredSplitStockName(part:DocumentPart, flow:Flow, profile:string){
  if(!["colorful","neon","verlauf","citrus","studio","studio3"].includes(profile)||part.id!=="cv"||
     part.layout.mode!=="classic"||flow.pages!==1||flow.freeReference||!flow.measuredBaselines?.length)return;
  const a=new Map(flow.measuredBaselines.map(x=>[x.id,x]));
  if(a.size!==flow.measuredBaselines.length)return;
  const name=a.get("cv.person.name"), title=a.get("cv.documentTitle"), address=a.get("cv.person.address");
  if(!name||!title||!address||[name,title,address].some(x=>x.lines!==1||!Number.isFinite(x.baselinePt+x.xPt!))||
    Math.abs(name.xPt!-title.xPt!)>.5||Math.abs(name.xPt!-address.xPt!)>.5||!name.sizePt||
    name.referenceWordStarts?.length!==1||name.referenceWordStarts[0].offset!==name.text.indexOf(" ")+1||
    address.baselinePt-name.baselinePt<18||address.baselinePt-name.baselinePt>40)return;
  const model=measureNativeFlow(part,a,true);
  const n=model?.fields.get(name.id), nativeAddr=model?.fields.get(address.id);
  if(!n||!nativeAddr||nativeAddr.baseline-n.baseline<18*20||!n.laneWidthMm||n.row.runs.length!==3)return;
  const style=n.row.runs[0].style;
  applyMeasuredStockName(n.row,{profile,text:name.text,targetWordPt:name.referenceWordStarts[0].advancePt,
    authoredSizePt:name.sizePt,nativeNamePt:Math.round(style.sizePt*2)/2,
    trackingPt:Math.round((style.trackingPt??0)*20)/20,
    nativeBaselinePt:n.baseline/20,authoredBaselinePt:name.baselinePt,availablePt:n.laneWidthMm*72/25.4});
}
/** The sidebar's heading clearance is owned by its preceding full-width
 * practice table. Transfer only that owned spacing, keeping the same lane
 * endpoint and leaving the earlier practice body at its authored position. */
export function rebalanceMeasuredSidebarReferences(part:DocumentPart,flow:Flow,profile:string) {
  if(profile!=="terracotta"||part.id!=="cv"||part.layout.mode!=="sidebar"||flow.pages!==1||
     flow.freeReference||!flow.terminalSidebarBaselines?.length) return;
  const table=part.blocks[0];
  if(part.blocks.length!==1||table?.kind!=="table"||table.id!=="cv.sidebar"||table.rows.length!==1)return;
  const main=table.rows[0].cells.find(cell=>cell.at(-1)?.id==="cv.section.referenzen");
  const ref=main?.at(-1), practice=main?.at(-2);
  if(!main||ref?.kind!=="section"||practice?.kind!=="section"||practice.id!=="cv.section.erfahrung"||
    ref.startPage!==1||ref.width!=="full"||!ref.heading||ref.heading.role!=="heading"||
    ref.heading.flowSurface?.spacingOwner!=="previous-block"||ref.heading.beforeMm!==0||ref.blocks.length!==1)return;
  const sourceEntry=practice.blocks.at(-1), pair=ref.blocks[0];
  if(sourceEntry?.kind!=="entry"||sourceEntry.keepTogether||sourceEntry.blocks.length!==1||
     pair.kind!=="table"||pair.rows.length!==1||!pair.id.startsWith("cv.section.referenzen.pair:"))return;
  const prev=sourceEntry.blocks[0], content=pair.rows[0].cells.flat();
  if(prev.kind!=="table"||prev.position||!prev.id.endsWith(".dateRail")||
    content.length!==1||content[0].kind!=="entry")return;
  const entry=content[0];
  if(entry.keepTogether||entry.blocks.length!==3||!entry.blocks.every(b=>b.kind==="paragraph"))return;
  const targets=[ref.heading,...entry.blocks];
  const authored=new Map(flow.terminalSidebarBaselines.map(q=>[q.id,q]));
  if(authored.size!==flow.terminalSidebarBaselines.length)return;
  const model=measureNativeFlow(part,authored,true);
  if(!model)return;
  const rows=targets.map((row,i)=>{
    const native=model.fields.get(row.id), witness=authored.get(row.id);
    if(!native||native.row!==row||!witness||witness.lines!==1||!Number.isFinite(witness.baselinePt)||
      row.runs.length!==1||row.align!=="left"||row.list||
      normalize(row.runs[0].text)!==normalize(witness.text)||
      (i>0&&(!row.exactLineHeightPt||row.flowSurface)))return;
    return {row,native,drift:native.baseline-witness.baselinePt*20};
  });
  if(rows.some(x=>!x))return;
  const heading=rows[0]!,name=rows[1]!,end=rows.at(-1)!;
  const oldBefore=prev.afterMm??0, oldEnd=pair.afterMm??0, owned=twips(oldBefore);
  if(!name.row.id.endsWith(".name")||owned<58||owned>155||
    Math.abs(heading.native.previousAfter-owned)>2||
    heading.drift<70||heading.drift>230||name.drift<60||name.drift>230||
    Math.abs(heading.drift-name.drift)>65||end.drift<20||end.drift>250)return;
  const shift=Math.min(owned-20,Math.round(Math.min(heading.drift,name.drift)*.39),50);
  if(shift<35)return;
  prev.afterMm=asMm(owned-shift);
  pair.afterMm=asMm(twips(oldEnd)+shift);
  const rerender=measureNativeFlow(part,authored,true);
  if(!rerender||Math.abs(rerender.bottom-model.bottom)>2||
    rows.some(q=>!q||Math.abs((rerender.fields.get(q.row.id)?.baseline??Infinity)-q.native.baseline+shift)>2)){
    prev.afterMm=oldBefore;
    pair.afterMm=oldEnd;
  }
}

/** Match the terminal reference track to the measured single-page CV.
 * Only the last section owns the added clearance; no preceding rubric moves.
 * Both font paths must retain enough space for the full editable name. */
export function projectTerminalReferenceTrack(part:DocumentPart,flow:Flow,profile:string) {
  if(!["blockig","studio2","glow","sonne","citrus"].includes(profile)||
      part.id!=="cv"||part.layout.mode!=="classic"||flow.pages!==1||flow.freeReference||
      !flow.measuredBaselines?.length)return;
  const last=part.blocks.at(-1);
  const heading=last?.kind==="section"?last.heading:undefined;
  if(last?.id!=="cv.section.referenzen"||last.kind!=="section"||last.width!=="full"||last.startPage!==1||
     !heading||heading.role!=="heading"||heading.align!=="left"||heading.runs.length!==1||
     last.blocks.length!==1)return;
  const para=walkBlocks(last.blocks).filter((p):p is Paragraph=>p.kind==="paragraph");
  const name=para.find(r=>/^cv[.]entry[.]referenzen:[^.]+[.]name$/.test(r.id));
  if(!name||para.length<3||para.length>4||para[0]!==name||name.align!=="left"||name.runs.length!==1||
     !name.exactLineHeightPt||name.list||name.flowSurface||name.controlPlacement||name.fieldControls)return;
  const run=name.runs[0], h=heading.runs[0], vs=run.style;
  if(!vs.bold||vs.allCaps||vs.italic||vs.underline||vs.backgroundColor||vs.trackingPt||
     vs.horizontalScalePct!==undefined||vs.baselineLiftHalfPt!==undefined||
     run.text!==run.text.trim()||/[^\S ]| {2,}/u.test(run.text)||run.text.length<8||run.text.length>42)return;
  const map=new Map(flow.measuredBaselines.map(x=>[x.id,x]));
  if(map.size!==flow.measuredBaselines.length)return;
  const ha=map.get(heading.id), na=map.get(name.id);
  const words=[...run.text.matchAll(/\S+/gu)];
  if(!ha||!na||ha.lines!==1||na.lines!==1||!Number.isFinite(ha.baselinePt+na.baselinePt)||
     na.text!==run.text||normalize(ha.text)!==normalize(h.text)||
     words.length!==3||na.referenceWordStarts?.length!==2||
     na.referenceWordStarts.some((q,i)=>q.offset!==words[i+1].index||!Number.isFinite(q.advancePt)||
       q.advancePt<12||q.advancePt>100))return;
  const model=measureNativeFlow(part,map,true);
  const h0=model?.fields.get(heading.id), n0=model?.fields.get(name.id);
  if(!model||!h0||!n0||!n0.laneWidthMm||n0.laneWidthMm<45||
      model.bottom+140>twips(part.page.heightMm-part.page.margins.bottom-6))return;
  const point=Math.round(vs.sizePt*2)/2;
  if(point<9.5||point>14)return;
  const hd=h0.baseline/20-ha.baselinePt, nd=n0.baseline/20-na.baselinePt;
  const window=na.referenceWordStarts[1];
  const width=cvPinnedBoldWordAdvance(run.text,1);
  const origin=cvPinnedBoldWordAdvance(run.text.slice(0,window.offset),1);
  if(!width||!origin)return;
  const dx=origin[0].full*point-window.advancePt, room=n0.laneWidthMm*72/25.4;
  let fit=100, add=0, nameStep=0;
  if((profile==="blockig"||profile==="studio2")&&hd>=-10&&hd<=-3.6&&nd>=-12&&nd<=-3.4&&dx>=4&&dx<=14){
    fit=dx>=6?90:92;
    add=profile==="blockig"?Math.round(Math.min(104,Math.max(78,-14*hd))):Math.round(Math.min(70,Math.max(44,-10*hd)));
  }else if(profile==="glow"&&hd>=-10&&hd<=-3.5&&nd>=-11&&nd<=-3.4&&dx>=-7&&dx<=1.5){
    add=Math.round(Math.min(72,Math.max(66,-10*hd)));
  }else if(profile==="sonne"&&nd>=-10&&nd<=-3&&dx>=0&&dx<=8){
    fit=dx>=2.6?96:100;nameStep=35;
  }else if(profile==="citrus"&&nd>=2.8&&nd<=10&&dx>=-10&&dx<=-1.5){
    fit=109;
  }else return;
  if(width.some(q=>q.full*point*fit/100+7>room))return;
  const oldLead=heading.beforeMm, oldName=name.beforeMm;
  heading.beforeMm=asMm(twips(oldLead)+add);
  name.beforeMm=asMm(twips(oldName)+nameStep);
  const projected=measureNativeFlow(part,map,true);
  if(!projected||projected.bottom-model.bottom>add+nameStep+2||
      [...model.fields].some(([id,b])=>id!==heading.id&&!para.some(q=>q.id===id)&&
        projected.fields.get(id)?.baseline!==b.baseline)){
    heading.beforeMm=oldLead;name.beforeMm=oldName;return;
  }
  if(profile==="citrus"){
    useMeasuredTailOptics(name,"citrus",na.text,Math.round(name.exactLineHeightPt*20));
  }else if(fit!==100)run.style={...vs,horizontalScalePct:fit};
}

/** Width calibration for known, pure single-line editable reference names. */
export function reconcileNativeReferenceNames(part: DocumentPart, flow: Flow, profile?:string): void {
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.pages !== 1 ||
      flow.freeReference || !flow.measuredBaselines?.length) return;
  const authored = new Map(flow.measuredBaselines.map(field => [field.id, field]));
  if (authored.size !== flow.measuredBaselines.length) return;
  const native = measureNativeFlow(part, authored, true);
  if (!native) return;
  for (const [id, geo] of native.fields) {
    if (!/^cv[.]entry[.]referenzen:[^.]+[.]name$/.test(id)) continue;
    const row = geo.row, proof = authored.get(id), run = row.runs[0];
    if (!proof || proof.lines !== 1 || !proof.referenceWordStarts?.length ||
        proof.text !== run?.text || !geo.laneWidthMm || !row.exactLineHeightPt ||
        row.role !== "body" || row.align !== "left" || row.runs.length !== 1 ||
        row.list || row.flowSurface || row.controlPlacement || row.fieldControls ||
        Math.abs(geo.baseline / 20 - proof.baselinePt) > 5) continue;
    const old = run.style;
    if (!old.bold || old.italic || old.underline || old.allCaps || old.backgroundColor ||
        old.trackingPt || old.horizontalScalePct !== undefined) continue;
    const witness = {text: proof.text, starts: proof.referenceWordStarts,
      widthPt: proof.firstWidthPt ?? NaN, sizePt: proof.sizePt ?? NaN};
    const size = Math.round(old.sizePt * 2) / 2;
    const pct = fitMeasuredReferenceName(witness,size,geo.laneWidthMm) ??
      expandMeasuredCompactReferenceName(witness,size,geo.laneWidthMm) ??
      (profile==="neon"||profile==="verlauf" ? fitMildMeasuredReferenceName(witness,size,geo.laneWidthMm) : undefined);
    if (pct !== undefined) run.style = {...old, horizontalScalePct: pct};
  }
}

/** Recover an opening lead after contact without shifting the language and
 * later sections, by transferring measured pre-language whitespace. */
export function rebalanceMeasuredCvPracticeOpening(part: DocumentPart, flow: Flow): void {
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.pages !== 1 ||
      flow.freeReference || !flow.measuredBaselines?.length ||
      walkBlocks(part.blocks).some(b => b.kind === "image" || b.kind === "page-break")) return;
  const authored = new Map(flow.measuredBaselines.map(f => [f.id, f]));
  if (authored.size !== flow.measuredBaselines.length ||
      flow.measuredBaselines.some(f => !Number.isFinite(f.baselinePt))) return;
  const order = ["schule", "erfahrung", "sprachen"];
  const sections = order.map(role => part.blocks.findIndex(b => b.id === "cv.section."+role));
  if (sections[0] < 0 || !sections.every((index,i) => index === sections[0]+i)) return;
  const baseline = measureNativeFlow(part, authored);
  if (!baseline) return;
  function headingAt(index: number, role: string) {
    const section = part.blocks[index];
    const id = "cv.section."+role+".heading";
    const target = authored.get(id);
    const field = baseline?.fields.get(id);
    if (section.kind !== "section" || section.width !== "full" || section.startPage !== 1 ||
        section.heading !== field?.row || !field || !target || target.lines !== 1 ||
        field.row.runs.length !== 1 || field.row.role !== "heading" || field.row.align !== "left" ||
        field.row.list || field.row.measuredInlineRule ||
        normalize(target.text) !== normalize(field.row.runs[0].text)) return;
    return field;
  }

  const school = headingAt(sections[0], "schule");
  const practice = headingAt(sections[1], "erfahrung");
  const language = headingAt(sections[2], "sprachen");
  if (!school || !practice || !language || !school.row.keepNext || !language.row.keepNext ||
      school.previousAfter < 180 || school.previousAfter > 550 ||
      school.previousAfter - school.originalBefore < 70 ||
      language.originalBefore - language.previousAfter < 90 ||
      language.originalBefore > 160) return;
  const rows = [...baseline.fields].filter(([id,f]) =>
    /^cv[.](section[.](schule|erfahrung)[.]heading|entry[.](schule|erfahrung):)/.test(id) &&
    f.baseline >= school.baseline && f.baseline < language.baseline);
  if (rows.length < 8 || rows.length > 30) return;
  const leads = rows.map(([id, field]) => {
    const a = authored.get(id);
    if (!a || a.lines !== 1 || normalize(a.text) !== normalize(field.row.runs.map(r=>r.text).join(""))) return NaN;
    return a.baselinePt * TWIPS_PER_POINT - field.baseline;
  });
  if (leads.some(n => !Number.isFinite(n) || n < 45 || n > 230) ||
      leads.filter(n => n >= 115).length < 4) return;

  // Preserve semantic decoration padding. Transfer only the explicit
  // paragraph spacing, not padding owned by the rubric surface.
  const gap = Math.min(75, Math.round(Math.min(...leads) * .8),
    language.originalBefore - language.previousAfter - 20, twips(language.row.beforeMm));
  if (gap < 35) return;
  const previousSchool = school.row.beforeMm, previousLanguage = language.row.beforeMm;
  school.row.beforeMm = asMm(twips(previousSchool) + school.previousAfter - school.originalBefore + gap);
  language.row.beforeMm = asMm(twips(previousLanguage) - gap);
  const adjusted = measureNativeFlow(part, authored);
  if (!adjusted || Math.abs(adjusted.bottom - baseline.bottom) > 1 ||
      [...baseline.fields].some(([id, old]) => {
        const now = adjusted.fields.get(id);
        const early = old.baseline >= school.baseline && old.baseline < language.baseline;
        const target = authored.get(id);
        return !now || Math.abs(now.baseline - old.baseline - (early ? gap : 0)) > 1 ||
          (early && (!target || target.lines !== 1 ||
            Math.abs(target.baselinePt * TWIPS_PER_POINT - now.baseline) >
              Math.abs(target.baselinePt * TWIPS_PER_POINT - old.baseline)));
      })) {
    school.row.beforeMm = previousSchool;
    language.row.beforeMm = previousLanguage;
  }
}

/** Shorten a single proven surplus before languages without changing the
 * preceding entries or the pitch of any later line. */
export function reconcileMeasuredCvLanguageLead(part: DocumentPart, flow: Flow): void {
  if (part.id!=="cv" || part.layout.mode!=="classic" || flow.pages!==1 ||
      flow.freeReference || !flow.measuredBaselines?.length ||
      part.blocks.some(b=>b.kind==="page-break")) return;
  const proof=flow.measuredBaselines, authored=new Map(proof.map(f=>[f.id,f]));
  if (authored.size!==proof.length || proof.some(f=>!Number.isFinite(f.baselinePt))) return;
  const native=measureNativeFlow(part,authored,true);
  if (!native) return;
  const id="cv.section.sprachen.heading", h=native.fields.get(id), web=authored.get(id);
  if (!h || !web || web.lines!==1 || h.row.role!=="heading" || h.row.align!=="left" ||
      h.row.list || h.row.runs.length!==1 || h.row.measuredInlineRule || !h.row.keepNext ||
      normalize(web.text)!==normalize(h.row.runs[0].text) || h.row.beforeMm<=0) return;
  const amount=h.originalBefore-h.previousAfter;
  if (amount<35 || amount>75 || amount>twips(h.row.beforeMm)) return;
  const tail=proof.filter(f=>f.baselinePt>=web.baselinePt);
  const prev=proof.filter(f=>f.baselinePt<web.baselinePt).sort((a,b)=>b.baselinePt-a.baselinePt)[0];
  if (!prev?.id.startsWith("cv.entry.erfahrung:") || prev.lines!==1 || web.baselinePt-prev.baselinePt<10 ||
      ![/^cv[.]entry[.]sprachen:[^.]+[.]name$/, /^cv[.]entry[.]hobbys:[^.]+$/,
        /^cv[.]section[.](hobbys|staerken|referenzen)[.]heading$/].every(p=>tail.filter(t=>p.test(t.id)).length>=2))
    return;
  const samples=tail.flatMap(field=>{
    const row=native.fields.get(field.id);
    return row&&field.lines===1&&normalize(field.text)===normalize(row.row.runs.map(r=>r.text).join(""))
      ? [{field,row,error:row.baseline-field.baselinePt*TWIPS_PER_POINT}] : [];
  });
  if (samples.length!==tail.length || samples.length<10 || samples.some(x=>x.error<amount*.6||x.error>210) ||
      samples.filter(x=>x.error>=95).length<5)return;
  const before=h.row.beforeMm;
  h.row.beforeMm=asMm(Math.round(twips(before)-amount));
  const repaired=measureNativeFlow(part,authored,true),oldPrev=native.fields.get(prev.id);
  if (!repaired || !oldPrev || repaired.fields.get(prev.id)?.baseline!==oldPrev.baseline ||
      Math.abs(repaired.bottom-native.bottom+amount)>1 ||
      samples.some(({field,row,error})=>{
        const next=repaired.fields.get(field.id);
        return !next || Math.abs(row.baseline-next.baseline-amount)>1 ||
          Math.abs(next.baseline-field.baselinePt*TWIPS_PER_POINT)>Math.abs(error)+.1;
      })) h.row.beforeMm=before;
}

/** Reconcile one-line editable school and practice text to browser advances.
 * Keep page breaks, font and point size unchanged; skip any row for which
 * either native font has insufficient room at both widths. */
export function projectStockOpeningMeasuredTextWidth(part: DocumentPart, flow: Flow): void {
  const page=flow.measuredBaselinesByPage?.[0];
  if (part.id!=="cv" || part.layout.mode!=="classic" || flow.freeReference ||
      flow.pages!==2 || flow.measuredBaselinesByPage?.length!==2 || !page) return;
  const seam=part.blocks.findIndex(b=>b.kind==="page-break" && b.id==="cv.classic.page.2");
  if (seam<0) return;
  const opening=part.blocks.slice(0,seam);
  if (walkBlocks(opening).some(b=>b.kind==="image" || b.kind==="paragraph-frame")) return;
  const fields=new Map(page.map(f=>[f.id,f]));
  if (fields.size!==page.length) return;
  const native=measureNativeFlow({...part,blocks:opening},fields,true);
  if (!native || native.bottom>twips(part.page.heightMm-4)) return;
  for (const [id,field] of fields) {
    if (!/^cv\.entry\.(schule|erfahrung):[^.]+\.(title|description)$/.test(id) ||
        field.lines!==1 || !field.toLastOriginPt || field.toLastOriginPt<50 ||
        !field.firstWidthPt || field.firstWidthPt<field.toLastOriginPt) continue;
    const sample=native.fields.get(id), row=sample?.row, run=row?.runs[0], style=run?.style;
    if (!sample?.laneWidthMm || !row || row.runs.length!==1 || row.list || (row.align && row.align!=="left") ||
        !run || !style || style.italic || style.allCaps || style.underline ||
        style.baselineLiftHalfPt !== undefined || provenMeasuredColorfulRun(run) ||
        provenTwoPageNarrowPracticeRun(run) ||
        run.text!==field.text || run.text!==run.text.trim() ||
        /[\r\n\t]/.test(run.text) || run.text.length<20) continue;
    const sizes=style.bold?cvPinnedBoldWordAdvance(run.text,4):cvPinnedRegularWordAdvance(run.text);
    if (!sizes || sizes.length!==2) continue;
    const [trebuchet,noto]=sizes;
    const size=Math.round(style.sizePt*2)/2, old=style.horizontalScalePct??100;
    const track=(style.trackingPt??0)*(Array.from(run.text).length-1);
    const goal=field.toLastOriginPt, advance=trebuchet.prefix*size;
    if (advance<50 || Math.abs(advance*old/100+track-goal)<1.25) continue;
    const width=Math.round(100*(goal-track)/advance);
    if (width===old || Math.abs(width-old)>8 || width<90 || width>122) continue;
    const lane=(sample.laneWidthMm-(row.indentMm??0)-(row.rightIndentMm??0))*72/25.4-6;
    if (field.firstWidthPt>lane || [trebuchet,noto].some(face=>
        face.full*size*Math.max(width,old)/100+Math.max(0,track)>lane)) continue;
    run.style={...style,horizontalScalePct:width};
  }
}

/** Match the authored rhythm between the last groups of a compact Ledger
 * page. Subtract only surplus section gaps; preserve native line boxes,
 * editability, column widths, and all preceding rows. */
export function projectMeasuredLedgerTailGaps(part: DocumentPart, flow: Flow): boolean {
  const proof = flow.measuredBaselines;
  const ink = flow.pageInkBottomMm?.[0];
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.pages !== 1 ||
      flow.freeReference || !proof?.length || ink == null || ink < 270 || ink > 291)
    return false;
  const [language, group, reference] = part.blocks.slice(-3);
  if (language?.kind !== "section" || language.id !== "cv.section.sprachen" ||
      language.width !== "full" || !language.heading || group?.kind !== "group" ||
      group.id !== "cv.reading-columns:cv.section.hobbys|cv.section.staerken.flow" ||
      group.startPage !== 1 || group.blocks.length !== 1 ||
      reference?.kind !== "section" || reference.id !== "cv.section.referenzen" ||
      reference.width !== "full" || !reference.heading)
    return false;
  const table = group.blocks[0];
  if (table.kind !== "table" || table.position || table.rows.length !== 1 ||
      table.rows[0].cellRowSpans || table.rows[0].spanContactColumns ||
      table.rows[0].cells.length !== 3 || table.rows[0].cells[1].length)
    return false;
  const [a, b] = [table.rows[0].cells[0], table.rows[0].cells[2]];
  if (a.length !== 1 || b.length !== 1 || a[0].kind !== "section" ||
      b[0].kind !== "section" || a[0].id !== "cv.section.hobbys" ||
      b[0].id !== "cv.section.staerken" || !a[0].heading || !b[0].heading)
    return false;

  const heads = [language.heading, a[0].heading, b[0].heading, reference.heading] as const;
  if (heads.some(p => p.runs.length !== 1 || p.role !== "heading" ||
      p.align !== "left" || p.list || p.ruleColor || p.bottomRule || p.measuredInlineRule ||
      !p.flowSurface || p.flowSurface.variant || p.flowSurface.spacingOwner ||
      p.flowSurface.paddingXMm !== 0 || p.flowSurface.paddingYMm !== 0 ||
      p.flowSurface.fillOpacity !== 0 || p.flowSurface.outlineMm !== 0 ||
      p.flowSurface.ink !== "1F2937" || twips(p.beforeMm) !== 85 ||
      p.exactLineHeightPt !== undefined))
    return false;

  const map = new Map(proof.map(p => [p.id, p]));
  if (map.size !== proof.length) return false;
  const plan = measureNativeFlow(part, map);
  if (!plan || !Number.isFinite(plan.bottom)) return false;
  const authored = heads.map(h => map.get(h.id));
  const native = heads.map(h => plan.fields.get(h.id));
  for (let i = 0; i < heads.length; i++) {
    const p = authored[i], m = native[i];
    if (!p || !m || p.lines !== 1 || !Number.isFinite(p.baselinePt) ||
        normalize(p.text) !== normalize(heads[i].runs[0].text) || m.previousAfter > 4)
      return false;
  }
  const t = authored.map(p => p!.baselinePt * 20);
  const p = native.map(n => n!.baseline);
  if (Math.abs(t[1] - t[2]) > 3 || Math.abs(p[1] - p[2]) > 3 ||
      Math.abs(t[0] - p[0]) > 55)
    return false;
  const estimate = planLedgerTailGapReduction([t[0], t[1], t[3]], [p[0], p[1], p[3]]);
  if (!estimate) return false;

  const [paired, preceding] = estimate;
  const old = heads.map(h => h.beforeMm);
  for (const i of [1, 2, 3]) heads[i].beforeMm = asMm(85 - (i === 3 ? preceding : paired));
  const after = measureNativeFlow(part, map);
  const moves = [0, paired, paired, paired + preceding];
  const fit = after && Math.abs(plan.bottom - after.bottom - moves[3]) <= 2 &&
    heads.every((h, i) =>
      Math.abs(p[i] - (after.fields.get(h.id)?.baseline ?? Infinity) - moves[i]) <= 2);
  if (!fit) {
    heads.forEach((h, i) => { h.beforeMm = old[i]; });
    return false;
  }
  return true;
}

/** Keep the two-line practice prose on the measured opening baseline grid.
 * This changes glyph position only, never line pitch, wrap or table height. */
export function projectBlockigWrappedPracticeDomGrid(part: DocumentPart, flow: Flow): void {
  const page = flow.measuredBaselinesByPage?.[0];
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.pages !== 2 ||
      flow.freeReference || !page || flow.measuredBaselinesByPage?.length !== 2) return;
  const split = part.blocks.findIndex(b=>b.kind==="page-break" && b.id==="cv.classic.page.2");
  if (split<0 || part.blocks.slice(split+1).some(b=>b.kind==="page-break")) return;
  const preceding = part.blocks.slice(0,split), practice = preceding.at(-1);
  if (practice?.kind !== "section" || practice.id !== "cv.section.erfahrung" ||
      practice.width !== "full" || practice.startPage !== 1 || practice.contentIndentMm ||
      practice.blocks.length !== 8 || walkBlocks(preceding).some(b=>b.kind==="image" || b.kind==="paragraph-frame"))
    return;
  const authored = new Map(page.map(f=>[f.id,f]));
  if (authored.size!==page.length) return;
  const native=measureNativeFlow({...part,blocks:preceding},authored,true);
  if (!native || native.bottom>twips(part.page.heightMm-5))return;
  const items = practice.blocks.map((entry,i)=>{
    const table=entry.kind==="entry" && entry.blocks.length===1 ? entry.blocks[0] : undefined;
    if (table?.kind!=="table" || table.id!==entry.id+".dateRail" || table.position ||
      table.bodyBoundary || table.compactReadingBoundaries!=="one-twip" || table.rows.length!==1 ||
      table.rows[0].cells.length!==2 || table.rows[0].cellDecorations || table.rows[0].cellRowSpans)
      return;
    const [date,content]=table.rows[0].cells, [title,place,row]=content;
    if(date.length!==1 || content.length!==3 || title?.kind!=="paragraph" ||
      place?.kind!=="paragraph" || row?.kind!=="paragraph" || row.id!==entry.id+".description" ||
      title.id!==entry.id+".title" || place.id!==entry.id+".place" || row.runs.length!==1)return;
    const geom=native.fields.get(row.id), f=authored.get(row.id), a=authored.get(title.id), b=authored.get(place.id);
    const s=row.runs[0].style;
    if(!geom || geom.row!==row || !geom.laneWidthMm || geom.pitch!==291 || !f || !a || !b ||
      a.lines!==1 || b.lines!==1 || f.lines!==(i<2?1:2) || f.text!==row.runs[0].text ||
      ![a.baselinePt,b.baselinePt,f.baselinePt,a.xPt,b.xPt,f.xPt].every(Number.isFinite) ||
      Math.abs(a.xPt!-f.xPt!)>.3 || Math.abs(b.xPt!-f.xPt!)>.3 ||
      Math.abs(b.baselinePt-a.baselinePt-14.35)>.8 ||
      Math.abs(f.baselinePt-b.baselinePt-16.62)>.30 ||
      Math.round(s.sizePt*2)!==24 || (s.horizontalScalePct??100)<90)
      return;
    return {row, f, geom, residual:geom.baseline/20-f.baselinePt};
  });
  if (items.some(x=>!x))return;
  const runs=items.filter((x):x is NonNullable<typeof x>=>!!x);
  if (runs[0].residual<-.55 || runs[0].residual>-.35 ||
    runs.some((x,i)=>i>0 && (runs[i-1].residual-x.residual<.08 || runs[i-1].residual-x.residual>.18)))
    return;
  const plan=runs.filter(x=>x.f.lines===2).map(x=>{
    const lift=-Math.max(1,Math.min(2,Math.round(2*(-x.residual-.11))));
    return {row:x.row,witness:{text:x.f.text,pitch:x.geom.pitch,lift}};
  });
  if (plan.length!==6 || plan.some(({row,witness})=>!canApplyOpeningPracticeInk(row,witness)))return;
  for (const {row,witness} of plan)applyOpeningPracticeInk(row,witness);
}

/** Align isolated editable glyphs on stock opening rails whose line rhythm
 * tracks the browser. Preserve line boxes and bypass differently inset rows. */
export function projectVerifiedOpeningDomCadence(part:DocumentPart,flow:Flow,
    profile:"horizon"|"gallery"|"edge"|"verlauf3"):void {
  const page=flow.measuredBaselinesByPage?.[0];
  if(part.id!=="cv" || part.layout.mode!=="classic" || flow.pages!==2 ||
     !page || flow.measuredBaselinesByPage?.length!==2 || flow.freeReference) return;
  const seam=part.blocks.findIndex(b=>b.kind==="page-break"&&b.id==="cv.classic.page.2");
  if(seam<1 || part.blocks.slice(seam+1).some(b=>b.kind==="page-break"))return;
  const opening=part.blocks.slice(0,seam), practice=opening.at(-1);
  const school=opening.find(b=>b.id==="cv.section.schule");
  if(school?.kind!=="section" || school.width!=="full" || school.blocks.length!==1 ||
    practice?.kind!=="section" || practice.id!=="cv.section.erfahrung" ||
    practice.width!=="full" || practice.startPage!==1 || practice.contentIndentMm ||
    practice.blocks.length!==8 || walkBlocks(opening).some(b=>b.kind==="image" || b.kind==="paragraph-frame"))return;
  const authored=new Map(page.map(v=>[v.id,v]));
  if(authored.size!==page.length)return;
  const native=measureNativeFlow({...part,blocks:opening},authored,true);
  if(!native || native.bottom>twips(part.page.heightMm-5))return;
  const all=practice.blocks.map(e=>{
    const tbl=e.kind==="entry" && e.blocks.length===1 ? e.blocks[0] : undefined;
    if(tbl?.kind!=="table" || tbl.id!==e.id+".dateRail" || tbl.position || tbl.bodyBoundary ||
      tbl.compactReadingBoundaries!=="one-twip" || tbl.rows.length!==1 ||
      tbl.rows[0].cells.length!==2 || tbl.rows[0].cellDecorations || tbl.rows[0].cellRowSpans)return;
    const [date,rows]=tbl.rows[0].cells;
    const [title,place,desc]=rows;
    if(date.length!==1 || rows.length!==3 || title?.kind!=="paragraph" || place?.kind!=="paragraph" ||
       desc?.kind!=="paragraph" || title.id!==e.id+".title" || place.id!==e.id+".place" ||
       desc.id!==e.id+".description")return;
    const tf=authored.get(title.id),df=authored.get(desc.id),t=native.fields.get(title.id),d=native.fields.get(desc.id);
    if(!tf || !df || !t || !d || t.row!==title || d.row!==desc || !t.laneWidthMm || tf.lines!==1 ||
      ![1,2].includes(df.lines) || tf.text!==title.runs[0]?.text || df.text!==desc.runs[0]?.text ||
      !Number.isFinite(tf.baselinePt+df.baselinePt+(tf.xPt??NaN)+(df.xPt??NaN)) ||
      Math.abs(tf.xPt!-df.xPt!)>.3 || t.pitch!==(profile==="verlauf3"?312:310) ||
      d.pitch!==(profile==="verlauf3"?292:291))return;
    return {title,desc,tf,df,t,d,residual:t.baseline/20-tf.baselinePt};
  });
  if(all.some(r=>!r))return;
  const rail=all.filter((r):r is NonNullable<typeof r>=>!!r);
  const start=rail[0].residual,step=(start-rail.at(-1)!.residual)/7;
  const expectedStart=profile==="horizon"?0:profile==="gallery"?0:profile==="edge"?-.76:.35;
  const expectedStep=profile==="gallery"?.025:profile==="verlauf3"?.185:.138;
  if(Math.abs(start-expectedStart)>.13 || Math.abs(step-expectedStep)>.018 ||
    rail.some((x,i)=>Math.abs(x.residual-(start-step*i))>.085))return;
  const schoolEntry=school.blocks[0];
  if(schoolEntry.kind!=="entry")return;
  for (const kind of ["title","description"] as const) {
    const id=schoolEntry.id+"."+kind;
    const p=native.fields.get(id),f=authored.get(id);
    if(!p || !f || f.lines!==1 || (p.row.runs[0]?.style.baselineLiftHalfPt??0)!==0)continue;
    if(profile==="edge" || profile==="verlauf3")continue;
    const res=p.baseline/20-f.baselinePt;
    const expected=kind==="title"?-.764:-1.039;
    if(Math.abs(res-expected)>.13)continue;
    applyVerifiedSharedSingleLineLift(p.row,{text:f.text,authoredBaselinePt:f.baselinePt,
      boxBaselinePt:p.baseline/20,pitchTwips:p.pitch,originalHalfPt:0});
  }
  if(profile==="gallery")return;
  const proposals=rail.flatMap(({title,desc,tf,df,t,d,residual},i)=>{
    if(t.laneWidthMm!<148.5 || t.laneWidthMm!>149.7)return [];
    const cushion=profile==="verlauf3"?.09:.145;
    const safeMagnitude=-residual-cushion;
    const offsets=[];
    if(safeMagnitude>.375 && safeMagnitude<1.07){
      const lift=-Math.min(2,Math.round(2*safeMagnitude));
      offsets.push({row:title,proof:{text:tf.text,pitch:t.pitch,lift}});
    }
    if((profile==="horizon" || profile==="verlauf3") && df.lines===2 &&
       rail.filter(r=>r.df.lines===2).length===1 && i>=3){
      const descMagnitude=-(d.baseline/20-df.baselinePt)-cushion;
      if(descMagnitude>.52 && descMagnitude<1.28){
        const lift=-Math.min(2,Math.round(2*descMagnitude));
        offsets.push({row:desc,proof:{text:df.text,pitch:d.pitch,lift}});
      }
    }
    return offsets;
  }).filter(({row,proof})=>canApplyOpeningPracticeInk(row,proof));
  for(const {row,proof} of proposals)applyOpeningPracticeInk(row,proof);
}

/** Move the native title and name line boxes inside the existing masthead,
 * instead of moving their glyphs independently. Transfer any released lead
 * to the following gap; contact and all later page space stay unchanged. */
export function projectVerifiedCvMastheadRhythm(
    part: DocumentPart, flow: Flow, template: string): void {
  const profiles: Readonly<Record<string,readonly number[]>>={
    serioes:[365,601,30,142,1.158,-6.609,36.957,21.389,44,24],
    studio:[365,577,150,142,1.158,-.82,36.207,20.979,20,24],
    citrus:[445,580,143,522,3.586,-3.198,41.584,36.266,50,84],
    verlauf2:[405,755,150,12,2.008,3.275,40.483,24.142,-26,46],
    verlauf3:[405,755,150,12,2.008,3.275,40.483,24.142,-26,46],
    ledger:[365,580,54,128,1.158,-5.5,36.207,20.979,30,24],
  };
  const stock=Object.hasOwn(profiles,template)?profiles[template]:undefined;
  const page=flow.measuredBaselinesByPage?.[0];
  if(!stock || part.id!=="cv" || part.layout.mode!=="classic" || flow.pages!==2 ||
    flow.freeReference || !page || flow.measuredBaselinesByPage?.length!==2)return;
  const seam=part.blocks.findIndex(b=>b.kind==="page-break" && b.id==="cv.classic.page.2");
  if(seam<4 || part.blocks.filter(b=>b.kind==="page-break").length!==1)return;
  const opening=part.blocks.slice(0,seam);
  const [title,name,contact]=opening;
  if (title?.kind!=="paragraph" || title.id!=="cv.documentTitle" || title.role!=="title" ||
    name?.kind!=="paragraph" || name.id!=="cv.person.name" || name.role!=="heading" ||
    contact?.kind!=="section" || contact.id!=="cv.section.person" ||
    walkBlocks(opening).some(b=>b.kind==="image" || b.kind==="paragraph-frame"))return;
  if ([title,name].some(p=>p.align!=="left" || p.beforeMm!==0 || p.list || p.flowSurface ||
    p.leadingRule || p.bottomRule || p.ruleColor || p.fieldControls || p.controlPlacement ||
    p.runs.some(r=>r.style.italic || r.style.underline || r.style.backgroundColor)))return;
  const [titlePitch,namePitch,titleGap,nameGap,oldTitleDelta,oldNameDelta,titleToName,nameToContact,transfer,reduction]=stock;
  if (title.runs.length!==1 || name.runs.length!==3 || name.runs[1].text!==" " ||
    Math.round((title.exactLineHeightPt??0)*20)!==titlePitch ||
    Math.round((name.exactLineHeightPt??0)*20)!==namePitch ||
    twips(title.afterMm)!==titleGap || twips(name.afterMm)!==nameGap)return;
  const owned=new Map(page.map(f=>[f.id,f]));
  if(owned.size!==page.length)return;
  const a=owned.get(title.id),b=owned.get(name.id),c=owned.get("cv.person.address");
  if(!a || !b || !c || [a,b,c].some(f=>f.lines!==1 ||
    !Number.isFinite(f.baselinePt+(f.xPt??NaN)+(f.firstWidthPt??NaN))) ||
    normalize(a.text)!==normalize(title.runs[0].text) || b.text!==name.runs.map(r=>r.text).join("") ||
    b.text.length<7 || b.text.length>24 || /[\t\r\n]/u.test(b.text) ||
    b.firstWidthPt!<90 || b.firstWidthPt!>195 ||
    Math.abs(a.xPt!-b.xPt!)>.25 || Math.abs(c.xPt!-b.xPt!)>.25 ||
    Math.abs(b.baselinePt-a.baselinePt-titleToName)>.28 ||
    Math.abs(c.baselinePt-b.baselinePt-nameToContact)>.32)return;
  const model={...part,blocks:opening};
  const base=measureNativeFlow(model,owned,true);
  const x=base?.fields.get(title.id),y=base?.fields.get(name.id),z=base?.fields.get(c.id);
  if(!base || !x || !y || !z || y.previousAfter!==titleGap || y.originalBefore ||
    Math.abs(x.baseline/20-a.baselinePt-oldTitleDelta)>.16 ||
    Math.abs(y.baseline/20-b.baselinePt-oldNameDelta)>.21 ||
    (titlePitch-reduction)/20<title.runs[0].style.sizePt+3 ||
    nameGap-transfer<3 || titleGap+transfer+reduction<3)return;
  const prior={titleExact:title.exactLineHeightPt,titleAfter:title.afterMm,nameAfter:name.afterMm};
  title.exactLineHeightPt=(titlePitch-reduction)/20;
  title.afterMm=asMm(titleGap+reduction+transfer);
  name.afterMm=asMm(nameGap-transfer);
  const check=measureNativeFlow(model,owned,true);
  const expectShift=(id:string,twipShift:number)=>
    Math.abs((check?.fields.get(id)?.baseline??Infinity)-(base.fields.get(id)?.baseline??-Infinity)-twipShift)<=1;
  if (!check || Math.abs(check.bottom-base.bottom)>1 || !expectShift(title.id,-reduction*.8) ||
    !expectShift(name.id,transfer) || [...base.fields.keys()].some(id=>
      id!==title.id && id!==name.id && !expectShift(id,0))){
    title.exactLineHeightPt=prior.titleExact;
    title.afterMm=prior.titleAfter;
    name.afterMm=prior.nameAfter;
  }
}

/** Increase reading size on a measured, short first-page prose track without
 * changing its advances, editable text, exact line boxes or page owner. */
export function projectMeasuredEdelDarkOpeningProse(
    part: DocumentPart, flow: Flow):void {
  const page=flow.measuredBaselinesByPage?.[0];
  if(part.id!=="cv" || part.layout.mode!=="classic" || flow.pages!==2 ||
    flow.freeReference || !page || flow.measuredBaselinesByPage?.length!==2)return;
  const seam=part.blocks.findIndex(b=>b.kind==="page-break"&&b.id==="cv.classic.page.2");
  if(seam<1 || part.blocks.filter(b=>b.kind==="page-break").length!==1)return;
  const opening=part.blocks.slice(0,seam),practice=opening.at(-1);
  const school=opening.find(b=>b.id==="cv.section.schule");
  if(school?.kind!=="section" || school.width!=="full" || school.blocks.length!==1 ||
    practice?.kind!=="section" || practice.id!=="cv.section.erfahrung" || practice.width!=="full" ||
    practice.startPage!==1 || practice.contentIndentMm || practice.blocks.length!==8 ||
    walkBlocks(opening).some(b=>b.kind==="image" || b.kind==="paragraph-frame"))return;
  const observed=new Map(page.map(f=>[f.id,f]));
  if(observed.size!==page.length)return;
  const native=measureNativeFlow({...part,blocks:opening},observed,true);
  if(!native || native.bottom>twips(part.page.heightMm-4))return;
  const plan: {p:Paragraph; width:number}[]=[];
  for(const e of [...school.blocks,...practice.blocks]){
    const table=e.kind==="entry" && e.blocks.length===1 ? e.blocks[0] : undefined;
    if(table?.kind!=="table" || table.id!==e.id+".dateRail" || table.position ||
      table.bodyBoundary || table.compactReadingBoundaries!=="one-twip" || table.rows.length!==1 ||
      table.rows[0].cells.length!==2 || table.rows[0].cellDecorations || table.rows[0].cellRowSpans)return;
    const [date,body]=table.rows[0].cells, p=body[2];
    if(date.length!==1 || body.length!==3 || p?.kind!=="paragraph" || p.id!==e.id+".description" ||
      p.role!=="body" || p.align!=="left" || p.list || p.flowSurface || p.fieldControls || p.controlPlacement ||
      p.leadingRule || p.bottomRule || p.runs.length!==1)return;
    const g=native.fields.get(p.id), f=observed.get(p.id);
    const {text,style:s}=p.runs[0];
    const current=s.horizontalScalePct??100;
    if(!g || g.pitch!==292 || !g.laneWidthMm || !f || f.lines!==1 ||
      f.text!==text || !f.sizePt || f.sizePt<11.7 || f.sizePt>12.05 ||
      !f.firstWidthPt || f.firstWidthPt<45 || !f.toLastOriginPt ||
      Math.round(s.sizePt*2)!==21 || s.bold || s.italic || s.underline || s.allCaps ||
      s.backgroundColor || s.trackingPt || /[\t\r\n]/u.test(text) ||
      s.baselineLiftHalfPt!==(e.id.startsWith("cv.entry.schule:")?2:1) ||
      !/^(Trebuchet MS|Arial|Times New Roman)$/u.test(s.font) || current<99 || current>113)continue;
    const width=Math.round(current*21/23);
    const lane=(g.laneWidthMm-(p.indentMm??0)-(p.rightIndentMm??0))*72/25.4;
    if(width<90 || width>103 || Math.abs(width*23/(current*21)-1)>.0065 ||
      f.firstWidthPt>lane+.3)continue;
    const faces=cvRegularNativeAdvance(text,12);
    if(!faces || faces.some(face=>Math.max(face.full*10.5*current/100,face.full*11.5*width/100)>lane-4))continue;
    plan.push({p,width});
  }
  if(plan.length<7)return;
  for(const {p,width} of plan){
    const r=p.runs[0];
    r.style={...r.style,sizePt:11.5,horizontalScalePct:width};
  }
}

/** A compressed line box need not collapse the title and its description
 * into the same visual weight. Restore the measured title hierarchy only
 * in the proven single-sheet native date-rail shape. Keep all flow space. */
export function projectCompactLedgerEntryTitleHierarchy(
    part: DocumentPart, flow: Flow): void {
  const samples=flow.measuredBaselines;
  if(part.id!=="cv" || part.layout.mode!=="classic" || flow.pages!==1 ||
    flow.freeReference || !samples?.length ||
    walkBlocks(part.blocks).some(b=>b.kind==="image" || b.kind==="page-break"))return;
  const authored=new Map(samples.map(s=>[s.id,s]));
  if(authored.size!==samples.length)return;
  const school=part.blocks.find(b=>b.id==="cv.section.schule");
  const practice=part.blocks.find(b=>b.id==="cv.section.erfahrung");
  if(school?.kind!=="section" || practice?.kind!=="section" ||
     [school,practice].some(s=>s.width!=="full" || s.contentIndentMm || s.startPage!==1) ||
     school.blocks.length!==1 || practice.blocks.length<8 || practice.blocks.length>13)return;
  const native=measureNativeFlow(part,authored,true);
  if(!native)return;
  const titles: Paragraph[]=[];
  for (const e of [...school.blocks,...practice.blocks]) {
    const rail=e.kind==="entry" && e.blocks.length===1 ? e.blocks[0]:undefined;
    if(rail?.kind!=="table" || rail.id!==e.id+".dateRail" || rail.position ||
      rail.bodyBoundary || rail.rows.length!==1 || rail.rows[0].cells.length!==2 ||
      rail.rows[0].cellDecorations || rail.rows[0].cellRowSpans)return;
    const [date,body]=rail.rows[0].cells;
    const p=body[0], description=body.find(b=>b.id===e.id+".description");
    if(date.length!==1 || p?.kind!=="paragraph" || p.id!==e.id+".title" ||
      description?.kind!=="paragraph" ||
      p.role!=="body" || p.align!=="left" || p.list || p.flowSurface ||
      p.fieldControls || p.controlPlacement || p.leadingRule || p.bottomRule ||
      p.runs.length!==1)return;
    const a=authored.get(p.id), g=native.fields.get(p.id);
    const {text,style}=p.runs[0];
    if (!a || a.text!==text || a.lines!==1 || !a.sizePt || a.sizePt<11.4 || a.sizePt>11.8 ||
      !a.firstWidthPt || a.firstWidthPt<58 || a.firstWidthPt>170 ||
      !g?.laneWidthMm || g.pitch!==236 || !Number.isFinite(a.baselinePt) ||
      Math.abs(g.baseline/20-a.baselinePt)>4.5 ||
      Math.round(style.sizePt*2)!==16 || !style.bold || style.italic || style.underline || style.allCaps ||
      style.backgroundColor || style.trackingPt || style.baselineLiftHalfPt ||
      (style.horizontalScalePct??100)!==100 ||
      !/^(Trebuchet MS|Arial)$/u.test(style.font) || /[\t\r\n]/u.test(text))return;
    const width=(g.laneWidthMm-(p.indentMm??0)-(p.rightIndentMm??0))*72/25.4;
    const advances=cvPinnedBoldWordAdvance(text);
    if(!advances || advances.some(f=>f.full*9.5*.96>width-12) || a.firstWidthPt>width-12)return;
    titles.push(p);
  }
  for(const p of titles) {
    const r=p.runs[0];
    r.style={...r.style,sizePt:9.5,horizontalScalePct:96};
  }
}

/** Compact Ledger uses "at least" headings among otherwise exact rows.
 * A substitution can make each minimum heading taller, pushing every later
 * date and reference down. Fix the slot, not the font or background. */
export function stabilizeCompactLedgerRubricPitch(
    part: DocumentPart, flow: Flow) {
  const measured=flow.measuredBaselines ?? flow.measuredBaselinesByPage?.[0];
  if(part.id!=="cv" || part.layout.mode!=="classic" || flow.pages!==1 ||
    flow.freeReference || !measured?.length)return;
  const blocks=walkBlocks(part.blocks);
  if(blocks.some(b=>b.kind==="page-break" || b.kind==="image" || b.kind==="paragraph-frame"))return;
  const practice=blocks.find(b=>b.id==="cv.section.erfahrung");
  if(practice?.kind!=="section" || practice.blocks.length<8 || practice.blocks.length>13)return;
  const observed=new Map(measured.map(m=>[m.id,m]));
  if(observed.size!==measured.length)return;
  const stock=["schule","erfahrung","sprachen","hobbys","staerken","referenzen"]
    .map(key=>"cv.section."+key+".heading");
  const headings=blocks.filter((b): b is Paragraph=>b.kind==="paragraph" &&
    /^cv\.section\.[^.]+\.heading$/.test(b.id));
  if(headings.length!==stock.length || new Set(headings.map(p=>p.id)).size!==stock.length ||
    headings.some(p=>!stock.includes(p.id)))return;
  for(const p of headings){
    const sample=observed.get(p.id), run=p.runs[0], style=run?.style;
    if(!sample || !style || p.runs.length!==1 || p.role!=="heading" || p.align!=="left" ||
       p.list || p.fieldControls || p.controlPlacement || p.exactLineHeightPt!==undefined ||
       Math.round((p.minimumLineHeightPt??0)*20)!==202 || Math.round(style.sizePt*2)!==19 ||
       !style.bold || style.italic || style.underline || style.backgroundColor ||
       sample.lines!==1 || !sample.sizePt || sample.sizePt<10.3 || sample.sizePt>10.7 ||
       !sample.firstWidthPt || sample.firstWidthPt<38 || sample.firstWidthPt>160 ||
       !Number.isFinite(sample.baselinePt) || normalize(sample.text)!==normalize(run.text))return;
  }
  for(const p of headings){
    delete p.minimumLineHeightPt;
    p.exactLineHeightPt=10.5;
  }
  return true;
}

/** Restore the visual hierarchy of measured bold entry titles without
 * changing the exact native line slot or its editable text width. */
export function projectMeasuredTwoPageEntryTitleHierarchy(
    part: DocumentPart, flow: Flow): void {
  const page=flow.measuredBaselinesByPage?.[0];
  if(part.id!=="cv" || part.layout.mode!=="classic" || flow.pages!==2 ||
    flow.freeReference || flow.measuredBaselinesByPage?.length!==2 || !page?.length)return;
  const seam=part.blocks.findIndex(b=>b.kind==="page-break" && b.id==="cv.classic.page.2");
  if(seam<1 || part.blocks.filter(b=>b.kind==="page-break").length!==1)return;
  const opening=part.blocks.slice(0,seam);
  const school=opening.find(b=>b.id==="cv.section.schule");
  const practice=opening.find(b=>b.id==="cv.section.erfahrung");
  if(school?.kind!=="section" || school.width!=="full" || school.blocks.length!==1 ||
    practice?.kind!=="section" || practice.width!=="full" || practice.startPage!==1 ||
    practice.contentIndentMm || practice.blocks.length<7 || practice.blocks.length>10 ||
    walkBlocks(opening).some(b=>b.kind==="image" || b.kind==="paragraph-frame"))return;
  const observed=new Map(page.map(f=>[f.id,f]));
  if(observed.size!==page.length)return;
  const native=measureNativeFlow({...part,blocks:opening},observed,true);
  if(!native)return;
  const plan: {p:Paragraph; sizePt:number; width:number}[]=[];
  for(const entry of [...school.blocks,...practice.blocks]){
    const rail=entry.kind==="entry" && entry.blocks.length===1 ? entry.blocks[0]:undefined;
    if(rail?.kind!=="table" || rail.id!==entry.id+".dateRail" || rail.position ||
      rail.bodyBoundary || rail.rows.length!==1 || rail.rows[0].cells.length!==2 ||
      rail.rows[0].cellDecorations || rail.rows[0].cellRowSpans ||
      rail.rows[0].cells[0].length!==1)return;
    const p=rail.rows[0].cells[1][0];
    if(p?.kind!=="paragraph" || p.id!==entry.id+".title" || p.role!=="body" ||
      p.align!=="left" || p.list || p.flowSurface || p.fieldControls || p.controlPlacement ||
      p.leadingRule || p.bottomRule || p.runs.length!==1 || !p.exactLineHeightPt)return;
    const {text,style}=p.runs[0];
    const f=observed.get(p.id), g=native.fields.get(p.id);
    if(!g?.laneWidthMm || !f || f.lines!==1 || f.text!==text || !f.sizePt ||
      !f.firstWidthPt || f.firstWidthPt<58 || f.firstWidthPt>210 ||
      !style.bold || style.italic || style.underline || style.allCaps || style.backgroundColor ||
      Math.abs(style.trackingPt??0)>.1 || /[\t\r\n]/u.test(text) ||
      !/^(Trebuchet MS|Arial)$/u.test(style.font))continue;
    const old=Math.round(style.sizePt*2)/2, intended=old+1.5;
    const initial=style.horizontalScalePct??100;
    const width=Math.round(initial*old/intended);
    if(old<10 || old>11.5 || initial<99 || initial>124 || width<90 || width>120 ||
      f.sizePt-old<2.15 || f.sizePt<intended || g.pitch-intended*20<36 ||
      Math.abs(width*intended/(initial*old)-1)>.008)continue;
    const lane=(g.laneWidthMm-(p.indentMm??0)-(p.rightIndentMm??0))*72/25.4;
    const limits=cvPinnedBoldWordAdvance(text);
    if(!limits || f.firstWidthPt>lane-8 || limits.some(v=>v.full*Math.max(intended*width,old*initial)/100>lane-14))continue;
    plan.push({p,sizePt:intended,width});
  }
  if(plan.length<6)return;
  for(const {p,sizePt,width} of plan){
    const r=p.runs[0];
    r.style={...r.style,sizePt,horizontalScalePct:width};
  }
}

/** Parent-layout-independent width fit for compact ordinary location lines.
 * The proof uses the existing browser measurement and the narrower of the
 * two supported Word advances. Never widen or change font size/pagination. */
export function projectMeasuredOpeningLocationAdvance(part: DocumentPart, flow: Flow) {
  const page = flow.measuredBaselinesByPage?.[0];
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.pages !== 2 ||
      flow.freeReference || flow.measuredBaselinesByPage?.length !== 2 || !page?.length) return;
  const seams = part.blocks.flatMap((b,i)=>b.kind === "page-break" ? [i] : []);
  if (seams.length !== 1) return;
  const seam = part.blocks[seams[0]];
  if (seam.kind !== "page-break" || seam.id !== "cv.classic.page.2" || !seam.pageBreakBefore) return;
  const opening = part.blocks.slice(0,seams[0]);
  if (walkBlocks(opening).some(b => b.kind === "image" || b.kind === "paragraph-frame")) return;
  const owners = opening.filter(b => b.kind === "section" && b.id === "cv.section.erfahrung");
  const [owner] = owners;
  if (owners.length !== 1 || owner.kind !== "section" || owner.width !== "full" ||
      owner.startPage !== 1 || owner.contentIndentMm || owner.blocks.length < 4) return;
  const proof = new Map(page.map(f => [f.id, f]));
  if (proof.size !== page.length) return;
  const rendered = measureNativeFlow({ ...part, blocks: opening }, proof, true);
  if (!rendered || rendered.bottom > twips(part.page.heightMm - 4)) return;
  const edits: { run: Paragraph["runs"][number]; width: number }[] = [];
  for (const row of walkBlocks(owner.blocks)) {
    if (row.kind !== "paragraph" || !/^cv[.]entry[.]erfahrung:[^.]+[.]place$/.test(row.id) ||
        row.role !== "body" || row.align !== "left" || row.runs.length !== 1 || row.list ||
        row.flowSurface || row.fieldControls || row.controlPlacement || row.rightIndentMm ||
        !row.exactLineHeightPt) continue;
    const run = row.runs[0], s = run.style;
    const native = rendered.fields.get(row.id), observed = proof.get(row.id);
    if (!native?.laneWidthMm || !observed || observed.lines !== 1 || observed.text !== run.text ||
        !observed.firstWidthPt || observed.firstWidthPt < 24 || observed.firstWidthPt > 95 ||
        s.bold || s.italic || s.allCaps || s.underline || s.backgroundColor || s.trackingPt ||
        !/^(Arial|Trebuchet MS)$/.test(s.font) || !/^(111111|5D5D5D)$/.test(s.color) ||
        !/^[\p{L}][\p{L} .’'\-]{4,24}$/u.test(run.text)) continue;
    const size = Math.round(s.sizePt * 2) / 2, old = s.horizontalScalePct ?? 100;
    if (size < 10.5 || size > 11.5 || old < 100 || old > 110) continue;
    const faces = cvPinnedRegularWordAdvance(run.text);
    if (!faces || faces.length !== 2) continue;
    const nativeWidths = faces.map(f => f.full * size * old / 100);
    const target = observed.firstWidthPt, minimum = Math.min(...nativeWidths);
    if (minimum < target * 1.025 || minimum - target < .9 || minimum > target * 1.22) continue;
    const width = Math.max(92, old - 7, Math.ceil(old * target / minimum));
    if (old - width < 2) continue;
    const lane = (native.laneWidthMm - (row.indentMm ?? 0)) * 72 / 25.4;
    if (nativeWidths.some(w => w > lane - 12)) continue;
    edits.push({ run, width });
  }
  if (edits.length < 4) return;
  for (const { run, width } of edits)
    run.style = { ...run.style, horizontalScalePct: width };
}

/** Reconcile undersized editable station headings by transferring a small
 * amount of their existing horizontal scale into glyph height. The four
 * profiles below have independent native fallback and line-box evidence.
 * The standalone caller guarantees the native renderer emits Trebuchet even
 * when a registered profile still carries a nominal serif style upstream. */
export function projectMeasuredPracticeTitleHeight(part: DocumentPart, flow: Flow, template: string,
    furtherOpticalHeight = false) {
  const original = {
    aurora: { from: 10.5, to: 11.5, pitch: 281 },
    monoLuxe: { from: 10.5, to: 12, pitch: 310 },
    gallery: { from: 11.5, to: 12.5, pitch: 310 },
    edelDark: { from: 10.5, to: 12, pitch: 312 },
  } as const;
  const taller = {
    colorful: { from: 11.5, to: 12.5, pitch: 310 },
    verlauf2: { from: 11.5, to: 12.5, pitch: 312 },
    verlauf3: { from: 11.5, to: 12.5, pitch: 312 },
    edelDark: { from: 12, to: 13, pitch: 312 },
  } as const;
  const profiles = furtherOpticalHeight ? taller : original;
  if (!Object.hasOwn(profiles, template)) return;
  const profile = (profiles as Readonly<Record<string,{from:number;to:number;pitch:number}>>)[template];
  const page = flow.measuredBaselinesByPage?.[0];
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.pages !== 2 ||
    flow.freeReference || flow.measuredBaselinesByPage?.length !== 2 || !page?.length) return;
  const breaks = part.blocks.flatMap((b,i) => b.kind === "page-break" ? [i] : []);
  if (breaks.length !== 1) return;
  const seam = part.blocks[breaks[0]];
  if (seam.kind !== "page-break" || seam.id !== "cv.classic.page.2" || !seam.pageBreakBefore) return;
  const first = part.blocks.slice(0,breaks[0]);
  if (walkBlocks(first).some(b => b.kind === "image" || b.kind === "paragraph-frame")) return;
  const [section,duplicate] = first.filter(b => b.id === "cv.section.erfahrung");
  if (section?.kind !== "section" || duplicate || section.width !== "full" ||
    section.startPage !== 1 || section.contentIndentMm || section.blocks.length < 5) return;
  const authors = new Map(page.map(f => [f.id, f]));
  if (authors.size !== page.length) return;
  // A wrapped heading introduces a different vertical cadence, including
  // in earlier rows. Leave the typography of that cohort unchanged unless
  // the wrapped layout has independent structural proof.
  const titles=walkBlocks(section.blocks).filter(p=>p.kind==="paragraph" &&
    /^cv[.]entry[.]erfahrung:[^.]+[.]title$/.test(p.id));
  if (titles.length<5 || titles.some(p=>authors.get(p.id)?.lines!==1)) return;

  const geometry = measureNativeFlow({ ...part, blocks:first }, authors, true);
  if (!geometry || geometry.bottom > twips(part.page.heightMm - 4)) return;
  const plan: { run: Paragraph["runs"][number]; width: number }[] = [];
  for (const block of walkBlocks(section.blocks)) {
    if (block.kind !== "paragraph" || !/^cv[.]entry[.]erfahrung:[^.]+[.]title$/.test(block.id) ||
      block.role !== "body" || block.align !== "left" || block.runs.length !== 1 ||
      block.list || block.fieldControls || block.controlPlacement || block.flowSurface ||
      block.leadingRule || block.bottomRule || block.rightIndentMm || !block.exactLineHeightPt) continue;
    const r = block.runs[0], s=r.style, f=authors.get(block.id), g=geometry.fields.get(block.id);
    if (!f || !g?.laneWidthMm || f.lines !== 1 || f.text !== r.text || !f.firstWidthPt ||
      f.firstWidthPt < 68 || f.firstWidthPt > 205 || !f.sizePt || f.sizePt-profile.to<.65 ||
      r.text!==r.text.trim() || /[\t\r\n]/.test(r.text) || !s.bold || s.italic ||
      s.underline || s.allCaps || s.backgroundColor || Math.abs(s.trackingPt??0)>.15 ||
      Math.abs(s.baselineLiftHalfPt??0)>1 ||
      (!/^(Trebuchet MS|Arial)$/.test(s.font) &&
        !(s.font==="Times New Roman" && ["monoLuxe","edelDark"].includes(template))) ||
      Math.round(s.sizePt*2)/2!==profile.from || g.pitch !== profile.pitch ||
      profile.pitch-profile.to*20<36) continue;
    const initial=s.horizontalScalePct??100;
    const width=Math.round(initial*profile.from/profile.to);
    if (initial<100 || initial>118 || width<90 || width>=initial ||
      Math.abs(profile.to*width/(profile.from*initial)-1)>.008) continue;
    const fits=cvPinnedBoldWordAdvance(r.text);
    if (!fits) continue;
    const edge=(g.laneWidthMm-(block.indentMm??0))*72/25.4;
    const track=Math.max(0,s.trackingPt??0)*Array.from(r.text).length;
    if (f.firstWidthPt>edge-10 || fits.some(v=>
      v.full*Math.max(profile.from*initial,profile.to*width)/100+track > edge-12)) continue;
    plan.push({run: r, width});
  }
  if (plan.length<5) return;
  for (const {run,width} of plan) run.style={...run.style,sizePt:profile.to,horizontalScalePct:width};
}

/** Correct an increasing row gap only when the complete two-page opening
 * reproduces the measured one-line date/title/place/description cadence.
 * Move no seam, text or font; the correction is smaller than one point
 * per three rows. The browser shape and the native room both remain intact. */
export function projectMeasuredMildDatedCompression(
    part: DocumentPart, flow: Flow, template: "serioes" | "studio",
): boolean {
  const measured = flow.measuredBaselinesByPage?.[0];
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.pages !== 2 ||
      flow.freeReference || flow.measuredBaselinesByPage?.length !== 2 ||
      !measured || part.page.heightMm !== 297) return false;
  const cut = part.blocks.findIndex(block =>
    block.kind === "page-break" && block.id === "cv.classic.page.2" && block.pageBreakBefore);
  if (cut < 1 || part.blocks.slice(cut + 1).some(block => block.kind === "page-break")) return false;
  const opening = part.blocks.slice(0, cut);
  const section = opening.at(-1);
  if (section?.kind !== "section" || section.id !== "cv.section.erfahrung" ||
      section.width !== "full" || section.startPage !== 1 || section.contentIndentMm ||
      section.blocks.length !== 8 || walkBlocks(opening).some(
        block => block.kind === "image" || block.kind === "paragraph-frame")) return false;
  const proof = new Map(measured.map(row => [row.id, row]));
  if (proof.size !== measured.length) return false;
  const shadow = { ...part, blocks: opening };
  const native = measureNativeFlow(shadow, proof);
  if (!native || native.bottom > twips(part.page.heightMm - 5)) return false;
  const rows: { tail: Paragraph; native: number; authored: number; after: number }[] = [];
  const roles = ["date", "title", "place", "description"];
  for (const entry of section.blocks) {
    const rail = entry.kind === "entry" && entry.blocks.length === 1 ? entry.blocks[0] : undefined;
    if (rail?.kind !== "table" || rail.id !== entry.id + ".dateRail" || rail.position ||
        rail.bodyBoundary || rail.compactReadingBoundaries !== "one-twip" ||
        rail.rows.length !== 1 || rail.rows[0].cells.length !== 2 ||
        rail.rows[0].cellDecorations || rail.rows[0].cellRowSpans) return false;
    const [date, body] = rail.rows[0].cells;
    const tail = body[2];
    if (date.length !== 1 || body.length !== 3 || tail?.kind !== "paragraph" ||
        twips(tail.afterMm) !== 34 || Math.round((tail.exactLineHeightPt ?? 0) * 20) !== 263)
      return false;
    for (const [i, p] of [...date, ...body].entries()) {
      const f = proof.get(p.id);
      if (p.kind !== "paragraph" || p.id !== entry.id + "." + roles[i] ||
          !f || f.lines !== 1 || !Number.isFinite(f.baselinePt) ||
          p.runs.length !== 1 || !p.exactLineHeightPt ||
          p.list || p.flowSurface || p.controlPlacement ||
          /[\r\n\t]/.test(p.runs[0].text) ||
          normalize(f.text) !== normalize(p.runs[0].text)) return false;
    }
    const measuredTail = native.fields.get(tail.id);
    if (!measuredTail) return false;
    rows.push({
      tail, native: measuredTail.baseline, authored: proof.get(tail.id)!.baselinePt * 20,
      after: tail.afterMm,
    });
  }
  const residual = rows.map(row => row.native - row.authored);
  const steps = residual.slice(1).map((v, i) => Math.round(v - residual[i]));
  const stable = steps.filter(value => value >= 5 && value <= 8);
  if (stable.length < 6 || residual.at(-1)! - residual[0] < 29 ||
      residual.at(-1)! - residual[0] > 57) return false;
  const shave = template === "serioes" ? 3 : 2;
  for (const row of rows.slice(0, -1)) row.tail.afterMm = row.after - asMm(shave);
  const projected = measureNativeFlow(shadow, proof);
  const end = rows.at(-1)!;
  const fitted = projected?.fields.get(end.tail.id)?.baseline;
  if (!projected || fitted === undefined || projected.bottom > native.bottom ||
      Math.abs(end.native - end.authored) - Math.abs(fitted - end.authored) < 10) {
    for (const row of rows.slice(0, -1)) row.tail.afterMm = row.after;
    return false;
  }
  return true;
}

/** Match an observed over-wide one-line Studio 2 title. Native line heights,
 * date rail, order and editable text remain as authored. */
export function projectMeasuredStudioTwoPracticeTitles(part: DocumentPart, flow: Flow): void {
  const page = flow.measuredBaselinesByPage?.[0];
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.pages !== 2 ||
      flow.freeReference || flow.measuredBaselinesByPage?.length !== 2 || !page) return;
  const seam = part.blocks.findIndex(block => block.kind === "page-break" &&
    block.id === "cv.classic.page.2" && block.pageBreakBefore);
  if (seam < 1 || part.blocks.slice(seam+1).some(block=>block.kind==="page-break")) return;
  const first = part.blocks.slice(0, seam);
  const practice = first.at(-1);
  if (practice?.kind!=="section" || practice.id!=="cv.section.erfahrung" ||
      practice.width!=="full" || practice.startPage!==1 || practice.contentIndentMm ||
      practice.blocks.length!==8 || walkBlocks(first).some(b=>b.kind==="image" || b.kind==="paragraph-frame"))
    return;
  const authored=new Map(page.map(f=>[f.id,f]));
  if (authored.size!==page.length) return;
  const measured=measureNativeFlow({...part,blocks:first},authored,true);
  if(!measured || measured.bottom>twips(part.page.heightMm-5)) return;
  const plan:{p:Paragraph;w:Parameters<typeof plannedSharedSingleLineLift>[1];tracking:number}[]=[];
  for(const e of practice.blocks) {
    const table=e.kind==="entry" && e.blocks.length===1 ? e.blocks[0] : undefined;
    if(table?.kind!=="table" || table.id!==e.id+".dateRail" || table.position ||
       table.bodyBoundary || table.compactReadingBoundaries!=="one-twip" || table.rows.length!==1 ||
       table.rows[0].cells.length!==2 || table.rows[0].cellDecorations || table.rows[0].cellRowSpans ||
       table.rows[0].cells[1].length!==3) return;
    const p=table.rows[0].cells[1][0];
    if(p?.kind!=="paragraph" || p.id!==e.id+".title" || p.runs.length!==1 ||
       p.role!=="body" || p.align!=="left" || p.flowSurface || p.list || p.fieldControls ||
       p.controlPlacement || p.bottomRule || p.ruleColor || twips(p.indentMm ?? 0)!==283 || p.rightIndentMm ||
       Math.round((p.exactLineHeightPt??0)*20)!==268 || twips(p.afterMm)!==28) return;
    const r=p.runs[0], s=r.style, f=authored.get(p.id), g=measured.fields.get(p.id);
    if(!f || !g?.laneWidthMm || g.row!==p || g.pitch!==268 || f.lines!==1 ||
       normalize(r.text)!==normalize(f.text) || !r.text.trim() || /[\r\n\t]/.test(r.text) ||
       !Number.isFinite(f.baselinePt) || !f.firstWidthPt || f.firstWidthPt<68 || f.firstWidthPt>170 ||
       Math.round(s.sizePt*2)!==22 || s.horizontalScalePct!==90 || s.baselineLiftHalfPt ||
       s.trackingPt || !s.bold || s.italic || s.underline || s.allCaps || s.backgroundColor) return;
    const metric=cvPinnedBoldWordAdvance(r.text);
    if(!metric || metric.length!==2) return;
    const capacity=(g.laneWidthMm-5)*72/25.4-12;
    const values=metric.map(m=>m.full*11*.90);
    if(Math.max(...values,f.firstWidthPt)>capacity) return;
    const nativeWidth=values[0];
    const geometry=nativeWidth/f.firstWidthPt;
    const letterGaps = Array.from(r.text).length-1;
    const tracking=geometry>=1.025 && geometry<=1.14 && letterGaps>=12 &&
      nativeWidth-.15*letterGaps>=f.firstWidthPt*.98 &&
      Math.min(...values)-.15*letterGaps>=f.firstWidthPt*.91 ? -.15 : 0;
    plan.push({p,tracking,w:{text:r.text,authoredBaselinePt:f.baselinePt,boxBaselinePt:g.baseline/20,
      pitchTwips:g.pitch,originalHalfPt:0}});
  }
  if(plan.filter(p=>p.tracking===-.15).length<5) return;
  for(const job of plan) {
    const {p,tracking,w}=job;
    if (tracking) p.runs[0].style={...p.runs[0].style,trackingPt:tracking};
    // Use the existing individually witnessed renderer validation for a
    // lift. It leaves nearly coincident rows unchanged.
    if(plannedSharedSingleLineLift(p,w)===1)applyVerifiedSharedSingleLineLift(p,w);
  }
}

/** Preserve normal page geometry while bringing stock Citrus practice
 * titles/body up to a legible optical height at the same native advance. */
export function projectCitrusPracticeReading(part: DocumentPart, flow: Flow) {
  const page=flow.measuredBaselinesByPage?.[0];
  if (part.id!=="cv" || part.layout.mode!=="classic" || part.page.heightMm!==297 ||
      flow.pages!==2 || flow.freeReference || flow.measuredBaselinesByPage?.length!==2 ||
      !page?.length) return;
  const cut=part.blocks.findIndex(b=>b.kind==="page-break" && b.id==="cv.classic.page.2" && b.pageBreakBefore);
  if (cut<1 || part.blocks.slice(cut+1).some(b=>b.kind==="page-break")) return;
  const opening=part.blocks.slice(0,cut), section=opening.at(-1);
  if (section?.kind!=="section" || section.id!=="cv.section.erfahrung" || section.startPage!==1 ||
      section.width!=="full" || section.contentIndentMm || section.blocks.length!==8 ||
      walkBlocks(opening).some(b=>b.kind==="image" || b.kind==="paragraph-frame")) return;
  const authors=new Map(page.map(f=>[f.id,f]));
  if (authors.size!==page.length) return;
  const native=measureNativeFlow({...part,blocks:opening},authors,true);
  if (!native || native.bottom>twips(part.page.heightMm-5)) return;
  const plan:{row:Paragraph; witness:NonNullable<ReturnType<typeof planCitrusPracticeReading>>}[]=[];
  let prevTitle:number|undefined;
  let prevDescriptionLines=1, wrapped=0;
  const wrap = import.meta.env.VITE_CV_CITRUS_TWO_DESCRIPTION_CADENCE_PILOT === "1";
  for (const entry of section.blocks) {
    const t=entry.kind==="entry" && entry.blocks.length===1 ? entry.blocks[0] : undefined;
    if (t?.kind!=="table" || t.id!==entry.id+".dateRail" || t.position || t.bodyBoundary ||
        t.compactReadingBoundaries!=="one-twip" || t.rows.length!==1 || t.rows[0].cells.length!==2 ||
        t.rows[0].cells[0].length!==1 || t.rows[0].cells[1].length!==3 || t.rows[0].cellDecorations ||
        t.rows[0].cellRowSpans) return;
    for (const [i,role] of [[0,"title"],[2,"description"]] as const) {
      const row=t.rows[0].cells[1][i];
      if (row?.kind!=="paragraph" || row.id!==entry.id+"."+role) return;
      const a=authors.get(row.id), g=native.fields.get(row.id);
      if (!a || !g?.laneWidthMm || g.row!==row || row.runs.length!==1 ||
          (i===2 && twips(row.afterMm)===0 && entry!==section.blocks.at(-1))) return;
      if (i===0) {
        const extra = wrap && prevDescriptionLines===2 ? 12.71 : 0;
        if (prevTitle!==undefined && (a.baselinePt-prevTitle-extra<42.5 ||
            a.baselinePt-prevTitle-extra>43.25))return;
        prevTitle=a.baselinePt;
      } else {
        prevDescriptionLines=a.lines;
        // Only the pre-existing native font fit owns the wrapped line;
        // this pass can still restore ink height on adjacent one-line rows.
        if(wrap && a.lines===2) {
          if(++wrapped>2 || normalize(a.text)!==normalize(row.runs[0].text) ||
            Math.round((row.exactLineHeightPt??0)*20)!==254 || row.list || row.flowSurface ||
            /[\r\n]/.test(row.runs[0].text))return;
          continue;
        }
      }
      const size=Math.round(row.runs[0].style.sizePt*2)/2;
      const topside=g.pitch/20-(size+1);
      if(topside<2.1)return;
      const adv=(i===0?cvPinnedBoldWordAdvance:cvPinnedRegularWordAdvance)(row.runs[0].text);
      const w=planCitrusPracticeReading(row,a,(g.laneWidthMm-(row.indentMm??0))*72/25.4,adv);
      if(!w)return;
      plan.push({row,witness:w});
    }
  }
  for(const {row,witness} of plan)applyCitrusPracticeReading(row,witness);
}

/** Transfer the authored dark, upright date hierarchy without borrowing
 * room from the practice title or changing page breaks. */
export function projectCitrusDateInk(part:DocumentPart,flow:Flow) {
  const a=flow.measuredBaselinesByPage?.[0];
  if (part.id!=="cv" || part.layout.mode!=="classic" || part.page.heightMm!==297 ||
      flow.pages!==2 || flow.freeReference || flow.measuredBaselinesByPage?.length!==2 || !a) return;
  const breakAt=part.blocks.findIndex(b=>b.kind==="page-break" && b.id==="cv.classic.page.2" && b.pageBreakBefore);
  if(breakAt<1||part.blocks.slice(breakAt+1).some(b=>b.kind==="page-break"))return;
  const opening=part.blocks.slice(0,breakAt), section=opening.at(-1);
  if(section?.kind!=="section" || section.id!=="cv.section.erfahrung" || section.startPage!==1 ||
     section.width!=="full" || section.contentIndentMm || section.blocks.length!==8 ||
     walkBlocks(opening).some(b=>b.kind==="image" || b.kind==="paragraph-frame"))return;
  const map=new Map(a.map(f=>[f.id,f]));
  if(map.size!==a.length)return;
  const g=measureNativeFlow({...part,blocks:opening},map,true);
  if(!g || g.bottom>twips(part.page.heightMm-5))return;
  const plan:{r:Paragraph;m:NonNullable<ReturnType<typeof planCitrusDateInk>>}[]=[];
  let prev:number|undefined;
  for(const entry of section.blocks){
    const table=entry.kind==="entry" && entry.blocks.length===1 ? entry.blocks[0]:undefined;
    if(table?.kind!=="table" || table.id!==entry.id+".dateRail" || table.position || table.bodyBoundary ||
       table.compactReadingBoundaries!=="one-twip" || table.rows.length!==1 ||
       table.rows[0].cells.length!==2 || table.rows[0].cells[0].length!==1 ||
       table.rows[0].cellDecorations || table.rows[0].cellRowSpans || table.decoration?.paddingXMm!==0)return;
    const row=table.rows[0].cells[0][0];
    if(row?.kind!=="paragraph" || row.id!==entry.id+".date")return;
    const f=map.get(row.id),o=g.fields.get(row.id);
    if(!f || !o?.laneWidthMm || o.row!==row)return;
    const delta=o.baseline/20-f.baselinePt;
    if(prev!==undefined && (prev-delta<.10 || prev-delta>.25))return;
    prev=delta;
    const m=planCitrusDateInk(row,f,o.baseline/20,o.laneWidthMm*72/25.4);
    if(!m)return;
    plan.push({r:row,m});
  }
  for(const {r,m} of plan)applyCitrusDateInk(r,m);
}

/** The final contact row carries the same editable label and value in both
 * outputs. Move part of its existing lead below the row to match the
 * authored baseline, without borrowing space from the school section. */
export function projectMeasuredBirthRowSpacing(part: DocumentPart, flow: Flow) {
  const page=flow.measuredBaselinesByPage?.[0];
  if (part.id!=="cv" || part.layout.mode!=="classic" || flow.pages!==2 ||
      flow.freeReference || flow.measuredBaselinesByPage?.length!==2 ||
      part.page.heightMm!==297 || !page?.length) return;
  const seam=part.blocks.findIndex(b=>b.kind==="page-break" && b.id==="cv.classic.page.2" && b.pageBreakBefore);
  if (seam<1 || part.blocks.slice(seam+1).some(b=>b.kind==="page-break")) return;
  const opening=part.blocks.slice(0,seam);
  if(walkBlocks(opening).some(b=>b.kind==="image" || b.kind==="paragraph-frame")) return;
  const [section,duplicate]=opening.filter(b=>b.id==="cv.section.person");
  const table=section?.kind==="section" && !duplicate && section.startPage===1 &&
    section.width==="full" && section.blocks.length===1 ? section.blocks[0]:undefined;
  if (table?.kind!=="table" || table.id!=="cv.person.contact" || table.position || table.bodyBoundary ||
      table.rows.length!==3 || table.rows.some(r=>r.cellRowSpans || r.cellDecorations ||
        r.spanContactColumns || r.cells.length!==2)) return;
  const last=table.rows[2];
  if (last.cells.some(c=>c.length!==1)) return;
  const [label,value]=last.cells.map(c=>c[0]);
  if (label?.kind!=="paragraph" || value?.kind!=="paragraph" ||
      label.id!=="cv.person.geburtsdatum.label" || value.id!=="cv.person.geburtsdatum" ||
      !value.exactLineHeightPt ||
      [label,value].some(p=>p.role!=="body" || p.align!=="left" || p.runs.length!==1 ||
        p.list || p.flowSurface || p.fieldControls || p.controlPlacement || p.bottomRule ||
        p.ruleColor || p.leadingRule || p.afterMm!==0 || ![68,69,76].includes(twips(p.beforeMm)) ||
        !Number.isFinite(p.exactLineHeightPt??p.minimumLineHeightPt) ||
        Boolean(p.runs[0]?.style.baselineLiftHalfPt) || p.runs[0]?.style.bold ||
        p.runs[0]?.style.italic || p.runs[0]?.style.backgroundColor)) return;
  if (twips(label.beforeMm)!==twips(value.beforeMm) || label.runs[0].text!=="Geburtsdatum:" ||
      !/^[0-9]{1,2}\.[0-9]{1,2}\.[0-9]{4}$/u.test(value.runs[0].text)) return;
  const authored=new Map(page.map(p=>[p.id,p]));
  if (authored.size!==page.length) return;
  const date=authored.get(value.id);
  if (!date || date.lines!==1 || normalize(date.text)!==normalize(value.runs[0].text) ||
      !Number.isFinite(date.baselinePt) || !date.firstWidthPt) return;
  const shadow={...part,blocks:opening};
  const prior=measureNativeFlow(shadow,authored,true);
  const y=prior?.fields.get(value.id), l=prior?.fields.get(label.id);
  if (!prior || !y?.laneWidthMm || !l?.laneWidthMm || ![267,268,297,298].includes(y.pitch) ||
      Math.abs(l.baseline-y.baseline)>55 || date.firstWidthPt+8>y.laneWidthMm*72/25.4) return;
  const residual=y.baseline-date.baselinePt*20;
  if (residual<47 || residual>143) return;
  const transfer=60;
  const originals=[{p:label,before:label.beforeMm},{p:value,before:value.beforeMm}];
  for(const {p,before} of originals){p.beforeMm=asMm(twips(before)-transfer);p.afterMm=asMm(transfer);}
  const next=measureNativeFlow(shadow,authored,true);
  const after=next?.fields.get(value.id)?.baseline;
  const samePace=!!next && Math.abs(next.bottom-prior.bottom)<=1 &&
    [...prior.fields.entries()].every(([id,f]) => {
      if(id===label.id||id===value.id)return true;
      const z=next.fields.get(id);
      return !!z&&Math.abs(f.baseline-z.baseline)<=1;
    });
  if (!samePace || after===undefined || Math.abs(after-y.baseline+transfer)>1 ||
      Math.abs(after-date.baselinePt*20)>Math.abs(residual)-35) {
    for(const {p,before} of originals){p.beforeMm=before;p.afterMm=0;}
  }
}

/** Keep the editable Citrus contact block together. Use existing space
 * beneath the heading to align the contact rows with the authored flow,
 * compensating before the first body heading so later sections do not move. */
export function projectCitrusContactBlockSpacing(part: DocumentPart, flow: Flow) {
  const page = flow.measuredBaselinesByPage?.[0];
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.pages !== 2 ||
      flow.freeReference || part.page.heightMm !== 297 || !page?.length) return;
  const seam = part.blocks.findIndex(b => b.kind === "page-break" &&
    b.id === "cv.classic.page.2" && b.pageBreakBefore);
  if (seam < 1) return;
  const opening = part.blocks.slice(0, seam);
  const all = walkBlocks(opening);
  if (all.some(b => b.kind === "image" || b.kind === "paragraph-frame")) return;
  const [section, duplicate] = opening.filter(b => b.id === "cv.section.person");
  const table = section?.kind === "section" && !duplicate &&
    section.startPage === 1 && section.width === "full" && section.blocks.length === 1
    ? section.blocks[0] : undefined;
  const name = all.find(b => b.id === "cv.person.name");
  const first = all.find(b => b.kind === "paragraph" &&
    /^cv\.section\.(?!person\.)[^.]+\.heading$/.test(b.id));
  if (table?.kind !== "table" || table.id !== "cv.person.contact" || table.position ||
      table.bodyBoundary || table.rows.length !== 3 ||
      table.rows.some(r => r.cellRowSpans || r.cellDecorations || r.spanContactColumns ||
        r.cells.length !== 2 || r.cells.some(c => c.length !== 1)) ||
      name?.kind !== "paragraph" || name.runs.length < 1 || name.runs.length > 5 || name.flowSurface ||
      name.bottomRule || name.ruleColor || first?.kind !== "paragraph" ||
      (first.flowSurface?.paddingYMm ?? 0) !== 0 || first.flowSurface?.spacingOwner ||
      first.ruleColor || twips(name.afterMm) < 300 ||
      twips(first.beforeMm) < 100) return;
  const contact = table.rows.flatMap(r => r.cells.map(c => c[0]));
  const roles = [
    "cv.person.address", "cv.person.place", "cv.person.phone", "cv.person.email",
    "cv.person.geburtsdatum.label", "cv.person.geburtsdatum",
  ];
  if (!contact.every((p, i): p is Paragraph => p.kind === "paragraph" &&
      p.id === roles[i] && p.runs.length === 1 && !p.flowSurface &&
      !p.bottomRule && !p.ruleColor && !!p.exactLineHeightPt && p.align === "left")) return;
  const [address, place, phone, email, label, date] = contact;
  if (contact.slice(0, 4).some(p => p.beforeMm || p.afterMm) ||
      [label, date].some(p => twips(p.afterMm) !== 60) ||
      !/^[0-9]{1,2}\.[0-9]{1,2}\.[0-9]{4}$/u.test(date.runs[0].text)) return;
  const authored = new Map(page.map(p => [p.id, p]));
  const shadow = {...part, blocks: opening};
  const prior = measureNativeFlow(shadow, authored, true);
  if (!prior || authored.size !== page.length || authored.get(name.id)?.lines !== 1 ||
      normalize(authored.get(name.id)?.text ?? "") !== normalize(name.runs.map(r => r.text).join(""))) return;
  for (const [p, adjustment] of [[address, 80], [place, 80], [phone, 80], [email, 80], [date, 60]] as const) {
    const baseline = authored.get(p.id), field = prior.fields.get(p.id);
    if (!baseline || !field?.laneWidthMm || baseline.lines !== 1 ||
        normalize(baseline.text) !== normalize(p.runs[0].text) ||
        !baseline.firstWidthPt || baseline.firstWidthPt + 8 > field.laneWidthMm * 72 / 25.4 ||
        !Number.isFinite(baseline.baselinePt)) return;
    const diff = field.baseline - baseline.baselinePt * 20;
    if (!(diff >= adjustment * .65 && diff <= adjustment + 90)) return;
  }
  const edits = [
    {p:name, k:"afterMm", delta:-80}, {p:first, k:"beforeMm", delta:80},
    {p:label, k:"beforeMm", delta:20}, {p:label, k:"afterMm", delta:-20},
    {p:date, k:"beforeMm", delta:20}, {p:date, k:"afterMm", delta:-20},
  ] as const;
  const originals = edits.map(({p, k}) => p[k]);
  edits.forEach(({p,k,delta}, i) => { p[k] = asMm(twips(originals[i]) + delta); });
  const after = measureNativeFlow(shadow, authored, true);
  const preserved = !!after && Math.abs(after.bottom-prior.bottom) <= 1 &&
    prior.fields.size === after.fields.size &&
    [...prior.fields].every(([id, before]) => {
      const expected = id === label.id || id === date.id ? 60 : roles.includes(id) ? 80 : 0;
      const n = after.fields.get(id);
      return !!n && n.pitch === before.pitch && n.laneWidthMm === before.laneWidthMm &&
        Math.abs(n.baseline - before.baseline + expected) <= 1;
    });
  if (!preserved) edits.forEach(({p,k}, i) => { p[k] = originals[i]; });
}

/** Align an entire measured practice rail without altering line boxes.
 * A shared displacement is allowed only on an intact, single-line cohort;
 * word wrapping or a different pagination silently leaves the old layout. */
export function projectMeasuredPracticeRailPhase(part: DocumentPart, flow: Flow, template: string) {
  const profile = Object.hasOwn(phaseProfiles, template) ? phaseProfiles[template] : undefined;
  const page = flow.measuredBaselinesByPage?.[0];
  if (!profile || part.id !== "cv" || part.layout.mode !== "classic" ||
      flow.pages !== 2 || flow.freeReference || flow.measuredBaselinesByPage?.length !== 2 ||
      part.page.heightMm !== 297 || !page?.length) return;
  const seam = part.blocks.findIndex(b => b.kind === "page-break" &&
    b.id === "cv.classic.page.2" && b.pageBreakBefore);
  if (seam < 1 || part.blocks.slice(seam + 1).some(b => b.kind === "page-break")) return;
  const opening = part.blocks.slice(0, seam);
  if (walkBlocks(opening).some(b => b.kind === "paragraph-frame" || b.kind === "image")) return;
  const [section, duplicate] = opening.filter(b => b.id === "cv.section.erfahrung");
  if (section?.kind !== "section" || duplicate || section.width !== "full" ||
      section.startPage !== 1 || section.contentIndentMm) return;
  const authors = new Map(page.map(f => [f.id, f]));
  if (authors.size !== page.length) return;
  const bars = section.blocks.filter(b => b.kind === "entry");
  const rows = walkBlocks(section.blocks).filter((b): b is Paragraph =>
    b.kind === "paragraph" && openingPracticeInkRole(b.id) === profile.role);
  if (rows.length < 5 || rows.length !== bars.length || rows.length > 10 ||
      bars.some(entry => !rows.some(row => row.id === entry.id + "." + profile.role))) return;
  const g = measureNativeFlow({...part, blocks: opening}, authors, true);
  if (!g || g.bottom > twips(part.page.heightMm - 4)) return;
  const planned: Array<{row: Paragraph; witness: MeasuredRailPhase}> = [];
  for (const row of rows) {
    const f = authors.get(row.id), n = g.fields.get(row.id), run = row.runs[0];
    if (!f || !n?.laneWidthMm || !run || f.lines !== 1 || f.text !== run.text ||
        !f.firstWidthPt || f.firstWidthPt > (n.laneWidthMm - (row.indentMm ?? 0)) * 72 / 25.4 - 5 ||
        Math.round(run.style.sizePt * 2) !== profile.size || n.pitch !== profile.pitch ||
        !Number.isFinite(f.baselinePt) || row.runs.length !== 1) return;
    const before = run.style.baselineLiftHalfPt ?? 0;
    const delta = n.baseline / 20 - before / 2 - f.baselinePt;
    const witness: MeasuredRailPhase = {template, role: profile.role, text: f.text,
      pitch: n.pitch, sizeHalfPt: profile.size, beforeHalfPt: before,
      measurePt: delta, adjustmentHalfPt: profile.step};
    if (!canApplyMeasuredRailPhase(row, witness)) return;
    planned.push({row, witness});
  }
  for (const {row, witness} of planned) applyMeasuredRailPhase(row, witness);
}

/** The gradient date rail can render its editable prose wider in both native
 * faces than the measured browser line. Recover part of that distance only
 * when both face models agree, with no changes to paragraph boxes or text. */
export function projectMeasuredGradientProseAdvance(part:DocumentPart, flow:Flow) {
  const page=flow.measuredBaselinesByPage?.[0];
  if(part.id!=="cv" || part.layout.mode!=="classic" || part.page.heightMm!==297 ||
     flow.pages!==2 || flow.freeReference || flow.measuredBaselinesByPage?.length!==2 || !page) return;
  const seam=part.blocks.findIndex(b=>b.kind==="page-break" && b.id==="cv.classic.page.2" && b.pageBreakBefore);
  if(seam<1 || part.blocks.slice(seam+1).some(b=>b.kind==="page-break")) return;
  const opening=part.blocks.slice(0,seam),practice=opening.at(-1);
  if(practice?.kind!=="section" || practice.id!=="cv.section.erfahrung" ||
     practice.width!=="full" || practice.startPage!==1 || practice.contentIndentMm ||
     practice.blocks.length<6 || practice.blocks.length>10 ||
     walkBlocks(opening).some(b=>b.kind==="image" || b.kind==="paragraph-frame")) return;
  const evidence=new Map(page.map(f=>[f.id,f]));
  if(evidence.size!==page.length)return;
  const g=measureNativeFlow({...part,blocks:opening},evidence,true);
  if(!g || g.bottom>twips(part.page.heightMm-4))return;
  const set: Array<{run:Paragraph["runs"][number];pct:number}>= [];
  for(const e of practice.blocks){
    const t=e.kind==="entry" && e.blocks.length===1 ? e.blocks[0] : undefined;
    if(t?.kind!=="table" || t.id!==e.id+".dateRail" || t.position || t.bodyBoundary ||
       t.compactReadingBoundaries!=="one-twip" || t.rows.length!==1 || t.rows[0].cells.length!==2 ||
       t.rows[0].cells[0].length!==1 || t.rows[0].cells[1].length!==3 ||
       t.rows[0].cellDecorations || t.rows[0].cellRowSpans)return;
    const p=t.rows[0].cells[1][2];
    if(p.kind!=="paragraph" || p.id!==e.id+".description" || p.role!=="body" ||
       p.align!=="left" || p.runs.length!==1 || p.list || p.flowSurface || p.ruleColor ||
       p.fieldControls || p.controlPlacement || p.leadingRule || p.bottomRule)return;
    const f=evidence.get(p.id), n=g.fields.get(p.id), run=p.runs[0], s=run.style;
    const size=Math.round(s.sizePt*2)/2, w=s.horizontalScalePct??100;
    if(!f || !n?.laneWidthMm || f.lines!==1 || f.text!==run.text ||
       !f.firstWidthPt || f.firstWidthPt<315 || f.firstWidthPt>385 ||
       !f.sizePt || f.sizePt<11.65 || f.sizePt>12.10 ||
       n.pitch!==292 || size!==12 || s.baselineLiftHalfPt!==-1 ||
       !Number.isInteger(w) || w<91 || w>105 || s.bold || s.italic || s.underline ||
       s.allCaps || s.backgroundColor || Math.abs(s.trackingPt??0)>.001 ||
       !/^[^\r\n\t]{40,125}$/u.test(run.text))continue;
    const faces=cvRegularNativeAdvance(run.text,40);
    if(!faces || faces.length!==2)continue;
    const native=faces.map(x=>x.full*size*w/100);
    const capacity=(n.laneWidthMm-(p.indentMm??0)-(p.rightIndentMm??0))*72/25.4;
    if(native.some(x=>x>capacity+1 || x-f.firstWidthPt!<4) || f.firstWidthPt>capacity-5)continue;
    const ratio=f.firstWidthPt/Math.min(...native);
    if(ratio<.92 || ratio>.990)continue;
    const proposed=Math.max(90, Math.round(w*Math.pow(ratio,.75)));
    if(proposed>=w || w-proposed>5 || native.some(x=>x*proposed/w>capacity-3 ||
       Math.abs(x*proposed/w-f.firstWidthPt!)>Math.abs(x-f.firstWidthPt!)-1))continue;
    set.push({run,pct:proposed});
  }
  if(set.length<3)return;
  for(const {run,pct} of set)run.style={...run.style,horizontalScalePct:pct};
}

/** Preserve single-line prose measured at the far edge of the gradient rail.
 * The proof covers both fixed native faces and never squeezes a browser wrap. */
export function fitMeasuredGradientNearEdgeLine(part:DocumentPart,flow:Flow) {
  const page=flow.measuredBaselinesByPage?.[0];
  if(part.id!=="cv" || part.layout.mode!=="classic" || flow.pages!==2 ||
     flow.freeReference || flow.measuredBaselinesByPage?.length!==2 || !page)return;
  const cut=part.blocks.findIndex(b=>b.kind==="page-break"&&b.pageBreakBefore&&b.id==="cv.classic.page.2");
  if(cut<1 || part.blocks.slice(cut+1).some(b=>b.kind==="page-break"))return;
  const practice=part.blocks[cut-1];
  if(practice?.kind!=="section" || practice.id!=="cv.section.erfahrung" ||
     practice.startPage!==1 || practice.width!=="full" || practice.contentIndentMm ||
     practice.blocks.length!==8)return;
  const g=new Map(page.map(f=>[f.id,f]));
  const size=part.page.widthMm-part.page.margins.left-part.page.margins.right;
  const plan:Array<{run:Paragraph["runs"][number]; width:number}>=[];
  if(g.size!==page.length)return;
  for(const e of practice.blocks){
    const t=e.kind==="entry"&&e.blocks.length===1?e.blocks[0]:undefined;
    if(t?.kind!=="table"||t.id!==e.id+".dateRail"||t.position||t.bodyBoundary||
       t.rows.length!==1||t.rows[0].cells.length!==2||t.rows[0].cellDecorations||
       t.rows[0].cellRowSpans||t.rows[0].cells[1].length!==3)return;
    const row=t.rows[0].cells[1][2];
    if(row.kind!=="paragraph"||row.id!==e.id+".description")return;
    const a=g.get(row.id),r=row.runs[0],s=r?.style;
    if(a?.lines!==1 || !a.firstWidthPt || a.firstWidthPt<=401 || a.firstWidthPt>=405 ||
       row.role!=="body" || row.align!=="left" || row.runs.length!==1 || row.fieldControls ||
       row.flowSurface || row.controlPlacement || row.list || row.ruleColor || row.bottomRule ||
       row.leadingRule || row.rightIndentMm || Math.round((row.exactLineHeightPt??0)*20)!==292 ||
       !s || s.bold || s.italic || s.underline || s.allCaps || s.backgroundColor ||
       s.baselineLiftHalfPt || s.trackingPt || s.horizontalScalePct!==undefined ||
       Math.round(s.sizePt*2)!==24 || a.text!==r.text || !/^[^\t\r\n]{48,125}$/u.test(a.text))continue;
    const [,cell]=tableColumnWidths(t,t.widthMm??size-(t.indentMm??0));
    const pad=t.decoration?.paddingXMm??2;
    const box=(twips(cell)-twips(row.indentMm??0)-2*twips(pad))/20;
    if(box<405 || box>410 || a.firstWidthPt>box+1)return;
    const models=cvRegularNativeAdvance(r.text,48)?.map(x=>x.full*12);
    if(!models || models.some(x=>x<box+6) || models[0]<a.firstWidthPt+10)continue;
    const maximum=Math.max(...models);
    const width=Math.floor((box-2)*100/maximum);
    if(width<88 || width>90 || models.some(x=>x*width/100<a.firstWidthPt!*.945))continue;
    plan.push({run:r,width});
  }
  if(plan.length!==1)return;
  // This checked run uses the existing narrow editable-prose serializer proof.
  setMeasuredColorfulRun(plan[0].run,plan[0].width);
}

/** Match the browser's natural hyphen/word break without inserting a hard
 * break into the editable name. Transfer space within the name row only
 * if the text in every subsequent row keeps its prior baseline. */
export function projectMeasuredColorfulWrappedName(part:DocumentPart, flow:Flow) {
  const observed=flow.measuredBaselinesByPage?.[0];
  if(part.id!=="cv" || part.layout.mode!=="classic" || flow.pages!==2 ||
     flow.freeReference || !observed || flow.measuredBaselinesByPage?.length!==2) return;
  const seam=part.blocks.findIndex(b=>b.kind==="page-break" && b.id==="cv.classic.page.2");
  if(seam<=0 || part.blocks.slice(seam+1).some(b=>b.kind==="page-break"))return;
  const opening=part.blocks.slice(0,seam);
  if(walkBlocks(opening).some(b=>b.kind==="image" || b.kind==="paragraph-frame"))return;
  const row=opening.find(b=>b.id==="cv.person.name");
  const f=observed.find(g=>g.id==="cv.person.name");
  if(row?.kind!=="paragraph" || row.role!=="heading" || row.align!=="left" || row.list ||
     row.flowSurface || row.bottomRule || row.controlPlacement || row.runs.length!==3 ||
     row.runs[1].text!==" " || !row.exactLineHeightPt || !f || f.lines!==2 ||
     f.firstNameLineEnd===undefined || !Number.isInteger(f.firstNameLineEnd) ||
     !f.firstWidthPt || f.firstWidthPt<200 || f.firstWidthPt>320 ||
     !f.sizePt || f.sizePt<22 || f.sizePt>27) return;
  const text=row.runs.map(r=>r.text).join("");
  if(text!==f.text || text.length<29 || text.length>65 || !/^[\p{L}\p{M} .’'-]+$/u.test(text))return;
  const prefix=text.slice(0,f.firstNameLineEnd).trimEnd(), suffix=text.slice(f.firstNameLineEnd);
  if(!prefix || suffix!==suffix.trim() || !suffix || !/[- ]$/u.test(text.slice(0,f.firstNameLineEnd)))return;
  const token=suffix.match(/^[\p{L}\p{M}’']+-?/u)?.[0];
  if(!token)return;
  const sty=row.runs[0].style;
  const size=Math.round(sty.sizePt*2)/2, tracking=Math.round((sty.trackingPt??0)*20)/20;
  if(size<20 || size>23 || tracking<-.75 || tracking>.01 ||
     row.runs.some(r=>!r.style.bold || r.style.italic || r.style.allCaps || r.style.underline ||
       r.style.horizontalScalePct || r.style.baselineLiftHalfPt || r.style.backgroundColor ||
       r.style.sizePt!==sty.sizePt || r.style.trackingPt!==sty.trackingPt ||
       !/^(Arial|Trebuchet MS)$/u.test(r.style.font)))return;
  const widths=(s:string)=>cvPinnedBoldWordAdvance(s)?.map(v=>v.full*size+tracking*Array.from(s).length);
  const ext=prefix.endsWith("-") ? prefix+token : prefix+" "+token;
  const a=widths(prefix), b=widths(ext), c=widths(suffix), d=widths(text);
  if(!a || !b || !c || !d)return;
  const min=Math.max(...a,...c)+3, max=Math.min(...b)-3;
  const span=(part.page.widthMm-part.page.margins.left-part.page.margins.right-(row.indentMm??0))*72/25.4;
  const priorWidth=span-(row.rightIndentMm??0)*72/25.4;
  const capacity=Math.round((min+max)*10)/20;
  if(min>=max || capacity<215 || capacity>330 || capacity>priorWidth-30 ||
     d.some(v=>v>priorWidth-2) || Math.abs(capacity-f.firstWidthPt)>22) return;
  const lookup=new Map(observed.map(z=>[z.id,z]));
  if(lookup.size!==observed.length)return;
  const shadow={...part,blocks:opening};
  const before=measureNativeFlow(shadow,lookup,true);
  const previous=before?.fields.get(row.id);
  if(!before || !previous || before.bottom>twips(part.page.heightMm-5))return;
  const delta=Math.round(f.baselinePt*20-previous.baseline);
  if(delta<45 || delta>170)return;
  const transfer=Math.min(105,Math.round(delta*.88),twips(row.afterMm)-22);
  if(transfer<35)return;
  const previousProps={rightIndentMm:row.rightIndentMm,beforeMm:row.beforeMm,afterMm:row.afterMm};
  row.rightIndentMm=asMm(Math.round((span-capacity)*20));
  row.beforeMm=asMm(Math.max(previous.previousAfter,previous.originalBefore)+transfer);
  row.afterMm=asMm(twips(row.afterMm)-transfer);
  const after=measureNativeFlow(shadow,lookup,true);
  if(!after || Math.abs(after.bottom-before.bottom)>1 ||
     after.fields.size!==before.fields.size ||
     [...before.fields].some(([id,g])=>{
       const v=after.fields.get(id);
       return !v || Math.abs(v.baseline-g.baseline-(id===row.id?transfer:0))>1;
     })) Object.assign(row,previousProps);
}

/** Calibrate only a witnessed, regular first-sheet practice run. A portrait
 * can shift the whole block as well as its row pitch; require independent
 * school and practice ink evidence before moving the opening. */
export function projectStudioTwoMeasuredFirstOpening(part:DocumentPart,flow:Flow,portrait:boolean) {
  const page=flow.measuredBaselinesByPage?.[0], bottom=flow.pageInkBottomMm?.[0];
  if (part.id!=="cv" || part.layout.mode!=="classic" || part.page.heightMm!==297 ||
      flow.pages!==2 || flow.measuredBaselinesByPage?.length!==2 || flow.freeReference ||
      !page?.length || !Number.isFinite(bottom)) return;
  const seam=part.blocks.findIndex(b=>b.kind==="page-break");
  if (seam<1 || part.blocks[seam].id!=="cv.classic.page.2" ||
      part.blocks.slice(seam+1).some(b=>b.kind==="page-break")) return;
  const opening=part.blocks.slice(0,seam);
  const practice=opening.at(-1), school=opening.find(b=>b.id==="cv.section.schule");
  const contact=opening.find(b=>b.id==="cv.section.person");
  if (practice?.kind!=="section" || practice.id!=="cv.section.erfahrung" || practice.width!=="full" ||
      practice.contentIndentMm || practice.blocks.length<6 || practice.blocks.length>12 ||
      school?.kind!=="section" || school.width!=="full" || school.blocks.length!==1 ||
      contact?.kind!=="section" || !school.heading || !practice.heading ||
      contact.blocks.length!==1 || contact.blocks[0].kind!=="table") return;
  const table=contact.blocks[0];
  const authored=new Map(page.map(f=>[f.id,f]));
  if (authored.size!==page.length) return;
  const shadow={...part,blocks:opening};
  const native=measureNativeFlow(shadow,authored);
  if (!native) return;
  const get=(p:Paragraph)=>{
    const f=authored.get(p.id);
    const n=native.fields.get(p.id);
    if(!f || n?.row!==p || !Number.isFinite(f.baselinePt) || p.runs.length!==1 ||
      normalize(p.runs[0].text)!==normalize(f.text) || p.list) return;
    return {f,n,w:f.baselinePt*20};
  };
  const rows: {desired:number; current:number; last:Paragraph}[]=[];
  for(const e of practice.blocks) {
    const rail=e.kind==="entry"&&e.blocks.length===1?e.blocks[0]:undefined;
    if(rail?.kind!=="table" || rail.id!==e.id+".dateRail" || rail.position || rail.bodyBoundary ||
        rail.compactReadingBoundaries!=="one-twip" || rail.rows.length!==1 ||
        rail.rows[0].cellDecorations || rail.rows[0].cellRowSpans) return;
    const [dates,body]=rail.rows[0].cells;
    if(dates?.length!==1 || body?.length!==3) return;
    const controls=[...dates,...body];
    for(const [i,p] of controls.entries()) {
      if(p.kind!=="paragraph" || p.id!==e.id+[".date",".title",".place",".description"][i] ||
          !p.exactLineHeightPt || p.flowSurface || /[\r\n]/.test(p.runs[0]?.text??""))return;
      const prev=get(p);
      if(!prev || prev.f.lines!==(i===3?2:1))return;
    }
    const title=get(body[0] as Paragraph)!;
    rows.push({desired:title.w,current:title.n.baseline,last:body[2] as Paragraph});
  }
  const increases=rows.slice(0,-1).map((r,i)=>Math.round(rows[i+1].desired-r.desired-(rows[i+1].current-r.current)));
  const min=Math.min(...increases), max=Math.max(...increases);
  if (min<6 || max>36 || max-min>4) return;
  const oldTitleError=rows[0].desired-rows[0].current;
  let lead=0;
  if(portrait) {
    const h=get(school.heading), p=get(practice.heading);
    if(!h || !p || h.f.lines!==1 || p.f.lines!==1 ||
      !table.afterMm || h.n.previousAfter!==twips(table.afterMm) || h.n.previousAfter<h.n.originalBefore ||
      oldTitleError<twips(1.3) || oldTitleError>twips(2.8) || min<24) return;
    const openingDeficit=Math.min(h.w-h.n.baseline,p.w-p.n.baseline,oldTitleError);
    if (openingDeficit<twips(1.3))return;
    lead=Math.min(twips(2.1),Math.round(openingDeficit));
  } else if (Math.abs(oldTitleError)>twips(0.7) || max>14) return;
  // Preserve room for the explicit page break and alternate font ink. The
  // authored bottom and the predicted native footprint bound different risks.
  const grew=increases.reduce((a,b)=>a+b,lead);
  const seamLimit=twips(part.page.heightMm-part.page.margins.bottom-2);
  if(native.bottom+grew>seamLimit || bottom!>part.page.heightMm-6) return;
  if(lead) table.afterMm=asMm(twips(table.afterMm??0)+lead);
  for(const [i,r] of rows.slice(0,-1).entries()) r.last.afterMm=asMm(twips(r.last.afterMm)+increases[i]);
}

/** Recover only the surplus inter-entry spacing at a witnessed, almost-full
 * Citrus page-one seam. The next page, typography and page margins stay put. */
export function projectCitrusDenseOpeningSeam(part: DocumentPart, flow: Flow) {
  const a=flow.measuredBaselinesByPage?.[0], ink=flow.pageInkBottomMm?.[0];
  if(part.id!=="cv" || part.layout.mode!=="classic" || part.layout.pagination ||
     part.page.heightMm!==297 || flow.pages!==2 || flow.freeReference ||
     flow.measuredBaselinesByPage?.length!==2 || !a || ink===undefined || !Number.isFinite(ink) ||
     ink<282 || ink>291) return false;
  const i=part.blocks.findIndex(b=>b.kind==="page-break");
  const seam=part.blocks[i];
  if(seam?.kind!=="page-break" || seam.id!=="cv.classic.page.2" ||
     !seam.pageBreakBefore || seam.continuationMargin ||
     part.blocks.slice(i+1).some(b=>b.kind==="page-break"))return false;
  const head=part.blocks.slice(0,i), section=head.at(-1);
  if(section?.kind!=="section" || section.id!=="cv.section.erfahrung" ||
     section.startPage!==1 || section.width!=="full" || section.contentIndentMm ||
     section.blocks.length<9 || section.blocks.length>11 ||
     walkBlocks(head).some(b=>b.kind==="image" || b.kind==="paragraph-frame")) return false;
  const proof=new Map(a.map(f=>[f.id,f]));
  if(proof.size!==a.length)return false;
  const estimate=measureNativeFlow({...part,blocks:head},proof);
  if(!estimate)return false;
  const rows:{title:string; prose:Paragraph; after:number; baseline:number}[]=[];
  for(const b of section.blocks) {
    const t=b.kind==="entry" && b.blocks.length===1 ? b.blocks[0] : undefined;
    if(t?.kind!=="table" || t.id!==b.id+".dateRail" || t.position || t.bodyBoundary ||
       t.compactReadingBoundaries!=="one-twip" || t.rows.length!==1 ||
       t.rows[0].cellDecorations || t.rows[0].cellRowSpans ||
       t.rows[0].cells.length!==2 || t.rows[0].cells[0].length!==1 ||
       t.rows[0].cells[1].length!==3) return false;
    const [date]=t.rows[0].cells[0], [title,place,prose]=t.rows[0].cells[1];
    const all=[date,title,place,prose];
    for(const [j,p] of all.entries()) {
      const f=proof.get(p.id);
      if(p.kind!=="paragraph" || !f || !Number.isFinite(f.baselinePt) ||
         p.id!==b.id+"."+["date","title","place","description"][j] ||
         f.lines!==(j===3?2:1) || p.runs.length!==1 || !p.exactLineHeightPt ||
         p.list || p.flowSurface || !p.runs[0].text.trim() ||
         normalize(f.text)!==normalize(p.runs[0].text)) return false;
    }
    if(prose.kind!=="paragraph")return false;
    const after=twips(prose.afterMm);
    if(after<18 || after>26)return false;
    rows.push({title:title.id,prose,after,baseline:proof.get(title.id)!.baselinePt*20});
  }
  const deltas=rows.slice(0,-1).map((r,i)=>{
    const u=estimate.fields.get(r.title)?.baseline, v=estimate.fields.get(rows[i+1].title)?.baseline;
    return u===undefined || v===undefined ? NaN : (v-u)-(rows[i+1].baseline-r.baseline);
  });
  const min=Math.min(...deltas),max=Math.max(...deltas);
  if(!Number.isFinite(min) || min<3 || max>14 || max-min>4 ||
     estimate.bottom < twips(part.page.heightMm-part.page.margins.bottom-5) ||
     estimate.bottom > twips(part.page.heightMm-part.page.margins.bottom+2)) return false;
  // The Word table ending also consumes space. Allow a modest reserve beyond
  // the measured repeated pitch error, without changing any text line boxes.
  const active=rows.slice(0,-1);
  const limit=twips(part.page.heightMm-part.page.margins.bottom-1);
  const reservePerGap=Math.ceil((estimate.bottom-limit)/active.length);
  const correction=Math.max(8,Math.round((min+max)/2)+2,reservePerGap);
  if(correction>12)return false;
  for(const r of active)r.prose.afterMm=asMm(r.after-correction);
  const compact=measureNativeFlow({...part,blocks:head},proof);
  const gained=estimate.bottom-(compact?.bottom??estimate.bottom);
  if(!compact || Math.abs(gained-correction*active.length)>2 ||
     compact.bottom>limit){
    for(const r of active)r.prose.afterMm=asMm(r.after);
    return false;
  }
  return true;
}

/** For the six-to-seven entry Studio 3 stock opening, restore only the
 * measured practice-to-practice whitespace. Text, line breaks, later groups
 * and the authoritative authored page seam remain native and editable. */
export function projectStudioThreeMixedPracticePitch(part: DocumentPart, flow: Flow):boolean {
  const a=flow.measuredBaselinesByPage?.[0], ink=flow.pageInkBottomMm?.[0];
  if(part.id!=="cv" || part.layout.mode!=="classic" || part.page.heightMm!==297 ||
    flow.pages!==2 || flow.freeReference || flow.measuredBaselinesByPage?.length!==2 ||
    !a || ink===undefined || !Number.isFinite(ink) || ink<269 || ink>278 ||
    part.page.heightMm-part.page.margins.bottom-ink<11) return false;
  const cut=part.blocks.findIndex(b=>b.kind==="page-break");
  const seam=part.blocks[cut];
  if(seam?.kind!=="page-break" || seam.id!=="cv.classic.page.2" ||
     !seam.pageBreakBefore || seam.continuationMargin ||
     part.blocks.slice(cut+1).some(b=>b.kind==="page-break"))return false;
  const head=part.blocks.slice(0,cut);
  const section=head.find(b=>b.id==="cv.section.erfahrung");
  if(section?.kind!=="section" || section.width!=="full" || section.startPage!==1 ||
     section.contentIndentMm || section.blocks.length<5 || section.blocks.length>7 ||
     !section.heading || section.heading.id!=="cv.section.erfahrung.heading" ||
     walkBlocks(head).some(b=>b.kind==="image" || b.kind==="paragraph-frame")) return false;
  const proof=new Map(a.map(f=>[f.id,f]));
  if(proof.size!==a.length)return false;
  const old=measureNativeFlow({...part,blocks:head},proof);
  if(!old)return false;
  const rows:{title:string;description:Paragraph;target:number}[]=[];
  let singles=0, doubles=0;
  for (const e of section.blocks) {
    const t=e.kind==="entry"&&e.blocks.length===1?e.blocks[0]:undefined;
    if(t?.kind!=="table" || t.id!==e.id+".dateRail" || t.position || t.bodyBoundary ||
      t.compactReadingBoundaries!=="one-twip" || t.rows.length!==1 ||
      t.rows[0].cellDecorations || t.rows[0].cellRowSpans || t.rows[0].minimumHeightMm!==undefined ||
      t.rows[0].cells.length!==2 || t.rows[0].cells[0].length!==1 ||
      t.rows[0].cells[1].length!==3)return false;
    const [date]=t.rows[0].cells[0], [title,place,description]=t.rows[0].cells[1];
    for(const [j,p] of [date,title,place,description].entries()){
      const f=proof.get(p.id);
      if(p.kind!=="paragraph" || !f || p.id!==e.id+"."+["date","title","place","description"][j] ||
        !Number.isFinite(f.baselinePt) || (j===3 ? ![1,2].includes(f.lines):f.lines!==1) ||
        p.runs.length!==1 || normalize(f.text)!==normalize(p.runs[0].text) ||
        Math.round((p.exactLineHeightPt??0)*20)!==[248,268,248,263][j] ||
        p.beforeMm || p.list || p.flowSurface || p.ruleColor || p.leadingRule || p.bottomRule ||
        twips(p.afterMm)!==[28,0,28,0][j])return false;
      if(j===3){if(f.lines===1)singles++;else doubles++;}
    }
    if(description.kind!=="paragraph")return false;
    rows.push({title:title.id,description,target:proof.get(title.id)!.baselinePt*20});
  }
  if(!singles || !doubles || doubles<2)return false;
  const gaps=rows.slice(0,-1).map((r,i)=>{
    const u=old.fields.get(r.title)?.baseline,v=old.fields.get(rows[i+1].title)?.baseline;
    return u===undefined || v===undefined ? NaN : rows[i+1].target-r.target-(v-u);
  });
  const low=Math.min(...gaps), high=Math.max(...gaps);
  if(!Number.isFinite(low)||low<47||high>72||high-low>8)return false;
  const restore=Math.min(62,Math.round(low));
  for(const row of rows.slice(0,-1))row.description.afterMm=asMm(restore);
  const next=measureNativeFlow({...part,blocks:head},proof), last=rows.at(-1)!;
  const pre=old.fields.get(last.title)?.baseline,post=next?.fields.get(last.title)?.baseline;
  if(!next || pre===undefined || post===undefined ||
     Math.abs(next.bottom-old.bottom-restore*(rows.length-1))>1 ||
     next.bottom>twips(part.page.heightMm-part.page.margins.bottom-5) ||
     Math.abs(pre-last.target)-Math.abs(post-last.target)<twips(3)){
    for(const row of rows.slice(0,-1))row.description.afterMm=0;
    return false;
  }
  return true;
}

/** A tight one-page Horizon CV can lose a little whitespace at each rubric.
 * Restore measured vertical rubric lead, not text, a section's membership,
 * or font sizes. Verify the shared page budget before adopting the plan. */
export function projectHorizonRubricLead(part:DocumentPart, flow:Flow):boolean {
  const all=flow.horizonRubricLead, ink=flow.pageInkBottomMm?.[0];
  if(part.id!=="cv" || part.layout.mode!=="classic" || flow.pages!==1 || flow.freeReference ||
    !flow.tightPages?.includes(1) || !all?.length || ink===undefined || !Number.isFinite(ink) ||
    ink<270 || ink>287 || part.page.heightMm!==297 ||
    part.page.heightMm-part.page.margins.bottom-ink<3.75 ||
    part.blocks.some(b=>b.kind==="page-break" || b.kind==="parallel-flow" || b.kind==="paragraph-frame"))
    return false;
  const sections=part.blocks.filter(b=>b.kind==="section" && b.id!=="cv.section.person");
  const wanted=["cv.section.schule","cv.section.erfahrung","cv.section.sprachen",
    "cv.section.hobbys","cv.section.staerken","cv.section.referenzen"];
  if(sections.length!==wanted.length+1 || sections.slice(0,-1).some((s,i)=>s.id!==wanted[i]) ||
    !/^cv[.]section[.]custom:[^.]+$/.test(sections.at(-1)?.id??"") ||
    sections.some(b=>b.kind!=="section" || b.width!=="full" || b.startPage!==1 || b.contentIndentMm))return false;
  const [school,practice,,,,reference,project]=sections;
  if(school.kind!=="section" || school.blocks.length!==1 || practice.kind!=="section" ||
    practice.blocks.length<2 || practice.blocks.length>4 || reference.kind!=="section" ||
    project.kind!=="section" || project.blocks.length!==1)return false;
  const hasManualLines=walkBlocks(practice.blocks).some(b=>b.kind==="paragraph" &&
    b.id.endsWith(".description") && b.runs.length===1 &&
    b.runs[0].text.includes("\n"));
  if(!hasManualLines)return false;
  const authored=new Map(all.map(x=>[x.id,x]));
  if(authored.size!==all.length || all.some(f=>!Number.isFinite(f.baselinePt) || !Number.isInteger(f.lines) || f.lines>5))
    return false;
  const prior=measureNativeFlow(part,authored);
  if(!prior)return false;
  const targets=sections.map(s=>authored.get(s.id+".heading"));
  if(targets.some(t=>!t || t.lines!==1))return false;
  const goal=targets as Authored[];
  const rows=goal.map(t=>prior.fields.get(t.id));
  if(rows.some((f,i)=>!f || normalize(f.row.runs.map(r=>r.text).join(""))!==normalize(goal[i].text) ||
    f.row.align!=="left" || f.row.runs.length!==1 || f.row.list ||
    (f.row.flowSurface && (f.row.flowSurface.paddingXMm || f.row.flowSurface.paddingYMm ||
      f.row.flowSurface.fillOpacity || f.row.flowSurface.outlineMm ||
      !f.row.flowSurface.rule || f.row.flowSurface.rule.heightMm<0.4 || f.row.flowSurface.rule.heightMm>0.8)) ||
    f.row.bottomRule || f.row.leadingRule || f.row.beforeMm>1.75))return false;
  const last=goal.at(-1)!;
  const deficit=last.baselinePt*20-prior.fields.get(last.id)!.baseline;
  if(deficit<twips(7) || deficit>twips(20))return false;
  const changes=new Map<Paragraph,number>();
  let next=prior;
  let total=0;
  for(const target of goal) {
    const f=next.fields.get(target.id)!;
    const need=target.baselinePt*20-f.baseline;
    if(need<twips(0.45))continue;
    const increment=Math.min(twips(3.2),Math.round((need-twips(1.4))*.8));
    if(increment<=0)continue;
    const gap=Math.max(0,f.previousAfter-f.originalBefore);
    const before=f.row.beforeMm;
    f.row.beforeMm=asMm(f.originalBefore+gap+increment);
    const trial=measureNativeFlow(part,authored);
    if(!trial || trial.bottom>twips(part.page.heightMm-part.page.margins.bottom-4.75) ||
      total+increment>twips(12.5)){
      f.row.beforeMm=before; continue;
    }
    changes.set(f.row,before);next=trial;total+=increment;
  }
  const final=last.baselinePt*20-next.fields.get(last.id)!.baseline;
  if(changes.size<4 || deficit-Math.abs(final)<twips(5) || final<twips(-0.5)){
    for(const [p,before] of changes)p.beforeMm=before;
    return false;
  }
  return true;
}

/** Correct the measured first physical sheet of the long reserved classic
 * application flow. Edge loses the same gap at each table boundary; Verlauf
 * already has the right row pitch but starts the entire body too early. */
export function projectAuthoredClassicOpening(part: DocumentPart, flow: Flow, profile: "edge"|"colorful"){
  const witness=flow.measuredBaselinesByPage?.[0];
  const ink=flow.pageInkBottomMm?.[0];
  if (part.id!=="cv" || part.layout.mode!=="classic" || part.page.heightMm!==297 ||
      flow.pages!==2 || flow.measuredBaselinesByPage?.length!==2 ||
      flow.freeReference || !witness?.length || !Number.isFinite(ink)) return;
  const seam=part.blocks.findIndex(b=>b.kind==="page-break");
  if(seam<0 || part.blocks[seam].id!=="cv.classic.page.2" ||
     part.blocks.slice(seam+1).some(b=>b.kind==="page-break"))return;
  const opening=part.blocks.slice(0,seam);
  const education=opening.find(x=>x.id==="cv.section.schule");
  const practice=opening.at(-1);
  if(education?.kind!=="section"||education.width!=="full"||!education.heading||
     education.contentIndentMm||education.blocks.length!==1||
     practice?.kind!=="section"||practice.id!=="cv.section.erfahrung"||
     practice.width!=="full"||practice.contentIndentMm||!practice.heading||
     practice.blocks.length<7||practice.blocks.length>11)return;
  const author=new Map(witness.map(x=>[x.id,x]));
  if(author.size!==witness.length)return;
  const native=measureNativeFlow({...part,blocks:opening},author);
  if(!native)return;
  const inspect=(p:Paragraph,max:number)=>{
    const f=author.get(p.id), n=native.fields.get(p.id);
    if(!f || n?.row!==p || p.runs.length!==1 || !Number.isFinite(f.baselinePt) ||
       f.lines<1||f.lines>max||p.list||normalize(f.text)!==normalize(p.runs[0].text))return;
    return {f,n,delta:f.baselinePt*20-n.baseline};
  };
  const school=inspect(education.heading,1), jobs=inspect(practice.heading,1);
  if(!school||!jobs)return;
  const pitch:{offset:number;tail:Paragraph}[]=[];
  let wrappedTitles=0,wrappedProse=0;
  for(const entry of practice.blocks){
    const rail=entry.kind==="entry"&&entry.blocks.length===1?entry.blocks[0]:undefined;
    if(rail?.kind!=="table" || rail.id!==entry.id+".dateRail" || rail.position ||
       rail.bodyBoundary || rail.compactReadingBoundaries!=="one-twip"||
       rail.rows.length!==1||rail.rows[0].cells.length!==2||rail.rows[0].cellDecorations||
       rail.rows[0].cellRowSpans)return;
    const [dates,body]=rail.rows[0].cells;
    if(dates?.length!==1||body?.length!==3)return;
    const paragraphs=[dates[0],...body];
    let delta:number|undefined;
    for(const [i,p] of paragraphs.entries()){
      if(p.kind!=="paragraph"||p.id!==entry.id+[".date",".title",".place",".description"][i]||
         !p.exactLineHeightPt||p.flowSurface||p.beforeMm||
         /[\r\n]/.test(p.runs[0]?.text??""))return;
      const v=inspect(p,[1,2,1,4][i]);if(!v)return;
      if(i===1){delta=v.delta;if(v.f.lines===2)wrappedTitles++;}
      if(i===3&&v.f.lines>=3)wrappedProse++;
    }
    if(delta===undefined)return;
    pitch.push({offset:delta,tail:body[2] as Paragraph});
  }
  const paperEnd=part.page.heightMm-part.page.margins.bottom;
  if(ink!>paperEnd-5)return;
  if(profile==="edge"){
    // The compact, text-only Edge sheet can lose a quarter millimetre per
    // dated row even though its title and most descriptions fit on one line.
    // Only change each observed gap; leave the contact, first row and seam.
    if(import.meta.env.VITE_CV_EDGE_SHORT_RAIL_PITCH_PILOT==="1" &&
       wrappedTitles===0 && wrappedProse===0 && pitch.length>=9 && ink!>=250 &&
       Math.abs(school.delta)<=twips(.32) && Math.abs(jobs.delta)<=twips(.32) &&
       Math.abs(pitch[0].offset)<=twips(.42)){
      const widths=pitch.slice(0,-1).map((row,i)=>Math.round(pitch[i+1].offset-row.offset));
      if(Math.min(...widths)>=12 && Math.max(...widths)<=16 &&
         Math.max(...widths)-Math.min(...widths)<=3 &&
         pitch.slice(0,-1).every(p=>twips(p.tail.afterMm)>=22 && twips(p.tail.afterMm)<=25)){
        const add=widths.reduce((a,b)=>a+b,0);
        if(native.bottom+add<twips(paperEnd-5)){
          widths.forEach((g,i)=>{pitch[i].tail.afterMm=asMm(twips(pitch[i].tail.afterMm)+g);});
          return;
        }
      }
    }
    if(wrappedTitles<2||wrappedProse<2||
       Math.abs(school.delta)>twips(.55)||Math.abs(jobs.delta)>twips(.55)||
       Math.abs(pitch[0].offset)>twips(.65))return;
    const gaps=pitch.slice(0,-1).map((row,i)=>Math.round(pitch[i+1].offset-row.offset));
    if(Math.min(...gaps)<twips(.48)||Math.max(...gaps)>twips(.68)||
       Math.max(...gaps)-Math.min(...gaps)>twips(.11))return;
    const total=gaps.reduce((a,b)=>a+b,0);
    if(native.bottom+total>twips(paperEnd-5))return;
    gaps.forEach((g,i)=>{pitch[i].tail.afterMm=asMm(twips(pitch[i].tail.afterMm)+g);});
    return;
  }
  if(!wrappedTitles||!wrappedProse||
     school.delta<twips(3.5)||school.delta>twips(5.2)||jobs.delta<twips(2.8)||jobs.delta>twips(4.6)||
     school.n.previousAfter>school.n.originalBefore||
     Math.abs(jobs.delta-school.delta)>twips(1.4)||
     pitch.some(r=>Math.abs(r.offset-jobs.delta)>twips(.75))||
     Math.max(...pitch.map(x=>x.offset))-Math.min(...pitch.map(x=>x.offset))>twips(.55))return;
  const carry=Math.round((school.delta+jobs.delta)/2);
  if(native.bottom+carry>twips(paperEnd-5))return;
  education.heading.beforeMm=asMm(twips(education.heading.beforeMm)+carry);
}

/** Restore authored gaps, not font sizes, in a mixed-line Studio 2 practice
 * opening. Absolute heading leads and the relative table pitch must each be
 * witnessed on the same page before editing the native story. */
export function projectStudioTwoMixedFirstOpening(part: DocumentPart, flow: Flow) {
  const fields = flow.measuredBaselinesByPage?.[0];
  const ink = flow.pageInkBottomMm?.[0];
  if (part.id !== "cv" || part.layout.mode !== "classic" || part.page.heightMm !== 297 ||
      flow.pages !== 2 || flow.measuredBaselinesByPage?.length !== 2 ||
      flow.freeReference || !fields?.length || !Number.isFinite(ink)) return;
  const seam = part.blocks.findIndex(b => b.kind === "page-break");
  if (seam < 0 || part.blocks[seam].id !== "cv.classic.page.2" ||
      part.blocks.slice(seam + 1).some(b => b.kind === "page-break")) return;
  const opening = part.blocks.slice(0, seam);
  const school = opening.find(b => b.id === "cv.section.schule");
  const contact = opening.find(b => b.id === "cv.section.person");
  const experience = opening.at(-1);
  if (school?.kind !== "section" || school.width !== "full" || school.blocks.length !== 1 ||
      !school.heading || school.contentIndentMm || contact?.kind !== "section" ||
      contact.blocks.length !== 1 || contact.blocks[0].kind !== "table" ||
      experience?.kind !== "section" || experience.id !== "cv.section.erfahrung" ||
      experience.width !== "full" || experience.contentIndentMm || !experience.heading ||
      experience.blocks.length < 6 || experience.blocks.length > 11) return;
  const contactTable = contact.blocks[0], authored = new Map(fields.map(f => [f.id, f]));
  if (authored.size !== fields.length) return;
  const measure = () => measureNativeFlow({...part, blocks: opening}, authored);
  const native = measure();
  if (!native) return;
  const match = (p: Paragraph) => {
    const f = authored.get(p.id), n = native.fields.get(p.id);
    return f && n?.row === p && Number.isFinite(f.baselinePt) && !p.list &&
      p.runs.length === 1 && normalize(f.text) === normalize(p.runs[0].text)
      ? { f, n, expected: f.baselinePt * TWIPS_PER_POINT } : undefined;
  };
  const schoolHeading = match(school.heading), practiceHeading = match(experience.heading);
  if (!schoolHeading || !practiceHeading || schoolHeading.f.lines !== 1 ||
      practiceHeading.f.lines !== 1 || !contactTable.afterMm ||
      schoolHeading.n.previousAfter !== twips(contactTable.afterMm) ||
      schoolHeading.n.previousAfter < schoolHeading.n.originalBefore ||
      practiceHeading.n.previousAfter !== 0 || practiceHeading.n.originalBefore !== 0) return;
  const schoolDeficit = Math.round(schoolHeading.expected - schoolHeading.n.baseline);
  const practiceDeficit = Math.round(practiceHeading.expected - practiceHeading.n.baseline);
  const secondLead = practiceDeficit - schoolDeficit;
  if (schoolDeficit < twips(2.9) || schoolDeficit > twips(4.7) ||
      secondLead < twips(1.1) || secondLead > twips(2.25)) return;
  const rows: {expected: number; baseline: number; last: Paragraph}[] = [];
  let mixed = false, ordinary = 0;
  for (const entry of experience.blocks) {
    const rail = entry.kind === "entry" && entry.blocks.length === 1 ? entry.blocks[0] : undefined;
    if (rail?.kind !== "table" || rail.id !== entry.id + ".dateRail" || rail.position ||
        rail.bodyBoundary || rail.compactReadingBoundaries !== "one-twip" ||
        rail.rows.length !== 1 || rail.rows[0].cellDecorations || rail.rows[0].cellRowSpans) return;
    const [dates, body] = rail.rows[0].cells;
    if (dates?.length !== 1 || body?.length !== 3) return;
    const run = [dates[0], ...body];
    const matches: NonNullable<ReturnType<typeof match>>[] = [];
    for (const [i, p] of run.entries()) {
      if (p.kind !== "paragraph" || p.id !== entry.id + [".date", ".title", ".place", ".description"][i] ||
          !p.exactLineHeightPt || p.flowSurface || /[\r\n]/.test(p.runs[0]?.text ?? "")) return;
      const text = match(p), limit = [1,2,1,4][i];
      if (!text || text.f.lines < 1 || text.f.lines > limit) return;
      matches.push(text);
    }
    const title = matches[1], desc = matches[3];
    if (title.f.lines === 2 && desc.f.lines >= 3) mixed = true;
    if (title.f.lines === 1 && desc.f.lines === 2) ordinary++;
    rows.push({expected: title.expected, baseline: title.n.baseline, last: body[2] as Paragraph});
  }
  if (!mixed || ordinary < 4) return;
  const firstRailDeficit = rows[0].expected - rows[0].baseline;
  if (Math.abs(firstRailDeficit - practiceDeficit) > twips(.45)) return;
  const rowDeficits = rows.slice(0, -1).map((r, i) =>
    Math.round(rows[i + 1].expected - r.expected - (rows[i + 1].baseline - r.baseline)));
  if (Math.min(...rowDeficits) < twips(.42) || Math.max(...rowDeficits) > twips(.67) ||
      Math.max(...rowDeficits) - Math.min(...rowDeficits) > twips(.13)) return;
  const total = practiceDeficit + rowDeficits.reduce((a,b) => a+b,0);
  const foot = part.page.heightMm - part.page.margins.bottom;
  if (native.bottom + total > twips(foot - 6) || ink! > foot - 8) return;
  contactTable.afterMm = asMm(twips(contactTable.afterMm) + schoolDeficit);
  experience.heading.beforeMm = asMm(secondLead);
  for (const [i,r] of rows.slice(0,-1).entries()) r.last.afterMm = asMm(twips(r.last.afterMm) + rowDeficits[i]);
}

/** A long opening may already have the correct row-to-row rhythm but begin
 * too early. Separate this from the accumulating row-pitch profile. Restore
 * only the spacing after the native contact table, leaving every row intact. */
export function projectStudioTwoUniformOpeningLead(part: DocumentPart, flow: Flow) {
  const pageOne = flow.measuredBaselinesByPage?.[0];
  const bottom = flow.pageInkBottomMm?.[0];
  if (part.id !== "cv" || part.layout.mode !== "classic" || part.page.heightMm !== 297 ||
      flow.pages !== 2 || flow.measuredBaselinesByPage?.length !== 2 || flow.freeReference ||
      !pageOne?.length || !Number.isFinite(bottom)) return;
  const seam = part.blocks.findIndex(b => b.kind === "page-break");
  if (seam < 0 || part.blocks[seam].id !== "cv.classic.page.2" ||
      part.blocks.slice(seam + 1).some(b => b.kind === "page-break")) return;
  const opening = part.blocks.slice(0, seam);
  const contact = opening.find(b => b.id === "cv.section.person");
  const edu = opening.find(b => b.id === "cv.section.schule");
  const practices = opening.at(-1);
  if (contact?.kind !== "section" || contact.blocks.length !== 1 ||
      contact.blocks[0].kind !== "table" || edu?.kind !== "section" ||
      edu.width !== "full" || edu.contentIndentMm || edu.blocks.length !== 1 || !edu.heading ||
      practices?.kind !== "section" || practices.id !== "cv.section.erfahrung" ||
      practices.width !== "full" || practices.contentIndentMm || !practices.heading ||
      practices.blocks.length < 6 || practices.blocks.length > 10) return;
  const authored = new Map(pageOne.map(f => [f.id,f]));
  if (authored.size !== pageOne.length) return;
  const native = measureNativeFlow({...part,blocks:opening},authored);
  if (!native) return;
  const table = contact.blocks[0];
  const stable = (p: Paragraph, max: number) => {
    const f = authored.get(p.id), n = native.fields.get(p.id);
    if (!f || n?.row !== p || f.lines < 1 || f.lines > max || p.list ||
        p.runs.length !== 1 || normalize(f.text) !== normalize(p.runs[0].text) ||
        !Number.isFinite(f.baselinePt)) return;
    return {f,n,deficit:f.baselinePt*TWIPS_PER_POINT-n.baseline};
  };
  const school = stable(edu.heading,1), work = stable(practices.heading,1);
  if (!school || !work || !table.afterMm ||
      school.n.previousAfter !== twips(table.afterMm) ||
      school.n.originalBefore > school.n.previousAfter ||
      school.deficit < twips(2) || school.deficit > twips(5) ||
      work.deficit < twips(1.1) || work.deficit > twips(4.8) ||
      Math.abs(school.deficit-work.deficit) > twips(2)) return;
  const deficits: number[] = [];
  let wrapped = 0;
  for (const entry of practices.blocks) {
    const rail = entry.kind === "entry" && entry.blocks.length === 1 ? entry.blocks[0] : undefined;
    if (rail?.kind !== "table" || rail.id !== entry.id + ".dateRail" || rail.position ||
        rail.bodyBoundary || rail.compactReadingBoundaries !== "one-twip" ||
        rail.rows.length !== 1 || rail.rows[0].cellDecorations || rail.rows[0].cellRowSpans) return;
    const [date, body] = rail.rows[0].cells;
    if (date?.length !== 1 || body?.length !== 3) return;
    const row = [date[0],...body];
    for (const [i,p] of row.entries()) {
      if (p.kind !== "paragraph" || p.id !== entry.id + [".date",".title",".place",".description"][i] ||
          !p.exactLineHeightPt || p.flowSurface || /[\r\n]/.test(p.runs[0]?.text ?? "")) return;
      const current = stable(p,[1,2,1,4][i]);
      if (!current) return;
      if (i === 3 && current.f.lines >= 3) wrapped++;
      if (i === 1) deficits.push(current.deficit);
    }
  }
  if (wrapped < 4 || Math.max(...deficits) - Math.min(...deficits) > twips(.7) ||
      deficits.some(x => Math.abs(x - work.deficit) > twips(.7))) return;
  // A conservative shared translation does not touch custom spacing or page ownership.
  const lead = Math.round((school.deficit + Math.max(...deficits))/2);
  const paperEnd = part.page.heightMm - part.page.margins.bottom;
  if (lead < twips(1.6) || lead > twips(4.4) ||
      native.bottom + lead > twips(paperEnd-4) || bottom! > paperEnd-4.5) return;
  table.afterMm = asMm(twips(table.afterMm) + lead);
}

/** Restore the native opening when several three-line descriptions share
 * a dated-row cadence and the existing practice-heading lead is too large.
 * Change only the measured contact/rubric/row spacing; never resize text. */
export function projectStudioTwoMixedThreeLineOpening(part: DocumentPart, flow: Flow) {
  const fields = flow.measuredBaselinesByPage?.[0];
  const ink = flow.pageInkBottomMm?.[0];
  if (part.id !== "cv" || part.layout.mode !== "classic" || part.page.heightMm !== 297 ||
      flow.pages !== 2 || flow.measuredBaselinesByPage?.length !== 2 ||
      flow.freeReference || !fields?.length || !Number.isFinite(ink)) return;
  const seam = part.blocks.findIndex(b => b.kind === "page-break");
  if (seam < 0 || part.blocks[seam].id !== "cv.classic.page.2" ||
      part.blocks.slice(seam + 1).some(b => b.kind === "page-break")) return;
  const opening = part.blocks.slice(0, seam);
  const school = opening.find(b => b.id === "cv.section.schule");
  const contact = opening.find(b => b.id === "cv.section.person");
  const experience = opening.at(-1);
  if (school?.kind !== "section" || school.width !== "full" || school.blocks.length !== 1 ||
      !school.heading || school.contentIndentMm || contact?.kind !== "section" ||
      contact.blocks.length !== 1 || contact.blocks[0].kind !== "table" ||
      experience?.kind !== "section" || experience.id !== "cv.section.erfahrung" ||
      experience.width !== "full" || experience.contentIndentMm || !experience.heading ||
      experience.blocks.length < 6 || experience.blocks.length > 11) return;
  const contactTable = contact.blocks[0], authored = new Map(fields.map(f => [f.id, f]));
  if (authored.size !== fields.length) return;
  const measure = () => measureNativeFlow({...part, blocks: opening}, authored);
  const native = measure();
  if (!native) return;
  const match = (p: Paragraph) => {
    const f = authored.get(p.id), n = native.fields.get(p.id);
    return f && n?.row === p && Number.isFinite(f.baselinePt) && !p.list &&
      p.runs.length === 1 && normalize(f.text) === normalize(p.runs[0].text)
      ? { f, n, expected: f.baselinePt * TWIPS_PER_POINT } : undefined;
  };
  const schoolHeading = match(school.heading), practiceHeading = match(experience.heading);
  if (!schoolHeading || !practiceHeading || schoolHeading.f.lines !== 1 ||
      practiceHeading.f.lines !== 1 || !contactTable.afterMm ||
      schoolHeading.n.previousAfter !== twips(contactTable.afterMm) ||
      schoolHeading.n.previousAfter < schoolHeading.n.originalBefore ||
      practiceHeading.n.previousAfter !== 0 ||
      practiceHeading.n.originalBefore !== twips(experience.heading.beforeMm) ||
      experience.heading.beforeMm < 2.7 || experience.heading.beforeMm > 3.4) return;
  const schoolDeficit = Math.round(schoolHeading.expected - schoolHeading.n.baseline);
  const practiceDeficit = Math.round(practiceHeading.expected - practiceHeading.n.baseline);
  const secondLead = practiceDeficit - schoolDeficit;
  if (schoolDeficit < twips(2.9) || schoolDeficit > twips(4.7) ||
      secondLead < -twips(1.95) || secondLead > -twips(.9)) return;
  const rows: {expected: number; baseline: number; last: Paragraph}[] = [];
  let mixed = false, ordinary = 0;
  for (const entry of experience.blocks) {
    const rail = entry.kind === "entry" && entry.blocks.length === 1 ? entry.blocks[0] : undefined;
    if (rail?.kind !== "table" || rail.id !== entry.id + ".dateRail" || rail.position ||
        rail.bodyBoundary || rail.compactReadingBoundaries !== "one-twip" ||
        rail.rows.length !== 1 || rail.rows[0].cellDecorations || rail.rows[0].cellRowSpans) return;
    const [dates, body] = rail.rows[0].cells;
    if (dates?.length !== 1 || body?.length !== 3) return;
    const run = [dates[0], ...body];
    const matches: NonNullable<ReturnType<typeof match>>[] = [];
    for (const [i, p] of run.entries()) {
      if (p.kind !== "paragraph" || p.id !== entry.id + [".date", ".title", ".place", ".description"][i] ||
          !p.exactLineHeightPt || p.flowSurface || /[\r\n]/.test(p.runs[0]?.text ?? "")) return;
      const text = match(p), limit = [1,2,1,4][i];
      if (!text || text.f.lines < 1 || text.f.lines > limit) return;
      matches.push(text);
    }
    const title = matches[1], desc = matches[3];
    if (title.f.lines === 2 && desc.f.lines >= 3) mixed = true;
    if (title.f.lines === 1 && desc.f.lines === 3) ordinary++;
    rows.push({expected: title.expected, baseline: title.n.baseline, last: body[2] as Paragraph});
  }
  if (!mixed || ordinary < 4) return;
  const firstRailDeficit = rows[0].expected - rows[0].baseline;
  if (Math.abs(firstRailDeficit - practiceDeficit) > twips(.45)) return;
  const rowDeficits = rows.slice(0, -1).map((r, i) =>
    Math.round(rows[i + 1].expected - r.expected - (rows[i + 1].baseline - r.baseline)));
  if (Math.min(...rowDeficits) < twips(.42) || Math.max(...rowDeficits) > twips(.67) ||
      Math.max(...rowDeficits) - Math.min(...rowDeficits) > twips(.13)) return;
  const total = practiceDeficit + rowDeficits.reduce((a,b) => a+b,0);
  const foot = part.page.heightMm - part.page.margins.bottom;
  if (native.bottom + total > twips(foot - 4) || ink! > foot - 4.5) return;
  contactTable.afterMm = asMm(twips(contactTable.afterMm) + schoolDeficit);
  experience.heading.beforeMm = asMm(twips(experience.heading.beforeMm) + secondLead);
  for (const [i,r] of rows.slice(0,-1).entries()) r.last.afterMm = asMm(twips(r.last.afterMm) + rowDeficits[i]);
}

/** Edge keeps native contact lines and the first two sections in separate
 * editable blocks. Transfer only existing space around the contact table,
 * following the measured author baselines without moving the practice story. */
export function projectEdgeOpeningContactBalance(part: DocumentPart, flow: Flow) {
  const proof=flow.measuredBaselinesByPage?.[0], ink=flow.pageInkBottomMm?.[0];
  if (part.id!=="cv" || part.layout.mode!=="classic" || flow.pages!==2 ||
      flow.freeReference || flow.measuredBaselinesByPage?.length!==2 ||
      ink==null || !Number.isFinite(ink) || ink<220 || ink>242 || !proof?.length) return;
  const take=part.blocks.findIndex(b=>b.kind==="page-break");
  if(take<4 || part.blocks[take].id!=="cv.classic.page.2" ||
     part.blocks.slice(take+1).some(b=>b.kind==="page-break")) return;
  const head=part.blocks.slice(0,take), [title,name,c,s,j]=head;
  if(head.length!==5 || title.kind!=="paragraph" || title.id!=="cv.documentTitle" ||
     name.kind!=="paragraph" || name.id!=="cv.person.name" ||
     twips(name.afterMm)<138 || twips(name.afterMm)>145 ||
     c.kind!=="section" || c.id!=="cv.section.person" || c.blocks.length!==1 ||
     s.kind!=="section" || s.id!=="cv.section.schule" || !s.heading || s.blocks.length!==1 ||
     j.kind!=="section" || j.id!=="cv.section.erfahrung" || !j.heading || j.blocks.length<7 || j.blocks.length>9 ||
     twips(s.heading.beforeMm)!==0 || twips(j.heading.beforeMm)!==90 ||
     [s,j].some(block=>block.contentIndentMm || block.width!=="full")) return;
  const table=c.blocks[0];
  if (table.kind!=="table" || table.id!=="cv.person.contact" || table.position ||
      table.bodyBoundary || table.rows.length!==3 || table.widths.length!==2 ||
      table.rows.some(r=>r.cells.length!==2 || r.cells.some(cell=>cell.length!==1))) return;
  const ids=["cv.person.address","cv.person.place","cv.person.phone","cv.person.email","cv.person.geburtsdatum"];
  const m=new Map(proof.map(f=>[f.id,f]));
  const sample=ids.map(id=>m.get(id));
  if(m.size!==proof.length || sample.some(f=>!f || f.lines!==1 || !Number.isFinite(f.baselinePt))) return;
  const shadow={...part,blocks:head}, initial=measureNativeFlow(shadow,m);
  if(!initial) return;
  const read=(id:string)=>{
    const word=initial.fields.get(id), web=m.get(id);
    return word&&web&&Number.isFinite(web.baselinePt) ? web.baselinePt*20-word.baseline : NaN;
  };
  const [a,b,d,f,g]=ids.map(read);
  if([a,b,d,f,g].some(v=>!Number.isFinite(v)) ||
      [a,b].some(v=>v < -24 || v > -16) || [d,f].some(v=>v < -45 || v > -33) || g < -80 || g > -65 ||
      read(s.heading.id) < 12 || read(s.heading.id) > 25 ||
      Math.abs(read(j.heading.id))>5) return;
  const original=[name.afterMm,s.heading.beforeMm,j.heading.beforeMm];
  name.afterMm=asMm(twips(name.afterMm)-20);
  s.heading.beforeMm=asMm(30);
  j.heading.beforeMm=asMm(80);
  const next=measureNativeFlow(shadow,m);
  const unchanged=next && Math.abs(next.bottom-initial.bottom)<=1 &&
    [...initial.fields].every(([id,field])=>{
      const lift=next.fields.get(id);
      const block=field.lineTop;
      const schoolStart=initial.fields.get(s.heading!.id)!.lineTop;
      const jobsStart=initial.fields.get(j.heading!.id)!.lineTop;
      const expected=id.startsWith("cv.person.")&&id!=="cv.person.name"?-20:
         block>=schoolStart&&block<jobsStart?10:0;
      return lift && Math.abs(lift.baseline-field.baseline-expected)<=1;
    });
  if(!unchanged) [name.afterMm,s.heading.beforeMm,j.heading.beforeMm]=original;
}
