import { cvPinnedRegularWordAdvance } from "./cv-regular-advance";
import type { DocumentPart, Paragraph, TextStyle } from "./model";
import { twips } from "./xml";

type ListSample = { id: string; text: string; xPt?: number; toLastOriginPt?: number; lines: number; baselinePt: number; boxTopPt: number };

export type AuthoredListTrack = {
  id: string; text: string; markPt: number; textPt: number; widthPt: number; ascentPt: number;
};

export function readAuthoredListTracks(sheet: HTMLElement, fields: ListSample[]): AuthoredListTrack[] {
  const page = sheet.getBoundingClientRect();
  if (!(page.width > 0)) return [];
  return fields.flatMap((f) => {
    if (!/^cv\.entry\.(hobbys|staerken):.+$/.test(f.id) || f.lines !== 1 || f.xPt === undefined ||
      f.toLastOriginPt === undefined || !f.text.trim()) return [];
    const node = sheet.querySelector<HTMLElement>(`[data-dossier-field-id="${CSS.escape(f.id)}"]`);
    const row = node?.parentElement;
    const mark = row?.querySelector<HTMLElement>("[data-cv-list-marker]");
    if (!row?.hasAttribute("data-cv-entry") || !mark || mark.textContent?.trim() !== "•" ||
      getComputedStyle(row).display !== "flex" || node?.textContent?.trim() !== f.text) return [];
    const markPt = (mark.getBoundingClientRect().left - page.left) * (210 * 72 / 25.4) / page.width;
    return [{ id: f.id, text: f.text, markPt, textPt: f.xPt, widthPt: f.toLastOriginPt,
      ascentPt: f.baselinePt - f.boxTopPt }];
  });
}

export function validAuthoredListTrack(p: Paragraph): boolean {
  const s = p.runs[0]?.style;
  return p.list === "bullet" && !!p.listGroupId &&
    /^cv\.entry\.(hobbys|staerken):.+$/.test(p.id) && p.role === "body" &&
    p.align === "left" && !p.flowSurface && !p.indentMm && !p.rightIndentMm && !p.listIndentMm &&
    p.runs.length === 1 && !/[\r\n\t]/.test(p.runs[0].text) &&
    [262, 263, 264, 265, 266, 267].includes(Math.round((p.exactLineHeightPt ?? 0) * 20)) &&
    Number.isFinite(p.authoredListTabMm) && (p.authoredListTabMm ?? 0) >= 5.8 &&
    (p.authoredListTabMm ?? 0) <= 6.8 && /^(Arial|Trebuchet MS)$/.test(s.font) && !s.bold && !s.italic && !s.allCaps &&
    Math.round(s.sizePt * 2) === 21 && (s.baselineLiftHalfPt === 1 || s.baselineLiftHalfPt === 2) &&
    (s.horizontalScalePct ?? 0) >= 90 && (s.horizontalScalePct ?? 100) <= 106 &&
    Math.abs(s.trackingPt ?? 0) <= .4;
}

/** Use one measured numbering track per whole list, and fit the existing
 * editable text with the same correction in both pinned font arms. */
export function projectAuthoredListTracks(part: DocumentPart, proof: AuthoredListTrack[] | undefined) {
  if (!proof?.length || part.id !== "cv" || part.layout.mode !== "classic") return;
  const samples = new Map(proof.map((p) => [p.id, p]));
  if (samples.size !== proof.length) return;
  const margin = twips(part.page.margins.left) / 20;
  const lane = (part.page.widthMm - part.page.margins.left - part.page.margins.right) * 72 / 25.4;
  for (const section of part.blocks) {
    if (section.kind !== "section" || section.width !== "full" ||
      !["cv.section.hobbys", "cv.section.staerken"].includes(section.id) || section.startPage !== 1 ||
      section.contentIndentMm || section.blocks.length < 2 || section.blocks.length > 8) continue;
    const changes: {row: Paragraph; style: TextStyle; authoredListTabMm: number}[] = [];
    for (const row of section.blocks) {
      if (row.kind !== "paragraph" || row.runs.length !== 1 || !row.exactLineHeightPt ||
        row.authoredListTabMm || row.controlPlacement || row.fieldControls ||
        changes.some((c) => c.row.listGroupId !== row.listGroupId)) break;
      const m = samples.get(row.id), run = row.runs[0], text = run.text;
      const s = run.style;
      if (!m || m.text !== text || ![m.markPt, m.textPt, m.widthPt, m.ascentPt].every(Number.isFinite) ||
        Math.abs(m.markPt - margin) > .25 || m.widthPt < 35 || m.ascentPt < 9.3 || m.ascentPt > 10.3 ||
        s.trackingPt || s.horizontalScalePct || s.baselineLiftHalfPt) break;
      const advances = cvPinnedRegularWordAdvance(text);
      if (!advances) break;
      const tabTwips = Math.round((m.textPt - margin) * 20);
      const authoredListTabMm = tabTwips * 25.4 / 1440;
      if (changes.some((c) => twips(c.authoredListTabMm) !== tabTwips)) break;
      const size = Math.round(s.sizePt * 2) / 2;
      const prefixPt = (advances[0].prefix + advances[1].prefix) / 2 * size;
      const ratio = m.widthPt / prefixPt;
      if (ratio < .79 || ratio > 1.06) break;
      const scale = Math.min(106, Math.max(90, Math.round(100 * ratio)));
      const spacing = Math.round((ratio - scale / 100) * prefixPt / (Array.from(text).length - 1) * 20) / 20;
      const lift = Math.round((row.exactLineHeightPt * .8 - m.ascentPt) * 2);
      if (advances.some((a) => a.full * size * scale / 100 +
        Math.max(spacing, 0) * Array.from(text).length + tabTwips / 20 > lane - 20)) break;
      const style = { ...s, horizontalScalePct: scale, trackingPt: spacing, baselineLiftHalfPt: lift };
      if (!validAuthoredListTrack({ ...row, authoredListTabMm, runs: [{...run, style}] })) break;
      changes.push({row, style, authoredListTabMm});
    }
    if (changes.length !== section.blocks.length) continue;
    for (const {row, style, authoredListTabMm} of changes) {
      row.authoredListTabMm = authoredListTabMm;
      row.runs[0].style = style;
    }
  }
}
