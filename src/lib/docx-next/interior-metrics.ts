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
