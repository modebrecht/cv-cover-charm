import { compositeTextColor } from "./colors";
import { walkBlocks, type DocumentPart, type Paragraph } from "./model";
import { emu, xml } from "./xml";

export type CvDateBackdropProof = {
  id: string;
  text: string;
  xMm: number;
  widthMm: number;
  heightMm: number;
  radiusMm: number;
  textInsetMm: number;
  textWidthMm: number;
  color: string;
};

export function readCvDateBackdrops(
  sheet: HTMLElement,
  measured: readonly { id: string; text: string; lines: number; xPt?: number; firstWidthPt: number }[],
): CvDateBackdropProof[] | undefined {
  const page = sheet.getBoundingClientRect();
  const paper = sheet.dataset.cvPaperColor?.replace(/^#/, "").toUpperCase();
  if (paper !== "FFFFFF" || page.width <= 0 || page.height <= 0) return;
  const out: CvDateBackdropProof[] = [];
  for (const node of sheet.querySelectorAll<HTMLElement>("[data-cv-rail][data-cv-date][data-dossier-field-id]")) {
    const id = node.dataset.dossierFieldId ?? "";
    const f = measured.find((row) => row.id === id);
    const css = getComputedStyle(node);
    const rect = node.getBoundingClientRect();
    const paint = css.backgroundColor.match(/^color\(srgb\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*\/\s*([\d.]+)\)$/);
    const base = paint?.slice(1, 4).map((x) => Number(x));
    const alpha = Number(paint?.[4]);
    const radius = parseFloat(css.borderTopLeftRadius);
    const rail = node.closest<HTMLElement>("[data-cv-entry]");
    const scale = 210 / page.width;
    if (!/^cv\.entry\.(schule|erfahrung):.+\.date$/.test(id) || !f?.text.trim() ||
      f.lines !== 1 || f.xPt === undefined || node.textContent?.trim() !== f.text ||
      !rail || Math.abs(rect.left - rail.getBoundingClientRect().left) * scale > .1 ||
      !base || base.length !== 3 || base.some((x) => !Number.isFinite(x) || x < 0 || x > 1) ||
      alpha < .065 || alpha > .075 || radius < 30 ||
      css.borderTopLeftRadius !== css.borderTopRightRadius ||
      css.borderTopLeftRadius !== css.borderBottomLeftRadius ||
      css.borderTopLeftRadius !== css.borderBottomRightRadius) return;
    const ink = base.map((x) => Math.round(x * 255).toString(16).padStart(2, "0")).join("").toUpperCase();
    const widthMm = rect.width * scale, heightMm = rect.height * 297 / page.height;
    const xMm = (rect.left - page.left) * scale;
    out.push({ id, text: f.text, xMm, widthMm, heightMm, radiusMm: Math.min(widthMm, heightMm) / 2,
      textInsetMm: f.xPt * 25.4 / 72 - xMm, textWidthMm: f.firstWidthPt * 25.4 / 72,
      color: compositeTextColor(ink, paper, alpha) });
  }
  return out.length ? out : undefined;
}

export function validCvDateBackdrop(value: Paragraph) {
  const s = value.dateBackdrop;
  return s && /^cv\.entry\.(schule|erfahrung):.+\.date$/.test(value.id) &&
    value.role === "body" && value.align === "left" && !value.list && !value.flowSurface &&
    !value.measuredInlineRule && value.runs.length === 1 && !/[\t\r\n]/.test(value.runs[0].text) &&
    [s.xMm, s.widthMm, s.heightMm, s.radiusMm, value.indentMm].every(Number.isFinite) &&
    s.xMm >= -.6 && s.xMm <= .3 && s.widthMm >= 22 && s.widthMm <= 31 &&
    s.heightMm >= 7 && s.heightMm <= 25 && s.radiusMm === Math.min(s.widthMm, s.heightMm) / 2 &&
    (value.indentMm ?? 0) >= 1.1 && (value.indentMm ?? 0) <= 1.8 &&
    /^[0-9A-F]{6}$/.test(s.color);
}

/** Project only matching measured date-rail cells, without adding a text box or a flow line. */
export function projectCvDateBackdrops(part: DocumentPart, proof: CvDateBackdropProof[] | undefined) {
  if (!proof?.length || part.id !== "cv" || part.layout.mode !== "classic") return;
  const target = new Map(proof.map((v) => [v.id, v]));
  if (target.size !== proof.length) return;
  const edits: { value: Paragraph; indentMm: number; dateBackdrop: NonNullable<Paragraph["dateBackdrop"]> }[] = [];
  for (const section of part.blocks) {
    if (section.kind !== "section" || section.width !== "full" ||
      section.startPage !== 1 || section.contentIndentMm) continue;
    for (const table of walkBlocks(section.blocks)) {
      if (table.kind !== "table" || !table.id.endsWith(".dateRail") || table.rows.length !== 1) continue;
      const row = table.rows[0];
      const value = row.cells[0]?.[0];
      const m = value?.kind === "paragraph" ? target.get(value.id) : undefined;
      if (!m) continue;
      if (value.kind !== "paragraph" || value.indentMm || value.rightIndentMm || !value.exactLineHeightPt ||
        value.runs[0]?.text.trim() !== m.text || row.cells.length !== 2 || !row.cells[1].length ||
        row.cells[0].length !== 1 || table.indentMm || table.position || table.decoration?.paddingXMm ||
        row.cellDecorations || row.cellRowSpans || !table.columnWidthsMm?.[0]) return;
      const xMm = m.xMm - part.page.margins.left;
      const indentMm = m.textInsetMm + xMm;
      if (!Number.isFinite(m.textWidthMm) || m.textWidthMm <= 0 ||
        m.textWidthMm + indentMm + 1.5 > table.columnWidthsMm[0] ||
        Math.abs(table.columnWidthsMm[0] - m.widthMm) > .45) return;
      const dateBackdrop = { xMm, widthMm: m.widthMm, heightMm: m.heightMm, radiusMm: m.radiusMm, color: m.color };
      if (!validCvDateBackdrop({ ...value, indentMm, dateBackdrop })) return;
      edits.push({ value, indentMm, dateBackdrop });
    }
  }
  if (edits.length !== proof.length) return;
  for (const { value, indentMm, dateBackdrop } of edits) Object.assign(value, { indentMm, dateBackdrop });
}

/** Stock date surface follows the native date cell/paragraph and does not own text. */
export function cvDateBackdropRun(value: Paragraph, id: number): string {
  const s = value.dateBackdrop;
  if (!s || !validCvDateBackdrop(value)) throw Error("DOCX Next invalid measured date backdrop");
  const cx = emu(s.widthMm), cy = emu(s.heightMm);
  const ns = "http://schemas.microsoft.com/office/word/2010/wordprocessingShape";
  return `<w:r><w:drawing><wp:anchor distT="0" distB="0" distL="0" distR="0" simplePos="0" relativeHeight="${id}" behindDoc="1" locked="0" layoutInCell="1" allowOverlap="1"><wp:simplePos x="0" y="0"/><wp:positionH relativeFrom="column"><wp:posOffset>${emu(s.xMm)}</wp:posOffset></wp:positionH><wp:positionV relativeFrom="paragraph"><wp:posOffset>0</wp:posOffset></wp:positionV><wp:extent cx="${cx}" cy="${cy}"/><wp:effectExtent l="0" t="0" r="0" b="0"/><wp:wrapNone/><wp:docPr id="${id}" name="${xml(value.id + ".date-backdrop")}"/><wp:cNvGraphicFramePr/><a:graphic><a:graphicData uri="${ns}"><wps:wsp xmlns:wps="${ns}"><wps:cNvSpPr/><wps:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="roundRect"><a:avLst><a:gd name="adj" fmla="val 50000"/></a:avLst></a:prstGeom><a:solidFill><a:srgbClr val="${s.color}"/></a:solidFill><a:ln><a:noFill/></a:ln></wps:spPr><wps:bodyPr/></wps:wsp></a:graphicData></a:graphic></wp:anchor></w:drawing></w:r>`;
}
