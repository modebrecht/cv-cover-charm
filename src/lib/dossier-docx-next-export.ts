import { refineMeasuredVerticalAnchor } from "./docx-next/cv-measured-vertical-anchor";
import { alignStockMeasuredContactColumn } from "./docx-next/cv-stock-measured-contact-column";
import { alignPlainBirthContactBaseline, matchBirthContactValueTrack } from "./docx-next/cv-birth-contact-baseline";
import { projectEdgeOpeningContactBalance } from "./docx-next/cv-native-baseline";
import { matchEdgeBirthLabelPitch, projectEdgeFirstPageEmailAdvance } from "./docx-next/cv-edge-email-width";
import { restoreEdelDarkListHandoff } from "./docx-next/cv-edel-dark-list-handoff";
import { projectAuthoredClassicOpening } from "./docx-next/cv-native-baseline";
import { projectAuthoredLongRailWrap } from "./docx-next/cv-authored-long-rail-wrap";
import { projectHorizonRubricLead } from "./docx-next/cv-native-baseline";
import { projectStudioSchoolWrap } from "./docx-next/cv-studio-school-wrap";
import { projectStudioManualBreak } from "./docx-next/cv-studio-manual-break";
import { projectWitnessedPracticeWrap } from "./docx-next/cv-witnessed-practice-wrap";
import { fitMeasuredGradientNearEdgeLine } from "./docx-next/cv-native-baseline";
import { projectMeasuredGradientProseAdvance } from "./docx-next/cv-native-baseline";
import { projectMeasuredPracticeRailPhase } from "./docx-next/cv-native-baseline";
import { projectCitrusContactBlockSpacing, projectMeasuredBirthRowSpacing } from "./docx-next/cv-native-baseline";
import { projectCitrusPracticeReading, projectCitrusDateInk, projectCitrusDenseOpeningSeam } from "./docx-next/cv-native-baseline";
import { projectMeasuredOpeningLocationAdvance, projectMeasuredPracticeTitleHeight } from "./docx-next/cv-native-baseline";
import { projectFixedCvRulePosition } from "./docx-next/cv-fixed-rule-position";
import { projectMeasuredTwoPageEntryTitleHierarchy, stabilizeCompactLedgerRubricPitch, projectCompactLedgerEntryTitleHierarchy, projectMeasuredEdelDarkOpeningProse, projectVerifiedCvMastheadRhythm } from "./docx-next/cv-native-baseline";
import {projectMeasuredMildDatedCompression,projectMeasuredStudioTwoPracticeTitles,projectVerifiedOpeningDomCadence} from "./docx-next/cv-native-baseline";
import { projectMeasuredLedgerTailGaps } from "./docx-next/cv-native-baseline";
import {projectMeasuredHobbyNumbering} from "./docx-next/cv-measured-hobby-numbering";
import { projectMeasuredSchoolDateRail } from "./docx-next/cv-layout-projection";
import { projectCvMeasuredRubricWidth } from "./docx-next/cv-measured-rubric-width";
import { projectWarmLowerSpacing } from "./docx-next/cv-warm-lower-spacing";
import { projectVerlaufBirthPhase } from "./docx-next/cv-verlauf-birth-phase";
import { projectCitrusSectionPhase } from "./docx-next/cv-citrus-section-phase";
import { projectStudioStockContactSpacing } from "./docx-next/cv-studio-contact-spacing";
import {resolveCoverPalette} from "@/components/cover/template-slots";
import {COVER_STORAGE_KEY,LETTER_STORAGE_KEY,readStoredDossierPart} from "./dossier-project";
import {projectTerminalReferenceTrack,rebalanceMeasuredCvPracticeOpening,rebalanceMeasuredTerminalReferences,rebalanceMeasuredSidebarReferences,projectMeasuredSplitStockName,projectMeasuredFinalContactLabel,reconcileNativeReferenceNames,reconcileMeasuredCvLanguageLead} from "./docx-next/cv-native-baseline";
import { usesMeasuredWarmContactHeader } from "@/lib/template-chrome";
import { fitClassicRightPortraitName } from "./docx-next/cv-classic-portrait-name-fit";
import { CITRUS_CV_TEXT_LIFT_MM } from "@/lib/citrus-cv-head";
import { projectBriefSidebarContinuationCadence, projectBriefWrappedSidebarHeading, projectBriefRightSidebarOpeningHeading } from "./docx-next/cv-native-baseline";
import { projectEdgeContinuationText } from "./docx-next/cv-edge-continuation-text";
import { projectGalleryContinuationInk } from "./docx-next/cv-gallery-continuation-ink";
import { projectPairedOpeningPracticeWidth } from "./docx-next/cv-paired-opening-practice-width";
import { projectDenseContinuationRoleFit } from "./docx-next/cv-dense-continuation-role";
import { projectSolarContinuationWidth } from "./docx-next/cv-solar-continuation-width";
import { projectLongPortraitContactGrid } from "./docx-next/cv-long-portrait-contact";
import { projectMeasuredPortraitContactOrigin } from "./docx-next/cv-portrait-contact-origin";
import { projectMeasuredPortraitPracticePitch } from "./docx-next/cv-portrait-practice-pitch";
import { projectMeasuredLeftPortraitPracticePair } from "./docx-next/cv-layout-projection";
import { projectMeasuredStudioPracticePair } from "./docx-next/cv-layout-projection";
import { projectMeasuredTerminalPracticeSeam } from "./docx-next/cv-layout-projection";
import { projectStockFollowupInk } from "./docx-next/cv-native-baseline";
import { projectMeasuredStockOpeningWrap } from "./docx-next/cv-native-baseline";
import { projectRepeatedContinuationRail } from "./docx-next/cv-native-baseline";
import { projectStudioDenseHeadingPocket } from "./docx-next/cv-native-baseline";
import { projectStudioMeasuredContinuationRails } from "./docx-next/cv-native-baseline";
import { projectJointMeasuredTailOptics } from "./docx-next/cv-native-baseline";
import { projectMeasuredStudioContinuationInk, projectStudioContinuationLanguageStart } from "./docx-next/cv-native-baseline";
import { projectSharedContinuationRailPhase } from "./docx-next/cv-native-baseline";
import { projectVerlaufContinuationRailPaint } from "./docx-next/cv-native-baseline";
import { projectTerracottaContinuationRailPaint, projectTerracottaContinuationReadWidth } from "./docx-next/cv-native-baseline";
import { projectStockContinuationRuleCentre } from "./docx-next/cv-native-baseline";
import { projectBlockigOpeningNaturalProse } from "./docx-next/cv-layout-projection";
import { projectWarmTwoIdentityLabelWidths } from "./docx-next/cv-native-baseline";
import { projectMeasuredStockOpeningRuleStarts } from "./docx-next/cv-native-baseline";
import { projectMonoLuxeTwoPageInlineRules } from "./docx-next/cv-native-baseline";
import { projectDiagonalLongNameAdvance } from "./docx-next/cv-diagonal-measured-name";
import { projectJointStockNameWidth, projectPrismPortraitNameInk, projectStockTwoPageNameInk } from "./docx-next/cv-stock-two-page-name-ink";
import { projectEdgeContinuationSignal, projectSolarContinuationSeal } from "./docx-next/compact-chrome";
import { projectContinuationProjectInk } from "./docx-next/cv-continuation-project-ink";
import { projectStudioTwoMeasuredFirstOpening, projectStudioTwoMixedFirstOpening, projectStudioTwoMixedThreeLineOpening, projectStudioTwoUniformOpeningLead } from "./docx-next/cv-native-baseline";
import { projectStudioTwoContinuationProse } from "./docx-next/cv-studio2-continuation-prose";
import { restoreMeasuredContinuationHeadingLead } from "./docx-next/cv-continuation-heading-lead";
import { projectStudioTwoContinuationProjectWrap } from "./docx-next/cv-continuation-project-wrap";
import { projectJointOpeningReadingWidth, projectPlainEdelContinuationRoles, projectMeasuredProjectAdvance, projectPlainContinuationProjectOptics, projectAuroraPracticeTitleInk, projectCitrusOneLinePracticeAdvance, projectCitrusPracticeTitleDrift, projectCitrusOpeningSchoolDescription, projectNeonOpeningSchoolInk, projectDiagonalContinuationRulePaint, projectForestOpeningMetadataAdvance, projectForestContinuationReadingWidth, projectForestPairedRubricRules, projectMeasuredOpeningPracticeLead, projectTwoPageContactSchoolWindow, projectTwoPageContinuationBodyInk, projectTwoPageOpeningPracticeInk, projectNeonContinuationOptics, projectPairedOpeningRoleOptics, projectReconciledOpeningTitleAdvance, projectMeasuredOpeningDescriptionAdvance, projectMeasuredOpeningLetterSpacing, projectEdgeContinuationRulePaint } from "./docx-next/cv-native-baseline";
import { stabilizeMeasuredBriefBirthPitch } from "./docx-next/cv-brief-birth-pitch";
import { projectMeasuredTwoPageOpeningGap } from "./docx-next/cv-native-baseline";
import { alignMeasuredTwoPageOpeningGlyph } from "./docx-next/cv-two-page-opening-glyph";
import { projectCitrusPhysicalContinuation } from "./docx-next/citrus-p2-origin";
import { projectStudioThreeMixedPracticePitch } from "./docx-next/cv-native-baseline";
import { projectCitrusContinuationStart, projectContinuationBodyOrigin, projectMeasuredContinuationTopPhase, projectMeasuredContinuationReadingWidth, projectTwoPageHeroSchoolLead } from "./docx-next/cv-continuation-body-origin";
import { planSparseSchoolDate, planDiagonalSparseNamePitch } from "./docx-next/cv-measured-sparse-school-date";
import { projectMeasuredTwoPageTitleAdvance, projectTwoPagePracticeNativeWidth, projectMeasuredWidePracticeRows, projectEdgeAfterWidePracticeInk, projectSharedMeasuredNearEdgeProse } from "./docx-next/cv-two-page-practice-width";
import { alignTwoPageMonoName, alignTwoPageStockContactTail, projectUniformTwoPageDatedCadence, projectDenseSingleLineOpeningCadence, projectStockIdentityAdvance, restoreTwoPageShortDatedPitch, stabilizeTwoPageDateLabel, stabilizeTwoPageOpeningRubricPitch } from "./docx-next/cv-native-baseline";
import { projectFinalVerlaufThreeRulePhase } from "./docx-next/cv-native-baseline";
import { projectFinalBriefFlatInlineRules } from "./docx-next/cv-native-baseline";
import { projectFinalEdelDarkInlineRails } from "./docx-next/cv-native-baseline";
import { projectFinalBriefInlineRuleFit } from "./docx-next/cv-native-baseline";
import { projectStockOpeningRulePaint } from "./docx-next/cv-native-baseline";
import { projectClassicPairedContactInk } from "./docx-next/cv-native-baseline";
import { projectNeonOpeningContactInk } from "./docx-next/cv-native-baseline";
import { projectMeasuredContinuationListIndent } from "./docx-next/cv-continuation-list-indent";
import { projectLedgerContinuationInk } from "./docx-next/cv-native-baseline";
import { projectMeasuredBriefContactBand } from "./docx-next/cv-native-baseline";
import { projectModernClassicMastheadInk } from "./docx-next/cv-modern-classic-masthead-ink";
import { projectTerracottaReadingGrid } from "./docx-next/cv-terracotta-reading-grid";
import { projectLongClassicStockNameSize } from "./docx-next/cv-reserved-stock-name-optics";
import { projectMeasuredRoleTitleCohort } from "./docx-next/cv-layout-projection";
import { projectStockSinglePracticeInk, projectFirstPagePracticeInkPhase, projectDenseBriefUnderfilledProse, projectReservedWideBriefProse, projectShortBriefMasonryPair } from "./docx-next/cv-layout-projection";
import { projectMeasuredStableRightPortraitBodies } from "./docx-next/cv-layout-projection";
import { projectStockContinuationIdentityAdvance, projectModernSidebarContinuationRulePaint, projectMeasuredModernPracticeAdvance, projectStudioContinuationStrengthAdvance, projectMeasuredNeonContinuationInset, projectSharedMultiPageCvInk, projectAuthoredTwoLinePracticeTitle, projectAuthoredOneLinePracticeFit, projectSharedSingleLineCvBaseline, projectShortCvReadingTrack, projectBriefOpeningRulePaint, projectSerioesContinuationLanguageHandoff, projectBriefContinuationRulePaint, projectStudioContinuationRubricHandoff, projectMeasuredMixedPracticeOpeningPhase, projectMeasuredPracticeRoleCadence } from "./docx-next/cv-native-baseline";
import {projectDatedNeutralInk,projectOpeningLocationInk,projectReferenceRoleInk,projectVerifiedSecondaryInk} from "./docx-next/cv-dated-neutral-ink";
import { projectSidebarStrengthCadence } from "./docx-next/cv-sidebar-strength-cadence";
import { projectClassicContactGridFit } from "./docx-next/cv-classic-contact-grid-fit";
import { projectMeasuredContactEmail } from "./docx-next/cv-measured-contact-email";
import { projectMeasuredColorfulWrappedName } from "./docx-next/cv-native-baseline";
import { projectSidebarContactInk } from "./docx-next/cv-sidebar-contact-ink";
import { fitMeasuredOpeningTwoLineLane, fitMeasuredSharedNaturalWrap, projectSidebarPracticeBreaks, projectSidebarTwoLinePitch } from "./docx-next/cv-layout-projection";
import { projectJointClassicPracticeWrap, projectNaturalLongProseInk, projectSplitFacePracticeSeam } from "./docx-next/cv-layout-projection";
import { projectAuthoredNarrowPracticeLane } from "./docx-next/cv-layout-projection";
import { projectLeftContactPhase, projectMeasuredSidebarBirthLine } from "./docx-next/cv-sidebar-opening-projection";
import { projectEarlierClassicSchoolWindow, projectPortraitSchoolWindow } from "./docx-next/cv-native-baseline";
import { projectMasonryLanguageInset } from "./docx-next/cv-reading-columns";
import { projectMeasuredLedgerProjectType } from "./docx-next/cv-ledger-continuation-ink";
import { projectObservedOpeningDatedOrigins, projectObservedWidePracticeWrap } from "./docx-next/cv-layout-projection";
import { projectBlockigWrappedPracticeDomGrid } from "./docx-next/cv-native-baseline";
import { projectMeasuredOpeningReadingExpansion, projectNativeObservedProseWidth, projectObservedContactValueAxis, projectHumanMeasuredOpeningName, fitHumanObservedLongOpeningName, projectHumanClassicTitle, projectEdelDarkSchoolTitleWidth, projectStockOpeningMeasuredTextWidth } from "./docx-next/cv-native-baseline";
import { projectZoomedCvDocumentTitle } from "./docx-next/cv-zoomed-title-advance";
import { projectMeasuredInlineCvRules, projectTerminalDatedCadence, projectDatedTitleInkHeight, projectStockTwoPageInlineRules, projectMeasuredOpeningRuleEdges, projectMeasuredContinuationReadingAdvance, projectTwoPageNarrowEmailLane, projectTwoPageContactDivider, projectSunriseSchoolAndTitleInk, projectVerlaufOpeningRuleLead, projectCitrusContinuationRuleEnd } from "./docx-next/cv-native-baseline";
import { projectCvSidebarHeadingCadence, projectPhotoSidebarNameCadence, projectRightPhotoRubricCadence } from "./docx-next/cv-sidebar-heading-cadence";
import { projectMasonryLanguageTrack } from "./docx-next/cv-reading-columns";
import { projectMeasuredClassicMastheadPitch, projectMeasuredClassicCompactNamePitch } from "./docx-next/cv-classic-masthead-pitch";
import { projectMeasuredSidebarBulletPitch } from "./docx-next/cv-sidebar-bullet-pitch";
import { projectLanguageLevelInk } from "./docx-next/cv-language-level-ink";
import { projectReservedBriefNameAdvance, projectReservedStockNameOptics } from "./docx-next/cv-reserved-stock-name-optics";
import { projectReservedNameSize } from "./docx-next/cv-reserved-name-size";
import { projectAuthoredListTracks } from "./docx-next/cv-authored-list-track";
import { projectCvDateBackdrops } from "./docx-next/cv-date-backdrop";
import { projectBlockigPortraitPracticeInk, alignRightPortraitProseBaselines, fitOversizeDatedProseInk, projectIndependentSidebarWrap, restoreReservedDatedTitleSize, restoreReservedSingleLineProse, fitReservedBalancedPractice, projectMeasuredPlainListTracks, projectDenseDatedRegularInk, fitMeasuredMultilinePractice, fitMeasuredContinuationProseInk, projectDenseContinuationPracticeOpticalLead, projectCompactBriefReadingInk, fitMeasuredBriefMasonryProse, fitReservedBriefMasonryProse, fitReservedDenseNaturalProse, fitReservedLedgerNaturalWrapSpans, fitReservedLedgerFourLineWrapSpans, fitMeasuredRightSidebarProse, projectNarrowRightSidebarNaturalWrap, projectDatedValueTracks, projectDenseClassicName, projectMeasuredCvMastheadName, projectSingleLineTitleTracks, projectSingleLineProseInk } from "./docx-next/cv-layout-projection";
import { fitMeasuredSidebarPersonalLines, projectMeasuredNarrowSidebarRhythm, projectMeasuredPhotoContactLead, projectMeasuredPhotoSidebarNamePitch, projectMeasuredShortSidebarName, projectMeasuredSidebarMainHeadingPitch, projectMeasuredSidebarCompactOpeningPitch, projectMeasuredSidebarPaddedMainPitch, projectMeasuredSidebarPaddedHobbyLead, projectMeasuredSidebarHeadingInsets, projectStudioSidebarLevels, projectTwoPageSidebarOpening } from "./docx-next/cv-sidebar-opening-projection";
import { projectDenseOpeningPracticeWidth, projectMeasuredPracticeWidth, projectContinuationPracticePitch, projectNativeCompactMonthGutter, projectAuthoredOneLineRoleWidth, projectRightPortraitPracticeTitleWidth, projectStockListLeadTransfer, projectCompactStrengthRunInk, projectVeryDensePracticeTitleInk, projectFixedLanguageRowInk, projectClassicExactContactInk, projectDensePracticeDescriptionInk, projectSchoolGapTransfer, projectReservedDatedDescriptionInk, measuredMasonryOpeningTitleEvidence, projectSidebarBalancedPracticeGap, projectStockClassicNameInk, projectDenseLedgerDatedInk, projectCompactLedgerRubricInk, projectTwoPageLedgerDatedTitleInk, projectPhotoSidebarDatedInk, projectSerioesSidebarDatedTitleWidth, projectBalancedCompactContactGroup, projectMeasuredDatedCellGaps, projectMeasuredMasonryPracticeLead, projectMeasuredSidebarTailGaps, projectMeasuredPairedContactTracks, projectMeasuredContactTailLead, projectCompactContactOpening, projectLocalPracticeBandSpacing, projectClassicCvRulePaint, projectAuthoredMasonryRubricRules, projectBriefMasonryHeadingInk, projectMeasuredClassicContactTracks, projectMeasuredClassicShortNamePitch, projectMeasuredCompactNameInk, projectMeasuredSidebarTwoPageOpeningPitch, projectMeasuredSchoolOpeningWindow, projectDenseClassicOpeningLead, projectMeasuredCvContinuation, projectMeasuredSidebarContinuation, projectMeasuredDatedInk, projectNativeCvBaselines, projectSidebarContinuationReadingRhythm } from "./docx-next/cv-native-baseline";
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
  isReviewedSameTemplateDossier,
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
  captureIndependentSidebarWrap,
  captureSidebarContactInk,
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
import { walkBlocks, type DossierDocModel, type DocumentPart, type Paragraph } from "./docx-next/model";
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
  const measuredKolumne = !part && source.cv.design.template === "terracotta" &&
    isReviewedSameTemplateDossier(source, part) && sidebarCv && !!measured.sidebar?.physical;
  // The same measured Modern sidebar can be part of the complete dossier.
  // Only the word-width projections are shared here, not page/chrome changes.
  const sharedMeasuredDossierCv = !part && twoPageCv &&
    source.cv.design.template === "modern" &&
    import.meta.env.VITE_CV_FLOW_DOSSIER_CV_WIDTHS_LAB === "1";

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
    ...(compactChrome && (!sidebarCv || source.cv.design.template === "modern" || measuredKolumne)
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
  for (const [p, profile, options] of [
    [model.letter, profileLetter, chrome?.letter.options],
    [model.cv, profileCv, chrome?.cv.options],
  ] as const) {
    if (options && usesMeasuredWarmContactHeader(profile?.owner, options))
      p.pagePaintComposition = "single-asset";
  }
  if (includeCv && measured.interior?.cvPageFlow) {
    if (twoPageCv) {
      applyMeasuredCvPageRhythm(model.cv, measured.interior.cvPageFlow);
      if (sharedMeasuredDossierCv)
        fitMeasuredSidebarPersonalLines(model.cv, measured.interior.cvPageFlow);
      if (part === "cv") {
        projectTwoPageSidebarOpening(model.cv, measured.interior.cvPageFlow);
        if (import.meta.env.VITE_CV_FLOW_SIDEBAR_PHOTO_CONTACT_LAB === "1")
          projectMeasuredPhotoContactLead(model.cv, measured.sidebar?.automaticSidePhoto);
        fitMeasuredSidebarPersonalLines(model.cv, measured.interior.cvPageFlow);
        if (import.meta.env.VITE_CV_FLOW_SIDEBAR_CONTINUATION_LAB === "1")
          projectMeasuredSidebarContinuation(model.cv, measured.interior.cvPageFlow);
        if (import.meta.env.VITE_CV_FLOW_CONTINUATION_READING_RHYTHM_LAB === "1")
          projectSidebarContinuationReadingRhythm(model.cv, measured.interior.cvPageFlow);
        if (import.meta.env.VITE_CV_FLOW_SIDEBAR_TWO_PAGE_OPENING_PITCH_LAB === "1")
          projectMeasuredSidebarTwoPageOpeningPitch(model.cv, measured.interior.cvPageFlow);
      }
    }
    else {
      composeMeasuredClassicCvPages(model.cv, measured.interior.cvPageFlow);
      if (part === "cv" && (import.meta.env.VITE_CV_FLOW_ONE_PAGE_CONTACT_LAB === "1" ||
          measured.interior.cvPageFlow.sidebarRightContactRubric))
        fitMeasuredSidebarPersonalLines(model.cv, measured.interior.cvPageFlow);
      if (part === "cv" && import.meta.env.VITE_CV_FLOW_NARROW_SIDEBAR_RHYTHM_LAB === "1")
        projectMeasuredNarrowSidebarRhythm(model.cv, measured.interior.cvPageFlow);
      if (part === "cv" && import.meta.env.VITE_CV_FLOW_SIDEBAR_MAIN_HEADING_PITCH_LAB === "1")
        projectMeasuredSidebarMainHeadingPitch(model.cv, measured.interior.cvPageFlow);
      if (part === "cv" && import.meta.env.VITE_CV_FLOW_PHOTO_SIDEBAR_NAME_PITCH_LAB === "1")
        projectMeasuredPhotoSidebarNamePitch(model.cv, measured.interior.cvPageFlow);
      if (part === "cv" && import.meta.env.VITE_CV_FLOW_SIDEBAR_PADDED_MAIN_PITCH_LAB === "1")
        projectMeasuredSidebarPaddedMainPitch(model.cv, measured.interior.cvPageFlow);
      if (part === "cv" && import.meta.env.VITE_CV_FLOW_SIDEBAR_SHORT_NAME_LAB === "1")
        projectMeasuredShortSidebarName(model.cv, measured.interior.cvPageFlow);
    }
    if (part === "cv" && import.meta.env.VITE_CV_FLOW_SIDEBAR_COMPACT_OPENING_PITCH_LAB === "1")
      projectMeasuredSidebarCompactOpeningPitch(model.cv, measured.interior.cvPageFlow);
    if (part === "cv" && import.meta.env.VITE_CV_FLOW_RIGHT_PHOTO_RUBRIC_CADENCE_LAB === "1")
      projectRightPhotoRubricCadence(model.cv, measured.interior.cvPageFlow.rightPhotoRubricCadence);
    if (part === "cv" && import.meta.env.VITE_CV_FLOW_PHOTO_NAME_CADENCE_LAB === "1")
      projectPhotoSidebarNameCadence(model.cv, measured.interior.cvPageFlow.photoNameCadence);
    if (part === "cv" && import.meta.env.VITE_CV_FLOW_SIDEBAR_HEADING_CADENCE_LAB === "1")
      projectCvSidebarHeadingCadence(model.cv, measured.interior.cvPageFlow.sidebarHeadingCadence);
    if (part === "cv" && import.meta.env.VITE_CV_FLOW_SIDEBAR_BULLET_PITCH_LAB === "1")
      projectMeasuredSidebarBulletPitch(model.cv, measured.interior.cvPageFlow);
    if (part === "cv" && import.meta.env.VITE_CV_FLOW_SIDEBAR_PADDED_HOBBY_LEAD_LAB === "1")
      projectMeasuredSidebarPaddedHobbyLead(model.cv, measured.interior.cvPageFlow);
    const sharedClassicRhythm = !part && classicCv && measured.interior.cvPageFlow.pages === 1 &&
      ["human","studio","freundlich","studio3","colorful","verlauf2","verlauf3","klassisch","edel","pastell","welle"].includes(String(source.cv.design.template)) &&
      !source.cv.data.person.foto && !source.cv.design.useElements && !source.cv.design.sectionTitlePill &&
      !source.settings.margins?.cv && source.settings.cvSectionGapMm==null &&
      !Object.keys(source.cv.elementStyles ?? {}).length &&
      !Object.keys(source.settings.fieldStyles ?? {}).some(id=>id.startsWith("cv."));
    if ((part === "cv" || sharedClassicRhythm) && import.meta.env.VITE_CV_FLOW_LAB === "1")
      projectNativeCvBaselines(model.cv, measured.interior.cvPageFlow);
    if (part === "cv" && measured.interior.cvPageFlow.pages === 1 &&
        import.meta.env.VITE_CV_FLOW_MASTHEAD_SIZE_LAB === "1")
      projectMeasuredCvMastheadName(model.cv, measured.interior.cvPageFlow.mastheadName);
    if (part === "cv" && import.meta.env.VITE_CV_FLOW_DATED_INK_LAB === "1" &&
      measured.interior.cvPageFlow.pages === 1)
      projectMeasuredDatedInk(model.cv, measured.interior.cvPageFlow);
    if (part === "cv" && import.meta.env.VITE_CV_FLOW_PAINT_LAB === "1")
      projectClassicCvRulePaint(model.cv, measured.interior.cvPageFlow);
    if (part === "cv" && import.meta.env.VITE_CV_FLOW_MULTIPAGE_LAB === "1")
      projectMeasuredCvContinuation(
        model.cv,
        measured.interior.cvPageFlow,
        import.meta.env.VITE_CV_FLOW_OPENING_LAB === "1",
      );
  }
  if (part === "cv" && import.meta.env.VITE_CV_FLOW_CLASSIC_MASTHEAD_PITCH_LAB === "1")
    projectMeasuredClassicMastheadPitch(model.cv, measured.interior?.cvPageFlow?.classicMastheadPitch);
  if (part === "cv" && import.meta.env.VITE_CV_FLOW_CLASSIC_SHORT_NAME_PITCH_LAB === "1" &&
      measured.interior?.cvPageFlow)
    projectMeasuredClassicShortNamePitch(model.cv, measured.interior.cvPageFlow);
  if (part === "cv" && measured.interior?.cvPageFlow &&
      import.meta.env.VITE_CV_FLOW_COMPACT_NAME_INK_LAB === "1")
    projectMeasuredCompactNameInk(model.cv, measured.interior.cvPageFlow);
  if (part === "cv" && import.meta.env.VITE_CV_FLOW_CLASSIC_COMPACT_NAME_PITCH_LAB === "1")
    projectMeasuredClassicCompactNamePitch(model.cv, measured.interior?.cvPageFlow?.classicCompactNamePitch);
  if (part === "cv" && import.meta.env.VITE_CV_FLOW_CLASSIC_MEASURED_CONTACT_TRACK_LAB === "1" &&
      measured.interior?.cvPageFlow)
    projectMeasuredClassicContactTracks(
      model.cv, measured.interior.cvPageFlow,
      import.meta.env.VITE_CV_FLOW_CLASSIC_CONTACT_WIDTH_LAB === "1",
    );
  if (part === "cv" && import.meta.env.VITE_CV_FLOW_DENSE_CLASSIC_NAME_LAB === "1")
    projectDenseClassicName(model.cv, measured.interior?.cvPageFlow?.denseClassicName);
  if (part === "cv" && import.meta.env.VITE_CV_FLOW_MASONRY_LANGUAGE_TRACK_LAB === "1")
    projectMasonryLanguageTrack(model.cv, measured.interior?.cvPageFlow?.masonryLanguageTrack);
  if (part === "cv" && import.meta.env.VITE_CV_FLOW_MASONRY_LANGUAGE_INSET_LAB === "1" &&
      measured.interior?.cvPageFlow)
    projectMasonryLanguageInset(
      model.cv, measured.interior.cvPageFlow,
      import.meta.env.VITE_CV_FLOW_MASONRY_WIDE_LEVEL_GAP_LAB === "1",
      import.meta.env.VITE_CV_FLOW_MASONRY_LANGUAGE_PAIR_LAB === "1",
      import.meta.env.VITE_CV_FLOW_MASONRY_SMALL_INSET_LAB === "1",
    );
  if (part === "cv" && import.meta.env.VITE_CV_FLOW_DATED_VALUE_TRACK_LAB === "1")
    projectDatedValueTracks(model.cv, measured.interior?.cvPageFlow?.datedValueTracks);
  if (part === "cv" && import.meta.env.VITE_CV_FLOW_SCHOOL_OPENING_WINDOW_LAB === "1" &&
      measured.interior?.cvPageFlow)
    projectMeasuredSchoolOpeningWindow(model.cv, measured.interior.cvPageFlow);
  if (part === "cv" && import.meta.env.VITE_CV_FLOW_DENSE_OPENING_LEAD_LAB === "1" &&
      measured.interior?.cvPageFlow)
    projectDenseClassicOpeningLead(model.cv, measured.interior.cvPageFlow);
  if (part === "cv" && import.meta.env.VITE_CV_FLOW_NATIVE_INK_RULE_LAB === "1" &&
      measured.interior?.cvPageFlow)
    projectMeasuredInlineCvRules(model.cv, measured.interior.cvPageFlow,
      // The ordinary editable Word export below fixes the final font to Trebuchet MS.
      import.meta.env.VITE_CV_FLOW_EDITORIAL_NATIVE_INLINE_RUBRIC_LAB === "1" &&
      ["klassisch", "pastell"].includes(String(source.cv.design.template)) && source.settings.cvSectionGapMm == null &&
      !source.cv.design.useElements && !source.cv.design.sectionTitlePill &&
      !Object.keys(source.cv.elementStyles ?? {}).length &&
      !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")));
  if ((part === "cv" || sharedMeasuredDossierCv) &&
      import.meta.env.VITE_CV_FLOW_SINGLE_LINE_TITLE_TRACK_LAB === "1")
    projectSingleLineTitleTracks(
      model.cv, measured.interior?.cvPageFlow?.singleLineTitleTracks,
      twoPageCv && import.meta.env.VITE_CV_FLOW_SIDEBAR_TITLE_TRACK_LAB === "1",
    );
  if (part === "cv" && import.meta.env.VITE_CV_FLOW_EARLIER_SCHOOL_WINDOW_LAB === "1" &&
      measured.interior?.cvPageFlow)
    projectEarlierClassicSchoolWindow(model.cv, measured.interior.cvPageFlow);
  if (part === "cv" && measured.interior?.cvPageFlow &&
      import.meta.env.VITE_CV_FLOW_MULTILINE_WRAP_BALANCE_LAB === "1")
    fitMeasuredContinuationProseInk(model.cv, measured.interior.cvPageFlow);
  if (part === "cv" && import.meta.env.VITE_CV_FLOW_BRIEF_MASONRY_PROSE_LAB === "1")
    fitMeasuredBriefMasonryProse(model.cv, measured.interior?.cvPageFlow?.briefMasonryProse);
  if (part === "cv" && import.meta.env.VITE_CV_FLOW_MULTILINE_TRACK_LAB === "1")
    fitMeasuredMultilinePractice(model.cv, measured.interior?.cvPageFlow?.multilinePractice);
  if (part === "cv" && measured.interior?.cvPageFlow &&
      import.meta.env.VITE_CV_FLOW_SHARED_NATURAL_WRAP_LAB === "1")
    fitMeasuredSharedNaturalWrap(model.cv, measured.interior.cvPageFlow);
  if (part === "cv" && measured.interior?.cvPageFlow &&
      import.meta.env.VITE_CV_FLOW_BRIEF_MASONRY_INK_LAB === "1")
    projectBriefMasonryHeadingInk(
      model.cv, measured.interior.cvPageFlow,
      import.meta.env.VITE_CV_FLOW_BRIEF_MASONRY_VECTOR_LAB === "1",
      import.meta.env.VITE_CV_FLOW_COMPACT_BRIEF_MIXED_RUBRIC_INK_LAB === "1",
    );
  if (part === "cv" && import.meta.env.VITE_CV_FLOW_SIDEBAR_BIRTH_RUN_LAB === "1" &&
      measured.interior?.cvPageFlow)
    projectMeasuredSidebarBirthLine(
      model.cv, measured.interior.cvPageFlow,
      import.meta.env.VITE_CV_FLOW_SIDEBAR_CONTACT_OPENING_BALANCE_LAB === "1",
    );
  if (part === "cv" && measured.interior?.cvPageFlow &&
      import.meta.env.VITE_CV_FLOW_STUDIO_LEVEL_TRACK_LAB === "1")
    projectStudioSidebarLevels(model.cv, measured.interior.cvPageFlow);
  if (part === "cv" && measured.interior?.cvPageFlow &&
      import.meta.env.VITE_CV_FLOW_SIDEBAR_HEADING_INSETS_LAB === "1")
    projectMeasuredSidebarHeadingInsets(model.cv, measured.interior.cvPageFlow);
  if (part === "cv" && import.meta.env.VITE_CV_FLOW_RIGHT_SIDEBAR_PROSE_LAB === "1")
    fitMeasuredRightSidebarProse(model.cv, measured.interior?.cvPageFlow?.rightSidebarProse);
  if (part === "cv" && twoPageCv && import.meta.env.VITE_CV_FLOW_SIDEBAR_PROSE_BOUNDARY_LAB === "1")
    projectSidebarPracticeBreaks(model.cv, measured.interior?.cvPageFlow?.sidebarTwoLinePractice);
  if (part === "cv" && twoPageCv && measured.interior?.cvPageFlow &&
      import.meta.env.VITE_CV_FLOW_SIDEBAR_BODY_PITCH_LAB === "1")
    projectSidebarTwoLinePitch(model.cv, measured.interior.cvPageFlow);
  if (part === "cv" && import.meta.env.VITE_CV_FLOW_PROSE_INK_TRACK_LAB === "1")
    projectSingleLineProseInk(model.cv, measured.interior?.cvPageFlow?.singleLineProseInk);
  if (part === "cv" && measured.interior?.cvPageFlow &&
      import.meta.env.VITE_CV_FLOW_TERMINAL_DATED_CADENCE_LAB === "1")
    projectTerminalDatedCadence(model.cv, measured.interior.cvPageFlow);
  if (part === "cv" && measured.interior?.cvPageFlow &&
      import.meta.env.VITE_CV_FLOW_DATED_TITLE_HEIGHT_LAB === "1")
    projectDatedTitleInkHeight(model.cv, measured.interior.cvPageFlow);
  if (part === "cv" && measured.interior?.cvPageFlow &&
      import.meta.env.VITE_CV_FLOW_LOCAL_PRACTICE_BAND_LAB === "1")
    projectLocalPracticeBandSpacing(model.cv, measured.interior.cvPageFlow);
  if (part === "cv" && measured.interior?.cvPageFlow &&
      import.meta.env.VITE_CV_FLOW_COMPACT_CONTACT_OPENING_LAB === "1")
    projectCompactContactOpening(model.cv, measured.interior.cvPageFlow);
  if (part === "cv" && measured.interior?.cvPageFlow &&
      import.meta.env.VITE_CV_FLOW_CONTACT_TAIL_LEAD_LAB === "1")
    projectMeasuredContactTailLead(model.cv, measured.interior.cvPageFlow);
  if (part === "cv" && measured.interior?.cvPageFlow &&
      import.meta.env.VITE_CV_FLOW_DENSE_REGULAR_INK_LAB === "1")
    projectDenseDatedRegularInk(model.cv, measured.interior.cvPageFlow);
  if (part === "cv" && measured.interior?.cvPageFlow &&
      import.meta.env.VITE_CV_FLOW_CONTACT_PAIRED_TRACKS_LAB === "1")
    projectMeasuredPairedContactTracks(model.cv, measured.interior.cvPageFlow);
  if (part === "cv" && measured.interior?.cvPageFlow &&
      import.meta.env.VITE_CV_FLOW_PLAIN_LIST_TRACKS_LAB === "1")
    projectMeasuredPlainListTracks(model.cv, measured.interior.cvPageFlow);
  if (part === "cv" && import.meta.env.VITE_CV_FLOW_AUTHORED_DATE_BACKDROP_LAB === "1")
    projectCvDateBackdrops(model.cv, measured.interior?.cvPageFlow?.dateBackdrops);
  if (part === "cv" && import.meta.env.VITE_CV_FLOW_AUTHORED_LIST_TRACK_LAB === "1")
    projectAuthoredListTracks(model.cv, measured.interior?.cvPageFlow?.authoredListTracks);
  // A reserved capsule-date composition keeps its independently verified
  // language fit until that decorated opening is measured as a whole.
  if (part === "cv" && import.meta.env.VITE_CV_FLOW_LANGUAGE_LEVEL_INK_LAB === "1" &&
    !measured.interior?.cvPageFlow?.dateBackdrops?.length)
    projectLanguageLevelInk(model.cv, measured.interior?.cvPageFlow?.languageLevelInk);
  if (part === "cv" && import.meta.env.VITE_CV_FLOW_RESERVED_NAME_SIZE_LAB === "1")
    projectReservedNameSize(model.cv, measured.interior?.cvPageFlow?.reservedNameSize,
      import.meta.env.VITE_CV_FLOW_WIDE_RESERVED_MONOLUXE_NAME_LAB === "1");
  if (part === "cv" && measured.interior?.cvPageFlow &&
      import.meta.env.VITE_CV_FLOW_SIDEBAR_TAIL_GAPS_LAB === "1")
    projectMeasuredSidebarTailGaps(model.cv, measured.interior.cvPageFlow);
  if (part === "cv" && measured.interior?.cvPageFlow &&
      import.meta.env.VITE_CV_FLOW_MASONRY_PRACTICE_LEAD_LAB === "1")
    projectMeasuredMasonryPracticeLead(model.cv, measured.interior.cvPageFlow);
  if (part === "cv" && measured.interior?.cvPageFlow &&
      import.meta.env.VITE_CV_FLOW_DATED_CELL_GAPS_LAB === "1")
    projectMeasuredDatedCellGaps(model.cv, measured.interior.cvPageFlow);
  if (part === "cv" && measured.interior?.cvPageFlow &&
      import.meta.env.VITE_CV_FLOW_BALANCED_COMPACT_CONTACT_LAB === "1")
    projectBalancedCompactContactGroup(model.cv, measured.interior.cvPageFlow);
  if (part === "cv" && measured.interior?.cvPageFlow &&
      import.meta.env.VITE_CV_FLOW_SIDEBAR_BALANCED_OPENING_LAB === "1")
    projectSidebarBalancedPracticeGap(model.cv, measured.interior.cvPageFlow);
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
  if (part === "cv" && import.meta.env.VITE_CV_FLOW_RESERVED_STOCK_NAME_OPTICS_LAB === "1") {
    const name = measured.interior?.cvPageFlow?.reservedStockNameOptics;
    if (source.cv.design.template === "brief") projectReservedBriefNameAdvance(model.cv, name);
    else projectReservedStockNameOptics(model.cv, name);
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
  if (part === "cv" && String(source.cv.design.template) === "ledger" && measured.interior?.cvPageFlow &&
      import.meta.env.VITE_CV_FLOW_LEDGER_DATED_INK_LAB === "1" &&
      !source.cv.design.useElements && source.settings.cvSectionGapMm == null &&
      !Object.keys(source.cv.elementStyles ?? {}).length &&
      !Object.keys(source.settings.fieldStyles ?? {}).some((id)=>id.startsWith("cv.")))
    projectDenseLedgerDatedInk(model.cv, measured.interior.cvPageFlow);
  if (part === "cv" && String(source.cv.design.template) === "ledger" && measured.interior?.cvPageFlow &&
      import.meta.env.VITE_CV_FLOW_COMPACT_LEDGER_RUBRIC_INK_LAB === "1" &&
      !source.cv.design.useElements && source.settings.cvSectionGapMm == null &&
      !Object.keys(source.cv.elementStyles ?? {}).length &&
      !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")))
    projectCompactLedgerRubricInk(model.cv, measured.interior.cvPageFlow);
  if(part==="cv" && measured.interior?.cvPageFlow &&
      import.meta.env.VITE_CV_FLOW_PHOTO_SIDEBAR_DATED_INK_LAB === "1")
    projectPhotoSidebarDatedInk(model.cv,measured.interior.cvPageFlow);
  if (part === "cv" && import.meta.env.VITE_CV_FLOW_RESERVED_BRIEF_PROSE_LAB === "1")
    fitReservedBriefMasonryProse(model.cv, measured.interior?.cvPageFlow?.briefMasonryProse,
      import.meta.env.VITE_CV_FLOW_BRIEF_MIXED_FONT_RESERVED_WRAP_LAB==="1");
  if(part==="cv" && String(source.cv.design.template)==="ledger" &&
      measured.interior?.cvPageFlow &&
      import.meta.env.VITE_CV_FLOW_RESERVED_DENSE_PROSE_LAB==="1")
    fitReservedDenseNaturalProse(model.cv,measured.interior.cvPageFlow);
  if(part==="cv" && String(source.cv.design.template)==="modern" &&
      measured.interior?.cvPageFlow &&
      import.meta.env.VITE_CV_FLOW_DENSE_CONTINUATION_OPTICAL_LEAD_LAB==="1")
    projectDenseContinuationPracticeOpticalLead(model.cv,measured.interior.cvPageFlow);
  if(part==="cv" && String(source.cv.design.template)==="brief" &&
      measured.interior?.cvPageFlow &&
      import.meta.env.VITE_CV_FLOW_COMPACT_BRIEF_READING_INK_LAB==="1")
    projectCompactBriefReadingInk(model.cv,measured.interior.cvPageFlow);
  if(part==="cv" && measured.interior?.cvPageFlow &&
      (import.meta.env.VITE_CV_FLOW_RIGHT_SIDEBAR_NATURAL_WRAP_LAB==="1" ||
        import.meta.env.VITE_CV_FLOW_LEFT_SIDEBAR_NATURAL_WRAP_LAB==="1" ||
        import.meta.env.VITE_CV_FLOW_WIDE_RIGHT_SIDEBAR_NATURAL_WRAP_LAB==="1"))
    projectNarrowRightSidebarNaturalWrap(model.cv,measured.interior.cvPageFlow,
      import.meta.env.VITE_CV_FLOW_LEFT_SIDEBAR_NATURAL_WRAP_LAB==="1",
      import.meta.env.VITE_CV_FLOW_WIDE_RIGHT_SIDEBAR_NATURAL_WRAP_LAB==="1");
  if(part==="cv" && measured.interior?.cvPageFlow &&
      import.meta.env.VITE_CV_FLOW_AUTHORED_MASONRY_RUBRIC_LAB==="1")
    projectAuthoredMasonryRubricRules(model.cv,measured.interior.cvPageFlow);
  if(part==="cv" && measured.interior?.cvPageFlow &&
      import.meta.env.VITE_CV_FLOW_PORTRAIT_SCHOOL_WINDOW_LAB==="1")
    projectPortraitSchoolWindow(model.cv,measured.interior.cvPageFlow);
  if (part === "cv" && String(source.cv.design.template) === "serioes" && measured.interior?.cvPageFlow &&
      import.meta.env.VITE_CV_FLOW_SERIOES_SIDEBAR_DATED_TITLE_WIDTH_LAB === "1" &&
      !source.cv.design.useElements && source.settings.cvSectionGapMm == null &&
      !Object.keys(source.cv.elementStyles ?? {}).length &&
      !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")))
    projectSerioesSidebarDatedTitleWidth(model.cv, measured.interior.cvPageFlow);
  if (part === "cv" && String(source.cv.design.template) === "ledger" && measured.interior?.cvPageFlow &&
      import.meta.env.VITE_CV_FLOW_TWO_PAGE_LEDGER_DATED_TITLE_INK_LAB === "1" &&
      !source.cv.design.useElements && source.settings.cvSectionGapMm == null &&
      !Object.keys(source.cv.elementStyles ?? {}).length &&
      !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")))
    projectTwoPageLedgerDatedTitleInk(model.cv, measured.interior.cvPageFlow);
  if (part === "cv" && String(source.cv.design.template) === "ledger" && measured.interior?.cvPageFlow &&
      import.meta.env.VITE_CV_FLOW_LEDGER_MEASURED_RUBRIC_LINES_LAB === "1")
    projectAuthoredMasonryRubricRules(model.cv, measured.interior.cvPageFlow, true);
  if (part === "cv" && String(source.cv.design.template) === "ledger" && measured.interior?.cvPageFlow &&
      import.meta.env.VITE_CV_FLOW_LEDGER_NATURAL_WRAP_SPANS_LAB === "1" &&
      !source.cv.design.useElements && source.settings.cvSectionGapMm == null &&
      !Object.keys(source.cv.elementStyles ?? {}).length &&
      !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")))
    fitReservedLedgerNaturalWrapSpans(model.cv, measured.interior.cvPageFlow);
  if (part === "cv" && String(source.cv.design.template) === "ledger" && measured.interior?.cvPageFlow &&
      import.meta.env.VITE_CV_FLOW_LEDGER_NATURAL_WRAP_FOUR_LAB === "1" &&
      !source.cv.design.useElements && source.settings.cvSectionGapMm == null &&
      !Object.keys(source.cv.elementStyles ?? {}).length &&
      !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")))
    fitReservedLedgerFourLineWrapSpans(model.cv, measured.interior.cvPageFlow);
  if (part==="cv" && measured.interior?.cvPageFlow &&
      import.meta.env.VITE_CV_FLOW_STOCK_CLASSIC_NAME_OPTICS_LAB==="1" &&
      ["colorful","edge","cove"].includes(String(source.cv.design.template)) &&
      !source.cv.design.useElements && source.settings.cvSectionGapMm==null &&
      !Object.keys(source.cv.elementStyles??{}).length &&
      !Object.keys(source.settings.fieldStyles??{}).some(id=>id.startsWith("cv.")))
    projectStockClassicNameInk(model.cv,measured.interior.cvPageFlow,
      String(source.cv.design.template)!=="colorful");
  if (part === "cv" && measured.interior?.cvPageFlow &&
      import.meta.env.VITE_CV_FLOW_FINAL_NARROW_RUBRIC_CADENCE_LAB === "1" &&
      source.settings.cvSectionGapMm == null && !source.cv.design.useElements &&
      !source.cv.design.sectionTitlePill && !Object.keys(source.cv.elementStyles ?? {}).length &&
      !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")))
    projectClassicCvRulePaint(model.cv, measured.interior.cvPageFlow, true);
  if (part === "cv" && measured.interior?.cvPageFlow?.studioSidebarHeadingRules &&
      model.cv.layout.mode === "sidebar" && model.cv.layout.side === "left" &&
      !source.settings.margins?.cv && !source.cv.design.useElements &&
      !Object.keys(source.cv.elementStyles ?? {}).length &&
      !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv."))) {
    const normalized = (s: string) => s.normalize("NFKC").replace(/\s+/g, "").toUpperCase();
    const byId = new Map(measured.interior.cvPageFlow.studioSidebarHeadingRules.map(r => [r.id, r]));
    for (const b of walkBlocks(model.cv.blocks)) {
      if (b.kind !== "paragraph" || b.role !== "heading" || b.align !== "left" ||
          b.list || (b.flowSurface && (b.flowSurface.variant !== "rule" || b.flowSurface.paddingXMm !== 0)) ||
          b.bottomRule || b.leadingRule || b.ruleColor ||
          b.runs.length !== 1 || !b.runs[0].style.bold) continue;
      const r = byId.get(b.id);
      if (!r || normalized(r.text) !== normalized(b.runs[0].text) ||
          (b.indentMm ?? 0) + .001 < r.widthMm + r.gapMm) continue;
      b.leadingRule = {color: "5EC6B6", widthMm:r.widthMm, gapMm:r.gapMm};
    }
  }
  if (part === "cv" && measured.interior?.cvPageFlow?.portraitFrameInk &&
      import.meta.env.VITE_CV_FLOW_AUTHORED_PORTRAIT_FRAME_INK_LAB === "1" &&
      !source.settings.cvPhotoPlacement?.frameColor) {
    const photos = walkBlocks(model.cv.blocks).filter((node) => node.id === "cv.person.photo");
    const photo = photos[0];
    if (photos.length === 1 && photo.kind === "image" &&
        (photo.placement !== "free" ||
         (String(source.cv.design.template)==="studio3" && model.cv.layout.mode==="sidebar" &&
          import.meta.env.VITE_CV_FLOW_STUDIO3_SIDEBAR_PORTRAIT_FRAME_LAB==="1" &&
          source.settings.cvPhotoPlacement?.mode!=="frei" && photo.coordinateOrigin==="page" &&
          Number.isFinite(photo.xMm) && Number.isFinite(photo.yMm))) &&
        photo.frame && photo.frame.borderWidthMm !== undefined && photo.frame.borderWidthMm > 0)
      photo.frame = { ...photo.frame, borderColor: measured.interior.cvPageFlow.portraitFrameInk };
  }
  if (part === "cv" && measured.interior?.cvPageFlow &&
      import.meta.env.VITE_CV_FLOW_RESERVED_BALANCED_PRACTICE_LAB === "1" &&
      !source.cv.design.useElements && source.settings.cvSectionGapMm == null &&
      !Object.keys(source.cv.elementStyles ?? {}).length &&
      !Object.keys(source.settings.fieldStyles ?? {}).some((id) => id.startsWith("cv.")))
    fitReservedBalancedPractice(model.cv, measured.interior.cvPageFlow);
  if (part === "cv" && import.meta.env.VITE_CV_FLOW_RESTORE_RESERVED_SINGLE_LINE_PROSE_LAB === "1")
    restoreReservedSingleLineProse(model.cv, measured.interior?.cvPageFlow?.singleLineProseInk,
      import.meta.env.VITE_CV_FLOW_FIT_EXPANDED_SCHOOL_PROSE_LAB === "1");
  // Dense mixed layouts retain their reviewed type. Independent fallback
  // renders exposed optical regressions when this larger title was also
  // used alongside authored half-width Masonry rubrics.
  if (part === "cv" && import.meta.env.VITE_CV_FLOW_RESTORE_RESERVED_DATED_TITLE_SIZE_LAB === "1" &&
      !cvSectionOrder(source.cv.data).some((key) => {
        const configured = cvSectionLayout(source.cv.data,key);
        return configured.width === "half" && configured.packing === "masonry";
      }))
    restoreReservedDatedTitleSize(model.cv, measured.interior?.cvPageFlow?.singleLineTitleTracks);
  if (part === "cv" && measured.interior?.cvPageFlow &&
      import.meta.env.VITE_CV_FLOW_RESTORE_RESERVED_MASONRY_TITLE_SIZE_LAB === "1" &&
      cvSectionOrder(source.cv.data).some((key) => {
        const configured = cvSectionLayout(source.cv.data,key);
        return configured.width === "half" && configured.packing === "masonry";
      })) {
    const flow = measured.interior.cvPageFlow;
    const eligible = measuredMasonryOpeningTitleEvidence(model.cv, flow);
    if (eligible)
      restoreReservedDatedTitleSize(model.cv, flow.singleLineTitleTracks, eligible);
  }
  if (part === "cv" && measured.interior?.cvPageFlow &&
      import.meta.env.VITE_CV_FLOW_RESERVED_DESCRIPTION_INK_LAB === "1")
    projectReservedDatedDescriptionInk(model.cv, measured.interior.cvPageFlow);
  if (part === "cv" && measured.interior?.cvPageFlow &&
      import.meta.env.VITE_CV_FLOW_INDEPENDENT_SIDEBAR_WRAP_LAB === "1")
    projectIndependentSidebarWrap(model.cv, measured.interior.cvPageFlow);
  if (part === "cv" && import.meta.env.VITE_CV_FLOW_SIDEBAR_CONTACT_INK_LAB === "1")
    projectSidebarContactInk(model.cv,measured.interior?.cvPageFlow?.sidebarContactInk);
  if (part === "cv" && measured.interior?.cvPageFlow &&
    import.meta.env.VITE_CV_FLOW_SCHOOL_GAP_TRANSFER_LAB === "1" &&
    !source.cv.design.useElements && source.settings.cvSectionGapMm == null &&
    !Object.keys(source.settings.fieldStyles ?? {}).some((id)=>id.startsWith("cv.")) &&
    !Object.keys(source.cv.elementStyles ?? {}).length)
    projectSchoolGapTransfer(model.cv,measured.interior.cvPageFlow);
  if (part === "cv" && import.meta.env.VITE_CV_FLOW_CLASSIC_GRID_FIT_LAB === "1")
    projectClassicContactGridFit(model.cv,measured.interior?.cvPageFlow?.classicGridFit);
  if (part === "cv" && import.meta.env.VITE_CV_FLOW_SIDEBAR_STRENGTH_CADENCE_LAB === "1")
    projectSidebarStrengthCadence(model.cv,measured.interior?.cvPageFlow?.sidebarStrengthCadence);
  if (part === "cv" && measured.interior?.cvPageFlow &&
      import.meta.env.VITE_CV_FLOW_DENSE_PRACTICE_DESCRIPTION_LAB === "1" &&
      !source.cv.design.useElements && source.settings.cvSectionGapMm == null &&
      !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")) &&
      !Object.keys(source.cv.elementStyles ?? {}).length &&
      cvSectionOrder(source.cv.data).some(key => {
        const layout = cvSectionLayout(source.cv.data, key);
        return layout.width === "half" && layout.packing === "masonry";
      }))
    projectDensePracticeDescriptionInk(model.cv, measured.interior.cvPageFlow);
  if (part === "cv" && measured.interior?.cvPageFlow &&
      import.meta.env.VITE_CV_FLOW_STOCK_CONTACT_ROW_OPTICS_LAB === "1" &&
      !source.cv.design.useElements && source.settings.cvSectionGapMm == null &&
      !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")) &&
      !Object.keys(source.cv.elementStyles ?? {}).length)
    projectClassicExactContactInk(model.cv, measured.interior.cvPageFlow);
  if (part === "cv" && import.meta.env.VITE_CV_FLOW_DATED_NEUTRAL_INK_LAB === "1")
    projectDatedNeutralInk(model.cv, measured.interior?.cvPageFlow?.datedNeutralInk,
      import.meta.env.VITE_CV_FLOW_DATED_HEAVY_PLACE_INK_LAB === "1");
  if (part === "cv" && measured.interior?.cvPageFlow &&
      import.meta.env.VITE_CV_FLOW_FIXED_LANGUAGE_ROW_OPTICS_LAB === "1" &&
      !source.cv.design.useElements && source.settings.cvSectionGapMm == null &&
      !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")) &&
      !Object.keys(source.cv.elementStyles ?? {}).length)
    projectFixedLanguageRowInk(model.cv, measured.interior.cvPageFlow,
      import.meta.env.VITE_CV_FLOW_CONTINUATION_LANGUAGE_ROW_OPTICS_LAB === "1");
  if (part === "cv" && import.meta.env.VITE_CV_FLOW_REFERENCE_ROLE_INK_LAB === "1")
    projectReferenceRoleInk(model.cv, measured.interior?.cvPageFlow?.datedNeutralInk);
  if (part === "cv" && measured.interior?.cvPageFlow &&
      !source.cv.design.useElements && source.settings.cvSectionGapMm == null &&
      !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")) &&
      !Object.keys(source.cv.elementStyles ?? {}).length) {
    if (import.meta.env.VITE_CV_FLOW_COMPACT_STRENGTH_RUN_INK_LAB === "1")
      projectCompactStrengthRunInk(model.cv, measured.interior.cvPageFlow);
    if (import.meta.env.VITE_CV_FLOW_VERY_DENSE_PRACTICE_TITLE_LAB === "1")
      projectVeryDensePracticeTitleInk(model.cv, measured.interior.cvPageFlow);
    if (import.meta.env.VITE_CV_FLOW_RIGHT_PORTRAIT_PRACTICE_WIDTH_LAB === "1")
      projectRightPortraitPracticeTitleWidth(model.cv, measured.interior.cvPageFlow);
    if (import.meta.env.VITE_CV_FLOW_AUTHORED_ONE_LINE_ROLE_WIDTH_LAB === "1")
      projectAuthoredOneLineRoleWidth(model.cv, measured.interior.cvPageFlow);
  }
  if (part === "cv" && measured.interior?.cvPageFlow &&
      import.meta.env.VITE_CV_FLOW_STOCK_LIST_LEAD_TRANSFER_LAB === "1" &&
      !source.cv.design.useElements && source.settings.cvSectionGapMm == null &&
      !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")) &&
      !Object.keys(source.cv.elementStyles ?? {}).length)
    projectStockListLeadTransfer(model.cv, measured.interior.cvPageFlow);
  if (part === "cv" && measured.interior?.cvPageFlow &&
      import.meta.env.VITE_CV_FLOW_NATIVE_MONTH_TRACK_LAB === "1")
    projectNativeCompactMonthGutter(model.cv, measured.interior.cvPageFlow);
  if (part === "cv" && measured.interior?.cvPageFlow &&
      import.meta.env.VITE_CV_FLOW_ROOMY_SIDEBAR_PROSE_LAB === "1")
    fitOversizeDatedProseInk(model.cv, measured.interior.cvPageFlow);
  if (part === "cv" && measured.interior?.cvPageFlow &&
      import.meta.env.VITE_CV_FLOW_RIGHT_PORTRAIT_PROSE_BASELINES_LAB === "1")
    alignRightPortraitProseBaselines(model.cv, measured.interior.cvPageFlow,
      import.meta.env.VITE_CV_FLOW_STOCK_PORTRAIT_WHOLE_INK_LAB === "1" &&
      String(source.cv.design.template) === "serioes" && !!source.cv.data.person.foto &&
      !source.cv.design.useElements && !source.settings.margins?.cv &&
      !Object.keys(source.settings.fieldStyles ?? {}).some(id=>id.startsWith("cv.")) &&
      !Object.keys(source.cv.elementStyles ?? {}).length);
  if (part === "cv" && measured.interior?.cvPageFlow &&
      import.meta.env.VITE_CV_FLOW_CONTINUATION_PRACTICE_PITCH_LAB === "1")
    projectContinuationPracticePitch(model.cv, measured.interior.cvPageFlow);
  if (part === "cv" && measured.interior?.cvPageFlow &&
      import.meta.env.VITE_CV_FLOW_MEASURED_PRACTICE_WIDTH_LAB === "1" &&
      !source.cv.design.useElements && source.settings.cvSectionGapMm == null &&
      !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")) &&
      !Object.keys(source.cv.elementStyles ?? {}).length)
    projectMeasuredPracticeWidth(model.cv, measured.interior.cvPageFlow);
  if (part === "cv" && measured.interior?.cvPageFlow &&
      import.meta.env.VITE_CV_FLOW_LONG_PROSE_OPTICS_LAB === "1")
    projectNaturalLongProseInk(model.cv, measured.interior.cvPageFlow);
  if (part === "cv" && measured.interior?.cvPageFlow &&
      import.meta.env.VITE_CV_FLOW_AUTHORED_NARROW_PRACTICE_LANE_LAB === "1")
    projectAuthoredNarrowPracticeLane(model.cv, measured.interior.cvPageFlow);
  if (part === "cv" && measured.interior?.cvPageFlow &&
      import.meta.env.VITE_CV_FLOW_BLOCKIG_NATURAL_PROSE_LAB === "1" &&
      String(source.cv.design.template)==="blockig" && !source.cv.data.person.foto &&
      !source.cv.design.useElements && !source.cv.design.sectionTitlePill && !source.settings.margins?.cv &&
      source.settings.cvSectionGapMm==null && !Object.keys(source.cv.elementStyles??{}).length &&
      !Object.keys(source.settings.fieldStyles??{}).some(id=>id.startsWith("cv.")))
    projectBlockigOpeningNaturalProse(model.cv, measured.interior.cvPageFlow);
  if (part === "cv" && measured.interior?.cvPageFlow &&
      import.meta.env.VITE_CV_FLOW_DENSE_OPENING_PRACTICE_WIDTH_LAB === "1" &&
      !source.cv.design.useElements && source.settings.cvSectionGapMm == null &&
      !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")) &&
      !Object.keys(source.cv.elementStyles ?? {}).length)
    projectDenseOpeningPracticeWidth(model.cv, measured.interior.cvPageFlow);
  if (part === "cv" && measured.interior?.cvPageFlow &&
      import.meta.env.VITE_CV_FLOW_SPLIT_FACE_PRACTICE_SEAM_LAB === "1" &&
      !source.cv.design.useElements && source.settings.cvSectionGapMm == null &&
      !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")) &&
      !Object.keys(source.cv.elementStyles ?? {}).length)
    projectSplitFacePracticeSeam(model.cv, measured.interior.cvPageFlow);
  if (part === "cv" && String(source.cv.design.template) === "studio3" && measured.interior?.cvPageFlow &&
      import.meta.env.VITE_CV_FLOW_JOINT_CLASSIC_WRAP_LAB === "1")
    projectJointClassicPracticeWrap(model.cv, measured.interior.cvPageFlow);
  const cadenceProfile = String(source.cv.design.template);
  if (part === "cv" && measured.interior?.cvPageFlow &&
      (cadenceProfile === "studio3" || cadenceProfile === "serioes") &&
      !source.cv.design.useElements && source.settings.cvSectionGapMm == null &&
      !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")) &&
      !Object.keys(source.cv.elementStyles ?? {}).length &&
      import.meta.env.VITE_CV_FLOW_MEASURED_PRACTICE_ROLE_CADENCE_LAB === "1")
    projectMeasuredPracticeRoleCadence(model.cv, measured.interior.cvPageFlow, cadenceProfile);
  if (part === "cv" && measured.interior?.cvPageFlow && cadenceProfile === "modern" &&
      !source.cv.design.useElements && !source.cv.data.person.foto && source.settings.cvSectionGapMm == null &&
      !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")) &&
      !Object.keys(source.cv.elementStyles ?? {}).length &&
      import.meta.env.VITE_CV_FLOW_MEASURED_MIXED_PRACTICE_PHASE_LAB === "1")
    projectMeasuredMixedPracticeOpeningPhase(model.cv, measured.interior.cvPageFlow);
  if (part === "cv" && cadenceProfile === "modern" && measured.interior?.cvPageFlow &&
      import.meta.env.VITE_CV_FLOW_STABLE_PORTRAIT_BODY_CADENCE_LAB === "1")
    projectMeasuredStableRightPortraitBodies(
      model.cv, measured.interior.cvPageFlow,
      import.meta.env.VITE_CV_FLOW_STABLE_PORTRAIT_TITLE_WIDTH_LAB === "1",
    );
  if (part === "cv" && cadenceProfile === "brief" && measured.interior?.cvPageFlow &&
      !source.cv.design.useElements && !source.cv.data.person.foto && source.settings.cvSectionGapMm == null &&
      !Object.keys(source.settings.fieldStyles ?? {}).some(id=>id.startsWith("cv.")) &&
      !Object.keys(source.cv.elementStyles ?? {}).length &&
      import.meta.env.VITE_CV_FLOW_RESERVED_WIDE_BRIEF_PROSE_LAB === "1")
    projectReservedWideBriefProse(model.cv, measured.interior.cvPageFlow);
  if (part === "cv" && cadenceProfile === "brief" && measured.interior?.cvPageFlow &&
      !source.cv.design.useElements && !source.cv.data.person.foto && source.settings.cvSectionGapMm == null &&
      !Object.keys(source.settings.fieldStyles ?? {}).some(id=>id.startsWith("cv.")) &&
      !Object.keys(source.cv.elementStyles ?? {}).length &&
      import.meta.env.VITE_CV_FLOW_DENSE_BRIEF_UNDERFILLED_PROSE_LAB === "1")
    projectDenseBriefUnderfilledProse(model.cv, measured.interior.cvPageFlow);
  if (part === "cv" && cadenceProfile === "brief" && measured.interior?.cvPageFlow &&
      !source.cv.design.useElements && !source.cv.data.person.foto && source.settings.cvSectionGapMm == null &&
      !Object.keys(source.settings.fieldStyles ?? {}).some(id=>id.startsWith("cv.")) &&
      !Object.keys(source.cv.elementStyles ?? {}).length &&
      import.meta.env.VITE_CV_FLOW_SHORT_BRIEF_MASONRY_PAIR_LAB === "1")
    projectShortBriefMasonryPair(model.cv, measured.interior.cvPageFlow);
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

function projectCitrusClassicContactSpacing(source: DossierAppSnapshot, cv: DocumentPart) {
  if (source.cv.design.template !== "citrus" ||
      import.meta.env.VITE_CV_CITRUS_HEADER_BREATHING_ROOM_LAB !== "1" ||
      cv.layout.mode !== "classic" || source.cv.design.useElements ||
      Array.from([source.cv.data.person.vorname, source.cv.data.person.nachname].filter(Boolean).join(" ")).length > 32) return;
  const pageBreak = cv.blocks.findIndex(block => block.kind === "page-break");
  const fields = walkBlocks(pageBreak < 0 ? cv.blocks : cv.blocks.slice(0, pageBreak));
  const titleId = source.cv.data.person.untertitel ? "cv.person.subtitle" : "cv.person.name";
  const title = fields.find(block => block.id === titleId);
  const firstBody = fields.find(block => block.kind === "paragraph" &&
    /^cv\.section\.(?!person\.)[^.]+\.heading$/.test(block.id));
  const firstContact = fields.find(block => block.id === "cv.person.address" ||
    block.id === "cv.person.phone" || block.id === "cv.person.geburtsdatum");
  if (title?.kind === "paragraph" && firstContact?.kind === "paragraph" && firstBody?.kind === "paragraph") {
    const gapMm = Math.max(0, Math.min(2.5, firstBody.beforeMm));
    title.afterMm += gapMm;
    firstBody.beforeMm -= gapMm;
    if (import.meta.env.VITE_CV_CITRUS_SOFT_HEAD_LAB === "1" &&
        !source.settings.margins?.cv && !source.cv.data.person.foto) {
      const lift = CITRUS_CV_TEXT_LIFT_MM;
      const lead = cv.blocks.find(block => block.id === "cv.firstPageLead");
      const pag = cv.layout.pagination;
      if (pag && lead?.kind === "spacer" && lead.heightMm > lift) {
        lead.heightMm -= lift;
        pag.firstTopMarginMm -= lift;
        pag.firstPageLeadMm -= lift;
        title.afterMm += lift;
      } else if (!pag && cv.page.margins.top >= 18) {
        cv.page.margins.top -= lift;
        title.afterMm += lift;
      }
    }
  }
  const label = fields.find(block => block.id === "cv.person.geburtsdatum.label");
  const date = fields.find(block => block.id === "cv.person.geburtsdatum");
  if (label?.kind === "paragraph" && date?.kind === "paragraph" &&
      label.runs.length === 1 && date.runs.length === 1 &&
      label.runs[0].style.sizePt === date.runs[0].style.sizePt &&
      label.runs[0].style.font === date.runs[0].style.font && date.exactLineHeightPt) {
    // Both cells need the same line box so the label sits on the date baseline.
    label.exactLineHeightPt = date.exactLineHeightPt;
    delete label.minimumLineHeightPt;
  }
}

/** Final, independently witnessed refinements to the existing standalone
 * classic CV flow. Keep the eligibility within this stage, not the exporter. */
function applyVerifiedStandaloneCvFinishingCore(
    cv:DocumentPart, source:DossierAppSnapshot, part:DocumentPart["id"]|undefined,
    wordTextFont:string|undefined, flow:InteriorTextMetrics["cvPageFlow"]) {
  if(part!=="cv" || wordTextFont!=="Trebuchet MS" || !flow || source.cv.design.paperColor)return;
  const template=String(source.cv.design.template);
  if (template==="studio2" && import.meta.env.VITE_CV_STUDIO_TWO_CONTINUATION_PROJECT_WRAP_PILOT==="1" &&
      styleSafeCvForInlineRebuild(source))
    projectStudioTwoContinuationProjectWrap(cv,flow);
  const overrides=source.cv.design.colors??{};
  if (template === "studio2" && import.meta.env.VITE_CV_STUDIO2_CONTINUATION_LEAD_PILOT === "1" &&
      styleSafeCvForInlineRebuild(source,true) && !Object.keys(overrides).length &&
      (source.cv.design.bodyScale??1) === 1 && (source.cv.design.headingScale??1) === 1)
    restoreMeasuredContinuationHeadingLead(cv,flow);
  if (template === "studio2" && import.meta.env.VITE_CV_STUDIO2_CONTINUATION_PROSE_PILOT === "1" &&
      styleSafeCvForInlineRebuild(source,true) && !source.cv.design.paperColor &&
      !Object.keys(overrides).length && (source.cv.design.bodyScale??1) === 1 &&
      (source.cv.design.headingScale??1) === 1 && source.cv.design.sectionTitleMarginBottomPx==null)
    projectStudioTwoContinuationProse(cv,flow);
  if(!styleSafeCvForInlineRebuild(source)){
    if(source.cv.data.person.foto && styleSafeCvForInlineRebuild(source,true) &&
       import.meta.env.VITE_CV_SHARED_NEAR_EDGE_PROSE_PILOT === "1" &&
       import.meta.env.VITE_CV_CLASSIC_PORTRAIT_BODY_WRAP_PILOT === "1" &&
       !Object.keys(overrides).length && (source.cv.design.bodyScale??1)===1)
      projectSharedMeasuredNearEdgeProse(cv,flow,template,true);
    return;
  }
  if (flow.pages===2 && (import.meta.env.VITE_CV_OBSERVED_LOCATION_INK_PILOT==="1" ||
    import.meta.env.VITE_CV_STOCK_SECONDARY_INK_PILOT==="1")) {
    const defaults=resolveCoverPalette(source.cv.design.template);
    if (Object.entries(overrides).every(([key,value])=>
      typeof defaults[key]==="string" && value.toLowerCase()===defaults[key].toLowerCase())) {
      if(import.meta.env.VITE_CV_OBSERVED_LOCATION_INK_PILOT==="1")
        projectOpeningLocationInk(cv,flow.datedNeutralInk);
      if(import.meta.env.VITE_CV_STOCK_SECONDARY_INK_PILOT==="1")
        projectVerifiedSecondaryInk(cv,flow.datedNeutralInk);
      if(import.meta.env.VITE_CV_SERIALIZED_SERIF_SECONDARY_INK_PILOT==="1" &&
          ["monoLuxe","edelDark"].includes(template))
        projectVerifiedSecondaryInk(cv,flow.datedNeutralInk,"Times New Roman");
    }
  }
  if(Object.keys(overrides).length)return;
  if(import.meta.env.VITE_CV_EDGE_WRAPPED_SCHOOL_DATE_PILOT==="1" && template==="edge" &&
     (source.cv.design.bodyScale??1)===1)
    planSparseSchoolDate(cv,flow)?.();
  if(import.meta.env.VITE_CV_VIOLET_COUPLED_SPARSE_WRAP_PILOT==="1" && template==="violetPulse" &&
     import.meta.env.VITE_CV_SHARED_NEAR_EDGE_PROSE_PILOT==="1" && (source.cv.design.bodyScale??1)===1){
    // Either wrap can leave the neighboring entries out of phase on its own.
    // Make the proved edits as a pair, or keep the existing document intact.
    const applySchoolDate=planSparseSchoolDate(cv,flow);
    if(applySchoolDate && projectSharedMeasuredNearEdgeProse(cv,flow,template,false,true,true))
      applySchoolDate();
  }
  if(import.meta.env.VITE_CV_DIAGONAL_COUPLED_SPARSE_WRAP_PILOT==="1" && template==="diagonal" &&
     import.meta.env.VITE_CV_SHARED_NEAR_EDGE_PROSE_PILOT==="1" && (source.cv.design.bodyScale??1)===1){
    const applySchoolDate=planSparseSchoolDate(cv,flow,266);
    const applyName=planDiagonalSparseNamePitch(cv,flow);
    if(applySchoolDate && applyName && projectSharedMeasuredNearEdgeProse(cv,flow,template,false,true,true)){
      applySchoolDate();
      applyName();
    } else if(import.meta.env.VITE_CV_DIAGONAL_DESCENDER_RAIL_PILOT==="1" &&
        applySchoolDate && !applyName) {
      const applyShortName=planDiagonalSparseNamePitch(cv,flow,0.7,true);
      if(applyShortName && projectSharedMeasuredNearEdgeProse(cv,flow,template,false,true,true)) {
        applySchoolDate();
        applyShortName();
      }
    } else if(import.meta.env.VITE_CV_DIAGONAL_INDEPENDENT_RAIL_PILOT==="1") {
      if(applySchoolDate && applyName && import.meta.env.VITE_CV_DIAGONAL_SPARSE_LEVEL_RAIL_PILOT==="1") {
        // With no prose continuation, preserve the native opening space while
        // keeping the adjacent school-date column wide enough in fallback fonts.
        applySchoolDate();
        planDiagonalSparseNamePitch(cv,flow,0.7)?.();
      } else if(!applySchoolDate && applyName) {
        projectSharedMeasuredNearEdgeProse(cv,flow,template,false,true,true,true);
      }
    }
  }
  if(import.meta.env.VITE_CV_BIRTH_ROW_SPACING_PILOT==="1" &&
    ["freundlich","edel","terracotta","citrus","glow","monoLuxe","horizon","violetPulse","warm3","prism"].includes(template) &&
    (source.cv.design.bodyScale??1)===1)
    projectMeasuredBirthRowSpacing(cv,flow);
  if(import.meta.env.VITE_CV_CITRUS_PRACTICE_READING_PILOT==="1" &&
    template==="citrus" && (source.cv.design.bodyScale??1)===1)
    projectCitrusPracticeReading(cv,flow);
  if(import.meta.env.VITE_CV_CITRUS_DATE_INK_PILOT==="1" &&
    template==="citrus" && (source.cv.design.bodyScale??1)===1)
    projectCitrusDateInk(cv,flow);
  if(import.meta.env.VITE_CV_STUDIO_TWO_PRACTICE_TITLES_PILOT==="1" &&
    template==="studio2" && (source.cv.design.bodyScale??1)===1)
    projectMeasuredStudioTwoPracticeTitles(cv,flow);
  if(import.meta.env.VITE_CV_MILD_DATED_COMPRESSION_PILOT==="1" &&
    (template==="serioes" || template==="studio") && (source.cv.design.bodyScale??1)===1)
    projectMeasuredMildDatedCompression(cv,flow,template);
  if(import.meta.env.VITE_CV_LEDGER_TAIL_GAPS_PILOT==="1" && template==="ledger")
    projectMeasuredLedgerTailGaps(cv,flow);
  if(import.meta.env.VITE_CV_BLOCKIG_WRAPPED_DOM_GRID_PILOT==="1" && template==="blockig")
    projectBlockigWrappedPracticeDomGrid(cv,flow);
  if(import.meta.env.VITE_CV_OPENING_DOM_CADENCE_PILOT==="1" &&
    (template==="horizon" || template==="gallery" || template==="edge" || template==="verlauf3"))
    projectVerifiedOpeningDomCadence(cv,flow,template);
  if(import.meta.env.VITE_CV_MASTHEAD_RHYTHM_PILOT==="1")
    projectVerifiedCvMastheadRhythm(cv,flow,template);
  if(import.meta.env.VITE_CV_TWO_PAGE_ENTRY_TITLE_HIERARCHY_PILOT==="1" &&
    template==="ledger")
    projectMeasuredTwoPageEntryTitleHierarchy(cv,flow);
  if(import.meta.env.VITE_CV_FIXED_RUBRIC_PITCH_PILOT==="1") {
    if(template==="ledger" && stabilizeCompactLedgerRubricPitch(cv,flow) &&
      import.meta.env.VITE_CV_COMPACT_LEDGER_TITLE_PILOT==="1")
      projectCompactLedgerEntryTitleHierarchy(cv,flow);
    if(template==="citrus")stabilizeTwoPageOpeningRubricPitch(cv,flow);
  }
  if(import.meta.env.VITE_CV_EDEL_DARK_OPENING_PROSE_PILOT==="1" && template==="edelDark")
    projectMeasuredEdelDarkOpeningProse(cv,flow);
  // Preserve the already verified title/name rhythm before transferring
  // contact space; running earlier invalidates the masthead guard.
  if (import.meta.env.VITE_CV_CITRUS_CONTACT_BLOCK_SPACING_PILOT === "1" &&
      template === "citrus" && (source.cv.design.bodyScale ?? 1) === 1)
    projectCitrusContactBlockSpacing(cv, flow);
  if (import.meta.env.VITE_CV_MEASURED_PRACTICE_RAIL_PHASE_PILOT === "1" &&
      (source.cv.design.bodyScale ?? 1) === 1)
    projectMeasuredPracticeRailPhase(cv, flow, template);
  if (import.meta.env.VITE_CV_MEASURED_GRADIENT_PROSE_ADVANCE_PILOT === "1" &&
      template === "verlauf3" && (source.cv.design.bodyScale ?? 1) === 1)
    projectMeasuredGradientProseAdvance(cv, flow);
  if (template === "verlauf3" && (source.cv.design.bodyScale ?? 1) === 1) {
    if (import.meta.env.VITE_CV_GRADIENT_OVERFLOW_LINE_FIT_PILOT === "1")
      fitMeasuredGradientNearEdgeLine(cv, flow);
    if (import.meta.env.VITE_CV_GRADIENT_MULTILINE_RAIL_CADENCE_PILOT === "1")
      projectUniformTwoPageDatedCadence(cv, flow, "gradientLong");
  }
  if (import.meta.env.VITE_CV_COLORFUL_TWO_LINE_NAME_PILOT === "1" && template==="colorful")
    projectMeasuredColorfulWrappedName(cv,flow);
  if (import.meta.env.VITE_CV_SHARED_NEAR_EDGE_PROSE_PILOT === "1" &&
      (source.cv.design.bodyScale??1)===1)
    projectSharedMeasuredNearEdgeProse(cv,flow,template,false,
      template==="edge" && import.meta.env.VITE_CV_SPARSE_COMPANION_PRACTICE_PILOT==="1");
  if (import.meta.env.VITE_CV_MEASURED_SINGLE_LINE_EMAIL_PILOT === "1")
    projectMeasuredContactEmail(cv, flow.singleLineContactEmail);
  if (import.meta.env.VITE_CV_WITNESSED_PRACTICE_WRAP_PILOT === "1" &&
      (source.cv.design.bodyScale ?? 1) === 1 &&
      ["klassisch", "citrus", "studio2", "diagonal"].includes(template))
    projectWitnessedPracticeWrap(cv, flow);
}

function applyVerifiedStandaloneCvFinishing(
    cv:DocumentPart, source:DossierAppSnapshot, part:DocumentPart["id"]|undefined,
    wordTextFont:string|undefined, flow:InteriorTextMetrics["cvPageFlow"]) {
  applyVerifiedStandaloneCvFinishingCore(cv,source,part,wordTextFont,flow);
  if(import.meta.env.VITE_CV_STUDIO_MANUAL_BREAK_PILOT==="1" && part==="cv" && flow &&
    wordTextFont==="Trebuchet MS" && source.cv.design.template==="studio" &&
    styleSafeCvForInlineRebuild(source,true) && source.settings.cvPhotoPlacement?.mode!=="frei" && !source.cv.design.paperColor &&
    !Object.keys(source.cv.design.colors??{}).length && (source.cv.design.bodyScale??1)===1 &&
    source.cv.design.sectionTitleMarginBottomPx==null)
    projectStudioManualBreak(cv,flow);
  if(import.meta.env.VITE_CV_STUDIO_SCHOOL_WRAP_PILOT==="1" && part==="cv" && flow &&
    wordTextFont==="Trebuchet MS" && source.cv.design.template==="studio" &&
    styleSafeCvForInlineRebuild(source,true) && source.settings.cvPhotoPlacement?.mode!=="frei" &&
    !source.cv.design.paperColor && !Object.keys(source.cv.design.colors??{}).length &&
    (source.cv.design.bodyScale??1)===1 && (source.cv.design.headingScale??1)===1 &&
    source.cv.design.sectionTitleMarginBottomPx==null)
    projectStudioSchoolWrap(cv,flow);
  if(import.meta.env.VITE_CV_HORIZON_RUBRIC_LEAD_PILOT==="1" && part==="cv" && flow &&
    wordTextFont==="Trebuchet MS" && String(source.cv.design.template)==="horizon" &&
    styleSafeCvForInlineRebuild(source,true) && source.settings.cvPhotoPlacement?.mode!=="frei" &&
    !source.cv.design.paperColor && !Object.keys(source.cv.design.colors??{}).length &&
    (source.cv.design.bodyScale??1)===1 && (source.cv.design.headingScale??1)===1 &&
    source.cv.design.sectionTitleMarginBottomPx==null)
    projectHorizonRubricLead(cv,flow);
  if (import.meta.env.VITE_CV_CITRUS_PHYSICAL_CONTINUATION_PILOT === "1" &&
      part==="cv" && wordTextFont==="Trebuchet MS" && flow &&
      source.cv.design.template==="citrus" && styleSafeCvForInlineRebuild(source,true) &&
      !source.cv.design.paperColor && !Object.keys(source.cv.design.colors??{}).length &&
      (source.cv.design.bodyScale??1)===1 && (source.cv.design.headingScale??1)===1 &&
      source.cv.design.sectionTitleMarginBottomPx==null)
    projectCitrusPhysicalContinuation(cv,flow);
  if (import.meta.env.VITE_CV_CITRUS_DENSE_OPENING_SEAM_PILOT === "1" &&
      part==="cv" && wordTextFont==="Trebuchet MS" && flow &&
      source.cv.design.template==="citrus" && styleSafeCvForInlineRebuild(source,true) &&
      !source.cv.design.paperColor && !Object.keys(source.cv.design.colors??{}).length &&
      (source.cv.design.bodyScale??1)===1 && (source.cv.design.headingScale??1)===1 &&
      source.cv.design.sectionTitleMarginBottomPx==null)
    projectCitrusDenseOpeningSeam(cv,flow);
  if (import.meta.env.VITE_CV_DIAGONAL_LONG_NAME_ADVANCE_PILOT === "1" &&
      part==="cv" && wordTextFont==="Trebuchet MS" && flow &&
      String(source.cv.design.template)==="diagonal" && styleSafeCvForInlineRebuild(source) &&
      !source.cv.design.paperColor && !Object.keys(source.cv.design.colors??{}).length &&
      (source.cv.design.bodyScale??1)===1 && (source.cv.design.headingScale??1)===1 &&
      source.cv.design.sectionTitleMarginBottomPx==null)
    projectDiagonalLongNameAdvance(cv,flow);
  if (import.meta.env.VITE_CV_STUDIO3_MIXED_PRACTICE_PITCH_PILOT === "1" &&
      part==="cv" && wordTextFont==="Trebuchet MS" && flow &&
      String(source.cv.design.template)==="studio3" && styleSafeCvForInlineRebuild(source) &&
      !source.cv.design.paperColor && !Object.keys(source.cv.design.colors??{}).length &&
      (source.cv.design.bodyScale??1)===1 && (source.cv.design.headingScale??1)===1 &&
      source.cv.design.sectionTitleMarginBottomPx==null)
    projectStudioThreeMixedPracticePitch(cv,flow);



  if (import.meta.env.VITE_CV_BIRTH_BASELINE_276_PROOF === "1" &&
      import.meta.env.VITE_CV_BIRTH_CONTACT_276_PILOT === "all" && part==="cv" &&
      ["brief","serioes","human","studio"].includes(String(source.cv.design.template)) &&
      styleSafeCvForInlineRebuild(source,true) && source.settings.cvPhotoPlacement?.mode!=="frei")
    alignPlainBirthContactBaseline(cv,String(source.cv.design.template)==="studio");
  if (import.meta.env.VITE_CV_STUDIO2_FIRST_OPENING_PILOT !== "1" ||
      part !== "cv" || wordTextFont !== "Trebuchet MS" || !flow ||
      String(source.cv.design.template) !== "studio2" || source.cv.design.paperColor ||
      !styleSafeCvForInlineRebuild(source,true) || Object.keys(source.cv.design.colors??{}).length ||
      (source.cv.design.bodyScale??1)!==1 || (source.cv.design.headingScale??1)!==1 ||
      source.cv.design.sectionTitleMarginBottomPx!=null) return;
  if (import.meta.env.VITE_CV_STUDIO2_OPENING_MODEL_TRACE === "1")
    Object.assign(globalThis, { __dotCvOpeningModelDebug: JSON.parse(JSON.stringify({cv,flow})) });
  projectStudioTwoMeasuredFirstOpening(cv,flow,!!source.cv.data.person.foto);
  if (import.meta.env.VITE_CV_STUDIO2_MIXED_FIRST_OPENING_PILOT === "1" &&
      !source.cv.data.person.foto)
    projectStudioTwoMixedFirstOpening(cv,flow);
  if (import.meta.env.VITE_CV_STUDIO2_MIXED_THREE_OPENING_PILOT === "1" && !source.cv.data.person.foto)
    projectStudioTwoMixedThreeLineOpening(cv,flow);

  if (import.meta.env.VITE_CV_STUDIO2_UNIFORM_OPENING_PILOT === "1" && !source.cv.data.person.foto)
    projectStudioTwoUniformOpeningLead(cv,flow);

}

function applyCrossTemplateRefinements(
  cv: DocumentPart, source: DossierAppSnapshot, flow: InteriorTextMetrics["cvPageFlow"],
  part?: DocumentPart["id"], wordTextFont?: string,
) {
  if (part !== "cv" || wordTextFont !== "Trebuchet MS" || !flow ||
      !styleSafeCvForInlineRebuild(source,true) || source.cv.design.paperColor ||
      Object.keys(source.cv.design.colors??{}).length || source.cv.data.person.foto ||
      source.cv.design.sectionTitleMarginBottomPx!=null) return;
  const template=String(source.cv.design.template);
  if (import.meta.env.VITE_CV_AUTHORED_LONG_RAIL_PILOT === "1")
    projectAuthoredLongRailWrap(cv,flow,template);
  if (import.meta.env.VITE_CV_AUTHORED_CLASSIC_OPENING_PILOT === "1" &&
      (template==="edge" || template==="colorful"))
    projectAuthoredClassicOpening(cv,flow,template);
  if (import.meta.env.VITE_CV_EDEL_DARK_LIST_HANDOFF_PILOT === "1" && template==="edelDark")
    restoreEdelDarkListHandoff(cv,flow);
  if (template==="edge" && import.meta.env.VITE_CV_EDGE_FIRST_EMAIL_ADVANCE_PILOT === "1")
    projectEdgeFirstPageEmailAdvance(cv,flow);
  if (template==="edge" && import.meta.env.VITE_CV_EDGE_BIRTH_LABEL_PITCH_PILOT === "1")
    matchEdgeBirthLabelPitch(cv,flow);
  if (template==="edge" && import.meta.env.VITE_CV_EDGE_OPENING_BALANCE_PILOT === "1")
    projectEdgeOpeningContactBalance(cv,flow);
}

function captureCrossTemplateModel(
  cv: DocumentPart, flow: InteriorTextMetrics["cvPageFlow"], part?: DocumentPart["id"],
) {
  if(part==="cv" && import.meta.env.VITE_CV_CROSS_TEMPLATE_PROOF==="1")
    Object.assign(globalThis,{__dotCrossTemplateModel:{cv,flow}});
}

function applyCrossTemplateFinishing(
  cv: DocumentPart, source: DossierAppSnapshot, part: DocumentPart["id"]|undefined,
  wordTextFont: string|undefined, flow: InteriorTextMetrics["cvPageFlow"],
) {
  applyVerifiedStandaloneCvFinishing(cv,source,part,wordTextFont,flow);
  if (part==="cv" && import.meta.env.VITE_CV_BIRTH_NATIVE_TRACK_276_PILOT==="1" &&
      ["serioes","human","terracotta","studio"].includes(String(source.cv.design.template)) &&
      styleSafeCvForInlineRebuild(source,true) && !source.cv.data.person.foto &&
      (source.cv.design.bodyScale??1)===1)
    matchBirthContactValueTrack(cv,flow);
  applyCrossTemplateRefinements(cv,source,flow,part,wordTextFont);
  if(part==="cv" && import.meta.env.VITE_CV_STOCK_MEASURED_CONTACT_COLUMN_PILOT==="1" &&
     styleSafeCvForInlineRebuild(source) && (source.cv.design.bodyScale??1)===1)
    alignStockMeasuredContactColumn(cv,flow,String(source.cv.design.template));
  if(part==="cv" && import.meta.env.VITE_CV_MEASURED_VERTICAL_ANCHOR_PILOT==="1" &&
     styleSafeCvForInlineRebuild(source) && (source.cv.design.bodyScale??1)===1)
    refineMeasuredVerticalAnchor(cv,flow,String(source.cv.design.template));
  captureCrossTemplateModel(cv,flow,part);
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
        breakLongWords: ["kontakt", "beilagen"].includes(block.id),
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
    const rubricPalette=source.cv.design.colors;
    const rubricTemplate=source.cv.design.template;
    const defaultRulePalette=["studio2","studio3"].includes(String(rubricTemplate))
      ? resolveCoverPalette(rubricTemplate) : undefined;
    const stockRubricPalette=Object.keys(rubricPalette).length===0 || !!defaultRulePalette &&
      Object.entries(rubricPalette).every(([key,value]) => typeof value==="string" &&
        typeof defaultRulePalette[key]==="string" &&
        value.trim().toLowerCase()===defaultRulePalette[key].trim().toLowerCase());
    const reviewedStraightRules =
      (profileCv?.reviewedDefaultStraightRubricRuleLeadMm !== undefined ||
        (serioesCv && classicCv && hasReviewedDefaultOnlyStraightRubrics(source.cv.design.template))) &&
      (!hasReviewedDefaultOnlyStraightRubrics(source.cv.design.template) || source.cv.design.headingRule == null) &&
      classicChrome?.headerMode === "compact" && !classicChrome.headerDifferentFirstPage &&
      !source.settings.margins?.cv &&
      !source.cv.design.paperColor && stockRubricPalette &&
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
      stockRubricPalette &&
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
    const measuredColumn = sidebarCv && source.cv.design.template === "terracotta" &&
      (part === "cv" || isReviewedSameTemplateDossier(source, part));
    const sidebar = sidebarCv
      ? await captureCvSidebarTextMetrics(source, fonts.profile, twoPageCv).catch((error: unknown) => {
          if (!measuredColumn) throw error;
          return undefined;
        })
      : undefined;
    // Complex Kolumne arrangements keep their earlier native classic export.
    // Only the reviewed single-page geometry opts in to the measured sidebar.
    if (measuredColumn && !sidebar?.physical) {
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
        if (pageFlow.pages === 1 && !pageFlow.freeReference &&
          import.meta.env.VITE_CV_FLOW_INDEPENDENT_SIDEBAR_WRAP_LAB === "1") {
          const independent = await captureIndependentSidebarWrap(source);
          if (independent) pageFlow.independentSidebarWrap = independent;
        }
        if (sidebarCv && !pageFlow.freeReference &&
          (import.meta.env.VITE_CV_FLOW_SIDEBAR_CONTACT_INK_LAB === "1" ||
            import.meta.env.VITE_CV_FLOW_SIDEBAR_STRENGTH_CADENCE_LAB === "1")) {
          const proof = await captureSidebarContactInk(source);
          if (proof?.contact) pageFlow.sidebarContactInk = proof.contact;
          if (proof?.strength) pageFlow.sidebarStrengthCadence = proof.strength;
        }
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
    const wordTextFont = "Trebuchet MS";
    if (part==="cv" && interior?.cvPageFlow &&
        import.meta.env.VITE_CV_FLOW_AUTHORED_ROLE_TRACK_COHORT_LAB === "1")
      projectMeasuredRoleTitleCohort(model.cv, interior.cvPageFlow, wordTextFont);
    if (part==="cv" && interior?.cvPageFlow &&
        import.meta.env.VITE_CV_FLOW_LEFT_CONTACT_PHASE_LAB === "1")
      projectLeftContactPhase(model.cv, interior.cvPageFlow);
    if (part === "cv" && interior?.cvPageFlow?.pages === 1 &&
        import.meta.env.VITE_CV_FLOW_AUTHORED_STOCK_RAIL_TONE_LAB === "1" &&
        !source.cv.design.useElements && !source.cv.design.paperColor &&
        !Object.keys(source.cv.design.colors).length &&
        Math.abs((source.cv.design.bgOpacity ?? 0.25) - 0.25) < 0.0001 &&
        !source.settings.margins?.cv) {
      // The stock page uses an opaque charcoal rail. Keep its measured
      // geometry and every other paint layer (including header/footer).
      const template = source.cv.design.template;
      const railWidth = template === "terracotta" && model.cv.layout.mode === "sidebar" &&
          model.cv.layout.side === "left" ? [60, 70.5]
        : template === "blockig" && model.cv.layout.mode === "classic" ? [18.5, 19.5]
        : undefined;
      if (railWidth) {
        const rails = [...model.cv.artwork, ...(model.cv.headerShapes ?? [])].filter((paint) =>
          paint.xMm >= 0 && paint.xMm < 0.5 && paint.yMm >= 0 && paint.yMm < 0.5 &&
          paint.heightMm >= 296.5 && paint.heightMm <= 297.1 &&
          paint.widthMm >= railWidth[0] && paint.widthMm <= railWidth[1] &&
          (paint.kind === "decorative-artwork" || (paint.opacity ?? 1) === 1) &&
          paint.fill?.color === "111111" && paint.fill.endColor === undefined &&
          (!("stops" in paint.fill) || paint.fill.stops === undefined));
        if (rails.length === 1 && rails[0].fill) rails[0].fill = { color: "1A1A1A" };
      }
    }
    if (part === "cv" && interior?.cvPageFlow &&
        import.meta.env.VITE_CV_FLOW_FIRST_PAGE_PRACTICE_INK_PHASE_LAB === "1" &&
        !source.cv.design.useElements && !source.settings.margins?.cv &&
        source.settings.cvSectionGapMm == null &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id=>id.startsWith("cv.")) &&
        !Object.keys(source.cv.elementStyles ?? {}).length)
      projectFirstPagePracticeInkPhase(model.cv, interior.cvPageFlow, String(source.cv.design.template));
    if (part === "cv" && interior?.cvPageFlow &&
        import.meta.env.VITE_CV_FLOW_STOCK_PORTRAIT_WHOLE_INK_LAB === "1" &&
        source.cv.design.template === "blockig" && !!source.cv.data.person.foto &&
        !source.cv.design.useElements && !source.settings.margins?.cv &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id=>id.startsWith("cv.")) &&
        !Object.keys(source.cv.elementStyles ?? {}).length)
      projectBlockigPortraitPracticeInk(model.cv, interior.cvPageFlow);
    if (part === "cv" && interior?.cvPageFlow &&
        import.meta.env.VITE_CV_FLOW_STOCK_SINGLE_PRACTICE_INK_LAB === "1" &&
        !source.cv.design.useElements && !source.settings.margins?.cv &&
        source.settings.cvSectionGapMm == null &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id=>id.startsWith("cv.")) &&
        !Object.keys(source.cv.elementStyles ?? {}).length)
      projectStockSinglePracticeInk(model.cv, interior.cvPageFlow, String(source.cv.design.template));
    if (part === "cv" && String(source.cv.design.template) === "studio3" && interior?.cvPageFlow &&
        import.meta.env.VITE_CV_FLOW_STUDIO_CONTINUATION_RUBRIC_HANDOFF_LAB === "1" &&
        !source.cv.design.useElements && !source.cv.data.person.foto && !source.settings.margins?.cv &&
        source.settings.cvSectionGapMm == null &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id=>id.startsWith("cv.")) &&
        !Object.keys(source.cv.elementStyles ?? {}).length)
      projectStudioContinuationRubricHandoff(model.cv, interior.cvPageFlow);
    if (part === "cv" && interior?.cvPageFlow &&
        import.meta.env.VITE_CV_FLOW_MEASURED_STUDIO_CONTINUATION_INK_LAB === "1" &&
        String(source.cv.design.template) === "studio" && !source.cv.data.person.foto &&
        !source.cv.design.useElements && !source.settings.margins?.cv &&
        source.settings.cvSectionGapMm == null && !Object.keys(source.cv.elementStyles ?? {}).length &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")))
      projectMeasuredStudioContinuationInk(model.cv, interior.cvPageFlow,
        wordTextFont === "Trebuchet MS" && import.meta.env.VITE_CV_FLOW_STUDIO_WRAPPED_PROJECT_INK_LAB === "1");
    if (part === "cv" && interior?.cvPageFlow &&
        import.meta.env.VITE_CV_STUDIO_CONTINUATION_LANGUAGE_START_LAB === "1" &&
        String(source.cv.design.template) === "studio" && !source.cv.data.person.foto &&
        !source.cv.design.useElements && !source.cv.design.sectionTitlePill && !source.settings.margins?.cv &&
        source.settings.cvSectionGapMm == null && !Object.keys(source.cv.elementStyles ?? {}).length &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")))
      projectStudioContinuationLanguageStart(model.cv, interior.cvPageFlow);
    if (part === "cv" && interior?.cvPageFlow &&
        import.meta.env.VITE_CV_FLOW_STUDIO_DENSE_HEADING_POCKET_LAB === "1" &&
        String(source.cv.design.template) === "studio" && !source.cv.data.person.foto &&
        !source.cv.design.useElements && !source.settings.margins?.cv &&
        source.settings.cvSectionGapMm == null && !Object.keys(source.cv.elementStyles ?? {}).length &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")))
      projectStudioDenseHeadingPocket(model.cv, interior.cvPageFlow);
    if (part === "cv" && interior?.cvPageFlow &&
        import.meta.env.VITE_CV_FLOW_MEASURED_STUDIO_CONTINUATION_RAIL_LAB === "1" &&
        String(source.cv.design.template) === "studio" && !source.cv.data.person.foto &&
        !source.cv.design.useElements && !source.settings.margins?.cv &&
        source.settings.cvSectionGapMm == null && !Object.keys(source.cv.elementStyles ?? {}).length &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")))
      projectStudioMeasuredContinuationRails(model.cv, interior.cvPageFlow);
    if (part === "cv" && String(source.cv.design.template) === "studio3" &&
        interior?.cvPageFlow && import.meta.env.VITE_CV_FLOW_STUDIO_CONTINUATION_STRENGTH_ADVANCE_LAB === "1" &&
        !source.cv.design.useElements && !source.cv.data.person.foto && !source.settings.margins?.cv &&
        source.settings.cvSectionGapMm == null &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")) &&
        !Object.keys(source.cv.elementStyles ?? {}).length)
      projectStudioContinuationStrengthAdvance(model.cv, interior.cvPageFlow);
    if (part === "cv" && String(source.cv.design.template) === "brief" && interior?.cvPageFlow &&
        import.meta.env.VITE_CV_FLOW_BRIEF_CONTINUATION_INLINE_RULE_LAB === "1" &&
        !source.cv.design.useElements && !source.settings.margins?.cv &&
        source.settings.cvSectionGapMm == null &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")) &&
        !Object.keys(source.cv.elementStyles ?? {}).length)
      projectBriefContinuationRulePaint(model.cv, interior.cvPageFlow,
        import.meta.env.VITE_CV_FLOW_BRIEF_CONTINUATION_OPTICAL_RULE_LAB === "1");
    if (part === "cv" && String(source.cv.design.template) === "serioes" && interior?.cvPageFlow &&
        import.meta.env.VITE_CV_FLOW_SERIOES_CONTINUATION_LANGUAGE_HANDOFF_LAB === "1" &&
        !source.cv.design.useElements && !source.cv.data.person.foto && !source.settings.margins?.cv &&
        source.settings.cvSectionGapMm == null &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id=>id.startsWith("cv.")) &&
        !Object.keys(source.cv.elementStyles ?? {}).length)
      projectSerioesContinuationLanguageHandoff(model.cv, interior.cvPageFlow);
    if (part === "cv" && String(source.cv.design.template) === "brief" && interior?.cvPageFlow &&
        import.meta.env.VITE_CV_FLOW_BRIEF_OPENING_INLINE_RULE_LAB === "1" &&
        !source.cv.design.useElements && !source.settings.margins?.cv && source.settings.cvSectionGapMm == null &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id=>id.startsWith("cv.")) &&
        !Object.keys(source.cv.elementStyles ?? {}).length)
      projectBriefOpeningRulePaint(model.cv, interior.cvPageFlow);
    if (part === "cv" && interior?.cvPageFlow &&
        import.meta.env.VITE_CV_FLOW_SHORT_STOCK_READING_TRACK_LAB === "1" &&
        ["colorful", "human", "studio"].includes(String(source.cv.design.template)) &&
        !source.cv.design.useElements && !source.settings.margins?.cv &&
        source.settings.cvSectionGapMm == null &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id=>id.startsWith("cv.")) &&
        !Object.keys(source.cv.elementStyles ?? {}).length)
      projectShortCvReadingTrack(model.cv, interior.cvPageFlow);
    if (part === "cv" && interior?.cvPageFlow &&
        import.meta.env.VITE_CV_FLOW_SHARED_SINGLE_LINE_BASELINE_LAB === "1" &&
        // The layered rail profiles are not yet parity-proven in both Word faces.
        !["cove", "diagonal"].includes(String(source.cv.design.template)) &&
        // Dense Modern reserves still use the proven native Masonry/auto rhythm.
        (String(source.cv.design.template) !== "modern" || source.cv.data.erfahrung.length <= 5) &&
        !source.cv.design.useElements && !source.settings.margins?.cv &&
        source.settings.cvSectionGapMm == null &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")) &&
        !Object.keys(source.cv.elementStyles ?? {}).length)
      projectSharedSingleLineCvBaseline(model.cv, interior.cvPageFlow);
    if (part === "cv" && interior?.cvPageFlow &&
        import.meta.env.VITE_CV_FLOW_AUTHORED_ONE_LINE_PRACTICE_FIT_LAB === "1" &&
        ["brief","colorful"].includes(String(source.cv.design.template)) &&
        !source.cv.design.useElements && !source.settings.margins?.cv && source.settings.cvSectionGapMm == null &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")) &&
        !Object.keys(source.cv.elementStyles ?? {}).length)
      projectAuthoredOneLinePracticeFit(model.cv, interior.cvPageFlow);
    if (part === "cv" && interior?.cvPageFlow &&
        import.meta.env.VITE_CV_FLOW_AUTHORED_TWO_LINE_PRACTICE_TITLE_LAB === "1" &&
        String(source.cv.design.template) === "studio" &&
        !source.cv.design.useElements && !source.settings.margins?.cv && source.settings.cvSectionGapMm == null &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")) &&
        !Object.keys(source.cv.elementStyles ?? {}).length)
      projectAuthoredTwoLinePracticeTitle(model.cv,interior.cvPageFlow);
    if (part === "cv" && interior?.cvPageFlow &&
        import.meta.env.VITE_CV_FLOW_SHARED_MULTI_PAGE_INK_LAB === "1" &&
        !source.cv.design.useElements && !source.settings.margins?.cv &&
        source.settings.cvSectionGapMm == null &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")) &&
        !Object.keys(source.cv.elementStyles ?? {}).length)
      projectSharedMultiPageCvInk(model.cv,interior.cvPageFlow,String(source.cv.design.template));
    if (part === "cv" && interior?.cvPageFlow &&
        import.meta.env.VITE_CV_FLOW_MEASURED_NEON_CONTINUATION_INSET_LAB === "1" &&
        String(source.cv.design.template) === "neon" && !source.cv.design.useElements &&
        !source.settings.margins?.cv && source.settings.cvSectionGapMm == null &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")) &&
        !Object.keys(source.cv.elementStyles ?? {}).length)
      projectMeasuredNeonContinuationInset(model.cv,interior.cvPageFlow);
    if (part === "cv" && interior?.cvPageFlow &&
        import.meta.env.VITE_CV_FLOW_NEON_OPENING_CONTACT_INK_LAB === "1" &&
        source.cv.design.template === "neon" && !source.cv.design.useElements &&
        !source.settings.margins?.cv && source.settings.cvSectionGapMm == null &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")) &&
        !Object.keys(source.cv.elementStyles ?? {}).length)
      projectNeonOpeningContactInk(model.cv,interior.cvPageFlow);
    if (part === "cv" && sidebar && interior?.cvPageFlow?.pages === 1 &&
        import.meta.env.VITE_CV_FLOW_TERRACOTTA_MEASURED_GRID_LAB === "1" &&
        String(source.cv.design.template)==="terracotta" &&
        !source.cv.design.useElements && !source.cv.design.paperColor &&
        !Object.keys(source.cv.design.colors).length && !source.settings.margins?.cv &&
        source.settings.cvSectionGapMm==null && !Object.keys(source.cv.elementStyles??{}).length &&
        !Object.keys(source.settings.fieldStyles??{}).some(id=>id.startsWith("cv.")))
      projectTerracottaReadingGrid(model.cv,sidebar);
    if (part === "cv" && interior?.cvPageFlow?.pages === 1 &&
        import.meta.env.VITE_CV_FLOW_LONG_CLASSIC_NAME_SIZE_LAB === "1" &&
        ["citrus","serioes"].includes(String(source.cv.design.template)) &&
        !source.cv.design.useElements && !source.settings.margins?.cv &&
        source.settings.cvSectionGapMm==null && !Object.keys(source.cv.elementStyles??{}).length &&
        !Object.keys(source.settings.fieldStyles??{}).some(id=>id.startsWith("cv.")))
      projectLongClassicStockNameSize(model.cv,interior.cvPageFlow.reservedStockNameOptics);
    if (part==="cv" && interior?.cvPageFlow?.modernClassicMasthead &&
        import.meta.env.VITE_CV_FLOW_MODERN_CLASSIC_MASTHEAD_LAB === "1" &&
        source.cv.design.template==="modern" && !source.cv.design.useElements &&
        !source.settings.margins?.cv && source.settings.cvSectionGapMm==null &&
        !Object.keys(source.cv.elementStyles??{}).length &&
        !Object.keys(source.settings.fieldStyles??{}).some(id=>id.startsWith("cv.")))
      projectModernClassicMastheadInk(model.cv,interior.cvPageFlow.modernClassicMasthead);
    if (part==="cv" && interior?.cvPageFlow &&
        import.meta.env.VITE_CV_FLOW_BRIEF_CONTACT_OPTICAL_BAND_LAB === "1" &&
        source.cv.design.template==="brief" && !source.cv.design.useElements &&
        !source.cv.data.person.foto && !source.settings.margins?.cv &&
        source.settings.cvSectionGapMm==null &&
        ([ "sprachen", "staerken", "hobbys" ] as const).every(key=>{
          const lane=cvSectionLayout(source.cv.data,key);
          return lane.positioning==="flow" && lane.packing==="masonry" && lane.width==="half";
        }) &&
        !Object.keys(source.cv.elementStyles??{}).length &&
        !Object.keys(source.settings.fieldStyles??{}).some(id=>id.startsWith("cv.")))
      projectMeasuredBriefContactBand(model.cv,interior.cvPageFlow);
    if (part==="cv" && interior?.cvPageFlow &&
        import.meta.env.VITE_CV_FLOW_LEDGER_CONTINUATION_INK_LAB === "1" &&
        String(source.cv.design.template)==="ledger" && !source.cv.design.useElements &&
        !source.settings.margins?.cv && source.settings.cvSectionGapMm==null &&
        !Object.keys(source.cv.elementStyles??{}).length &&
        !Object.keys(source.settings.fieldStyles??{}).some(id=>id.startsWith("cv.")))
      projectLedgerContinuationInk(model.cv,interior.cvPageFlow,
        import.meta.env.VITE_CV_FLOW_LEDGER_COMPACT_PALETTE_LAB==="1" &&
          import.meta.env.VITE_CV_FLOW_LEDGER_CUSTOM_CONTINUATION_LAB==="1");
    if (part === "cv" && source.cv.design.template === "modern" && interior?.cvPageFlow &&
        import.meta.env.VITE_CV_FLOW_MEASURED_MODERN_PRACTICE_ADVANCE_LAB === "1" &&
        !source.cv.design.useElements && !source.cv.data.person.foto && !source.settings.margins?.cv &&
        source.settings.cvSectionGapMm == null &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")) &&
        !Object.keys(source.cv.elementStyles ?? {}).length)
      projectMeasuredModernPracticeAdvance(model.cv, interior.cvPageFlow);
    if (part === "cv" && source.cv.design.template === "modern" && interior?.cvPageFlow &&
        import.meta.env.VITE_CV_FLOW_MODERN_CONTINUATION_RULE_PAINT_LAB === "1" &&
        source.cv.data.person.foto && !source.cv.design.useElements && !source.settings.margins?.cv &&
        source.settings.cvSectionGapMm == null &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")) &&
        !Object.keys(source.cv.elementStyles ?? {}).length)
      projectModernSidebarContinuationRulePaint(model.cv, interior.cvPageFlow);
    if (part === "cv" && interior?.cvPageFlow?.continuationListIndent &&
        import.meta.env.VITE_CV_FLOW_CONTINUATION_LIST_INDENT_LAB === "1" &&
        ["modern", "brief", "studio3"].includes(String(source.cv.design.template)) &&
        !source.cv.design.useElements && !source.settings.margins?.cv && source.settings.cvSectionGapMm == null &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")) &&
        !Object.keys(source.cv.elementStyles ?? {}).length)
      projectMeasuredContinuationListIndent(model.cv, interior.cvPageFlow.continuationListIndent);
    if (part === "cv" && interior?.cvPageFlow?.continuationListIndent &&
        import.meta.env.VITE_CV_FLOW_CONTINUATION_IDENTITY_ADVANCE_LAB === "1")
      projectStockContinuationIdentityAdvance(model.cv, interior.cvPageFlow);
    if (part === "cv" && interior?.cvPageFlow &&
        import.meta.env.VITE_CV_FLOW_CLASSIC_PAIRED_CONTACT_INK_LAB === "1" &&
        !source.cv.design.useElements && !source.settings.margins?.cv && source.settings.cvSectionGapMm == null &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")) &&
        !Object.keys(source.cv.elementStyles ?? {}).length)
      projectClassicPairedContactInk(model.cv,interior.cvPageFlow,String(source.cv.design.template));
    if (part==="cv" && interior?.cvPageFlow &&
        import.meta.env.VITE_CV_FLOW_STOCK_OPENING_RULE_PAINT_LAB === "1" &&
        !source.cv.design.useElements && !source.settings.margins?.cv && source.settings.cvSectionGapMm == null &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")) &&
        !Object.keys(source.cv.elementStyles ?? {}).length)
      projectStockOpeningRulePaint(model.cv,interior.cvPageFlow,String(source.cv.design.template));
    if (part==="cv" && interior?.cvPageFlow &&
        import.meta.env.VITE_CV_FLOW_FINAL_BRIEF_INLINE_RULE_FIT_LAB==="1" &&
        source.cv.design.template==="brief" && !source.cv.design.useElements &&
        !source.settings.margins?.cv && source.settings.cvSectionGapMm == null &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id=>id.startsWith("cv.")) &&
        !Object.keys(source.cv.elementStyles ?? {}).length)
      projectFinalBriefInlineRuleFit(model.cv,interior.cvPageFlow);
    if(part==="cv" && interior?.cvPageFlow &&
       import.meta.env.VITE_CV_FLOW_EDEL_DARK_INLINE_RAILS_LAB==="1" &&
       String(source.cv.design.template)==="edelDark" &&
       !source.cv.design.useElements && !source.cv.design.paperColor && !source.cv.design.sectionTitlePill &&
       !source.settings.margins?.cv && source.settings.cvSectionGapMm == null &&
       !Object.keys(source.settings.fieldStyles??{}).some(id=>id.startsWith("cv.")) &&
       !Object.keys(source.cv.elementStyles??{}).length)
      projectFinalEdelDarkInlineRails(model.cv,interior.cvPageFlow);
    if(part==="cv" && interior?.cvPageFlow &&
       import.meta.env.VITE_CV_FLOW_BRIEF_FLAT_INLINE_RULES_LAB==="1" &&
       source.cv.design.template==="brief" &&
       !source.cv.design.useElements && !source.cv.design.paperColor && !source.cv.design.sectionTitlePill &&
       !source.settings.margins?.cv && source.settings.cvSectionGapMm == null &&
       !Object.keys(source.settings.fieldStyles??{}).some(id=>id.startsWith("cv.")) &&
       !Object.keys(source.cv.elementStyles??{}).length)
      projectFinalBriefFlatInlineRules(model.cv,interior.cvPageFlow);
    if(part==="cv" && interior?.cvPageFlow &&
       import.meta.env.VITE_CV_FLOW_VERLAUF_THREE_RULE_PHASE_LAB==="1" &&
       String(source.cv.design.template)==="verlauf3" &&
       !source.cv.design.useElements && !source.cv.design.paperColor &&
       !source.settings.margins?.cv && source.settings.cvSectionGapMm == null &&
       !Object.keys(source.settings.fieldStyles??{}).some(id=>id.startsWith("cv.")) &&
       !Object.keys(source.cv.elementStyles??{}).length)
      projectFinalVerlaufThreeRulePhase(model.cv,interior.cvPageFlow);
    if (part==="cv" && interior?.cvPageFlow &&
        import.meta.env.VITE_CV_FLOW_STOCK_IDENTITY_ADVANCE_LAB === "1" &&
        !source.cv.design.useElements && !source.settings.margins?.cv && source.settings.cvSectionGapMm == null &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")) &&
        !Object.keys(source.cv.elementStyles ?? {}).length)
      projectStockIdentityAdvance(model.cv,interior.cvPageFlow,String(source.cv.design.template));
    if (part === "cv" && interior?.cvPageFlow &&
        import.meta.env.VITE_CV_FLOW_STABLE_TWO_PAGE_OPENING_RUBRIC_LAB === "1" &&
        ["prism", "orbit"].includes(source.cv.design.template) &&
        !source.cv.design.useElements && !source.cv.design.sectionTitlePill &&
        !source.settings.margins?.cv && source.settings.cvSectionGapMm == null &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")) &&
        !Object.keys(source.cv.elementStyles ?? {}).length)
      stabilizeTwoPageOpeningRubricPitch(model.cv, interior.cvPageFlow);
    if (part === "cv" && interior?.cvPageFlow &&
        import.meta.env.VITE_CV_FLOW_REVIEW_SHARED_OPENING_RUBRIC_PITCH_LAB === "1" &&
        ["sunrise", "edge", "warm2", "warm3", "ribbon", "cove"].includes(String(source.cv.design.template)) &&
        !source.cv.data.person.foto && !source.cv.design.useElements && !source.cv.design.sectionTitlePill &&
        !source.settings.margins?.cv && source.settings.cvSectionGapMm == null &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")) &&
        !Object.keys(source.cv.elementStyles ?? {}).length)
      stabilizeTwoPageOpeningRubricPitch(
        model.cv,
        interior.cvPageFlow,
        ["sunrise", "edge"].includes(String(source.cv.design.template)) ? "stock-large" : "standard",
      );
    if (part === "cv" && interior?.cvPageFlow &&
        import.meta.env.VITE_CV_FLOW_REVIEW_BRIEF_BIRTH_PITCH_LAB === "1" &&
        String(source.cv.design.template) === "brief" &&
        !source.cv.data.person.foto && !source.cv.design.useElements && !source.cv.design.sectionTitlePill &&
        !source.settings.margins?.cv && source.settings.cvSectionGapMm == null &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")) &&
        !Object.keys(source.cv.elementStyles ?? {}).length)
      stabilizeMeasuredBriefBirthPitch(model.cv, interior.cvPageFlow);
    if (part === "cv" && interior?.cvPageFlow &&
        import.meta.env.VITE_CV_FLOW_DENSE_SINGLE_OPENING_CADENCE_LAB === "1" &&
        ["prism", "orbit", "aurora"].includes(source.cv.design.template) &&
        !source.cv.data.person.foto && !source.cv.design.useElements && !source.cv.design.sectionTitlePill &&
        !source.settings.margins?.cv && source.settings.cvSectionGapMm == null &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")) &&
        !Object.keys(source.cv.elementStyles ?? {}).length)
      projectDenseSingleLineOpeningCadence(model.cv,interior.cvPageFlow);
    if (part==="cv" && interior?.cvPageFlow &&
         import.meta.env.VITE_CV_FLOW_TWO_PAGE_DATE_LABEL_PITCH_LAB==="1" &&
         ["klassisch","edel","pastell","welle","monoLuxe"].includes(source.cv.design.template) &&
         !source.cv.data.person.foto && !source.cv.design.useElements && !source.cv.design.sectionTitlePill &&
         !source.settings.margins?.cv && source.settings.cvSectionGapMm==null &&
         !Object.keys(source.settings.fieldStyles??{}).some(id=>id.startsWith("cv.")) &&
         !Object.keys(source.cv.elementStyles??{}).length) {
      const fixed=stabilizeTwoPageDateLabel(model.cv,interior.cvPageFlow);
      if (String(source.cv.design.template)!=="monoLuxe") restoreTwoPageShortDatedPitch(model.cv,interior.cvPageFlow,
        String(source.cv.design.template)==="pastell");
      else if (fixed && import.meta.env.VITE_CV_FLOW_REVIEW_MONO_TWO_PAGE_NAME_LAB==="1")
        alignTwoPageMonoName(model.cv,interior.cvPageFlow);
    }
    if (part==="cv" && interior?.cvPageFlow &&
         import.meta.env.VITE_CV_FLOW_REVIEW_CONTINUATION_ORIGIN_LAB==="1" &&
         ["citrus","neon","verlauf"].includes(source.cv.design.template) &&
         !source.cv.data.person.foto && !source.cv.design.useElements && !source.cv.design.sectionTitlePill &&
         !source.settings.margins?.cv && source.settings.cvSectionGapMm==null &&
         !Object.keys(source.settings.fieldStyles??{}).some(id=>id.startsWith("cv.")) &&
         !Object.keys(source.cv.elementStyles??{}).length)
      projectContinuationBodyOrigin(model.cv,interior.cvPageFlow);
    if (part==="cv" && interior?.cvPageFlow &&
         import.meta.env.VITE_CV_FLOW_REVIEW_TWO_PAGE_HERO_SCHOOL_LAB==="1" &&
         !source.cv.data.person.foto && !source.cv.design.useElements && !source.cv.design.sectionTitlePill &&
         !source.settings.margins?.cv && source.settings.cvSectionGapMm==null &&
         !Object.keys(source.settings.fieldStyles??{}).some(id=>id.startsWith("cv.")) &&
         !Object.keys(source.cv.elementStyles??{}).length)
      projectTwoPageHeroSchoolLead(model.cv,interior.cvPageFlow,String(source.cv.design.template));
    if (part==="cv" && interior?.cvPageFlow &&
         import.meta.env.VITE_CV_FLOW_REVIEW_CONTACT_TAIL_TWO_PAGE_LAB==="1" &&
         ["human","studio"].includes(source.cv.design.template) &&
         !source.cv.data.person.foto && !source.cv.design.useElements && !source.cv.design.sectionTitlePill &&
         !source.settings.margins?.cv && source.settings.cvSectionGapMm==null &&
         !Object.keys(source.settings.fieldStyles??{}).some(id=>id.startsWith("cv.")) &&
         !Object.keys(source.cv.elementStyles??{}).length)
      alignTwoPageStockContactTail(model.cv,interior.cvPageFlow);
    if (part==="cv" && interior?.cvPageFlow &&
         import.meta.env.VITE_CV_FLOW_REVIEW_PRACTICE_NATIVE_WIDTH_LAB==="1" &&
         ["brief","colorful","edge","violetPulse","warm2","verlauf2"].includes(source.cv.design.template) &&
         !source.cv.data.person.foto && !source.cv.design.useElements && !source.cv.design.sectionTitlePill &&
         !source.settings.margins?.cv && source.settings.cvSectionGapMm==null &&
         !Object.keys(source.settings.fieldStyles??{}).some(id=>id.startsWith("cv.")) &&
         !Object.keys(source.cv.elementStyles??{}).length)
      projectTwoPagePracticeNativeWidth(model.cv,interior.cvPageFlow);
    // A native line-width fit owns the run before the optical baseline passes.
    if (part==="cv" && interior?.cvPageFlow &&
        String(source.cv.design.template)==="edge" && import.meta.env.VITE_CV_FLOW_EDGE_BOUNDED_PRACTICE_WRAP_LAB==="1" &&
        !source.cv.design.useElements && !source.cv.design.sectionTitlePill &&
        !source.settings.margins?.cv && source.settings.cvSectionGapMm==null &&
        !Object.keys(source.cv.elementStyles??{}).length &&
        !Object.keys(source.settings.fieldStyles??{}).some(id=>id.startsWith("cv.")))
      projectMeasuredWidePracticeRows(model.cv,interior.cvPageFlow,291);
    if (part==="cv" && interior?.cvPageFlow &&
         import.meta.env.VITE_CV_FLOW_REVIEW_UNIFORM_DATED_CADENCE_LAB==="1" &&
         ["gallery","studio3","citrus"].includes(source.cv.design.template) &&
         !source.cv.data.person.foto && !source.cv.design.useElements && !source.cv.design.sectionTitlePill &&
         !source.settings.margins?.cv && source.settings.cvSectionGapMm==null &&
         !Object.keys(source.settings.fieldStyles??{}).some(id=>id.startsWith("cv.")) &&
         !Object.keys(source.cv.elementStyles??{}).length) {
      const id=String(source.cv.design.template);
      const before=walkBlocks(model.cv.blocks).filter(b=>b.kind==="paragraph")
        .flatMap(p=>p.runs.map(run=>({run,style:run.style})));
      if(id==="studio3")projectTwoPagePracticeNativeWidth(model.cv,interior.cvPageFlow);
      const patched=before.some(x=>x.style!==x.run.style);
      if((id==="gallery" || id==="citrus" || patched) && !projectUniformTwoPageDatedCadence(model.cv,interior.cvPageFlow,id))
        for(const {run,style}of before)run.style=style;
    }
    const reviewGradientOpening = import.meta.env.VITE_CV_FLOW_GRADIENT_VARIATION_INK_LAB==="1" &&
      ["verlauf2","verlauf3"].includes(String(source.cv.design.template));
    if (part==="cv" && interior?.cvPageFlow &&
         import.meta.env.VITE_CV_FLOW_REVIEW_OPENING_GLYPH_LAB==="1" &&
         (!source.cv.data.person.foto || reviewGradientOpening) && !source.cv.design.useElements &&
         !source.cv.design.sectionTitlePill && !source.settings.margins?.cv && source.settings.cvSectionGapMm==null &&
         !Object.keys(source.settings.fieldStyles??{}).some(id=>id.startsWith("cv.")) &&
         !Object.keys(source.cv.elementStyles??{}).length)
      alignMeasuredTwoPageOpeningGlyph(model.cv,interior.cvPageFlow,source.cv.design.template,
        reviewGradientOpening && !!source.cv.data.person.foto);
    if (part==="cv" && interior?.cvPageFlow &&
         import.meta.env.VITE_CV_FLOW_REVIEW_CONTINUATION_TOP_PHASE_LAB==="1" &&
         !source.cv.data.person.foto && !source.cv.design.useElements && !source.cv.design.sectionTitlePill &&
         !source.settings.margins?.cv && source.settings.cvSectionGapMm==null &&
         !Object.keys(source.settings.fieldStyles??{}).some(id=>id.startsWith("cv.")) &&
         !Object.keys(source.cv.elementStyles??{}).length)
      if(projectMeasuredContinuationTopPhase(model.cv,interior.cvPageFlow,source.cv.design.template) &&
         import.meta.env.VITE_CV_FLOW_REVIEW_CONTINUATION_READING_WIDTH_LAB==="1")
        projectMeasuredContinuationReadingWidth(model.cv,interior.cvPageFlow,
          String(source.cv.design.template) === "horizon" &&
          import.meta.env.VITE_CV_FLOW_HORIZON_NATIVE_LIST_TRACK_LAB === "1");
    if (part === "cv" && interior?.cvPageFlow &&
        import.meta.env.VITE_CV_FLOW_REVIEW_TWO_PAGE_TITLE_ADVANCE_LAB === "1" &&
        ["blockig", "edge", "horizon"].includes(source.cv.design.template) &&
        !source.cv.data.person.foto && !source.cv.design.useElements && !source.cv.design.sectionTitlePill &&
        !source.settings.margins?.cv && source.settings.cvSectionGapMm == null &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")) &&
        !Object.keys(source.cv.elementStyles ?? {}).length)
      projectMeasuredTwoPageTitleAdvance(model.cv, interior.cvPageFlow);
    if (part === "cv" && interior?.cvPageFlow &&
        import.meta.env.VITE_CV_FLOW_REVIEW_TWO_PAGE_OPENING_GAP_LAB === "1" &&
        source.cv.design.template === "blockig" && !source.cv.data.person.foto &&
        !source.cv.design.useElements && !source.cv.design.sectionTitlePill &&
        !source.settings.margins?.cv && source.settings.cvSectionGapMm == null &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")) &&
        !Object.keys(source.cv.elementStyles ?? {}).length)
      projectMeasuredTwoPageOpeningGap(model.cv,interior.cvPageFlow);
    if (part === "cv" && interior?.cvPageFlow &&
        import.meta.env.VITE_CV_FLOW_REVIEW_TWO_PAGE_TAIL_WRAP_LAB === "1" &&
        ["sunrise", "diagonal"].includes(source.cv.design.template) &&
        !source.cv.data.person.foto && !source.cv.design.useElements && !source.cv.design.sectionTitlePill &&
        !source.settings.margins?.cv && source.settings.cvSectionGapMm == null &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")) &&
        !Object.keys(source.cv.elementStyles ?? {}).length)
      projectTwoPagePracticeNativeWidth(model.cv,interior.cvPageFlow,true,
        String(source.cv.design.template) === "sunrise" && wordTextFont === "Trebuchet MS" &&
        import.meta.env.VITE_CV_FLOW_SUNRISE_NARROW_TAIL_INK_LAB === "1");
    if (part === "cv" && interior?.cvPageFlow &&
        import.meta.env.VITE_CV_FLOW_REVIEW_SHARED_PRACTICE_LEAD_LAB === "1" &&
        ["horizon", "violetPulse", "verlauf2", "verlauf3"].includes(String(source.cv.design.template)) &&
        !source.cv.data.person.foto && !source.cv.design.useElements && !source.cv.design.sectionTitlePill &&
        !source.settings.margins?.cv && source.settings.cvSectionGapMm == null &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")) &&
        !Object.keys(source.cv.elementStyles ?? {}).length)
      projectMeasuredOpeningPracticeLead(model.cv, interior.cvPageFlow);
    if (part === "cv" && interior?.cvPageFlow &&
        import.meta.env.VITE_CV_FLOW_REVIEW_OPENING_LEAD_FAMILY_LAB === "1" &&
        !source.cv.data.person.foto && !source.cv.design.useElements && !source.cv.design.sectionTitlePill &&
        !source.settings.margins?.cv && source.settings.cvSectionGapMm == null &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")) &&
        !Object.keys(source.cv.elementStyles ?? {}).length) {
      const template = String(source.cv.design.template);
      if (["freundlich", "sonne"].includes(template))
        projectMeasuredOpeningPracticeLead(model.cv, interior.cvPageFlow, "compact");
      else if (["glow", "gallery"].includes(template))
        projectMeasuredOpeningPracticeLead(model.cv, interior.cvPageFlow);
      else if (["colorful", "human", "terracotta", "studio"].includes(template))
        projectMeasuredOpeningPracticeLead(model.cv, interior.cvPageFlow, "reduce");
    }
    if (part === "cv" && interior?.cvPageFlow &&
        import.meta.env.VITE_CV_FLOW_REVIEW_CONTACT_SCHOOL_WINDOW_LAB === "1" &&
        ["verlauf2", "verlauf3"].includes(String(source.cv.design.template)) &&
        !source.cv.data.person.foto && !source.cv.design.useElements && !source.cv.design.sectionTitlePill &&
        !source.settings.margins?.cv && source.settings.cvSectionGapMm == null &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")) &&
        !Object.keys(source.cv.elementStyles ?? {}).length)
      projectTwoPageContactSchoolWindow(model.cv, interior.cvPageFlow);
    if (part === "cv" && interior?.cvPageFlow &&
        import.meta.env.VITE_CV_FLOW_REVIEW_CONTINUATION_BODY_INK_LAB === "1" &&
        ["colorful", "blockig"].includes(String(source.cv.design.template)) &&
        !source.cv.data.person.foto && !source.cv.design.useElements && !source.cv.design.sectionTitlePill &&
        !source.settings.margins?.cv && source.settings.cvSectionGapMm == null &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")) &&
        !Object.keys(source.cv.elementStyles ?? {}).length)
      projectTwoPageContinuationBodyInk(model.cv,interior.cvPageFlow,
        source.cv.design.template === "colorful" ? "broad" : "broadEarly");
    if (part === "cv" && interior?.cvPageFlow &&
        import.meta.env.VITE_CV_FLOW_REVIEW_OPENING_PRACTICE_INK_LAB === "1" &&
        ["verlauf2", "verlauf3", "edge"].includes(String(source.cv.design.template)) &&
        !source.cv.data.person.foto && !source.cv.design.useElements && !source.cv.design.sectionTitlePill &&
        !source.settings.margins?.cv && source.settings.cvSectionGapMm == null &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")) &&
        !Object.keys(source.cv.elementStyles ?? {}).length)
      projectTwoPageOpeningPracticeInk(model.cv, interior.cvPageFlow,
        String(source.cv.design.template) === "edge" ? "narrowEarlyDate" : "broadCompact");
    if (part === "cv" && interior?.cvPageFlow &&
        import.meta.env.VITE_CV_FLOW_SUNRISE_STOCK_OPENING_PRACTICE_LAB === "1" &&
        String(source.cv.design.template) === "sunrise" && !source.cv.data.person.foto &&
        !source.cv.design.useElements && !source.cv.design.sectionTitlePill &&
        !source.settings.margins?.cv && source.settings.cvSectionGapMm == null &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")) &&
        !Object.keys(source.cv.elementStyles ?? {}).length)
      projectTwoPageOpeningPracticeInk(model.cv, interior.cvPageFlow, "sunriseStock");
    if (part === "cv" && interior?.cvPageFlow &&
        import.meta.env.VITE_CV_FLOW_MEASURED_OPENING_DESCRIPTION_PHASE_LAB === "1" &&
        ["studio3", "horizon"].includes(String(source.cv.design.template)) &&
        !source.cv.data.person.foto && !source.cv.design.useElements && !source.cv.design.sectionTitlePill &&
        !source.settings.margins?.cv && source.settings.cvSectionGapMm == null &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")) &&
        !Object.keys(source.cv.elementStyles ?? {}).length)
      projectTwoPageOpeningPracticeInk(model.cv, interior.cvPageFlow,
        String(source.cv.design.template) === "studio3" ? "studio3Description" : "horizonDescription");
    if (part === "cv" && interior?.cvPageFlow && wordTextFont === "Trebuchet MS" &&
        import.meta.env.VITE_CV_OPENING_PRACTICE_DATE_LINE_LAB === "1" &&
        ["freundlich", "citrus", "glow", "horizon", "warm2"].includes(String(source.cv.design.template)) &&
        !source.cv.data.person.foto && !source.cv.design.useElements && !source.cv.design.sectionTitlePill &&
        !source.settings.margins?.cv && source.settings.cvSectionGapMm == null &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")) &&
        !Object.keys(source.cv.elementStyles ?? {}).length)
      projectTwoPageOpeningPracticeInk(model.cv, interior.cvPageFlow, "measuredDateLine");
    if (part==="cv" && interior?.cvPageFlow && wordTextFont==="Trebuchet MS" &&
        import.meta.env.VITE_CV_NEUTRAL_DATE_PHASE_PILOT==="1" &&
        ["warm3","prism","orbit","ribbon"].includes(String(source.cv.design.template)) &&
        !source.cv.data.person.foto && !source.cv.design.useElements && !source.cv.design.sectionTitlePill &&
        !source.settings.margins?.cv && source.settings.cvSectionGapMm==null &&
        !Object.keys(source.settings.fieldStyles??{}).some(id=>id.startsWith("cv.")) &&
        !Object.keys(source.cv.elementStyles??{}).length)
      projectTwoPageOpeningPracticeInk(model.cv,interior.cvPageFlow,"neutralExactDateLine");
    if (part === "cv" && interior?.cvPageFlow &&
        import.meta.env.VITE_CV_FLOW_REVIEW_NEON_CONTINUATION_OPTICS_LAB === "1" &&
        ["neon", "modern", "violetPulse", "studio3", "warm3", "ribbon", "freundlich"].includes(String(source.cv.design.template)) &&
        !source.cv.data.person.foto && !source.cv.design.useElements && !source.cv.design.sectionTitlePill &&
        !source.settings.margins?.cv && source.settings.cvSectionGapMm == null &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")) &&
        !Object.keys(source.cv.elementStyles ?? {}).length)
      projectNeonContinuationOptics(model.cv, interior.cvPageFlow,
        source.cv.design.template as "neon" | "modern" | "violetPulse" | "studio3" | "warm3" | "ribbon" | "freundlich");
    if (part === "cv" && interior?.cvPageFlow &&
        import.meta.env.VITE_CV_FLOW_REVIEW_PAIRED_OPENING_ROLE_OPTICS_LAB === "1" &&
        ["klassisch", "colorful", "edelDark", "blockig", "edge", "studio", "violetPulse", "terracotta", "human"].includes(String(source.cv.design.template)) &&
        !source.cv.data.person.foto && !source.cv.design.useElements && !source.cv.design.sectionTitlePill &&
        !source.settings.margins?.cv && source.settings.cvSectionGapMm == null &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")) &&
        !Object.keys(source.cv.elementStyles ?? {}).length)
      projectPairedOpeningRoleOptics(model.cv, interior.cvPageFlow,
        source.cv.design.template as "klassisch" | "colorful" | "edelDark" | "blockig" | "edge" | "studio" | "violetPulse" | "terracotta" | "human");
    if (part === "cv" && interior?.cvPageFlow &&
        import.meta.env.VITE_CV_FLOW_RECONCILED_OPENING_TITLE_ADVANCE_LAB === "1" &&
        ["welle", "monoLuxe", "edelDark", "violetPulse"].includes(String(source.cv.design.template)) &&
        !source.cv.data.person.foto && !source.cv.design.useElements && !source.cv.design.sectionTitlePill &&
        !source.settings.margins?.cv && source.settings.cvSectionGapMm == null &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")) &&
        !Object.keys(source.cv.elementStyles ?? {}).length)
      projectReconciledOpeningTitleAdvance(model.cv, interior.cvPageFlow,
        source.cv.design.template as "welle" | "monoLuxe" | "edelDark" | "violetPulse",
        wordTextFont === "Trebuchet MS" && import.meta.env.VITE_CV_FLOW_EDEL_PRACTICE_TITLE_INK_LAB === "1");
    if (part === "cv" && interior?.cvPageFlow &&
        import.meta.env.VITE_CV_FLOW_CITRUS_SCHOOL_DESCRIPTION_LAB === "1" &&
        String(source.cv.design.template) === "citrus" && !source.cv.data.person.foto &&
        !source.cv.design.useElements && !source.cv.design.sectionTitlePill &&
        !source.settings.margins?.cv && source.settings.cvSectionGapMm == null &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")) &&
        !Object.keys(source.cv.elementStyles ?? {}).length)
      projectCitrusOpeningSchoolDescription(model.cv, interior.cvPageFlow);
    if (part === "cv" && interior?.cvPageFlow &&
        import.meta.env.VITE_CV_FLOW_CITRUS_PRACTICE_TITLE_DRIFT_LAB === "1" &&
        String(source.cv.design.template) === "citrus" && !source.cv.data.person.foto &&
        !source.cv.design.useElements && !source.cv.design.sectionTitlePill &&
        !source.settings.margins?.cv && source.settings.cvSectionGapMm == null &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")) &&
        !Object.keys(source.cv.elementStyles ?? {}).length)
      projectCitrusPracticeTitleDrift(model.cv, interior.cvPageFlow);
    if (part === "cv" && interior?.cvPageFlow &&
        import.meta.env.VITE_CV_FRIENDLY_TITLE_PHASE_LAB === "1" &&
        source.cv.design.template === "freundlich" && !source.cv.data.person.foto &&
        !source.cv.design.useElements && !source.cv.design.sectionTitlePill &&
        !source.settings.margins?.cv && source.settings.cvSectionGapMm == null &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")) &&
        !Object.keys(source.cv.elementStyles ?? {}).length)
      projectCitrusPracticeTitleDrift(model.cv, interior.cvPageFlow, "friendly");
    if (part === "cv" && interior?.cvPageFlow &&
        import.meta.env.VITE_CV_BLOCKIG_MIXED_TITLE_PHASE_LAB === "1" &&
        source.cv.design.template === "blockig" && !source.cv.data.person.foto &&
        !source.cv.design.useElements && !source.cv.design.sectionTitlePill &&
        !source.settings.margins?.cv && source.settings.cvSectionGapMm == null &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")) &&
        !Object.keys(source.cv.elementStyles ?? {}).length)
      projectCitrusPracticeTitleDrift(model.cv, interior.cvPageFlow, "blockig-mixed");
    if (part === "cv" && interior?.cvPageFlow &&
        import.meta.env.VITE_CV_FLOW_CITRUS_ONE_LINE_ADVANCE_LAB === "1" &&
        String(source.cv.design.template) === "citrus" && !source.cv.data.person.foto &&
        !source.cv.design.useElements && !source.cv.design.sectionTitlePill &&
        !source.settings.margins?.cv && source.settings.cvSectionGapMm == null &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")) &&
        !Object.keys(source.cv.elementStyles ?? {}).length)
      projectCitrusOneLinePracticeAdvance(model.cv, interior.cvPageFlow);
    if (part === "cv" && interior?.cvPageFlow &&
        import.meta.env.VITE_CV_FLOW_NEON_OPENING_SCHOOL_INK_LAB === "1" &&
        String(source.cv.design.template) === "neon" && !source.cv.data.person.foto &&
        !source.cv.design.useElements && !source.cv.design.sectionTitlePill &&
        !source.settings.margins?.cv && source.settings.cvSectionGapMm == null &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")) &&
        !Object.keys(source.cv.elementStyles ?? {}).length)
      projectNeonOpeningSchoolInk(model.cv, interior.cvPageFlow);
    if (part === "cv" && interior?.cvPageFlow &&
        import.meta.env.VITE_CV_FLOW_MEASURED_OPENING_DESCRIPTION_ADVANCE_LAB === "1" &&
        String(source.cv.design.template) === "edelDark" &&
        !source.cv.data.person.foto && !source.cv.design.useElements && !source.cv.design.sectionTitlePill &&
        !source.settings.margins?.cv && source.settings.cvSectionGapMm == null &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")) &&
        !Object.keys(source.cv.elementStyles ?? {}).length)
      projectMeasuredOpeningDescriptionAdvance(model.cv, interior.cvPageFlow);
    if (part === "cv" && interior?.cvPageFlow &&
        import.meta.env.VITE_CV_FLOW_PORTRAIT_PRACTICE_PITCH_LAB === "1" &&
        String(source.cv.design.template) === "terracotta" && source.cv.data.person.foto &&
        classicCvPhotoPosition(source) === "left" && !source.cv.design.useElements &&
        !source.cv.design.sectionTitlePill && !source.settings.margins?.cv &&
        source.settings.cvSectionGapMm == null &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")) &&
        !Object.keys(source.cv.elementStyles ?? {}).length)
      projectMeasuredPortraitPracticePitch(model.cv, interior.cvPageFlow);
    if (part === "cv" && interior?.cvPageFlow &&
        import.meta.env.VITE_CV_FLOW_PORTRAIT_CONTACT_ORIGIN_LAB === "1" &&
        String(source.cv.design.template) === "terracotta" && source.cv.data.person.foto &&
        classicCvPhotoPosition(source) === "left" && !source.cv.design.useElements &&
        !source.cv.design.sectionTitlePill && !source.settings.margins?.cv &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")) &&
        !Object.keys(source.cv.elementStyles ?? {}).length)
      projectMeasuredPortraitContactOrigin(model.cv, interior.cvPageFlow);
    if (part === "cv" && interior?.cvPageFlow &&
        import.meta.env.VITE_CV_FLOW_LONG_PORTRAIT_CONTACT_GRID_LAB === "1" &&
        String(source.cv.design.template) === "terracotta" && source.cv.data.person.foto &&
        classicCvPhotoPosition(source) === "left" && !source.cv.design.useElements &&
        !source.cv.design.sectionTitlePill && !source.settings.margins?.cv &&
        source.settings.cvSectionGapMm == null &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")) &&
        !Object.keys(source.cv.elementStyles ?? {}).length)
      projectLongPortraitContactGrid(model.cv, interior.cvPageFlow);
    if (part === "cv" && interior?.cvPageFlow &&
        import.meta.env.VITE_CV_FLOW_MEASURED_OPENING_SPACING_LAB === "1" &&
        !source.cv.data.person.foto && !source.cv.design.useElements && !source.cv.design.sectionTitlePill &&
        !source.settings.margins?.cv && source.settings.cvSectionGapMm == null &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")) &&
        !Object.keys(source.cv.elementStyles ?? {}).length)
      projectMeasuredOpeningLetterSpacing(model.cv, interior.cvPageFlow);
    if (part === "cv" && interior?.cvPageFlow?.pages === 2 &&
        import.meta.env.VITE_CV_FLOW_EDGE_CONTINUATION_SIGNAL_LAB === "1" &&
        String(source.cv.design.template) === "edge" && !source.cv.data.person.foto &&
        !source.cv.design.useElements && !source.settings.margins?.cv)
      projectEdgeContinuationSignal(model.cv, source.cv.design.colors);
    if (part === "cv" && interior?.cvPageFlow?.pages === 2 &&
        import.meta.env.VITE_CV_FLOW_SOLAR_REPEAT_COMPACT_LAB === "1" &&
        String(source.cv.design.template) === "sonne" &&
        !source.cv.design.useElements && !source.settings.margins?.cv)
      projectSolarContinuationSeal(model.cv);
    if (part === "cv" && interior?.cvPageFlow?.pages === 2 &&
        import.meta.env.VITE_CV_FLOW_EDGE_CONTINUATION_RULE_PAINT_LAB === "1" &&
        String(source.cv.design.template) === "edge" && !source.cv.data.person.foto &&
        !source.cv.design.useElements && !source.settings.margins?.cv)
      projectEdgeContinuationRulePaint(model.cv, interior.cvPageFlow);
    if (part === "cv" && interior?.cvPageFlow &&
        import.meta.env.VITE_CV_FLOW_DIAGONAL_CONTINUATION_RAIL_PHASE_LAB === "1" &&
        String(source.cv.design.template) === "diagonal" && !source.cv.data.person.foto &&
        !source.cv.design.useElements && !source.cv.design.sectionTitlePill && !source.settings.margins?.cv &&
        source.settings.cvSectionGapMm == null && !Object.keys(source.cv.elementStyles ?? {}).length &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")))
      projectDiagonalContinuationRulePaint(model.cv, interior.cvPageFlow,
        import.meta.env.VITE_CV_FLOW_DIAGONAL_CONTINUATION_INK_LAB === "1",
        import.meta.env.VITE_CV_FLOW_DIAGONAL_CONTINUATION_BODY_LAB === "1");
    if (part === "cv" && interior?.cvPageFlow?.pages === 2 &&
        import.meta.env.VITE_CV_FLOW_FOREST_PAIRED_RUBRIC_LAB === "1" &&
        String(source.cv.design.template) === "forestFlow" && source.cv.design.headingRule !== "none" &&
        !source.cv.design.useElements && !source.settings.margins?.cv)
      projectForestPairedRubricRules(model.cv, interior.cvPageFlow);
    if (part === "cv" && interior?.cvPageFlow?.pages === 2 &&
        import.meta.env.VITE_CV_FLOW_FOREST_PAIRED_OPENING_LAB === "1" &&
        String(source.cv.design.template) === "forestFlow" && source.cv.design.headingRule !== "none" &&
        !source.cv.data.person.foto && !source.cv.design.useElements && !source.settings.margins?.cv)
      projectForestPairedRubricRules(model.cv, interior.cvPageFlow, true);
    if (part === "cv" && interior?.cvPageFlow?.pages === 2 &&
        import.meta.env.VITE_CV_FLOW_FOREST_MEASURED_READING_LAB === "1" &&
        String(source.cv.design.template) === "forestFlow" && !source.settings.margins?.cv &&
        !source.cv.design.useElements && !Object.keys(source.cv.elementStyles ?? {}).length &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id=>id.startsWith("cv.")))
      projectForestContinuationReadingWidth(model.cv, interior.cvPageFlow);
    if (part === "cv" && interior?.cvPageFlow?.pages === 2 &&
        import.meta.env.VITE_CV_FLOW_FOREST_OPENING_METADATA_LAB === "1" &&
        String(source.cv.design.template) === "forestFlow" && !source.settings.margins?.cv &&
        !source.cv.data.person.foto && !source.cv.design.useElements &&
        !Object.keys(source.cv.elementStyles ?? {}).length &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id=>id.startsWith("cv.")))
      projectForestOpeningMetadataAdvance(model.cv, interior.cvPageFlow);
    if (part === "cv" && interior?.cvPageFlow &&
        import.meta.env.VITE_CV_FLOW_MONO_LUXE_TWO_PAGE_INLINE_RULE_LAB === "1" &&
        String(source.cv.design.template) === "monoLuxe" && !source.cv.data.person.foto &&
        !source.cv.design.useElements && !source.cv.design.sectionTitlePill && !source.settings.margins?.cv &&
        source.settings.cvSectionGapMm == null && !Object.keys(source.cv.elementStyles ?? {}).length &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")))
      projectMonoLuxeTwoPageInlineRules(model.cv, interior.cvPageFlow);
    if (part === "cv" && interior?.cvPageFlow &&
        ((import.meta.env.VITE_CV_FLOW_STOCK_TWO_PAGE_INLINE_RULE_LAB === "1" &&
         source.cv.design.template === "edel") ||
        (import.meta.env.VITE_CV_FLOW_KLASSISCH_TWO_PAGE_INLINE_RULE_LAB === "1" &&
         source.cv.design.template === "klassisch") ||
        (import.meta.env.VITE_CV_FLOW_EDEL_DARK_TWO_PAGE_INLINE_RULE_LAB === "1" &&
         String(source.cv.design.template) === "edelDark") ||
        (import.meta.env.VITE_CV_FLOW_TRADITIONAL_TWO_PAGE_INLINE_RULE_LAB === "1" &&
         ["welle","pastell"].includes(String(source.cv.design.template)))) &&
        !source.cv.data.person.foto && !source.cv.design.useElements &&
        !source.settings.margins?.cv && source.settings.cvSectionGapMm == null &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")) &&
        !Object.keys(source.cv.elementStyles ?? {}).length)
      projectStockTwoPageInlineRules(
        model.cv, interior.cvPageFlow, source.cv.design.template === "klassisch",
        String(source.cv.design.template) === "edelDark",
        ["welle","pastell"].includes(String(source.cv.design.template)),
        import.meta.env.VITE_CV_FLOW_PLAIN_OPENING_BORDER_INK_LAB === "1" &&
          ["edel","klassisch"].includes(String(source.cv.design.template)),
        import.meta.env.VITE_CV_EDEL_CONTINUATION_ROLES_AND_RULES_LAB === "1" &&
          String(source.cv.design.template) === "edel" && !source.cv.design.sectionTitlePill,
        import.meta.env.VITE_CV_KLASSISCH_CONTINUATION_FINISH_LAB === "1" &&
          String(source.cv.design.template) === "klassisch" && !source.cv.design.sectionTitlePill,
      );
    if (part === "cv" && interior?.cvPageFlow &&
        ((import.meta.env.VITE_CV_FLOW_COLORFUL_OPENING_RULE_EDGE_LAB === "1" &&
         source.cv.design.template === "colorful") ||
        (import.meta.env.VITE_CV_FLOW_PAIRED_OPENING_RULE_EDGE_LAB === "1" &&
         ["edge","sunrise"].includes(String(source.cv.design.template))) ||
        (import.meta.env.VITE_CV_FLOW_HORIZON_OPENING_RULE_EDGE_LAB === "1" &&
         String(source.cv.design.template) === "horizon") ||
        (import.meta.env.VITE_CV_MEASURED_OPENING_RAIL_CENTRES_LAB === "1" &&
         ["terracotta", "studio", "citrus", "studio2", "cove", "gallery"].includes(String(source.cv.design.template)) &&
         !source.cv.design.sectionTitlePill) ||
        (import.meta.env.VITE_CV_FLOW_ADDITIONAL_OPENING_RULE_EDGES_LAB === "1" &&
         ["human","violetPulse","diagonal"].includes(String(source.cv.design.template)))) && !source.cv.data.person.foto &&
        !source.cv.design.useElements && !source.settings.margins?.cv &&
        source.settings.cvSectionGapMm == null && !Object.keys(source.cv.elementStyles ?? {}).length &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")))
      projectMeasuredOpeningRuleEdges(
        model.cv, interior.cvPageFlow,
        !["colorful", "cove", "gallery"].includes(String(source.cv.design.template)),
        String(source.cv.design.template) === "human" ? 3.85 : undefined,
        import.meta.env.VITE_CV_MEASURED_OPENING_RAIL_CENTRES_LAB !== "1" ? "normal" :
          String(source.cv.design.template) === "studio2" ? "opposedInset" :
            ["cove", "gallery"].includes(String(source.cv.design.template)) ? "transparentLead" : "normal",
      );
    if (part === "cv" && interior?.cvPageFlow &&
        import.meta.env.VITE_CV_FLOW_STOCK_OPENING_RULE_START_LAB === "1" &&
        ["studio3","ledger"].includes(String(source.cv.design.template)) && !source.cv.data.person.foto &&
        !source.cv.design.useElements && !source.cv.design.sectionTitlePill && !source.settings.margins?.cv &&
        source.settings.cvSectionGapMm == null && !Object.keys(source.cv.elementStyles ?? {}).length &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")))
      projectMeasuredStockOpeningRuleStarts(model.cv, interior.cvPageFlow);
    if (part === "cv" && interior?.cvPageFlow &&
        import.meta.env.VITE_CV_FLOW_CITRUS_CONTINUATION_RUBRIC_LAB === "1" &&
        source.cv.design.template === "citrus" && !source.cv.data.person.foto &&
        !source.cv.design.useElements && !source.settings.margins?.cv &&
        source.settings.cvSectionGapMm == null && !Object.keys(source.cv.elementStyles ?? {}).length &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")))
      projectCitrusContinuationRuleEnd(model.cv, interior.cvPageFlow);
    if (part === "cv" && interior?.cvPageFlow &&
        import.meta.env.VITE_CV_FLOW_VERLAUF_OPENING_RULE_LEAD_LAB === "1" &&
        source.cv.design.template === "verlauf" && !source.cv.data.person.foto &&
        !source.cv.design.useElements && !source.settings.margins?.cv &&
        source.settings.cvSectionGapMm == null && !Object.keys(source.cv.elementStyles ?? {}).length &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")))
      projectVerlaufOpeningRuleLead(model.cv, interior.cvPageFlow);
    if (part === "cv" && interior?.cvPageFlow &&
        import.meta.env.VITE_CV_FLOW_PAIRED_CONTINUATION_READING_ADVANCE_LAB === "1" &&
        (["orbit","prism"].includes(String(source.cv.design.template)) ||
         (import.meta.env.VITE_CV_FLOW_WARM_CONTINUATION_READING_ADVANCE_LAB === "1" &&
          String(source.cv.design.template) === "warm2")) &&
        !source.cv.data.person.foto && !source.cv.design.useElements &&
        !source.settings.margins?.cv && source.settings.cvSectionGapMm == null &&
        !Object.keys(source.cv.elementStyles ?? {}).length &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id=>id.startsWith("cv.")))
      projectMeasuredContinuationReadingAdvance(model.cv,interior.cvPageFlow);
    if (part === "cv" && interior?.cvPageFlow &&
        import.meta.env.VITE_CV_FLOW_WARM2_IDENTITY_LABEL_WIDTH_LAB === "1" &&
        String(source.cv.design.template) === "warm2" && !source.cv.data.person.foto &&
        !source.cv.design.useElements && !source.cv.design.sectionTitlePill && !source.settings.margins?.cv &&
        source.settings.cvSectionGapMm == null && !Object.keys(source.cv.elementStyles ?? {}).length &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")))
      projectWarmTwoIdentityLabelWidths(model.cv, interior.cvPageFlow);
    if (part === "cv" && interior?.cvPageFlow &&
        import.meta.env.VITE_CV_FLOW_MEASURED_TWO_PAGE_CONTACT_DIVIDER_LAB === "1" &&
        ["edge","sunrise","blockig"].includes(String(source.cv.design.template)) &&
        !source.cv.data.person.foto && !source.cv.design.useElements && !source.settings.margins?.cv &&
        source.settings.cvSectionGapMm == null && !Object.keys(source.cv.elementStyles ?? {}).length &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id=>id.startsWith("cv.")))
      projectTwoPageContactDivider(model.cv,interior.cvPageFlow);
    if (part === "cv" && interior?.cvPageFlow &&
        import.meta.env.VITE_CV_FLOW_NARROW_EMAIL_LANE_LAB === "1" &&
        ["modern","orbit","ribbon"].includes(String(source.cv.design.template)) &&
        !source.cv.data.person.foto && !source.cv.design.useElements &&
        !source.settings.margins?.cv && source.settings.cvSectionGapMm == null &&
        !Object.keys(source.cv.elementStyles ?? {}).length &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")))
      projectTwoPageNarrowEmailLane(model.cv,interior.cvPageFlow);
    if (part === "cv" && interior?.cvPageFlow &&
        import.meta.env.VITE_CV_FLOW_SUNRISE_SCHOOL_TITLE_INK_LAB === "1" &&
        String(source.cv.design.template) === "sunrise" && !source.cv.data.person.foto &&
        !source.cv.design.useElements && !source.settings.margins?.cv &&
        source.settings.cvSectionGapMm == null && !Object.keys(source.cv.elementStyles ?? {}).length &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id=>id.startsWith("cv.")))
      projectSunriseSchoolAndTitleInk(model.cv,interior.cvPageFlow);
    if (part === "cv" && interior?.cvPageFlow &&
        import.meta.env.VITE_CV_FLOW_STOCK_TWO_PAGE_NAME_INK_LAB === "1" &&
        (["gallery", "horizon"].includes(String(source.cv.design.template)) ||
          (import.meta.env.VITE_CV_FLOW_STOCK_TWO_PAGE_EXTRA_NAME_INK_LAB === "1" &&
            ["glow","verlauf2","verlauf3"].includes(String(source.cv.design.template))) ||
          (import.meta.env.VITE_CV_FLOW_STUDIO3_MEASURED_NAME_LAB === "1" &&
            String(source.cv.design.template)==="studio3") ||
          (import.meta.env.VITE_CV_FLOW_PERIODIC_NAME_WITNESS_LAB === "1" &&
            String(source.cv.design.template)==="sunrise") ||
          (import.meta.env.VITE_CV_FLOW_COMPACT_NAME_WITNESS_LAB === "1" &&
            ["warm2","warm3","prism","orbit","ribbon"].includes(String(source.cv.design.template)))) &&
        !source.cv.data.person.foto && !source.cv.design.useElements && !source.cv.design.sectionTitlePill &&
        !source.settings.margins?.cv && source.settings.cvSectionGapMm == null &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")) &&
        !Object.keys(source.cv.elementStyles ?? {}).length)
      projectStockTwoPageNameInk(model.cv, interior.cvPageFlow, String(source.cv.design.template));
    if (part==="cv" && interior?.cvPageFlow && String(source.cv.design.template)==="prism" &&
        import.meta.env.VITE_CV_FLOW_PRISM_PHOTO_NAME_WITNESS_LAB==="1" && source.cv.data.person.foto &&
        !source.cv.design.useElements && !source.cv.design.sectionTitlePill && !source.settings.margins?.cv &&
        source.settings.cvSectionGapMm==null && !Object.keys(source.cv.elementStyles??{}).length &&
        !Object.keys(source.settings.fieldStyles??{}).some(id=>id.startsWith("cv.")))
      projectPrismPortraitNameInk(model.cv,interior.cvPageFlow);
    const stockCentreProfile=String(source.cv.design.template);
    if (part==="cv" && interior?.cvPageFlow &&
        ((import.meta.env.VITE_CV_FLOW_STOCK_CONTINUATION_RULE_CENTRE_LAB === "1" &&
          stockCentreProfile==="gallery") ||
         (import.meta.env.VITE_CV_FLOW_STUDIO2_CONTINUATION_RULE_CENTRE_LAB === "1" &&
          stockCentreProfile==="studio2")) &&
        !source.cv.data.person.foto && !source.cv.design.useElements && !source.cv.design.sectionTitlePill &&
        !source.settings.margins?.cv && source.settings.cvSectionGapMm==null &&
        !Object.keys(source.cv.elementStyles??{}).length &&
        !Object.keys(source.settings.fieldStyles??{}).some(id=>id.startsWith("cv.")))
      projectStockContinuationRuleCentre(model.cv,interior.cvPageFlow,stockCentreProfile);
    if (part==="cv" && interior?.cvPageFlow &&
        import.meta.env.VITE_CV_FLOW_TERRACOTTA_CONTINUATION_RAIL_LAB==="1" &&
        String(source.cv.design.template)==="terracotta" && !source.cv.data.person.foto &&
        !source.cv.design.useElements && !source.cv.design.sectionTitlePill && !source.settings.margins?.cv &&
        source.settings.cvSectionGapMm==null && !Object.keys(source.cv.elementStyles??{}).length &&
        !Object.keys(source.settings.fieldStyles??{}).some(id=>id.startsWith("cv.")))
      projectTerracottaContinuationRailPaint(model.cv,interior.cvPageFlow);
    if (part === "cv" && interior?.cvPageFlow?.pages === 2 &&
        import.meta.env.VITE_CV_FLOW_TERRACOTTA_CONTINUATION_READ_WIDTH_LAB === "1" &&
        String(source.cv.design.template) === "terracotta" && !source.settings.margins?.cv &&
        !source.cv.design.useElements && !Object.keys(source.cv.elementStyles ?? {}).length &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id=>id.startsWith("cv.")))
      projectTerracottaContinuationReadWidth(model.cv, interior.cvPageFlow);
    if(part==="cv"&&interior?.cvPageFlow&&String(source.cv.design.template)==="sonne"&&
       import.meta.env.VITE_CV_FLOW_SOLAR_CONTINUATION_WIDTH_LAB==="1"&&
       !source.cv.data.person.foto&&!source.cv.design.useElements&&!source.cv.design.sectionTitlePill&&
       !source.settings.margins?.cv&&source.settings.cvSectionGapMm==null&&
       !Object.keys(source.cv.elementStyles??{}).length&&
       !Object.keys(source.settings.fieldStyles??{}).some(id=>id.startsWith("cv.")))
      projectSolarContinuationWidth(model.cv,interior.cvPageFlow);
    if (part==="cv" && interior?.cvPageFlow?.stockContinuationListTracks &&
        ((import.meta.env.VITE_CV_FLOW_TERRACOTTA_BULLET_TAB_LAB==="1" &&
          String(source.cv.design.template)==="terracotta") ||
         (import.meta.env.VITE_CV_KLASSISCH_CONTINUATION_FINISH_LAB==="1" &&
          String(source.cv.design.template)==="klassisch" && !source.cv.design.sectionTitlePill) ||
         (import.meta.env.VITE_CV_FLOW_PAIRED_STOCK_BULLET_TAB_LAB==="1" &&
          ["sonne","edge","gallery"].includes(String(source.cv.design.template))) ||
         (import.meta.env.VITE_CV_FLOW_SHARED_DENSE_CONTINUATION_LIST_LAB==="1" &&
          ["human","serioes","studio"].includes(String(source.cv.design.template)))) &&
        !source.cv.design.useElements &&
        !source.settings.margins?.cv && source.settings.cvSectionGapMm==null &&
        !Object.keys(source.settings.fieldStyles??{}).some(id=>id.startsWith("cv.")) &&
        !Object.keys(source.cv.elementStyles??{}).length)
      projectMeasuredContinuationListIndent(model.cv,interior.cvPageFlow.stockContinuationListTracks,"stock");
    const denseContinuationTemplate=String(source.cv.design.template);
    if (part==="cv" && interior?.cvPageFlow &&
        import.meta.env.VITE_CV_FLOW_DENSE_CONTINUATION_ROLE_FIT_LAB==="1" &&
        (denseContinuationTemplate==="human"||denseContinuationTemplate==="serioes") &&
        !source.cv.data.person.foto&&!source.cv.design.useElements&&!source.cv.design.sectionTitlePill&&
        !source.settings.margins?.cv&&source.settings.cvSectionGapMm==null&&
        !Object.keys(source.cv.elementStyles??{}).length&&
        !Object.keys(source.settings.fieldStyles??{}).some(id=>id.startsWith("cv.")))
      projectDenseContinuationRoleFit(model.cv,interior.cvPageFlow,denseContinuationTemplate);
    if (part==="cv" && interior?.cvPageFlow?.pages===2 &&
        import.meta.env.VITE_CV_FLOW_TERRACOTTA_QUIET_PRACTICE_CADENCE_LAB==="1" &&
        String(source.cv.design.template)==="terracotta" && source.cv.design.headingRule==="none" &&
        !source.cv.data.person.foto && !source.cv.design.useElements && !source.settings.margins?.cv &&
        !source.cv.design.sectionTitlePill && source.settings.cvSectionGapMm==null &&
        !Object.keys(source.cv.elementStyles??{}).length &&
        !Object.keys(source.settings.fieldStyles??{}).some(id=>id.startsWith("cv.")))
      projectUniformTwoPageDatedCadence(model.cv,interior.cvPageFlow,"terracottaQuiet");
    if (part==="cv" && interior?.cvPageFlow &&
        import.meta.env.VITE_CV_FLOW_VERLAUF_CONTINUATION_RAIL_LAB==="1" &&
        String(source.cv.design.template)==="verlauf" && !source.cv.data.person.foto &&
        !source.cv.design.useElements && !source.cv.design.sectionTitlePill && !source.settings.margins?.cv &&
        source.settings.cvSectionGapMm==null && !Object.keys(source.cv.elementStyles??{}).length &&
        !Object.keys(source.settings.fieldStyles??{}).some(id=>id.startsWith("cv.")))
      projectVerlaufContinuationRailPaint(model.cv,interior.cvPageFlow);
    const repeatedRailTemplate=String(source.cv.design.template);
    if (part==="cv" && interior?.cvPageFlow && import.meta.env.VITE_CV_FLOW_STOCK_FOLLOWUP_INK_LAB==="1" &&
        (repeatedRailTemplate==="welle" || repeatedRailTemplate==="studio2" || repeatedRailTemplate==="citrus" ||
         (import.meta.env.VITE_CV_FLOW_STOCK_FOLLOWUP_SECOND_BATCH_LAB==="1" &&
          (repeatedRailTemplate==="brief" || repeatedRailTemplate==="aurora" ||
           repeatedRailTemplate==="glow" || repeatedRailTemplate==="monoLuxe" || repeatedRailTemplate==="pastell")) ||
          (import.meta.env.VITE_CV_FLOW_GRADIENT_FOLLOWUP_OPTICS_LAB==="1" &&
           (repeatedRailTemplate==="verlauf2" || repeatedRailTemplate==="verlauf3"))) &&
        !source.cv.data.person.foto && !source.cv.design.useElements && !source.cv.design.sectionTitlePill &&
        !source.settings.margins?.cv && source.settings.cvSectionGapMm==null &&
        !Object.keys(source.cv.elementStyles??{}).length &&
        !Object.keys(source.settings.fieldStyles??{}).some(id=>id.startsWith("cv.")))
      projectStockFollowupInk(model.cv,interior.cvPageFlow,repeatedRailTemplate);

    if (part==="cv" && interior?.cvPageFlow && import.meta.env.VITE_CV_FLOW_DIAGONAL_BOUNDED_PRACTICE_WRAP_LAB==="1" &&
        repeatedRailTemplate==="diagonal" && !source.cv.design.useElements && !source.cv.design.sectionTitlePill &&
        !source.settings.margins?.cv && source.settings.cvSectionGapMm==null &&
        !Object.keys(source.cv.elementStyles??{}).length &&
        !Object.keys(source.settings.fieldStyles??{}).some(id=>id.startsWith("cv.")))
      projectMeasuredWidePracticeRows(model.cv,interior.cvPageFlow);

    if (part==="cv" && interior?.cvPageFlow && repeatedRailTemplate==="edelDark" &&
        import.meta.env.VITE_CV_FLOW_EDEL_DARK_OPENING_TWO_LINE_LAB==="1" &&
        !source.cv.design.useElements && !source.cv.design.sectionTitlePill &&
        !source.settings.margins?.cv && source.settings.cvSectionGapMm==null &&
        !Object.keys(source.cv.elementStyles??{}).length &&
        !Object.keys(source.settings.fieldStyles??{}).some(id=>id.startsWith("cv.")))
      fitMeasuredOpeningTwoLineLane(model.cv,interior.cvPageFlow);

    if (part==="cv" && interior?.cvPageFlow &&
        (repeatedRailTemplate==="glow" || repeatedRailTemplate==="forestFlow") &&
        !source.cv.data.person.foto && !source.cv.design.useElements && !source.cv.design.sectionTitlePill &&
        !source.settings.margins?.cv && source.settings.cvSectionGapMm==null &&
        !Object.keys(source.cv.elementStyles??{}).length &&
        !Object.keys(source.settings.fieldStyles??{}).some(id=>id.startsWith("cv.")))
      projectObservedWidePracticeWrap(model.cv,interior.cvPageFlow);
    const gradientWrap=import.meta.env.VITE_CV_FLOW_GRADIENT_VARIATION_INK_LAB==="1" &&
      (repeatedRailTemplate==="verlauf2"||repeatedRailTemplate==="verlauf3") && !source.cv.data.person.foto;
    if (part==="cv" && interior?.cvPageFlow && import.meta.env.VITE_CV_FLOW_COLORFUL_WRAP_BUDGET_LAB==="1" &&
        (repeatedRailTemplate==="colorful" || gradientWrap) && !source.cv.design.useElements && !source.cv.design.sectionTitlePill &&
        !source.settings.margins?.cv && source.settings.cvSectionGapMm==null &&
        !Object.keys(source.cv.elementStyles??{}).length &&
        !Object.keys(source.settings.fieldStyles??{}).some(id=>id.startsWith("cv.")))
      projectMeasuredStockOpeningWrap(model.cv,interior.cvPageFlow,gradientWrap);

    if (part==="cv" && interior?.cvPageFlow && import.meta.env.VITE_CV_FLOW_REPEATED_CONTINUATION_RAIL_LAB==="1" &&
        (repeatedRailTemplate==="colorful" || repeatedRailTemplate==="verlauf2" || repeatedRailTemplate==="verlauf3") &&
        !source.cv.data.person.foto && !source.cv.design.useElements && !source.cv.design.sectionTitlePill &&
        !source.settings.margins?.cv && source.settings.cvSectionGapMm==null &&
        !Object.keys(source.cv.elementStyles??{}).length &&
        !Object.keys(source.settings.fieldStyles??{}).some(id=>id.startsWith("cv.")))
      projectRepeatedContinuationRail(model.cv,interior.cvPageFlow,repeatedRailTemplate==="colorful");
    const continuationRailProfile=String(source.cv.design.template);
    if (part==="cv" && interior?.cvPageFlow &&
        import.meta.env.VITE_CV_FLOW_SHARED_CONTINUATION_RAIL_PHASE_LAB==="1" &&
        (continuationRailProfile==="aurora" || continuationRailProfile==="cove" || continuationRailProfile==="sunrise") &&
        !source.cv.data.person.foto && !source.cv.design.useElements && !source.cv.design.sectionTitlePill &&
        !source.settings.margins?.cv && source.settings.cvSectionGapMm==null &&
        !Object.keys(source.cv.elementStyles??{}).length &&
        !Object.keys(source.settings.fieldStyles??{}).some(id=>id.startsWith("cv.")))
      projectSharedContinuationRailPhase(model.cv,interior.cvPageFlow,continuationRailProfile);
    const measuredOpeningTemplate=String(source.cv.design.template);
    if (part==="cv" && interior?.cvPageFlow &&
        import.meta.env.VITE_CV_FLOW_SHARED_OPENING_DESCRIPTION_PHASE_LAB==="1" &&
        ["aurora","ledger","cove"].includes(measuredOpeningTemplate) && !source.cv.data.person.foto &&
        !source.cv.design.useElements && !source.cv.design.sectionTitlePill && !source.settings.margins?.cv &&
        source.settings.cvSectionGapMm==null && !Object.keys(source.cv.elementStyles??{}).length &&
        !Object.keys(source.settings.fieldStyles??{}).some(id=>id.startsWith("cv.")))
      projectTwoPageOpeningPracticeInk(model.cv,interior.cvPageFlow,
        measuredOpeningTemplate==="aurora"?"auroraDescription":
          measuredOpeningTemplate==="ledger"?"ledgerDescription":"coveDescription");
    if (part==="cv" && interior?.cvPageFlow &&
        import.meta.env.VITE_CV_FLOW_TERMINAL_PRACTICE_SEAM_LAB==="1" &&
        String(source.cv.design.template)==="monoLuxe" &&
        !source.cv.data.person.foto && !source.cv.design.useElements && !source.cv.design.sectionTitlePill &&
        !source.settings.margins?.cv && source.settings.cvSectionGapMm==null &&
        !Object.keys(source.cv.elementStyles??{}).length &&
        !Object.keys(source.settings.fieldStyles??{}).some(id=>id.startsWith("cv.")))
      projectMeasuredTerminalPracticeSeam(model.cv,interior.cvPageFlow,wordTextFont);
    if (part==="cv" && interior?.cvPageFlow && import.meta.env.VITE_CV_FLOW_STUDIO_PRACTICE_SEAM_LAB==="1" &&
        String(source.cv.design.template)==="studio" && !source.cv.data.person.foto &&
        !source.cv.design.useElements && !source.cv.design.sectionTitlePill && !source.settings.margins?.cv &&
        source.settings.cvSectionGapMm==null && !Object.keys(source.cv.elementStyles??{}).length &&
        !Object.keys(source.settings.fieldStyles??{}).some(id=>id.startsWith("cv.")))
      projectMeasuredStudioPracticePair(model.cv,interior.cvPageFlow,wordTextFont);
    if (part==="cv" && interior?.cvPageFlow &&
        import.meta.env.VITE_CV_FLOW_LEFT_PORTRAIT_PRACTICE_SEAM_LAB==="1" &&
        String(source.cv.design.template)==="modern" && Boolean(source.cv.data.person.foto) &&
        !source.cv.design.useElements && !source.cv.design.sectionTitlePill && !source.settings.margins?.cv &&
        source.settings.cvSectionGapMm==null && !Object.keys(source.cv.elementStyles??{}).length &&
        !Object.keys(source.settings.fieldStyles??{}).some(id=>id.startsWith("cv.")))
      projectMeasuredLeftPortraitPracticePair(model.cv,interior.cvPageFlow,wordTextFont);
    if (part==="cv" && interior?.cvPageFlow && String(source.cv.design.template)==="edge" &&
        import.meta.env.VITE_CV_FLOW_EDGE_WIDE_PRACTICE_INK_LAB==="1")
      projectEdgeAfterWidePracticeInk(model.cv,interior.cvPageFlow);
    const projectInkTemplate=String(source.cv.design.template);
    if (part==="cv" && interior?.cvPageFlow && (projectInkTemplate==="sonne" || projectInkTemplate==="terracotta") &&
        import.meta.env.VITE_CV_FLOW_CONTINUATION_PROJECT_INK_LAB==="1" &&
        !source.cv.design.useElements && !source.cv.design.sectionTitlePill &&
        !source.settings.margins?.cv && source.settings.cvSectionGapMm==null &&
        !Object.keys(source.cv.elementStyles??{}).length &&
        !Object.keys(source.settings.fieldStyles??{}).some(id=>id.startsWith("cv.")))
      projectContinuationProjectInk(model.cv,interior.cvPageFlow,projectInkTemplate);
    const pairedOpeningTemplate=String(source.cv.design.template);
    if(part==="cv" && interior?.cvPageFlow &&
       import.meta.env.VITE_CV_FLOW_PAIRED_OPENING_PRACTICE_WIDTH_LAB==="1" &&
       ((pairedOpeningTemplate==="edge"||pairedOpeningTemplate==="blockig"||pairedOpeningTemplate==="brief") ||
        (import.meta.env.VITE_CV_FLOW_PAIRED_SCHOOL_OPENING_INK_LAB==="1" &&
         (pairedOpeningTemplate==="monoLuxe"||pairedOpeningTemplate==="sunrise"||pairedOpeningTemplate==="diagonal"||
          pairedOpeningTemplate==="orbit"||pairedOpeningTemplate==="ribbon"))) &&
       !source.cv.data.person.foto&&!source.cv.design.useElements&&!source.cv.design.sectionTitlePill&&
       !source.settings.margins?.cv&&source.settings.cvSectionGapMm==null&&
       !Object.keys(source.cv.elementStyles??{}).length&&
       !Object.keys(source.settings.fieldStyles??{}).some(id=>id.startsWith("cv.")))
      projectPairedOpeningPracticeWidth(model.cv,interior.cvPageFlow,pairedOpeningTemplate);
    if (part === "cv" && interior?.cvPageFlow && denseContinuationTemplate === "sunrise" &&
        import.meta.env.VITE_CV_FLOW_SUNRISE_PROJECT_TAIL_INK_LAB === "1" &&
        !source.cv.data.person.foto && !source.cv.design.useElements && !source.cv.design.sectionTitlePill &&
        !source.settings.margins?.cv && source.settings.cvSectionGapMm == null &&
        !Object.keys(source.cv.elementStyles ?? {}).length &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")))
      projectTwoPageContinuationBodyInk(model.cv, interior.cvPageFlow, "sunriseProject");
    if (part === "cv" && interior?.cvPageFlow &&
        import.meta.env.VITE_CV_FLOW_GALLERY_CONTINUATION_INK_LAB === "1" &&
        denseContinuationTemplate === "gallery" &&
        !source.cv.data.person.foto && !source.cv.design.useElements && !source.cv.design.sectionTitlePill &&
        !source.settings.margins?.cv && source.settings.cvSectionGapMm == null &&
        !Object.keys(source.cv.elementStyles ?? {}).length &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")))
      projectGalleryContinuationInk(model.cv, interior.cvPageFlow);
    if (part === "cv" && interior?.cvPageFlow &&
        import.meta.env.VITE_CV_FLOW_EDEL_DARK_CONTINUATION_WIDTH_LAB === "1" &&
        denseContinuationTemplate === "edelDark" &&
        !source.cv.data.person.foto && !source.cv.design.useElements && !source.cv.design.sectionTitlePill &&
        !source.settings.margins?.cv && source.settings.cvSectionGapMm == null &&
        !Object.keys(source.cv.elementStyles ?? {}).length &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")))
      projectGalleryContinuationInk(model.cv, interior.cvPageFlow, "edelDark");
    if (part === "cv" && interior?.cvPageFlow &&
        import.meta.env.VITE_CV_FLOW_PLAIN_TWO_PAGE_PROJECT_OPTICS_LAB === "1" && wordTextFont === "Trebuchet MS" &&
        ["klassisch", "edel"].includes(denseContinuationTemplate) &&
        !source.cv.data.person.foto && !source.cv.design.useElements && !source.cv.design.sectionTitlePill &&
        !source.settings.margins?.cv && source.settings.cvSectionGapMm == null &&
        !Object.keys(source.cv.elementStyles ?? {}).length &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")))
      projectPlainContinuationProjectOptics(model.cv, interior.cvPageFlow,
        denseContinuationTemplate === "edel" ? "plain-edel-project" : "plain-classic-project",
        import.meta.env.VITE_CV_PLAIN_PROJECT_ADVANCE_LAB === "1");
    if (part === "cv" && interior?.cvPageFlow && denseContinuationTemplate === "edelDark" &&
        import.meta.env.VITE_CV_FLOW_EDEL_DARK_CONTINUATION_BODY_LAB === "1" &&
        !source.cv.data.person.foto && !source.cv.design.useElements && !source.cv.design.sectionTitlePill &&
        !source.settings.margins?.cv && source.settings.cvSectionGapMm == null &&
        !Object.keys(source.cv.elementStyles ?? {}).length &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")))
      projectTwoPageContinuationBodyInk(model.cv, interior.cvPageFlow, "edelDarkTail");
    if (part === "cv" && interior?.cvPageFlow &&
        import.meta.env.VITE_CV_FLOW_BLOCKIG_CONTINUATION_WIDTH_LAB === "1" &&
        denseContinuationTemplate === "blockig" &&
        !source.cv.data.person.foto && !source.cv.design.useElements && !source.cv.design.sectionTitlePill &&
        !source.settings.margins?.cv && source.settings.cvSectionGapMm == null &&
        !Object.keys(source.cv.elementStyles ?? {}).length &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")))
      projectGalleryContinuationInk(model.cv, interior.cvPageFlow, "blockig");
    if (part === "cv" && interior?.cvPageFlow &&
        import.meta.env.VITE_CV_FLOW_EDGE_MEASURED_CONTINUATION_TEXT_LAB === "1" &&
        denseContinuationTemplate === "edge" &&
        !source.cv.data.person.foto && !source.cv.design.useElements && !source.cv.design.sectionTitlePill &&
        !source.settings.margins?.cv && source.settings.cvSectionGapMm == null &&
        !Object.keys(source.cv.elementStyles ?? {}).length &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")))
      projectEdgeContinuationText(model.cv, interior.cvPageFlow);
    if (part === "cv" && twoPageCv && String(source.cv.design.template) === "brief" &&
        sidebar?.cabin && interior?.cvPageFlow) {
      projectBriefRightSidebarOpeningHeading(model.cv, interior.cvPageFlow);
      projectBriefSidebarContinuationCadence(model.cv, interior.cvPageFlow);
      projectBriefWrappedSidebarHeading(model.cv, interior.cvPageFlow);
    }
    if (part === "cv" && interior?.cvPageFlow && String(source.cv.design.template) === "aurora" &&
        import.meta.env.VITE_CV_FLOW_AURORA_PRACTICE_TITLE_INK_LAB === "1" &&
        !source.cv.data.person.foto && !source.cv.design.useElements && !source.cv.design.sectionTitlePill &&
        !source.settings.margins?.cv && source.settings.cvSectionGapMm == null &&
        !Object.keys(source.cv.elementStyles ?? {}).length &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")))
      projectAuroraPracticeTitleInk(model.cv, interior.cvPageFlow, wordTextFont);
    if (part === "cv" && interior?.cvPageFlow && wordTextFont === "Trebuchet MS" &&
        import.meta.env.VITE_CV_MEASURED_PROJECT_ADVANCE_LAB === "1" &&
        (denseContinuationTemplate === "sunrise" || denseContinuationTemplate === "diagonal") &&
        !source.cv.data.person.foto && !source.cv.design.useElements && !source.cv.design.sectionTitlePill &&
        !source.settings.margins?.cv && source.settings.cvSectionGapMm == null &&
        !Object.keys(source.cv.elementStyles ?? {}).length &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")))
      projectMeasuredProjectAdvance(model.cv, interior.cvPageFlow, denseContinuationTemplate);
    if (part === "cv" && interior?.cvPageFlow && wordTextFont === "Trebuchet MS" &&
        import.meta.env.VITE_CV_EDEL_CONTINUATION_ROLES_AND_RULES_LAB === "1" &&
        denseContinuationTemplate === "edel" && !source.cv.data.person.foto &&
        !source.cv.design.useElements && !source.cv.design.sectionTitlePill &&
        !source.settings.margins?.cv && source.settings.cvSectionGapMm == null &&
        !Object.keys(source.cv.elementStyles ?? {}).length &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")))
      projectPlainEdelContinuationRoles(model.cv, interior.cvPageFlow);
    if (part === "cv" && interior?.cvPageFlow && wordTextFont === "Trebuchet MS" &&
        import.meta.env.VITE_CV_KLASSISCH_CONTINUATION_FINISH_LAB === "1" &&
        denseContinuationTemplate === "klassisch" && !source.cv.data.person.foto &&
        !source.cv.design.useElements && !source.cv.design.sectionTitlePill &&
        !source.settings.margins?.cv && source.settings.cvSectionGapMm == null &&
        !Object.keys(source.cv.elementStyles ?? {}).length &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")))
      projectPlainEdelContinuationRoles(model.cv, interior.cvPageFlow, true);
    if (part === "cv" && interior?.cvPageFlow && wordTextFont === "Trebuchet MS" &&
        !source.cv.data.person.foto && !source.cv.design.useElements && !source.cv.design.sectionTitlePill &&
        !source.settings.margins?.cv && source.settings.cvSectionGapMm == null &&
        !Object.keys(source.cv.elementStyles ?? {}).length &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv."))) {
      if (import.meta.env.VITE_CV_MEASURED_SERIF_OPENING_TITLE_ADVANCE_LAB === "1" &&
          (denseContinuationTemplate === "edel" || denseContinuationTemplate === "pastell" || denseContinuationTemplate === "klassisch"))
        projectReconciledOpeningTitleAdvance(model.cv, interior.cvPageFlow, denseContinuationTemplate);
    }
    if (part === "cv" && interior?.cvPageFlow && wordTextFont === "Trebuchet MS" &&
        import.meta.env.VITE_CV_JOINT_OPENING_READING_WIDTH_LAB === "1" &&
        !source.cv.data.person.foto && !source.cv.design.useElements && !source.cv.design.sectionTitlePill &&
        !source.settings.margins?.cv && source.settings.cvSectionGapMm == null &&
        !Object.keys(source.cv.elementStyles ?? {}).length &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")))
      projectJointOpeningReadingWidth(model.cv, interior.cvPageFlow, denseContinuationTemplate);
    if (part === "cv" && interior?.cvPageFlow && wordTextFont === "Trebuchet MS" &&
        import.meta.env.VITE_CV_JOINT_STOCK_NAME_WIDTH_LAB === "1" &&
        !source.cv.data.person.foto && !source.cv.design.useElements && !source.cv.design.sectionTitlePill &&
        !source.settings.margins?.cv && source.settings.cvSectionGapMm == null &&
        !Object.keys(source.cv.elementStyles ?? {}).length &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")))
      projectJointStockNameWidth(model.cv, interior.cvPageFlow, denseContinuationTemplate);
    if (part === "cv" && interior?.cvPageFlow && wordTextFont === "Trebuchet MS" &&
        import.meta.env.VITE_CV_MEASURED_TAIL_OPTICS_LAB === "1" &&
        (denseContinuationTemplate === "diagonal" || denseContinuationTemplate === "sunrise") &&
        !source.cv.data.person.foto && !source.cv.design.useElements && !source.cv.design.sectionTitlePill &&
        !source.settings.margins?.cv && source.settings.cvSectionGapMm == null &&
        !Object.keys(source.cv.elementStyles ?? {}).length &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")))
      projectJointMeasuredTailOptics(model.cv,interior.cvPageFlow,denseContinuationTemplate);
    if (part === "cv" && interior?.cvPageFlow && wordTextFont === "Trebuchet MS" &&
        import.meta.env.VITE_CV_FLOW_ZOOMED_TITLE_ADVANCE_LAB === "1" &&
        (denseContinuationTemplate === "citrus" || denseContinuationTemplate === "verlauf") &&
        !source.cv.data.person.foto && !source.cv.design.useElements && !source.cv.design.sectionTitlePill &&
        source.cv.design.docTitleFontSizePx == null && source.cv.design.docTitleBold == null &&
        source.cv.design.docTitleItalic == null && source.cv.design.docTitleUnderline == null &&
        source.cv.design.docTitleMarginBottomPx == null && !source.cv.design.docTitleColor &&
        !source.settings.margins?.cv && source.settings.cvSectionGapMm == null &&
        !Object.keys(source.cv.elementStyles ?? {}).length &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")))
      projectZoomedCvDocumentTitle(model.cv,interior.cvPageFlow);
    if (part === "cv" && interior?.cvPageFlow && wordTextFont === "Trebuchet MS" &&
        import.meta.env.VITE_CV_FLOW_OPENING_READING_EXPANSION_LAB === "1" &&
        !source.cv.data.person.foto && !source.cv.design.useElements && !source.cv.design.sectionTitlePill &&
        !source.settings.margins?.cv && source.settings.cvSectionGapMm == null &&
        !Object.keys(source.cv.elementStyles ?? {}).length &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")))
      projectMeasuredOpeningReadingExpansion(model.cv,interior.cvPageFlow,denseContinuationTemplate);
    if (part === "cv" && interior?.cvPageFlow && wordTextFont === "Trebuchet MS" &&
        import.meta.env.VITE_CV_OBSERVED_PROSE_WIDTH_LAB === "1" &&
        !source.cv.data.person.foto && !source.cv.design.useElements && !source.cv.design.sectionTitlePill &&
        !source.settings.margins?.cv && source.settings.cvSectionGapMm == null &&
        !Object.keys(source.cv.elementStyles ?? {}).length &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")))
      projectNativeObservedProseWidth(model.cv,interior.cvPageFlow);
    if (part === "cv" && source.cv.design.template === "verlauf" && interior?.cvPageFlow &&
        !source.cv.data.person.foto && !source.cv.design.useElements && !source.cv.design.sectionTitlePill &&
        !source.settings.margins?.cv && source.settings.cvSectionGapMm == null &&
        !Object.keys(source.cv.elementStyles ?? {}).length &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")))
      projectObservedOpeningDatedOrigins(model.cv, interior.cvPageFlow);
    if (part === "cv" && source.cv.design.template === "citrus" && interior?.cvPageFlow &&
        !source.cv.data.person.foto && !source.cv.design.useElements && !source.cv.design.sectionTitlePill &&
        !source.settings.margins?.cv && source.settings.cvSectionGapMm == null &&
        !Object.keys(source.cv.elementStyles ?? {}).length &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")))
      projectCitrusContinuationStart(model.cv, interior.cvPageFlow);
    if (includeCv) projectCitrusClassicContactSpacing(source, model.cv);
    if (includeCv && source.cv.design.template==="citrus" &&
        wordTextFont==="Trebuchet MS" && interior?.cvPageFlow &&
        !source.cv.data.person.foto && !source.cv.design.useElements &&
        !source.cv.design.sectionTitlePill && !source.settings.margins?.cv &&
        source.settings.cvSectionGapMm==null && (source.cv.design.bodyScale??1)===1 &&
        !Object.keys(source.cv.elementStyles??{}).length &&
        !Object.keys(source.settings.fieldStyles??{}).some(id=>id.startsWith("cv.")))
      projectCitrusSectionPhase(model.cv,interior.cvPageFlow);

    if (includeCv && ["verlauf2", "verlauf3", "glow", "edge"].includes(String(source.cv.design.template)) &&
        source.cv.data.person.foto && !source.cv.design.useElements && !source.settings.margins?.cv &&
        !Object.keys(source.cv.elementStyles ?? {}).length &&
        !Object.keys(source.settings.fieldStyles ?? {}).some((id) => id.startsWith("cv.")))
      fitClassicRightPortraitName(model.cv, interior?.cvPageFlow);

    // The fallback face can turn the last anchored practice line into a page
    // of its own. Preserve the measured CV split and editable font size.
    const practicePitch = profileCv?.denseFirstPagePracticePitchPt;
    if (classicCv && practicePitch !== undefined && interior?.cvPageFlow?.pages === 2 &&
        !source.cv.design.useElements && !source.settings.margins?.cv &&
        source.settings.cvSectionGapMm == null && (source.cv.design.bodyScale ?? 1) === 1 &&
        !Object.keys(source.cv.elementStyles ?? {}).length &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv."))) {
      const seam = model.cv.blocks.findIndex(block => block.kind === "page-break");
      const paragraphs = seam < 0 ? [] : walkBlocks(model.cv.blocks.slice(0, seam)).filter(
        (block): block is Paragraph => block.kind === "paragraph" &&
          /^cv\.entry\.erfahrung:[^.]+\.description$/.test(block.id) &&
          block.exactLineHeightPt !== undefined &&
          block.exactLineHeightPt > practicePitch &&
          block.runs.every(run => run.style.sizePt + 1.5 <= practicePitch),
      );
      if (paragraphs.length >= 6) for (const paragraph of paragraphs) {
        paragraph.exactLineHeightPt = practicePitch;
      }
    }

    if (includeCv && wordTextFont === "Trebuchet MS" && interior?.cvPageFlow && !source.cv.data.person.foto &&
        !source.cv.design.useElements && !source.cv.design.sectionTitlePill &&
        !source.settings.margins?.cv && source.settings.cvSectionGapMm == null &&
        !Object.keys(source.cv.elementStyles ?? {}).length &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv."))) {
      reconcileMeasuredCvLanguageLead(model.cv, interior.cvPageFlow);
      rebalanceMeasuredCvPracticeOpening(model.cv, interior.cvPageFlow);
      rebalanceMeasuredTerminalReferences(model.cv,interior.cvPageFlow,String(source.cv.design.template));
      rebalanceMeasuredSidebarReferences(model.cv,interior.cvPageFlow,String(source.cv.design.template));
      reconcileNativeReferenceNames(model.cv, interior.cvPageFlow,String(source.cv.design.template));
      projectMeasuredSplitStockName(model.cv,interior.cvPageFlow,String(source.cv.design.template));
      projectMeasuredFinalContactLabel(model.cv,interior.cvPageFlow,String(source.cv.design.template));
      projectTerminalReferenceTrack(model.cv,interior.cvPageFlow,String(source.cv.design.template));
    }

    if (includeCv && String(source.cv.design.template)==="studio3" &&
        wordTextFont==="Trebuchet MS" && interior?.cvPageFlow &&
        !source.cv.data.person.foto && !source.cv.design.useElements &&
        !source.settings.margins?.cv && source.settings.cvSectionGapMm==null &&
        (source.cv.design.bodyScale??1)===1 &&
        source.cv.design.docTitleMarginBottomPx==null &&
        !Object.keys(source.cv.elementStyles??{}).length &&
        !Object.keys(source.settings.fieldStyles??{}).some(id=>id.startsWith("cv.")))
      projectStudioStockContactSpacing(model.cv, interior.cvPageFlow);


    if (!part && String(source.cv.design.template)==="serioes" && model.cv.layout.mode==="classic" &&
        interior?.cvPageFlow?.pages===1 && !interior.cvPageFlow.freeReference &&
        !source.cv.data.person.foto && !source.cv.design.useElements && !source.cv.design.sectionTitlePill &&
        !source.settings.margins?.cv && source.settings.cvSectionGapMm==null &&
        !Object.keys(source.cv.elementStyles??{}).length &&
        !Object.keys(source.settings.fieldStyles??{}).some(id=>id.startsWith("cv."))) {
      const twipsPerMm=1440/25.4;
      const headings=walkBlocks(model.cv.blocks).filter((row):row is Paragraph=>
        row.kind==="paragraph" && row.role==="heading" &&
        /^cv[.]section[.](schule|erfahrung|sprachen|hobbys|staerken|referenzen)[.]heading$/.test(row.id));
      if (headings.length===6 && new Set(headings.map(row=>row.id)).size===6 &&
          headings.every(row=>row.align==="left" && row.runs.length===1 && !row.flowSurface &&
            Math.round(row.beforeMm*twipsPerMm)===68))
        headings.forEach(row=>{row.beforeMm=20/twipsPerMm;});
    }

    if (!part && briefDossier && classicCv && interior?.cvPageFlow?.pages===1 &&
        styleSafeCvForInlineRebuild(source) && !interior.cvPageFlow.freeReference &&
        (source.cv.design.headingRule==null || source.cv.design.headingRule==="full" ||
          source.cv.design.headingRule==="short")) {
      projectNativeCvBaselines(model.cv,interior.cvPageFlow,true);
      projectMeasuredInlineCvRules(model.cv,interior.cvPageFlow,true);
    }

    if (includeCv && ["verlauf2","verlauf3"].includes(String(source.cv.design.template)) &&
        wordTextFont==="Trebuchet MS" && interior?.cvPageFlow &&
        !source.cv.data.person.foto && !source.cv.design.useElements &&
        !source.settings.margins?.cv && source.settings.cvSectionGapMm==null &&
        !Object.keys(source.cv.elementStyles??{}).length &&
        !Object.keys(source.settings.fieldStyles??{}).some(id=>id.startsWith("cv.")))
      projectVerlaufBirthPhase(model.cv,interior.cvPageFlow);

    if (includeCv && source.cv.design.template==="freundlich" && wordTextFont==="Trebuchet MS" && interior?.cvPageFlow &&
        !source.cv.data.person.foto && !source.cv.design.useElements &&
        !source.cv.design.sectionTitlePill && !source.settings.margins?.cv &&
        source.settings.cvSectionGapMm==null && (source.cv.design.bodyScale??1)===1 &&
        !Object.keys(source.cv.elementStyles??{}).length &&
        !Object.keys(source.settings.fieldStyles??{}).some(id=>id.startsWith("cv.")))
      projectWarmLowerSpacing(model.cv,interior.cvPageFlow);

    if (includeCv && ["klassisch","edel","welle","pastell","human","serioes","gallery","freundlich","colorful","studio"].includes(String(source.cv.design.template)) &&
        wordTextFont==="Trebuchet MS" && interior?.cvPageFlow &&
        !source.cv.data.person.foto && !source.cv.design.useElements &&
        !source.cv.design.sectionTitlePill && !source.settings.margins?.cv &&
        source.settings.cvSectionGapMm==null && !Object.keys(source.cv.elementStyles??{}).length &&
        !Object.keys(source.settings.fieldStyles??{}).some(id=>id.startsWith("cv.")))
      projectCvMeasuredRubricWidth(model.cv,interior.cvPageFlow,String(source.cv.design.template));
    if (includeCv && source.cv.design.template==="verlauf" && wordTextFont==="Trebuchet MS" &&
        interior?.cvPageFlow && !source.cv.data.person.foto && !source.cv.design.useElements &&
        !source.settings.margins?.cv && source.settings.cvSectionGapMm==null &&
        !Object.keys(source.cv.elementStyles??{}).length &&
        !Object.keys(source.settings.fieldStyles??{}).some(id=>id.startsWith("cv.")))
      projectMeasuredHobbyNumbering(model.cv,interior.cvPageFlow);

    if (includeCv && ["freundlich","human","serioes"].includes(String(source.cv.design.template)) &&
        wordTextFont==="Trebuchet MS" && interior?.cvPageFlow &&
        !source.cv.data.person.foto && !source.cv.design.useElements && !source.settings.margins?.cv &&
        source.settings.cvSectionGapMm==null && !Object.keys(source.cv.elementStyles??{}).length &&
        !Object.keys(source.settings.fieldStyles??{}).some(id=>id.startsWith("cv.")))
      projectMeasuredSchoolDateRail(model.cv,interior.cvPageFlow);

    if (part === "cv" && String(source.cv.design.template) === "ledger" &&
        wordTextFont === "Trebuchet MS" && interior?.cvPageFlow &&
        !source.cv.data.person.foto && !source.cv.design.useElements && !source.cv.design.sectionTitlePill &&
        !source.settings.margins?.cv && source.settings.cvSectionGapMm == null &&
        !Object.keys(source.cv.elementStyles ?? {}).length &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id=>id.startsWith("cv.")))
      projectMeasuredLedgerProjectType(model.cv, interior.cvPageFlow);

    if (part==="cv" && interior?.cvPageFlow && wordTextFont==="Trebuchet MS" &&
        !source.cv.data.person.foto && !source.cv.design.useElements && !source.cv.design.sectionTitlePill &&
        !source.settings.margins?.cv && source.settings.cvSectionGapMm==null &&
        !Object.keys(source.cv.elementStyles??{}).length &&
        !Object.keys(source.settings.fieldStyles??{}).some(id=>id.startsWith("cv.")))
      projectObservedContactValueAxis(model.cv,interior.cvPageFlow);
    if (part==="cv" && String(source.cv.design.template)==="human" && interior?.cvPageFlow &&
        wordTextFont==="Trebuchet MS" && !source.cv.data.person.foto &&
        !source.cv.design.useElements && !source.cv.design.sectionTitlePill &&
        !source.settings.margins?.cv && source.settings.cvSectionGapMm==null &&
        !Object.keys(source.cv.elementStyles??{}).length &&
        !Object.keys(source.settings.fieldStyles??{}).some(id=>id.startsWith("cv.")))
      {
        projectHumanMeasuredOpeningName(model.cv,interior.cvPageFlow);
        fitHumanObservedLongOpeningName(model.cv,interior.cvPageFlow);
        const design = source.cv.design;
        if (!design.docTitleColor && design.docTitleFontSizePx == null &&
            design.docTitleMarginBottomPx == null && design.docTitleBold == null &&
            design.docTitleItalic == null && design.docTitleUnderline == null &&
            !design.paperColor && !Object.keys(design.colors ?? {}).length)
          projectHumanClassicTitle(model.cv, interior.cvPageFlow);
      }
    if (part === "cv" && String(source.cv.design.template) === "edelDark" &&
        interior?.cvPageFlow && wordTextFont === "Trebuchet MS" &&
        !source.cv.data.person.foto && !source.cv.design.useElements &&
        !source.cv.design.sectionTitlePill && !source.settings.margins?.cv &&
        source.settings.cvSectionGapMm == null &&
        !Object.keys(source.cv.elementStyles ?? {}).length &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")))
      projectEdelDarkSchoolTitleWidth(model.cv, interior.cvPageFlow);
    // Keep the existing opening widths where the measured optical balance is better.
    if (import.meta.env.VITE_CV_SHARED_TEXT_WIDTH_PILOT==="1" && part==="cv" &&
        !["brief","freundlich","edel","diagonal"].includes(String(source.cv.design.template)) &&
        interior?.cvPageFlow && wordTextFont==="Trebuchet MS" &&
        !source.cv.data.person.foto && !source.cv.design.useElements &&
        !source.settings.margins?.cv && source.settings.cvSectionGapMm==null &&
        !Object.keys(source.cv.elementStyles??{}).length &&
        !Object.keys(source.settings.fieldStyles??{}).some(id=>id.startsWith("cv.")))
      projectStockOpeningMeasuredTextWidth(model.cv,interior.cvPageFlow);
    applyCrossTemplateFinishing(model.cv,source,part,wordTextFont,interior?.cvPageFlow);
    if (import.meta.env.VITE_CV_MEASURED_PRACTICE_TITLE_HEIGHT_PILOT === "1" && part === "cv" &&
        wordTextFont === "Trebuchet MS" && interior?.cvPageFlow && styleSafeCvForInlineRebuild(source))
      projectMeasuredPracticeTitleHeight(model.cv, interior.cvPageFlow, String(source.cv.design.template));
    if (import.meta.env.VITE_CV_FURTHER_PRACTICE_TITLE_HEIGHT_PILOT==="1" && part==="cv" &&
        wordTextFont==="Trebuchet MS" && interior?.cvPageFlow && styleSafeCvForInlineRebuild(source) &&
        (source.cv.design.bodyScale??1)===1)
      projectMeasuredPracticeTitleHeight(model.cv,interior.cvPageFlow,String(source.cv.design.template),true);
    if (import.meta.env.VITE_CV_OPENING_LOCATION_ADVANCE_PILOT === "1" && part === "cv" &&
        interior?.cvPageFlow && wordTextFont === "Trebuchet MS" && styleSafeCvForInlineRebuild(source))
      projectMeasuredOpeningLocationAdvance(model.cv, interior.cvPageFlow);

    if (import.meta.env.VITE_CV_FIXED_RULE_POSITION_PILOT === "1" &&
        part === "cv" && interior?.cvPageFlow && !source.cv.data.person.foto &&
        !source.cv.design.useElements && !source.cv.design.sectionTitlePill &&
        source.cv.design.headingRule !== "none" && source.cv.design.headingRule !== "short" &&
        source.settings.cvSectionGapMm == null && !source.settings.margins?.cv &&
        !Object.keys(source.cv.elementStyles ?? {}).length &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id => id.startsWith("cv.")))
      projectFixedCvRulePosition(model.cv, interior.cvPageFlow, String(source.cv.design.template));
    const blob = await renderDossierDocx(model, {
      part,
      wordTextFont,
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


function styleSafeCvForInlineRebuild(source:DossierAppSnapshot, allowPortrait=false) {
  return (allowPortrait || !source.cv.data.person.foto) && !source.cv.design.useElements && !source.cv.design.sectionTitlePill &&
    !source.settings.margins?.cv && source.settings.cvSectionGapMm==null &&
    !Object.keys(source.cv.elementStyles??{}).length &&
    !Object.keys(source.settings.fieldStyles??{}).some(id=>id.startsWith("cv."));
}
