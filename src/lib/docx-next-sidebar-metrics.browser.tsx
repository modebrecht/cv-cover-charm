import { measureSingleLineCvDate, type CvDateAdvance } from "./docx-next/cv-date-advance.browser";
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import { CvCanvas } from "@/components/cv/CvCanvas";
import { resolveCvRubricOptions } from "@/components/cv/citrus-rubric";
import { DEFAULT_CV_PLACEMENTS } from "@/components/cv/types";
import { FONT_STACKS } from "@/components/cover/types";
import { normalizeCvPhotoPlacement } from "@/components/cv/photo-place";
import { normalizeDossierPhotoStyle } from "./dossier-photo";
import { resolveCvPalette } from "@/components/cv/cv-paper";
import { resolveDossierChromeSnapshot } from "./dossier-resolved-chrome";
import { effectiveDossierFont } from "./dossier-theme";
import {
  DEFAULT_DOSSIER_CHROME_STATE,
  effectiveDossierHeaderModeForOptions,
} from "./dossier-chrome";
import { cvDocumentZoom } from "./docx-next-cv-zoom.browser";
import { isolateMeasurementZoom } from "./docx-next-measurement-host.browser";
import { briefFontTextSupported, fontDeadline } from "./docx-next/brief-fonts.browser";
import { interiorMetricsKey } from "./docx-next/interior-metrics";
import { compositeTextColor } from "./docx-next/colors";
import { cvWordLayout } from "./docx-next/layouts";
import { CV_TWO_PAGE_EXPORT_ERROR, DocxDownloadError } from "./docx-next/download-error";
import {
  canMeasureCabinSidebar, canMeasureBriefCabinSidebar,
  type CvSidebarTextMetrics,
} from "./docx-next/cv-sidebar-text-metrics";
import type { DossierAppSnapshot } from "./docx-next/source";

const mm = (px: number) => (px * 25.4) / 96;
const number = (value: string) => (Number.isFinite(parseFloat(value)) ? parseFloat(value) : 0);
/** Chrome serialises CSS colour mixing as color(srgb ...) rather than rgb().
 * Retain the alpha separately so the Word paint blends it exactly once. */
let cssColorSampler: CanvasRenderingContext2D | null = null;
function sidebarPaint(value: string) {
  const normalized = value.startsWith("color(srgb ");
  const body = value.match(/^(?:rgba?\(|color\(srgb )([\d., /+-]+)\)$/)?.[1];
  const parts = body?.match(/-?[\d.]+/g)?.map(Number);
  if (!parts || (parts.length !== 3 && parts.length !== 4) || !parts.every(Number.isFinite)) {
    // CSS Color 4 values (e.g. oklab/color-mix) are resolved by the same
    // browser colour conversion as the PDF, not parsed as numeric RGB.
    if (!CSS.supports("color", value))
      throw Error("DOCX Next: Nicht unterstützte Sidebar-Farbe.");
    cssColorSampler ??= document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    if (!cssColorSampler) throw Error("DOCX Next: Sidebar-Farbmessung fehlt.");
    cssColorSampler.clearRect(0, 0, 1, 1);
    cssColorSampler.fillStyle = value;
    cssColorSampler.fillRect(0, 0, 1, 1);
    const [r, g, b, alpha] = cssColorSampler.getImageData(0, 0, 1, 1).data;
    return { color: [r, g, b].map((n) => n.toString(16).padStart(2, "0")).join("").toUpperCase(), alpha: alpha / 255 };
  }
  const byte = (v: number) => Math.round(Math.min(255, Math.max(0, v)));
  return {
    color: parts.slice(0, 3).map((n) => byte(n * (normalized ? 255 : 1)).toString(16).padStart(2, "0")).join("").toUpperCase(),
    alpha: Math.min(1, Math.max(0, parts[3] ?? 1)),
  };
}
function rgb(value: string): string {
  return sidebarPaint(value).color;
}

function solidSurface(el: HTMLElement) {
  const css = getComputedStyle(el);
  if (css.backgroundImage !== "none" || css.mixBlendMode !== "normal" || css.filter !== "none")
    throw Error("DOCX Next: Sidebar-Fläche benötigt eine geprüfte Vollfarbe.");
  if (css.backgroundColor === "rgba(0, 0, 0, 0)") return { color: "FFFFFF", opacity: 0 };
  const paint = sidebarPaint(css.backgroundColor);
  return { color: paint.color, opacity: paint.alpha * Number(css.opacity) };
}

function sidebarColor(el: HTMLElement, transparentRail = false): string {
  const base = solidSurface(el),
    css = getComputedStyle(el);
  if (transparentRail && base.opacity === 0) return base.color;
  if (
    base.opacity !== 1 ||
    [css.borderLeftWidth, css.borderRightWidth, css.borderTopWidth, css.borderBottomWidth].some(
      (v) => number(v) !== 0,
    )
  )
    throw Error("DOCX Next: Sidebar-Flächenrahmen ist nicht geprüft.");
  const tint = el.querySelector<HTMLElement>("[data-cv-sidebar-tint]");
  if (!tint || getComputedStyle(tint).display === "none") return base.color;
  const s = getComputedStyle(tint);
  if (s.backgroundImage !== "none" || s.mixBlendMode !== "normal" || s.filter !== "none")
    throw Error("DOCX Next: Sidebar-Tönung ist nicht geprüft.");
  const tintPaint = sidebarPaint(s.backgroundColor);
  return compositeTextColor(tintPaint.color, base.color, tintPaint.alpha * Number(s.opacity));
}

function sidebarDecorations(
  sheet: HTMLElement,
  rect: (el: Element) => {xMm: number; yMm: number; widthMm: number; heightMm: number},
): {paper?: string; motifs: NonNullable<CvSidebarTextMetrics["physical"]>["motifs"]} {
  const paper = sheet.querySelector<HTMLElement>('[data-dossier-sheet-background][aria-hidden="true"]');
  if (!paper) return { motifs: [] };
  const motifs: NonNullable<CvSidebarTextMetrics["physical"]>["motifs"] = [];
  // Only the dedicated nonsemantic template layer, never CV text or photos.
  for (const box of paper.querySelectorAll<HTMLElement>("div")) {
    if (box.textContent?.trim() || box.querySelector("img, svg, canvas")) continue;
    const css = getComputedStyle(box);
    if (css.visibility === "hidden" || css.display === "none") continue;
    const bounds = rect(box);
    const xMm = Math.max(0,bounds.xMm), yMm = Math.max(0,bounds.yMm);
    const widthMm = Math.min(210,bounds.xMm+bounds.widthMm)-xMm;
    const heightMm = Math.min(297,bounds.yMm+bounds.heightMm)-yMm;
    if (widthMm < .03 || heightMm < .03) continue;
    let opacity = 1;
    for (let el: HTMLElement | null = box; el && el !== paper; el = el.parentElement) {
      const style = getComputedStyle(el);
      opacity *= style.display === "none" ? 0 : Number(style.opacity);
    }
    if (!opacity) continue;
    const ink = sidebarPaint(css.backgroundColor);
    const border = sidebarPaint(css.borderTopColor);
    const width = mm(parseFloat(css.borderTopWidth) || 0);
    const stops = css.backgroundImage.match(
      /^linear-gradient\((-?[\d.]+)deg, ((?:rgba?|color)\([^)]*\))(?: ([\d.]+)%)?, ((?:rgba?|color)\([^)]*\))(?: ([\d.]+)%)?\)$/,
    );
    const gradient = stops ? [sidebarPaint(stops[2]), sidebarPaint(stops[4])] : undefined;
    const gradientFill = stops && gradient ? {
      color: compositeTextColor(gradient[0].color, ink.color, gradient[0].alpha),
      endColor: compositeTextColor(gradient[1].color, ink.color, gradient[1].alpha),
      angleDeg: Number(stops[1]),
      startPct: Number(stops[3] ?? 0),
      endPct: Number(stops[5] ?? 100),
    } : undefined;
    const hasStroke = css.borderTopStyle === "solid" && width > 0 && border.alpha > 0;
    if ((!ink.alpha && !hasStroke) || (css.backgroundImage !== "none" && !gradientFill))
      continue;
    const round = (v: string) => v.endsWith("%")
      ? Math.min(widthMm,heightMm) * (parseFloat(v)||0) / 100
      : mm(parseFloat(v)||0);
    const cornerRadiiMm = [
      css.borderTopLeftRadius, css.borderTopRightRadius, css.borderBottomRightRadius, css.borderBottomLeftRadius,
    ].map(round) as [number, number, number, number];
    motifs.push({
      kind: "decorative-shape", id: `cv.measured.backdrop.${motifs.length}`,
      semanticText: false, shape: "rect", xMm, yMm, widthMm, heightMm, radiusMm: 0,
      cornerRadiiMm, paintLayer: 10 + motifs.length,
      opacity: opacity * (ink.alpha || border.alpha),
      ...(gradientFill ? {fill: gradientFill} : ink.alpha ? {fill: {color: ink.color}} : {}),
      stroke: {color: border.color, widthMm: hasStroke ? width : 0},
    });
  }
  return {paper: sidebarPaint(getComputedStyle(paper).backgroundColor).color, motifs};
}

/** Measure authored styles and, on request, the page containing each semantic field. */
export async function captureCvSidebarTextMetrics(
  source: DossierAppSnapshot,
  profile: string,
  captureTwoPages = false,
  captureOpening = false,
): Promise<CvSidebarTextMetrics> {
  const briefCabin = captureTwoPages && canMeasureBriefCabinSidebar(source);
  const cabin = briefCabin || (captureOpening && !captureTwoPages && canMeasureCabinSidebar(source));
  if (
    cvWordLayout(source.settings.cvLayout) !== "sidebar" ||
    (!cabin &&
      source.cv.design.font !== "sans" &&
      (!captureOpening ||
        effectiveDossierFont(source.cv.design.template, source.cv.design.font) !==
          FONT_STACKS.sans)) ||
    !(profile.startsWith("brief-sans-v1;") ||
      (briefCabin && profile.startsWith("brief-freundlich-v1;")))
  )
    throw Error("DOCX Next: Sidebar-Schriftprüfung benötigt das geprüfte Sans-Profil.");
  const resolved = resolveDossierChromeSnapshot(
    source,
    source.settings.chrome ?? DEFAULT_DOSSIER_CHROME_STATE,
  );
  const { options, contact, content } = resolved.cv;
  const contactHeaders = options.headerMode === "contact";
  if (cabin && contactHeaders)
    throw Error("DOCX Next: Die Cabin-Prüfung benötigt einen kompakten Kopf.");
  const rubric = resolveCvRubricOptions(source.cv.design);
  if (rubric.pill || rubric.horizontalMm !== 0 || rubric.contentIndentMm !== 0)
    throw Error(
      "DOCX Next: Sidebar-Schriftprüfung unterstützt nur unverrückte Rubriken ohne Pills.",
    );
  const bodyAlignment = source.settings.cvAlignment ?? "left";
  if (bodyAlignment !== "left" && bodyAlignment !== "justify")
    throw Error("DOCX Next: Sidebar-Schriftprüfung unterstützt linksbündigen Text und Blocksatz.");
  if (
    !["compact", "contact"].includes(options.headerMode) ||
    (!contactHeaders && effectiveDossierHeaderModeForOptions(options, 1) !== "compact") ||
    options.footerMode !== "compact" ||
    Object.values(content).some((v) => v?.trim()) ||
    options.headerGradientColor ||
    options.footerGradientColor
  )
    throw Error(
      "DOCX Next: Sidebar-Schriftprüfung benötigt kompakte oder gemessene Kontaktköpfe und einen leeren kompakten Fuss ohne Verlauf.",
    );
  const result: CvSidebarTextMetrics = {
    version: 3,
    sourceKey: interiorMetricsKey(source),
    profile,
    ...(cabin ? { cabin: true as const } : {}),
    ...(contactHeaders ? { contactHeaders: true as const } : {}),
    fields: {},
    headings: {},
    entries: {},
    headerAfterMm: 0,
    surfaces: { first: null!, continuation: null! },
    compactChrome: { header: null!, footer: null! },
  };
  const host = document.createElement("div");
  host.style.cssText = "position:fixed;left:-20000px;top:0;width:210mm;pointer-events:none";
  document.body.append(host);
  // Keep the isolated measuring surface at physical scale 1. Browser previews
  // can zoom ancestors; Chrome otherwise quantizes used border/track widths at
  // that display scale. Authored zoom inside the CV page remains untouched.
  isolateMeasurementZoom(host);
  const root = createRoot(host);
  try {
    flushSync(() =>
      root.render(
        <CvCanvas
          data={source.cv.data}
          design={source.cv.design}
          elements={source.cv.elements}
          elementStyles={source.cv.elementStyles}
          chromeOptions={options}
          chromeContact={contact}
          manageGlobalTemplateScope={false}
          exportMode
          presentation={{
            layoutChoice: "modern",
            infoPosition: source.settings.sidebarSide === "right" ? "mirrored" : "standard",
            placements: {
              ...DEFAULT_CV_PLACEMENTS,
              ...source.settings.placements,
            },
            photoStyle: normalizeDossierPhotoStyle(source.settings.cvPhotoStyle),
            photoPlacement: normalizeCvPhotoPlacement(source.settings.cvPhotoPlacement),
            sectionGapMm: source.settings.cvSectionGapMm ?? null,
            documentTitleMarginTopPx: source.settings.cvDocumentTitleMarginTopPx ?? 0,
            continuationTopMarginMm: source.settings.cvContinuationTopMarginMm ?? null,
            pageMargins: source.settings.margins?.cv ?? null,
            bodyAlignment,
          }}
        />,
      ),
    );
    if (cabin) {
      const faces = await fontDeadline(
        Promise.all(
          ["400", "700", "italic 400", "italic 700"].map((style) =>
            document.fonts.load(`${style} 16px "Cabin"`),
          ),
        ),
      );
      if (faces.some((matches) => !matches.length))
        throw Error("DOCX Next: Die Cabin-Schriften fehlen für die Sidebar-Messung.");
    }
    await document.fonts.ready;
    await new Promise<void>((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
    );
    const canvas = document.createElement("canvas").getContext("2d");
    if (!canvas) throw Error("DOCX Next: Sidebar-Schriftmessung nicht verfügbar.");
    const paper = resolveCvPalette(source.cv.design).paper.replace("#", "").toUpperCase();
    const normalFactors = new Map<string, number>();
    const normalFactor = (css: CSSStyleDeclaration, weight: number, stack: string) => {
      const font = `${css.fontStyle} ${weight >= 600 ? 700 : 400} 2048px ${stack}`;
      if (!normalFactors.has(font)) {
        const probe = document.createElement("span");
        probe.style.cssText =
          "position:fixed;left:-100000px;top:0;display:block;white-space:nowrap;margin:0;padding:0;border:0;zoom:1";
        probe.style.font = font;
        probe.style.lineHeight = "normal";
        probe.textContent = "Hg";
        host.append(probe);
        const factor = probe.getBoundingClientRect().height / 2048;
        probe.remove();
        if (!Number.isFinite(factor) || factor < 1 || factor > 2)
          throw Error("DOCX Next: Natürliche Sidebar-Zeilenhöhe ist nicht geprüft.");
        normalFactors.set(font, factor);
      }
      return normalFactors.get(font)!;
    };
    // Read the unbroken sidebar field when the Web layout split it.
    const splitSidebarFields = new Set(
      Array.from(
        host.querySelectorAll<HTMLElement>("[data-cv-page] [data-cv-sidebar-fragment]"),
        (field) => field.dataset.dossierFieldId,
      ),
    );
    // Original complete measurement rows take precedence over visible page fragments.
    const fields = [
      ...host.querySelectorAll<HTMLElement>(
        "[data-cv-measure-page] [data-cv-name], [data-cv-measure-page] [data-dossier-field-id], [data-cv-page] [data-cv-name], [data-cv-page] [data-dossier-field-id]",
      ),
    ]
      .filter(
        (field) =>
          !field.closest("[data-cv-sidebar-flow-measure]") ||
          splitSidebarFields.has(field.dataset.dossierFieldId),
      )
      .sort(
        (a, b) =>
          Number(!!b.closest("[data-cv-measure-page]")) -
          Number(!!a.closest("[data-cv-measure-page]")),
      );
    for (const el of fields) {
      if (!el.closest("[data-cv-main], [data-cv-sidebar]")) continue;
      const id = el.hasAttribute("data-cv-name") ? "cv.person.name" : el.dataset.dossierFieldId!;
      if (result.fields[id]) continue;
      const text = (el.textContent ?? "").trim();
      if (!text) continue;
      if (!briefFontTextSupported(text))
        throw Error(`DOCX Next: Nicht unterstützte Schriftzeichen (${id}).`);
      const css = getComputedStyle(el),
        zoom = cvDocumentZoom(el);
      const sizePx = parseFloat(css.fontSize),
        linePx = parseFloat(css.lineHeight),
        weight = Number(css.fontWeight);
      if (
        ![sizePx, linePx, weight, zoom].every(Number.isFinite) ||
        !["normal", "italic"].includes(css.fontStyle)
      )
        throw Error(`DOCX Next: Nicht unterstützte Sidebar-Typografie (${id}).`);
      const shown = css.textTransform === "uppercase" ? text.toUpperCase() : text;
      const useCabin = cabin && /^["']?Cabin["']?(?:,|$)/i.test(css.fontFamily);
      const stack = useCabin ? '"Cabin"' : FONT_STACKS.sans;
      canvas.font = `${css.fontStyle} ${weight} 48px ${css.fontFamily}`;
      const sourceWidth = canvas.measureText(shown).width;
      canvas.font = `${css.fontStyle} ${weight >= 600 ? 700 : 400} 48px ${stack}`;
      if (Math.abs(sourceWidth - canvas.measureText(shown).width) > 0.01)
        throw Error(`DOCX Next: Sidebar-Ersatzschrift ist nicht geprüft (${id}).`);
      let opacity = 1;
      for (
        let node: HTMLElement | null = el;
        node && !node.matches("[data-cv-page], [data-cv-measure-page]");
        node = node.parentElement
      )
        opacity *= Number(getComputedStyle(node).opacity);
      const textPaint = sidebarPaint(css.color);
      const style = {
        // Measured Browser Cabin geometry is independent from the editable
        // Word face. The ordinary package writer sets Trebuchet MS.
        font: useCabin && !briefCabin ? "Cabin" : "Arial",
        sizePt: sizePx * 0.75 * zoom,
        color: compositeTextColor(textPaint.color, paper, opacity * textPaint.alpha),
        bold: weight >= 600,
        italic: css.fontStyle === "italic",
        underline: css.textDecorationLine.includes("underline"),
        allCaps: css.textTransform === "uppercase",
        trackingPt: number(css.letterSpacing) * 0.75 * zoom,
        kerning: css.fontKerning !== "none",
      };
      let beforeMm = mm(number(css.marginTop) + number(css.paddingTop)) * zoom;
      // Inherited group top margins belong to their first semantic field once.
      for (
        let node = el.parentElement;
        node &&
        !node.matches(
          "[data-cv-entry], [data-cv-main], [data-cv-sidebar], [data-cv-section], [data-cv-header]",
        );
        node = node.parentElement
      )
        if (node.querySelector("[data-dossier-field-id]") === el)
          beforeMm += mm(number(getComputedStyle(node).marginTop)) * cvDocumentZoom(node);
      let visibleLineCount: number | undefined;
      let unbrokenTextWidthPt: number | undefined;
      if (import.meta.env.VITE_CV_FLOW_TERRACOTTA_MEASURED_GRID_LAB === "1" &&
          source.cv.design.template === "terracotta" &&
          /^(cv\.person\.name|cv\.section\.[^.]+\.heading|cv\.entry\.erfahrung:[^.]+\.title)$/.test(id)) {
        // The measurement clone can be narrower than the already composed
        // sheet; use the actual sheet only for matching, unfragmented text.
        const selector = id === "cv.person.name" ? "[data-cv-name]" :
          `[data-dossier-field-id="${CSS.escape(id)}"]`;
        const painted = [...host.querySelectorAll<HTMLElement>(`[data-cv-page] ${selector}`)]
          .filter(node => !node.closest("[data-cv-measure-page], [data-cv-sidebar-flow-measure]") &&
            !node.hasAttribute("data-cv-sidebar-fragment") && (node.textContent ?? "").trim() === text);
        const r=document.createRange();
        r.selectNodeContents(painted.length === 1 ? painted[0] : el);
        const seen:number[]=[];
        for(const x of r.getClientRects())
          if(x.width>0 && x.height>0 && !seen.some(y=>Math.abs(y-x.top)<1))seen.push(x.top);
        if(seen.length)visibleLineCount=seen.length;
        if (id.endsWith(".title")) {
          const track = style.trackingPt * (Array.from(shown).length - 1);
          unbrokenTextWidthPt = sourceWidth / 48 * style.sizePt + track;
        }
      }
      result.fields[id] = {
        text,
        style,
        documentScale: zoom,
        ...(visibleLineCount === undefined ? {} : { visibleLineCount }),
        ...(unbrokenTextWidthPt === undefined ? {} : { unbrokenTextWidthPt }),
        lineHeightPt: linePx * 0.75 * zoom,
        normalLineHeightFactor: normalFactor(css, weight, stack),
        beforeMm,
        afterMm: mm(number(css.marginBottom)) * zoom,
      };
      const marker = el
        .closest("[data-cv-entry]")
        ?.querySelector<HTMLElement>("[data-cv-list-marker]");
      if (marker) {
        const s = getComputedStyle(marker);
        canvas.font = `${s.fontStyle} ${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;
        result.fields[id].listIndentMm =
          mm(
            canvas.measureText(marker.textContent ?? "").width +
              number(getComputedStyle(marker.parentElement!).columnGap),
          ) * zoom;
        result.fields[id].listMarkerStyle = {
          color: compositeTextColor(rgb(s.color), paper, sidebarPaint(s.color).alpha),
          bold: Number(s.fontWeight) >= 600,
        };
      }
      if (el.hasAttribute("data-cv-section-title")) {
        const section = el.closest<HTMLElement>("[data-cv-section]")!,
          s = getComputedStyle(section);
        const rule = el.parentElement?.querySelector<HTMLElement>("[data-cv-accent='section']");
        const ruleCss = rule ? getComputedStyle(rule) : null;
        const rowCss = getComputedStyle(el.parentElement!);
        const below =
          rowCss.flexWrap === "wrap" &&
          ruleCss !== null &&
          number(ruleCss.width) >= number(rowCss.width) - 0.5;
        result.headings[id] = {
          beforeMm: mm(number(s.marginTop)) * zoom,
          afterMm: mm(number(s.marginBottom)) * zoom,
          ...(captureOpening && el.closest("[data-cv-sidebar-content]")
            ? { textInsetMm: mm(number(css.borderLeftWidth) + number(css.paddingLeft)) * zoom }
            : {}),
          ...(ruleCss && ruleCss.display !== "none"
            ? {
                rule: {
                  ...(below ? { placement: "below" as const } : {}),
                  textWidthMm: mm(number(css.width)) * zoom,
                  gapMm: mm(number(below ? rowCss.rowGap : rowCss.columnGap)) * zoom,
                  heightMm: mm(number(ruleCss.height)) * zoom,
                  color: rgb(ruleCss.backgroundColor),
                  opacity: Number(ruleCss.opacity) * sidebarPaint(ruleCss.backgroundColor).alpha,
                },
              }
            : {}),
        };
      }
    }
    const dates = new Map<string, CvDateAdvance | undefined>();
    for (const field of host.querySelectorAll<HTMLElement>("[data-cv-page] [data-cv-rail][data-cv-date][data-dossier-field-id]")) {
      const id = field.dataset.dossierFieldId!;
      dates.set(id, dates.has(id) ? undefined : measureSingleLineCvDate(field, canvas));
    }
    const measurement = host.querySelector<HTMLElement>("[data-cv-measure-page]")!;
    for (const entry of [
      ...measurement.querySelectorAll<HTMLElement>("[data-cv-entry]"),
      ...host.querySelectorAll<HTMLElement>("[data-cv-page] [data-cv-sidebar] [data-cv-entry]"),
    ]) {
      if (entry.hasAttribute("data-dossier-field-id")) continue;
      const first = entry.querySelector<HTMLElement>("[data-dossier-field-id]");
      const id = first?.dataset.dossierFieldId?.replace(/\.[^.]+$/, "");
      if (!id?.startsWith("cv.entry.") || result.entries[id]) continue;
      const css = getComputedStyle(entry),
        zoom = cvDocumentZoom(entry);
      const date = entry.querySelector<HTMLElement>("[data-cv-rail][data-cv-date]");
      const advance = dates.get(id + ".date");
      result.entries[id] = {
        afterMm: mm(number(css.marginBottom)) * zoom,
        ...(date
          ? {
              dateRail: {
                widthMm: mm(number(getComputedStyle(date).width)) * zoom,
                gapMm: mm(number(css.columnGap)) * zoom,
                ...(advance ? { advance } : {}),
              },
            }
          : {}),
      };
    }
    const header = measurement.querySelector<HTMLElement>("[data-cv-header]");
    if (header)
      result.headerAfterMm =
        mm(number(getComputedStyle(header).marginBottom)) * cvDocumentZoom(header);
    const references = measurement.querySelector<HTMLElement>("[data-cv-reference-grid]");
    if (references)
      result.referenceGapMm =
        mm(number(getComputedStyle(references).columnGap)) * cvDocumentZoom(references);
    const pages = host.querySelectorAll<HTMLElement>("[data-cv-page]");
    const firstPage = pages[0];
    const automaticPhoto = firstPage?.querySelector<HTMLElement>(
      "[data-cv-sidebar-content] > [data-cv-photo]:not([data-cv-photo-free])",
    );
    if (automaticPhoto) {
      const sheet = firstPage.getBoundingClientRect();
      const photo = automaticPhoto.getBoundingClientRect();
      const next = automaticPhoto.nextElementSibling?.getBoundingClientRect();
      if (sheet.width > 0 && sheet.height > 0 && photo.width > 0 && photo.height > 0) {
        const mmX = 210 / sheet.width;
        const mmY = 297 / sheet.height;
        result.automaticSidePhoto = {
          xMm: (photo.left - sheet.left) * mmX,
          yMm: (photo.top - sheet.top) * mmY,
          widthMm: photo.width * mmX,
          heightMm: photo.height * mmY,
          ...(next && next.height > 0 ? { nextTextTopMm: (next.top - sheet.top) * mmY } : {}),
        };
      }
    }
    if (
      pages.length === 1 && !captureOpening &&
      ["terracotta", "studio3"].includes(source.cv.design.template)
    ) {
      const sheet = pages[0];
      const frame = sheet.getBoundingClientRect();
      const rect = (node: Element) => {
        const b = node.getBoundingClientRect();
        return {xMm: (b.left - frame.left) * 210/frame.width,
          yMm: (b.top - frame.top) * 297/frame.height,
          widthMm: b.width * 210/frame.width, heightMm: b.height * 297/frame.height};
      };
      const rail = sheet.querySelector<HTMLElement>("[data-cv-sidebar]");
      const side = rail?.querySelector<HTMLElement>("[data-cv-sidebar-content]");
      const main = sheet.querySelector<HTMLElement>("[data-cv-main]");
      const head = main?.querySelector<HTMLElement>("[data-cv-header]");
      const name = head?.querySelector("[data-cv-subtitle]") ?? head?.querySelector("[data-cv-name]");
      const surface = sheet.querySelector<HTMLElement>("[data-cv-surface]");
      if (frame.width > 0 && frame.height > 0 && rail && side && main && head && name && surface) {
        const rr = rect(rail), sr = rect(side), mr = rect(main), hr = rect(head), nr = rect(name);
        const info = source.settings.sidebarSide === "right" ? "right" : "left";
        const photo = side.querySelector<HTMLElement>(":scope > [data-cv-photo]");
        const bottom = (n: number) => Math.max(0, 297 - n);
        const positive = (n: number) => Math.max(0, n);
        const edge = (n: number) => Math.abs(n) < .06 ? 0 : n;
        result.physical = {
          geometry: {
            side: info,
            rail: {leftMm: edge(rr.xMm), topMm: positive(rr.yMm), widthMm: rr.widthMm,
              bottomMm: bottom(rr.yMm + rr.heightMm), insetMm: 0,
              padding: {left:positive(sr.xMm-rr.xMm),
                right:positive(rr.xMm+rr.widthMm-sr.xMm-sr.widthMm),
                top:positive(sr.yMm-rr.yMm), bottom: 0}},
            sideText: {leftMm: sr.xMm, widthMm: sr.widthMm, topMm: sr.yMm},
            mainText: {leftMm: mr.xMm, widthMm: mr.widthMm, topMm: Math.max(mr.yMm,hr.yMm),
              bottomMm: bottom(mr.yMm+mr.heightMm)},
          },
          headerReserveMm: positive(hr.yMm+hr.heightMm-nr.yMm-nr.heightMm),
          ...(photo && photo.getBoundingClientRect().height ? {sidePhoto: rect(photo)} : {}),
          ...sidebarDecorations(sheet, rect),
          transparentRail: sidebarPaint(getComputedStyle(rail).backgroundColor).alpha === 0,
          plane: rect(surface),
        };
      }
    }
    if (captureOpening) {
      const page = pages[0];
      const main = page?.querySelector("[data-cv-main]")?.getBoundingClientRect();
      const header = page?.querySelector("[data-cv-main] [data-cv-header]");
      const end =
        header?.querySelector("[data-cv-subtitle]") ?? header?.querySelector("[data-cv-name]");
      if (!main || !header || !end)
        throw Error("DOCX Next Sidebar-Kopf konnte nicht gemessen werden.");
      const box = header.getBoundingClientRect();
      const sidebarPhoto = page.querySelector<HTMLElement>(
        "[data-cv-sidebar-content] > [data-cv-photo]",
      );
      const sheet = page.getBoundingClientRect();
      const sidebar = page.querySelector("[data-cv-sidebar-content]")?.getBoundingClientRect();
      result.opening = {
        headerInsetMm: mm(Math.max(0, box.top - main.top)),
        headerReserveMm: mm(Math.max(0, box.bottom - end.getBoundingClientRect().bottom)),
        ...(sidebar
          ? { sidebarText: { leftMm: mm(sidebar.left - sheet.left), widthMm: mm(sidebar.width) } }
          : {}),
      };
      if (sidebarPhoto) {
        const photo = sidebarPhoto.getBoundingClientRect();
        result.opening.photo = {
          xMm: mm(photo.left - sheet.left),
          yMm: mm(photo.top - sheet.top),
          widthMm: mm(photo.width),
          gapAfterMm:
            mm(number(getComputedStyle(sidebarPhoto).marginBottom)) * cvDocumentZoom(sidebarPhoto),
        };
      }
    }
    if (captureTwoPages && pages.length !== 2)
      throw new DocxDownloadError(CV_TWO_PAGE_EXPORT_ERROR);
    if (captureTwoPages || (!captureOpening && pages.length > 2)) {
      const membership: NonNullable<CvSidebarTextMetrics["fieldPages"]> = Object.create(null);
      const fieldStarts: Record<string, number> = Object.create(null);
      pages.forEach((page, index) => {
        const number = index === 0 ? 1 : 2;
        for (const field of page.querySelectorAll<HTMLElement>(
          "[data-cv-name], [data-dossier-field-id]",
        )) {
          if (!field.closest("[data-cv-main], [data-cv-sidebar]") || !field.textContent?.trim())
            continue;
          const id = field.hasAttribute("data-cv-name")
            ? "cv.person.name"
            : field.dataset.dossierFieldId!;
          if (captureTwoPages) {
            const previous = membership[id];
            membership[id] = previous === undefined || previous === number ? number : "ambiguous";
          } else fieldStarts[id] ??= index + 1;
        }
      });
      if (captureTwoPages) result.fieldPages = membership;
      else result.longFlow = { pageCount: pages.length, fieldStarts };
    }
    for (const [index, repeat] of ["first", "continuation"].entries()) {
      const page = pages[Math.min(index, pages.length - 1)];
      const rail = page?.querySelector<HTMLElement>("[data-cv-sidebar]");
      const plane = page?.querySelector<HTMLElement>("[data-cv-surface]");
      if (!rail || !plane) throw Error("DOCX Next: Sidebar-Flächen fehlen.");
      let insetRailPaint: CvSidebarTextMetrics["surfaces"]["first"]["insetRailPaint"];
      if (import.meta.env.VITE_CV_FLOW_INSET_RAIL_PAINT_LAB === "1" &&
          !result.physical && pages.length <= 2) {
        const frame = page.getBoundingClientRect(), box = rail.getBoundingClientRect();
        if (frame.width > 0 && frame.height > 0) {
          const xMm = (box.left - frame.left) * 210 / frame.width;
          const yMm = (box.top - frame.top) * 297 / frame.height;
          const widthMm = box.width * 210 / frame.width;
          const heightMm = box.height * 297 / frame.height;
          // Zero-to-edge full height surfaces keep their established geometry.
          // Only project a distinct inset, opaque decoration on the real sheet.
          if ([xMm,yMm,widthMm,heightMm].every(Number.isFinite) &&
              xMm >= 0 && xMm + widthMm <= 210.1 && widthMm >= 40 && widthMm <= 85 &&
              yMm >= 8 && yMm <= 90 && heightMm >= 180 &&
              yMm + heightMm > 275 && yMm + heightMm <= 291 &&
              solidSurface(rail).opacity === 1)
            insetRailPaint = { xMm, yMm, widthMm, heightMm };
        }
      }
      result.surfaces[repeat as "first" | "continuation"] = {
        ...(insetRailPaint ? { insetRailPaint } : {}),
        sidebarColor: sidebarColor(rail, result.physical?.transparentRail),
        readingPlane: solidSurface(plane),
      };
    }
    for (const zone of ["header", "footer"] as const) {
      const el = host.querySelector<HTMLElement>(
        zone === "header"
          ? contactHeaders
            ? "[data-cv-page] [data-dossier-contact-header-background]"
            : "[data-cv-page] [data-dossier-compact-header]"
          : "[data-cv-page] [data-dossier-footer='compact']",
      );
      if (!el) throw Error("DOCX Next: Kompakte Sidebar-Zone fehlt.");
      const css = getComputedStyle(el);
      const borderMm = mm(number(zone === "header" ? css.borderBottomWidth : css.borderTopWidth));
      if (
        css.display === "none" || css.visibility === "hidden" || css.opacity === "0" ||
        (result.physical && sidebarPaint(css.backgroundColor).alpha === 0) ||
        (css.backgroundColor === "rgba(0, 0, 0, 0)" &&
          css.backgroundImage === "none" &&
          borderMm === 0)
      ) {
        result.compactChrome[zone] = {
          heightMm: 0,
          color: "FFFFFF",
          borderMm: 0,
          borderColor: "FFFFFF",
        };
        continue;
      }
      result.compactChrome[zone] = {
        heightMm: mm(number(css.height)),
        color: rgb(css.backgroundColor),
        borderMm,
        borderColor: rgb(zone === "header" ? css.borderBottomColor : css.borderTopColor),
      };
      if (zone === "header" && captureTwoPages && !contactHeaders && String(source.cv.design.template) === "cove" &&
        import.meta.env.VITE_CV_TWO_SIDEBAR_AURORA_COVE_PILOT === "1" &&
        import.meta.env.VITE_CV_COVE_SIDEBAR_CHROME_PILOT === "1" &&
        el.closest('[data-dossier-template-chrome="cove"][data-dossier-header-custom-surface="false"]')) {
        const pre = getComputedStyle(el, "::before"), cap = getComputedStyle(el, "::after");
        const baseMm = mm(number(pre.height)), heightMm = mm(number(cap.height));
        const widthMm = mm(number(cap.width)), radiusMm = mm(number(cap.borderBottomLeftRadius));
        const opacity = Number(cap.opacity);
        if (pre.content === '""' && cap.content === '""' && pre.position === "absolute" &&
          cap.position === "absolute" && cap.right === "0px" && cap.top === "0px" &&
          Math.abs(baseMm-8)<0.06 && Math.abs(heightMm-baseMm)<0.05 &&
          Math.abs(widthMm-48)<0.1 && Math.abs(radiusMm-8)<0.06 &&
          opacity > 0 && opacity <= 1 && result.compactChrome.header.borderMm === 0 &&
          sidebarPaint(pre.backgroundColor).alpha === 1 && sidebarPaint(cap.backgroundColor).alpha === 1) {
          result.compactChrome.header.heightMm = baseMm;
          result.compactChrome.header.color = rgb(pre.backgroundColor);
          result.compactCoveCap = { widthMm, heightMm, radiusMm, color: rgb(cap.backgroundColor), opacity };
        }
      }
    }
    if (!result.fields["cv.person.name"]) throw Error("DOCX Next: Sidebar-Schriftwerte fehlen.");
    return result;
  } finally {
    flushSync(() => root.unmount());
    host.remove();
  }
}
