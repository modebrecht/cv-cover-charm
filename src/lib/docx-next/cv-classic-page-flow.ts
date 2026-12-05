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
    if (
      block.kind === "table" &&
      block.id.startsWith("cv.entry.") &&
      block.id.endsWith(".dateRail") &&
      !block.position
    )
      block.compactReadingBoundaries = "one-twip";
    if (block.kind !== "paragraph" || block.flowSurface || !block.runs.length) continue;
    const metric = flow.fields[block.id];
    if (
      metric?.horizontalScalePct &&
      block.runs.length === 1 &&
      block.runs[0].style.horizontalScalePct === undefined &&
      block.runs[0].style.trackingPt == null
    )
      block.runs[0].style = {
        ...block.runs[0].style,
        horizontalScalePct: metric.horizontalScalePct,
      };
    const linePt = metric?.linePt;
    if (!linePt || linePt < Math.max(...block.runs.map((r) => r.style.sizePt))) continue;
    block.exactLineHeightPt = linePt;
  }
}
