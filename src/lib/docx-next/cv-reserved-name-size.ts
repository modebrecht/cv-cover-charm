import type { DocumentPart } from "./model";
import { twips } from "./xml";

export type CvReservedNameProof = { text: string; sizePt: number; widthPt: number; advancePerPt: number[] };

/** Restore the authored oversized name without moving the existing contact block.
 * Its native line reserves enough height but the stock DOCX ink is only 24 pt. */
export function projectReservedNameSize(part: DocumentPart, proof: CvReservedNameProof | undefined, fitWideName = false) {
  if (!proof || part.id !== "cv" || part.layout.mode !== "classic" ||
    ![proof.sizePt, proof.widthPt].every(Number.isFinite) ||
    proof.sizePt < 31.5 || proof.sizePt > (fitWideName ? 34.7 : 33.3) || proof.widthPt < 120 ||
    (proof.widthPt > 185 && (!fitWideName || proof.widthPt < 234 || proof.widthPt > 290)) ||
    proof.advancePerPt.length !== 2 || proof.advancePerPt.some((n) => !Number.isFinite(n) || n <= 0)) return;
  const name = part.blocks.find((b) => b.id === "cv.person.name");
  if (name?.kind !== "paragraph" || name.role !== "heading" || name.align !== "left" ||
    !name.exactLineHeightPt || name.exactLineHeightPt < 31.4 || name.exactLineHeightPt > 32 ||
    twips(name.afterMm) < 136 || twips(name.afterMm) > 148 ||
    name.beforeMm || name.indentMm || name.rightIndentMm || name.list || name.flowSurface ||
    name.bottomRule || name.leadingRule || name.ruleColor || name.runs.length !== 3 ||
    name.runs[1].text !== " " || name.runs.map((r) => r.text).join("").trim() !== proof.text ||
    name.runs.some(({style:s}) => !s.bold || s.italic || s.allCaps || s.trackingPt ||
      s.horizontalScalePct || s.baselineLiftHalfPt || Math.round(s.sizePt * 2) !== 48)) return;
  if (proof.widthPt >= 234) {
    const lanePt = (part.page.widthMm - part.page.margins.left - part.page.margins.right) * 72 / 25.4;
    const native = proof.advancePerPt.map((advance) => 27 * advance);
    if (!Number.isFinite(lanePt) || name.exactLineHeightPt < 31.5 ||
        native.some((width) => width < proof.widthPt * .68 || width > lanePt * .76)) return;
    for (const run of name.runs) run.style = { ...run.style, sizePt: 27 };
    return;
  }
  const sizePt = Math.min(27.5, Math.floor((name.exactLineHeightPt - 4) * 2) / 2);
  const [primary, fallback] = proof.advancePerPt;
  const average = sizePt * (.65 * primary + .35 * fallback);
  const ratio = proof.widthPt / average;
  if (sizePt < 27 || ratio < .85 || ratio > .99) return;
  const pct = Math.max(90, Math.min(96, Math.round(ratio * 100)));
  const lanePt = (part.page.widthMm - part.page.margins.left - part.page.margins.right) * 72 / 25.4;
  if (sizePt * Math.max(primary, fallback) * pct / 100 > lanePt * .48) return;
  for (const run of name.runs) run.style = { ...run.style, sizePt, horizontalScalePct:pct };
}
