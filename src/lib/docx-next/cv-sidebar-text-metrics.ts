import type { CvDateAdvance } from "./cv-date-advance.browser";
import type { CvSidebarGeometry } from "@/components/cv/sidebar-geometry";
import type { DecorativeShape, TextStyle } from "./model";
import type { DossierAppSnapshot } from "./source";

export function canMeasureCabinSidebar(source: DossierAppSnapshot) {
  return (
    source.cv.design.font === "freundlich" &&
    ["terracotta", "studio3"].includes(source.cv.design.template) &&
    source.settings.sidebarSide === "right"
  );
}

export function canMeasureBriefCabinSidebar(source: DossierAppSnapshot) {
  return source.cv.design.template === "brief" &&
    source.cv.design.font === "freundlich" &&
    source.settings.cvLayout === "sidebar" &&
    !source.cv.design.useElements;
}

export type CvSidebarPhotoRect = {
  xMm: number;
  yMm: number;
  widthMm: number;
  heightMm: number;
  nextTextTopMm?: number;
};

export type CvSidebarOpeningMetrics = {
  headerInsetMm: number;
  headerReserveMm: number;
  sidebarText?: { leftMm: number; widthMm: number };
  photo?: { xMm: number; yMm: number; widthMm: number; gapAfterMm: number };
};

/** Fresh effective CSS styles and optional semantic page membership for the explicit QA export. */
export type CvSidebarTextMetrics = {
  version: 3;
  sourceKey: string;
  profile: string;
  opening?: CvSidebarOpeningMetrics;
  /** First-page photo owned by the shared Sidebar story, not a free user element. */
  automaticSidePhoto?: CvSidebarPhotoRect;
  /** Measured single-sheet template geometry; never substitutes semantic content. */
  physical?: {
    geometry: CvSidebarGeometry;
    headerReserveMm: number;
    sidePhoto?: { xMm: number; yMm: number; widthMm: number; heightMm: number };
    transparentRail: boolean;
    paper?: string;
    motifs: DecorativeShape[];
    plane: { xMm: number; yMm: number; widthMm: number; heightMm: number };
  };
  /** Explicit mirrored-CV trial with the bundled Cabin faces. */
  cabin?: true;
  /** A field on both sheets is ambiguous and cannot be used to split native rows. */
  fieldPages?: Record<string, 1 | 2 | "ambiguous">;
  /** First visible page of each field, used to find whole-row boundaries. */
  longFlow?: { pageCount: number; fieldStarts: Record<string, number> };
  /** Contact paint/text stays owned by the existing measured-header composition. */
  contactHeaders?: true;
  fields: Record<
    string,
    {
      text: string;
      style: TextStyle;
      lineHeightPt: number;
      normalLineHeightFactor: number;
      documentScale: number;
      visibleLineCount?: number;
      unbrokenTextWidthPt?: number;
      listIndentMm?: number;
      listMarkerStyle?: Pick<TextStyle, "color" | "bold">;
      beforeMm: number;
      afterMm: number;
    }
  >;
  headings: Record<
    string,
    {
      beforeMm: number;
      afterMm: number;
      textInsetMm?: number;
      rule?: {
        /** A wrapped Sidebar title gives its rule a complete following row. */
        placement?: "below";
        textWidthMm: number;
        gapMm: number;
        heightMm: number;
        color: string;
        opacity: number;
      };
    }
  >;
  entries: Record<
    string,
    {
      afterMm: number;
      dateRail?: { widthMm: number; gapMm: number; advance?: CvDateAdvance };
    }
  >;
  headerAfterMm: number;
  referenceGapMm?: number;
  surfaces: Record<
    "first" | "continuation",
    {
      sidebarColor: string;
      /** Paint-only rectangle. It never determines the native table or text tracks. */
      insetRailPaint?: { xMm: number; yMm: number; widthMm: number; heightMm: number };
      readingPlane: { color: string; opacity: number };
    }
  >;
  /** Cove's compact CSS paints beyond its ordinary four-millimetre node. */
  compactCoveCap?: { widthMm: number; heightMm: number; radiusMm: number; color: string; opacity: number };
  /** Header paint is also sampled for contact mode; measured headers own its output. */
  compactChrome: {
    header: {
      heightMm: number;
      color: string;
      borderMm: number;
      borderColor: string;
    };
    footer: {
      heightMm: number;
      color: string;
      borderMm: number;
      borderColor: string;
    };
  };
};
