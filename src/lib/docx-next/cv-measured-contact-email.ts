import type { DecorativeShape, DocumentPart, Paragraph, TextRun } from "./model";
import { tableColumnWidths } from "./layouts";
import { CONTACT_GRID_IDS, type ClassicGridFitProof } from "./cv-classic-contact-grid-fit";
import { cvPinnedRegularWordAdvance } from "./cv-regular-advance";

type AuthoredContactCard = Readonly<{ leftMm: number; topMm: number; bottomMm: number;
  railMm: number; birthInkBottomMm: number; firstHeadingTopMm: number }>;
export type SingleLineContactEmailProof = ClassicGridFitProof & {
  emailWidthPt: number; authoredCard?: AuthoredContactCard;
};
const mmToPt = 72 / 25.4;
const twipsPerPoint = 20;
const harmlessEmail = /^[A-Za-z0-9][A-Za-z0-9._%+'-]{0,86}@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+$/u;

type EmailFitWitness = Readonly<{ text: string; size: number; pct: number; pitch: number; lanePt: number }>;
const emailFitWitness = new WeakMap<TextRun, EmailFitWitness>();

/** The normal 90% serializer floor must not move for unrelated runs. */
export function provenNarrowContactEmail(run: TextRun, p: Paragraph) {
  const w = emailFitWitness.get(run);
  const s = run.style;
  if (!w || p.id !== "cv.person.email" || p.runs.length !== 1 || p.runs[0] !== run ||
      p.exactLineHeightPt !== w.pitch || p.align !== "left" || p.list || p.flowSurface ||
      p.indentMm || p.rightIndentMm || w.pct < 85 || w.pct >= 90 ||
      run.text !== w.text || s.sizePt !== w.size || s.horizontalScalePct !== w.pct ||
      s.bold || s.italic || s.underline || s.allCaps || s.trackingPt || s.backgroundColor)
    return false;
  const advances = cvPinnedRegularWordAdvance(w.text);
  return !!advances && advances.length === 2 && advances.every(f =>
    f.full * Math.round(w.size * 2) / 2 * w.pct / 100 + 1.75 <= w.lanePt + 1e-6);
}

/** A card measured using the native fallback font can include its extra
 * email row. Only shorten the paired first-page paint to the independently
 * witnessed browser box, never move body text or other decorative shapes. */
function planMeasuredEmailCard(part: DocumentPart, proof?: AuthoredContactCard) {
  const measured = (part.headerShapes ?? []).filter((shape) =>
    shape.id === "cv.artwork.measured-header.rail" ||
    shape.id === "cv.artwork.measured-header.paint");
  if (!measured.length) return { shapes: [] as DecorativeShape[], height: 0 };
  if (measured.length !== 2 || !proof || !Object.values(proof).every(Number.isFinite))
    return;
  const rail = measured.find(s => s.id.endsWith(".rail"));
  const paint = measured.find(s => s.id.endsWith(".paint"));
  if (!rail || !paint || measured.some(s => s.shape !== "rect" || s.repeat !== "first" ||
      !s.fill || s.stroke.widthMm !== 0 || Math.abs(s.yMm - proof.topMm) > 1.2) ||
      Math.abs(rail.xMm - proof.leftMm) > 1.2 || Math.abs(rail.widthMm - proof.railMm) > .45 ||
      Math.abs(rail.xMm + rail.widthMm - paint.xMm) > .1 ||
      Math.abs(rail.heightMm - paint.heightMm) > .1)
    return;
  if (proof.bottomMm < proof.birthInkBottomMm + .8 ||
      proof.bottomMm > proof.firstHeadingTopMm - .5) return;
  const excess = rail.yMm + rail.heightMm - proof.bottomMm;
  if (excess < -.8 || excess > 8) return;
  if (excess < .7) return { shapes: [] as DecorativeShape[], height: 0 };
  return { shapes: measured, height: proof.bottomMm - rail.yMm };
}

/** Resolve only a verified browser one-line contact that would wrap in at
 * least one supported Word face. No line boxes, page seams or text change. */
export function projectMeasuredContactEmail(part: DocumentPart, proof?: SingleLineContactEmailProof) {
  if (!proof || part.id !== "cv" || part.layout.mode !== "classic" ||
      ![proof.leftPt, proof.offsetPt, proof.emailWidthPt].every(Number.isFinite) ||
      proof.offsetPt < 85 || proof.offsetPt > 155 || proof.emailWidthPt < 225 ||
      Object.keys(proof.fields).length !== 6) return false;

  const sections = part.blocks.filter((b) => b.id === "cv.section.person");
  const section = sections[0];
  if (sections.length !== 1 || section?.kind !== "section" || section.width !== "full" ||
      (section.startPage ?? 1) !== 1 || section.contentIndentMm || section.blocks.length !== 1)
    return false;
  const table = section.blocks[0];
  if (table?.kind !== "table" || table.id !== "cv.person.contact" || table.position ||
      table.bodyBoundary || table.sourceLayout || !table.widthMm || table.widths.length !== 2 ||
      table.rows.length !== 3 || table.decoration?.borderWidthMm ||
      (table.decoration?.paddingXMm ?? 2) !== 0 || (table.decoration?.paddingYMm ?? 0) !== 0)
    return false;
  const [originalLeft, originalRight] = tableColumnWidths(table, table.widthMm)
    .map((width) => Math.round(width * mmToPt * twipsPerPoint) / twipsPerPoint);
  const total = originalLeft + originalRight;
  const leftPt = (part.page.margins.left + (table.indentMm ?? 0)) * mmToPt;
  const limitPt = (part.page.widthMm - part.page.margins.right) * mmToPt;
  if (Math.abs(leftPt - proof.leftPt) > 2 || proof.leftPt + proof.offsetPt +
       proof.emailWidthPt > limitPt + 1.5 || total < 380 || total > 510)
    return false;

  let maximumLeft = 0, maximumOtherRight = 0, emailWidth = 0;
  let email: TextRun | undefined, emailPitch: number | undefined;
  for (const [i, row] of table.rows.entries()) {
    if (row.cells.length !== 2 || row.cellDecorations || row.cellRowSpans || row.spanContactColumns)
      return false;
    for (const [j, cell] of row.cells.entries()) {
      if (cell.length !== 1) return false;
      const p = cell[0], id = CONTACT_GRID_IDS[i][j];
      if (p.kind !== "paragraph" || p.id !== id || p.runs.length !== 1 || p.align !== "left" ||
          p.list || p.flowSurface || p.indentMm || p.rightIndentMm) return false;
      const r = p.runs[0], s = r.style;
      const size = Math.round(s.sizePt * 2) / 2;
      if (!r.text || r.text !== proof.fields[id]?.text || s.bold || s.italic || s.allCaps ||
          s.underline || s.trackingPt || s.backgroundColor ||
          (s.horizontalScalePct !== undefined && (!Number.isInteger(s.horizontalScalePct) ||
            s.horizontalScalePct < 90 || s.horizontalScalePct > 100)) ||
          !/^(Arial|Trebuchet MS|Cabin)$/u.test(s.font) || !Number.isFinite(size) || size < 8.5 || size > 12)
        return false;
      const advance = cvPinnedRegularWordAdvance(r.text);
      if (!advance || advance.length !== 2 || !advance.every((f) => Number.isFinite(f.full))) return false;
      // Existing narrowing on other fields is retained, but we still
      // budget for each field at its full advance in both faces.
      const width = Math.max(...advance.map((f) => f.full)) * size;
      if (j === 0) maximumLeft = Math.max(maximumLeft, width + 2);
      else if (id === "cv.person.email") {
        if (!p.exactLineHeightPt || (s.horizontalScalePct ?? 100)!==100 || r.text.length < 50 || r.text.length > 92 ||
            !harmlessEmail.test(r.text)) return false;
        email = r; emailWidth = width; emailPitch = p.exactLineHeightPt;
      } else maximumOtherRight = Math.max(maximumOtherRight, width + 2);
    }
  }
  if (!email || emailPitch === undefined || emailWidth < originalRight + .5 || emailWidth > originalRight * 1.25)
    return false;
  // Preserve the left-cell text in both faces. Only borrow still-empty
  // horizontal room inside the existing body bound, never from the margin.
  const nextLeft = Math.ceil(Math.max(proof.offsetPt, maximumLeft) * 20) / 20;
  if (nextLeft > originalLeft + .6 || originalLeft - nextLeft > 23) return false;
  const room = Math.min(20, Math.max(0, limitPt - leftPt - total - .75));
  const baseRight = total - nextLeft;
  const extension = Math.floor(Math.min(room, Math.max(0, emailWidth * .91 + 1.75 - baseRight)) * 20) / 20;
  const nextRight = baseRight + extension;
  const scale = Math.min(100, Math.floor((nextRight - 1.75) * 100 / emailWidth));
  if (scale < 85 || nextRight < maximumOtherRight ||
      leftPt + nextLeft + nextRight > limitPt - .5) return false;

  const card = planMeasuredEmailCard(part, proof.authoredCard);
  if (!card) return false;
  for (const s of card.shapes) s.heightMm = card.height;
  table.widthMm = (total + extension) / mmToPt;
  table.columnWidthsMm = [nextLeft / mmToPt, null];
  if (scale < 90) emailFitWitness.set(email, Object.freeze({
    text: email.text, size: email.style.sizePt, pct: scale, pitch: emailPitch, lanePt: nextRight,
  }));
  email.style = { ...email.style, horizontalScalePct: scale === 100 ? undefined : scale };
  return true;
}
