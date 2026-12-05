import { CV_WORD_MEASUREMENT_FACES as CLASSIC_WORD_MEASUREMENT_FACES, measureSingleLineCvDate } from "./docx-next/cv-date-advance.browser";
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
  const preview = {
    ...source,
    cv: {
      ...source.cv,
      design: { ...source.cv.design, font: source.settings.cvPreviewFont ?? source.cv.design.font },
    },
  };
  return withMeasuredClassicCv(
    preview,
    (host) => {
      const sheets = [...host.querySelectorAll<HTMLElement>("[data-cv-page]")];
      if (source.settings.cvLayout !== "classic" &&
          sheets.length !== 1 && !(allowTwoPageSidebar && sheets.length === 2)) return;
      const fields: NonNullable<InteriorTextMetrics["cvPageFlow"]>["fields"] = {};
      const pageInkMm: number[] = [];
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
                    (field === node ? lines < 2 || lines > 3 : lines !== 1)
                  )
                    return;
                  return { id: fieldId, text, lines };
                });
                const heightMm = (entry.getBoundingClientRect().height * 297) / frame.height;
                if (body.every((field) => field !== undefined) && heightMm > 0 && heightMm < 40) {
                  if (inkMm < 270) {
                    datedFootprints[entryId] = { heightMm, body };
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
          const metric = {
            page: index + 1,
            ...(dateAdvance ? { dateAdvance } : {}),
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
      return {
        pages: sheets.length,
        fields,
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
        ...(freeReference ? { freeReference } : {}),
      };
    },
    { isolateZoom: true },
  );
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
