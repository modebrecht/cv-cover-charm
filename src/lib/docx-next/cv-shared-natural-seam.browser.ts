import type { CvAuthoredSeamSample } from "../cv-shared-natural-seam";
import { measureCvAuthoredNaturalWrap } from "./cv-two-line-reading.browser";

const TRACKING_PT = [-0.035, -0.065, -0.095, -0.12] as const;
const TYPE_PROPERTIES = [
  "font-family", "font-size", "font-weight", "font-style", "font-kerning",
  "font-stretch", "font-variant", "font-feature-settings", "font-variation-settings",
  "font-optical-sizing", "line-height", "white-space", "word-spacing",
  "overflow-wrap", "word-break", "hyphens", "text-rendering", "text-align",
  "text-transform", "text-indent", "direction", "writing-mode",
] as const;

export type CvMeasuredNaturalSeams = {
  sourcePt: number;
  current: CvAuthoredSeamSample;
  alternatives: CvAuthoredSeamSample[];
};

/**
 * Measure alternative normal wraps without changing the sheet, adding breaks,
 * or sending the paragraph outside the document. The isolated block must first
 * reproduce the real paragraph at stock spacing, including its block height.
 */
export function measureCvSharedNaturalSeams(
  node: HTMLElement, sheetWidthPx: number,
): CvMeasuredNaturalSeams | undefined {
  const doc = node.ownerDocument;
  const view = doc.defaultView;
  if (!view || !doc.body || !node.isConnected || doc.fonts?.status === "loading" ||
      node.textContent.trim() !== node.textContent ||
      node.textContent.length < 100 || node.textContent.length > 410) return;
  const css = view.getComputedStyle(node);
  const width = Number.parseFloat(css.width);
  if (!Number.isFinite(width) || width < 110 || css.display !== "block" ||
      css.fontWeight !== "400" || css.fontStyle !== "normal" ||
      css.direction !== "ltr" || css.writingMode !== "horizontal-tb" ||
      !["0px", "normal"].includes(css.letterSpacing) ||
      css.textTransform !== "none" || css.textIndent !== "0px" ||
      css.transform !== "none" || css.columnCount !== "auto" ||
      ["top", "right", "bottom", "left"].some((side) =>
        css.getPropertyValue(`padding-${side}`) !== "0px" ||
        css.getPropertyValue(`border-${side}-width`) !== "0px")) return;

  const current = measureCvAuthoredNaturalWrap(node, sheetWidthPx);
  if (!current || current.lines.length < 3) return;
  const box = node.getBoundingClientRect();
  const scale = box.width / width;
  if (!Number.isFinite(scale) || scale <= 0) return;

  const host = doc.createElement("div");
  host.setAttribute("aria-hidden", "true");
  host.inert = true;
  host.style.cssText =
    "all:initial;position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;" +
    "overflow:hidden;contain:strict;pointer-events:none";
  const probe = doc.createElement("div");
  probe.style.cssText = "all:initial;display:block;box-sizing:content-box;";
  probe.style.width = css.width;
  for (const name of TYPE_PROPERTIES) probe.style.setProperty(name, css.getPropertyValue(name));
  const lang = node.closest("[lang]")?.getAttribute("lang");
  if (lang) probe.lang = lang;
  probe.textContent = current.text;
  host.append(probe);
  doc.body.append(host);

  try {
    const localSheetWidth = sheetWidthPx / scale;
    const stock = measureCvAuthoredNaturalWrap(probe, localSheetWidth);
    const height = probe.getBoundingClientRect().height;
    if (!stock || Math.abs(height - box.height / scale) > .2 ||
        stock.wordsPerLine.length !== current.wordsPerLine.length ||
        stock.wordsPerLine.some((n, i) => n !== current.wordsPerLine[i]) ||
        stock.lines.some((line, i) =>
          Math.abs(line.authoredAdvancePt - current.lines[i].authoredAdvancePt) > .4)) return;

    const alternatives: CvAuthoredSeamSample[] = [];
    const seen = new Set([current.wordsPerLine.join(",")]);
    for (const trackingPt of TRACKING_PT) {
      probe.style.letterSpacing = `${trackingPt}pt`;
      if (Math.abs(probe.getBoundingClientRect().height - height) > .05) continue;
      const v = measureCvAuthoredNaturalWrap(probe, localSheetWidth);
      if (!v || v.lines.length !== current.lines.length) continue;
      const key = v.wordsPerLine.join(",");
      if (seen.has(key)) continue;
      seen.add(key);
      alternatives.push({ trackingPt, ...v });
    }
    return { sourcePt: current.sourceLanePt, current: { trackingPt: 0, ...current }, alternatives };
  } finally {
    host.remove();
  }
}
