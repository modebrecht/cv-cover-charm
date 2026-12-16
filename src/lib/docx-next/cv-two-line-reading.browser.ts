import type { CvNaturalWrapLine } from "../cv-natural-wrap-plan";
import type { CvTwoLineReadingTrack } from "../cv-layout-plan";
import { cvPinnedBoldWordAdvance } from "./cv-bold-advance";
import { cvRegularNativeAdvance } from "./cv-regular-advance";
import { CV_WORD_MEASUREMENT_FACES } from "./cv-date-advance.browser";

export function measureCvTwoLineReading(
  node: HTMLElement, widthMm: number, canvas: CanvasRenderingContext2D,
  includeNativeBoundaries = false,
): CvTwoLineReadingTrack | undefined {
  if (node.childNodes.length !== 1 || node.firstChild?.nodeType !== Node.TEXT_NODE) return;
  const plain = node.firstChild as Text;
  const text = plain.data.trim();
  if (text.length < 44 || text.length > 150 || /[\r\n\t\u00a0\u00ad]/u.test(text)) return;
  const words = [...plain.data.matchAll(/\S+/gu)];
  const range = document.createRange();
  const rows: { y: number; words: string[] }[] = [];
  for (const word of words) {
    range.setStart(plain, word.index);
    range.setEnd(plain, word.index + word[0].length);
    const bounds = [...range.getClientRects()].filter((r) => r.width > 0);
    if (bounds.length !== 1) return; // Do not freeze an authored intraword split.
    let row = rows.at(-1);
    if (!row || Math.abs(bounds[0].top - row.y) > 0.5) {
      row = { y: bounds[0].top, words: [] };
      rows.push(row);
    }
    row.words.push(word[0]);
  }
  if (rows.length !== 2 || rows.some((r) => r.words.length < 2) ||
      rows.flatMap((r) => r.words).join(" ") !== text) return;
  const first = rows[0].words.join(" "), second = rows[1].words.join(" ");
  const measure = (value: string, family: string) => {
    canvas.font = `400 48pt ${family}`;
    return canvas.measureText(value).width / 64;
  };
  const nativeBoundaries = includeNativeBoundaries
    ? CV_WORD_MEASUREMENT_FACES.map((face) => {
        const tokens = rows.flatMap((r) => r.words);
        return {
          wholePerPt: measure(text, face),
          options: tokens.slice(0, -1).map((_, i) => ({
            leftPerPt: measure(tokens.slice(0, i + 1).join(" "), face),
            rightPerPt: measure(tokens.slice(i + 1).join(" "), face),
          })),
        };
      })
    : undefined;
  const pinned = includeNativeBoundaries &&
    (import.meta.env.VITE_CV_FLOW_RIGHT_SIDEBAR_PROSE_LAB === "1" ||
     import.meta.env.VITE_CV_FLOW_BRIEF_MASONRY_PROSE_LAB === "1")
    ? [text,first,second,first + " " + rows[1].words[0]]
      .map((value) => cvRegularNativeAdvance(value,10)?.map((v)=>v.full))
    : undefined;
  const pinnedRegular = pinned?.every(Boolean) ? {
    wholePerPt:pinned![0]!,
    longestLinePerPt:Math.max(...pinned![1]!,...pinned![2]!),
    firstOverflowPerPt:Math.min(...pinned![3]!),
  } : undefined;
  return {
    text, widthMm,
    ...(nativeBoundaries ? { nativeBoundaries } : {}),
    ...(pinnedRegular ? { pinnedRegular } : {}),
    longestAuthoredLinePerPt: Math.max(...CV_WORD_MEASUREMENT_FACES.flatMap((face) =>
      [measure(first, face), measure(second, face)])),
    firstLineWithNextWordPerPt: Math.min(...CV_WORD_MEASUREMENT_FACES.map((face) =>
      measure(first + " " + rows[1].words[0], face))),
  };
}

export type CvMultilineReadingTrack = {
  text: string;
  widthPt: number;
  lines: number;
  longestInkPt: number;
  longestLinePerPt: number;
  firstWordOverflowPerPt: number;
  /** Spacing is applied to editable glyphs rather than freezing the page's breaks. */
  fittedLines?: { count: number; faceWidths: number[];
    withNext?: { count: number; faceWidths: number[] } }[];
};

/** Capture complete visible prose without freezing its word breaks in Word. */
export function measureCvMultilineReading(
  node: HTMLElement,
  sheetWidthPx: number,
  canvas: CanvasRenderingContext2D,
): CvMultilineReadingTrack | undefined {
  if (node.childNodes.length !== 1 || node.firstChild?.nodeType !== Node.TEXT_NODE ||
    !Number.isFinite(sheetWidthPx) || sheetWidthPx <= 0) return;
  const plain = node.firstChild as Text;
  const text = plain.data.trim();
  if (text.length < 170 || text.length > 420 || /[\r\n\t\u00a0\u00ad]/u.test(text)) return;
  const range = document.createRange();
  const rows: { y: number; words: string[]; left: number; right: number }[] = [];
  for (const word of plain.data.matchAll(/\S+/gu)) {
    range.setStart(plain, word.index);
    range.setEnd(plain, word.index + word[0].length);
    const bounds = [...range.getClientRects()].filter((r) => r.width > 0);
    if (bounds.length !== 1) return;
    const { top, left, right } = bounds[0];
    let row = rows.at(-1);
    if (!row || Math.abs(top - row.y) > 0.5) {
      row = { y: top, words: [], left, right };
      rows.push(row);
    }
    row.words.push(word[0]);
    row.right = right;
  }
  if (rows.length < 3 || rows.length > 5 || rows.some((r) => r.words.length < 2) ||
    rows.flatMap((r) => r.words).join(" ") !== text) return;
  const factor = 210 * 72 / (25.4 * sheetWidthPx);
  const measure = (value: string, family: string) => {
    canvas.font = `400 48pt ${family}`;
    return canvas.measureText(value).width / 64;
  };
  const lines = rows.map((r) => r.words.join(" "));
  // Browser canvas may resolve both family stacks to the same installed
  // face. Use known native font advances, not a second browser fallback.
  const fittedLines = import.meta.env.VITE_CV_FLOW_MULTILINE_WRAP_BALANCE_LAB === "1" ?
    lines.map((line,index) => {
      const next = rows[index+1]?.words[0];
      const withNext = next ? line + " " + next : undefined;
      const measured = cvRegularNativeAdvance(line,10);
      const nextMeasured = withNext ? cvRegularNativeAdvance(withNext,10) : undefined;
      if (!measured || (withNext && !nextMeasured)) return;
      return {
        count: Array.from(line).length,
        faceWidths: measured.map((v)=>v.full),
        ...(withNext ? { withNext: {
          count: Array.from(withNext).length,
          faceWidths: nextMeasured!.map((v)=>v.full),
        } } : {}),
      };
    }) : undefined;
  return {
    ...(fittedLines?.every((line) => line !== undefined) ? { fittedLines } : {}),
    text,
    lines: rows.length,
    widthPt: node.getBoundingClientRect().width * factor,
    longestInkPt: Math.max(...rows.map((r) => (r.right - r.left) * factor)),
    longestLinePerPt: Math.max(...lines.flatMap((line) =>
      CV_WORD_MEASUREMENT_FACES.map((font) => measure(line, font)),
    )),
    firstWordOverflowPerPt: Math.min(...lines.slice(0, -1).flatMap((line, index) =>
      CV_WORD_MEASUREMENT_FACES.map((font) => measure(line + " " + rows[index + 1].words[0], font)),
    )),
  };
}

export type CvAuthoredNaturalWrap = {
  text: string;
  sharedTrackingPt?: number;
  sourceLanePt: number;
  wordsPerLine: number[];
  lines: CvNaturalWrapLine[];
};

/** One visible CSS paragraph owns the natural lines, encoded as metrics and
 * word counts rather than materialized line breaks in the DOCX. */
export function measureCvAuthoredNaturalWrap(
  node: HTMLElement, sheetWidthPx: number, bold = false,
): CvAuthoredNaturalWrap | undefined {
  if (node.childNodes.length !== 1 || node.firstChild?.nodeType !== Node.TEXT_NODE ||
      !Number.isFinite(sheetWidthPx) || sheetWidthPx <= 0) return;
  const plain = node.firstChild as Text, text = plain.data.trim();
  if (text.length < 44 || text.length > 410 || /[\r\n\t\u00a0\u00ad]| {2,}/u.test(text)) return;
  const factor = 210 * 72 / (25.4 * sheetWidthPx);
  const sourceLanePt = node.getBoundingClientRect().width * factor;
  if (sourceLanePt < 84 || sourceLanePt > 460) return;
  const range = document.createRange();
  const rows: { top: number; left: number; right: number; words: string[] }[] = [];
  for (const word of plain.data.matchAll(/\S+/gu)) {
    range.setStart(plain, word.index);
    range.setEnd(plain, word.index + word[0].length);
    const boxes = [...range.getClientRects()].filter((rect) => rect.width > 0);
    if (boxes.length !== 1) return;
    const box = boxes[0];
    let row = rows.at(-1);
    if (!row || Math.abs(row.top - box.top) > 0.5) {
      row = { top: box.top, left: box.left, right: box.right, words: [] };
      rows.push(row);
    }
    row.right = box.right;
    row.words.push(word[0]);
  }
  if (rows.length < 2 || rows.length > 5 ||
      rows.some((row) => row.words.length < 2) ||
      rows.flatMap((row) => row.words).join(" ") !== text) return;
  const advance = (value: string) => {
    const a = bold ? cvPinnedBoldWordAdvance(value,1) : cvRegularNativeAdvance(value, 10);
    return a?.length === 2 ? [a[0].full, a[1].full] as const : undefined;
  };
  const lines: CvNaturalWrapLine[] = [];
  for (const [i,row] of rows.entries()) {
    const value = row.words.join(" "), fit = advance(value);
    const next = rows[i+1]?.words[0];
    const join = next ? value + " " + next : undefined;
    const forbidden = join ? advance(join) : undefined;
    if (!fit || join && !forbidden) return;
    lines.push({
      graphemes: Array.from(value).length,
      authoredAdvancePt: factor * (row.right-row.left),
      nativeAdvancePerPt: fit,
      ...(join && forbidden ? {
        withNext: { graphemes: Array.from(join).length, nativeAdvancePerPt: forbidden },
      } : {}),
    });
  }
  return { text, sourceLanePt, wordsPerLine: rows.map((row) => row.words.length), lines };
}
