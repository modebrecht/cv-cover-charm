import { applyMeasuredCvPageRhythm, composeMeasuredClassicCvPages } from "./docx-next/cv-classic-page-flow";
import { interiorMetricsKey } from "./docx-next/interior-metrics";
import { coverInlinePrefixMetrics, measuredInlineCoverLines } from "./docx-next/cover-inline-wrap";
import { resolveDossierChromeSnapshot } from "./dossier-resolved-chrome";
import {
  DEFAULT_DOSSIER_CHROME_STATE,
  effectiveDossierHeaderModeForOptions,
} from "./dossier-chrome";
import {
  normalizedCoverLabels,
  coverTextPresentationForDocx,
} from "@/components/cover/presentation";
import { captureCoverAnchorFlow, captureCoverTextMetrics } from "@/components/cover/resolve";
import { cvSectionLayout, cvSectionOrder, type CvData } from "@/components/cv/types";
import { FONT_STACKS, lineText } from "@/components/cover/types";
import { measureLines } from "./text-fit";
import { downloadBlob, safeFileName } from "./download";
import {
  assertAppDocxNextSource,
  classicCvPhotoPosition,
  captureSavedAppDocxNextSource,
  DocxDownloadError,
  hasExplicitSecondCvPage,
  isBriefStandaloneCv,
  isSerioesStandaloneCv,
  isSerioesDossier,
  isBriefDossier,
  reviewedAppSourceLetter,
  reviewedAppClassicCv,
  type AppDocxNextOptions,
} from "./docx-next/app-source";
import { prepareBriefFontProfile } from "./docx-next/brief-fonts.browser";
import {
  captureCoverBadgeAdvances,
  captureCoverHeaderRailAdvances,
  captureUnwrappedCoverInkWidths,
} from "./docx-next/cover-badges.browser";
import {
  captureClassicCvAutoPhotoWidth,
  captureClassicCvMasonryColumns,
  captureClassicCvPageFlow,
  captureClassicCvBody,
  capturePlainClassicTextMetrics,
  captureClassicDatedEntryGaps,
  captureClassicEntryAdvances,
  captureDefaultCvRubricDisplay,
  captureCvPersonalHeaderMetrics,
} from "./docx-next-cv-personal-metrics.browser";
import { captureCvSidebarTextMetrics } from "./docx-next-sidebar-metrics.browser";
import { captureInteriorTextMetrics } from "./docx-next-interior-metrics.browser";
import { authoredCoverMeasurementBlocks } from "./docx-next/cover-authored";
import { hasReviewedDefaultOnlyStraightRubrics, registeredAppCoverProfile } from "./docx-next/templates";
import { buildDossierDocModel } from "./docx-next/build-model";
import { renderDossierDocx } from "./docx-next/renderer";
import { walkBlocks, type DossierDocModel, type DocumentPart } from "./docx-next/model";
import type { DossierAppSnapshot } from "./docx-next/source";
import type { CoverTextMetrics } from "@/components/cover/text-metrics";
import type { CvSidebarTextMetrics } from "./docx-next/cv-sidebar-text-metrics";
import { composeLongCvSidebar } from "./docx-next/cv-sidebar-continuation";
import type {
  ClassicCvBodyMetrics,
  CvPersonalHeaderMetrics,
  InteriorTextMetrics,
} from "./docx-next/interior-metrics";

/** Standard full-width CV profiles where native row separators were checked. */
const COMPACT_CV_TABLE_BOUNDARIES = new Set([
  "aurora", "cove", "diagonal", "edge", "forestFlow", "gallery", "horizon", "ledger",
  "modern", "monoLuxe", "orbit", "prism", "ribbon", "studio", "sunrise", "verlauf2",
  "edel", "freundlich", "human", "klassisch", "pastell", "serioes", "welle",
  "verlauf3", "violetPulse", "warm2", "warm3",
]);

export function buildAppDocxNextModel(
  source: DossierAppSnapshot,
  measured: {
    cover?: CoverTextMetrics;
    sidebar?: CvSidebarTextMetrics;
    interior?: InteriorTextMetrics;
    personal?: CvPersonalHeaderMetrics;
    classicAutoPhotoWidth?: number;
    classicCvBody?: ClassicCvBodyMetrics;
  },
  part?: DocumentPart["id"],
  options?: AppDocxNextOptions,
): DossierDocModel {
  const includeCover = !part || part === "cover",
    includeLetter = !part || part === "letter",
    includeCv = !part || part === "cv";
  assertAppDocxNextSource(source, part);
  const briefDossier = isBriefDossier(source, part);
  const serioesDossier = isSerioesDossier(source, part);
  const briefLetter =
    briefDossier || (part === "letter" && source.letter.design.template === "brief");
  const serioesLetter =
    serioesDossier || (part === "letter" && source.letter.design.template === "serioes");
  const briefCv = briefDossier || isBriefStandaloneCv(source, part);
  const serioesCv = serioesDossier || isSerioesStandaloneCv(source, part);
  const profileLetter = reviewedAppSourceLetter(source, part);
  const profileCv = reviewedAppClassicCv(source, part);
  const classicCv = includeCv && source.settings.cvLayout === "classic";
  const sidebarCv = includeCv && !classicCv;
  const twoPageCv = sidebarCv && hasExplicitSecondCvPage(source.cv);
  if (includeCover && !measured.cover)
    throw new Error("DOCX Next: Titelblatt-Schriftmesswerte fehlen.");
  if (sidebarCv && !measured.sidebar) throw new Error("DOCX Next: CV-Schriftmesswerte fehlen.");
  if (classicCv && !briefCv && !serioesCv && !profileCv && !measured.interior?.cvMasonryColumns)
    throw new Error("DOCX Next: Gemessene Masonry-Spalten fehlen.");
  if (
    (includeLetter || includeCv) &&
    !briefLetter &&
    !serioesLetter &&
    !profileLetter &&
    !briefCv &&
    !serioesCv &&
    !profileCv &&
    !measured.interior
  )
    throw new Error("DOCX Next: Header-Schriftmesswerte fehlen.");
  const chrome =
    includeLetter || includeCv
      ? resolveDossierChromeSnapshot(source, source.settings.chrome ?? DEFAULT_DOSSIER_CHROME_STATE)
      : undefined;
  const compactChrome = chrome?.[includeLetter ? "letter" : "cv"].options.headerMode === "compact";
  const model = buildDossierDocModel(source, {
    ...(part ? { exportPart: part } : {}),
    coverComposition: "authored-frames",
    ...(includeCover
      ? {
          coverTextMetrics: measured.cover,
          ...(source.cover.template === "modern" ||
          registeredAppCoverProfile(source.cover.template)?.bodyBadge
            ? { coverBadgePlacement: "body" as const }
            : {}),
        }
      : {}),
    ...(sidebarCv
      ? {
          cvSidebarComposition: "shared-body-stories",
          cvSidebarTextMetrics: measured.sidebar,
          cvPhotoComposition: "ordinary-picture",
          ...(twoPageCv ? { cvTwoPage: true } : {}),
        }
      : {}),
    ...(classicCv
      ? {
          cvContentComposition: "reading-rows",
          // A text-free compact stripe already lives at the paper edge in
          // PDF. Its Word footer story must not reserve a second text zone.
          ...(measured.interior?.cvPageFlow &&
            (source.cv.design.template === "modern" || measured.interior.cvPageFlow.tightPages?.length)
            ? { cvFooterComposition: "painted-compact" as const }
            : {}),
          ...(COMPACT_CV_TABLE_BOUNDARIES.has(source.cv.design.template) &&
             cvSectionOrder(source.cv.data).every((key) => {
               const layout = cvSectionLayout(source.cv.data, key);
               return layout.width === "full" && layout.positioning === "flow" && layout.packing === "rows";
             })
            ? { compactCvReadingBoundaries: true as const }
            : {}),
          ...(briefCv ? { cvReadingRhythm: "brief-preview" as const } : {}),
          ...(serioesCv || profileCv
            ? {
                cvReadingRhythm: profileCv
                  ? ("template-app-classic" as const)
                  : ("serioes-regular" as const),
                cvAutoPhotoWidthMm: measured.classicAutoPhotoWidth,
                cvClassicBodyMetrics: measured.classicCvBody,
              }
            : {}),
          ...(source.cv.design.template === "modern" && measured.classicCvBody
            ? { cvClassicBodyMetrics: measured.classicCvBody }
            : {}),
          ...(source.cv.design.template === "modern" &&
          measured.classicAutoPhotoWidth !== undefined
            ? { cvAutoPhotoWidthMm: measured.classicAutoPhotoWidth }
            : {}),
          cvContactComposition: "compact-grid",
          ...(measured.personal ? { cvPersonalHeaderMetrics: measured.personal } : {}),
        }
      : {}),
    ...(includeLetter || includeCv ? { interiorTextMetrics: measured.interior } : {}),
    ...(compactChrome && (!sidebarCv || source.cv.design.template === "modern")
      ? { compactChromeComposition: "source-bands" }
      : {}),
    chromeFirstPageIdentity: "distinct-stories",
    ...(includeLetter
      ? {
          calibrateCompactLetterBody: true,
          letterFlowComposition: briefDossier
            ? "brief-dossier-source-lines"
            : briefLetter
              ? "brief-source-lines"
              : serioesDossier
                ? "serioes-dossier-source-lines"
                : serioesLetter
                  ? "serioes-source-lines"
                  : profileLetter
                    ? "template-app-source-lines"
                    : part
                      ? "source-lines"
                      : "source-lines-with-recipient-guard",
        }
      : {}),
  });
  if (includeCv && measured.interior?.cvPageFlow) {
    if (twoPageCv) applyMeasuredCvPageRhythm(model.cv, measured.interior.cvPageFlow);
    else composeMeasuredClassicCvPages(model.cv, measured.interior.cvPageFlow);
  }
  if (briefCv && classicCv && source.cv.data.person.foto && classicCvPhotoPosition(source) === "right") {
    const photo = model.cv.blocks.find((block) => block.id === "cv.person.photo");
    const width = measured.classicAutoPhotoWidth;
    if (photo?.kind !== "image" || !width || !Number.isFinite(width) || width < 15 || width > 60)
      throw Error("DOCX Next: Gemessene Brief-Fotobreite fehlt.");
    photo.widthMm = width;
  }
  if (chrome && sidebarCv && measured.sidebar?.longFlow && !twoPageCv) {
    const composed = composeLongCvSidebar(model.cv, measured.sidebar.longFlow);
    if (
      !composed &&
      measured.sidebar.contactHeaders &&
      effectiveDossierHeaderModeForOptions(chrome.cv.options, 1) !== "contact"
    )
      throw new DocxDownloadError(
        "Dieser Lebenslauf kann mit der gewählten Folgekopfzeile derzeit nicht zuverlässig als Word-Datei exportiert werden. Bitte verwende den PDF-Download.",
      );
  }
  // The accepted compact bands are ordinary body-owned drawings. Keep the
  // header-owned bands in the two-page CV composition and the development fallback.
  if (compactChrome && !options?.devCompactChromeInHeader) {
    if (includeLetter && !profileLetter?.senderMasthead && !profileLetter?.chrome?.geometryOnly)
      model.letter.firstPageChromePaintOwner = "body";
    if (sidebarCv && !twoPageCv && source.cv.design.template === "modern")
      model.cv.firstPageChromePaintOwner = "body";
  }
  // The renderer's diagnostic switch also covers unrelated experiments. This
  // application entry admits exactly the composition above, never all issues.
  if (
    (includeLetter
      ? model.issues.length !== 1 || model.issues[0].code !== "letter-source-flow-unaccepted"
      : model.issues.length !== 0) ||
    model.floatingTableTextFlow !== undefined ||
    [model.cover, model.letter, model.cv].some((part) =>
      walkBlocks(part.blocks).some(
        (block) =>
          block.kind === "parallel-flow" ||
          (block.kind === "table" &&
            block.position !== undefined &&
            !(part.id === "cv" && block.id === "cv.positioned.references" &&
              measured.interior?.cvPageFlow?.freeReference)) ||
          (block.kind === "image" &&
            block.nativeOwner !== undefined &&
            (part.id !== "cv" ||
              block.id !== "cv.person.photo" ||
              block.nativeOwner !== "page-picture")),
      ),
    )
  )
    throw Error("DOCX Next: Dieser Entwurf enthält noch nicht unterstützte Layout-Einstellungen.");
  return model;
}

/** Fresh saved inputs and actual browser measurements; no fixture or frozen asset replay. */
export async function createSavedDossierDocxNext(
  part?: DocumentPart["id"],
  options?: AppDocxNextOptions,
) {
  const source = captureSavedAppDocxNextSource(part);
  const key = JSON.stringify(source);
  const unchanged = () => {
    if (JSON.stringify(captureSavedAppDocxNextSource(part)) !== key)
      throw new DocxDownloadError(
        "Der Entwurf wurde während des Exports geändert. Bitte erneut herunterladen.",
      );
  };
  return createAppWordFromSnapshot(source, unchanged, part, options);
}

async function createAppWordFromSnapshot(
  source: DossierAppSnapshot,
  unchanged: () => void,
  part?: DocumentPart["id"],
  options?: AppDocxNextOptions,
) {
  // Review status selects the measured composition; it no longer determines
  // whether a complete draft can be downloaded as editable Word.
  try {
    assertAppDocxNextSource(source, part);
    return await createDossierDocxNextFromSnapshot(source, unchanged, part, options);
  } catch {
    unchanged();
    const render = async (input: DossierAppSnapshot) => {
      const model = buildAdaptiveAppDocxModel(input, part);
      const blob = await renderDossierDocx(model, {
        part,
        wordTextFont: "Trebuchet MS",
        allowUnacceptedModelIssues: true,
      });
      unchanged();
      return { blob, source, model };
    };
    try {
      return await render(source);
    } catch (error) {
      if ((part && part !== "cv") || source.settings.cvLayout !== "sidebar") throw error;
      unchanged();
      // Word cannot place an explicit page break in the middle of a flowing
      // Sidebar table. Keep all content and page assignments, but use the
      // template's editable full-width CV layout in the export only.
      const portable = structuredClone(source);
      portable.settings.cvLayout = "classic";
      if (portable.settings.flowPageTops) delete portable.settings.flowPageTops.cv;
      return render(portable);
    }
  }
}

/** A native reading-flow composition for drafts outside the measured profiles.
 * For mixed dossiers build each document with its own template and join the
 * native sections, not a raster screenshot or a replacement default template. */
export function buildAdaptiveAppDocxModel(
  source: DossierAppSnapshot,
  part?: DocumentPart["id"],
): DossierDocModel {
  if (part) return buildDossierDocModel(source, { exportPart: part });
  const cover = buildDossierDocModel(source, { exportPart: "cover" });
  const letter = buildDossierDocModel(source, { exportPart: "letter" });
  const cv = buildDossierDocModel(source, { exportPart: "cv" });
  // Keep the cover's document metadata, but make the assembled model a dossier.
  const { exportPart: _coverOnly, ...model } = cover;
  return {
    ...model,
    metadata: { ...model.metadata, title: source.cover.data.meta.title || "Bewerbungsdossier" },
    letter: letter.letter,
    cv: cv.cv,
    fonts: {
      ...model.fonts,
      selections: [...new Map(
        [cover, letter, cv].flatMap((entry) =>
          entry.fonts.selections.map((selection) => [selection.requested, selection] as const),
        ),
      ).values()],
    },
    issues: [...cover.issues, ...letter.issues, ...cv.issues],
  };
}

/** Quick eligibility plus the real Word pipeline, on a detached candidate.
 * Never write the trial or trigger a file download. Also keep the complete
 * dossier export working whenever it was offered before the change. */
export async function verifyCvAutoMasonryDocx(sectionLayouts: CvData["sectionLayouts"]) {
  try {
    const cv = captureSavedAppDocxNextSource("cv");
    let dossier: DossierAppSnapshot | null;
    try {
      dossier = captureSavedAppDocxNextSource();
    } catch {
      dossier = null;
    }
    const verify = async (saved: DossierAppSnapshot, part?: "cv") => {
      const original = JSON.stringify(saved);
      const candidate = {
        ...saved,
        cv: { ...saved.cv, data: { ...saved.cv.data, sectionLayouts } },
      };
      const unchanged = () => {
        if (JSON.stringify(captureSavedAppDocxNextSource(part)) !== original)
          throw new Error("The draft changed during the page fit.");
      };
      await createAppWordFromSnapshot(candidate, unchanged, part);
    };
    await verify(cv, "cv");
    if (dossier) await verify(dossier);
    return true;
  } catch {
    return false;
  }
}

async function createDossierDocxNextFromSnapshot(
  source: DossierAppSnapshot,
  unchanged: () => void,
  part?: DocumentPart["id"],
  options?: AppDocxNextOptions,
) {
  const includeCover = !part || part === "cover",
    includeLetter = !part || part === "letter",
    includeCv = !part || part === "cv";
  const briefDossier = isBriefDossier(source, part);
  const serioesDossier = isSerioesDossier(source, part);
  const briefLetter =
    briefDossier || (part === "letter" && source.letter.design.template === "brief");
  const serioesLetter =
    serioesDossier || (part === "letter" && source.letter.design.template === "serioes");
  const briefCv = briefDossier || isBriefStandaloneCv(source, part);
  const serioesCv = serioesDossier || isSerioesStandaloneCv(source, part);
  const profileLetter = reviewedAppSourceLetter(source, part);
  const profileCv = reviewedAppClassicCv(source, part);
  const classicCv = includeCv && source.settings.cvLayout === "classic";
  const sidebarCv = includeCv && !classicCv;
  const twoPageCv = sidebarCv && hasExplicitSecondCvPage(source.cv);
  const blocks = includeCover
    ? normalizedCoverLabels(source.cover.blocks, source.cover.data.labelKontakt)
    : [];
  const visibleBlocks = blocks
    .filter(
      (b) =>
        !b.style.hidden &&
        (!["empfaenger", "anTitel"].includes(b.id) ||
          source.cover.data.showBetriebOnCover !== false) &&
        (!["beilagen", "beilagenTitel"].includes(b.id) ||
          source.cover.data.showBeilagenOnCover !== false),
    );
  const coverProfile = includeCover ? registeredAppCoverProfile(source.cover.template) : undefined;
  const visible = coverProfile?.textTransforms
    ? authoredCoverMeasurementBlocks(visibleBlocks, source.cover)
    : visibleBlocks.map((b) => ({
        ...b,
        style: coverTextPresentationForDocx(b, source.cover.template, source.cover.colors).style,
      }));
  const measuredCoverBlocks = !includeCover ? [] : visible.flatMap((b) => {
    if (b.kind === "text") return [b];
    if (b.kind !== "photo" || source.cover.data.foto) return [];
    return [{ ...b, lines: [[source.cover.data.vorname, source.cover.data.nachname]
      .map((name) => name?.[0]).filter(Boolean).join("").toUpperCase()] }];
  });
  const coverFontKey = includeCover && source.cover.template === "brief" &&
    measuredCoverBlocks.some((block) => block.style.font === "freundlich" && block.lines.some((line) => lineText(line).trim()))
      ? "freundlich" : coverProfile?.font;
  const cvFontKey = briefCv && source.cv.design.font === "freundlich" ? "freundlich" : profileCv?.font;
  const letterFontKey = briefLetter && source.letter.design.font === "freundlich" ? "freundlich" : profileLetter?.font;
  const measuredFontKey = includeCover ? (coverFontKey ?? "sans") : (letterFontKey ?? cvFontKey);

  const fonts = await prepareBriefFontProfile(
    measuredCoverBlocks,
    includeCover &&
      (["serioes", "human"].includes(source.cover.template) || coverProfile?.inlineTitle)
      ? [400, 500, 600, 650, 700, 800]
      : [400, 600, 650, 700, 800],
    {
      allowItalic: includeCover && (source.cover.template === "human" || coverFontKey === "times"),
      fontKey: measuredFontKey,
      allowInlineTitle: coverProfile?.inlineTitle,
    },
  );
  try {
    let briefCvMetricsProfile = fonts.profile;
    if (briefCv && (cvFontKey ?? "sans") !== (measuredFontKey ?? "sans")) {
      const cvFonts = await prepareBriefFontProfile([], undefined, { fontKey: cvFontKey });
      try {
        cvFonts.verify();
        briefCvMetricsProfile = cvFonts.profile;
      } finally {
        cvFonts.dispose();
      }
    }
    unchanged();
    fonts.verify();
    if (includeLetter && profileLetter?.senderMasthead) {
      const { absenderName, absenderAdresse, absenderPlzOrt, absenderTelefon, absenderEmail } =
        source.letter.data;
      const widths = [
        absenderName,
        absenderAdresse,
        absenderPlzOrt,
        absenderTelefon,
        absenderEmail,
      ];
      for (const [index, text] of widths.entries()) {
        if (!text.trim()) continue;
        if (
          measureLines({
            text,
            widthPx: ((profileLetter.senderMasthead.widthMm - 2) * 96) / 25.4,
            fontFamily: FONT_STACKS.sans,
            sizePt: index === 0 ? 11 : 9.3,
            weight: index === 0 ? 700 : 400,
            tracking: 0,
            uppercase: false,
            italic: false,
          }) !== 1
        )
          throw new DocxDownloadError(
            "Der Absender braucht im Kopfstreifen pro Angabe höchstens eine Zeile.",
          );
      }
    }
    const cover = includeCover
      ? captureCoverTextMetrics(
          authoredCoverMeasurementBlocks(blocks, source.cover),
          source.cover.fontScale,
          fonts.profile,
        )
      : undefined;
    if (cover) {
      if (coverProfile?.previewAnchorFlow)
        cover.anchorFlow = captureCoverAnchorFlow(blocks, source.cover.fontScale);
      captureCoverBadgeAdvances(blocks, source.cover.template, source.cover.colors, cover);
      captureCoverHeaderRailAdvances(blocks, source.cover.template, cover);
      const measureEffectiveInk = coverProfile?.stackedBackdrop ||
        coverProfile?.tonedTextBackdrop || coverProfile?.splitTextBackdrop || coverProfile?.gradientTextBackdrop;
      if (source.cover.template === "human" || measureEffectiveInk) {
        const inkBlocks = measureEffectiveInk
          ? blocks.map((block) => {
              const presentation = coverTextPresentationForDocx(
                block,
                source.cover.template,
                source.cover.colors,
              );
              return {
                ...block,
                style: {
                  ...presentation.style,
                  opacity: presentation.style.opacity * presentation.paintOpacity,
                },
              };
            })
          : blocks;
        captureUnwrappedCoverInkWidths(inkBlocks, cover, coverProfile?.splitTextBackdrop?.field);
      }
    }
    for (const block of (cover ? visible : []).filter(
      (b) => b.kind === "text" && b.lines.some((l) => lineText(l).trim()),
    )) {
      const measured = cover!.blocks[block.id];
      const sizePt = Math.round(measured.sizePt * 2) / 2;
      if (
        coverProfile?.inlineTitle &&
        block.id === "beruf" &&
        block.lines.some((line) => typeof line !== "string")
      ) {
        const canvas = document.createElement("canvas").getContext("2d");
        const maxLines = coverProfile.inlineTitleMaxLines ?? 1;
        const style = coverTextPresentationForDocx(
          block,
          source.cover.template,
          source.cover.colors,
        ).style;
        const prefixFormat = coverProfile.inlineTitlePrefix;
        if (prefixFormat) {
          if (!canvas || block.lines.length !== 2 || block.lines.some((line) => !lineText(line).trim()))
            throw new DocxDownloadError("Der Berufstitel braucht eine eigene Vorzeile und eine Berufszeile.");
          const prefix = coverInlinePrefixMetrics(sizePt, prefixFormat);
          const width = block.style.w - 3;
          const fits = (index: number, pt: number, trackingPt: number, uppercase: boolean) =>
            measuredInlineCoverLines([block.lines[index]], width, (text, weight) => {
              canvas.font = `${style.italic ? "italic " : ""}${(weight ?? style.weight) >= 600 ? 700 : 400} ${(pt * 96) / 72}px ${FONT_STACKS[style.font]}`;
              const value = uppercase ? text.toUpperCase() : text;
              return (canvas.measureText(value).width * 25.4) / 96 +
                (Math.max(0, trackingPt) * value.length * 25.4) / 72;
            }) === 1;
          if (!fits(0, prefix.sizePt, prefix.trackingPt, true) ||
              !fits(1, sizePt, Math.round(style.tracking * sizePt * 20) / 20, style.uppercase))
            throw new DocxDownloadError("Vorzeile oder Berufstitel passt nicht in die vermessene Word-Zeile.");
          // The default resolver uses one base font for all source lines. CSS
          // instead renders the first paragraph with the declared smaller font.
          measured.lines = 2;
          continue;
        }
        if (!canvas || block.lines.length > maxLines || measured.lines > maxLines ||
            (!coverProfile.inlineTitleAllowWrapping && measured.lines !== block.lines.length))
          throw new DocxDownloadError(
            maxLines === 1
              ? "Der Berufstitel darf für dieses Word-Profil nur eine Zeile beanspruchen."
              : "Der Berufstitel überschreitet den geprüften Zeilenrahmen.",
          );
        if (coverProfile.inlineTitleAllowWrapping) {
          const pointTracking = Math.round(style.tracking * measured.sizePt * 20) / 20;
          const advance = (text: string, weight?: number) => {
            canvas.font = `${style.italic ? "italic " : ""}${(weight ?? style.weight) >= 600 ? 700 : 400} ${(sizePt * 96) / 72}px ${FONT_STACKS[style.font]}`;
            const value = style.uppercase ? text.toUpperCase() : text;
            return (canvas.measureText(value).width * 25.4) / 96 +
              (Math.max(0, pointTracking) * value.length * 25.4) / 72;
          };
          if (measuredInlineCoverLines(block.lines, block.style.w, advance) !== measured.lines ||
              measuredInlineCoverLines(block.lines, block.style.w - 3, advance) !== measured.lines)
            throw new DocxDownloadError("Der Umbruch des Berufstitels ist in Word nicht eindeutig vermessen.");
        } else for (const line of block.lines) {
          const runs = typeof line === "string" ? [{ t: line, weight: style.weight }] : line;
          const inkWidth = runs.reduce((sum, run) => {
            canvas.font = `${style.italic ? "italic " : ""}${run.weight ?? style.weight} ${(sizePt * 96) / 72}px ${FONT_STACKS[style.font]}`;
            const value = style.uppercase ? run.t.toUpperCase() : run.t;
            return (
              sum +
              (canvas.measureText(value).width * 25.4) / 96 +
              (Math.max(0, style.tracking) * value.length * sizePt * 25.4) / 72
            );
          }, 0);
          if (!Number.isFinite(inkWidth) || inkWidth > block.style.w - 3)
            throw new DocxDownloadError(
              "Der Berufstitel ist für eine sicher passende Word-Zeile zu breit.",
            );
        }
      }
      const input = {
        text: block.lines.map(lineText).join("\n"),
        widthPx: (block.style.w * 96) / 25.4,
        fontFamily: FONT_STACKS[block.style.font],
        weight: block.style.weight,
        italic: block.style.italic,
        tracking: Math.round(block.style.tracking * measured.sizePt * 20) / 20 / sizePt,
        uppercase: block.style.uppercase,
        sizePt,
      };
      if (measureLines(input) !== measured.lines) {
        // A bounded high-contrast text box can use a slightly smaller Word
        // half-point and fewer lines, but must never grow into its backdrop.
        const floorPt = Math.floor(measured.sizePt * 2) / 2;
        const safe = coverProfile?.containedText?.[block.id]
          ? [floorPt, floorPt - 0.5].map((pt) => ({
              pt,
              lines: pt > 0 ? measureLines({
                ...input,
                sizePt: pt,
                tracking: Math.round(block.style.tracking * pt * 20) / 20 / pt,
              }) : 0,
            })).find(({ lines }) => lines > 0 && lines <= measured.lines)
          : undefined;
        if (!safe)
          throw Error(
            `DOCX Next: Die Word-Schriftgrösse verändert den Umbruch in «${block.id}». Bitte Text oder Breite anpassen.`,
          );
        measured.sizePt = safe.pt;
        measured.lines = safe.lines;
      }
    }
    let interior = briefCv && classicCv
      ? await capturePlainClassicTextMetrics(source, briefCvMetricsProfile)
      : classicCv && profileCv?.measureRubricPaint
        ? await captureInteriorTextMetrics(source, fonts.profile, {
            scope: "cv",
            cvAuthoredRubrics: true,
            ...(classicCv ? { cvMasonry: true } : {}),
          })
        : (includeLetter || includeCv) &&
            !briefLetter &&
            !serioesLetter &&
            !profileLetter &&
            !briefCv &&
            !serioesCv &&
            !profileCv
          ? await captureInteriorTextMetrics(source, fonts.profile, {
              ...(classicCv ? { cvMasonry: true } : { headersOnly: true }),
              ...(part === "cv" || part === "letter" ? { scope: part } : {}),
            })
          : undefined;
    const needsMeasuredColumns =
      classicCv && cvSectionOrder(source.cv.data).some((key) => {
        const layout = cvSectionLayout(source.cv.data, key);
        return layout.width === "half" && layout.packing === "masonry";
      });
    if (needsMeasuredColumns && !interior?.cvMasonryColumns) {
      const columns = await captureClassicCvMasonryColumns(source);
      interior = {
        ...(interior ?? { version: 1, sourceKey: interiorMetricsKey(source), profile: fonts.profile, headers: {} }),
        cvMasonryColumns: columns,
      };
    }
    const classicChrome = source.settings.chrome
      ? resolveDossierChromeSnapshot(source, source.settings.chrome).cv.options
      : undefined;
    const appPlainText =
      classicCv && profileCv?.measureClassicBody &&
      (profileCv.measurePlainClassicFlow || profileCv.measureClassicEntriesOnly) &&
      (!profileCv.measureClassicEntriesDefaultPaletteOnly ||
        (!source.cv.design.paperColor && !Object.keys(source.cv.design.colors).length)) &&
      classicChrome?.headerMode === "compact" &&
      !classicChrome.headerDifferentFirstPage &&
      !source.settings.margins?.cv &&
      (!profileCv.measureClassicEntriesOnly ||
        (!Object.keys(source.settings.fieldStyles ?? {}).some((id) => id.startsWith("cv.")) &&
          !Object.keys(source.cv.elementStyles ?? {}).length)) &&
      (!source.cv.data.person.foto || classicCvPhotoPosition(source) !== "free")
        ? await capturePlainClassicTextMetrics(source, fonts.profile,
            profileCv.measureClassicEntriesOnly ? { entriesOnly: true } : { includeFlowScale: true },
          ).catch(() => undefined)
        : undefined;
    const authoredDatedEntryGaps =
      (profileCv?.measureDefaultDatedEntryGaps || (part === "cv" &&
        ["modern", "brief"].includes(source.cv.design.template))) &&
      classicChrome?.headerMode === "compact" && !classicChrome.headerDifferentFirstPage &&
      !source.settings.margins?.cv &&
      !source.cv.design.paperColor && !Object.keys(source.cv.design.colors).length &&
      (source.cv.design.bodyScale ?? 1) === 1 &&
      !Object.keys(source.settings.fieldStyles ?? {}).some((id) => id.startsWith("cv.")) &&
      !Object.keys(source.cv.elementStyles ?? {}).length &&
      (!source.cv.data.person.foto || classicCvPhotoPosition(source) !== "free")
        ? await captureClassicDatedEntryGaps(source).catch(() => undefined)
        : undefined;
    const reviewedStraightRules =
      (profileCv?.reviewedDefaultStraightRubricRuleLeadMm !== undefined ||
        (serioesCv && classicCv && hasReviewedDefaultOnlyStraightRubrics(source.cv.design.template))) &&
      (!hasReviewedDefaultOnlyStraightRubrics(source.cv.design.template) || source.cv.design.headingRule == null) &&
      classicChrome?.headerMode === "compact" && !classicChrome.headerDifferentFirstPage &&
      !source.settings.margins?.cv &&
      !source.cv.design.paperColor && !Object.keys(source.cv.design.colors).length &&
      (source.cv.design.bodyScale ?? 1) === 1 && (source.cv.design.headingScale ?? 1) === 1 &&
      !Object.keys(source.settings.fieldStyles ?? {}).some((id) => id.startsWith("cv.")) &&
      !Object.keys(source.cv.elementStyles ?? {}).length &&
      (!source.cv.data.person.foto || classicCvPhotoPosition(source) !== "free")
        ? await capturePlainClassicTextMetrics(source, fonts.profile, { rulesOnly: true })
            .catch(() => undefined)
        : undefined;
    const modernPlainText =
      classicCv &&
      source.cv.design.template === "modern" &&
      classicChrome?.headerMode === "compact" &&
      !classicChrome.headerDifferentFirstPage &&
      !source.settings.margins?.cv &&
      (!source.cv.data.person.foto || classicCvPhotoPosition(source) !== "free") &&
      interior?.cvFlowScale !== undefined
        ? await capturePlainClassicTextMetrics(source, fonts.profile)
        : undefined;
    // Plain Modern already has a valid native export. If its optional
    // first-page geometry is unavailable, preserve that established route.
    const modernBody = modernPlainText
      ? await captureClassicCvBody(source).catch(() => undefined)
      : undefined;
    const plainText = modernBody ? modernPlainText : appPlainText;
    if (plainText) {
      const basis = interior ?? plainText;
      // Classic reading rows are scaled once after model construction.
      // Convert these already-physical browser measurements back to row units.
      const scale = basis.cvFlowScale ?? 1;
      interior = {
        ...basis,
        textRoles: {
          ...(interior?.textRoles ?? {}),
          ...Object.fromEntries(
            Object.entries(plainText.textRoles ?? {}).map(([id, value]) => [
              id,
              {
                ...value,
                lineHeightPt: value.lineHeightPt / scale,
                style: {
                  ...value.style,
                  sizePt: value.style.sizePt / scale,
                  trackingPt: (value.style.trackingPt ?? 0) / scale,
                },
              },
            ]),
          ),
        },
        plainCvRules: Object.fromEntries(
          Object.entries(plainText.plainCvRules ?? {}).map(([id, value]) => [
            id,
            {
              ...value,
              widthMm: value.widthMm / scale,
              heightMm: value.heightMm / scale,
              rule: value.rule && {
                ...value.rule,
                gapMm: value.rule.gapMm / scale,
                heightMm: value.rule.heightMm / scale,
              },
            },
          ]),
        ),
      };
    }
    if (authoredDatedEntryGaps && Object.keys(authoredDatedEntryGaps).length) {
      interior = {
        ...(interior ?? { version: 1, sourceKey: interiorMetricsKey(source), profile: fonts.profile, headers: {} }),
        cvDatedEntryGaps: authoredDatedEntryGaps,
      };
    }
    if (reviewedStraightRules?.plainCvRules && Object.keys(reviewedStraightRules.plainCvRules).length) {
      interior = {
        ...(interior ?? { version: 1, sourceKey: interiorMetricsKey(source), profile: fonts.profile, headers: {} }),
        reviewedStraightCvRules: reviewedStraightRules.plainCvRules,
        ...(reviewedStraightRules.reviewedStraightCvRuleInk
          ? { reviewedStraightCvRuleInk: reviewedStraightRules.reviewedStraightCvRuleInk }
          : {}),
      };
    }

    const cvRubricDisplay =
      (profileCv?.reviewedDefaultRubricCasing ||
        (serioesCv && classicCv && hasReviewedDefaultOnlyStraightRubrics(source.cv.design.template))) &&
      classicChrome?.headerMode === "compact" && !classicChrome.headerDifferentFirstPage &&
      !source.settings.margins?.cv && !source.cv.design.paperColor &&
      !Object.keys(source.cv.design.colors).length &&
      (source.cv.design.headingScale ?? 1) === 1 &&
      !Object.keys(source.settings.fieldStyles ?? {}).some((id) => id.startsWith("cv.")) &&
      !Object.keys(source.cv.elementStyles ?? {}).length
        ? await captureDefaultCvRubricDisplay(source).catch(() => undefined)
        : undefined;
    if (cvRubricDisplay && Object.keys(cvRubricDisplay).length) {
      interior = {
        ...(interior ?? { version: 1, sourceKey: interiorMetricsKey(source), profile: fonts.profile, headers: {} }),
        cvRubricDisplay,
      };
    }
    const entryAdvances =
      profileCv?.measureDefaultEntryAdvance && classicChrome?.headerMode === "compact" &&
      !classicChrome.headerDifferentFirstPage && !source.settings.margins?.cv &&
      !source.cv.design.paperColor && !Object.keys(source.cv.design.colors).length &&
      (source.cv.design.bodyScale ?? 1) === 1 &&
      !Object.keys(source.settings.fieldStyles ?? {}).some((id) => id.startsWith("cv.")) &&
      !Object.keys(source.cv.elementStyles ?? {}).length &&
      (!source.cv.data.person.foto || classicCvPhotoPosition(source) !== "free")
        ? await captureClassicEntryAdvances(source).catch(() => undefined)
        : undefined;
    if (entryAdvances && Object.keys(entryAdvances).length) {
      interior = {
        ...(interior ?? { version: 1, sourceKey: interiorMetricsKey(source), profile: fonts.profile, headers: {} }),
        cvEntryAdvances: entryAdvances,
      };
    }
    const standaloneColumn = part === "cv" && sidebarCv && source.cv.design.template === "terracotta";
    const sidebar = sidebarCv
      ? await captureCvSidebarTextMetrics(source, fonts.profile, twoPageCv).catch((error: unknown) => {
          if (!standaloneColumn) throw error;
          return undefined;
        })
      : undefined;
    // Complex Kolumne arrangements keep their earlier native classic export.
    // Only the reviewed single-page geometry opts in to the measured sidebar.
    if (standaloneColumn && !sidebar?.physical) {
      const fallback = { ...source, settings: {
        ...source.settings, cvLayout: "classic" as const,
        flowPageTops: { ...source.settings.flowPageTops, cv: undefined },
      }};
      assertAppDocxNextSource(fallback, part);
      return createDossierDocxNextFromSnapshot(fallback, unchanged, part, options);
    }
    const reviewedPortraitContact =
      (profileCv?.measureClassicContactWithPortrait ||
        (profileCv?.reviewedDefaultPortraitContact && !source.cv.design.paperColor &&
          !Object.keys(source.cv.design.colors).length && (source.cv.design.bodyScale ?? 1) === 1)) &&
      classicChrome?.headerMode === "compact" && !classicChrome.headerDifferentFirstPage &&
      !source.settings.margins?.cv && classicCvPhotoPosition(source) === "left" &&
      !Object.keys(source.settings.fieldStyles ?? {}).some((id) => id.startsWith("cv.")) &&
      !Object.keys(source.cv.elementStyles ?? {}).length;
    const personal = classicCv
      ? (modernBody || reviewedPortraitContact) && source.cv.data.person.foto
        ? await captureCvPersonalHeaderMetrics(source, fonts.profile, {
            allowMeasuredAutoPortrait: true,
          }).catch(() => undefined)
        : await captureCvPersonalHeaderMetrics(source, fonts.profile)
      : undefined;
    const classicAutoPhotoWidth =
      classicCv && source.cv.data.person.foto &&
      ((briefCv && classicCvPhotoPosition(source) === "right") ||
        ((serioesCv || profileCv || (classicCv && source.cv.design.template === "modern")) &&
          classicCvPhotoPosition(source) !== "free"))
        ? await captureClassicCvAutoPhotoWidth(source)
        : undefined;
    if (includeCv) {
      const pageFlow = await captureClassicCvPageFlow(source, twoPageCv);
      if (pageFlow) {
        interior ??= { version: 1, sourceKey: interiorMetricsKey(source), profile: fonts.profile, headers: {} };
        interior.cvPageFlow = pageFlow;
      }
    }
    const classicCvBody = classicCv && profileCv?.measureClassicBody
      ? await captureClassicCvBody(source)
      : modernBody ?? (classicCv && source.cv.design.template === "modern" && interior?.cvPageFlow
        ? await captureClassicCvBody({
          ...source,
          cv: { ...source.cv, design: { ...source.cv.design,
            font: source.settings.cvPreviewFont ?? source.cv.design.font } },
        }).catch(() => undefined)
        : undefined);
    unchanged();
    fonts.verify();
    const model = buildAppDocxNextModel(
      source,
      { cover, interior, sidebar, personal, classicAutoPhotoWidth, classicCvBody },
      part,
      options,
    );
    const blob = await renderDossierDocx(model, {
      part,
      wordTextFont: "Trebuchet MS",
      allowUnacceptedModelIssues: true,
      // A cropped rounded picture saved as a Writer stretch-fill can lose
      // its source pixels and distort on re-open. Word keeps the native picture;
      // Writer uses the bounded original-pixel tile fallback.
      ...(sidebarCv
        ? { cvPhotoCropFallback: true }
        : briefCv
          ? { cvPhotoCropFallback: "brief-classic" as const }
          : serioesCv
            ? { cvPhotoCropFallback: "serioes-classic" as const }
            : profileCv
              ? { cvPhotoCropFallback: "template-app-classic" as const }
              : classicCv
                ? { cvPhotoCropFallback: "modern-classic" as const }
                : {}),
      ...(includeCover ? { appCoverPhotoCropFallback: true } : {}),
      ...(sidebarCv ? { sidebarFreePhotoMarginAnchor: true } : {}),
      onDecorationFailure: () => {
        throw new DocxDownloadError(
          `Ein Gestaltungselement konnte nicht erstellt werden. Bitte versuche den Download erneut.`,
        );
      },
    });
    unchanged();
    fonts.verify();
    return { blob, source, model };
  } finally {
    fonts.dispose();
  }
}

export async function downloadSavedDossierDocxNext(
  part?: DocumentPart["id"],
  options?: AppDocxNextOptions,
) {
  const { blob, source } = await createSavedDossierDocxNext(part, options);
  const person = part === "cv" ? source.cv.data.person : source.cover.data;
  const name =
    part === "letter"
      ? source.letter.data.absenderName ||
        resolveDossierChromeSnapshot(source, source.settings.chrome ?? DEFAULT_DOSSIER_CHROME_STATE)
          .letter.contact.name
      : [person.vorname, person.nachname].filter(Boolean).join(" ");
  const label = part
    ? { cover: "Titelblatt", letter: "Motivationsschreiben", cv: "Lebenslauf" }[part]
    : "Bewerbungsdossier";
  downloadBlob(blob, `${safeFileName(name ? `${label}-${name}` : label)}.docx`);
}
