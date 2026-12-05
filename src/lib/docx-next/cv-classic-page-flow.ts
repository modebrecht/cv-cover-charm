import { DocxDownloadError } from "./download-error";
import type { InteriorTextMetrics } from "./interior-metrics";
import { walkBlocks, type DocBlock, type DocumentPart } from "./model";

type PageFlow = NonNullable<InteriorTextMetrics["cvPageFlow"]>;

/** Reproduce the reading order of the preview with editable rows and native
 * page breaks. If a Word row has no unambiguous Web owner, keep native flow
 * rather than moving it to an arbitrary page or dropping its content. */
export function composeMeasuredClassicCvPages(part: DocumentPart, flow: PageFlow) {
  const lower = (block: DocBlock): number[] => [
    ...new Set(
      walkBlocks([block])
        .filter((b) => b.kind === "paragraph")
        .flatMap((p) => {
          const ids = [p.id, ...p.runs.flatMap((r) => (r.fieldId ? [r.fieldId] : []))];
          return ids.flatMap((id) => (flow.fields[id] ? [flow.fields[id].page] : []));
        }),
    ),
  ];
  const buckets: DocBlock[][] = Array.from({ length: flow.pages }, () => []);
  let good = true;
  const add = (page: number, block: DocBlock) => {
    if (buckets[page - 1]) buckets[page - 1].push(block);
    else good = false;
  };
  for (const block of part.blocks) {
    const membership = lower(block);
    if (block.kind === "section" && block.width === "full" && membership.length > 1) {
      let previous = 0;
      let current: typeof block | undefined;
      for (const child of block.blocks) {
        const pages = lower(child);
        if (pages.length > 1) {
          good = false;
          break;
        }
        const page = pages[0] ?? (previous || membership[0]);
        if (page < previous) {
          good = false;
          break;
        }
        if (page !== previous || !current) {
          current = {
            ...block,
            id: previous ? `${block.id}.continuation.${page}` : block.id,
            heading: previous ? undefined : block.heading,
            startPage: 1,
            blocks: [],
          };
          if (
            !previous &&
            block.heading &&
            flow.fields[block.heading.id]?.page !== undefined &&
            flow.fields[block.heading.id].page !== page
          )
            good = false;
          add(page, current);
        }
        current.blocks.push(child);
        previous = page;
      }
    } else if (membership.length <= 1) {
      const fallback =
        block.kind === "section" || block.kind === "group" ? (block.startPage ?? 1) : 1;
      const next =
        block.kind === "section" || block.kind === "group"
          ? { ...block, startPage: 1 as const }
          : block;
      add(membership[0] ?? fallback, next);
    } else {
      good = false;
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
  if (flow.pages > 1 && good && buckets.every((b) => b.length))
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

  for (const block of walkBlocks(part.blocks)) {
    if (block.kind === "table" && !block.position) {
      if (block.id.startsWith("cv.entry.") && block.id.endsWith(".dateRail"))
        block.compactReadingBoundaries = "one-twip";
      // Word requires a paragraph after each language table. It is structure,
      // not another blank line between levels, so give it the minimum height.
      if (block.id.startsWith("cv.entry.") && block.id.endsWith(".languageRow")) {
        block.compactReadingBoundaries = "one-twip";
      }
    }
    if (block.kind !== "paragraph" || block.flowSurface || !block.runs.length) continue;
    const metric = flow.fields[block.id];
    if (
      metric?.horizontalScalePct &&
      block.runs.length === 1 &&
      block.runs[0].style.horizontalScalePct === undefined &&
      (block.runs[0].style.trackingPt ?? 0) === 0
    )
      block.runs[0].style = {
        ...block.runs[0].style,
        horizontalScalePct: metric.horizontalScalePct,
      };
    const tight = flow.tightPages?.includes(metric?.page ?? 0);
    if (tight && block.id.startsWith("cv.section.") && block.id.endsWith(".heading"))
      block.beforeMm = Math.max(0, block.beforeMm - 1.2);
    if (tight && block.id.endsWith(".description") && block.id.startsWith("cv.entry."))
      block.afterMm = Math.max(0, block.afterMm - 0.35);
    if (flow.tightPages?.includes(1) && block.id === "cv.person.name")
      block.afterMm = Math.max(0, block.afterMm - 2);

    const linePt = metric?.linePt;
    const nativeSizePt = Math.max(...block.runs.map((r) => Math.round(r.style.sizePt * 2) / 2));
    // The measured line can be fractionally shorter than Word's rounded font
    // size. Round it up instead of switching to a larger, variable line box.
    if (!linePt || linePt < nativeSizePt - 0.25) continue;
    block.exactLineHeightPt = Math.max(linePt, nativeSizePt);
  }
}
