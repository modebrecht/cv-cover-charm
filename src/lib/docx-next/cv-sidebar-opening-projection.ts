import type { CvSidebarPhotoRect } from "./cv-sidebar-text-metrics";
import { imageZoneExtent } from "./image-zone";
import type { InteriorTextMetrics } from "./interior-metrics";
import { walkBlocks, type DocBlock, type DocumentPart, type Paragraph } from "./model";
import { twips } from "./xml";
import { tableColumnWidths } from "./layouts";

type Flow = NonNullable<InteriorTextMetrics["cvPageFlow"]>;
const ptsToMm = 25.4 / 72;
const fromTwips = (value: number) => value * 25.4 / 1440;
const sameText = (a: string, b: string) => a.normalize("NFKC").trim() === b.normalize("NFKC").trim();

/**
 * A textless footer story exists to break inheritance between dossier parts.
 * The artwork is owned by the page, not this story. Its template distance
 * must not borrow body height before the explicitly measured second page.
 */
export function projectTwoPageSidebarOpening(part: DocumentPart, flow: Flow) {
  if (part.id !== "cv" || part.layout.mode !== "sidebar" || flow.pages !== 2 ||
    !flow.sidebarOpening || part.footer.length || part.firstFooter?.length ||
    part.page.heightMm !== 297 || part.page.footerDistanceMm <= part.page.margins.bottom) return;

  const tableIndex = part.blocks.findIndex((block) => block.id === "cv.sidebar");
  const table = part.blocks[tableIndex], seam = part.blocks[tableIndex + 1];
  if (table?.kind !== "table" || table.position || table.rows.length !== 1 ||
    table.rows[0].cells.length !== 3 || table.rows[0].cellRowSpans ||
    seam?.kind !== "page-break" || !seam.pageBreakBefore || seam.id !== "cv.sidebar.page-break" ||
    part.blocks[tableIndex + 2]?.id !== "cv.sidebar.continuation") return;

  const observed = flow.sidebarOpening.fields;
  const fields = new Map(observed.map((item) => [item.id, item]));
  const inkClearance = part.page.heightMm - part.page.margins.bottom - flow.sidebarOpening.bottomPt * ptsToMm;
  if (observed.length !== fields.size || !Number.isFinite(inkClearance) ||
    inkClearance < 3.25 || inkClearance > 9) return;

  const blocks = walkBlocks(table.rows[0].cells[part.layout.side === "right" ? 0 : 2]);
  const practice = blocks.find((block) => block.id === "cv.section.erfahrung");
  const school = blocks.find((block) => block.id === "cv.section.schule");
  if (practice?.kind !== "section" || school?.kind !== "section" ||
    practice.width !== "full" || school.width !== "full" ||
    practice.blocks.length < 8 || practice.blocks.length > 12 ||
    school.blocks.length !== 1) return;
  const knownSections = new Set(["cv.section.person", "cv.section.erfahrung", "cv.section.schule"]);
  if (blocks.some((b) => b.kind === "section" && !knownSections.has(b.id))) return;

  function readRow(block: DocBlock, section: string) {
    const first = block.kind === "entry" && block.id === section + ".lead" &&
      block.keepTogether && block.blocks.length === 2 &&
      block.blocks[0].kind === "paragraph" && block.blocks[0].id === section + ".heading";
    const entry = first && block.kind === "entry" ? block.blocks[1] : block;
    const rail = entry.kind === "entry" && entry.blocks.length === 1 ? entry.blocks[0] : undefined;
    if (rail?.kind !== "table" || rail.id !== entry.id + ".dateRail" ||
      rail.position || rail.bodyBoundary || rail.rows.length !== 1 ||
      rail.rows[0].cells.length !== 2 || rail.rows[0].cellRowSpans ||
      rail.rows[0].spanContactColumns || rail.rows[0].minimumHeightMm !== undefined ||
      rail.rows[0].cellDecorations || rail.decoration?.paddingYMm ||
      rail.rows[0].cells[0].length !== 1 || rail.rows[0].cells[1].length !== 3) return;
    const all = [...rail.rows[0].cells[0], ...rail.rows[0].cells[1]];
    const tags = ["date", "title", "place", "description"];
    let height = 0;
    let previousAfter = 0;
    for (const [i, item] of all.entries()) {
      const m = fields.get(item.id);
      if (item.kind !== "paragraph" || item.id !== entry.id + "." + tags[i] ||
        item.runs.length !== 1 || !m || !sameText(item.runs[0].text, m.text) ||
        !Number.isFinite(m.baselinePt) || !Number.isFinite(item.exactLineHeightPt) ||
        /[\r\n]/u.test(item.runs[0].text) || item.flowSurface || item.list ||
        item.leadingRule || item.bottomRule || item.ruleColor ||
        (i < 3 ? m.lines !== 1 : m.lines < 1 || m.lines > 3)) return;
      if (i === 0) continue; // Short date rail is not the body's height owner.
      height += Math.max(previousAfter, twips(item.beforeMm)) +
        Math.round(item.exactLineHeightPt! * 20) * m.lines;
      previousAfter = twips(item.afterMm);
    }
    const boundary = rail.compactReadingBoundaries === "one-twip" ? 1 :
      rail.compactReadingBoundaries === "half-point" ? 10 : 20;
    return {
      // The protected first heading has its own wrapper; those two ending
      // paragraphs already carry part of the first entry's required pitch.
      nativeHeight: height + previousAfter + 2 * boundary + (first ? 40 : 0) + twips(rail.afterMm ?? 0),
      authoredTitle: fields.get(all[1].id)!.baselinePt * 20,
      paragraphs: rail.rows[0].cells[1] as Paragraph[],
    };
  }
  const rows = practice.blocks.map((entry) => readRow(entry, practice.id));
  const schoolRow = readRow(school.blocks[0], school.id);
  if (!schoolRow || rows.some((row) => !row)) return;
  const known = rows as NonNullable<ReturnType<typeof readRow>>[];
  const gaps = known.slice(0, -1).map((row, index) =>
    Math.round(known[index + 1].authoredTitle - row.authoredTitle - row.nativeHeight));
  const normalGaps = gaps.slice(1);
  const low = Math.min(...normalGaps), high = Math.max(...normalGaps);
  // The measured plan shows a repeated cadence error, not a wrapping change
  // in an individual long description or a new user-defined section.
  if (low < 32 || high > 56 || high - low > 7 || gaps[0] < -12 || gaps[0] > 56) return;
  const each = Math.min(16, Math.ceil(low / 3));
  if (each < 13 || fromTwips(each * 3 * (known.length + 1)) >
      (part.page.footerDistanceMm - part.page.margins.bottom) + inkClearance - 1.25) return;

  part.page.footerDistanceMm = 0;
  // The lead wrapper is a native keep-together seam, not an authored
  // change to the row's internal typography. Keep the same cadence in
  // all verified rows, while charging the wrapper against the page budget.
  for (const row of [schoolRow, ...known])
    for (const paragraph of row.paragraphs) paragraph.afterMm += fromTwips(each);
}


/** Keep a proven single-line compound personal value editable without
 * the second line Word would otherwise create merely from font advances. */
export function fitMeasuredSidebarPersonalLines(part: DocumentPart, flow: Flow) {

  const matchedRightRubric = flow.pages === 1 && part.layout.mode === "sidebar" &&
    part.layout.side === "right" && flow.sidebarRightContactRubric;
  if (part.id !== "cv" || part.layout.mode !== "sidebar" ||
    (flow.pages !== 2 && !(flow.pages === 1 && (matchedRightRubric ||
      import.meta.env.VITE_CV_FLOW_ONE_PAGE_CONTACT_LAB === "1"))) ||
    !flow.sidebarPersonalLines?.length) return;
  const table = part.blocks.find((b) => b.id === "cv.sidebar");
  if (table?.kind !== "table" || table.rows.length !== 1 || table.position ||
    table.rows[0].cells.length !== 3 || table.rows[0].cellRowSpans ||
    table.rows[0].spanContactColumns) return;
  const index = part.layout.side === "right" ? 2 : 0;
  const page = part.page.widthMm - part.page.margins.left - part.page.margins.right;
  const width = table.widthMm ?? page - (table.indentMm ?? 0);
  const edge = table.rows[0].cellDecorations?.[index];
  if (!edge) return;
  const padding = table.decoration?.paddingXMm ?? 2;
  let track = tableColumnWidths(table, width)[index] -
    (edge.paddingLeftMm ?? edge.paddingXMm ?? padding) -
    (edge.paddingRightMm ?? edge.paddingXMm ?? padding);
  let story = table.rows[0].cells[index];
  const inset = story.length === 1 && story[0].kind === "table" ? story[0] : undefined;
  if (inset) {
    if (inset.id !== "cv.sidebar.side-story" || inset.rows.length !== 1 ||
      inset.rows[0].cells.length !== 1 || inset.position || inset.rows[0].cellRowSpans) return;
    const inner = inset.rows[0].cellDecorations?.[0];
    const pad = inset.decoration?.paddingXMm ?? 2;
    track = (inset.widthMm ?? track - (inset.indentMm ?? 0)) -
      (inner?.paddingLeftMm ?? inner?.paddingXMm ?? pad) -
      (inner?.paddingRightMm ?? inner?.paddingXMm ?? pad);
    story = inset.rows[0].cells[0];
  }
  const contact = story.find((item) => item.id === "cv.section.person");
  if (contact?.kind !== "section" || contact.width !== "full") return;
  const rubric = matchedRightRubric ? walkBlocks(story).find((block) =>
    block.id === "cv.section.hobbys.heading") : undefined;
  if (matchedRightRubric && (rubric?.kind !== "paragraph" || rubric.align !== "left" ||
    rubric.list || rubric.flowSurface || rubric.runs.length !== 1 || !rubric.bottomRule ||
    rubric.rightIndentMm || rubric.exactLineHeightPt === undefined ||
    rubric.exactLineHeightPt < 10 || rubric.exactLineHeightPt > 14 ||
    track < 33 || track > 48 ||
    !sameText(rubric.runs[0].text.toLocaleUpperCase("de-CH"), matchedRightRubric.toLocaleUpperCase("de-CH"))))
    return;
  let restoredContactLine = false;
  for (const evidence of flow.sidebarPersonalLines) {
    const paragraph = contact.blocks.find((item) => item.id === evidence.id);
    if (paragraph?.kind !== "paragraph" || paragraph.runs.length !== 1 ||
      paragraph.flowSurface || paragraph.list || paragraph.align !== "left" ||
      paragraph.exactLineHeightPt === undefined) continue;
    const run = paragraph.runs[0], style = run.style;
    if (!sameText(run.text, evidence.text) || /[\r\n\t]/.test(run.text) ||
      Boolean(style.bold) !== evidence.bold || style.italic || style.allCaps ||
      style.trackingPt || style.horizontalScalePct !== undefined) continue;
    const usable = track - (contact.contentIndentMm ?? 0) -
      (paragraph.indentMm ?? 0) - (paragraph.rightIndentMm ?? 0);
    const capacity = usable / ptsToMm;
    const expected = evidence.advancePerPt * (Math.round(style.sizePt * 2) / 2);
    if (!Number.isFinite(expected) || !Number.isFinite(evidence.widthMm) ||
      Math.abs(usable - evidence.widthMm) > 0.6 || expected < capacity + 0.75 ||
      expected > capacity * 1.13) continue;
    const scale = Math.max(90, Math.floor((capacity - 0.6) * 100 / expected));
    if (scale >= 99) continue;
    const extra = expected * scale / 100 - (capacity - 0.8);
    const amount = extra > 0 ? Math.ceil(extra * 20 / (Array.from(run.text).length - 1)) : 0;
    // A single-page sidebar already has its own tight vertical budget.
    // Keep the native shape if horizontal scaling alone cannot restore the
    // proven line without a more substantial typographic compromise.
    if (amount > 2 || (flow.pages === 1 && (scale < 92 || amount > 0))) continue;
    run.style = { ...style, horizontalScalePct: scale, ...(amount ? { trackingPt: -amount / 20 } : {}) };
    restoredContactLine = true;
  }
  if (restoredContactLine && rubric?.kind === "paragraph") {
    // Reapply the authored two-line outline within one native line pitch.
    // No line breaks are inserted, so the title remains editable as one run.
    rubric.rightIndentMm = fromTwips(Math.round((rubric.exactLineHeightPt! + 0.65) * 20));
  }
}

/** Only normalize the volatile native name-line pitch when a photographed
 * opening is absent and the shared reading story has room for both fonts. */
export function projectMeasuredShortSidebarName(part: DocumentPart, flow: Flow) {
  const proof = flow.sidebarShortName;
  if (!proof || part.id !== "cv" || part.layout.mode !== "sidebar" ||
      flow.pages !== 1 || flow.freeReference || flow.tightPages?.includes(1)) return;
  const table = part.blocks.find((b) => b.id === "cv.sidebar");
  if (table?.kind !== "table" || table.position || table.rows.length !== 1 ||
      table.rows[0].cells.length !== 3 || table.rows[0].cellRowSpans) return;
  const lane = part.layout.side === "right" ? 0 : 2;
  const contents = walkBlocks(table.rows[0].cells[lane]);
  const name = contents.find((b) => b.id === "cv.person.name");
  const heading = contents.find((b) => b.id === "cv.section.erfahrung.heading");
  if (name?.kind !== "paragraph" || name.exactLineHeightPt !== undefined || name.list ||
      name.flowSurface || name.align !== "left" || name.runs.length < 1 || name.runs.length > 3 ||
      !sameText(name.runs.map(r=>r.text).join("").trim().replace(/\s+/g," "), proof.text) ||
      heading?.kind !== "paragraph" || !heading.flowSurface?.rule || heading.runs.length !== 1 ||
      !sameText(heading.runs[0].text, proof.rubric) ||
      !heading.rightIndentMm || heading.rightIndentMm < 4 ||
      heading.flowSurface.rule.gapMm < 1.5) return;
  const max = Math.max(...name.runs.map((r) => Math.round(r.style.sizePt * 2) / 2));
  const stable = Math.round(max * 0.9 * 20) / 20;
  const lowerHalfPoints = Math.min(6, Math.max(3, Math.round(max * 0.154)));
  const dropPt = lowerHalfPoints / 2;
  const intrinsic = name.lineHeight * max * (name.fontLineHeightFactor ?? 1);
  if (!Number.isFinite(intrinsic) || !Number.isFinite(proof.glyphHeightPerPt) ||
      max < 26 || max > 36 || intrinsic - stable < 1.5 || intrinsic - stable > 6 ||
      stable < proof.glyphHeightPerPt * max + dropPt + 0.8 ||
      proof.authoredPitchPt < stable + 1 || name.afterMm < 4)
    return;
  name.exactLineHeightPt = stable;
  // Keep the visible glyph near the prepared authored baseline; the
  // existing after-gap reserves the descent even after Word editing.
  for (const run of name.runs)
    run.style = {...run.style, baselineLiftHalfPt: -lowerHalfPoints};
  // Less than half a millimetre merely recovers native half-point rounding;
  // keep the rule at its original measured physical position.
  heading.rightIndentMm -= 25 * 25.4 / 1440;
}

/** In an airy one-page photo sidebar, replace the engine-dependent auto
 * lead of the independently editable name with its authored line pitch.
 * The preserved gap and measured width leave room for the name and rubric. */
export function projectMeasuredPhotoSidebarNamePitch(part: DocumentPart, flow: Flow) {
  const proof = flow.photoSidebarNamePitch;
  if (!proof || part.id !== "cv" || part.layout.mode !== "sidebar" ||
      part.layout.side !== "left" || flow.pages !== 1 || flow.freeReference ||
      ![proof.gapPt, proof.leadingPt, proof.sizePt, proof.textWidthPt].every(Number.isFinite) ||
      proof.gapPt < 23 || proof.gapPt > 30 || proof.leadingPt < 34 || proof.leadingPt > 37 ||
      proof.sizePt < 34 || proof.sizePt > 38 || proof.textWidthPt < 75) return;
  const table = part.blocks.find((b) => b.id === "cv.sidebar");
  if (table?.kind !== "table" || table.position || table.rows.length !== 1 ||
      table.rows[0].cells.length !== 3 || table.rows[0].cellRowSpans ||
      table.rows[0].spanContactColumns) return;
  const main = table.rows[0].cells[2];
  const name = main.find((b) => b.id === "cv.person.name");
  const school = main.find((b) => b.id === "cv.section.schule");
  const rubric = school?.kind === "section" ? school.heading ??
    walkBlocks(school.blocks).find((b) => b.id === "cv.section.schule.heading") : undefined;
  if (name?.kind !== "paragraph" || rubric?.kind !== "paragraph" || rubric.runs.length !== 1 ||
      !sameText(rubric.runs[0].style.allCaps
        ? rubric.runs[0].text.toLocaleUpperCase("de-CH") : rubric.runs[0].text, proof.school) ||
      name.exactLineHeightPt !== undefined || name.flowSurface || name.list ||
      name.align !== "left" || name.runs.length < 1 || name.runs.length > 3 ||
      name.afterMm < 7 || name.runs.some((r) => !r.style.bold ||
        r.style.italic || r.style.baselineLiftHalfPt || r.style.horizontalScalePct) ||
      !sameText(name.runs.map((r) => r.text).join("").trim().replace(/\s+/g, " "), proof.name)) return;
  const p = part.page;
  const width = table.widthMm ?? p.widthMm - p.margins.left - p.margins.right - (table.indentMm ?? 0);
  const mainWidthPt = tableColumnWidths(table, width)[2] / ptsToMm;
  const largest = Math.max(...name.runs.map((r) => r.style.sizePt));
  const linePt = Math.floor(proof.leadingPt);
  if (!Number.isFinite(mainWidthPt) || largest < 30 || largest > 35 ||
      linePt < largest + 1.5 || linePt > largest + 4 ||
      proof.textWidthPt > (mainWidthPt - 14) * 0.74) return;
  name.exactLineHeightPt = linePt;
}

/** Replace engine-selected leading in a measured group of flat one-line
 * rubrics if the masthead has already established exact native cadence. */
export function projectMeasuredSidebarMainHeadingPitch(part: DocumentPart, flow: Flow) {
  const proof = flow.sidebarMainHeadingPitch;
  if (part.id !== "cv" || part.layout.mode !== "sidebar" || part.layout.side !== "right" ||
    flow.pages !== 1 || flow.freeReference || !proof || proof.length !== 3 ||
    flow.tightPages?.includes(1)) return;
  const table = part.blocks.find((b) => b.id === "cv.sidebar");
  if (table?.kind !== "table" || table.position || table.rows.length !== 1 ||
    table.rows[0].cells.length !== 3 || table.rows[0].cellRowSpans || table.rows[0].spanContactColumns) return;
  const body = walkBlocks(table.rows[0].cells[0]);
  const name = body.find((b) => b.id === "cv.person.name");
  if (name?.kind !== "paragraph" || !name.exactLineHeightPt || name.exactLineHeightPt < 28) return;
  const changes: { row: Paragraph; pitch: number }[] = [];
  const ids = ["cv.section.schule.heading", "cv.section.erfahrung.heading", "cv.section.referenzen.heading"];
  for (const [i, m] of proof.entries()) {
    const row = body.find((b) => b.id === m.id);
    if (m.id !== ids[i] || row?.kind !== "paragraph" || row.exactLineHeightPt !== undefined ||
      row.role !== "heading" || row.align !== "left" || row.list || row.runs.length !== 1 ||
      !row.flowSurface?.rule || row.flowSurface.paddingYMm !== 0 ||
      ![m.sourceLeadingPt, m.sourceSizePt, m.sourceBoxPt].every(Number.isFinite) ||
      m.sourceSizePt < 11 || m.sourceSizePt > 14 || m.sourceLeadingPt / m.sourceSizePt < 1.08 ||
      m.sourceLeadingPt / m.sourceSizePt > 1.15 || m.sourceBoxPt < 10 || m.sourceBoxPt > 14 ||
      !sameText(row.runs[0].style.allCaps ? row.runs[0].text.toLocaleUpperCase("de-CH") : row.runs[0].text, m.text))
      return;
    const size = Math.round(row.runs[0].style.sizePt * 2) / 2;
    const pitch = Math.round((m.sourceLeadingPt * size / m.sourceSizePt - 0.35) * 2) / 2;
    if (size < 9.5 || size > 12 || !Number.isFinite(pitch) || pitch < size + 0.5 || pitch > size + 1.65) return;
    changes.push({ row, pitch });
  }
  for (const {row, pitch} of changes) row.exactLineHeightPt = pitch;
}

/** Project the name and its neighbouring headings as one compact opening.
 * These two kinds of automatic line height respond differently to a fallback
 * face in Word. Keep the authored space and all following text in native flow. */
export function projectMeasuredSidebarCompactOpeningPitch(part: DocumentPart, flow: Flow) {
  const m = flow.sidebarCompactOpeningPitch;
  if (part.id !== "cv" || part.layout.mode !== "sidebar" ||
    !m || flow.pages < 1 || flow.pages > 2 || flow.freeReference ||
    m.headingFields.length !== (flow.pages === 1 ? 3 : 2) || !m.name.trim() ||
    ![m.nameSizePt, m.nameWidthPt, m.gapPt].every(Number.isFinite) ||
    m.nameSizePt < 34 || m.nameSizePt > 38 || m.gapPt < 9.6 || m.gapPt > 11.3) return;
  const n = part.blocks.findIndex((b) => b.id === "cv.sidebar");
  const table = part.blocks[n];
  if (table?.kind !== "table" || table.position || table.rows.length !== 1 ||
    table.rows[0].cells.length !== 3 || table.rows[0].cellRowSpans || table.rows[0].spanContactColumns) return;
  if (flow.pages === 2) {
    const seam = part.blocks[n + 1];
    if (seam?.kind !== "page-break" || !seam.pageBreakBefore || seam.id !== "cv.sidebar.page-break" ||
        part.blocks[n + 2]?.id !== "cv.sidebar.continuation") return;
  }
  const lane = part.layout.side === "right" ? 0 : 2;
  const body = walkBlocks(table.rows[0].cells[lane]);
  const name = body.find((b) => b.id === "cv.person.name");
  if (name?.kind !== "paragraph" || name.exactLineHeightPt !== undefined || name.role !== "heading" ||
    name.flowSurface || name.list || name.runs.length < 1 || name.runs.length > 3 ||
    name.align !== "left" || name.runs.some((r) => !r.style.bold || r.style.italic ||
      r.style.baselineLiftHalfPt || r.style.horizontalScalePct) ||
    !sameText(name.runs.map((r) => r.text).join("").trim().replace(/\s+/g, " "), m.name)) return;
  const {page} = part;
  const tableWidth = table.widthMm ?? page.widthMm - page.margins.left - page.margins.right - (table.indentMm ?? 0);
  if (!Number.isFinite(tableWidth)) return;
  const lanePt = tableColumnWidths(table, tableWidth)[lane] / ptsToMm;
  const namePt = Math.round(Math.max(...name.runs.map((r) => r.style.sizePt)) * 2) / 2;
  const gapPt = Math.floor(m.gapPt);
  const reduction = name.afterMm / ptsToMm - gapPt;
  if (namePt < 31 || namePt > 34 || reduction < 1.2 || reduction > 3 ||
    m.nameWidthPt > lanePt * 0.71) return;
  const ids = ["cv.section.schule.heading", "cv.section.erfahrung.heading", "cv.section.referenzen.heading"];
  const rows: { row: Paragraph; pitch: number }[] = [];
  for (const [i, field] of m.headingFields.entries()) {
    const row = body.find((b) => b.id === field.id);
    if (field.id !== ids[i] || row?.kind !== "paragraph" || row.exactLineHeightPt !== undefined ||
        row.role !== "heading" || row.align !== "left" || row.list || row.runs.length !== 1 ||
        !row.flowSurface?.rule || row.flowSurface.paddingYMm !== 0 ||
        ![field.leadingPt, field.nominalSizePt].every(Number.isFinite) ||
        field.nominalSizePt < 11 || field.nominalSizePt > 14 ||
        field.leadingPt / field.nominalSizePt < 1.04 || field.leadingPt / field.nominalSizePt > 1.12)
      return;
    const run = row.runs[0];
    if (!sameText(run.style.allCaps ? run.text.toLocaleUpperCase("de-CH") : run.text, field.text)) return;
    const size = Math.round(run.style.sizePt * 2) / 2;
    const pitch = Math.round(field.leadingPt * size / field.nominalSizePt);
    if (size < 9.5 || size > 12 || ![size, pitch].every(Number.isFinite) || pitch < size + 0.5 || pitch > size + 1.5)
      return;
    rows.push({ row, pitch });
  }
  name.exactLineHeightPt = namePt;
  name.afterMm = gapPt * ptsToMm;
  for (const {row, pitch} of rows) row.exactLineHeightPt = pitch;
}

/** Give the padded headings their visible editable rhythm after the photo
 * masthead is proven. The last heading owns the residual lead to references. */
export function projectMeasuredSidebarPaddedMainPitch(part: DocumentPart, flow: Flow) {
  const m = flow.sidebarPaddedMainPitch;
  if (part.id !== "cv" || part.layout.mode !== "sidebar" || part.layout.side !== "left" ||
    flow.pages !== 1 || flow.freeReference || flow.tightPages?.includes(1) ||
    !m || m.length !== 3 || !flow.photoSidebarNamePitch) return;
  const main = part.blocks.find((b) => b.id === "cv.sidebar");
  if (main?.kind !== "table" || main.position || main.rows.length !== 1 ||
    main.rows[0].cells.length !== 3 || main.rows[0].cellRowSpans || main.rows[0].spanContactColumns) return;
  const body = walkBlocks(main.rows[0].cells[2]);
  const name = body.find((b) => b.id === "cv.person.name");
  if (name?.kind !== "paragraph" || !name.exactLineHeightPt ||
      Math.abs(name.exactLineHeightPt - flow.photoSidebarNamePitch.leadingPt) >= 1) return;
  const ids = ["cv.section.schule.heading","cv.section.erfahrung.heading","cv.section.referenzen.heading"];
  const rows: {row: Paragraph; pitch: number; extra: number}[] = [];
  for (const [i, title] of m.entries()) {
    const row = body.find((b) => b.id === title.id);
    if (title.id !== ids[i] || row?.kind !== "paragraph" || row.exactLineHeightPt !== undefined ||
      row.role !== "heading" || row.list || row.align !== "left" || row.runs.length !== 1 ||
      !row.flowSurface?.rule || row.flowSurface.paddingYMm !== 0 ||
      ![title.leadingPt, title.boxPt].every(Number.isFinite) ||
      title.leadingPt < 12.5 || title.leadingPt > 13.6 || title.boxPt - title.leadingPt < 4.5 ||
      title.boxPt - title.leadingPt > 7.5) return;
    const run = row.runs[0];
    if (!sameText(run.style.allCaps ? run.text.toLocaleUpperCase("de-CH") : run.text, title.text)) return;
    const pitch = Math.ceil(title.leadingPt);
    const extra = i === 2 ? Math.round(title.boxPt - title.leadingPt) / 2 : 0;
    if (pitch < run.style.sizePt + 1.5 || pitch > run.style.sizePt + 3.5 || extra > 4) return;
    rows.push({ row, pitch, extra });
  }
  for (const {row, pitch, extra} of rows) {
    row.exactLineHeightPt = pitch;
    row.afterMm += extra * ptsToMm;
  }
}

/** Move just the values to their visible position within the same cells. */
export function projectStudioSidebarLevels(part:DocumentPart, flow:Flow) {
  const m=flow.studioSidebarLevels;
  if(!m || part.id!=="cv" || part.layout.mode!=="classic" ||
      flow.pages!==1 || flow.freeReference || m.fields.length!==2) return;
  const sections=walkBlocks(part.blocks).filter((b)=>b.id==="cv.section.sprachen");
  if(sections.length!==1) return;
  const section=sections[0];
  if(section?.kind!=="section" || section.blocks.length!==2 || section.contentIndentMm ||
    section.width!=="full") return;
  const picks:{p:Paragraph; offset:number}[]=[];
  for(const [i,row] of section.blocks.entries()){
    const proof=m.fields[i];
    if(row.kind!=="entry" || row.id!==proof.id || row.blocks.length!==1) return;
    const t=row.blocks[0];
    if(t.kind!=="table" || t.id!==row.id+".languageRow" || t.position || t.rows.length!==1 ||
      t.rows[0].cells.length!==2 || t.rows[0].cellRowSpans || t.rows[0].spanContactColumns ||
      t.rows[0].cells.some(c=>c.length!==1) || t.rows[0].cellDecorations ||
      !t.columnWidthsMm || t.columnWidthsMm[0]==null || t.decoration?.paddingXMm) return;
    const [l,v]=t.rows[0].cells.map(c=>c[0]);
    if(l.kind!=="paragraph" || v.kind!=="paragraph" || l.id!==row.id+".name" ||
      v.id!==row.id+".level" || l.indentMm || !v.indentMm || v.runs.length!==1 || l.runs.length!==1 ||
      l.list || v.list || l.flowSurface || v.flowSurface || v.align!=="left" ||
      !sameText(l.runs[0].text,proof.name) || !sameText(v.runs[0].text,proof.level)) return;
    const offset=fromTwips(Math.round(m.offsetPt*20)-twips(t.columnWidthsMm[0]));
    if(!Number.isFinite(offset) || v.indentMm<4.9 || v.indentMm>5.1 ||
      offset<1.55 || offset>1.98) return;
    picks.push({p:v,offset});
  }
  if(Math.abs(picks[0].offset-picks[1].offset)>0.02) return;
  for(const {p,offset} of picks) p.indentMm=offset;
}

/** Transfer measured heading inset from the unused end of the same
 * text track. Paint and the two lane widths stay exactly where they were. */
export function projectMeasuredSidebarHeadingInsets(part: DocumentPart, flow: Flow) {
  const proof = flow.sidebarHeadingInsets;
  if (!proof || proof.length !== 5 || part.layout.mode !== "sidebar" ||
    part.id !== "cv" || part.layout.side !== "left" || flow.pages !== 1 || flow.freeReference)
    return;
  const table = part.blocks.find((b) => b.id === "cv.sidebar");
  if (table?.kind !== "table" || table.position || table.rows.length !== 1 ||
    table.rows[0].cells.length !== 3 || table.rows[0].cellRowSpans ||
    table.rows[0].spanContactColumns) return;
  const edits: { p: Paragraph; lead: number; tail: number }[] = [];
  for (const [index, observed] of proof.entries()) {
    const key = ["sprachen", "staerken", "schule", "erfahrung", "referenzen"][index];
    const id = `cv.section.${key}.heading`;
    const p = walkBlocks(table.rows[0].cells[index < 2 ? 0 : 2]).find((b) => b.id === id);
    if (id !== observed.id || p?.kind !== "paragraph" || p.role !== "heading" ||
      p.align !== "left" || p.runs.length !== 1 || p.list || p.bottomRule ||
      p.leadingRule || p.ruleColor || p.measuredInlineRule || p.indentMm ||
      p.flowSurface?.variant !== "rule" || p.flowSurface.paintIndentMm !== undefined ||
      !sameText(p.runs[0].text.toLocaleUpperCase("de-CH"), observed.text.toLocaleUpperCase("de-CH")) ||
      !Number.isFinite(observed.insetPt) || observed.insetPt < 8.5 || observed.insetPt > 10.4 ||
      !p.rightIndentMm || !Number.isFinite(p.rightIndentMm)) return;
    const lead = Math.round(observed.insetPt * 20);
    const tail = twips(p.rightIndentMm);
    if (tail - lead < 280) return;
    edits.push({ p, lead, tail });
  }
  for (const { p, lead, tail } of edits) {
    p.flowSurface!.paintIndentMm = 0;
    p.indentMm = fromTwips(lead);
    p.rightIndentMm = fromTwips(tail - lead);
  }
}

/** Reassign only the padded two-line hobby heading's missing inner gap.
 * The hobby group owns that gap; the line after it returns the same space. */
export function projectMeasuredSidebarPaddedHobbyLead(part: DocumentPart, flow: Flow) {
  const m = flow.sidebarPaddedHobbyLead;
  if (part.id !== "cv" || part.layout.mode !== "sidebar" || part.layout.side !== "left" ||
    flow.pages !== 1 || !flow.photoSidebarNamePitch || !flow.sidebarPaddedMainPitch ||
    flow.freeReference || !m || !Number.isFinite(m.boxPt) || m.boxPt < 28 || m.boxPt > 33) return;
  const t = part.blocks.find((b) => b.id === "cv.sidebar");
  if (t?.kind !== "table" || t.position || t.rows.length !== 1 || t.rows[0].cells.length !== 3 ||
    t.rows[0].cellRowSpans || t.rows[0].spanContactColumns) return;
  const b = walkBlocks(t.rows[0].cells[0]);
  const h = b.find((p) => p.id === "cv.section.hobbys.heading");
  const a = b.find((p) => p.id === m.first.id);
  const z = b.find((p) => p.id === m.second.id);
  if (h?.kind !== "paragraph" || a?.kind !== "paragraph" || z?.kind !== "paragraph" ||
    !m.first.id.startsWith("cv.entry.hobbys:") || !m.second.id.startsWith("cv.entry.hobbys:") ||
    b.indexOf(h) + 1 !== b.indexOf(a) || b.indexOf(a) + 1 !== b.indexOf(z) ||
    h.align !== "left" || h.runs.length !== 1 || a.runs.length !== 1 || z.runs.length !== 1 ||
    h.list || !h.exactLineHeightPt || h.exactLineHeightPt < 10.5 || h.exactLineHeightPt > 12.5 ||
    !a.exactLineHeightPt || a.exactLineHeightPt !== z.exactLineHeightPt ||
    !sameText(h.runs[0].style.allCaps ? h.runs[0].text.toLocaleUpperCase("de-CH") : h.runs[0].text, m.title) ||
    !sameText(a.runs[0].text, m.first.text) || !sameText(z.runs[0].text, m.second.text)) return;
  const missing = Math.round((m.boxPt - 2 * h.exactLineHeightPt) * 10) / 20;
  if (missing < 3 || missing > 4.75 || z.afterMm / ptsToMm - missing < 4) return;
  h.afterMm += missing * ptsToMm;
  z.afterMm -= missing * ptsToMm;
}

/** Preserve the paired contact-to-rubric cadence and an observed wrapped
 * heading in the same native sidebar story. No hard line breaks in text. */
export function projectMeasuredNarrowSidebarRhythm(part: DocumentPart, flow: Flow) {
  const proof = flow.narrowSidebarRhythm;
  if (!proof || part.id !== "cv" || part.layout.mode !== "sidebar" || part.layout.side !== "left" ||
      flow.pages !== 1 || flow.freeReference) return;
  const rail = part.blocks.find((block) => block.id === "cv.sidebar");
  if (rail?.kind !== "table" || rail.position || rail.rows.length !== 1 ||
    rail.rows[0].cells.length !== 3 || rail.rows[0].cellRowSpans) return;
  const lane = walkBlocks(rail.rows[0].cells[0]);
  const [birth, language, hobbies, strength] = [
    "cv.person.geburtsdatum", "cv.section.sprachen.heading",
    "cv.section.hobbys.heading", "cv.section.staerken.heading",
  ].map((id) => lane.find((block) => block.id === id));
  if (birth?.kind !== "paragraph" || language?.kind !== "paragraph" ||
      hobbies?.kind !== "paragraph" || strength?.kind !== "paragraph" ||
      !birth.exactLineHeightPt || !birth.runs.map((r) => r.text).join("").endsWith(proof.birthText) ||
      lane.indexOf(birth) >= lane.indexOf(language) ||
      lane.slice(lane.indexOf(birth) + 1, lane.indexOf(language)).some((b) => b.kind === "paragraph") ||
      lane.indexOf(language) >= lane.indexOf(hobbies) ||
      lane.indexOf(hobbies) >= lane.indexOf(strength) ||
      ![language, hobbies].every((heading) => heading.align === "left" && heading.runs.length === 1 &&
        heading.role === "heading" && !heading.list) ||
      language.flowSurface?.variant !== "rule" || language.flowSurface.spacingOwner !== "previous-block" ||
      language.flowSurface.paddingYMm !== 0 || hobbies.flowSurface ||
      !sameText(language.runs[0].text.toUpperCase(), proof.languageTitle.toUpperCase()) ||
      !sameText(hobbies.runs[0].text.toUpperCase(), proof.hobbyTitle.toUpperCase()) ||
      !hobbies.bottomRule || hobbies.rightIndentMm || hobbies.exactLineHeightPt === undefined ||
      hobbies.exactLineHeightPt < 9 || hobbies.exactLineHeightPt > 13 ||
      !Number.isFinite(proof.contactToLanguagesPt) || !Number.isFinite(proof.sideWidthMm) ||
      proof.contactToLanguagesPt < 15 || proof.contactToLanguagesPt > 21 ||
      proof.sideWidthMm < 33 || proof.sideWidthMm > 46) return;
  const desiredLead = proof.contactToLanguagesPt - language.runs[0].style.sizePt - 0.4;
  const twipLead = Math.round(desiredLead * 20);
  // Guard against writing extra space into an unrelated paragraph chain.
  if (twipLead < 135 || twipLead > 174 || language.beforeMm > fromTwips(35) ||
      birth.afterMm < fromTwips(55) || birth.afterMm > fromTwips(115)) return;
  const main = walkBlocks(rail.rows[0].cells[2]);
  const mainIds = ["cv.section.schule.heading", "cv.section.erfahrung.heading", "cv.section.referenzen.heading"];
  const headings = mainIds.map((id, index) => {
    const field = proof.mainTitles[index], b = main.find((item) => item.id === id);
    if (b?.kind !== "paragraph" || b.align !== "left" || b.list ||
      b.runs.length !== 1 || !b.runs[0].style.bold || b.runs[0].style.italic ||
      b.role !== "heading" || b.exactLineHeightPt !== undefined || b.minimumLineHeightPt !== undefined ||
      b.flowSurface?.variant !== "rule" || b.flowSurface.spacingOwner !== "previous-block" ||
      b.flowSurface.paddingYMm !== 0 || !field || field.id !== id ||
      !sameText(field.text.toUpperCase(), b.runs[0].text.toUpperCase())) return;
    const size = b.runs[0].style.sizePt;
    if (!Number.isFinite(size) || !Number.isFinite(field.sizePt) ||
        size < 10.3 || size > 11.1 || Math.abs(size - field.sizePt) > 0.25) return;
    // Keep the compact glyph size; give all three proven thin rubrics a
    // common exact cadence instead of the fallback face's taller auto lines.
    return { b, pitch: Math.round(size * 0.89 * 20) / 20 };
  });
  if (headings.some((p) => !p)) return;
  for (const row of headings) if (row) row.b.exactLineHeightPt = row.pitch;
  // The preceding editable contact paragraph owns this spacing; a rule
  // with a previous-block spacing owner must keep its own beforeMm at zero.
  birth.afterMm = fromTwips(twipLead);
  hobbies.rightIndentMm = fromTwips(Math.round((hobbies.exactLineHeightPt + 2.6) * 20));
}

/** A separately page-anchored portrait and its editable contact story
 * share the measured authored gap, not the normal 3 mm fallback. */
export function projectMeasuredPhotoContactLead(part: DocumentPart, photo: CvSidebarPhotoRect | undefined) {
  if (!photo || part.id !== "cv" || part.layout.mode !== "sidebar" || part.layout.side !== "right" ||
      photo.nextTextTopMm === undefined || photo.yMm < 55 || photo.yMm > 100 ||
      photo.nextTextTopMm >= 185) return;
  const image = part.blocks.find((block) => block.id === "cv.person.photo");
  const table = part.blocks.find((b) => b.id === "cv.sidebar");
  if (image?.kind !== "image" || image.nativeOwner !== "page-picture" || !image.measuredPageAnchor ||
      !image.sourceLayout || image.wrapMode !== "none" || !image.frame ||
      table?.kind !== "table" || table.position || table.rows.length !== 1 ||
      table.rows[0].cells.length !== 3 || table.rows[0].cellRowSpans ||
      !part.blocks.some((b) => b.id === "cv.sidebar.continuation" && b.kind === "table")) return;
  const extent = imageZoneExtent(image);
  if (Math.abs(image.sourceLayout.xMm - photo.xMm) > 0.25 ||
      Math.abs(image.sourceLayout.yMm - photo.yMm) > 0.25 ||
      Math.abs(extent.heightMm - photo.heightMm) > 1.5) return;
  const side = walkBlocks(table.rows[0].cells[2]);
  if (side.filter((b) => b.kind === "section").map((b) => b.id).join("|") !== "cv.section.person") return;
  const heading = side.find((b) => b.id === "cv.section.person.heading");
  if (heading?.kind !== "paragraph" || heading.beforeMm !== 0 || !heading.exactLineHeightPt ||
      heading.flowSurface || heading.bottomRule || heading.leadingRule || heading.runs.length !== 1) return;
  const normalGap = 3 + 2 * extent.borderOutsetMm;
  const extra = photo.nextTextTopMm - photo.yMm - photo.heightMm - normalGap;
  if (!Number.isFinite(extra) || extra < 1.4 || extra > 3) return;
  heading.beforeMm = Math.min(extra, 2.5);
}

/** Restore a measured one-line birth date in the narrow left photo rail.
 * Reclaim the redundant native line but leave the following text positions
 * untouched: the original line budget is transferred to before/after. */
export function projectMeasuredSidebarBirthLine(
  part: DocumentPart,
  flow: Flow,
  preserveContactOpening = false,
) {
  const m = flow.sidebarBirthRun;
  if (!m || flow.pages !== 1 || part.id !== "cv" || part.layout.mode !== "sidebar" ||
    part.layout.side !== "left" || flow.freeReference) return;
  const parent = part.blocks.find((b) => b.id === "cv.sidebar");
  if (parent?.kind !== "table" || parent.position || parent.rows.length !== 1 ||
    parent.rows[0].cells.length !== 3 || parent.rows[0].cellRowSpans ||
    parent.rows[0].spanContactColumns) return;
  const rails = parent.rows[0].cells[0];
  const rail = rails[0];
  if (rails.length !== 1 || rail.kind !== "table" || rail.id !== "cv.sidebar.side-story" ||
    rail.rows.length !== 1 || rail.rows[0].cells.length !== 1 ||
    rail.position || rail.rows[0].cellRowSpans || rail.rows[0].spanContactColumns ||
    rail.decoration?.paddingXMm || rail.rows[0].cellDecorations?.[0]?.paddingXMm) return;
  const blocks = rail.rows[0].cells[0];
  const contact = blocks.find((b) => b.id === "cv.section.person");
  const next = blocks.find((b) => b.id === "cv.section.sprachen");
  if (contact?.kind !== "section" || contact.width !== "full" || contact.contentIndentMm ||
    next?.kind !== "section" || !next.heading || next.heading.beforeMm !== 0 ||
    next.heading.flowSurface?.paddingYMm ||
    Math.abs((next.heading.exactLineHeightPt ?? 0) - 11.8) > 0.05) return;
  const date = contact.blocks.at(-1), email = contact.blocks.at(-2);
  if (date?.kind !== "paragraph" || email?.kind !== "paragraph" ||
    date.id !== "cv.person.geburtsdatum" || email.id !== "cv.person.email" ||
    date.beforeMm !== 0 || date.align !== "left" || date.list || date.flowSurface ||
    date.indentMm || date.rightIndentMm || date.runs.length !== 1 ||
    email.runs.length !== 1 || !sameText(email.runs[0].text, m.email) ||
    Math.abs((date.exactLineHeightPt ?? 0) - 13.55) > 0.05 ||
    Math.abs((email.exactLineHeightPt ?? 0) - 14) > 0.05 ||
    Math.abs(twips(email.afterMm) - 113) > 1 || Math.abs(twips(date.afterMm) - 142) > 1)
    return;
  const { style, text } = date.runs[0];
  if (!sameText(text, m.text) || !style.bold || style.italic || style.allCaps ||
    style.trackingPt || style.horizontalScalePct || Math.round(style.sizePt * 2) !== 23)
    return;
  const page = part.page.widthMm - part.page.margins.left - part.page.margins.right;
  const width = parent.widthMm ?? page - (parent.indentMm ?? 0);
  const edge = parent.rows[0].cellDecorations?.[0];
  if (!edge) return;
  const padding = parent.decoration?.paddingXMm ?? 2;
  const usable = tableColumnWidths(parent, width)[0] -
    (edge.paddingLeftMm ?? edge.paddingXMm ?? padding) -
    (edge.paddingRightMm ?? edge.paddingXMm ?? padding);
  const capacityPt = (rail.widthMm ?? usable - (rail.indentMm ?? 0)) / ptsToMm;
  const advances = m.advancePerPt.map((x) => x * 11.5);
  if (capacityPt < 134 || capacityPt > 136 ||
    m.advancePerPt.length !== 2 || advances.some((x) => !Number.isFinite(x) || x < capacityPt + 0.3) ||
    Math.max(...advances) * 0.9 > capacityPt + 0.45 ||
    Math.max(...advances) * 0.92 < capacityPt ||
    ![m.emailToDatePt,m.sourceDateOffsetPt].every(Number.isFinite) ||
    m.emailToDatePt < 19.15 || m.emailToDatePt > 20.5 ||
    m.sourceDateOffsetPt < 76 || m.sourceDateOffsetPt > 82) return;
  const oldLine = Math.round(date.exactLineHeightPt! * 20);
  const transfer = Math.round(oldLine * (145 / 271));
  date.runs[0].style = { ...style, horizontalScalePct: 90 };
  date.beforeMm = fromTwips(twips(email.afterMm) + transfer);
  date.afterMm = fromTwips(twips(date.afterMm) + oldLine - transfer);

  // The restored birth line owns a native opening reserve. If the stacked
  // contact fields already have their authored internal pitch, spend only
  // the excess reserve before the address rather than after the email.
  // This keeps the birth date and the next rubric at their existing y.
  if (!preserveContactOpening) return;
  const title = contact.heading;
  const contactIds = ["address", "place", "phone", "email", "geburtsdatum"];
  if (!title || title.id !== "cv.section.person.heading" ||
      title.role !== "heading" || title.runs.length !== 1 || title.list ||
      title.flowSurface?.paddingYMm || title.bottomRule ||
      title.beforeMm !== 0 || Math.abs(twips(title.afterMm) - 34) > 1 ||
      contact.blocks.length !== contactIds.length || contact.blocks.some((line, index) =>
        line.kind !== "paragraph" || line.id !== "cv.person." + contactIds[index] ||
        line.runs.length !== 1 || line.align !== "left" || line.list || !!line.flowSurface ||
        (index < 4 && (line.beforeMm !== 0 ||
          Math.abs((line.exactLineHeightPt ?? 0) - 14) > 0.05)))) return;
  const nativePitchPt = twips(date.beforeMm) / 20 + date.exactLineHeightPt!;
  const balance = Math.round((nativePitchPt - m.emailToDatePt) * 20);
  const remaining = twips(date.beforeMm) - balance;
  if (balance < 122 || balance > 138 ||
      remaining < twips(email.afterMm) + 8) return;
  title.afterMm = fromTwips(twips(title.afterMm) + balance);
  date.beforeMm = fromTwips(remaining);
}

/** Spend only a proven local reserve, so moving contact does not move later rubrics. */
export function projectLeftContactPhase(part:DocumentPart, flow:Flow) {
  const proof=flow.authoredSidebarContactPhase;
  if(!proof || part.id!=="cv" || part.layout.mode!=="sidebar" || part.layout.side!=="left" ||
    flow.pages!==1 || flow.freeReference || !Number.isFinite(proof.insetPt)) return;
  const frame=part.blocks.find(b=>b.id==="cv.sidebar");
  if(frame?.kind!=="table" || frame.position || frame.rows.length!==1 ||
    frame.rows[0].cells.length!==3 || frame.rows[0].cellRowSpans) return;
  const side=frame.rows[0].cells[0], rail=side[0];
  if(side.length!==1 || rail?.kind!=="table" || rail.id!=="cv.sidebar.side-story" ||
    rail.rows.length!==1 || rail.rows[0].cells.length!==1 || rail.position ||
    rail.rows[0].cellRowSpans) return;
  const story=rail.rows[0].cells[0];
  const i=story.findIndex(b=>b.id==="cv.section.person");
  const contact=story[i], next=story[i+1];
  if(contact?.kind!=="section" || next?.kind!=="section" ||
    next.id!=="cv.section.sprachen" || contact.width!=="full" || contact.contentIndentMm || !contact.heading ||
    !next.heading || contact.blocks.length!==5) return;
  const head=contact.heading, ending=contact.blocks[4];
  const ink=head.flowSurface, followingInk=next.heading.flowSurface;
  if(ink?.variant!=="rule" || ink.spacingOwner!=="origin" || ink.paddingYMm ||
    followingInk?.variant!=="rule" || followingInk.spacingOwner!=="previous-block" || followingInk.paddingYMm) return;
  if(ending?.kind!=="paragraph" || head.runs.length!==1 || head.list ||
    head.leadingRule || head.bottomRule || head.indentMm || twips(head.beforeMm)!==0 ||
    Math.abs(twips(head.afterMm)-34)>1 || Math.abs(twips(ending.afterMm)-155)>1 ||
    ending.exactLineHeightPt===undefined || Math.abs(ending.exactLineHeightPt-12.4)>.05) return;
  const native=[head,...contact.blocks,next.heading];
  if(native.some((b,j)=>{
    if(b.kind!=="paragraph" || b.id!==proof.lines[j]?.id || b.runs.length!==1 ||
      b.list || (j>0 && j<6 && b.flowSurface)) return true;
    const authored=proof.lines[j].text.toLocaleLowerCase("de-CH");
    const text=b.runs[0].text.toLocaleLowerCase("de-CH");
    return !sameText(j===5?text.replace(/^geburtsdatum:\s*/,""):text,authored);
  })) return;
  // The rail owns the opening gap of its first ruled heading. Preserve that
  // ownership and spend an equal amount of the contact group's closing gap.
  const decor=rail.rows[0].cellDecorations?.[0];
  if (!decor || decor.paddingTopMm===undefined ||
    Math.abs(twips(decor.paddingTopMm)-1870)>1 || twips(decor.paddingBottomMm ?? 0)!==0 ||
    ink.paintIndentMm!==undefined) return;
  const moved=85;
  decor.paddingTopMm=fromTwips(twips(decor.paddingTopMm)+moved);
  head.indentMm=fromTwips(Math.min(185,Math.round(proof.insetPt*20)));
  ink.paintIndentMm=0;
  ending.afterMm=fromTwips(twips(ending.afterMm)-moved);
}
