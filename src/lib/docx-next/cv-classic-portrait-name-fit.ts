import { cvPinnedBoldWordAdvance } from "./cv-bold-advance";
import type { InteriorTextMetrics } from "./interior-metrics";
import { walkBlocks, type DocumentPart } from "./model";

/** Match a single measured name line within the actual, editable portrait lane.
 * The font and portrait stay native. Prefer a small type adjustment to a second
 * name line and a resulting spill page on the fallback font. */
export function fitClassicRightPortraitName(
  cv: DocumentPart,
  flow: InteriorTextMetrics["cvPageFlow"],
) {
  if (cv.id !== "cv" || cv.layout.mode !== "classic" || flow?.pages !== 2) return;
  const id = "cv.person.name";
  const proof = flow.measuredBaselinesByPage?.[0]?.find((field) => field.id === id);
  if (proof?.lines !== 1) return;
  const cut = cv.blocks.findIndex((block) => block.kind === "page-break");
  if (cut < 0) return;
  const opening = walkBlocks(cv.blocks.slice(0, cut));
  const name = opening.find((block) => block.id === id);
  const photo = opening.find((block) => block.id === "cv.person.photo");
  if (name?.kind !== "paragraph" || name.role !== "heading" || name.align !== "left" ||
      name.rightIndentMm || name.fieldControls || !name.runs.length ||
      photo?.kind !== "image" || photo.wrapMode === "none") return;
  const photoLeft = photo.placement === "free" && photo.coordinateOrigin === "page"
    ? photo.xMm
    : photo.placement === "right"
      ? cv.page.widthMm - cv.page.margins.right - photo.widthMm - (photo.rightInsetMm ?? 0)
      : NaN;
  const text = name.runs.map((run) => run.text).join("");
  const size = name.runs[0].style.sizePt;
  const tracking = name.runs[0].style.trackingPt ?? 0;
  if (text.trim() !== proof.text.trim() || size < 24 || size > 34 || tracking > 0 || tracking < -1.2 ||
      name.runs.some(({ style }) => style.sizePt !== size ||
        !style.bold || style.italic || (style.trackingPt ?? 0) !== tracking ||
        style.horizontalScalePct)) return;
  const widths = cvPinnedBoldWordAdvance(text);
  const trackingPt = Math.round(tracking * 20) / 20 * (Array.from(text).length - 1);
  const lanePt = (photoLeft - cv.page.margins.left - (name.indentMm ?? 0) -
    photo.gapMm - (photo.frame?.borderWidthMm ?? 0) - 1) * 72 / 25.4;
  const advance = widths ? Math.max(...widths.map((width) => width.full)) : NaN;
  if (!Number.isFinite(lanePt) || !Number.isFinite(advance) || advance * size + trackingPt <= lanePt) return;
  const fittedSize = Math.floor(2 * (lanePt - trackingPt) / advance) / 2;
  if (fittedSize < Math.max(21, size * 0.83)) return;
  for (const run of name.runs) run.style = { ...run.style, sizePt: fittedSize };
}
