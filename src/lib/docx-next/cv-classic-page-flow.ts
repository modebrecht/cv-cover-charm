import { applyCvReadingGeometry, fitMeasuredSingleLinePractice, fitMeasuredTwoLinePractice } from "./cv-layout-projection";
import { applyCvDatedCompactPitch, CV_COMPACT_DESCRIPTION_TRIM_MM } from "./cv-dated-compact-pitch";
import { applyCvDatedOpeningRhythm } from "./cv-dated-dense-opening";
import { applyCvDatedContinuationPitch } from "./cv-dated-continuation-pitch";
import { fitMeasuredCvDateRail } from "./cv-dated-row-gaps";
import { applyMeasuredCvDatedRowFootprints } from "./cv-dated-row-footprint";
import { applyMeasuredCvDatedRubricLead } from "./cv-dated-rubric-lead";
import { DocxDownloadError } from "./download-error";
import type { InteriorTextMetrics } from "./interior-metrics";
import { walkBlocks, type DocBlock, type DocumentPart } from "./model";

type PageFlow = NonNullable<InteriorTextMetrics["cvPageFlow"]>;

/** Reproduce the reading order of the preview with editable rows and native
 * page breaks. If a Word row has no unambiguous Web owner, keep native flow
 * rather than moving it to an arbitrary page or dropping its content. */
export function composeMeasuredClassicCvPages(part: DocumentPart, flow: PageFlow) {
  const owner = (id: string) => {
    const field = flow.fields[id];
    if (!field) return [];
    if (field.page) return [field.page];
    return field.fragments?.length ? field.fragments.map((fragment) => fragment.page) : [0];
  };
  const memo = new WeakMap<DocBlock, number[]>();
  const lower = (block: DocBlock): number[] => {
    const cached = memo.get(block);
    if (cached) return cached;
    const membership = [
      ...new Set(
        walkBlocks([block])
          .filter((node) => node.kind === "paragraph")
          .flatMap((p) => [p.id, ...p.runs.flatMap((r) => (r.fieldId ? [r.fieldId] : []))])
          .flatMap(owner),
      ),
    ].sort((a, b) => a - b);
    memo.set(block, membership);
    return membership;
  };
  const buckets: DocBlock[][] = Array.from({ length: flow.pages }, () => []);
  let good = true;
  const normalText = (text: string) => text.replace(/[\s\u00ad\u200b]+/g, "");
  const splitMetrics: PageFlow["fields"] = {};
  const addMetric = (block: DocBlock, id: string, page: number) => {
    if (block.kind !== "paragraph" || block.runs.length !== 1) return;
    const metric = flow.fields[block.id];
    if (!metric?.fragments || !metric.fragments.length) return;
    const { fragments } = metric;
    const raw = block.runs[0].text;
    const rawChars = [...raw];
    const offsets: number[] = [];
    let offset = 0;
    for (const char of rawChars) {
      if (normalText(char)) offsets.push(offset);
      offset += char.length;
    }
    offsets.push(raw.length);
    if (normalText(raw) !== fragments.map((fragment) => normalText(fragment.text)).join("")) {
      return;
    }
    let start = 0;
    for (const fragment of fragments) {
      const end = start + [...normalText(fragment.text)].length;
      if (fragment.page === page) {
        splitMetrics[id] = fragment;
        return raw.slice(offsets[start], offsets[end]).trim();
      }
      start = end;
    }
  };
  function sliceBlocks(blocks: DocBlock[], page: number, first: number): DocBlock[] {
    return blocks.flatMap((block) => {
      const split = sliceBlock(block, page, first);
      return split ? [split] : [];
    });
  }
  function sliceBlock(block: DocBlock, page: number, fallback: number): DocBlock | undefined {
    const membership = lower(block);
    if (membership.includes(0)) good = false;
    if (!membership.length && page !== fallback) return;
    if (membership.length && !membership.includes(page)) return;
    const first = membership[0] ?? fallback;
    if (membership.length <= 1)
      return block.kind === "section" || block.kind === "group"
        ? { ...block, startPage: 1 }
        : block;
    const id = first === page ? block.id : `${block.id}.continuation.${page}`;
    if (block.kind === "paragraph") {
      const text = addMetric(block, id, page);
      if (text === undefined) {
        good = false;
        return;
      }
      return {
        ...block,
        id,
        runs: [{ ...block.runs[0], id: `${id}.run`, text }],
        ...(first === page ? {} : { beforeMm: 0 }),
        ...(membership.at(-1) === page ? {} : { afterMm: 0, keepNext: false }),
      };
    }
    if (block.kind === "entry" || block.kind === "group" || block.kind === "section") {
      const blocks = sliceBlocks(block.blocks, page, first);
      if (block.kind === "section") {
        const heading = block.heading ? sliceBlock(block.heading, page, first) : undefined;
        return {
          ...block,
          id,
          heading: heading?.kind === "paragraph" ? heading : undefined,
          startPage: 1,
          blocks,
        };
      }
      return block.kind === "group"
        ? { ...block, id, startPage: 1, blocks }
        : { ...block, id, blocks };
    }
    if (block.kind === "table" && !block.position && block.rows.every((row) => !row.cellRowSpans)) {
      const rows = block.rows.flatMap((row) => {
        const cells = row.cells.map((cell) => sliceBlocks(cell, page, first));
        return cells.some((cell) => cell.length) ? [{ ...row, cells }] : [];
      });
      if (!rows.length) return;
      return {
        ...block,
        id:
          first !== page && block.id.endsWith(".dateRail")
            ? block.id.replace(/\.dateRail$/, `.continuation.${page}.dateRail`)
            : id,
        rows,
      };
    }
    good = false;
  }
  for (const block of part.blocks) {
    const membership = lower(block);
    const fallback =
      block.kind === "section" || block.kind === "group" ? (block.startPage ?? 1) : 1;
    for (const page of membership.length ? membership : [fallback]) {
      const sliced = sliceBlock(block, page, fallback);
      if (!buckets[page - 1] || !sliced) good = false;
      else buckets[page - 1].push(sliced);
    }
  }
  if (flow.freeReference) {
    const { page, widthMm, heightMm, xMm, yMm } = flow.freeReference;
    const blocks = buckets[page - 1];
    const reference = blocks?.find((block) => block.id === "cv.section.referenzen");
    if (
      !good ||
      !buckets.every((bucket) => bucket.length) ||
      reference?.kind !== "section" ||
      page !== 2 ||
      xMm < 0 ||
      yMm < 0 ||
      xMm + widthMm > part.page.widthMm + 0.1 ||
      yMm + heightMm > part.page.heightMm + 0.1
    ) {
      throw new DocxDownloadError(
        "Die frei platzierten Referenzen passen nicht in den Word-Export.",
      );
    }
    blocks.splice(blocks.indexOf(reference), 1);
    // A real editable native table, anchored to the same physical sheet.
    // Emit it on that page before the body so it never attaches to the prior page.
    if (reference.heading) reference.heading.beforeMm = 0;
    blocks.unshift({
      kind: "table",
      id: "cv.positioned.references",
      widthMm,
      position: { xMm, yMm, leadingBoundary: "paragraph" },
      widths: [1],
      rows: [{ cells: [[reference]], keepTogether: true }],
      decoration: { borderColor: "FFFFFF", borderWidthMm: 0, paddingXMm: 0, paddingYMm: 0 },
    });
  }
  const measuredBreaks = flow.pages > 1 && good && buckets.every((bucket) => bucket.length);
  const firstPageTrim = measuredBreaks ? bufferedDatedOpeningTrim(part, flow, buckets[0]) : 1;
  if (measuredBreaks)
    part.blocks = buckets.flatMap((blocks, index) =>
      index
        ? [
            {
              kind: "page-break" as const,
              id: `cv.classic.page.${index + 1}`,
              pageBreakBefore: true,
            },
            ...blocks,
          ]
        : blocks,
    );

  applyMeasuredCvPageRhythm(part, flow, splitMetrics, firstPageTrim);
  if (measuredBreaks && flow.pages === 2 && !flow.freeReference) {
    if (firstPageTrim === 1 && flow.tightPages?.includes(1))
      applyCvDatedOpeningRhythm(part, buckets[0], flow.pageInkBottomMm?.[0], flow.datedOpeningRhythm);
    applyCvDatedContinuationPitch(
      part, buckets[1], flow.pageInkBottomMm?.[1], flow.datedContinuationPitch,
    );
  }
}

/** A fully measured, dense dated opening already has a proven explicit
 * continuation. Preserve most of its authored rhythm instead of subtracting
 * the full emergency allowance on every row. Leave a quarter as a native
 * renderer reserve and keep the established behavior for unproven flows. */
function bufferedDatedOpeningTrim(part: DocumentPart, flow: PageFlow, first: DocBlock[]): number {
  if (
    part.layout.mode !== "classic" ||
    flow.pages !== 2 ||
    !flow.tightPages?.includes(1) ||
    flow.freeReference ||
    part.page.heightMm !== 297 ||
    first.some((block) => block.kind === "image" || (block.kind === "table" && block.position))
  )
    return 1;
  const inkEnd = flow.pageInkBottomMm?.[0];
  if (inkEnd === undefined) return 1;
  const clearance = part.page.heightMm - part.page.margins.bottom - inkEnd;
  // Only the actual last text box on the authored A4 sheet qualifies. A
  // numerical overflow or a loose page is not a reviewed tight opening.
  if (!Number.isFinite(clearance) || clearance < 1 || clearance > 9) return 1;
  const school = first.find((block) => block.id === "cv.section.schule");
  const experience = first.find((block) => block.id === "cv.section.erfahrung");
  if (
    school?.kind !== "section" ||
    experience?.kind !== "section" ||
    school.width !== "full" ||
    experience.width !== "full" ||
    experience.blocks.length < 8 ||
    first.some(
      (block) =>
        block.kind === "section" &&
        !["cv.section.person", "cv.section.schule", "cv.section.erfahrung"].includes(block.id),
    )
  )
    return 1;
  const dated = [...school.blocks, ...experience.blocks];
  return dated.every(
    (entry) =>
      entry.kind === "entry" &&
      entry.blocks.length === 1 &&
      entry.blocks[0].kind === "table" &&
      entry.blocks[0].id.endsWith(".dateRail") &&
      entry.blocks[0].rows.length === 1 &&
      entry.blocks[0].rows[0].cells.length === 2 &&
      entry.blocks[0].rows[0].cells[1].some(
        (body) =>
          body.kind === "paragraph" &&
          body.id.endsWith(".description") &&
          flow.fields[body.id]?.page === 1 &&
          !!flow.fields[body.id].linePt &&
          !flow.fields[body.id].nativeHalfPointReserve,
      ),
  )
    ? 0.25
    : 1;
}

/** Use native line settings without altering a separately composed Sidebar page split. */
export function applyMeasuredCvPageRhythm(
  part: DocumentPart,
  flow: PageFlow,
  splitMetrics: PageFlow["fields"] = {},
  firstPageTrim = 1,
) {
  if (part.layout.mode === "classic" && flow.pages === 1 && !flow.tightPages?.includes(1))
    applyMeasuredCvDatedRubricLead(part.blocks, flow.datedRubricLeads);
  let compactReserveMm = 0;
  for (const block of walkBlocks(part.blocks)) {
    if (block.kind === "table" && !block.position) {
      if (
        part.layout.mode === "classic" &&
        block.id.startsWith("cv.entry.") &&
        block.id.endsWith(".dateRail")
      )
        block.compactReadingBoundaries = "one-twip";
      if (part.layout.mode === "classic" && block.id.endsWith(".dateRail")) {
        const dateId = block.id.slice(0, -9) + ".date";
        const dateMetric = splitMetrics[dateId] ?? flow.fields[dateId];
        if (dateMetric?.page) fitMeasuredCvDateRail(block, dateMetric.dateAdvance);
        const authored = dateMetric?.dateInk;
        const rail = block.rows.length === 1 && block.rows[0].cells[0]?.length === 1
          ? block.rows[0].cells[0][0] : undefined;
        if (dateMetric?.page && authored && /^[A-F0-9]{6}$/.test(authored.hex) &&
            rail?.kind === "paragraph" && rail.id === dateId && rail.runs.length === 1) {
          const run = rail.runs[0];
          // Leave explicitly styled native runs and all other dates untouched.
          // Copy only confirmed visible calendar ink, never the face or the spacing.
          if (run.text.trim() === authored.text && run.style.color === "111111")
            run.style = { ...run.style, color: authored.hex };
        }
      }
      // Word requires a paragraph after each language table. It is structure,
      // not another blank line between levels, so give it the minimum height.
      if (
        part.layout.mode === "classic" &&
        block.id.startsWith("cv.entry.") &&
        block.id.endsWith(".languageRow")
      ) {
        block.compactReadingBoundaries = "one-twip";
      }
    }
    if (block.kind !== "paragraph" || !block.runs.length) continue;
    const metric = splitMetrics[block.id] ?? flow.fields[block.id];
    if (
      metric?.horizontalScalePct &&
      block.runs.length === 1 &&
      block.runs[0].style.horizontalScalePct === undefined &&
      (block.runs[0].style.trackingPt ?? 0) === 0
    )
      block.runs[0].style = {
        ...block.runs[0].style,
        horizontalScalePct: metric.horizontalScalePct,
        ...(metric.nativeHalfPointReserve
          ? { sizePt: Math.max(8, block.runs[0].style.sizePt - 0.5) }
          : {}),
      };
    if (metric?.proseAdvancePerPt && metric.proseTrackWidthMm && block.runs.length === 1 &&
        block.runs[0].style.horizontalScalePct === undefined && !block.runs[0].style.trackingPt) {
      const run = block.runs[0];
      const sizePt = Math.round(run.style.sizePt * 2) / 2;
      const pct = Math.floor((metric.proseTrackWidthMm * 72/25.4 - .25) * 100 /
        (metric.proseAdvancePerPt * sizePt));
      if (pct >= 90 && pct < 100) run.style = {...run.style, horizontalScalePct:pct};
    }
    const tight = flow.tightPages?.includes(metric?.page ?? 0);
    const trim = metric?.page === 1 ? firstPageTrim : 1;
    // Some headings have no native paragraph-before spacing; the Web lead
    // is carried by the preceding flow row instead. Restore part of the
    // established reserve after clamping so that lead is not lost entirely.
    const withReserve = (value: number, reserve: number) =>
      Math.max(0, value - reserve) + reserve * (1 - trim);
    if (tight && block.id.startsWith("cv.section.") && block.id.endsWith(".heading")) {
      const previous = block.beforeMm;
      block.beforeMm = withReserve(previous, 1.75);
      compactReserveMm += Math.max(0, previous - block.beforeMm);
    }
    if (tight && block.id.startsWith("cv.entry.")) {
      if (
        block.id.endsWith(".description") ||
        (part.layout.mode === "sidebar" && block.role === "body")
      ) {
        const previous = block.afterMm;
        block.afterMm = withReserve(previous, CV_COMPACT_DESCRIPTION_TRIM_MM);
        compactReserveMm += Math.max(0, previous - block.afterMm);
      }
      if (/^cv\.entry\.(hobbys|staerken):/.test(block.id))
        block.afterMm = Math.max(0, block.afterMm - 0.24);
    }
    if (flow.tightPages?.includes(1) && block.id === "cv.person.name")
      block.afterMm = Math.max(0, block.afterMm - 2) + 2 * (1 - firstPageTrim);

    if (block.flowSurface) continue;
    const linePt = metric?.linePt;
    const nativeSizePt = Math.max(...block.runs.map((r) => Math.round(r.style.sizePt * 2) / 2));
    // The measured line can be fractionally shorter than Word's rounded font
    // size. Round it up instead of switching to a larger, variable line box.
    if (!linePt || linePt < nativeSizePt - 0.25) continue;
    block.exactLineHeightPt = Math.max(linePt, nativeSizePt);
  }
  if (part.layout.mode === "classic" && flow.pages === 1)
    applyMeasuredCvDatedRowFootprints(
      part, flow.datedRowFootprints, flow.tightPages?.includes(1) ? compactReserveMm : undefined,
    );
  if (flow.pages === 1 && !flow.tightPages?.includes(1))
    applyCvReadingGeometry(part, flow.readingGeometry);
  if (flow.pages === 1 && !flow.tightPages?.includes(1))
    fitMeasuredTwoLinePractice(part, flow.twoLinePractice);
  if (part.layout.mode === "classic" && flow.pages === 1)
    fitMeasuredSingleLinePractice(part, flow.singleLinePractice);
  if (flow.pages === 1 && flow.tightPages?.includes(1))
    applyCvDatedCompactPitch(part, flow.pageInkBottomMm?.[0], flow.datedCompactPitch, compactReserveMm);
}
