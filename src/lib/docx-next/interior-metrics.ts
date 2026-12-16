import type { CvReadingGeometry } from "../cv-layout-plan";
import type { CvDatedCompactPitch } from "./cv-dated-compact-pitch";
import type { CvDateAdvance } from "./cv-date-advance.browser";
import type { DatedRowGaps } from "./cv-dated-row-gaps";
import type { CvDatedOpeningRhythm } from "./cv-dated-dense-opening";
import type { CvDatedContinuationPitch } from "./cv-dated-continuation-pitch";
import type { CvDatedRowFootprint } from "./cv-dated-row-footprint";
import type { DossierAppSnapshot } from "./source";
import type { ParagraphFrameBlock, ImageBlock, TextStyle, Paragraph } from "./model";

/** A separate immutable capture, never part of saved semantic input. */
export type HeaderMeasurement = {
  heightMm: number;
  bodyTopMm: number;
  background: string;
  borderColor: string;
  borderMm: number;
  footer: {
    heightMm: number;
    background: string;
    borderColor: string;
    borderMm: number;
    opacity: number;
  };
  frames: ParagraphFrameBlock[];
  icons: ImageBlock[];
};
export type InteriorTextMetrics = {
  /** Document-owned CSS zoom, independent of the editor/browser view. */
  cvFlowScale?: number;
  cvPageFlow?: {
    pages: number;
    studioCvContactRail?: import("../studio-letter-rail").StudioCvContactRail;
    compactMonthGutters?: { id: string; text: string; gapPt?: number; legacyTrackPt?: number }[];
    /** Resolved paint of a single native editable portrait frame. */
    portraitFrameInk?: string;
    studioSidebarHeadingRules?: {id:string; text:string; widthMm:number; gapMm:number}[];
    reservedStockNameOptics?: import("./cv-reserved-stock-name-optics").CvStockNameInk;
    reservedNameSize?: import("./cv-reserved-name-size").CvReservedNameProof;
    languageLevelInk?: import("./cv-language-level-ink").CvLanguageLevelProof[];
    authoredListTracks?: import("./cv-authored-list-track").AuthoredListTrack[];
    continuationListIndent?: import("./cv-authored-list-track").AuthoredListTrack[];
    stockContinuationListTracks?: import("./cv-authored-list-track").AuthoredListTrack[];
    datedNeutralInk?: import("./cv-dated-neutral-ink").CvDatedNeutralInk[];
    dateBackdrops?: import("./cv-date-backdrop").CvDateBackdropProof[];
    readingGeometry?: CvReadingGeometry;
    masonryLanguageTrack?: import("./cv-reading-columns").CvMasonryLanguageTrack;
    authoredSidebarContactPhase?: { insetPt:number; lines:{ id:string; text:string }[] };
    authoredRoleTitleWidths?: {id:string; text:string; widthPt:number}[];
    stablePortraitBodyCadence?: {
      id: string; text: string; lines: number; baselinePt: number; xPt?: number; firstWidthPt?: number;
    }[];
    rightPortraitPracticeInk?: { id: string; text: string; lines: number; sizePt: number; toLastOriginPt?: number }[];
    /** Laboratory proof from the same visible page topology, never persisted in a project. */
    measuredBaselines?: { weight?: string; color?: string; rubricInk?: import("./cv-measured-rubric-width").MeasuredRubricInk; id: string; text: string; lines: number; baselinePt: number; xPt?: number; sizePt?: number; firstWidthPt?: number; toLastOriginPt?: number; firstLineWords?: number; referenceWordStarts?: import("./cv-measured-reference-name").ReferenceWordStart[] }[];
    terminalSidebarBaselines?: {id:string; text:string; lines:number; baselinePt:number; xPt?:number}[];
    measuredRuleGeometry?: Record<string, { text: string; centrePt?: number; surface: NonNullable<Paragraph["flowSurface"]> }>;
    measuredContinuationRuleGeometry?: Record<string, { text: string; centrePt?: number; surface: NonNullable<Paragraph["flowSurface"]> }>;
    measuredOpeningRuleGeometry?: Record<string, { text: string; centrePt?: number; surface: NonNullable<Paragraph["flowSurface"]> }>;
    measuredBaselinesByPage?: { weight?: string; color?: string; rubricInk?: import("./cv-measured-rubric-width").MeasuredRubricInk;
      id: string; text: string; lines: number; baselinePt: number;
      leadingPx?: number; sizePx?: number; sizePt?: number; xPt?: number; firstWidthPt?: number; toLastOriginPt?: number; firstLineWords?: number; lastBottomPt?: number; firstTopPt?: number; sectionMarginTopMm?: number; firstNameLineEnd?: number; secondWidthPt?: number; authoredLanePt?: number;
    }[][];
    twoLinePractice?: Record<string, import("../cv-layout-plan").CvTwoLineReadingTrack>;
    rightSidebarProse?: Record<string, import("../cv-layout-plan").CvTwoLineReadingTrack>;
    sidebarTwoLinePractice?: Record<string, import("../cv-layout-plan").CvTwoLineReadingTrack>;
    naturalWrapPractice?: Record<string, import("./cv-two-line-reading.browser").CvAuthoredNaturalWrap>;
    horizonRubricLead?: {id:string;text:string;lines:number;baselinePt:number}[];
    studioSchoolWrap?: Record<string, import("./cv-two-line-reading.browser").CvAuthoredNaturalWrap>;
    studioManualBreak?: Record<string, import("./cv-studio-manual-break").CvAuthoredLastLine>;
    continuationProjectWrap?: Record<string, import("./cv-two-line-reading.browser").CvAuthoredNaturalWrap>;
    sidebarStrengthCadence?: import("./cv-sidebar-strength-cadence").SidebarStrengthCadence;
    sidebarContactInk?: import("./cv-sidebar-contact-ink").CvContactInk;
    independentSidebarWrap?: Record<string, import("./cv-two-line-reading.browser").CvAuthoredNaturalWrap>;
    sidebarNaturalWrapPractice?: Record<string, import("./cv-two-line-reading.browser").CvAuthoredNaturalWrap>;
    multilinePractice?: Record<string, import("./cv-two-line-reading.browser").CvMultilineReadingTrack>;
    singleLinePractice?: Record<string, { text: string; widthMm: number; advancePerPt: number }>;
    sidebarContinuationInkBottomMm?: number;
    sidebarRightContactRubric?: string;
    masonryRubricRules?: {id:string; text:string; nameAdvancePerPt:number; authoredTopPt?: number;
      rule: NonNullable<Paragraph["measuredInlineRule"]>}[];
    narrowSidebarRhythm?: {
      birthText: string; hobbyTitle: string; languageTitle: string;
      contactToLanguagesPt: number; sideWidthMm: number;
      mainTitles: { id: string; text: string; sizePt: number }[];
    };
    modernClassicMasthead?: { text:string; lines:number; xPt:number; topPt:number;
      baselinePt:number; sizePt:number; widthPt:number };
    mastheadName?: { text: string; sizePt: number; widthPt: number };
    rightPhotoRubricCadence?: import("./cv-sidebar-heading-cadence").CvSidebarHeadingCadence[number];
    sidebarBirthRun?: { text: string; email: string; sourceDateOffsetPt: number;
      emailToDatePt: number; advancePerPt: number[] };
    photoNameCadence?: import("./cv-sidebar-heading-cadence").CvPhotoSidebarNameCadence;
    sidebarHeadingCadence?: import("./cv-sidebar-heading-cadence").CvSidebarHeadingCadence;
    sidebarBulletPitch?: import("./cv-sidebar-bullet-pitch").CvSidebarBulletPitch;
    photoSidebarNamePitch?: { name: string; school: string; leadingPt: number; sizePt: number; gapPt: number; textWidthPt: number };
    sidebarMainHeadingPitch?: { id: string; text: string; sourceLeadingPt: number; sourceSizePt: number; sourceBoxPt: number }[];
    sidebarCompactOpeningPitch?: { name: string; nameSizePt: number; nameWidthPt: number; gapPt: number; headingFields: { id: string; text: string; nominalSizePt: number; leadingPt: number }[] };
    briefMasonryProse?: Record<string, import("../cv-layout-plan").CvTwoLineReadingTrack>;
    briefMasonryInk?: { id: string; text: string; color: string; caps: boolean;
      trackingPt: number; nameAdvancePerPt: number; ruleCentrePt?: number; rule?: { color: string; opacity: number;
        xMm: number; yMm: number; widthMm: number; heightMm: number } }[];
    studioSidebarLevels?: { offsetPt:number; fields:{ id:string; name:string; level:string }[] };
    photoSidebarDatedInk?: { id:string; text:string; lines:number; baselinePt:number; xPt?:number; sizePt?:number }[];
    sidebarHeadingInsets?: { id: string; text: string; insetPt: number }[];
    sidebarPaddedMainPitch?: { id: string; text: string; leadingPt: number; boxPt: number }[];
    sidebarPaddedHobbyLead?: { title: string; boxPt: number; first: {id: string; text: string}; second: {id: string; text: string} };
    datedValueTracks?: Record<string, import("./cv-layout-projection").CvDatedValueTrack>;
    singleLineProseInk?: Record<string, { text: string; originToLastPt: number }>;
    singleLineTitleTracks?: Record<string, import("./cv-layout-projection").CvSingleLineTitleTrack>;
    denseClassicName?: import("./cv-layout-projection").CvDenseClassicName;
    classicGridFit?: import("./cv-classic-contact-grid-fit").ClassicGridFitProof;
    singleLineContactEmail?: import("./cv-measured-contact-email").SingleLineContactEmailProof;
    classicMeasuredContactTrack?: { alignedByName?: true;
      leftPt: number; offsetPt: number; fields: Record<string, { text: string; advancePerPt: number; baselinePt?: number }> };
    classicMastheadPitch?: import("./cv-classic-masthead-pitch").ClassicMastheadPitch;
    classicCompactNamePitch?: import("./cv-classic-masthead-pitch").ClassicCompactNamePitch;
    sidebarTwoPageOpeningPitch?: { name: string; nameWidthPt: number; nameLeadingPt: number; gapPt: number; bottomPt: number; headings: { id: string; text: string; boxPt: number; leadingPt: number }[] };
    sidebarShortName?: { text: string; glyphHeightPerPt: number; rubric: string; authoredPitchPt: number };
    sidebarPersonalLines?: { id: string; text: string; widthMm: number; advancePerPt: number; bold: boolean }[];
    sidebarOpening?: { bottomPt: number; fields: { id: string; text: string; lines: number; baselinePt: number }[] };
    measuredLabelAdvances?: Record<string, { text: string; advancePerPt: number; boldAdvancePerPt?: number }>;
    datedRubricLeads?: Record<string, { previousId: string; previousText: string; leadMm: number }>;
    tightPages?: number[];
    /** Physical bottom of the last measured text box on each preview page. */
    pageInkBottomMm?: number[];
    datedContinuationPitch?: CvDatedContinuationPitch;
    datedCompactPitch?: CvDatedCompactPitch;
    datedOpeningRhythm?: CvDatedOpeningRhythm;
    datedRowFootprints?: { inkBottomMm: number; rows: Record<string, CvDatedRowFootprint> };
    freeReference?: { page: number; xMm: number; yMm: number; widthMm: number; heightMm: number };
    fields: Record<
      string,
      {
        page: number;
        linePt?: number;
        horizontalScalePct?: number;
        labelWidthMm?: number;
        /** Maximum measured advance of a one-line date, in points per point of font size. */
        dateAdvance?: CvDateAdvance;
        wrappedSchoolDate?: import("./cv-date-advance.browser").CvWrappedSchoolDate;
        dateInk?: { text: string; hex: string };
        proseAdvancePerPt?: number;
        proseTrackWidthMm?: number;
        nativeHalfPointReserve?: true;
        fragments?: { page: number; text: string; linePt?: number; horizontalScalePct?: number; nativeHalfPointReserve?: true }[];
      }
    >;
  };
  /** Left and right section IDs from each unfragmented classic CV Masonry group. */
  cvMasonryColumns?: [string[], string[]][];
  version: 1;
  sourceKey: string;
  profile: string;
  headers: Partial<
    Record<"letter" | "cv", { first: HeaderMeasurement; continuation: HeaderMeasurement }>
  >;
  textRoles?: Record<
    string,
    {
      text: string;
      style: TextStyle;
      lineHeightPt: number;
      afterMm?: number;
      relativeLeading?: number;
    }
  >;
  cvEntryAdvances?: Record<string, { text: string; sizePt: number; bold: boolean; italic: boolean }>;
  cvDatedEntryGaps?: Record<string, DatedRowGaps>;
  cvRubricDisplay?: Record<string, { text: string; trackingPt?: number }>;
  reviewedStraightCvRuleInk?: Record<string, {
    text: string; regularMm: number; boldMm: number; capsMm: number; capsBoldMm: number;
  }>;
  reviewedStraightCvRules?: Record<string, NonNullable<Paragraph["flowSurface"]>>;
  plainCvRules?: Record<string, NonNullable<Paragraph["flowSurface"]>>;
  rubrics?: Record<
    string,
    {
      text: string;
      style: TextStyle;
      lineHeightPt: number;
      surface: NonNullable<Paragraph["flowSurface"]>;
      sectionLeadMm?: number;
    }
  >;
};
export const interiorMetricsKey = (source: DossierAppSnapshot) => JSON.stringify(source);

/** Fresh measurements of the existing classic personal header, never saved data. */
export type CvPersonalHeaderMetrics = {
  version: 1;
  sourceKey: string;
  profile: string;
  valueOffsetMm: number;
  authoredTrack?: {
    offsetMm: number;
    right: Record<string, { text: string; advancePerPt: number }>;
  };
  personalGapMm: number;
  contactTopGapMm: number;
  paragraphs: Record<string, { style: TextStyle; lineHeightPt: number; afterMm: number }>;
};

export type ClassicCvBodyMetrics = {
  firstTopMm: number;
  headerHeightMm: number;
  headerAfterMm?: number;
  headerContentInsetLeftMm: number;
  headerContentInsetRightMm: number;
  leftMm: number;
  rightMm: number;
  rightPhotoInsetMm?: number;
  leftPhotoInsetMm?: number;
  photoYOffsetMm?: number;
};
