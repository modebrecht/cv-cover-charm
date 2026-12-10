import { color, compositeTextColor } from "./docx-next/colors";

/** A quieter echo of the Citrus cover, shared by preview/PDF and native Word. */
export const CITRUS_CV_HEAD = { heightMm: 46, angleDeg: 105 } as const;
/** The first sender block needs slightly more room than the CV name. */
export const CITRUS_LETTER_HEAD = { ...CITRUS_CV_HEAD, heightMm: 50 } as const;

export function citrusCvHeadStops(
  palette: Record<string, string>,
  paper: string | null | undefined,
  opacity: number | null | undefined,
) {
  const underlay = color(paper, "FFFFFF");
  const strength = Math.min(1, Math.max(0, Number.isFinite(opacity) ? opacity! : 0.25));
  return {
    start: compositeTextColor(color(palette.primary, "FB7185"), underlay, strength * 0.72),
    end: compositeTextColor(color(palette.secondary, "FBBF24"), underlay, strength * 0.64),
  };
}

/** The taller cover writing card leaves room above the centred title group. */
export const CITRUS_COVER_CARD = { topMm: 14, heightMm: 269 } as const;
export const CITRUS_CV_TEXT_LIFT_MM = 2.2;
export const CITRUS_LETTER_SENDER_LIFT_MM = 3.2;
