import type { InteriorTextMetrics } from "./interior-metrics";
import { type DocumentPart, walkBlocks } from "./model";
import { cvRegularNativeAdvance } from "./cv-regular-advance";

type Flow = NonNullable<InteriorTextMetrics["cvPageFlow"]>;

/** Match a fully editable Edge email to the visible first-page contact line.
 * Fit its own glyph advance, not the contact cell, font size, or page flow.
 * The calling scope excludes custom typography and custom page geometry. */
export function projectEdgeFirstPageEmailAdvance(cv: DocumentPart, flow: Flow): void {
  if (cv.id !== "cv" || cv.layout.mode !== "classic" || flow.pages !== 2 ||
      flow.freeReference || flow.measuredBaselinesByPage?.length !== 2) return;
  const i = cv.blocks.findIndex(b => b.kind === "page-break" && b.id === "cv.classic.page.2");
  if (i < 1) return;
  const fields = flow.measuredBaselinesByPage[0];
  const authored = fields.find(f => f.id === "cv.person.email");
  const phone = fields.find(f => f.id === "cv.person.phone");
  const place = fields.find(f => f.id === "cv.person.place");
  if (!authored || !phone || !place || authored.lines !== 1 || phone.lines !== 1 ||
      place.lines !== 1 || authored.xPt == null || place.xPt == null || phone.xPt == null ||
      Math.abs(authored.xPt - place.xPt) > .5 || authored.xPt - phone.xPt < 50 ||
      Math.abs(authored.baselinePt - phone.baselinePt) > .5 ||
      !Number.isFinite(authored.firstWidthPt) || authored.firstWidthPt! < 61 ||
      authored.firstWidthPt! > 182 || Number(authored.weight) !== 400) return;
  const person = cv.blocks.slice(0, i).find(b => b.id === "cv.section.person");
  const grid = person?.kind === "section" && person.blocks.length === 1 ? person.blocks[0] : undefined;
  if (grid?.kind !== "table" || grid.id !== "cv.person.contact" || grid.rows.length !== 3 ||
      grid.position || grid.bodyBoundary || grid.widths.length !== 2) return;
  const p = walkBlocks([grid]).find(b => b.id === "cv.person.email");
  if (p?.kind !== "paragraph" || p.role !== "body" || p.align !== "left" || p.flowSurface ||
      p.runs.length !== 1 || !p.exactLineHeightPt) return;
  const run = p.runs[0], style = run.style;
  if (authored.text.trim() !== run.text || !/^[A-Za-z0-9._%+-]{2,48}@[A-Za-z0-9.-]+\.[A-Za-z]{2,8}$/.test(run.text) ||
      !["Arial","Trebuchet MS"].includes(style.font) || style.bold || style.italic || style.allCaps ||
      style.horizontalScalePct != null || style.trackingPt ||
      Math.abs(style.sizePt-11.5) > .26) return;
  const widths = cvRegularNativeAdvance(run.text, 12)?.map(f => f.full * Math.round(style.sizePt * 2) / 2);
  if (!widths || widths.length !== 2) return;
  const width = authored.firstWidthPt!;
  const raw = Math.round(100 * width / widths[0]);
  const scale = Math.min(97, Math.max(92, raw));
  if (raw < 86 || raw > 97 || widths.some(native => native - width < 2 ||
      Math.abs(native * scale/100 - width) > Math.abs(native - width)-1 ||
      native * scale/100 < width-2.5)) return;
  run.style = {...style, horizontalScalePct:scale};
}

/** Before font substitution, the date label uses a minimum row while its paired
 * value uses the exact same authored pitch. Share that pitch so fallback glyph
 * ascent cannot expand the row. Explicit styles remain outside the calling scope. */
export function matchEdgeBirthLabelPitch(cv: DocumentPart, flow: Flow): void {
  if (cv.id !== "cv" || cv.layout.mode !== "classic" || flow.pages !== 2 ||
      flow.freeReference || flow.measuredBaselinesByPage?.length !== 2) return;
  const i = cv.blocks.findIndex(b => b.kind === "page-break" && b.id === "cv.classic.page.2");
  if (i < 1) return;
  const person = cv.blocks.slice(0, i).find(b => b.id === "cv.section.person");
  const t = person?.kind === "section" && person.blocks.length === 1 ? person.blocks[0] : undefined;
  if (t?.kind !== "table" || t.id !== "cv.person.contact" || t.rows.length !== 3 ||
      t.position || t.bodyBoundary || t.widths.length !== 2) return;
  const row = t.rows[2];
  if (row.cells.length !== 2 || row.cells.some(c=>c.length!==1) || row.cellRowSpans ||
      row.spanContactColumns || row.cellDecorations || row.minimumHeightMm) return;
  const [l,v] = row.cells.map(c=>c[0]);
  if (l.kind !== "paragraph" || v.kind !== "paragraph" ||
      l.id !== "cv.person.geburtsdatum.label" || v.id !== "cv.person.geburtsdatum" ||
      l.exactLineHeightPt != null || l.minimumLineHeightPt == null ||
      v.exactLineHeightPt == null || Math.abs(v.exactLineHeightPt-l.minimumLineHeightPt) > .05 ||
      l.minimumLineHeightPt < 14.6 || l.minimumLineHeightPt > 15.1 ||
      Math.abs(l.beforeMm-v.beforeMm) > .02 ||
      [l,v].some(p=>p.runs.length!==1 || p.role!=="body" || p.align!=="left" ||
        p.flowSurface || p.list || p.afterMm || p.indentMm || p.rightIndentMm)) return;
  const label = l.runs[0], value=v.runs[0];
  if (label.text !== "Geburtsdatum:" || !/^\d{1,2}\.\d{1,2}\.\d{4}$/.test(value.text) ||
      label.style.font !== value.style.font || !["Arial","Trebuchet MS"].includes(label.style.font) ||
      label.style.bold || value.style.bold || label.style.italic || value.style.italic ||
      label.style.color !== value.style.color || Math.abs(label.style.sizePt-value.style.sizePt) > .05)
    return;
  const seen = flow.measuredBaselinesByPage[0].find(f=>f.id===v.id);
  if (!seen || seen.sizePt == null || seen.lines!==1 || seen.text.trim()!==value.text ||
      Math.abs(seen.sizePt-value.style.sizePt) > .35) return;
  l.exactLineHeightPt = l.minimumLineHeightPt;
}
