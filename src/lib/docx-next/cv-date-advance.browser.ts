export const CV_WORD_MEASUREMENT_FACES = [
  '"Trebuchet MS", "Noto Sans", Arial, sans-serif',
  '"Noto Sans", Arial, sans-serif',
] as const;

export type CvDateAdvance = { text: string; advancePerPt: number; boldAdvancePerPt?: number };

/** Only fit an authored one-line date. Leave intentionally wrapped dates to native flow. */
export function measureSingleLineCvDate(
  node: HTMLElement,
  canvas: CanvasRenderingContext2D,
): CvDateAdvance | undefined {
  const id = node.dataset.dossierFieldId ?? "";
  const text = node.textContent?.trim() ?? "";
  if (
    !/^cv\.entry\.(schule|erfahrung|custom:).+\.date$/.test(id) ||
    !text ||
    text.length > 120 ||
    node.children.length ||
    /[\r\n]/.test(text)
  )
    return;
  const range = document.createRange();
  range.selectNodeContents(node);
  const rows = new Set(
    [...range.getClientRects()].filter((r) => r.width > 0).map((r) => Math.round(r.top * 2)),
  );
  if (rows.size !== 1) return;
  const advance = (weight: "normal" | "bold") =>
    Math.max(
      ...CV_WORD_MEASUREMENT_FACES.flatMap((font) =>
        ["normal", "italic"].map((style) => {
          canvas.font = `${style} ${weight} 48pt ${font}`;
          return (canvas.measureText(text).width * 0.75) / 48;
        }),
      ),
    );
  const advancePerPt = advance("normal");
  const boldAdvancePerPt = advance("bold");
  if ([advancePerPt, boldAdvancePerPt].every((v) => Number.isFinite(v) && v > 0))
    return { text, advancePerPt, boldAdvancePerPt };
}
