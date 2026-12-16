import { measureCvAuthoredLastLine } from "./docx-next/cv-studio-manual-break";
import { cvNativeSecondaryInkRole } from "./docx-next/cv-dated-neutral-ink";
import { measureStudioCvContactRail } from "@/lib/studio-letter-rail";
import type { SidebarStrengthCadence } from "./docx-next/cv-sidebar-strength-cadence";
import { CONTACT_GRID_IDS } from "./docx-next/cv-classic-contact-grid-fit";
import { CV_CONTACT_INK_IDS, type CvContactInk } from "./docx-next/cv-sidebar-contact-ink";
import { readAuthoredListTracks } from "./docx-next/cv-authored-list-track";
import { readCvDateBackdrops } from "./docx-next/cv-date-backdrop";
import { measureCvAuthoredNaturalWrap } from "./docx-next/cv-two-line-reading.browser";
import { CV_RIGHT_PHOTO_RUBRICS, CV_SIDEBAR_HEADING_LANES } from "./docx-next/cv-sidebar-heading-cadence";
import { measureCvMultilineReading, measureCvTwoLineReading } from "./docx-next/cv-two-line-reading.browser";
import { measureVisibleCvText } from "./cv-measure-visible-text.browser";
import type { CvReadingTrack } from "./cv-layout-plan";
import { CV_WORD_MEASUREMENT_FACES as CLASSIC_WORD_MEASUREMENT_FACES, measureSingleLineCvDate, measureWrappedSparseSchoolDate } from "./docx-next/cv-date-advance.browser";
import { readCvMasonryColumns } from "./docx-next-interior-metrics.browser";
import { hasReviewedDefaultOnlyStraightRubrics, registeredAppCvProfile } from "./docx-next/templates";
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import { CvCanvas } from "@/components/cv/CvCanvas";
import { cvSectionLayout, cvSectionOrder } from "@/components/cv/types";
import { FONT_STACKS } from "@/components/cover/types";
import { resolveDossierChromeSnapshot } from "./dossier-resolved-chrome";
import type { DossierAppSnapshot } from "./docx-next/source";
import {
  interiorMetricsKey,
  type ClassicCvBodyMetrics,
  type CvPersonalHeaderMetrics,
  type InteriorTextMetrics,
} from "./docx-next/interior-metrics";
import { cvDocumentZoom, cvReadingFlowZoom } from "./docx-next-cv-zoom.browser";
import { isolateMeasurementZoom } from "./docx-next-measurement-host.browser";
import { briefFontTextSupported } from "./docx-next/brief-fonts.browser";

const mm = (px: number) => (px * 25.4) / 96;

/** Measure the actual Web header's columns and text roles at the app boundary.
 * No PDF renderer, page screenshots, template-name geometry or fixed row heights.
 */
export async function captureCvPersonalHeaderMetrics(
  source: DossierAppSnapshot,
  profile: string,
  options: { allowMeasuredAutoPortrait?: true } = {},
): Promise<CvPersonalHeaderMetrics | undefined> {
  const personLayout = cvSectionLayout(source.cv.data, "person");
  if (
    source.settings.cvLayout !== "classic" ||
    source.cv.design.useElements ||
    cvSectionOrder(source.cv.data)[0] !== "person" ||
    personLayout.page !== 1 ||
    personLayout.width !== "full" ||
    personLayout.positioning !== "flow" ||
    personLayout.packing !== "rows"
  )
    return;
  if (
    (source.cv.data.person.foto && !options.allowMeasuredAutoPortrait) ||
    source.cv.design.personalInfoAligned === false
  )
    return;
  const fontKey = registeredAppCvProfile(source.cv.design.template)?.font ?? "sans";
  const wordFace = fontKey === "times" ? "Times New Roman" : "Arial";
  if (source.cv.design.font !== fontKey) return;
  if (!source.settings.chrome || !profile.startsWith(`brief-${fontKey}-v1;`))
    throw Error("DOCX Next: Persönliche Angaben benötigen frische Schriftmesswerte.");
  const measured = await withMeasuredClassicCv(source, (host) => {
    const header = host.querySelector<HTMLElement>("[data-cv-header]");
    const grid = header?.querySelector<HTMLElement>("[data-cv-contact-grid]");
    if (!header || !grid || getComputedStyle(grid).display !== "grid") return;
    // Bounding rectangles include editor preview transforms. CSS grid tracks
    // retain physical document geometry; exporting transformed widths wrapped
    // labels even though their unscaled Web text fitted on one line.
    const gridCss = getComputedStyle(grid);
    const firstTrackPx = parseFloat(gridCss.gridTemplateColumns);
    const columnGapPx = parseFloat(gridCss.columnGap) || 0;
    if (!Number.isFinite(firstTrackPx) || firstTrackPx <= 0) return;
    if (options.allowMeasuredAutoPortrait) {
      const widthPx = parseFloat(gridCss.width);
      // Keep headroom for the native picture rail and long contact labels.
      // Optional measurements never replace a flowing fallback in tight space.
      if (!Number.isFinite(widthPx) || firstTrackPx + columnGapPx > widthPx * 0.6) return;
    }
    const value = Array.from(
      grid.querySelectorAll<HTMLElement>("[data-cv-contact-value], [data-cv-personal-value]"),
    ).find((el) => el.getBoundingClientRect().left > grid.getBoundingClientRect().left + 1);
    if (!value) return;
    const personalGap = grid.querySelector("[data-cv-contact-grid-gap]");
    const result: CvPersonalHeaderMetrics = {
      version: 1,
      sourceKey: interiorMetricsKey(source),
      profile,
      valueOffsetMm: mm(firstTrackPx + columnGapPx),
      personalGapMm: personalGap ? mm(parseFloat(getComputedStyle(personalGap).height) || 0) : 0,
      contactTopGapMm: Math.max(0, mm(parseFloat(gridCss.marginTop) || 0)),
      paragraphs: {},
    };
    const canvas = document.createElement("canvas").getContext("2d");
    if (!canvas) throw Error("DOCX Next: Schriftmessung für persönliche Angaben fehlt.");
    const capture = (id: string, el: HTMLElement | null) => {
      if (!el) return;
      const css = getComputedStyle(el),
        text = el.textContent ?? "";
      if (!briefFontTextSupported(text))
        throw Error("DOCX Next: Nicht unterstützte persönliche Schriftzeichen.");
      const weight = Number(css.fontWeight);
      canvas.font = `${weight} 48px ${css.fontFamily}`;
      const actual = canvas.measureText(text).width;
      canvas.font = `${weight >= 600 ? 700 : 400} 48px ${FONT_STACKS[fontKey]}`;
      if (Math.abs(actual - canvas.measureText(text).width) > 0.001)
        throw Error("DOCX Next: Nicht unterstützte Ersatzschrift in persönlichen Angaben.");
      const channels = css.color
        .match(/[\d.]+/g)
        ?.slice(0, 3)
        .map(Number);
      if (!channels || channels.length !== 3)
        throw Error("DOCX Next: Ungültige persönliche Textfarbe.");
      const sizePt = parseFloat(css.fontSize) * 0.75;
      result.paragraphs[id] = {
        style: {
          font: wordFace,
          sizePt,
          color: channels
            .map((v) => Math.round(v).toString(16).padStart(2, "0"))
            .join("")
            .toUpperCase(),
          bold: weight >= 600,
          italic: css.fontStyle === "italic",
          underline: css.textDecorationLine.includes("underline"),
          trackingPt: (parseFloat(css.letterSpacing) || 0) * 0.75,
        },
        lineHeightPt: parseFloat(css.lineHeight) * 0.75,
        afterMm: mm(parseFloat(css.marginBottom) || 0),
      };
    };
    for (const el of grid.querySelectorAll<HTMLElement>("[data-dossier-field-id]")) {
      const id = el.dataset.dossierFieldId!;
      capture(id, el);
      if (el.hasAttribute("data-cv-personal-value"))
        capture(id + ".label", el.previousElementSibling as HTMLElement);
    }
    return result;
  });
  if (!measured) return;
  const authored = {
    ...source,
    cv: {
      ...source.cv,
      design: {
        ...source.cv.design,
        font: Object.hasOwn(source.settings, "cvPreviewFont")
          ? source.settings.cvPreviewFont
          : source.cv.design.font,
      },
    },
  };
  if (!source.cv.data.person.foto) {
    // The normalized style face is used to model Word text, not to decide
    // where the right-hand track begins in the actual authored document.
    measured.authoredTrack = await withMeasuredClassicCv(
      authored,
      (host) => {
        const grid = host.querySelector<HTMLElement>(
          '[data-cv-page="0"] [data-cv-header] [data-cv-contact-grid]',
        );
        const sheet = grid?.closest<HTMLElement>("[data-cv-page]");
        const frame = sheet?.getBoundingClientRect();
        const canvas = document.createElement("canvas").getContext("2d");
        if (!grid || !frame?.width || !canvas || getComputedStyle(grid).display !== "grid") return;
        const gridLeft = grid.getBoundingClientRect().left;
        const values = Array.from(
          grid.querySelectorAll<HTMLElement>("[data-cv-contact-value], [data-cv-personal-value]"),
        );
        const right: NonNullable<CvPersonalHeaderMetrics["authoredTrack"]>["right"] = {};
        let offsetMm: number | undefined;
        for (const value of values) {
          const id = value.dataset.dossierFieldId,
            text = value.textContent?.trim();
          const style = id && measured.paragraphs[id]?.style;
          if (
            !id ||
            !text ||
            !style ||
            source.settings.fieldStyles?.[id] ||
            value.parentElement !== grid ||
            style.trackingPt ||
            /[\r\n]/.test(text) ||
            right[id]
          )
            return;
          const range = document.createRange();
          range.selectNodeContents(value);
          const boxes = [...range.getClientRects()].filter((b) => b.width > 0);
          if (boxes.length !== 1) return;
          const offset = ((value.getBoundingClientRect().left - gridLeft) * 210) / frame.width;
          if (offset <= 0 || (offsetMm !== undefined && Math.abs(offset - offsetMm) > 0.2)) return;
          offsetMm ??= offset;
          const advancePerPt = Math.max(
            ...CLASSIC_WORD_MEASUREMENT_FACES.map((font) => {
              canvas.font = `${style.italic ? "italic" : "normal"} ${style.bold ? "bold" : "normal"} 48pt ${font}`;
              return (canvas.measureText(text).width * 0.75) / 48;
            }),
          );
          if (!Number.isFinite(advancePerPt) || advancePerPt <= 0) return;
          right[id] = { text, advancePerPt };
        }
        return offsetMm === undefined ? undefined : { offsetMm, right };
      },
      { isolateZoom: true },
    ).catch(() => undefined);
  }
  return measured;
}

/** Automatic Classic portraits use CSS shape dimensions, not the saved free-frame width. */
export async function captureClassicCvAutoPhotoWidth(source: DossierAppSnapshot): Promise<number> {
  if (
    !source.settings.chrome ||
    (!["brief", "serioes", "modern"].includes(source.cv.design.template) &&
      !registeredAppCvProfile(source.cv.design.template)) ||
    source.settings.cvLayout !== "classic"
  )
    throw Error("DOCX Next: Keine Classic-CV-Messfläche für das automatische Foto.");
  return withMeasuredClassicCv(source, (host) => {
    const photo = host.querySelector<HTMLElement>(
      '[data-cv-page="0"] [data-cv-photo]:not([data-cv-photo-free])',
    );
    // Sheet-relative rectangles include row-level CSS zoom but cancel
    // any preview scale applied to the entire A4 sheet.
    const sheet = photo?.closest("[data-cv-page]")?.getBoundingClientRect();
    const width =
      photo && sheet?.width ? (photo.getBoundingClientRect().width * 210) / sheet.width : NaN;
    if (!Number.isFinite(width) || width < 15 || width > 60)
      throw Error("DOCX Next: Ungültige Classic-CV-Fotobreite.");
    return width;
  });
}

/** The live first header can have its own lead and a narrower photo row than the body. */
export async function captureClassicCvBody(
  source: DossierAppSnapshot,
): Promise<ClassicCvBodyMetrics> {
  if (!source.settings.chrome || source.settings.cvLayout !== "classic")
    throw Error("DOCX Next: Classic-CV-Messfläche fehlt.");
  return withMeasuredClassicCv(source, (host) => {
    const sheet = host.querySelector<HTMLElement>('[data-cv-page="0"]')!;
    const main = sheet?.querySelector<HTMLElement>("[data-cv-main]");
    const header = main?.querySelector<HTMLElement>("[data-cv-header]");
    const frame = sheet?.getBoundingClientRect();
    const body = main?.getBoundingClientRect();
    const heading = header?.getBoundingClientRect();
    if (!frame?.width || !frame.height || !body?.width || !heading?.height)
      throw Error("DOCX Next: Classic-CV-Seitengeometrie fehlt.");
    const horizontal = 210 / frame.width;
    const vertical = 297 / frame.height;
    const photo = header?.querySelector<HTMLElement>("[data-cv-photo]")?.getBoundingClientRect();
    const headerCss = getComputedStyle(header!);
    const rightPhoto = headerCss.flexDirection === "row-reverse";
    return {
      firstTopMm: (heading.top - frame.top) * vertical,
      headerHeightMm: heading.height * vertical,
      headerAfterMm: Math.max(0, mm(parseFloat(headerCss.marginBottom) || 0)),
      headerContentInsetLeftMm: mm(
        parseFloat(headerCss.paddingLeft) + parseFloat(headerCss.borderLeftWidth),
      ),
      headerContentInsetRightMm: mm(
        parseFloat(headerCss.paddingRight) + parseFloat(headerCss.borderRightWidth),
      ),
      leftMm: (body.left - frame.left) * horizontal,
      rightMm: (frame.right - body.right) * horizontal,
      ...(photo
        ? {
            ...(rightPhoto
              ? { rightPhotoInsetMm: Math.max(0, (body.right - photo.right) * horizontal) }
              : { leftPhotoInsetMm: Math.max(0, (photo.left - body.left) * horizontal) }),
            photoYOffsetMm: Math.max(0, (photo.top - heading.top) * vertical),
          }
        : {}),
    };
  });
}

/** Positive, physical DOM gaps on a continuous classic two-track dated entry.
 * The native table owns the gap, not the editor's visual scaling or text. */
export async function captureClassicDatedEntryGaps(
  source: DossierAppSnapshot,
): Promise<InteriorTextMetrics["cvDatedEntryGaps"]> {
  const opening = ["modern", "brief"].includes(source.cv.design.template);
  if (
    (!opening && !registeredAppCvProfile(source.cv.design.template)?.measureDefaultDatedEntryGaps) ||
    source.settings.cvLayout !== "classic" || source.cv.design.useElements ||
    !cvSectionOrder(source.cv.data).every((key) => {
      const l = cvSectionLayout(source.cv.data, key);
      return l.width === "full" && l.positioning === "flow" && l.packing === "rows";
    })
  ) return;
  const authored = opening ? { ...source, cv: { ...source.cv, design: {
    ...source.cv.design, font: source.settings.cvPreviewFont ?? source.cv.design.font,
  } } } : source;
  return withMeasuredClassicCv(authored, (host) => {
    const result: NonNullable<InteriorTextMetrics["cvDatedEntryGaps"]> = {};
    if (opening && host.querySelectorAll("[data-cv-page]").length !== 1) return result;
    const visited = new Set<string>();
    for (const row of host.querySelectorAll<HTMLElement>("[data-cv-page] [data-cv-entry]")) {
      const css = getComputedStyle(row);
      if (css.display !== "flex" || css.flexDirection !== "row" || row.children.length !== 2) continue;
      const [date, content] = Array.from(row.children) as HTMLElement[];
      const dateId = date.dataset.dossierFieldId;
      if (!dateId?.startsWith("cv.entry.") || !dateId.endsWith(".date") || !date.textContent?.trim()) continue;
      const id = dateId.slice(0, -5);
      if (visited.has(id)) {
        delete result[id];
        continue;
      }
      visited.add(id);
      const box = row.closest("[data-cv-page]")?.getBoundingClientRect();
      if (!box?.height) continue;
      const contentNodes = Array.from(content.children) as HTMLElement[];
      if (!contentNodes.length || contentNodes.some((node) => !node.dataset.dossierFieldId?.startsWith(id + "."))) continue;
      const bounds = contentNodes.map((n) => n.getBoundingClientRect());
      const scale = 297 / box.height;
      const rowZoom = cvDocumentZoom(row);
      const tailMm = (parseFloat(css.marginBottom) || 0) * (25.4 / 96) * rowZoom;
      const fields = contentNodes.map((node, index) => ({
        id: node.dataset.dossierFieldId!,
        text: (node.textContent ?? "").trim(),
        afterMm: index === bounds.length - 1 ? 0 : (bounds[index + 1].top - bounds[index].bottom) * scale,
      }));
      if (!Number.isFinite(tailMm) || tailMm < 0 || tailMm > 5 ||
          fields.some((f) => !f.text || !Number.isFinite(f.afterMm) || f.afterMm < -0.05 || f.afterMm > 4))
        continue;
      result[id] = { tailMm, fields: fields.map((f) => ({ ...f, afterMm: Math.max(0, f.afterMm) })) };
    }
    return result;
  });
}

/** Measure supported, unwrapped entry glyph advance without changing the native
 * paragraph settings or attempting to imitate wrapping with the browser. */
export async function captureClassicEntryAdvances(
  source: DossierAppSnapshot,
): Promise<InteriorTextMetrics["cvEntryAdvances"]> {
  const profile = registeredAppCvProfile(source.cv.design.template);
  const measuredFont = profile?.font ?? "sans";
  if (!profile?.measureDefaultEntryAdvance ||
      source.cv.design.font !== measuredFont || source.settings.cvLayout !== "classic" ||
      source.cv.design.useElements || !cvSectionOrder(source.cv.data).every((key) => {
        const layout = cvSectionLayout(source.cv.data, key);
        return layout.width === "full" && layout.positioning === "flow" && layout.packing === "rows";
      })) return;
  return withMeasuredClassicCv(source, (host) => {
    const result: NonNullable<InteriorTextMetrics["cvEntryAdvances"]> = {};
    const seen = new Set<string>();
    const canvas = document.createElement("canvas").getContext("2d");
    if (!canvas) return result;
    for (const node of host.querySelectorAll<HTMLElement>("[data-cv-page] [data-dossier-field-id]")) {
      const id = node.dataset.dossierFieldId!;
      if (!id.startsWith("cv.entry.") ||
          (id.endsWith(".date") && !profile.measureDefaultEntryDateAdvance)) continue;
      if (seen.has(id)) { delete result[id]; continue; }
      seen.add(id);
      const text = (node.textContent ?? "").trim();
      if (!text || text.length < 6 || /[\r\n\t]/.test(text) || !briefFontTextSupported(text)) continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      const glyph = range.getBoundingClientRect(), width = node.parentElement?.getBoundingClientRect().width;
      if (range.getClientRects().length !== 1 || !width || !glyph.width || glyph.width > width * 0.74)
        continue;
      const css = getComputedStyle(node), weight = Number(css.fontWeight);
      const bold = weight >= 600, italic = css.fontStyle === "italic";
      const sizePt = parseFloat(css.fontSize) * 0.75 * cvDocumentZoom(node);
      if (!Number.isFinite(sizePt) || sizePt < 8 || sizePt > 16 ||
          !Number.isFinite(weight) || Math.abs(parseFloat(css.letterSpacing) || 0) > 0.02) continue;
      canvas.font = `${italic ? "italic" : "normal"} ${weight} 48px ${css.fontFamily}`;
      const widthSource = canvas.measureText(text).width;
      canvas.font = `${italic ? "italic" : "normal"} ${bold ? 700 : 400} 48px ${FONT_STACKS[measuredFont]}`;
      if (Math.abs(widthSource - canvas.measureText(text).width) > 0.01) continue;
      result[id] = { text, sizePt, bold, italic };
    }
    return result;
  });
}

/** Capture opted-in display properties without changing any printable value. */
export async function captureDefaultCvRubricDisplay(
  source: DossierAppSnapshot,
): Promise<InteriorTextMetrics["cvRubricDisplay"]> {
  const policy = registeredAppCvProfile(source.cv.design.template)?.reviewedDefaultRubricCasing ??
    (hasReviewedDefaultOnlyStraightRubrics(source.cv.design.template) ? "caps" : undefined);
  if (!policy || source.settings.cvLayout !== "classic" || source.cv.design.useElements ||
      source.cv.design.sectionTitlePill || !cvSectionOrder(source.cv.data).every((key) => {
        const shape = cvSectionLayout(source.cv.data, key);
        return shape.positioning === "flow" && shape.packing === "rows" && shape.width === "full";
      })) return;
  return withMeasuredClassicCv(source, (host) => {
    const result: NonNullable<InteriorTextMetrics["cvRubricDisplay"]> = {};
    const seen = new Set<string>();
    for (const node of host.querySelectorAll<HTMLElement>(
      "[data-cv-page] [data-cv-section-title][data-dossier-field-id]",
    )) {
      const id = node.dataset.dossierFieldId!;
      if (seen.has(id)) { delete result[id]; continue; }
      seen.add(id);
      const text = node.textContent?.trim();
      if (!text || text.length > 40 || !briefFontTextSupported(text) || text.toUpperCase().length !== text.length)
        continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      const css = getComputedStyle(node);
      if (css.textTransform !== "uppercase" || range.getClientRects().length !== 1) continue;
      const trackingPt = parseFloat(css.letterSpacing) * 0.75 * cvDocumentZoom(node);
      result[id] = { text, ...(policy === "caps-and-tracking" &&
        Number.isFinite(trackingPt) && trackingPt >= 0 && trackingPt <= 1.6 ? { trackingPt } : {}) };
    }
    return result;
  });
}

/** Character and baseline metrics from the regular Classic flow. Unsupported
 * fonts, duplicate fragments and mismatched semantic text keep native defaults. */
export async function capturePlainClassicTextMetrics(
  source: DossierAppSnapshot,
  profile: string,
  options: { includeFlowScale?: true; entriesOnly?: true; rulesOnly?: true } = {},
): Promise<InteriorTextMetrics | undefined> {
  const classicProfile = registeredAppCvProfile(source.cv.design.template);
  const classicFont = source.cv.design.template === "brief" && source.cv.design.font === "freundlich"
    ? "freundlich" : (classicProfile?.font ?? "sans");
  const wordFace = classicFont === "freundlich" ? "Trebuchet MS" : classicFont === "times" ? "Times New Roman" : "Arial";
  if (
    (!["brief", "modern"].includes(source.cv.design.template) &&
      !classicProfile?.measurePlainClassicFlow &&
      !(options.entriesOnly && classicProfile?.measureClassicEntriesOnly) &&
      !(options.rulesOnly && (classicProfile?.reviewedDefaultStraightRubricRuleLeadMm !== undefined ||
        hasReviewedDefaultOnlyStraightRubrics(source.cv.design.template)))) ||
    source.settings.cvLayout !== "classic" ||
    source.cv.design.useElements ||
    (!options.entriesOnly && source.cv.design.sectionTitlePill) ||
    !cvSectionOrder(source.cv.data).every((key) => {
      const layout = cvSectionLayout(source.cv.data, key);
      return layout.width === "full" && layout.positioning === "flow" && layout.packing === "rows";
    }) ||
    source.cv.design.font !== classicFont ||
    !profile.startsWith(`brief-${classicFont}-v1;`) ||
    !source.settings.chrome
  )
    return;
  return withMeasuredClassicCv(
    source,
    (host) => {
      const textRoles: NonNullable<InteriorTextMetrics["textRoles"]> = {};
      const result: InteriorTextMetrics = {
        version: 1,
        sourceKey: interiorMetricsKey(source),
        profile,
        headers: {},
        textRoles,
        ...(options.includeFlowScale ? { cvFlowScale: cvReadingFlowZoom(host) } : {}),
      };
      const canvas = document.createElement("canvas").getContext("2d");
      if (!canvas) return result;
      const naturalLineHeights = new Map<string, number>();
      const seen = new Set<string>();
      const plainCvRules: NonNullable<InteriorTextMetrics["plainCvRules"]> = {};
      result.plainCvRules = plainCvRules;
      const reviewedInk: NonNullable<InteriorTextMetrics["reviewedStraightCvRuleInk"]> = {};
      if (options.rulesOnly && classicFont === "sans" && classicProfile?.measureDefaultStraightRubricInk)
        result.reviewedStraightCvRuleInk = reviewedInk;
      for (const node of host.querySelectorAll<HTMLElement>(
        "[data-cv-page] [data-dossier-field-id]",
      )) {
        const id = node.dataset.dossierFieldId!;
        if (!/^(cv\.(entry|section)\.|cv\.documentTitle$|cv\.person\.name$)/.test(id)) continue;
        if (options.entriesOnly && !id.startsWith("cv.entry.")) continue;
        if (options.rulesOnly && !node.hasAttribute("data-cv-section-title")) continue;
        if (seen.has(id)) {
          delete textRoles[id];
          delete plainCvRules[id];
          delete reviewedInk[id];
          continue;
        }
        seen.add(id);
        const css = getComputedStyle(node);
        const text = (node.textContent ?? "").trim();
        if (!text || !briefFontTextSupported(text) || !node.getBoundingClientRect().width) continue;
        const weight = Number(css.fontWeight);
        const scale = cvDocumentZoom(node);
        const sizePt = parseFloat(css.fontSize) * 0.75 * scale;
        const lineHeightPt = parseFloat(css.lineHeight) * 0.75 * scale;
        const syntax = css.fontStyle === "italic" ? "italic" : "normal";
        if (
          (![400, 500, 600, 700, 800, 900].includes(weight) &&
            !(options.includeFlowScale &&
              (weight === 650 || registeredAppCvProfile(source.cv.design.template)
                ?.extraClassicTextWeights?.includes(weight))) &&
            !(options.rulesOnly && [650, 750, 760, 780].includes(weight))) ||
          !Number.isFinite(sizePt) ||
          sizePt < 5 ||
          sizePt > 72 ||
          !Number.isFinite(lineHeightPt) ||
          lineHeightPt <= 0
        )
          continue;
        canvas.font = `${syntax} ${weight} 48px ${css.fontFamily}`;
        const actual = canvas.measureText(text).width;
        canvas.font = `${syntax} ${weight >= 600 ? 700 : 400} 48px ${FONT_STACKS[classicFont]}`;
        if (Math.abs(actual - canvas.measureText(text).width) > 0.01) continue;
        const channels = css.color.match(/^rgb\(\s*(\d+),\s*(\d+),\s*(\d+)\)$/);
        if (!channels) continue;
        const fontKey = `${syntax} ${weight} ${css.fontSize} ${css.fontFamily}`;
        let normalLinePx = naturalLineHeights.get(fontKey);
        if (normalLinePx === undefined) {
          // Word's proportional leading is relative to the font's own line box,
          // not to the point size. Measure native browser leading for this face.
          const normalLine = document.createElement("span");
          normalLine.style.cssText =
            "position:fixed;display:block;white-space:nowrap;line-height:normal";
          normalLine.style.fontFamily = css.fontFamily;
          normalLine.style.fontWeight = css.fontWeight;
          normalLine.style.fontSize = css.fontSize;
          normalLine.style.fontStyle = syntax;
          normalLine.textContent = "Äg";
          host.append(normalLine);
          normalLinePx = normalLine.getBoundingClientRect().height;
          normalLine.remove();
          naturalLineHeights.set(fontKey, normalLinePx);
        }
        textRoles[id] = {
          ...(normalLinePx > 0
            ? { relativeLeading: parseFloat(css.lineHeight) / normalLinePx }
            : {}),
          text,
          style: {
            font: wordFace,
            sizePt,
            color: channels
              .slice(1)
              .map((v) => Number(v).toString(16).padStart(2, "0"))
              .join("")
              .toUpperCase(),
            bold: weight >= 600,
            italic: syntax === "italic",
            underline: css.textDecorationLine.includes("underline"),
            trackingPt: (parseFloat(css.letterSpacing) || 0) * 0.75 * scale,
            allCaps: css.textTransform === "uppercase",
          },
          lineHeightPt,
        };
        if (
          // The flowing paint surface below is an Arial-only measured
          // contract. Other fonts retain their existing native Word borders.
          classicFont !== "sans" ||
          !node.hasAttribute("data-cv-section-title") ||
          source.cv.design.headingRule === "short" ||
          (!options.rulesOnly && source.cv.design.headingRule === "none")
        )
          continue;
        const rule = node.parentElement?.querySelector<HTMLElement>('[data-cv-accent="section"]');
        const sheet = node.closest("[data-cv-page]")?.getBoundingClientRect();
        const main = node.closest("[data-cv-main]")?.getBoundingClientRect();
        if (!rule || !sheet?.width || !sheet.height || !main) continue;
        const title = node.getBoundingClientRect(),
          bar = rule.getBoundingClientRect();
        const rs = getComputedStyle(rule);
        const fill = rs.backgroundColor.match(/^rgb\(\s*(\d+),\s*(\d+),\s*(\d+)\)$/);
        const opacity = Number(rs.opacity);
        const range = document.createRange();
        range.selectNodeContents(node);
        if (
          !fill ||
          !opacity ||
          !bar.width ||
          !bar.height ||
          range.getClientRects().length !== 1 ||
          (!options.rulesOnly && Math.abs(node.parentElement!.getBoundingClientRect().left - main.left) > 1) ||
          Math.abs(bar.right - main.right) > 1
        )
          continue;
        if (result.reviewedStraightCvRuleInk) {
          // Measure the same native face at a fixed 10pt; the model then
          // applies the actual native half-point size and explicit tracking.
          // Use both glyph extent and cursor advance so no line touches ink.
          const width = (value: string, bold: boolean) => {
            canvas.font = (bold ? "700" : "400") + " 13.333333px " + FONT_STACKS.sans;
            const m = canvas.measureText(value);
            return mm(Math.max(m.width, m.actualBoundingBoxLeft + m.actualBoundingBoxRight));
          };
          reviewedInk[id] = { text, regularMm: width(text, false), boldMm: width(text, true),
            capsMm: width(text.toUpperCase(), false), capsBoldMm: width(text.toUpperCase(), true) };
        }
        const xMm = 210 / sheet.width,
          yMm = 297 / sheet.height;
        const gapMm = Math.max(0, bar.left - title.right) * xMm;
        plainCvRules[id] = {
          variant: "rule",
          widthMm: title.width * xMm,
          rowWidthMm: (bar.right - title.left) * xMm,
          heightMm: title.height * yMm,
          paddingXMm: 0,
          paddingYMm: 0,
          outlineMm: 0,
          ink: textRoles[id].style.color,
          rule: {
            color: fill
              .slice(1)
              .map((v) => Number(v).toString(16).padStart(2, "0"))
              .join("")
              .toUpperCase(),
            gapMm,
            heightMm: bar.height * yMm,
            opacity,
          },
        };
      }
      return result;
    },
    { isolateZoom: true },
  );
}

async function withMeasuredClassicCv<T>(
  source: DossierAppSnapshot,
  measure: (host: HTMLElement) => T,
  options: { isolateZoom?: boolean } = {},
): Promise<T> {
  const chrome = resolveDossierChromeSnapshot(source, source.settings.chrome!).cv;
  const host = document.createElement("div");
  host.style.cssText = "position:fixed;left:-20000px;top:0;width:210mm;pointer-events:none";
  document.body.append(host);
  if (options.isolateZoom) isolateMeasurementZoom(host);
  const root = createRoot(host);
  try {
    flushSync(() =>
      root.render(
        <CvCanvas
          data={source.cv.data}
          design={source.cv.design}
          elements={source.cv.elements}
          elementStyles={source.cv.elementStyles}
          chromeOptions={chrome.options}
          chromeContact={chrome.contact}
          manageGlobalTemplateScope={false}
          exportMode
        />,
      ),
    );
    await document.fonts.ready;
    await new Promise<void>((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
    );
    return measure(host);
  } finally {
    flushSync(() => root.unmount());
    host.remove();
  }
}

/** Use the saved Web typeface/layout for the track assignment. */
export function captureClassicCvMasonryColumns(source: DossierAppSnapshot) {
  const preview = {...source, cv: {...source.cv,
    design: {...source.cv.design, font: source.settings.cvPreviewFont ?? source.cv.design.font},
  }};
  return withMeasuredClassicCv(preview, readCvMasonryColumns, { isolateZoom: true });
}

type SidebarBulletPitch = NonNullable<InteriorTextMetrics["cvPageFlow"]>["sidebarBulletPitch"];

function readSidebarBulletPitch(sheets: HTMLElement[]): SidebarBulletPitch {
  const canvas = document.createElement("canvas").getContext("2d");
  const page = sheets.at(-1);
  if (!canvas || !page) return;
  const lane = page.querySelector<HTMLElement>("[data-cv-sidebar-content]");
  const section = lane?.querySelector("[data-cv-fit-section=staerken]");
  const fields = measureVisibleCvText([page])[0];
  if (!lane || !section) return;
  const nodes = [...section.querySelectorAll<HTMLElement>('[data-cv-entry] [data-dossier-field-id]')];
  if (nodes.length !== 2 || nodes.some((node) => node.children.length ||
    node.dataset.cvSidebarFragment && node.dataset.cvSidebarFragment !== "0")) return;
  const [a, b] = nodes.map((node) => fields.find((field) => field.id === node.dataset.dossierFieldId));
  const title = fields.find((field) => field.id === "cv.section.staerken.heading");
  if (!a || !b || !title || a.lines !== 1 || b.lines !== 1 || title.lines !== 1 ||
    !a.text.trim() || !b.text.trim() || a.weight !== "400" || b.weight !== "400") return;
  const box = page.getBoundingClientRect();
  const sideWidthMm = lane.getBoundingClientRect().width * 210 / box.width;
  if (!Number.isFinite(sideWidthMm) || sideWidthMm < 44 || sideWidthMm > 54) return;
  const advancePerPt = Math.max(...CLASSIC_WORD_MEASUREMENT_FACES.map((face) => {
    canvas.font = `400 48pt ${face}`;
    return canvas.measureText(a.text).width / 64;
  }));
  return {
    page: sheets.length, heading: title.text, headingBoxPt: title.boxBottomPt - title.boxTopPt,
    first: { id: a.id, text: a.text, advancePerPt, widthPt: a.firstWidthPt },
    second: { id: b.id, text: b.text }, pitchPt: b.baselinePt - a.baselinePt, sideWidthMm,
    inkBottomPt: Math.max(...fields.map((f) => f.lastBottomPt)),
  };
}

function readSidebarPaddedMainPitch(sheets: HTMLElement[]) {
  if (sheets.length !== 1 || !sheets[0].querySelector('[data-cv-sidebar-side="left"] [data-cv-photo]')) return;
  const page = sheets[0];
  const main = page.querySelector("[data-cv-main]");
  if (!main) return;
  const ids = ["cv.section.schule.heading", "cv.section.erfahrung.heading", "cv.section.referenzen.heading"];
  const fields = measureVisibleCvText([page])[0];
  const titles = ids.flatMap((id) => {
    const f = fields.find((v) => v.id === id);
    if (!f || f.lines !== 1 || Number(f.weight) < 700 || !main.querySelector(`[data-dossier-field-id="${id}"]`)) return [];
    const leadingPt = f.leadingPx * f.sizePt / f.sizePx;
    const boxPt = f.boxBottomPt - f.boxTopPt;
    if (![leadingPt, boxPt].every(Number.isFinite) || leadingPt < 12.5 || leadingPt > 13.6 ||
        boxPt - leadingPt < 4.5 || boxPt - leadingPt > 7.5) return [];
    return [{ id, text: f.text, leadingPt, boxPt }];
  });
  return titles.length === 3 ? titles : undefined;
}

function readSidebarPaddedHobbyLead(sheets: HTMLElement[]) {
  if (sheets.length !== 1) return;
  const page = sheets[0];
  const lane = page.querySelector('[data-cv-sidebar-side="left"] [data-cv-sidebar-content]');
  if (!lane) return;
  const fields = measureVisibleCvText([page])[0];
  const title = fields.find((f) => f.id === "cv.section.hobbys.heading");
  const entries = fields.filter((f) => f.id.startsWith("cv.entry.hobbys:") &&
    lane.querySelector(`[data-dossier-field-id="${CSS.escape(f.id)}"]`));
  if (!title || title.lines !== 2 || entries.length !== 2 || entries.some((v) => v.lines !== 1) ||
      !lane.querySelector('[data-dossier-field-id="cv.section.hobbys.heading"]')) return;
  const [first, second] = entries;
  if (first.baselinePt >= second.baselinePt) return;
  return { title: title.text, boxPt: title.boxBottomPt - title.boxTopPt,
    first: { id: first.id, text: first.text }, second: { id: second.id, text: second.text } };
}

function readPhotoSidebarNameCadence(sheets: readonly HTMLElement[]) {
  if (sheets.length !== 1 || sheets[0].querySelector('[data-cv-free-section]')) return;
  const fields = measureVisibleCvText([sheets[0]])[0];
  const title = fields.find((f) => f.id === "cv.documentTitle");
  const name = fields.find((f) => f.id === "cv.person.name");
  const school = fields.find((f) => f.id === "cv.section.schule.heading");
  if (!title || !name || !school || [title, name, school].some((f) => f.lines !== 1) ||
    name.sizePx <= 0 || Number(name.weight) < 700 || Math.abs(name.xPt - title.xPt) > 0.65 ||
    school.xPt - name.xPt < 7 || school.xPt - name.xPt > 12 ||
    name.firstWidthPt > 165 || name.firstWidthPt < 80) return;
  return { name: name.text, school: school.text, namePt: name.sizePt,
    nameLeadPt: name.leadingPx * name.sizePt / name.sizePx,
    gapPt: school.boxTopPt - name.boxBottomPt };
}

/** Read the actual ink inset of the bordered section headings. The two
 * lane rulers separately prove the track origin, not a template constant. */
function readSidebarHeadingInsets(sheets: HTMLElement[]) {
  if (sheets.length !== 1) return;
  const page = sheets[0];
  if (page.querySelector("[data-cv-free-section]")) return;
  const width = page.getBoundingClientRect().width;
  if (!(width > 0)) return;
  const fields = measureVisibleCvText([page])[0];
  const locate = (id: string) => {
    const matches = fields.filter((field) => field.id === id && field.lines === 1);
    return matches.length === 1 ? matches[0] : undefined;
  };
  const tracks = [
    { origin: "cv.person.address", keys: ["sprachen", "staerken"] },
    { origin: "cv.person.name", keys: ["schule", "erfahrung", "referenzen"] },
  ];
  const output: { id: string; text: string; insetPt: number }[] = [];
  for (const track of tracks) {
    const origin = locate(track.origin);
    if (!origin) return;
    for (const key of track.keys) {
      const id = `cv.section.${key}.heading`;
      const field = locate(id);
      const matches = page.querySelectorAll<HTMLElement>(`[data-cv-section-title][data-dossier-field-id="${id}"]`);
      if (!field || matches.length !== 1) return;
      const node = matches[0], box = node.getBoundingClientRect(), css = getComputedStyle(node);
      const factor = 210 * 72 / (width * 25.4);
      const localOrigin = (box.left - page.getBoundingClientRect().left) * factor;
      const insetPt = field.xPt - localOrigin;
      if (Math.abs(localOrigin - origin.xPt) > 0.45 || !Number.isFinite(insetPt) ||
          parseFloat(css.borderLeftWidth) < 0.5 || parseFloat(css.paddingLeft) < 4 ||
          insetPt < 8.5 || insetPt > 10.4) return;
      output.push({ id, text: field.text, insetPt });
    }
  }
  const insets = output.map((field) => field.insetPt);
  if (Math.max(...insets) - Math.min(...insets) > 0.5) return;
  return output;
}

/** Read the regular two-language grid's shared native level origin. */
function readStudioSidebarLevels(sheets: HTMLElement[]) {
  if(sheets.length!==1 || sheets[0].querySelector("[data-cv-free-section]")) return;
  const fields=measureVisibleCvText([sheets[0]])[0];
  const name=fields.filter(f=>/^cv\.entry\.sprachen:[^.]+\.name$/.test(f.id));
  const level=fields.filter(f=>/^cv\.entry\.sprachen:[^.]+\.level$/.test(f.id));
  if(name.length!==2 || level.length!==2 || [...name,...level].some(f=>f.lines!==1)) return;
  const paired=[];
  const distances=[];
  for(const n of name) {
    const id=n.id.replace(/\.name$/u,"");
    const v=level.find(f=>f.id===id+".level");
    if(!v || Math.abs(v.baselinePt-n.baselinePt)>2.5 || n.sizePt<11.5 || n.sizePt>13.5 ||
      v.sizePt<11 || v.sizePt>12.8 || !Number.isFinite(v.xPt-n.xPt)) return;
    distances.push(v.xPt-n.xPt);
    paired.push({id,name:n.text,level:v.text});
  }
  const [a,b]=distances;
  if(a<80 || a>83 || Math.abs(a-b)>0.35) return;
  return {offsetPt:(a+b)/2,fields:paired};
}

function readSidebarHeadingCadence(sheets: readonly HTMLElement[]) {
  if (sheets.length !== 1 || sheets[0].querySelector('[data-cv-free-section]')) return;
  const page = sheets[0].getBoundingClientRect();
  if (!page.height) return;
  const fields = measureVisibleCvText([sheets[0]])[0];
  if (fields.some((field) => field.boxBottomPt > (274 * 72) / 25.4)) return;
  const tracks = CV_SIDEBAR_HEADING_LANES.map((keys) => keys.map((key) =>
    fields.find((f) => f.id === `cv.section.${key}.heading`)));
  for (const track of tracks) {
    const head = track[0];
    if (!head || track.some((f) => !f || f.lines !== 1 || Number(f.weight) < 700 ||
      f.sizePx <= 0 || Math.abs(f.xPt - head.xPt) > 0.65)) return;
  }
  return tracks.map((track) => track.map((f) => ({
    id: f!.id, text: f!.text, sourceSizePt: f!.sizePt,
    leadingPt: f!.leadingPx * f!.sizePt / f!.sizePx,
  })));
}

/** Capture authored wrapping separately for narrow sidebars. Never
 * substitute this second view for the existing compatibility ownership or
 * page/source metrics. */
export async function captureIndependentSidebarWrap(source: DossierAppSnapshot) {
  if (source.settings.cvLayout === "classic" || source.settings.sidebarSide !== "left" ||
      !source.settings.chrome || source.settings.cvSectionGapMm != null || source.cv.design.useElements ||
      Object.keys(source.settings.fieldStyles ?? {}).some((id)=>id.startsWith("cv.")) ||
      Object.keys(source.cv.elementStyles ?? {}).length) return;
  const preview = {
    ...source,
    settings: {...source.settings,chrome:source.settings.cvPreviewChrome ?? source.settings.chrome},
    cv: {...source.cv,design:{...source.cv.design,
      font:Object.hasOwn(source.settings,"cvPreviewFont") ? source.settings.cvPreviewFont : source.cv.design.font}},
  };
  return withMeasuredClassicCv(preview,(host)=>{
    const pages=host.querySelectorAll<HTMLElement>("[data-cv-page]");
    if (pages.length!==1) return;
    const frame=pages[0].getBoundingClientRect();
    const all: Record<string,NonNullable<ReturnType<typeof measureCvAuthoredNaturalWrap>>> = {};
    const seen=new Set<string>();
    for (const p of pages[0].querySelectorAll<HTMLElement>("[data-cv-main] [data-dossier-field-id]")) {
      const id=p.dataset.dossierFieldId!;
      if (!/^cv\.entry\.erfahrung:.+\.description$/.test(id)) continue;
      if (seen.has(id)) return;
      seen.add(id);
      const measured=measureCvAuthoredNaturalWrap(p,frame.width);
      if (measured?.lines.length===2) all[id]=measured;
    }
    return Object.keys(all).length>=2 ? all : undefined;
  });
}

/** Capture the first-page phone/address/email ink in the authored sidebar.
 * Compatibility typography remains separate, so proof never freezes text. */
export async function captureSidebarContactInk(source:DossierAppSnapshot) {
  if (source.settings.cvLayout === "classic" || !source.settings.chrome ||
    !source.cv.data.person.foto || source.cv.design.useElements ||
    Object.keys(source.settings.fieldStyles ?? {}).some(id=>id.startsWith("cv.")) ||
    Object.keys(source.cv.elementStyles ?? {}).length) return;
  const preview={
    ...source,
    settings:{...source.settings,chrome:source.settings.cvPreviewChrome??source.settings.chrome},
    cv:{...source.cv,design:{...source.cv.design,
      font:Object.hasOwn(source.settings,"cvPreviewFont")?source.settings.cvPreviewFont:source.cv.design.font}},
  };
  return withMeasuredClassicCv(preview,host=>{
    const sheets=[...host.querySelectorAll<HTMLElement>("[data-cv-page]")];
    if (sheets.length<1 || sheets.length>2 || sheets[0].querySelector("[data-cv-free-section]")) return;
    const fields=measureVisibleCvText([sheets[0]])[0];
    const ink:CvContactInk = {};
    for (const id of CV_CONTACT_INK_IDS) {
      const matches=fields.filter(f=>f.id===id);
      const f=matches[0];
      if (matches.length!==1 || !f || f.lines!==1 || Number(f.weight)>500 ||
        !f.toLastOriginPt || f.sizePt<9 || f.sizePt>13) continue;
      ink[id]={text:f.text.trim(),prefixPt:f.toLastOriginPt};
    }
    const t = (prefix:string) => fields.filter(f=>f.id.startsWith(prefix)).sort((a,b)=>a.baselinePt-b.baselinePt);
    let strength:SidebarStrengthCadence|undefined;
    if (sheets.length===1 && source.settings.sidebarSide==="left" &&
       import.meta.env.VITE_CV_FLOW_SIDEBAR_STRENGTH_CADENCE_LAB==="1") {
      const [strengthHeading]=t("cv.section.staerken.heading");
      const lastHobby=t("cv.entry.hobbys:").at(-1);
      const list=t("cv.entry.staerken:");
      if(strengthHeading && lastHobby && list.length===2 && Number(strengthHeading.weight)>=700 &&
         [lastHobby,strengthHeading,...list].every(f=>f.lines===1&&
           Number.isFinite(f.baselinePt)&&Math.abs(f.xPt-lastHobby.xPt)<20)) {
        const toMarker=(f:typeof strengthHeading)=>({id:f.id,text:f.text,yPt:f.baselinePt});
        strength={previous:toMarker(lastHobby),heading:toMarker(strengthHeading),
          first:toMarker(list[0]),last:toMarker(list[1])};
      }
    }
    return { contact: Object.keys(ink).length>=2 ? ink : undefined, strength };
  });
}

/** Capture page ownership from the same authored font as the PDF, not the
 * normalised compatibility font used to construct the native Word model. */
export async function captureClassicCvPageFlow(
  source: DossierAppSnapshot,
  allowTwoPageSidebar = false,
): Promise<InteriorTextMetrics["cvPageFlow"]> {
  if (
    !source.settings.chrome ||
    source.cv.design.useElements
  )
    return;
  // Keep native proof for legacy one-page sidebars until their measured
  // width and their exported topology agree. Two-page sidebar proof has
  // explicit first/continuation owners and is validated separately.
  const guardSidebarRubric = import.meta.env.VITE_CV_FLOW_RIGHT_CONTACT_RUBRIC_LAB === "1" &&
    source.settings.sidebarSide === "right";
  const allowOnePageContact = (import.meta.env.VITE_CV_FLOW_ONE_PAGE_CONTACT_LAB === "1" ||
    guardSidebarRubric) &&
    source.settings.cvLayout !== "classic" && Boolean(source.cv.data.person.foto) &&
    !source.cv.design.useElements && source.settings.cvSectionGapMm == null &&
    !Object.keys(source.settings.fieldStyles ?? {}).some((id) => id.startsWith("cv.")) &&
    !Object.keys(source.cv.elementStyles ?? {}).length;
  const useAuthored = import.meta.env.VITE_CV_FLOW_AUTHORED_PROOF_LAB === "1" &&
    (source.settings.cvLayout === "classic" || allowTwoPageSidebar || allowOnePageContact);
  const legacySidebar = !useAuthored && source.settings.cvLayout !== "classic" &&
    import.meta.env.VITE_CV_FLOW_AUTHORED_PROOF_LAB === "1";
  const preview = {
    ...source,
    ...(useAuthored && source.settings.cvPreviewChrome
      ? { settings: { ...source.settings, chrome: source.settings.cvPreviewChrome } }
      : {}),
    cv: {
      ...source.cv,
      design: { ...source.cv.design, font: useAuthored && Object.hasOwn(source.settings, "cvPreviewFont")
        ? source.settings.cvPreviewFont
        : legacySidebar ? source.cv.design.font : source.settings.cvPreviewFont ?? source.cv.design.font },
    },
  };
  const measureRoleCohort =
    import.meta.env.VITE_CV_FLOW_AUTHORED_ROLE_TRACK_COHORT_LAB === "1" &&
    ["welle","pastell","studio3","neon"].includes(String(source.cv.design.template)) &&
    !source.cv.design.useElements && source.settings.cvSectionGapMm==null &&
    !Object.keys(source.cv.elementStyles??{}).length &&
    !Object.keys(source.settings.fieldStyles??{}).some(id=>id.startsWith("cv."));
  const roleCohort = (sheets: HTMLElement[]) => sheets.length === 1
    ? measureVisibleCvText(sheets)[0].flatMap(f=>f.lines===1 &&
        /^cv\.entry\.(schule|erfahrung):[^.]+\.title$/.test(f.id) &&
        Number(f.weight)>=600 && Number.isFinite(f.firstWidthPt)
          ? [{id:f.id,text:f.text,widthPt:f.firstWidthPt}] : [])
    : undefined;
  const measureContactPhase =
    import.meta.env.VITE_CV_FLOW_LEFT_CONTACT_PHASE_LAB === "1" &&
    String(source.cv.design.template)==="studio3" &&
    source.settings.cvLayout!=="classic" && source.settings.sidebarSide==="left" &&
    !!source.cv.data.person.foto && !source.cv.design.useElements &&
    source.settings.cvSectionGapMm==null && !Object.keys(source.cv.elementStyles??{}).length &&
    !Object.keys(source.settings.fieldStyles??{}).some(id=>id.startsWith("cv."));
  // The contact group must have five real, one-line authored fields and
  // a distinct inset on the heading, not a native proxy or the editor zoom.
  const contactPhase = (sheets: HTMLElement[]) => {
    if (!measureContactPhase || sheets.length!==1) return;
    const fields=measureVisibleCvText(sheets)[0];
    const ids=["cv.section.person.heading",...["address","place","phone","email","geburtsdatum"]
      .map(key=>"cv.person."+key),"cv.section.sprachen.heading"];
    const measured=ids.map(id=>fields.filter(f=>f.id===id));
    if (measured.some(matches=>matches.length!==1 || matches[0].lines!==1)) return;
    const [head,address,place,phone,email,birth,following]=measured.map(f=>f[0]);
    const insetPt=head.xPt-address.xPt;
    const pitches=[place.baselinePt-address.baselinePt,phone.baselinePt-place.baselinePt,
      email.baselinePt-phone.baselinePt,birth.baselinePt-email.baselinePt];
    if (insetPt<9.1 || insetPt>10.6 || pitches.some((x,i)=>Math.abs(x-[14.27,19.08,14.27,30.82][i])>.35)
        || [place,phone,email,birth].some(x=>Math.abs(x.xPt-address.xPt)>.45) || Math.abs(following.xPt-head.xPt)>.45) return;
    return {insetPt,lines:measured.map(([f])=>({id:f.id,text:f.text}))};
  };
  const measureBullets = import.meta.env.VITE_CV_FLOW_SIDEBAR_BULLET_PITCH_LAB === "1" &&
    source.settings.cvLayout !== "classic" && Boolean(source.cv.data.person.foto) &&
    !source.cv.design.useElements && source.settings.cvSectionGapMm == null &&
    !Object.keys(source.settings.fieldStyles ?? {}).some((id) => id.startsWith("cv.")) &&
    !Object.keys(source.cv.elementStyles ?? {}).length;
  const measurePhotoNameCadence = import.meta.env.VITE_CV_FLOW_PHOTO_NAME_CADENCE_LAB === "1" &&
    source.settings.cvLayout !== "classic" && source.settings.sidebarSide === "left" &&
    !!source.cv.data.person.foto && !source.cv.design.useElements && source.settings.cvSectionGapMm == null &&
    !Object.keys(source.cv.elementStyles ?? {}).length &&
    !Object.keys(source.settings.fieldStyles ?? {}).some((id) => id.startsWith("cv."));
  const measureHeadingCadence = import.meta.env.VITE_CV_FLOW_SIDEBAR_HEADING_CADENCE_LAB === "1" &&
    source.settings.cvLayout !== "classic" && source.settings.sidebarSide === "left" &&
    !source.cv.data.person.foto && !source.cv.design.useElements && source.settings.cvSectionGapMm == null &&
    !Object.keys(source.cv.elementStyles ?? {}).length &&
    !Object.keys(source.settings.fieldStyles ?? {}).some((id) => id.startsWith("cv."));
  const measureStudioSidebarLevels =
    import.meta.env.VITE_CV_FLOW_STUDIO_LEVEL_TRACK_LAB === "1" &&
    String(source.cv.design.template)==="studio" &&
    source.settings.cvLayout==="classic" &&
    !source.cv.data.person.foto && source.settings.cvSectionGapMm==null &&
    !Object.keys(source.cv.elementStyles??{}).length &&
    !Object.keys(source.settings.fieldStyles??{}).some((id)=>id.startsWith("cv."));
  const measureSidebarHeadingInsets =
    import.meta.env.VITE_CV_FLOW_SIDEBAR_HEADING_INSETS_LAB === "1" &&
    source.settings.cvLayout !== "classic" && source.settings.sidebarSide === "left" &&
    !!source.cv.data.person.foto && source.settings.cvSectionGapMm == null &&
    !Object.keys(source.cv.elementStyles ?? {}).length &&
    !Object.keys(source.settings.fieldStyles ?? {}).some((id) => id.startsWith("cv."));
  const measureBirthRun = import.meta.env.VITE_CV_FLOW_SIDEBAR_BIRTH_RUN_LAB === "1" &&
    source.settings.cvLayout !== "classic" && source.settings.sidebarSide === "left" &&
    Boolean(source.cv.data.person.foto) && !source.cv.design.useElements &&
    source.settings.cvSectionGapMm == null && !Object.keys(source.cv.elementStyles ?? {}).length &&
    !Object.keys(source.settings.fieldStyles ?? {}).some((id) => id.startsWith("cv."));
  const flow = await withMeasuredClassicCv(
    preview,
    (host) => {
      const sheets = [...host.querySelectorAll<HTMLElement>("[data-cv-page]")];
      if (source.settings.cvLayout !== "classic" &&
          sheets.length !== 1 && !(allowTwoPageSidebar && sheets.length === 2)) return;
      const fields: NonNullable<InteriorTextMetrics["cvPageFlow"]>["fields"] = {};
      const pageInkMm: number[] = [];
      const practiceTracks: CvReadingTrack[] = [];
      const singleLinePractice: NonNullable<InteriorTextMetrics["cvPageFlow"]>["singleLinePractice"] =
        import.meta.env.VITE_CV_FLOW_PROSE_LAB === "1" ? {} : undefined;
      const twoLinePractice: NonNullable<InteriorTextMetrics["cvPageFlow"]>["twoLinePractice"] =
        import.meta.env.VITE_CV_FLOW_TWO_LINE_TRACK_LAB === "1" ? {} : undefined;
      const sidebarTwoLinePractice =
        import.meta.env.VITE_CV_FLOW_SIDEBAR_PROSE_BOUNDARY_LAB === "1" && allowTwoPageSidebar &&
        useAuthored && source.settings.cvLayout !== "classic" && sheets.length === 2 &&
        !source.cv.design.useElements && source.settings.cvSectionGapMm == null &&
        !Object.keys(source.cv.elementStyles ?? {}).length &&
        !Object.keys(source.settings.fieldStyles ?? {}).some((id) => id.startsWith("cv."))
          ? {} as NonNullable<NonNullable<InteriorTextMetrics["cvPageFlow"]>["sidebarTwoLinePractice"]>
          : undefined;
      const naturalWrapPractice: NonNullable<InteriorTextMetrics["cvPageFlow"]>["naturalWrapPractice"] =
        import.meta.env.VITE_CV_FLOW_SHARED_NATURAL_WRAP_LAB === "1" && useAuthored &&
        source.settings.cvLayout === "classic" && sheets.length >= 1 && sheets.length <= 2 &&
        !source.cv.design.useElements && source.settings.cvSectionGapMm == null &&
        !Object.keys(source.settings.fieldStyles ?? {}).some((key) => key.startsWith("cv.")) &&
        !Object.keys(source.cv.elementStyles ?? {}).length ? {} : undefined;
      const duplicateNaturalWrapFields = new Set<string>();
      const continuationProjectWrap: NonNullable<InteriorTextMetrics["cvPageFlow"]>["continuationProjectWrap"] =
        sheets.length===2 && ((naturalWrapPractice &&
          import.meta.env.VITE_CV_FLOW_CONTINUATION_PROJECT_INK_LAB==="1") ||
          (useAuthored && source.settings.cvLayout==="classic" && String(source.cv.design.template)==="studio2" &&
            import.meta.env.VITE_CV_STUDIO_TWO_CONTINUATION_PROJECT_WRAP_PILOT==="1")) ? {} : undefined;
      const duplicateProjectWrapFields = new Set<string>();
      const studioManualBreak: NonNullable<InteriorTextMetrics["cvPageFlow"]>["studioManualBreak"] =
        import.meta.env.VITE_CV_STUDIO_MANUAL_BREAK_PILOT==="1" && useAuthored &&
        source.settings.cvLayout==="classic" && source.cv.design.template==="studio" &&
        sheets.length===2 && source.settings.cvPhotoPlacement?.mode!=="frei" && !source.cv.design.useElements &&
        !Object.keys(source.cv.elementStyles ?? {}).length &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id=>id.startsWith("cv.")) ? {} : undefined;
      const duplicateStudioManualBreak = new Set<string>();
      const studioSchoolWrap: NonNullable<InteriorTextMetrics["cvPageFlow"]>["studioSchoolWrap"] =
        import.meta.env.VITE_CV_STUDIO_SCHOOL_WRAP_PILOT==="1" && source.settings.cvLayout==="classic" &&
        source.cv.design.template==="studio" && sheets.length===2 && !source.cv.design.useElements
        ? {} : undefined;
      const duplicateStudioSchool = new Set<string>();

      const sidebarNaturalWrapPractice: NonNullable<InteriorTextMetrics["cvPageFlow"]>["sidebarNaturalWrapPractice"] =
        useAuthored && source.settings.cvLayout !== "classic" &&
        ((import.meta.env.VITE_CV_FLOW_RIGHT_SIDEBAR_NATURAL_WRAP_LAB === "1" &&
          sheets.length === 2 && source.cv.design.template === "neon" &&
          source.settings.sidebarSide === "right") ||
         (import.meta.env.VITE_CV_FLOW_LEFT_SIDEBAR_NATURAL_WRAP_LAB === "1" &&
          sheets.length >= 1 && sheets.length <= 2 && source.settings.sidebarSide === "left") ||
         (import.meta.env.VITE_CV_FLOW_WIDE_RIGHT_SIDEBAR_NATURAL_WRAP_LAB === "1" &&
          sheets.length === 1 && source.settings.sidebarSide === "right")) &&
        Boolean(source.cv.data.person.foto) && !source.cv.design.useElements &&
        source.settings.cvSectionGapMm == null && !Object.keys(source.cv.elementStyles ?? {}).length &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")) ? {} : undefined;
      const duplicateSidebarNaturalWrapFields = new Set<string>();

      const multilinePractice: NonNullable<InteriorTextMetrics["cvPageFlow"]>["multilinePractice"] =
        import.meta.env.VITE_CV_FLOW_MULTILINE_TRACK_LAB === "1" &&
        useAuthored && sheets.length === 2 && source.settings.cvLayout === "classic" &&
        !source.cv.design.useElements && source.settings.cvSectionGapMm == null &&
        !Object.keys(source.settings.fieldStyles ?? {}).some((key) => key.startsWith("cv.")) &&
        !Object.keys(source.cv.elementStyles ?? {}).length ? {} : undefined;
      const datedRubricLeads: NonNullable<NonNullable<InteriorTextMetrics["cvPageFlow"]>["datedRubricLeads"]> = {};
      const defaultDatedFlow =
        sheets.length === 1 && source.settings.cvLayout === "classic" &&
        source.settings.cvSectionGapMm == null &&
        !source.cv.data.person.foto &&
        !Object.keys(source.settings.fieldStyles ?? {}).some((key) => key.startsWith("cv.")) &&
        !Object.keys(source.cv.elementStyles ?? {}).length;
      const simpleDatedFlow =
        sheets.length === 1 && source.settings.cvLayout === "classic" &&
        source.settings.cvSectionGapMm == null &&
        !Object.keys(source.settings.fieldStyles ?? {}).some((key) => key.startsWith("cv.")) &&
        !Object.keys(source.cv.elementStyles ?? {}).length &&
        cvSectionOrder(source.cv.data).every((key) => {
          const layout = cvSectionLayout(source.cv.data, key);
          return layout.width === "full" && layout.positioning === "flow" && layout.packing === "rows";
        });
      const datedFootprints: NonNullable<
        NonNullable<InteriorTextMetrics["cvPageFlow"]>["datedRowFootprints"]
      >["rows"] = {};
      const footprintSeen = new Set<string>();
      let freeReference: NonNullable<InteriorTextMetrics["cvPageFlow"]>["freeReference"];
      const canvas = document.createElement("canvas").getContext("2d");
      for (const [index, sheet] of sheets.entries()) {
        const frame = sheet.getBoundingClientRect();
        const nodes = [...sheet.querySelectorAll<HTMLElement>("[data-dossier-field-id]")];
        const inkMm = frame.height
          ? nodes.reduce((bottom, node) => {
              if (!node.dataset.dossierFieldId?.startsWith("cv.") || !node.textContent?.trim())
                return bottom;
              const box = node.getBoundingClientRect();
              return box.width && box.height
                ? Math.max(bottom, ((box.bottom - frame.top) * 297) / frame.height)
                : bottom;
            }, 0)
          : 0;
        const free = sheet.querySelector<HTMLElement>('[data-cv-free-section="referenzen"]');
        if (free && frame.width && frame.height) {
          const box = free.getBoundingClientRect();
          freeReference = {
            page: index + 1,
            xMm: ((box.left - frame.left) / frame.width) * 210,
            yMm: ((box.top - frame.top) / frame.height) * 297,
            widthMm: (box.width / frame.width) * 210,
            heightMm: (box.height / frame.height) * 297,
          };
        }
        for (const node of nodes) {
          const id = node.dataset.dossierFieldId!;
          if (!id.startsWith("cv.") || !node.textContent?.trim()) continue;
          const box = node.getBoundingClientRect();
          if (!box.width || !box.height || !frame.height) continue;
          const css = getComputedStyle(node);
          if(studioSchoolWrap && !index && /^cv[.]entry[.]schule:[^.]+[.]title$/.test(id) &&
            Number(css.fontWeight)>=600 && css.fontStyle==="normal") {
            const proof=measureCvAuthoredNaturalWrap(node,frame.width,true);
            if(studioSchoolWrap[id]) {
              delete studioSchoolWrap[id]; duplicateStudioSchool.add(id);
            } else if(proof?.lines.length===2 && !duplicateStudioSchool.has(id))studioSchoolWrap[id]=proof;
          }
          if (simpleDatedFlow && node.hasAttribute("data-cv-section-title") &&
              /^cv\.section\.(erfahrung|sprachen)\.heading$/.test(id)) {
            const row = node.closest<HTMLElement>("[data-cv-content-row]");
            const heading = node.closest<HTMLElement>("[data-cv-section]");
            const previous = row?.previousElementSibling;
            const peer = previous?.querySelector<HTMLElement>(
              "[data-cv-entry] [data-dossier-field-id$='.description']",
            );
            const range = document.createRange();
            if (peer) range.selectNodeContents(peer);
            if (row && heading?.parentElement === row && peer?.dataset.dossierFieldId &&
                [...range.getClientRects()].filter((r) => r.width > 0).length === 1) {
              const leadMm =
                ((heading.getBoundingClientRect().top - row.getBoundingClientRect().top) * 297) /
                frame.height;
              if (Number.isFinite(leadMm) && leadMm >= 0 && leadMm <= 10)
                datedRubricLeads[id] = {
                  previousId: peer.dataset.dossierFieldId,
                  previousText: peer.textContent?.trim() ?? "",
                  leadMm,
                };
            }
          }
          if (
            ((simpleDatedFlow && inkMm < 270) ||
              (defaultDatedFlow && inkMm >= 270 && canvas &&
                cvSectionLayout(source.cv.data, id.startsWith("cv.entry.schule:") ? "schule" : "erfahrung").width === "full")) &&
            id.endsWith(".description") &&
            /^cv\.entry\.(schule|erfahrung):/.test(id)
          ) {
            const entryId = id.slice(0, -".description".length);
            if (footprintSeen.has(entryId)) delete datedFootprints[entryId];
            else {
              footprintSeen.add(entryId);
              const content = node.parentElement;
              const entry = content?.parentElement;
              const preserveDenseFootprint =
                import.meta.env.VITE_CV_FLOW_DENSE_FOOTPRINT_LAB === "1" && inkMm >= 270 &&
                defaultDatedFlow;
              if (
                entry?.matches("[data-cv-entry]") &&
                entry.children.length === 2 &&
                entry.firstElementChild?.getAttribute("data-dossier-field-id") ===
                  entryId + ".date" &&
                content?.lastElementChild === node &&
                content.children.length <= 3
              ) {
                const body = Array.from(content.children).map((field) => {
                  const fieldId = field.getAttribute("data-dossier-field-id");
                  const text = field.textContent?.trim();
                  const range = document.createRange();
                  range.selectNodeContents(field);
                  const lines = new Set(
                    [...range.getClientRects()]
                      .filter((rect) => rect.width > 0)
                      .map((rect) => Math.round(rect.top * 2)),
                  ).size;
                  if (
                    !fieldId?.startsWith(entryId + ".") ||
                    !text ||
                    field.children.length ||
                    /[\r\n]/.test(text) ||
                    (field === node ? lines < 2 || lines > (preserveDenseFootprint ? 4 : 3) : lines !== 1)
                  )
                    return;
                  return { id: fieldId, text, lines };
                });
                const heightMm = (entry.getBoundingClientRect().height * 297) / frame.height;
                if (body.every((field) => field !== undefined) && heightMm > 0 && heightMm < 40) {
                  if (inkMm < 270) {
                    datedFootprints[entryId] = { heightMm, body };
                  } else if (preserveDenseFootprint && body.at(-1)?.lines === 4) {
                    datedFootprints[entryId] = { heightMm, body, preserveDenseFootprint: true };
                  } else if (canvas && body.at(-1)?.lines === 2) {
                    // Recheck the complete description against native half-point
                    // sizing and the actual rail coupling after the model is built.
                    const text = body.at(-1)!.text;
                    const advancePerPt = Math.max(...CLASSIC_WORD_MEASUREMENT_FACES.map((font) => {
                      canvas.font = `48pt ${font}`;
                      return (canvas.measureText(text).width * 0.75) / 48;
                    }));
                    const widthMm = (box.width * 210) / frame.width;
                    if (advancePerPt > 0 && widthMm > 0)
                      datedFootprints[entryId] = {
                        heightMm, body, oneLineNative: { advancePerPt, widthMm },
                      };
                  }
                }
              }
            }
          }
          let linePt = parseFloat(css.lineHeight) * 0.75 * cvDocumentZoom(node);
          // A repeated heading can be drawn on a continuation sheet. Keep
          // its first owner; a fragmented text field has no single owner.
          const existing = fields[id];
          if (existing && (existing.page === index + 1 || node.hasAttribute("data-cv-section-title")))
            continue;
          let horizontalScalePct: number | undefined;
          let nativeHalfPointReserve: true | undefined;
          let proseAdvancePerPt: number | undefined;
          let proseTrackWidthMm: number | undefined;
          if (
            canvas &&
            (id.endsWith(".description") || /^cv\.entry\.(hobbys|staerken):/.test(id)) &&
            css.fontStyle === "normal" &&
            css.fontWeight === "400" &&
            !node.querySelector("[data-dossier-field-id]")
          ) {
            const range = document.createRange();
            range.selectNodeContents(node);
            const lines = new Set(
              [...range.getClientRects()]
                .filter((line) => line.width > 0)
                .map((line) => Math.round(line.top * 2)),
            );
            // Match the source line count without inserting soft breaks into
            // editable prose. Use a bounded native glyph advance correction for
            // the Word face and the installed/common Writer fallback.
            const sizePt = parseFloat(css.fontSize) * 0.75 * cvDocumentZoom(node);
            const widthPt = ((box.width / frame.width) * 210 * 72) / 25.4 - 1;
            const text = node.textContent.trim();
            if (lines.size > 0 && Number.isFinite(sizePt) && widthPt > 0) {
              if (
                defaultDatedFlow &&
                lines.size === 1 &&
                /^cv\.entry\.erfahrung:.+\.description$/.test(id) &&
                node.children.length === 0 &&
                !/[\r\n]/.test(text)
              ) {
                const advancePerPt = Math.max(...CLASSIC_WORD_MEASUREMENT_FACES.map((font) => {
                  canvas.font = `48pt ${font}`;
                  return canvas.measureText(text).width * 0.75 / 48;
                }));
                practiceTracks.push({ id, text, widthMm: box.width * 210 / frame.width, advancePerPt });
              }
              if (naturalWrapPractice && lines.size >= 2 && lines.size <= 5 &&
                /^cv\.entry\.erfahrung:.+\.description$/.test(id)) {
                const measured = measureCvAuthoredNaturalWrap(node, frame.width);
                if (naturalWrapPractice[id]) {
                  delete naturalWrapPractice[id];
                  duplicateNaturalWrapFields.add(id);
                } else if (measured && !duplicateNaturalWrapFields.has(id)) {
                  const tracking = Number(node.dataset.cvJointPracticeTracking);
                  naturalWrapPractice[id] = index === 0 && tracking >= -.12 && tracking < 0
                    ? { ...measured, sharedTrackingPt: tracking } : measured;
                }
              }
              if (studioManualBreak && !index && lines.size>=2 && lines.size<=5 &&
                /^cv[.]entry[.]erfahrung:[^.]+[.]description$/.test(id)) {
                const proof=measureCvAuthoredLastLine(node,frame.width);
                if(studioManualBreak[id]){
                  delete studioManualBreak[id];
                  duplicateStudioManualBreak.add(id);
                }else if(proof && !duplicateStudioManualBreak.has(id))studioManualBreak[id]=proof;
              }
              if (continuationProjectWrap && index===1 && lines.size===2 &&
                /^cv[.]entry[.]custom:[^.]+[.]description$/.test(id)) {
                const m=measureCvAuthoredNaturalWrap(node,frame.width);
                if (continuationProjectWrap[id]) {
                  delete continuationProjectWrap[id];
                  duplicateProjectWrapFields.add(id);
                } else if (m && !duplicateProjectWrapFields.has(id)) continuationProjectWrap[id]=m;
              }
              if (sidebarNaturalWrapPractice && index===0 && lines.size===2 &&
                /^cv\.entry\.erfahrung:.+\.description$/.test(id) && node.closest("[data-cv-main]")) {
                const measured=measureCvAuthoredNaturalWrap(node,frame.width);
                if(sidebarNaturalWrapPractice[id]){
                  delete sidebarNaturalWrapPractice[id];
                  duplicateSidebarNaturalWrapFields.add(id);
                }else if(measured && !duplicateSidebarNaturalWrapFields.has(id))sidebarNaturalWrapPractice[id]=measured;
              }
              if (multilinePractice && lines.size >= 3 && lines.size <= 5 &&
                /^cv\.entry\.erfahrung:.+\.description$/.test(id)) {
                const track = measureCvMultilineReading(node, frame.width, canvas);
                if (track) multilinePractice[id] = track;
              }
              if (sidebarTwoLinePractice && index === 0 && lines.size === 2 &&
                /^cv\.entry\.erfahrung:.+\.description$/.test(id)) {
                const track = measureCvTwoLineReading(node, box.width * 210 / frame.width, canvas, true);
                if (track) sidebarTwoLinePractice[id] = track;
              }
              if (twoLinePractice && simpleDatedFlow && lines.size === 2 &&
                /^cv\.entry\.erfahrung:.+\.description$/.test(id)) {
                const track = measureCvTwoLineReading(node, box.width * 210 / frame.width, canvas);
                if (track) twoLinePractice[id] = track;
              }
              if (singleLinePractice && simpleDatedFlow && lines.size === 1 &&
                node.children.length === 0 && /^cv\.entry\.erfahrung:.+\.description$/.test(id) &&
                !/[\r\n\t]/.test(text)) {
                const advancePerPt = Math.max(...CLASSIC_WORD_MEASUREMENT_FACES.map(font => {
                  canvas.font = `48pt ${font}`;
                  return canvas.measureText(text).width * 0.75 / 48;
                }));
                const widthMm = box.width * 210 / frame.width;
                if (advancePerPt > 0 && widthMm > 0) singleLinePractice[id] = { text, widthMm, advancePerPt };
              }
              if (lines.size === 1 && id.endsWith(".description") &&
                  source.settings.cvLayout === "classic" && sheets.length === 1 &&
                  ["modern", "brief"].includes(source.cv.design.template)) {
                proseTrackWidthMm = box.width * 210 / frame.width;
                proseAdvancePerPt = Math.max(...CLASSIC_WORD_MEASUREMENT_FACES.map(font => {
                  canvas.font = `48pt ${font}`;
                  return canvas.measureText(text).width * 0.75 / 48;
                }));
              }
              const fit = fitClassicProseAdvance(canvas, text, sizePt, widthPt, lines.size);
              if (fit && (!fit.extraLines || inkMm >= 270)) {
                horizontalScalePct = fit.pct;
                // If a long, editable paragraph still needs extra lines at
                // the minimum glyph scale, use its remaining leading budget.
                // This is local to an already tight sheet, not a smaller font.
                if (fit.extraLines && lines.size >= 20)
                  linePt *= Math.max(0.94, lines.size / (lines.size + fit.extraLines + 0.5));
                else if (fit.extraLines && inkMm >= 270 && sizePt >= 9)
                  nativeHalfPointReserve = true;
              }
            }
          }
          let labelWidthMm: number | undefined;
          if (canvas && id.startsWith("cv.entry.sprachen:") && id.endsWith(".name")) {
            const sizePt = parseFloat(css.fontSize) * 0.75 * cvDocumentZoom(node);
            const size = Math.round(sizePt * 2) / 2;
            if (Number.isFinite(size) && size > 0) {
              const text = node.textContent.trim();
              const widths = CLASSIC_WORD_MEASUREMENT_FACES.map((faces) => {
                canvas.font = `bold ${size}pt ${faces}`;
                return (canvas.measureText(text).width * 25.4) / 96;
              });
              // A fixed track must also cover native rounding and its bold fallback face.
              labelWidthMm = Math.max(...widths) + 1;
            }
          }
          const dateAdvance =
            canvas && source.settings.cvLayout === "classic"
              ? measureSingleLineCvDate(node, canvas)
              : undefined;
          const wrappedSchoolDate = (
            (import.meta.env.VITE_CV_EDGE_WRAPPED_SCHOOL_DATE_PILOT==="1" &&
              String(source.cv.design.template)==="edge") ||
            (import.meta.env.VITE_CV_VIOLET_COUPLED_SPARSE_WRAP_PILOT==="1" &&
              String(source.cv.design.template)==="violetPulse") ||
            (import.meta.env.VITE_CV_DIAGONAL_COUPLED_SPARSE_WRAP_PILOT==="1" &&
              String(source.cv.design.template)==="diagonal")) && source.settings.cvLayout==="classic" &&
            sheets.length===2 && index===0 ? measureWrappedSparseSchoolDate(node) : undefined;
          const authoredDateColor = import.meta.env.VITE_CV_FLOW_DATE_COLOR_LAB === "1" &&
            css.opacity === "1" && css.fontWeight === "400" && dateAdvance && node.hasAttribute("data-cv-muted") &&
            !source.settings.fieldStyles?.[id] && !source.cv.elementStyles?.[id]
              ? /^rgb\((\d+),\s*(\d+),\s*(\d+)\)$/.exec(css.color)
              : null;
          const dateInk = authoredDateColor
            ? { text: node.textContent.trim(),
                hex: authoredDateColor.slice(1).map((x) => Number(x).toString(16).padStart(2, "0")).join("").toUpperCase() }
            : undefined;
          const metric = {
            page: index + 1,
            ...(dateAdvance ? { dateAdvance } : {}),
            ...(wrappedSchoolDate ? { wrappedSchoolDate } : {}),
            ...(dateInk ? { dateInk } : {}),
            ...(proseAdvancePerPt && proseTrackWidthMm ? { proseAdvancePerPt, proseTrackWidthMm } : {}),
            ...(Number.isFinite(linePt) && linePt > 0 ? { linePt } : {}),
            ...(horizontalScalePct ? { horizontalScalePct } : {}),
            ...(nativeHalfPointReserve ? { nativeHalfPointReserve } : {}),
          };
          if (existing) {
            existing.page = 0;
            existing.fragments?.push({ ...metric, text: node.textContent });
          } else {
            fields[id] = {
              ...metric,
              ...(labelWidthMm ? { labelWidthMm } : {}),
              ...(id.endsWith(".description") ? { fragments: [{ ...metric, text: node.textContent }] } : {}),
            };
          }
        }
        pageInkMm[index] = inkMm;
      }
      const datedOpeningRhythm = sheets.length === 2 && source.settings.cvLayout === "classic" &&
        source.settings.cvSectionGapMm == null && !source.cv.data.person.foto &&
        !Object.keys(source.settings.fieldStyles ?? {}).some((id) => id.startsWith("cv.")) &&
        !Object.keys(source.cv.elementStyles ?? {}).length &&
        cvSectionLayout(source.cv.data, "erfahrung").width === "full" && pageInkMm[0] >= 270
        ? measureDatedOpeningRhythm(sheets[0])
        : undefined;
      const datedCompactPitch =
        defaultDatedFlow &&
        pageInkMm[0] >= 270 &&
        (["schule", "erfahrung"] as const).every((key) => {
          const layout = cvSectionLayout(source.cv.data, key);
          return layout.width === "full" && layout.positioning === "flow" && layout.packing === "rows";
        })
          ? measureDatedCompactPitch(sheets[0])
          : undefined;
      const datedContinuationPitch = sheets.length === 2 && source.settings.cvLayout === "classic" &&
        source.settings.cvSectionGapMm == null && !source.cv.data.person.foto &&
        !Object.keys(source.settings.fieldStyles ?? {}).some((id) => id.startsWith("cv.")) &&
        !Object.keys(source.cv.elementStyles ?? {}).length &&
        cvSectionLayout(source.cv.data, "erfahrung").width === "full"
        ? measureDatedContinuationPitch(sheets[1])
        : undefined;
      const readingGeometry =
        defaultDatedFlow && practiceTracks.length >= 3
          ? measureCvReadingGeometry(sheets[0], pageInkMm[0], practiceTracks)
          : undefined;
      const modernClassicMasthead =
        import.meta.env.VITE_CV_FLOW_MODERN_CLASSIC_MASTHEAD_LAB === "1" &&
        useAuthored && source.cv.design.template==="modern" && sheets.length<=2 &&
        source.settings.cvLayout==="classic" && !source.cv.data.person.foto && !freeReference &&
        !source.cv.data.person.untertitel && !Object.keys(source.cv.data.person.nameStyle??{}).length
        ? (() => {
            const f=measureVisibleCvText([sheets[0]])[0].find(v=>v.id==="cv.person.name");
            return f && {text:f.text.trim(), lines:f.lines, xPt:f.xPt, topPt:f.firstTopPt,
              baselinePt:f.baselinePt, sizePt:f.sizePt, widthPt:f.firstWidthPt};
          })() : undefined;
      const measuredBaselines = import.meta.env.VITE_CV_FLOW_LAB === "1" &&
        sheets.length === 1 && source.settings.cvLayout === "classic" &&
        !source.cv.design.useElements && source.settings.cvSectionGapMm == null
        ? measureVisibleCvText(sheets)[0]
        : undefined;
      const compactMonthGutters = import.meta.env.VITE_CV_FLOW_NATIVE_MONTH_TRACK_LAB === "1" &&
        (useAuthored || legacySidebar && source.settings.sidebarSide === "left") && source.settings.cvLayout !== "classic" && sheets.length <= 2 &&
        !freeReference && !source.cv.design.useElements && source.settings.cvSectionGapMm == null &&
        !Object.keys(source.cv.elementStyles ?? {}).length &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv."))
        ? sheets.flatMap(sheet => Array.from(sheet.querySelectorAll<HTMLElement>("[data-cv-month-fit]")).flatMap<{ id: string; text: string; gapPt?: number; legacyTrackPt?: number }>(node => {
            const id = node.dataset.dossierFieldId;
            const text = node.textContent?.trim();
            const title = node.nextElementSibling?.querySelector<HTMLElement>("[data-cv-entry-title]");
            const sheetWidth = sheet.getBoundingClientRect().width;
            if (!id || !text || !title || sheetWidth <= 0) return [];
            const range = document.createRange();
            range.selectNodeContents(node);
            const lines = Array.from(range.getClientRects()).filter(rect => rect.width > 0);
            if (lines.length !== 1) return [];
            const gapPt = (title.getBoundingClientRect().left - lines[0].right) * (210 * 72 / 25.4) / sheetWidth;
            if (useAuthored && node.style.transform.startsWith("scaleX(") && gapPt >= 3.8 && gapPt <= 5.1)
              return [{ id, text, gapPt }];
            // A legacy one-page host deliberately keeps its native fonts;
            // its physical rail is evidence, not an authored pixel target.
            const legacyTrackPt = (title.getBoundingClientRect().left - lines[0].left) * (210 * 72 / 25.4) / sheetWidth;
            return legacySidebar && source.settings.sidebarSide === "left" &&
              legacyTrackPt >= 68 && legacyTrackPt <= 70 && Number(getComputedStyle(node).fontWeight) >= 600
              ? [{ id, text, legacyTrackPt }] : [];

          }))
        : undefined;
      const authoredRoleTitleWidths = measureRoleCohort && useAuthored && !freeReference
        ? roleCohort(sheets) : undefined;
      const stablePortraitBodyCadence =
        import.meta.env.VITE_CV_FLOW_STABLE_PORTRAIT_BODY_CADENCE_LAB === "1" &&
        useAuthored && sheets.length === 1 && String(source.cv.design.template) === "modern" &&
        source.settings.cvLayout !== "classic" && source.settings.sidebarSide === "right" &&
        !!source.cv.data.person.foto && !freeReference && !source.cv.design.useElements &&
        source.settings.cvSectionGapMm == null && !Object.keys(source.cv.elementStyles ?? {}).length &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv."))
          ? measureVisibleCvText(sheets)[0].filter(f =>
              /^cv\.entry\.erfahrung:[^.]+\.(title|place|description)$/.test(f.id))
          : undefined;
      const rightPortraitPracticeInk =
        import.meta.env.VITE_CV_FLOW_RIGHT_PORTRAIT_PRACTICE_WIDTH_LAB === "1" &&
        useAuthored && sheets.length === 1 && source.settings.cvLayout !== "classic" &&
        source.settings.sidebarSide === "right" && !!source.cv.data.person.foto &&
        !freeReference && !source.cv.design.useElements && source.settings.cvSectionGapMm == null &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")) &&
        !Object.keys(source.cv.elementStyles ?? {}).length
          ? measureVisibleCvText(sheets)[0].filter(f =>
              f.lines === 1 && /^cv\.entry\.erfahrung:[^.]+\.title$/.test(f.id))
          : undefined;
      const reservedStockNameOptics =
        import.meta.env.VITE_CV_FLOW_RESERVED_STOCK_NAME_OPTICS_LAB === "1" &&
        useAuthored && ["serioes", "citrus", "ledger", "brief"].includes(String(source.cv.design.template)) &&
        source.settings.cvLayout === "classic" && sheets.length <= 2 && canvas && !freeReference &&
        !source.cv.data.person.foto && !source.cv.data.person.untertitel &&
        source.settings.cvSectionGapMm == null && !Object.keys(source.cv.data.person.nameStyle ?? {}).length &&
        !Object.keys(source.settings.fieldStyles ?? {}).some((id) => id.startsWith("cv.")) &&
        !Object.keys(source.cv.elementStyles ?? {}).length ? (() => {
          const f = measureVisibleCvText([sheets[0]])[0].find((v) => v.id === "cv.person.name");
          if (!f || f.lines !== 1 || !f.text.trim() || Number(f.weight) < 700) return;
          return {text: f.text.trim(), sizePt: f.sizePt, widthPt: f.firstWidthPt,
            ascentPt: f.baselinePt - f.firstTopPt,
            advancePerPt: CLASSIC_WORD_MEASUREMENT_FACES.map((face) => {
              canvas.font = `700 48pt ${face}`;
              return canvas.measureText(f.text.trim()).width / 64;
            })};
        })() : undefined;
      const reservedNameSize =
        import.meta.env.VITE_CV_FLOW_RESERVED_NAME_SIZE_LAB === "1" &&
        useAuthored && String(source.cv.design.template) === "monoLuxe" && canvas && measuredBaselines &&
        !freeReference && !source.cv.data.person.foto && !source.cv.data.person.untertitel &&
        !Object.keys(source.cv.data.person.nameStyle ?? {}).length &&
        !Object.keys(source.settings.fieldStyles ?? {}).some((id) => id.startsWith("cv.")) &&
        !Object.keys(source.cv.elementStyles ?? {}).length ? (() => {
          const f = measureVisibleCvText(sheets)[0].find((v) => v.id === "cv.person.name");
          if (!f || f.lines !== 1 || !f.text.trim() || Number(f.weight) !== 700) return;
          return { text: f.text.trim(), sizePt: f.sizePt, widthPt: f.firstWidthPt,
            advancePerPt: CLASSIC_WORD_MEASUREMENT_FACES.map((font) => {
              canvas.font = `700 48pt ${font}`;
              return canvas.measureText(f.text.trim()).width / 64;
            }) };
        })() : undefined;
      const languageLevelInk =
        import.meta.env.VITE_CV_FLOW_LANGUAGE_LEVEL_INK_LAB === "1" && useAuthored && measuredBaselines &&
        !freeReference && !Object.keys(source.settings.fieldStyles ?? {}).some((id) => id.startsWith("cv.")) &&
        !Object.keys(source.cv.elementStyles ?? {}).length
          ? measuredBaselines.filter((f) => /^cv\.entry\.sprachen:.+\.level$/.test(f.id) &&
              f.lines === 1 && f.toLastOriginPt !== undefined)
            .map((f) => ({ id: f.id, text: f.text, widthPt: f.toLastOriginPt! }))
          : undefined;
      const authoredListTracks =
        import.meta.env.VITE_CV_FLOW_AUTHORED_LIST_TRACK_LAB === "1" &&
        useAuthored && source.cv.design.template === "verlauf" && measuredBaselines && !freeReference &&
        !Object.keys(source.settings.fieldStyles ?? {}).some((id) => id.startsWith("cv.")) &&
        !Object.keys(source.cv.elementStyles ?? {}).length
          ? readAuthoredListTracks(sheets[0], measureVisibleCvText(sheets)[0]) : undefined;
      const continuationListIndent =
        import.meta.env.VITE_CV_FLOW_CONTINUATION_LIST_INDENT_LAB === "1" && sheets.length === 2 &&
        ["modern", "brief", "studio3"].includes(String(source.cv.design.template)) &&
        source.settings.cvLayout === "classic" && !freeReference && !source.cv.design.useElements &&
        source.settings.cvSectionGapMm == null &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")) &&
        !Object.keys(source.cv.elementStyles ?? {}).length
        ? readAuthoredListTracks(sheets[1], measureVisibleCvText(sheets)[1]) : undefined;
      const stockContinuationListTracks =
        ((import.meta.env.VITE_CV_FLOW_TERRACOTTA_BULLET_TAB_LAB==="1" &&
          String(source.cv.design.template)==="terracotta") ||
         (import.meta.env.VITE_CV_KLASSISCH_CONTINUATION_FINISH_LAB==="1" &&
          String(source.cv.design.template)==="klassisch" && !source.cv.design.sectionTitlePill) ||
         (import.meta.env.VITE_CV_FLOW_PAIRED_STOCK_BULLET_TAB_LAB==="1" &&
          ["sonne","edge","gallery"].includes(String(source.cv.design.template))) ||
         (import.meta.env.VITE_CV_FLOW_SHARED_DENSE_CONTINUATION_LIST_LAB==="1" &&
          ["human","serioes","studio"].includes(String(source.cv.design.template)))) &&
        sheets.length===2 && source.settings.cvLayout==="classic" &&
        !freeReference && !source.cv.design.useElements && source.settings.cvSectionGapMm==null &&
        !Object.keys(source.settings.fieldStyles??{}).some(id=>id.startsWith("cv.")) &&
        !Object.keys(source.cv.elementStyles??{}).length
        ? readAuthoredListTracks(sheets[1],measureVisibleCvText(sheets)[1]) : undefined;
      const dateBackdrops =
        import.meta.env.VITE_CV_FLOW_AUTHORED_DATE_BACKDROP_LAB === "1" &&
        useAuthored && source.cv.design.template === "verlauf" && !source.cv.design.paperColor &&
        measuredBaselines && !freeReference &&
        !Object.keys(source.settings.fieldStyles ?? {}).some((id) => id.startsWith("cv.")) &&
        !Object.keys(source.cv.elementStyles ?? {}).length
          ? readCvDateBackdrops(sheets[0], measureVisibleCvText(sheets)[0]) : undefined;
      const briefMasonryInk =
        import.meta.env.VITE_CV_FLOW_BRIEF_MASONRY_INK_LAB === "1" && useAuthored && canvas &&
        source.cv.design.template === "brief" && source.settings.cvLayout === "classic" &&
        !source.cv.design.sectionTitlePill && !source.cv.design.useElements &&
        !source.cv.design.paperColor && !source.cv.design.sectionTitleItalic &&
        !source.cv.design.sectionTitleUnderline &&
        source.settings.cvSectionGapMm == null && !freeReference && !source.cv.data.person.foto &&
        !Object.keys(source.settings.fieldStyles ?? {}).some((id) => id.startsWith("cv.")) &&
        !Object.keys(source.cv.elementStyles ?? {}).length &&
        cvSectionOrder(source.cv.data).some((key) => {
          const layout = cvSectionLayout(source.cv.data, key);
          return layout.width === "half" && layout.packing === "masonry";
        }) ? (() => {
          type Ink = NonNullable<NonNullable<InteriorTextMetrics["cvPageFlow"]>["briefMasonryInk"]>[number];
          const seen = new Set<string>(), out: Ink[] = [];
          const rgb = (css: string) => {
            const parts = css.match(/^(?:rgba?\(|color\(srgb )([\d., /+-]+)\)$/)?.[1]
              ?.match(/-?[\d.]+/g)?.map(Number);
            if (!parts || (parts.length !== 3 && parts.length !== 4) ||
                !parts.every(Number.isFinite)) return;
            const normalized = css.startsWith("color(srgb ");
            const color = parts.slice(0,3).map((n) =>
              Math.round(Math.max(0,Math.min(255,n*(normalized?255:1))))
                .toString(16).padStart(2,"0")).join("").toUpperCase();
            return { color, opacity: Math.min(1,Math.max(0,parts[3] ?? 1)) };
          };
          for (const [index, sheet] of sheets.entries()) {
            const pg = sheet.getBoundingClientRect();
            if (!(pg.width > 0 && pg.height > 0)) return;
            const fields = measureVisibleCvText([sheet])[0];
            for (const f of fields) {
              const title = f.id === "cv.documentTitle";
              if (!(title && index === 0) &&
                  !/^cv\.section\.(schule|erfahrung|sprachen|hobbys|staerken|referenzen)\.heading$/.test(f.id))
                continue;
              const nodes = sheet.querySelectorAll<HTMLElement>(`[data-dossier-field-id="${f.id}"]`);
              if (nodes.length !== 1 || f.lines !== 1 || seen.has(f.id)) return;
              const el = nodes[0], css = getComputedStyle(el);
              if (!title && !el.hasAttribute("data-cv-section-title")) return;
              const caps = css.textTransform === "uppercase", text = el.textContent?.trim() ?? "";
              const ink = rgb(css.color), weight = Number(css.fontWeight);
              const box = el.getBoundingClientRect(), xScale = 210 / pg.width;
              const trackingPt = css.letterSpacing === "normal" ? 0 :
                parseFloat(css.letterSpacing) * f.sizePt / f.sizePx;
              if (!text || !ink || ink.opacity < 0.99 || weight !== 700 || !Number.isFinite(trackingPt) ||
                  trackingPt < 0 || trackingPt > (title ? 2.8 : 1.5) || !caps ||
                  (caps ? text.toLocaleUpperCase("de-CH") : text) !== f.text) return;
              const nameAdvancePerPt = Math.max(...CLASSIC_WORD_MEASUREMENT_FACES.map((font) => {
                canvas.font = `700 48pt ${font}`;
                return canvas.measureText(f.text).width / 64;
              }));
              const art = el.parentElement?.querySelector<HTMLElement>("[data-cv-accent='section']");
              let rule: Ink["rule"];
              let ruleCentrePt: number | undefined;
              if (!title && art) {
                const ink = getComputedStyle(art), line = art.getBoundingClientRect();
                const paint = rgb(ink.backgroundColor);
                const opacity = Number(ink.opacity) * (paint?.opacity ?? 0);
                if (paint && opacity >= 0.1 && opacity <= 1 && line.width > 60 && line.height > 0 &&
                    line.left > box.right && Math.abs(line.top + line.height/2 - (box.top+box.height/2)) < 3) {
                  rule = { color: paint.color, opacity, xMm: (line.left-box.left)*xScale,
                    yMm: (line.top-box.top)*297/pg.height,
                    widthMm: line.width*xScale, heightMm: line.height*297/pg.height };
                  if (sheets.length===1 && import.meta.env.VITE_CV_FLOW_FINAL_BRIEF_INLINE_RULE_FIT_LAB==="1")
                    ruleCentrePt=(line.top+line.height/2-pg.top)*297*72/25.4/pg.height;
                }
              }
              if (!title && !rule) return;
              out.push({ id: f.id, text, color: ink.color, caps, trackingPt, nameAdvancePerPt, rule, ruleCentrePt });
              seen.add(f.id);
            }
          }
          return seen.has("cv.documentTitle") && out.length >= 5 && out.length <= 7 ? out : undefined;
        })() : undefined;
      const ledgerRubricRules =
        import.meta.env.VITE_CV_FLOW_LEDGER_MEASURED_RUBRIC_LINES_LAB === "1" &&
        String(source.cv.design.template) === "ledger";
      const masonryRubricRules =
        (ledgerRubricRules || (import.meta.env.VITE_CV_FLOW_AUTHORED_MASONRY_RUBRIC_LAB === "1" &&
          source.cv.design.template === "modern")) && useAuthored && sheets.length===1 &&
        source.settings.cvLayout==="classic" && source.settings.cvSectionGapMm==null &&
        !freeReference && !source.cv.design.useElements && !source.cv.design.sectionTitlePill &&
        !source.cv.data.person.foto && canvas && measuredBaselines &&
        !Object.keys(source.cv.elementStyles ?? {}).length &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id=>id.startsWith("cv.")) &&
        cvSectionOrder(source.cv.data).some(key=>{
          const layout=cvSectionLayout(source.cv.data,key);
          return layout.width==="half" && layout.packing==="masonry";
        }) ? (() => {
          const page=sheets[0], frame=page.getBoundingClientRect();
          if(!frame.width || !frame.height)return;
          return measuredBaselines.flatMap(f=>{
            if(!(ledgerRubricRules
              ? /^cv\.section\.(schule|erfahrung|sprachen|hobbys|staerken|referenzen)\.heading$/
              : /^cv\.section\.(erfahrung|sprachen|hobbys|staerken)\.heading$/).test(f.id) ||
               f.lines!==1 || Number(f.weight)<700)return [];
            const hits=page.querySelectorAll<HTMLElement>(`[data-dossier-field-id="${f.id}"]`);
            const el=hits[0],art=el?.parentElement?.querySelector<HTMLElement>("[data-cv-accent='section']");
            if(hits.length!==1 || !art)return [];
            const s=getComputedStyle(art),elBox=el.getBoundingClientRect(),line=art.getBoundingClientRect();
            const rgb=s.backgroundColor.match(/\d*\.?\d+/g)?.map(Number);
            if(!rgb || ![3,4].includes(rgb.length) || rgb.slice(0,3).some(v=>v<0 || v>255) ||
              getComputedStyle(el).textTransform!=="uppercase" || line.left<=elBox.right ||
              line.width<55 || !line.height ||
              Math.abs(line.top+line.height/2-elBox.top-elBox.height/2)>3)return [];
            const color=rgb.slice(0,3).map(v=>Math.round(v).toString(16).padStart(2,"0")).join("").toUpperCase();
            const opacity=Number(s.opacity)*(rgb[3]??1),mm=210/frame.width,vertical=297/frame.height;
            if(!Number.isFinite(opacity) || opacity<0.1 || opacity>1)return [];
            const nameAdvancePerPt=Math.max(...CLASSIC_WORD_MEASUREMENT_FACES.map(font=>{
              canvas.font=`700 48pt ${font}`;return canvas.measureText(f.text).width/64;
            }));
            return [{id:f.id,text:f.text,nameAdvancePerPt,
              ...(ledgerRubricRules ? { authoredTopPt: (line.top-frame.top)*vertical*72/25.4 } : {}),
              rule:{color,opacity,xMm:(line.left-elBox.left)*mm,
              yMm:(line.top-elBox.top)*vertical,widthMm:line.width*mm,heightMm:line.height*vertical}}];
          });
        })() : undefined;
      const rightSidebarProse = import.meta.env.VITE_CV_FLOW_RIGHT_SIDEBAR_PROSE_LAB === "1" &&
        sheets.length === 1 && source.cv.design.template === "serioes" &&
        source.settings.cvLayout !== "classic" && source.settings.sidebarSide === "right" &&
        Boolean(source.cv.data.person.foto) && !source.cv.design.useElements &&
        source.settings.cvSectionGapMm == null && !freeReference && canvas &&
        !Object.keys(source.cv.elementStyles ?? {}).length &&
        !Object.keys(source.settings.fieldStyles ?? {}).some((id) => id.startsWith("cv.")) ? (() => {
          const page=sheets[0], pw=page.getBoundingClientRect().width;
          if (!(pw>0)) return;
          const out: NonNullable<NonNullable<InteriorTextMetrics["cvPageFlow"]>["rightSidebarProse"]> = {};
          const used=new Set<string>();
          for (const el of page.querySelectorAll<HTMLElement>(
            "[data-cv-main] [data-dossier-field-id$='.description']")) {
            const id=el.dataset.dossierFieldId!;
            if (!/^cv\.entry\.erfahrung:.+\.description$/.test(id)) continue;
            if (used.has(id)) return;
            used.add(id);
            const css=getComputedStyle(el);
            if (css.fontStyle!=="normal" || css.fontWeight!=="400" ||
                (css.letterSpacing!=="normal" && parseFloat(css.letterSpacing)!==0))
              continue;
            const m=measureCvTwoLineReading(el,el.getBoundingClientRect().width*210/pw,canvas,true);
            if (m?.pinnedRegular) out[id]=m;
          }
          return Object.keys(out).length>=2?out:undefined;
        })() : undefined;
      const briefMasonryProse = briefMasonryInk && sheets.length === 1 && canvas &&
        import.meta.env.VITE_CV_FLOW_BRIEF_MASONRY_PROSE_LAB === "1" ? (() => {
          const page = sheets[0], width = page.getBoundingClientRect().width;
          if (!(width > 0)) return;
          const out: NonNullable<NonNullable<InteriorTextMetrics["cvPageFlow"]>["briefMasonryProse"]> = {};
          const seen = new Set<string>();
          for (const element of page.querySelectorAll<HTMLElement>("[data-dossier-field-id$='.description']")) {
            const id = element.dataset.dossierFieldId!;
            if (!/^cv\.entry\.erfahrung:.+\.description$/.test(id)) continue;
            if (seen.has(id)) return;
            seen.add(id);
            const css = getComputedStyle(element);
            if (css.fontStyle !== "normal" || css.fontWeight !== "400" ||
                  (css.letterSpacing !== "normal" && parseFloat(css.letterSpacing) !== 0)) continue;
            const widthMm = element.getBoundingClientRect().width * 210 / width;
            const metric = measureCvTwoLineReading(element, widthMm, canvas, true);
            if (metric) out[id] = metric;
          }
          return Object.keys(out).length >= 2 ? out : undefined;
        })() : undefined;
      const measuredName = import.meta.env.VITE_CV_FLOW_MASTHEAD_SIZE_LAB === "1" &&
        !source.cv.data.person.untertitel && !source.cv.data.person.foto &&
        !Object.keys(source.cv.data.person.nameStyle ?? {}).length &&
        !Object.keys(source.settings.fieldStyles ?? {}).some((key) => key.startsWith("cv.")) &&
        !Object.keys(source.cv.elementStyles ?? {}).length &&
        measuredBaselines?.find((m) => m.id === "cv.person.name" && m.lines === 1 &&
          Number(m.weight) >= 700 && m.text.length < 30);
      const mastheadName = measuredName ? {
        text: measuredName.text, sizePt: measuredName.sizePt, widthPt: measuredName.firstWidthPt,
      } : undefined;
      const readOwnedRuleGeometry = (
        sheet: HTMLElement,
        measuredFields: ReturnType<typeof measureVisibleCvText>[number],
      ) => {
        const frame = sheet.getBoundingClientRect();
        const geometry: NonNullable<NonNullable<InteriorTextMetrics["cvPageFlow"]>["measuredRuleGeometry"]> = {};
        const colorHex = (value: string) => {
          const rgb = value.match(/^rgb\(\s*(\d+),\s*(\d+),\s*(\d+)\)$/);
          return rgb?.slice(1).map((n) => Number(n).toString(16).padStart(2, "0")).join("").toUpperCase();
        };
        for (const node of sheet.querySelectorAll<HTMLElement>("[data-cv-section-title][data-dossier-field-id]")) {
          const id = node.dataset.dossierFieldId;
          const heading = measuredFields.find((m) => m.id === id && m.lines === 1);
          const main = (node.closest("[data-cv-main]") ??
            (import.meta.env.VITE_CV_FLOW_MODERN_CONTINUATION_RULE_PAINT_LAB === "1" &&
              source.cv.design.template === "modern" && source.settings.sidebarSide === "left"
                ? node.closest("[data-cv-sidebar-content]") : null))?.getBoundingClientRect();
          const rule = node.parentElement?.querySelector("[data-cv-accent='section']");
          if (!id || !heading || !main || !rule || !frame.width || !frame.height ||
            (source.cv.design.headingRule === "short" && source.cv.design.template !== "brief")) continue;
          const title = node.getBoundingClientRect(), bar = rule.getBoundingClientRect();
          const style = getComputedStyle(rule), ink = colorHex(getComputedStyle(node).color);
          const color = colorHex(style.backgroundColor), opacity = Number(style.opacity);
          const flushVerlaufRule = import.meta.env.VITE_CV_FLOW_VERLAUF_OPENING_RULE_LEAD_LAB === "1" &&
            source.cv.design.template === "verlauf" && source.settings.cvLayout === "classic" &&
            sheets.length === 2 && sheet === sheets[0] &&
            Math.abs(bar.left-title.right)<.1 && Math.abs(title.left-main.left)<.1;
          const flushVerlaufTail = import.meta.env.VITE_CV_FLOW_VERLAUF_CONTINUATION_RAIL_LAB === "1" &&
            source.cv.design.template === "verlauf" && source.settings.cvLayout === "classic" &&
            sheets.length === 2 && sheet === sheets[1] &&
            Math.abs(bar.left-title.right)<.1 && Math.abs(title.left-main.left)<.1;
          if (!ink || !color || !Number.isFinite(opacity) || opacity <= 0 || !title.height ||
            bar.width < 16 || bar.height <= 0 || (!flushVerlaufRule && !flushVerlaufTail && bar.left <= title.right) ||
            Math.abs(bar.right - main.right) > 1.5 ||
            Math.abs(bar.top + bar.height / 2 - (title.top + title.height / 2)) > 3) continue;
          const factor = 210 / frame.width;
          geometry[id] = {
            text: heading.text,
            centrePt: (bar.top + bar.height / 2 - frame.top) * 297 * 72 / 25.4 / frame.height,
            surface: {
              variant: "rule", widthMm: title.width * factor, rowWidthMm: (bar.right - title.left) * factor,
              heightMm: title.height * 297 / frame.height, paddingXMm: 0, paddingYMm: 0, ink, outlineMm: 0,
              rule: { color, opacity, gapMm: (bar.left - title.right) * factor, heightMm: bar.height * 297 / frame.height },
            },
          };
        }
        return geometry;
      };
      const measuredRuleGeometry = measuredBaselines &&
        (import.meta.env.VITE_CV_FLOW_RULE_LAB === "1" || import.meta.env.VITE_CV_FLOW_PAINT_LAB === "1")
        ? readOwnedRuleGeometry(sheets[0], measuredBaselines) : undefined;
      const ownedSidebarContinuation =
        import.meta.env.VITE_CV_FLOW_SIDEBAR_CONTINUATION_LAB === "1" && allowTwoPageSidebar &&
        source.settings.cvLayout !== "classic" &&
        !Object.keys(source.settings.fieldStyles ?? {}).some((id) => id.startsWith("cv.")) &&
        !Object.keys(source.cv.elementStyles ?? {}).length;
      const measuredBaselinesByPage = import.meta.env.VITE_CV_FLOW_MULTIPAGE_LAB === "1" &&
        sheets.length === 2 && (source.settings.cvLayout === "classic" || ownedSidebarContinuation) &&
        !source.cv.design.useElements && source.settings.cvSectionGapMm == null && !freeReference
        ? measureVisibleCvText(sheets, import.meta.env.VITE_CV_COLORFUL_TWO_LINE_NAME_PILOT === "1" && source.cv.design.template === "colorful")
        : undefined;
      const stockInlineRuleProjection =
        (import.meta.env.VITE_CV_FLOW_STOCK_TWO_PAGE_INLINE_RULE_LAB === "1" &&
         source.cv.design.template === "edel") ||
        (import.meta.env.VITE_CV_FLOW_KLASSISCH_TWO_PAGE_INLINE_RULE_LAB === "1" &&
         source.cv.design.template === "klassisch") ||
        (import.meta.env.VITE_CV_FLOW_EDEL_DARK_TWO_PAGE_INLINE_RULE_LAB === "1" &&
         String(source.cv.design.template) === "edelDark") ||
        (import.meta.env.VITE_CV_FLOW_TRADITIONAL_TWO_PAGE_INLINE_RULE_LAB === "1" &&
         ["welle","pastell"].includes(String(source.cv.design.template))) ||
        (import.meta.env.VITE_CV_FLOW_MONO_LUXE_TWO_PAGE_INLINE_RULE_LAB === "1" &&
         String(source.cv.design.template) === "monoLuxe");
      const measuredOpeningRuleGeometry =
        ((import.meta.env.VITE_CV_FLOW_BRIEF_OPENING_INLINE_RULE_LAB === "1" &&
          String(source.cv.design.template) === "brief") || stockInlineRuleProjection ||
          (import.meta.env.VITE_CV_FLOW_COLORFUL_OPENING_RULE_EDGE_LAB === "1" &&
           source.cv.design.template === "colorful") ||
          (import.meta.env.VITE_CV_FLOW_PAIRED_OPENING_RULE_EDGE_LAB === "1" &&
           ["edge","sunrise"].includes(String(source.cv.design.template))) ||
          (import.meta.env.VITE_CV_FLOW_VERLAUF_OPENING_RULE_LEAD_LAB === "1" &&
           source.cv.design.template === "verlauf") ||
          (import.meta.env.VITE_CV_FLOW_HORIZON_OPENING_RULE_EDGE_LAB === "1" &&
           String(source.cv.design.template) === "horizon") ||
          (import.meta.env.VITE_CV_MEASURED_OPENING_RAIL_CENTRES_LAB === "1" &&
           ["terracotta", "studio", "citrus", "studio2", "cove", "gallery"].includes(String(source.cv.design.template)) &&
           !source.cv.data.person.foto && !source.cv.design.sectionTitlePill &&
           !source.settings.margins?.cv) ||
          (import.meta.env.VITE_CV_FLOW_ADDITIONAL_OPENING_RULE_EDGES_LAB === "1" &&
           ["human", "violetPulse", "diagonal"].includes(String(source.cv.design.template))) ||
          (import.meta.env.VITE_CV_FLOW_STOCK_OPENING_RULE_START_LAB === "1" &&
           ["studio3","ledger"].includes(String(source.cv.design.template))) ||
          (import.meta.env.VITE_CV_FLOW_FOREST_PAIRED_OPENING_LAB === "1" &&
           String(source.cv.design.template) === "forestFlow" && source.cv.design.headingRule !== "none")) &&
        source.settings.cvLayout === "classic" &&
        !source.cv.design.useElements && !Object.keys(source.cv.elementStyles ?? {}).length &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")) &&
        measuredBaselinesByPage?.length === 2
        ? readOwnedRuleGeometry(sheets[0], measuredBaselinesByPage[0]) : undefined;
      const measureModernContinuation = import.meta.env.VITE_CV_FLOW_MODERN_CONTINUATION_RULE_PAINT_LAB === "1" &&
        source.cv.design.template === "modern" && source.settings.cvLayout !== "classic" &&
        source.settings.sidebarSide === "left" && ownedSidebarContinuation && measuredBaselinesByPage?.length === 2;
      const measurePairedForestRules = import.meta.env.VITE_CV_FLOW_FOREST_PAIRED_RUBRIC_LAB === "1" &&
        String(source.cv.design.template) === "forestFlow" && source.cv.design.headingRule !== "none";
      const measuredContinuationRuleGeometry =
        (measurePairedForestRules || (import.meta.env.VITE_CV_FLOW_REPEATED_CONTINUATION_RAIL_LAB === "1" &&
          ["colorful","verlauf2","verlauf3"].includes(String(source.cv.design.template))) ||
         (import.meta.env.VITE_CV_FLOW_MEASURED_STUDIO_CONTINUATION_RAIL_LAB === "1" &&
          String(source.cv.design.template) === "studio") ||
         (import.meta.env.VITE_CV_FLOW_BRIEF_CONTINUATION_INLINE_RULE_LAB === "1" &&
          String(source.cv.design.template) === "brief") ||
         (import.meta.env.VITE_CV_FLOW_LEDGER_CONTINUATION_INK_LAB === "1" &&
          String(source.cv.design.template) === "ledger") ||
         (import.meta.env.VITE_CV_FLOW_EDGE_CONTINUATION_RULE_PAINT_LAB === "1" &&
          String(source.cv.design.template) === "edge") ||
         ((import.meta.env.VITE_CV_FLOW_CITRUS_CONTINUATION_RUBRIC_LAB === "1" ||
           import.meta.env.VITE_CV_CITRUS_PHYSICAL_CONTINUATION_PILOT === "1") &&
          source.cv.design.template === "citrus") ||
         (import.meta.env.VITE_CV_FLOW_STOCK_CONTINUATION_RULE_CENTRE_LAB === "1" &&
          String(source.cv.design.template) === "gallery") ||
         (import.meta.env.VITE_CV_FLOW_STUDIO2_CONTINUATION_RULE_CENTRE_LAB === "1" &&
          String(source.cv.design.template) === "studio2") ||
         (import.meta.env.VITE_CV_FLOW_TERRACOTTA_CONTINUATION_RAIL_LAB === "1" &&
          String(source.cv.design.template) === "terracotta") ||
         (import.meta.env.VITE_CV_FLOW_VERLAUF_CONTINUATION_RAIL_LAB === "1" &&
          String(source.cv.design.template) === "verlauf") ||
         (import.meta.env.VITE_CV_FLOW_SHARED_CONTINUATION_RAIL_PHASE_LAB === "1" &&
          ["aurora","cove","sunrise"].includes(String(source.cv.design.template))) ||
         (import.meta.env.VITE_CV_FLOW_DIAGONAL_CONTINUATION_RAIL_PHASE_LAB === "1" &&
          String(source.cv.design.template) === "diagonal") ||
         stockInlineRuleProjection || measureModernContinuation) &&
        (source.settings.cvLayout === "classic" || measureModernContinuation) &&
        !source.cv.design.useElements && !Object.keys(source.cv.elementStyles ?? {}).length &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")) &&
        measuredBaselinesByPage?.length === 2
        ? readOwnedRuleGeometry(sheets[1], measuredBaselinesByPage[1]) : undefined;
      const sidebarPersonalLines: NonNullable<InteriorTextMetrics["cvPageFlow"]>["sidebarPersonalLines"] =
        import.meta.env.VITE_CV_FLOW_SIDEBAR_CONTACT_LAB === "1" && canvas &&
        ((allowTwoPageSidebar && sheets.length === 2) || (allowOnePageContact && sheets.length === 1)) &&
        source.settings.cvLayout !== "classic" && !source.cv.design.useElements
          ? [] : undefined;
      if (sidebarPersonalLines && canvas) {
        const sheet = sheets[0];
        const page = sheet.getBoundingClientRect();
        const content = sheet.querySelector<HTMLElement>("[data-cv-sidebar] [data-cv-sidebar-content]");
        const widthMm = content && page.width ? content.getBoundingClientRect().width * 210 / page.width : 0;
        if (content && widthMm > 25 && widthMm < 85) {
          for (const label of content.querySelectorAll<HTMLElement>("[data-cv-personal-label]")) {
            const id = label.dataset.cvPersonalLabel;
            if (!id?.startsWith("cv.person.") || source.settings.fieldStyles?.[id]) continue;
            const value = content.querySelector<HTMLElement>(`[data-dossier-field-id="${CSS.escape(id)}"]`);
            if (!value || label.children.length || value.children.length) continue;
            const box = (node: HTMLElement) => {
              const range = document.createRange();
              range.selectNodeContents(node);
              const boxes = [...range.getClientRects()].filter((b) => b.width > 0);
              if (!boxes.length || boxes.some((b) => Math.abs(b.bottom - boxes[0].bottom) > 0.5))
                return;
              return { left: Math.min(...boxes.map((b) => b.left)),
                right: Math.max(...boxes.map((b) => b.right)), bottom: boxes[0].bottom };
            };
            const first = box(label), second = box(value);
            if (!first || !second || Math.abs(first.bottom - second.bottom) > 0.5 ||
              second.left < first.right || second.right - first.left > widthMm * page.width / 210 + 0.5)
              continue;
            const a = getComputedStyle(label), b = getComputedStyle(value);
            if (a.fontStyle !== "normal" || b.fontStyle !== "normal" ||
              a.fontSize !== b.fontSize || a.fontFamily !== b.fontFamily) continue;
            const text = label.innerText.trim() + " " + value.innerText.trim();
            if (text.length < 14 || text.length > 42 || /[\r\n\t]/.test(text)) continue;
            const bold = Number(a.fontWeight) >= 600;
            const advancePerPt = Math.max(...CLASSIC_WORD_MEASUREMENT_FACES.map((face) => {
              canvas.font = `${bold ? 700 : 400} 48pt ${face}`;
              return canvas.measureText(text).width * 0.75 / 48;
            }));
            if (Number.isFinite(advancePerPt) && advancePerPt > 0)
              sidebarPersonalLines.push({ id, text, widthMm, advancePerPt, bold });
          }
        }
      }

      const sidebarRightContactRubric = guardSidebarRubric && allowOnePageContact &&
        sheets.length === 1 && sidebarPersonalLines?.length ? (() => {
          const lane = sheets[0].querySelector("[data-cv-sidebar] [data-cv-sidebar-content]");
          const node = lane?.querySelector('[data-dossier-field-id="cv.section.hobbys.heading"]');
          if (!node) return;
          const title = measureVisibleCvText([sheets[0]])[0].find((field) =>
            field.id === "cv.section.hobbys.heading");
          // Preserve an existing line break in an uncustomised narrow sidebar,
          // not a hard-coded line break in the editable heading's content.
          if (!title || title.lines !== 2 || title.text.length < 14 || title.text.length > 32 ||
            !Number.isFinite(title.leadingPx) || title.leadingPx < 12 ||
            /[\r\n\t]/u.test(title.text)) return;
          return title.text;
        })() : undefined;

      const narrowSidebarRhythm = import.meta.env.VITE_CV_FLOW_NARROW_SIDEBAR_RHYTHM_LAB === "1" &&
        sheets.length === 1 && source.settings.cvLayout !== "classic" &&
        source.settings.sidebarSide === "left" && Boolean(source.cv.data.person.foto) &&
        !source.cv.design.useElements && source.settings.cvSectionGapMm == null &&
        !Object.keys(source.settings.fieldStyles ?? {}).some((id) => id.startsWith("cv.")) &&
        !Object.keys(source.cv.elementStyles ?? {}).length ? (() => {
          const page = sheets[0], frame = page.getBoundingClientRect();
          const lane = page.querySelector("[data-cv-sidebar-content]");
          const ids = ["cv.person.geburtsdatum", "cv.section.sprachen.heading", "cv.section.hobbys.heading"];
          if (!lane || !frame.width || !frame.height ||
            ids.some((id) => !lane.querySelector(`[data-dossier-field-id="${id}"]`))) return;
          const fields = measureVisibleCvText([page])[0];
          const [birth, language, hobby] = ids.map((id) => fields.find((field) => field.id === id));
          const label = lane.querySelector('[data-cv-personal-label="cv.person.geburtsdatum"]');
          if (!birth || !language || !hobby || !label || birth.lines !== 1 || hobby.lines !== 2 ||
              language.lines !== 1 || !/^\d{1,2}\.\d{1,2}\.\d{4}$/.test(birth.text) ||
              !hobby.text.trim() || !language.text.trim()) return;
          const labelTopPt = (label.getBoundingClientRect().top - frame.top) * 297 * 72 / 25.4 / frame.height;
          const sideWidthMm = lane.getBoundingClientRect().width * 210 / frame.width;
          // This exception belongs to an already stacked contact value, not
          // to a normally aligned one-line contact layout.
          if (birth.firstTopPt - labelTopPt < 7 || sideWidthMm < 33 || sideWidthMm > 46 ||
              Math.abs(birth.xPt - hobby.xPt) > 16 || Math.abs(hobby.xPt - language.xPt) > 1) return;
          const main = page.querySelector("[data-cv-main]");
          const mainIds = ["cv.section.schule.heading", "cv.section.erfahrung.heading", "cv.section.referenzen.heading"];
          const mainTitles = mainIds.flatMap((id) => {
            const title = fields.find((field) => field.id === id);
            return title?.lines === 1 && Number(title.weight) >= 700 &&
              main?.querySelector(`[data-dossier-field-id="${id}"]`)
              ? [{ id, text: title.text, sizePt: title.sizePt }] : [];
          });
          if (mainTitles.length !== mainIds.length) return;
          return { birthText: birth.text, languageTitle: language.text, hobbyTitle: hobby.text,
            contactToLanguagesPt: language.baselinePt - birth.baselinePt, sideWidthMm, mainTitles };
        })() : undefined;

      const rightPhotoRubricCadence = import.meta.env.VITE_CV_FLOW_RIGHT_PHOTO_RUBRIC_CADENCE_LAB === "1" &&
        useAuthored && sheets.length === 1 && source.settings.cvLayout !== "classic" &&
        source.settings.sidebarSide === "right" && !!source.cv.data.person.foto &&
        !freeReference && !source.cv.design.useElements && source.settings.cvSectionGapMm == null &&
        pageInkMm[0] < 274 && !Object.keys(source.cv.elementStyles ?? {}).length &&
        !Object.keys(source.settings.fieldStyles ?? {}).some((id) => id.startsWith("cv.")) ? (() => {
          const fields = measureVisibleCvText([sheets[0]])[0];
          const rubrics = CV_RIGHT_PHOTO_RUBRICS.map((key) => fields.find((f) =>
            f.id === `cv.section.${key}.heading`));
          const first = rubrics[0];
          if (!first || first.xPt < 360 || rubrics.some((f) => !f || f.lines !== 1 ||
            f.sizePx <= 0 || Number(f.weight) < 700 || Math.abs(f.xPt - first.xPt) > 0.65)) return;
          return rubrics.map((f) => ({ id: f!.id, text: f!.text, sourceSizePt: f!.sizePt,
            leadingPt: f!.leadingPx * f!.sizePt / f!.sizePx }));
        })() : undefined;
      const photoNameCadence = measurePhotoNameCadence && useAuthored && !freeReference
        ? readPhotoSidebarNameCadence(sheets) : undefined;
      const sidebarHeadingCadence = measureHeadingCadence && useAuthored && !freeReference
        ? readSidebarHeadingCadence(sheets) : undefined;
      const sidebarBulletPitch = measureBullets && useAuthored ? readSidebarBulletPitch(sheets) : undefined;
      const photoSidebarNamePitch = import.meta.env.VITE_CV_FLOW_PHOTO_SIDEBAR_NAME_PITCH_LAB === "1" &&
        sheets.length === 1 && source.settings.cvLayout !== "classic" &&
        !source.cv.design.useElements && source.settings.cvSectionGapMm == null &&
        !Object.keys(source.settings.fieldStyles ?? {}).some((id) => id.startsWith("cv.")) &&
        !Object.keys(source.cv.elementStyles ?? {}).length ? (() => {
          const page = sheets[0];
          const photo = page.querySelector('[data-cv-sidebar-side="left"] [data-cv-sidebar-content] > [data-cv-photo]:not([data-cv-photo-free])');
          const main = page.querySelector<HTMLElement>("[data-cv-main]");
          if (!photo || !main) return;
          const frame = page.getBoundingClientRect(), photoRect = photo.getBoundingClientRect();
          const photoHeightMm = photoRect.height * 297 / frame.height;
          if (!Number.isFinite(photoHeightMm) || photoHeightMm < 28 || photoHeightMm > 43) return;
          const fields = measureVisibleCvText([page])[0];
          const name = fields.find((v) => v.id === "cv.person.name");
          const school = fields.find((v) => v.id === "cv.section.schule.heading");
          if (!name || !school || name.lines !== 1 || school.lines !== 1 ||
              !main.querySelector('[data-dossier-field-id="cv.person.name"]') ||
              !main.querySelector('[data-dossier-field-id="cv.section.schule.heading"]') ||
              !name.text.trim() || !school.text.trim() || name.text.length > 36) return;
          const leadingPt = name.leadingPx * name.sizePt / name.sizePx;
          const gapPt = school.firstTopPt - name.boxBottomPt;
          if (!Number.isFinite(gapPt) || gapPt < 23 || gapPt > 30) return;
          return { name: name.text, school: school.text, leadingPt, sizePt: name.sizePt,
            gapPt, textWidthPt: name.firstWidthPt };
        })() : undefined;
      const sidebarMainHeadingPitch = import.meta.env.VITE_CV_FLOW_SIDEBAR_MAIN_HEADING_PITCH_LAB === "1" &&
        useAuthored && allowOnePageContact && sheets.length === 1 &&
        !freeReference && pageInkMm[0] < 257 ? (() => {
          const page = sheets[0];
          const main = page.querySelector("[data-cv-main]");
          const photo = page.querySelector('[data-cv-sidebar-side="right"] [data-cv-sidebar-content] > [data-cv-photo]:not([data-cv-photo-free])');
          if (!main || !photo) return;
          const ids = ["cv.section.schule.heading", "cv.section.erfahrung.heading", "cv.section.referenzen.heading"];
          const measured = measureVisibleCvText([page])[0];
          const titles = ids.flatMap((id) => {
            const field = measured.find((f) => f.id === id);
            if (!field || field.lines !== 1 || Number(field.weight) < 700 ||
                !main.querySelector(`[data-dossier-field-id="${id}"]`)) return [];
            return [{ id, text: field.text, sourceLeadingPt: field.leadingPx * field.sizePt / field.sizePx,
              sourceSizePt: field.sizePt, sourceBoxPt: field.boxBottomPt - field.boxTopPt }];
          });
          return titles.length === 3 ? titles : undefined;
        })() : undefined;
      const sidebarCompactOpeningPitch = import.meta.env.VITE_CV_FLOW_SIDEBAR_COMPACT_OPENING_PITCH_LAB === "1" &&
        useAuthored && (allowOnePageContact || allowTwoPageSidebar) && !freeReference &&
        source.settings.cvSectionGapMm == null && !source.cv.design.useElements &&
        Boolean(source.cv.data.person.foto) && !Object.keys(source.cv.elementStyles ?? {}).length &&
        !Object.keys(source.settings.fieldStyles ?? {}).some((id) => id.startsWith("cv.")) ? (() => {
          const page = sheets[0];
          const main = page.querySelector("[data-cv-main]");
          const photo = page.querySelector('[data-cv-sidebar-content] > [data-cv-photo]:not([data-cv-photo-free])');
          if (!main || !photo) return;
          const fields = measureVisibleCvText([page])[0];
          const name = fields.find((f) => f.id === "cv.person.name");
          const school = fields.find((f) => f.id === "cv.section.schule.heading");
          if (!name || !school || name.lines !== 1 || school.lines !== 1 ||
              name.text.length > 36 || name.sizePt < 34 || name.sizePt > 38) return;
          const gapPt = school.firstTopPt - name.boxBottomPt;
          if (!Number.isFinite(gapPt) || gapPt < 9.6 || gapPt > 11.3) return;
          const ids = ["cv.section.schule.heading", "cv.section.erfahrung.heading", "cv.section.referenzen.heading"];
          const headingFields = ids.flatMap((id) => {
            const f = fields.find((field) => field.id === id);
            if (!f || f.lines !== 1 || Number(f.weight) < 700 ||
                !main.querySelector(`[data-dossier-field-id="${id}"]`) ||
                f.boxBottomPt - f.boxTopPt > 13.7) return [];
            return [{ id, text: f.text, nominalSizePt: f.sizePt, leadingPt: f.leadingPx * f.sizePt / f.sizePx }];
          });
          if (headingFields.length !== (sheets.length === 1 ? 3 : 2)) return;
          return { name: name.text, nameSizePt: name.sizePt, nameWidthPt: name.firstWidthPt, gapPt, headingFields };
        })() : undefined;
      const classicMastheadPitch = import.meta.env.VITE_CV_FLOW_CLASSIC_MASTHEAD_PITCH_LAB === "1" &&
        useAuthored && source.settings.cvLayout === "classic" && sheets.length <= 2 &&
        source.settings.cvSectionGapMm == null && !source.cv.design.useElements && !source.cv.data.person.foto &&
        !Object.keys(source.cv.elementStyles ?? {}).length && !freeReference &&
        !Object.keys(source.settings.fieldStyles ?? {}).some((id) => id.startsWith("cv.")) ? (() => {
          const first = measureVisibleCvText([sheets[0]])[0];
          const targets = ["cv.documentTitle", "cv.person.name", "cv.person.address", "cv.section.schule.heading"];
          const [title, name, contact, school] = targets.map((id) => first.find((f) => f.id === id));
          if (!title || !name || !contact || !school ||
            [title,name,contact,school].some((f) => f.lines !== 1 || !f.text.trim()) ||
            title.sizePt < 8.5 || title.sizePt > 9.6 || name.sizePt < 24.5 || name.sizePt > 26 ||
            Number(title.weight) < 600 || Number(name.weight) < 600 ||
            name.baselinePt - title.baselinePt < 29 || name.baselinePt - title.baselinePt > 35)
            return;
          return { title: title.text, name: name.text, contact: contact.text, school: school.text,
            titlePt: title.sizePt, namePt: name.sizePt, namePitchPt: name.leadingPx * name.sizePt / name.sizePx,
            nameWidthPt: name.firstWidthPt, contactGapPt: contact.firstTopPt - name.boxBottomPt,
            contactSizePt: contact.sizePt, contactPitchPt: contact.leadingPx * contact.sizePt / contact.sizePx };
        })() : undefined;
      const masonryLanguageTrack = import.meta.env.VITE_CV_FLOW_MASONRY_LANGUAGE_TRACK_LAB === "1" &&
        useAuthored && source.settings.cvLayout === "classic" && sheets.length === 1 && canvas &&
        !freeReference && !source.cv.design.useElements && source.settings.cvSectionGapMm == null &&
        !Object.keys(source.cv.elementStyles ?? {}).length &&
        !Object.keys(source.settings.fieldStyles ?? {}).some((id) => id.startsWith("cv.")) ? (() => {
          const layout = cvSectionLayout(source.cv.data, "sprachen");
          if (!canvas || layout.width !== "half" || layout.packing !== "masonry" ||
            layout.positioning !== "flow") return;
          const languages = source.cv.data.sprachen.filter((row) => row.name.trim() || row.niveau.trim());
          const minimum = import.meta.env.VITE_CV_FLOW_MASONRY_LANGUAGE_PAIR_LAB === "1" ? 2 : 3;
          if (languages.length < minimum || languages.length > 6) return;
          const visible = measureVisibleCvText([sheets[0]])[0];
          const offsets: number[] = [], shifts: number[] = [];
          const rows = [];
          for (const entry of languages) {
            const id = `cv.entry.sprachen:${entry.id}`;
            const name = visible.find((field) => field.id === id + ".name");
            const level = visible.find((field) => field.id === id + ".level");
            if (!name || !level || name.lines !== 1 || level.lines !== 1 ||
              name.text.trim() !== entry.name.trim() || level.text.trim() !== entry.niveau.trim() ||
              Math.abs(name.baselinePt - level.baselinePt) > 1.1) return;
            const field = (id: string, text: string, weight: number) => ({
              id, text, advancePerPt: Math.max(...CLASSIC_WORD_MEASUREMENT_FACES.map((font) => {
                canvas.font = `${weight} 48pt ${font}`;
                return canvas.measureText(text).width / 64;
              })),
            });
            offsets.push(level.xPt - name.xPt);
            shifts.push(level.baselinePt - name.baselinePt);
            rows.push({
              name: field(name.id, name.text, 700),
              level: field(level.id, level.text, 400),
            });
          }
          if (Math.max(...offsets) - Math.min(...offsets) > 0.45 ||
            Math.max(...shifts) - Math.min(...shifts) > 0.2) return;
          return { offsetPt: offsets.reduce((a,b) => a+b, 0) / offsets.length, rows };
        })() : undefined;
      const datedValueTracks = import.meta.env.VITE_CV_FLOW_DATED_VALUE_TRACK_LAB === "1" &&
        useAuthored && source.settings.cvLayout === "classic" && sheets.length === 1 &&
        !source.cv.data.person.foto && !freeReference && !source.cv.design.useElements &&
        source.settings.cvSectionGapMm == null && !Object.keys(source.cv.elementStyles ?? {}).length &&
        !Object.keys(source.settings.fieldStyles ?? {}).some((id) => id.startsWith("cv.")) ? (() => {
          const fields = measureVisibleCvText([sheets[0]])[0];
          const entries = fields.filter((f) => f.id.startsWith("cv.entry.") && f.id.endsWith(".date") && f.lines === 1);
          return Object.fromEntries(entries.flatMap((date) => {
            const id = date.id.slice(0, -".date".length);
            const title = fields.find((f) => f.id === id + ".title");
            if (!title || title.lines !== 1 || !date.text.trim()) return [];
            const rows = fields.filter((f) => [id + ".title", id + ".place", id + ".description"].includes(f.id));
            if (rows.length < 2 || rows.some((f) => f.lines !== 1 ||
              Math.abs(f.xPt - title.xPt) > 0.45 || !f.text.trim())) return [];
            return [[id, {
              date: date.text, offsetPt: title.xPt-date.xPt,
              fields: rows.map(({ id, text }) => ({ id, text })),
            }]];
          }));
        })() : undefined;
      const singleLineTitleTracks =
        import.meta.env.VITE_CV_FLOW_SINGLE_LINE_TITLE_TRACK_LAB === "1" &&
        useAuthored && (source.settings.cvLayout === "classic" ||
          (allowTwoPageSidebar && sheets.length === 2 &&
            import.meta.env.VITE_CV_FLOW_SIDEBAR_TITLE_TRACK_LAB === "1")) &&
        sheets.length <= 2 && canvas &&
        !freeReference && !source.cv.design.useElements &&
        !Object.keys(source.cv.elementStyles ?? {}).length &&
        !Object.keys(source.settings.fieldStyles ?? {}).some((id) => id.startsWith("cv.")) ? (() => {
          const fields = measureVisibleCvText(sheets).flat();
          const counts = new Map<string, number>();
          for (const f of fields) counts.set(f.id, (counts.get(f.id) ?? 0) + 1);
          return Object.fromEntries(fields.flatMap((f) => {
            const text = f.text.trim();
            if (!/^cv\.entry\.(schule|erfahrung):.+\.title$/.test(f.id) ||
              counts.get(f.id) !== 1 || f.lines !== 1 || Number(f.weight) < 600 ||
              !canvas || !/^[\p{L}\p{N} .,&:()’'–-]{10,48}$/u.test(text) ||
              typeof f.toLastOriginPt !== "number" || !Number.isFinite(f.toLastOriginPt) || f.toLastOriginPt < 30) return [];
            const prefix = Array.from(text).slice(0, -1).join("");
            const faces = CLASSIC_WORD_MEASUREMENT_FACES.map((font) => {
              canvas.font = `700 48pt ${font}`;
              return { prefixPerPt: canvas.measureText(prefix).width / 64,
                fullPerPt: canvas.measureText(text).width / 64 };
            });
            return [[f.id, { text, originToLastPt: f.toLastOriginPt, sourceSizePt: f.sizePt, faces }]];
          }));
        })() : undefined;
      const singleLineProseInk = import.meta.env.VITE_CV_FLOW_PROSE_INK_TRACK_LAB === "1" &&
        useAuthored && sheets.length <= 2 && !freeReference && !source.cv.design.useElements &&
        !Object.keys(source.cv.elementStyles ?? {}).length &&
        !Object.keys(source.settings.fieldStyles ?? {}).some((id) => id.startsWith("cv.")) ? (() => {
          const fields = measureVisibleCvText(sheets).flat();
          const counts = new Map<string, number>();
          for (const f of fields) counts.set(f.id, (counts.get(f.id) ?? 0) + 1);
          return Object.fromEntries(fields.flatMap((f) => {
            if (counts.get(f.id) !== 1 || f.lines !== 1 || Number(f.weight) !== 400 ||
                !/^cv\.entry\.(schule|erfahrung):.+\.description$/.test(f.id) ||
                typeof f.toLastOriginPt !== "number" || !Number.isFinite(f.toLastOriginPt) ||
                f.toLastOriginPt < 95) return [];
            return [[f.id, { text: f.text, originToLastPt: f.toLastOriginPt }]];
          }));
        })() : undefined;
      const denseClassicName = import.meta.env.VITE_CV_FLOW_DENSE_CLASSIC_NAME_LAB === "1" &&
        useAuthored && source.settings.cvLayout === "classic" && sheets.length === 1 && canvas &&
        !source.cv.data.person.foto && !freeReference && !source.cv.design.useElements &&
        source.cv.data.erfahrung.filter((e) => e.titel.trim()).length >= 6 &&
        source.settings.cvSectionGapMm == null && !Object.keys(source.cv.elementStyles ?? {}).length &&
        !Object.keys(source.settings.fieldStyles ?? {}).some((id) => id.startsWith("cv.")) ? (() => {
          const field = measureVisibleCvText([sheets[0]])[0].find((f) => f.id === "cv.person.name");
          if (!field || !canvas || field.lines !== 1 || Number(field.weight) < 700 ||
            field.firstWidthPt < 105 || field.firstWidthPt > 177 || !field.text.trim()) return;
          return { text: field.text.trim(), sizePt: field.sizePt,
            advancePerPt: Math.max(...CLASSIC_WORD_MEASUREMENT_FACES.map((font) => {
              canvas.font = `700 48pt ${font}`;
              return canvas.measureText(field.text.trim()).width / 64;
            })) };
        })() : undefined;
      const classicGridFit = import.meta.env.VITE_CV_FLOW_CLASSIC_GRID_FIT_LAB==="1" &&
        useAuthored && source.settings.cvLayout==="classic" && sheets.length===1 &&
        !source.cv.design.useElements && !freeReference &&
        source.settings.cvSectionGapMm == null && !Object.keys(source.cv.elementStyles ?? {}).length &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id=>id.startsWith("cv.")) ? (() => {
          const measured=measureVisibleCvText([sheets[0]])[0];
          const [[address,place],[phone,email],[,birth]]=CONTACT_GRID_IDS.map(
            row=>row.map(id=>measured.find(f=>f.id===id))
          );
          const label=sheets[0].querySelector('[data-cv-personal-label="cv.person.geburtsdatum"]');
          if(!address||!place||!phone||!email||!birth||!label||label.children.length)return;
          const visible=[address,place,phone,email,birth];
          if(visible.some(f=>f.lines!==1||!f.text.trim())||
             Math.abs(address.xPt-phone.xPt)>.45||
             Math.abs(place.xPt-email.xPt)>.45||Math.abs(place.xPt-birth.xPt)>.45||
             Math.abs(address.baselinePt-place.baselinePt)>.45||
             Math.abs(phone.baselinePt-email.baselinePt)>.45)return;
          const labelText=label.textContent?.trim();
          if(!labelText)return;
          return {leftPt:address.xPt,offsetPt:place.xPt-address.xPt,
            fields:{...Object.fromEntries(visible.map(f=>[f.id,{text:f.text.trim()}])),
              "cv.person.geburtsdatum.label":{text:labelText}}};
        })() : undefined;
      const singleLineContactEmail = import.meta.env.VITE_CV_MEASURED_SINGLE_LINE_EMAIL_PILOT==="1" &&
        useAuthored && source.settings.cvLayout==="classic" && sheets.length===2 && !source.cv.data.person.foto &&
        !source.cv.design.useElements && !freeReference &&
        source.settings.cvSectionGapMm == null && !Object.keys(source.cv.elementStyles ?? {}).length &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id=>id.startsWith("cv.")) ? (() => {
          const measured=measureVisibleCvText([sheets[0]])[0];
          const [[address,place],[phone,email],[,birth]]=CONTACT_GRID_IDS.map(
            row=>row.map(id=>measured.find(f=>f.id===id))
          );
          const label=sheets[0].querySelector('[data-cv-personal-label="cv.person.geburtsdatum"]');
          if(!address||!place||!phone||!email||!birth||!label||label.children.length||
              email.text.length<50 || email.firstWidthPt<225 || Number(email.weight)!==400)return;
          const visible=[address,place,phone,email,birth];
          if(visible.some(f=>f.lines!==1||!f.text.trim())||
             Math.abs(address.xPt-phone.xPt)>.45||
             Math.abs(place.xPt-email.xPt)>.45||Math.abs(place.xPt-birth.xPt)>.45||
             Math.abs(address.baselinePt-place.baselinePt)>.45||
             Math.abs(phone.baselinePt-email.baselinePt)>.45)return;
          const labelText=label.textContent?.trim();
          if(!labelText)return;
          const sheet=sheets[0], rect=sheet.getBoundingClientRect();
          const card=sheet.querySelector<HTMLElement>('[data-cv-main] [data-cv-header]');
          const firstRubric=sheet.querySelector<HTMLElement>('[data-dossier-field-id="cv.section.schule.heading"]');
          const authoredCard=card && firstRubric && rect.width>0 && rect.height>0 &&
            source.cv.design.template==="colorful" ? (() => {
              const bounds=card.getBoundingClientRect(), css=getComputedStyle(card);
              const rail=parseFloat(css.borderLeftWidth);
              const y=(v:number)=>(v-rect.top)*297/rect.height;
              const x=(v:number)=>(v-rect.left)*210/rect.width;
              if(!Number.isFinite(rail) || rail<=0 || css.borderLeftStyle!=="solid" ||
                  !card.querySelector('[data-dossier-field-id="cv.person.email"]') ||
                  getComputedStyle(card,"::before").backgroundImage==="none")return;
              return {leftMm:x(bounds.left),topMm:y(bounds.top),bottomMm:y(bounds.bottom),
                railMm:rail*210/rect.width,birthInkBottomMm:birth.lastBottomPt*25.4/72,
                firstHeadingTopMm:y(firstRubric.getBoundingClientRect().top)};
            })() : undefined;
          return {leftPt:address.xPt,offsetPt:place.xPt-address.xPt,emailWidthPt:email.firstWidthPt,
            ...(authoredCard ? {authoredCard} : {}),
            fields:{...Object.fromEntries(visible.map(f=>[f.id,{text:f.text.trim()}])),
              "cv.person.geburtsdatum.label":{text:labelText}}};
        })() : undefined;
      const classicMeasuredContactTrack = import.meta.env.VITE_CV_FLOW_CLASSIC_MEASURED_CONTACT_TRACK_LAB === "1" &&
        useAuthored && source.settings.cvLayout === "classic" && sheets.length <= 2 && canvas &&
        (!source.cv.data.person.foto ||
          import.meta.env.VITE_CV_FLOW_CLASSIC_CONTACT_WIDTH_LAB === "1") &&
        !source.cv.design.useElements && !freeReference &&
        source.settings.cvSectionGapMm == null && !Object.keys(source.cv.elementStyles ?? {}).length &&
        !Object.keys(source.settings.fieldStyles ?? {}).some((id) => id.startsWith("cv.")) ? (() => {
          const first = measureVisibleCvText([sheets[0]])[0];
          const ids = ["cv.person.address","cv.person.place","cv.person.phone","cv.person.email","cv.person.geburtsdatum"];
          const matched = ids.map((id) => first.find((f) => f.id === id));
          const title = first.find((f) => f.id === "cv.documentTitle");
          const name = import.meta.env.VITE_CV_FLOW_CLASSIC_NAME_CONTACT_LAB === "1" && !title &&
            !source.cv.data.person.foto &&
            first.find((f) => f.id === "cv.person.name" && f.lines === 1);
          const reference = title || name;
          const [address, place, phone, email, birth] = matched;
          const label = sheets[0].querySelector('[data-cv-personal-label="cv.person.geburtsdatum"]');
          if (!reference || !address || !place || !phone || !email || !birth || !label || !canvas ||
            label.children.length || matched.some((f) => !f || f.lines !== 1 || !f.text.trim())) return;
          if (Math.abs(reference.xPt-address.xPt)>0.65 || Math.abs(phone.xPt-address.xPt)>0.45 ||
            Math.abs(place.xPt-email.xPt)>0.45 || Math.abs(place.xPt-birth.xPt)>0.45 ||
            Math.abs(address.baselinePt-place.baselinePt)>0.45 || Math.abs(phone.baselinePt-email.baselinePt)>0.45) return;
          const birthLabel = label.textContent?.trim();
          if (!birthLabel || birthLabel.length > 25) return;
          const measure = (text: string) => Math.max(...CLASSIC_WORD_MEASUREMENT_FACES.map((font) => {
            canvas.font = `400 48pt ${font}`;
            return canvas.measureText(text).width / 64;
          }));
          const fields = Object.fromEntries(matched.map((f) => [
            f!.id, {text:f!.text, baselinePt:f!.baselinePt, advancePerPt:measure(f!.text)},
          ]));
          return {
            ...(name ? { alignedByName: true as const } : {}),
            leftPt: address.xPt, offsetPt: place.xPt-address.xPt,
            fields: { ...fields, "cv.person.geburtsdatum.label": {text:birthLabel, advancePerPt:measure(birthLabel)} },
          };
        })() : undefined;
      const classicCompactNamePitch = import.meta.env.VITE_CV_FLOW_CLASSIC_COMPACT_NAME_PITCH_LAB === "1" &&
        useAuthored && source.settings.cvLayout === "classic" && sheets.length === 1 &&
        source.settings.cvSectionGapMm == null && !source.cv.design.useElements && !freeReference &&
        !Object.keys(source.cv.elementStyles ?? {}).length &&
        !Object.keys(source.settings.fieldStyles ?? {}).some((id) => id.startsWith("cv.")) ? (() => {
          const first = measureVisibleCvText([sheets[0]])[0];
          const [title, name, contact, school] = ["cv.documentTitle", "cv.person.name", "cv.person.address",
            "cv.section.schule.heading"].map((id) => first.find((f) => f.id === id));
          if (!title || !name || !contact || !school ||
            [title,name,contact,school].some((f) => f.lines !== 1 || !f.text.trim()) ||
            Number(name.weight) < 700 || title.sizePt < 11 || title.sizePt > 15 || name.sizePt < 31.8 ||
            name.sizePt > 33 || !Number.isFinite(name.sizePx) || name.sizePx <= 0) return;
          return { name: name.text, school: school.text, sizePt: name.sizePt,
            linePt: name.leadingPx * name.sizePt / name.sizePx, textWidthPt: name.firstWidthPt,
            titleToNamePt: name.baselinePt - title.baselinePt, contactGapPt: contact.firstTopPt - name.boxBottomPt };
        })() : undefined;
      const sidebarTwoPageOpeningPitch = import.meta.env.VITE_CV_FLOW_SIDEBAR_TWO_PAGE_OPENING_PITCH_LAB === "1" &&
        useAuthored && allowTwoPageSidebar && sheets.length === 2 && !freeReference &&
        source.settings.cvSectionGapMm == null && !source.cv.design.useElements &&
        Boolean(source.cv.data.person.foto) && !Object.keys(source.cv.elementStyles ?? {}).length &&
        !Object.keys(source.settings.fieldStyles ?? {}).some((id) => id.startsWith("cv.")) ? (() => {
          const page = sheets[0];
          const main = page.querySelector("[data-cv-main]");
          if (!main || !page.querySelector('[data-cv-sidebar-side="right"] [data-cv-photo]:not([data-cv-photo-free])'))
            return;
          const fields = measureVisibleCvText([page])[0];
          const name = fields.find((f) => f.id === "cv.person.name");
          const school = fields.find((f) => f.id === "cv.section.schule.heading");
          if (!name || !school || name.lines !== 1 || school.lines !== 1 ||
              Number(name.weight) < 700 || name.sizePt < 34 || name.sizePt > 38 ||
              name.text.length > 36) return;
          const gapPt = school.firstTopPt - name.boxBottomPt;
          if (!Number.isFinite(gapPt) || gapPt < 24 || gapPt > 29) return;
          const ids = ["cv.section.schule.heading", "cv.section.erfahrung.heading"];
          const headings = ids.flatMap((id) => {
            const f = fields.find((row) => row.id === id);
            if (!f || f.lines !== 1 || Number(f.weight) < 700 ||
              !main.querySelector(`[data-dossier-field-id="${id}"]`)) return [];
            const leadingPt = f.leadingPx * f.sizePt / f.sizePx;
            const boxPt = f.boxBottomPt - f.boxTopPt;
            if (![leadingPt,boxPt].every(Number.isFinite) || leadingPt < 12.5 || leadingPt > 13.6 ||
                boxPt - leadingPt < 4.5 || boxPt - leadingPt > 7.5) return [];
            return [{id, text:f.text, leadingPt, boxPt}];
          });
          const bottomPt = Math.max(...fields.filter((f) => f.id.startsWith("cv.entry.erfahrung:")).map((f) => f.lastBottomPt));
          return headings.length === 2 && Number.isFinite(bottomPt)
            ? { name: name.text, nameWidthPt: name.firstWidthPt,
              nameLeadingPt: name.leadingPx * name.sizePt / name.sizePx, gapPt, bottomPt, headings }
            : undefined;
        })() : undefined;
      const sidebarShortName = import.meta.env.VITE_CV_FLOW_SIDEBAR_SHORT_NAME_LAB === "1" &&
        sheets.length === 1 && source.settings.cvLayout !== "classic" &&
        !source.cv.data.person.foto && !source.cv.design.useElements &&
        source.settings.cvSectionGapMm == null && canvas &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(key=>key.startsWith("cv.")) &&
        !Object.keys(source.cv.elementStyles ?? {}).length ? (() => {
          const name = sheets[0].querySelector<HTMLElement>('[data-dossier-field-id="cv.person.name"]');
          const rule = sheets[0].querySelector<HTMLElement>('[data-dossier-field-id="cv.section.erfahrung.heading"]');
          if (!name || !rule) return;
          const range = (node: HTMLElement) => {
            const r = document.createRange();
            r.selectNodeContents(node);
            return [...r.getClientRects()].filter((rect) => rect.width > 0 && rect.height > 0);
          };
          const lines = range(name), heading = range(rule), bounds = name.getBoundingClientRect();
          const text = name.innerText.trim().replace(/\s+/g, " ");
          const rubric = rule.innerText.trim();
          if (!text || !rubric || text.length > 38 || heading.length !== 1 ||
              !lines.length || lines.some(rect => Math.abs(rect.bottom - lines[0].bottom) > 0.6) ||
              Math.max(...lines.map(l=>l.right)) - Math.min(...lines.map(l=>l.left)) > bounds.width * 0.85)
            return;
          const glyphHeightPerPt = Math.max(...CLASSIC_WORD_MEASUREMENT_FACES.map((face) => {
            canvas.font = `700 48pt ${face}`;
            const v = canvas.measureText(text);
            return (v.actualBoundingBoxAscent + v.actualBoundingBoxDescent) / 64;
          }));
          const font = getComputedStyle(name);
          const authoredPitchPt = parseFloat(font.lineHeight) * 0.75 * cvDocumentZoom(name);
          if (!Number.isFinite(authoredPitchPt) || !Number.isFinite(glyphHeightPerPt) ||
              authoredPitchPt <= 0 || glyphHeightPerPt <= 0) return;
          return {text, glyphHeightPerPt, rubric, authoredPitchPt};
        })() : undefined;
      const sidebarOpening = import.meta.env.VITE_CV_FLOW_SIDEBAR_FOOTER_LAB === "1" &&
        allowTwoPageSidebar && sheets.length === 2 && source.settings.cvLayout !== "classic" &&
        !source.cv.design.useElements && source.settings.cvSectionGapMm == null &&
        !Object.keys(source.settings.fieldStyles ?? {}).some((id) => id.startsWith("cv.")) &&
        !Object.keys(source.cv.elementStyles ?? {}).length ? (() => {
          const fields = measureVisibleCvText([sheets[0]])[0]
            .filter(({ id }) => /^cv\.entry\.(schule|erfahrung):/.test(id));
          return fields.length ? { fields, bottomPt: Math.max(...fields.map((f) => f.lastBottomPt)) } : undefined;
        })() : undefined;
      const measuredLabelAdvances: NonNullable<InteriorTextMetrics["cvPageFlow"]>["measuredLabelAdvances"] =
        measuredBaselines && canvas ? {} : undefined;
      if (measuredLabelAdvances && canvas) {
        for (const label of sheets[0].querySelectorAll<HTMLElement>("[data-cv-personal-label]")) {
          const id = label.dataset.cvPersonalLabel;
          const text = label.textContent?.trim();
          if (!id || !text || text.includes("\n") || text.length > 24) continue;
          const advance = (weight: number) => Math.max(...CLASSIC_WORD_MEASUREMENT_FACES.map((font) => {
            canvas.font = `${weight} 48pt ${font}`;
            return canvas.measureText(text).width * 0.75 / 48;
          }));
          const advancePerPt = advance(400), boldAdvancePerPt = advance(700);
          if ([advancePerPt, boldAdvancePerPt].every((width) => Number.isFinite(width) && width > 0))
            measuredLabelAdvances[id + ".label"] = { text, advancePerPt, boldAdvancePerPt };
        }
      }
      const portraitFrameInk =
        import.meta.env.VITE_CV_FLOW_AUTHORED_PORTRAIT_FRAME_INK_LAB === "1" &&
        sheets.length === 1 &&
        ((source.cv.design.template === "brief" && source.settings.cvLayout === "classic") ||
         (String(source.cv.design.template) === "studio3" && source.settings.cvLayout !== "classic" &&
          import.meta.env.VITE_CV_FLOW_STUDIO3_SIDEBAR_PORTRAIT_FRAME_LAB === "1" &&
          source.settings.cvPhotoPlacement?.mode !== "frei")) &&
        !source.cv.design.useElements && !source.settings.cvPhotoPlacement?.frameColor ? (() => {
          const hits = sheets[0].querySelectorAll<HTMLElement>(
            "[data-cv-photo]:not([data-cv-photo-free])",
          );
          if (hits.length !== 1 || !hits[0].querySelector("img")) return;
          const overlay = getComputedStyle(hits[0], "::after");
          const sides = ["Top", "Right", "Bottom", "Left"];
          const ink = overlay.borderTopColor;
          if (!sides.every((side) => {
            const prefix = "border-" + side.toLowerCase();
            const width = parseFloat(overlay.getPropertyValue(prefix + "-width"));
            return width >= 0.5 && width <= 4 &&
              overlay.getPropertyValue(prefix + "-style") === "solid" &&
              overlay.getPropertyValue(prefix + "-color") === ink;
          })) return;
          if (!CSS.supports("color", ink)) return;
          // The authored surface can use OKLCH. Read a flat swatch in the
          // browser's sRGB canvas, rather than guessing from the template.
          const swatch = document.createElement("canvas");
          swatch.width = swatch.height = 1;
          const sample = swatch.getContext("2d");
          if (!sample) return;
          sample.fillStyle = ink;
          sample.fillRect(0, 0, 1, 1);
          const [r, g, b, alpha] = sample.getImageData(0, 0, 1, 1).data;
          if (alpha !== 255) return;
          return [r, g, b].map((x) => x.toString(16).padStart(2, "0")).join("").toUpperCase();
        })() : undefined;
      const studioSidebarHeadingRules =
        import.meta.env.VITE_CV_FLOW_STUDIO3_SIDEBAR_HEADING_RULES_LAB === "1" &&
        sheets.length === 1 && String(source.cv.design.template) === "studio3" &&
        source.settings.cvLayout !== "classic" && !source.cv.design.useElements &&
        !source.cv.design.sectionTitlePill &&
        !!sheets[0].querySelector('[data-cv-sidebar-side="left"]') ? (() => {
          const sheet = sheets[0];
          const width = sheet.getBoundingClientRect().width;
          if (!(width > 0)) return;
          const hit = new Set<string>();
          const result: NonNullable<NonNullable<InteriorTextMetrics["cvPageFlow"]>["studioSidebarHeadingRules"]> = [];
          for (const row of sheet.querySelectorAll<HTMLElement>('[data-cv-section-title][data-dossier-field-id]')) {
            const id = row.dataset.dossierFieldId ?? "";
            if (!/^cv\.section\.(person|schule|erfahrung|sprachen|staerken|referenzen)\.heading$/.test(id)) continue;
            if (hit.has(id)) return;
            hit.add(id);
            const text = row.textContent?.trim();
            const css = getComputedStyle(row);
            const range = document.createRange();
            range.selectNodeContents(row);
            if (!text || text.length > 50 || css.borderLeftColor !== "rgb(94, 198, 182)" ||
                css.borderLeftStyle !== "solid" || range.getClientRects().length !== 1) continue;
            const raw = row.getBoundingClientRect(), ink = range.getBoundingClientRect();
            const effectiveWidth = parseFloat(css.borderLeftWidth) * .264583333333 * cvDocumentZoom(row);
            const effectiveInset = (ink.left - raw.left) * 210 / width;
            const rawGap = effectiveInset - effectiveWidth;
            if (!Number.isFinite(rawGap) || effectiveWidth < 1.04 || effectiveWidth > 1.13 ||
                rawGap < 2.1 || rawGap > 2.65) continue;
            const wholeGapPt = Math.floor(rawGap * 72 / 25.4);
            if (wholeGapPt !== 6) continue;
            const gapMm = wholeGapPt * 25.4 / 72;
            result.push({id,text,widthMm:effectiveWidth,gapMm});
          }
          return result.length >= 4 ? result : undefined;
        })() : undefined;
      const roleInk = import.meta.env.VITE_CV_FLOW_REFERENCE_ROLE_INK_LAB === "1";
      const placeInk = import.meta.env.VITE_CV_FLOW_DATED_NEUTRAL_INK_LAB === "1";
      const secondaryInk = import.meta.env.VITE_CV_STOCK_SECONDARY_INK_PILOT === "1";
      const datedNeutralInk = (roleInk || placeInk || secondaryInk) && !freeReference && !source.cv.design.useElements && source.settings.cvSectionGapMm == null &&
        !Object.keys(source.cv.elementStyles ?? {}).length &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id=>id.startsWith("cv."))
        ? (measuredBaselinesByPage ?? (measuredBaselines ? [measuredBaselines] : measureVisibleCvText(sheets)))
          .flatMap(page => page.filter(row =>
            placeInk && /^cv\.entry\.(schule|erfahrung):.+\.(date|place)$/.test(row.id) ||
            roleInk && /^cv\.entry\.referenzen:[^.]+\.role$/.test(row.id) ||
            secondaryInk && cvNativeSecondaryInkRole.test(row.id)))
        : undefined;
      // Separately captured sidebar rhythm: this does not enable unrelated classic CV projections.
      const terminalSidebarBaselines = source.cv.design.template==="terracotta" &&
        source.settings.cvLayout==="sidebar" && sheets.length===1 && !freeReference &&
        !source.cv.data.person.foto && !source.cv.design.useElements &&
        source.settings.cvSectionGapMm==null &&
        !Object.keys(source.cv.elementStyles??{}).length &&
        !Object.keys(source.settings.fieldStyles??{}).some(k=>k.startsWith("cv."))
        ? measureVisibleCvText(sheets)[0] : undefined;
      return {
        pages: sheets.length,
        fields,
        ...(terminalSidebarBaselines?.length ? {terminalSidebarBaselines} : {}),
        ...(String(source.cv.design.template) === "studio"
          ? { studioCvContactRail: measureStudioCvContactRail(sheets[0]) }
          : {}),
        ...(datedNeutralInk?.length ? {datedNeutralInk} : {}),
        ...(modernClassicMasthead ? {modernClassicMasthead} : {}),
        ...(reservedStockNameOptics ? { reservedStockNameOptics } : {}),
        ...(reservedNameSize ? { reservedNameSize } : {}),
        ...(languageLevelInk?.length ? { languageLevelInk } : {}),
        ...(authoredListTracks?.length ? { authoredListTracks } : {}),
        ...(continuationListIndent?.length ? { continuationListIndent } : {}),
        ...(stockContinuationListTracks?.length ? { stockContinuationListTracks } : {}),
        ...(dateBackdrops ? { dateBackdrops } : {}),
        ...(portraitFrameInk ? { portraitFrameInk } : {}),
        ...(studioSidebarHeadingRules ? { studioSidebarHeadingRules } : {}),
        ...(measuredBaselines ? { measuredBaselines, measuredLabelAdvances } : {}),
        ...(rightPortraitPracticeInk?.length ? { rightPortraitPracticeInk } : {}),
        ...(stablePortraitBodyCadence?.length ? { stablePortraitBodyCadence } : {}),
        ...(authoredRoleTitleWidths?.length ? { authoredRoleTitleWidths } : {}),
        ...(compactMonthGutters?.length ? { compactMonthGutters } : {}),
        ...(mastheadName ? { mastheadName } : {}),
        ...(measuredRuleGeometry ? { measuredRuleGeometry } : {}),
        ...(measuredContinuationRuleGeometry ? { measuredContinuationRuleGeometry } : {}),
        ...(measuredOpeningRuleGeometry ? { measuredOpeningRuleGeometry } : {}),
        ...(briefMasonryInk ? { briefMasonryInk } : {}),
        ...(masonryRubricRules?.length ? { masonryRubricRules } : {}),
        ...(briefMasonryProse ? { briefMasonryProse } : {}),
        ...(measuredBaselinesByPage ? { measuredBaselinesByPage } : {}),
        ...(ownedSidebarContinuation && measuredBaselinesByPage
          ? { sidebarContinuationInkBottomMm: pageInkMm[1] } : {}),
        ...(sidebarOpening ? { sidebarOpening } : {}),
        ...(import.meta.env.VITE_CV_FLOW_PHOTO_SIDEBAR_DATED_INK_LAB === "1" && useAuthored &&
          source.settings.cvLayout !== "classic" && !!source.cv.data.person.foto &&
          !source.cv.design.useElements && !freeReference && source.settings.cvSectionGapMm == null &&
          !Object.keys(source.cv.elementStyles ?? {}).length &&
          !Object.keys(source.settings.fieldStyles ?? {}).some((id)=>id.startsWith("cv.")) &&
          (sheets.length===1 && source.settings.sidebarSide==="right" &&
            ["modern","serioes"].includes(source.cv.design.template) ||
           sheets.length===2 && source.settings.sidebarSide==="left" &&
            source.cv.design.template==="modern") ? {
            photoSidebarDatedInk: measureVisibleCvText([sheets[0]])[0],
          } : {}),
        ...(sidebarShortName ? { sidebarShortName } : {}),
        ...(sidebarTwoPageOpeningPitch ? { sidebarTwoPageOpeningPitch } : {}),
        ...(classicCompactNamePitch ? { classicCompactNamePitch } : {}),
        ...(classicGridFit ? { classicGridFit } : {}),
        ...(singleLineContactEmail ? { singleLineContactEmail } : {}),
        ...(classicMeasuredContactTrack ? { classicMeasuredContactTrack } : {}),
        ...(denseClassicName ? { denseClassicName } : {}),
        ...(datedValueTracks && Object.keys(datedValueTracks).length ? { datedValueTracks } : {}),
        ...(singleLineTitleTracks && Object.keys(singleLineTitleTracks).length ? { singleLineTitleTracks } : {}),
        ...(singleLineProseInk && Object.keys(singleLineProseInk).length ? { singleLineProseInk } : {}),
        ...(masonryLanguageTrack ? { masonryLanguageTrack } : {}),
        ...(classicMastheadPitch ? { classicMastheadPitch } : {}),
        ...(sidebarCompactOpeningPitch ? { sidebarCompactOpeningPitch } : {}),
        ...(sidebarMainHeadingPitch ? { sidebarMainHeadingPitch } : {}),
        ...(photoSidebarNamePitch ? { photoSidebarNamePitch } : {}),
        ...(sidebarBulletPitch ? { sidebarBulletPitch } : {}),
        ...(sidebarHeadingCadence ? { sidebarHeadingCadence } : {}),
        ...(photoNameCadence ? { photoNameCadence } : {}),
        ...(rightPhotoRubricCadence ? { rightPhotoRubricCadence } : {}),
        ...(narrowSidebarRhythm ? { narrowSidebarRhythm } : {}),
        ...(sidebarRightContactRubric ? { sidebarRightContactRubric } : {}),
        ...(sidebarPersonalLines?.length ? { sidebarPersonalLines } : {}),
        ...(singleLinePractice && Object.keys(singleLinePractice).length ? { singleLinePractice } : {}),
        ...(twoLinePractice && Object.keys(twoLinePractice).length ? { twoLinePractice } : {}),
        ...(rightSidebarProse ? { rightSidebarProse } : {}),
        ...(sidebarTwoLinePractice && Object.keys(sidebarTwoLinePractice).length
          ? { sidebarTwoLinePractice } : {}),
        ...(naturalWrapPractice && !freeReference && Object.keys(naturalWrapPractice).length ? { naturalWrapPractice } : {}),
        ...(import.meta.env.VITE_CV_HORIZON_RUBRIC_LEAD_PILOT==="1" &&
          String(source.cv.design.template)==="horizon" && source.settings.cvLayout==="classic" &&
          sheets.length===1 && !source.cv.design.useElements && !freeReference
          ? {horizonRubricLead:measureVisibleCvText(sheets)[0]} : {}),
        ...(studioSchoolWrap && !freeReference && Object.keys(studioSchoolWrap).length ? { studioSchoolWrap } : {}),
        ...(studioManualBreak && !freeReference && Object.keys(studioManualBreak).length ? { studioManualBreak } : {}),
        ...(continuationProjectWrap && !freeReference && Object.keys(continuationProjectWrap).length ? { continuationProjectWrap } : {}),
        ...(sidebarNaturalWrapPractice && !freeReference && Object.keys(sidebarNaturalWrapPractice).length
          ? { sidebarNaturalWrapPractice } : {}),
        ...(multilinePractice && !freeReference && Object.keys(multilinePractice).length ? { multilinePractice } : {}),
        ...(readingGeometry ? { readingGeometry } : {}),
        ...(datedContinuationPitch ? { datedContinuationPitch } : {}),
        ...(datedCompactPitch ? { datedCompactPitch } : {}),
        ...(datedOpeningRhythm ? { datedOpeningRhythm } : {}),
        ...(source.settings.cvLayout === "classic" ? { pageInkBottomMm: pageInkMm } : {}),
        ...(Object.keys(datedRubricLeads).length ? { datedRubricLeads } : {}),
        ...(Object.keys(datedFootprints).length
          ? { datedRowFootprints: { inkBottomMm: pageInkMm[0], rows: datedFootprints } }
          : {}),
        ...(source.settings.cvSectionGapMm == null
          ? { tightPages: pageInkMm.flatMap((bottom, i) => (bottom >= 270 ? [i + 1] : [])) }
          : {}),
        ...(measureStudioSidebarLevels && useAuthored
          ? {studioSidebarLevels:readStudioSidebarLevels(sheets)} : {}),
        ...(measureContactPhase && useAuthored && !freeReference ? {authoredSidebarContactPhase:contactPhase(sheets)} : {}),
        ...(measureSidebarHeadingInsets && useAuthored
          ? { sidebarHeadingInsets: readSidebarHeadingInsets(sheets) } : {}),
        ...(freeReference ? { freeReference } : {}),
      };
    },
    { isolateZoom: true },
  );
  if (!flow || (!measureBullets && !measureHeadingCadence && !measurePhotoNameCadence && !measureBirthRun &&
      !measureSidebarHeadingInsets && !measureRoleCohort && !measureContactPhase) || useAuthored || flow.pages !== 1 ||
      source.settings.sidebarSide !== "left" || !Object.hasOwn(source.settings, "cvPreviewFont")) return flow;
  // Keep legacy sidebar export metrics unchanged. This optional proof alone
  // must come from the visible authored font rather than the native proxy.
  const authored = {
    ...preview,
    settings: source.settings.cvPreviewChrome
      ? { ...source.settings, chrome: source.settings.cvPreviewChrome } : source.settings,
    cv: { ...preview.cv, design: { ...preview.cv.design, font: source.settings.cvPreviewFont } },
  };
  const { proof, headingPitch, hobbyLead, headingCadence, photoNameCadence, sidebarBirthRun, headingInsets, authoredRoleTitleWidths, authoredSidebarContactPhase } = await withMeasuredClassicCv(authored, (host) => {
    const sheets = [...host.querySelectorAll<HTMLElement>("[data-cv-page]")];
    return {
      authoredRoleTitleWidths: measureRoleCohort && !flow.freeReference ? roleCohort(sheets) : undefined,
      authoredSidebarContactPhase: !flow.freeReference ? contactPhase(sheets) : undefined,
      sidebarBirthRun: measureBirthRun && sheets.length === 1 ? (() => {
        const p = sheets[0];
        const fields = measureVisibleCvText([p])[0];
        const email = fields.find((f) => f.id === "cv.person.email");
        const birth = fields.find((f) => f.id === "cv.person.geburtsdatum");
        const label = p.querySelector('[data-cv-personal-label="cv.person.geburtsdatum"]');
        const canvas = document.createElement("canvas").getContext("2d");
        if (!email || !birth || email.lines !== 1 || birth.lines !== 1 || !canvas || !label ||
          label.textContent?.trim() !== "Geburtsdatum:" ||
          !/^\d{1,2}\.\d{1,2}\.\d{4}$/.test(birth.text.trim())) return;
        const bounds = p.getBoundingClientRect(), left = label.getBoundingClientRect();
        if (!(bounds.width > 0) || left.width <= 0) return;
        const start = (left.left - bounds.left) * 210 * 72 / (bounds.width * 25.4);
        const sourceDateOffsetPt = birth.xPt - start;
        const emailToDatePt = birth.baselinePt - email.baselinePt;
        if (Math.abs(start - email.xPt) > 0.5 || sourceDateOffsetPt < 73 || sourceDateOffsetPt > 82 ||
          emailToDatePt < 19 || emailToDatePt > 21) return;
        const text = "Geburtsdatum: " + birth.text.trim();
        const advancePerPt = CLASSIC_WORD_MEASUREMENT_FACES.map((font) => {
          canvas.font = `700 48pt ${font}`;
          return canvas.measureText(text).width / 64;
        });
        return { text, email: email.text.trim(), sourceDateOffsetPt, emailToDatePt, advancePerPt };
      })() : undefined,
      headingInsets: measureSidebarHeadingInsets ? readSidebarHeadingInsets(sheets) : undefined,
      proof: measureBullets ? readSidebarBulletPitch(sheets) : undefined,
      headingCadence: measureHeadingCadence ? readSidebarHeadingCadence(sheets) : undefined,
      photoNameCadence: measurePhotoNameCadence ? readPhotoSidebarNameCadence(sheets) : undefined,
      headingPitch: import.meta.env.VITE_CV_FLOW_SIDEBAR_PADDED_MAIN_PITCH_LAB === "1" &&
        flow.photoSidebarNamePitch ? readSidebarPaddedMainPitch(sheets) : undefined,
      hobbyLead: import.meta.env.VITE_CV_FLOW_SIDEBAR_PADDED_HOBBY_LEAD_LAB === "1" &&
        flow.photoSidebarNamePitch ? readSidebarPaddedHobbyLead(sheets) : undefined,
    };
  }, { isolateZoom: true });
  return {
    ...flow,
    ...(proof?.page === flow.pages ? { sidebarBulletPitch: proof } : {}),
    ...(headingInsets ? { sidebarHeadingInsets: headingInsets } : {}),
    ...(headingPitch ? { sidebarPaddedMainPitch: headingPitch } : {}),
    ...(hobbyLead ? { sidebarPaddedHobbyLead: hobbyLead } : {}),
    ...(headingCadence ? { sidebarHeadingCadence: headingCadence } : {}),
    ...(photoNameCadence ? { photoNameCadence } : {}),
    ...(sidebarBirthRun ? { sidebarBirthRun } : {}),
    ...(authoredSidebarContactPhase ? { authoredSidebarContactPhase } : {}),
    ...(authoredRoleTitleWidths?.length ? { authoredRoleTitleWidths } : {}),
  };
}

function measureCvReadingGeometry(
  sheet: HTMLElement,
  inkBottomMm: number,
  practice: CvReadingTrack[],
): NonNullable<InteriorTextMetrics["cvPageFlow"]>["readingGeometry"] {
  const height = sheet.getBoundingClientRect().height;
  const heading = sheet.querySelector('[data-dossier-field-id="cv.section.schule.heading"]');
  const contacts = [...sheet.querySelectorAll('[data-dossier-field-id^="cv.person."]')];
  if (height <= 0 || !heading || contacts.length < 4 || !Number.isFinite(inkBottomMm)) return;
  return {
    inkBottomMm,
    schoolLeadMm:
      ((heading.getBoundingClientRect().top -
        Math.max(...contacts.map((node) => node.getBoundingClientRect().bottom))) * 297) / height,
    practice,
  };
}

function measureDatedOpeningRhythm(
  sheet: HTMLElement,
): NonNullable<InteriorTextMetrics["cvPageFlow"]>["datedOpeningRhythm"] {
  const frame = sheet.getBoundingClientRect();
  if (frame.height <= 0) return;
  const factor = 297 / frame.height;
  const school = sheet.querySelector('[data-dossier-field-id="cv.section.schule.heading"]');
  const experience = sheet.querySelector('[data-dossier-field-id="cv.section.erfahrung.heading"]');
  const preceding = [...sheet.querySelectorAll('[data-dossier-field-id^="cv.entry.schule:"][data-dossier-field-id$=".description"]')].at(-1);
  const contacts = [...sheet.querySelectorAll('[data-dossier-field-id^="cv.person."]')];
  if (!school || !experience || !preceding || contacts.length < 4) return;
  const schoolLeadMm = (school.getBoundingClientRect().top -
    Math.max(...contacts.map((field) => field.getBoundingClientRect().bottom))) * factor;
  const experienceLeadMm = (experience.getBoundingClientRect().top -
    preceding.getBoundingClientRect().bottom) * factor;
  const range = document.createRange();
  const rows = [];
  for (const entry of sheet.querySelectorAll<HTMLElement>("[data-cv-entry]")) {
    const nodes = [...entry.querySelectorAll<HTMLElement>("[data-dossier-field-id]")];
    const title = nodes.find((n) => /^cv\.entry\.erfahrung:.+\.title$/.test(n.dataset.dossierFieldId ?? ""));
    if (!title) continue;
    if (nodes.length !== 4) return;
    const id = title.dataset.dossierFieldId!.slice(0, -".title".length);
    const fields = ["date", "title", "place", "description"].map((key) => {
      const fieldId = id + "." + key;
      const node = nodes.find((n) => n.dataset.dossierFieldId === fieldId);
      const text = node?.textContent?.trim();
      if (!node || !text || node.children.length || /[\r\n]/.test(text)) return;
      range.selectNodeContents(node);
      const lines = new Set([...range.getClientRects()].filter((r) => r.width > 0)
        .map((r) => Math.round(2 * r.top))).size;
      if (key === "description" ? lines < 1 || lines > 4 : lines !== 1) return;
      return { id: fieldId, text, lines };
    });
    if (!fields.every((field) => field !== undefined)) return;
    const box = entry.getBoundingClientRect();
    const margin = Number.parseFloat(getComputedStyle(entry).marginBottom);
    rows.push({id, fields, pitchMm: (box.height + margin) * factor});
  }
  return { schoolLeadMm, experienceLeadMm, rows };
}

function measureDatedCompactPitch(
  sheet: HTMLElement,
): NonNullable<InteriorTextMetrics["cvPageFlow"]>["datedCompactPitch"] {
  const frame = sheet.getBoundingClientRect();
  const heading = sheet.querySelector('[data-dossier-field-id="cv.section.erfahrung.heading"]');
  const schoolFields = [...sheet.querySelectorAll(
    '[data-dossier-field-id^="cv.entry.schule:"]',
  )];
  const preceding = schoolFields.at(-1);
  if (
    !heading ||
    !preceding?.getAttribute("data-dossier-field-id")?.endsWith(".description") ||
    frame.height <= 0 ||
    heading.closest("[data-cv-content-row]")?.previousElementSibling !==
      preceding.closest("[data-cv-content-row]")
  )
    return;
  const range = document.createRange();
  for (const field of schoolFields) {
    if (field.children.length || !field.textContent?.trim() || /[\r\n]/.test(field.textContent))
      return;
    range.selectNodeContents(field);
    const lines = new Set(
      [...range.getClientRects()].filter((row) => row.width > 0)
        .map((row) => Math.round(2 * row.top)),
    );
    if (lines.size !== 1) return;
  }
  const run = measureDatedContinuationPitch(sheet);
  if (!run) return;
  return {
    ...run,
    experienceLeadMm:
      ((heading.getBoundingClientRect().top - preceding.getBoundingClientRect().bottom) * 297) /
      frame.height,
  };
}

function measureDatedContinuationPitch(
  sheet: HTMLElement,
): NonNullable<InteriorTextMetrics["cvPageFlow"]>["datedContinuationPitch"] {
  const frame = sheet.getBoundingClientRect();
  if (frame.height <= 0) return;
  const entries = Array.from(sheet.querySelectorAll<HTMLElement>("[data-cv-entry]"));
  const rows: Array<{ id: string; fields: { id: string; text: string }[]; topMm: number }> = [];
  const range = document.createRange();
  for (const entry of entries) {
    const fields = Array.from(entry.querySelectorAll<HTMLElement>("[data-dossier-field-id]"));
    const title = fields.find((node) =>
      /^cv\.entry\.erfahrung:.+\.title$/.test(node.dataset.dossierFieldId ?? ""),
    );
    if (!title) continue;
    if (fields.length !== 4) return;
    const id = title.dataset.dossierFieldId!.slice(0, -".title".length);
    const ordered = ["date", "title", "place", "description"].map((key) => {
      const tag = id + "." + key;
      const el = fields.find((node) => node.dataset.dossierFieldId === tag);
      const text = el?.textContent?.trim();
      if (!el || !text || el.children.length || /[\r\n]/.test(text)) return;
      range.selectNodeContents(el);
      const lines = new Set(
        [...range.getClientRects()].filter((row) => row.width > 0)
          .map((row) => Math.round(2 * row.top)),
      );
      if (lines.size !== 1) return;
      return { id: tag, text };
    });
    if (!ordered.every((field) => field !== undefined)) return;
    rows.push({
      id, fields: ordered,
      topMm: (title.getBoundingClientRect().top - frame.top) * 297 / frame.height,
    });
  }
  if (rows.length < 4 || rows.length > 12) return;
  const gaps = rows.slice(1).map((row, index) => row.topMm - rows[index].topMm);
  const min = Math.min(...gaps);
  const max = Math.max(...gaps);
  if (min < 12 || max > 22 || max - min > 0.2) return;
  return {
    stepMm: gaps.reduce((sum, gap) => sum + gap, 0) / gaps.length,
    rows: rows.map(({ id, fields }) => ({ id, fields })),
  };
}

function fitClassicProseAdvance(
  canvas: CanvasRenderingContext2D,
  text: string,
  sizePt: number,
  widthPt: number,
  lines: number,
): { pct: number; extraLines: number } | undefined {
  const words = text.match(/\S+/g);
  if (!words?.length || words.length > 4000) return;
  // Font sizes are written as half-points. Measure in a deliberately
  // available fallback stack when the Microsoft face is not installed.
  const roundedSize = Math.round(sizePt * 2) / 2;
  const widths = CLASSIC_WORD_MEASUREMENT_FACES.map((family) => {
    canvas.font = `${roundedSize}pt ${family}`;
    return {
      space: canvas.measureText(" ").width * 0.75,
      words: words.map((word) => canvas.measureText(word).width * 0.75),
    };
  });
  const minimum = 90;
  let extraLines = 0;
  for (let pct = 100; pct >= minimum; pct--) {
    const measured = widths.map(({ words: advances, space }) => {
      // A Word run and the browser canvas can round word advances
      // differently. Leave part of one glyph in reserve at a tight wrap.
      const limit = ((widthPt - roundedSize * 0.6) * 100) / pct;
      let rows = 1,
        row = 0;
      for (const advance of advances) {
        if (advance > limit) return Infinity;
        const next = row ? row + space + advance : advance;
        if (next > limit) {
          rows++;
          row = advance;
        } else row = next;
      }
      return rows;
    });
    extraLines = Math.max(...measured) - lines;
    if (extraLines <= 0) return pct === 100 ? undefined : { pct, extraLines: 0 };
  }
  if (Number.isFinite(extraLines)) return { pct: minimum, extraLines };
}
