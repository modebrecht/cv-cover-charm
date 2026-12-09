/** Semantic row ownership shared by the browser canvas and editable DOCX.
 * Heights may be supplied by either renderer, but a renderer must not
 * regroup sections or join across an explicitly assigned page. */
export type CvLayoutSection = {
  page: number;
  width: "full" | "half";
  packing: "rows" | "masonry";
};

export type CvLayoutGroup<T> = {
  kind: "full" | "paired" | "masonry";
  page: number;
  sections: T[];
};

export const CV_LAYOUT_GUTTER_MM = 6;

export function groupCvLayoutSections<T>(
  items: readonly T[],
  section: (item: T) => CvLayoutSection,
): CvLayoutGroup<T>[] {
  const groups: CvLayoutGroup<T>[] = [];
  for (const item of items) {
    const { page, width, packing } = section(item);
    const kind = width === "full" ? "full" : packing === "masonry" ? "masonry" : "paired";
    const previous = groups.at(-1);
    if (
      previous?.page === page &&
      previous.kind === kind &&
      (kind === "masonry" || (kind === "paired" && previous.sections.length === 1))
    ) {
      previous.sections.push(item);
    } else {
      groups.push({ kind, page, sections: [item] });
    }
  }
  return groups;
}

/** One complete, single-line authored field on the actual browser sheet.
 * Glyph advance is measured per point so Word can use its rounded size. */
export type CvReadingTrack = {
  id: string;
  text: string;
  widthMm: number;
  advancePerPt: number;
};

export type CvReadingGeometry = {
  inkBottomMm: number;
  schoolLeadMm: number;
  practice: CvReadingTrack[];
};

/** Safe native width window for the same two authored prose lines.
 * Advances describe both available Word measurement stacks per font point. */
export type CvTwoLineReadingTrack = {
  pinnedRegular?: { wholePerPt: number[]; longestLinePerPt: number; firstOverflowPerPt: number };
  text: string;
  widthMm: number;
  longestAuthoredLinePerPt: number;
  firstLineWithNextWordPerPt: number;
  nativeBoundaries?: {
    wholePerPt: number;
    options: { leftPerPt: number; rightPerPt: number }[];
  }[];
};
