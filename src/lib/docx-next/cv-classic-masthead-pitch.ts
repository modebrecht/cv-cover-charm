import type { DocumentPart, Paragraph } from "./model";
import { walkBlocks } from "./model";

export type ClassicMastheadPitch = {
  title: string;
  name: string;
  contact: string;
  school: string;
  namePt: number;
  namePitchPt: number;
  titlePt: number;
  nameWidthPt: number;
  contactGapPt: number;
  contactSizePt: number;
  contactPitchPt: number;
};

const mmPerPt = 25.4 / 72;
const normalized = (x: string) => x.normalize("NFKC").replace(/\s+/g, " ").trim();
const content = (p: Paragraph) => normalized(p.runs.map((x) => x.text).join(""));

/** Transfer the visible masthead's vertical budget from the outdated large
 * native name box to the gap before Schooling. Preserve the anchored body. */
export function projectMeasuredClassicMastheadPitch(
  part: DocumentPart,
  m: ClassicMastheadPitch | undefined,
) {
  if (
    !m ||
    part.id !== "cv" ||
    part.layout.mode !== "classic" ||
    ![
      m.namePt,
      m.namePitchPt,
      m.titlePt,
      m.nameWidthPt,
      m.contactGapPt,
      m.contactSizePt,
      m.contactPitchPt,
    ].every(Number.isFinite) ||
    m.namePt < 24.5 ||
    m.namePt > 26 ||
    m.namePitchPt < 23.5 ||
    m.namePitchPt > 26 ||
    m.titlePt < 8.5 ||
    m.titlePt > 9.6 ||
    m.contactGapPt < 6.5 ||
    m.contactGapPt > 9.3 ||
    m.contactSizePt < 10.5 ||
    m.contactSizePt > 12.5 ||
    m.contactPitchPt < 14 ||
    m.contactPitchPt > 17.5
  )
    return;
  const title = part.blocks.find((block) => block.id === "cv.documentTitle");
  const name = part.blocks.find((block) => block.id === "cv.person.name");
  const school = part.blocks.find((block) => block.id === "cv.section.schule");
  const headerBoundary = name ? part.blocks.indexOf(name) : -1;
  const bodyBoundary = school ? part.blocks.indexOf(school) : -1;
  if (
    title?.kind !== "paragraph" ||
    title.role !== "title" ||
    title.runs.length !== 1 ||
    !title.exactLineHeightPt ||
    title.exactLineHeightPt < 12 ||
    title.exactLineHeightPt > 15 ||
    title.runs[0].style.sizePt < m.titlePt * 1.35 ||
    title.runs[0].style.sizePt > m.titlePt * 1.6 ||
    normalized(m.title).toLocaleUpperCase("de-CH") !== content(title).toLocaleUpperCase("de-CH") ||
    name?.kind !== "paragraph" ||
    name.role !== "heading" ||
    !name.exactLineHeightPt ||
    name.exactLineHeightPt < 37 ||
    name.exactLineHeightPt > 42 ||
    name.flowSurface ||
    name.list ||
    name.align !== "left" ||
    name.runs.length < 1 ||
    name.runs.length > 3 ||
    name.runs.some(
      (r) =>
        !r.style.bold ||
        r.style.italic ||
        r.style.baselineLiftHalfPt ||
        r.style.horizontalScalePct ||
        r.style.sizePt < m.namePt + 2 ||
        r.style.sizePt > m.namePt + 5,
    ) ||
    content(name) !== normalized(m.name) ||
    headerBoundary < 1 ||
    bodyBoundary <= headerBoundary + 1 ||
    school?.kind !== "section" ||
    school.width !== "full"
  )
    return;
  const heading =
    school.heading ?? walkBlocks(school.blocks).find((b) => b.id === "cv.section.schule.heading");
  const headerTail = part.blocks.slice(headerBoundary + 1, bodyBoundary);
  const address = walkBlocks(headerTail).find((block) => block.id === "cv.person.address");
  if (
    heading?.kind !== "paragraph" ||
    heading.role !== "heading" ||
    !heading.exactLineHeightPt ||
    (heading.flowSurface &&
      (heading.flowSurface.variant !== "rule" ||
        heading.flowSurface.spacingOwner !== undefined ||
        heading.flowSurface.paddingYMm !== 0)) ||
    heading.leadingRule === undefined ||
    content(heading).toLocaleUpperCase("de-CH") !==
      normalized(m.school).toLocaleUpperCase("de-CH") ||
    address?.kind !== "paragraph" ||
    !address.exactLineHeightPt ||
    Math.abs(address.exactLineHeightPt - m.contactPitchPt) > 1 ||
    content(address) !== normalized(m.contact) ||
    headerTail.some(
      (block) =>
        block.kind === "image" ||
        block.kind === "page-break" ||
        (block.kind === "table" && block.position),
    )
  )
    return;
  const widthPt = (part.page.widthMm - part.page.margins.left - part.page.margins.right) / mmPerPt;
  if (!Number.isFinite(widthPt) || m.nameWidthPt > widthPt * 0.55) return;
  const namePt = Math.round(m.namePt * 2) / 2;
  const titlePt = Math.round(m.titlePt * 2) / 2;
  const pitchPt = Math.max(namePt, Math.round(m.namePitchPt * 2) / 2);
  const contactGlyphReservePt = (m.contactPitchPt - m.contactSizePt) / 2;
  const afterPt = Math.round((m.contactGapPt - contactGlyphReservePt) * 2) / 2;
  const transferredPt = name.exactLineHeightPt - pitchPt + name.afterMm / mmPerPt - afterPt;
  if (afterPt < 4 || afterPt > 7 || transferredPt < 9 || transferredPt > 20) return;
  title.runs[0].style = { ...title.runs[0].style, sizePt: titlePt };
  name.exactLineHeightPt = pitchPt;
  name.afterMm = afterPt * mmPerPt;
  for (const r of name.runs) r.style = { ...r.style, sizePt: namePt };
  heading.beforeMm += transferredPt * mmPerPt;
}

export type ClassicCompactNamePitch = {
  name: string;
  school: string;
  sizePt: number;
  linePt: number;
  textWidthPt: number;
  titleToNamePt: number;
  contactGapPt: number;
};

/** Match an already-correct name size without carrying excess line space
 * into contact details. Preserve the rest of the native reading budget. */
export function projectMeasuredClassicCompactNamePitch(
  part: DocumentPart,
  m: ClassicCompactNamePitch | undefined,
) {
  if (
    !m ||
    part.id !== "cv" ||
    part.layout.mode !== "classic" ||
    ![m.sizePt, m.linePt, m.textWidthPt, m.titleToNamePt, m.contactGapPt].every(Number.isFinite) ||
    m.sizePt < 31.8 ||
    m.sizePt > 33 ||
    m.linePt < 31.5 ||
    m.linePt > 33 ||
    m.titleToNamePt < 39.5 ||
    m.titleToNamePt > 42.5 ||
    m.contactGapPt < 7 ||
    m.contactGapPt > 9
  )
    return;
  const name = part.blocks.find((b) => b.id === "cv.person.name");
  const main = part.blocks.find((b) => b.id === "cv.section.schule");
  const nameIndex = name ? part.blocks.indexOf(name) : -1;
  const mainIndex = main ? part.blocks.indexOf(main) : -1;
  if (
    name?.kind !== "paragraph" ||
    name.role !== "heading" ||
    !name.exactLineHeightPt ||
    name.exactLineHeightPt < 36 ||
    name.exactLineHeightPt > 39.5 ||
    nameIndex < 1 ||
    mainIndex !== nameIndex + 2 ||
    part.blocks[nameIndex + 1]?.id !== "cv.section.person" ||
    name.align !== "left" ||
    name.list ||
    name.flowSurface ||
    name.runs.length < 1 ||
    name.runs.length > 3 ||
    name.runs.some(
      (r) =>
        !r.style.bold ||
        r.style.italic ||
        Math.abs(r.style.sizePt - m.sizePt) > 0.6 ||
        r.style.baselineLiftHalfPt ||
        r.style.horizontalScalePct,
    ) ||
    content(name) !== normalized(m.name) ||
    main?.kind !== "section" ||
    main.width !== "full"
  )
    return;
  const school =
    main.heading ?? walkBlocks(main.blocks).find((b) => b.id === "cv.section.schule.heading");
  if (
    school?.kind !== "paragraph" ||
    school.role !== "heading" ||
    !school.exactLineHeightPt ||
    school.flowSurface?.spacingOwner ||
    (school.flowSurface?.paddingYMm ?? 0) !== 0 ||
    content(school).toLocaleUpperCase("de-CH") !== normalized(m.school).toLocaleUpperCase("de-CH")
  )
    return;
  const doc = part.page;
  const sourceWidth = (doc.widthMm - doc.margins.left - doc.margins.right) / mmPerPt;
  if (!Number.isFinite(sourceWidth) || m.textWidthPt < 80 || m.textWidthPt > sourceWidth * 0.55)
    return;
  const linePt = Math.round(m.linePt * 2) / 2;
  const n = name.exactLineHeightPt - linePt;
  if (n < 3 || n > 6.5) return;
  name.exactLineHeightPt = linePt;
  school.beforeMm += n * mmPerPt;
}
