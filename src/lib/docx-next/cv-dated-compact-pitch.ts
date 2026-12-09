import { nativeDatedPitch, type CvDatedContinuationPitch } from "./cv-dated-continuation-pitch";
import { walkBlocks, type DocumentPart } from "./model";
import { twips } from "./xml";

export const CV_COMPACT_DESCRIPTION_TRIM_MM = 0.52;

export type CvDatedCompactPitch = CvDatedContinuationPitch & { experienceLeadMm: number };

/** Restore a bounded amount of whitespace taken out by single-page
 * compaction when an entire ordinary dated section still fits. */
export function applyCvDatedCompactPitch(
  part: DocumentPart,
  inkMm: number | undefined,
  proof: CvDatedCompactPitch | undefined,
  reserveMm: number,
) {
  if (
    part.id !== "cv" ||
    part.layout.mode !== "classic" ||
    !inkMm ||
    !Number.isFinite(inkMm) ||
    !Number.isFinite(reserveMm) ||
    reserveMm < 4 ||
    !proof ||
    !Number.isFinite(proof.experienceLeadMm) ||
    proof.experienceLeadMm < 1 ||
    proof.experienceLeadMm > 7 ||
    proof.rows.length < 5 ||
    proof.rows.length > 12
  )
    return;
  const clearance = part.page.heightMm - part.page.margins.bottom - inkMm;
  if (clearance < 1 || clearance > 14) return;
  if (
    walkBlocks(part.blocks).some(
      (p) =>
        p.kind === "image" ||
        p.kind === "paragraph-frame" ||
        p.kind === "page-break" ||
        (p.kind === "table" &&
          (p.position || p.rows.some((row) => row.minimumHeightMm !== undefined))),
    )
  )
    return;
  const school = part.blocks.find((p) => p.id === "cv.section.schule");
  const experience = part.blocks.find((p) => p.id === "cv.section.erfahrung");
  if (
    school?.kind !== "section" ||
    experience?.kind !== "section" ||
    part.blocks.indexOf(experience) !== part.blocks.indexOf(school) + 1 ||
    !experience.heading
  )
    return;
  const rows = nativeDatedPitch(experience, proof);
  if (!rows) return;
  const low = Math.min(...rows.differences);
  const high = Math.max(...rows.differences);
  if (low < 0.5 || high > 1.6 || high - low > 0.24) return;

  // Restore at most the description trim plus the two boundary twips for rounding.
  const surface = experience.heading.flowSurface;
  const nativeLead =
    experience.heading.beforeMm + (surface && !surface.spacingOwner ? surface.paddingYMm : 0);
  const measuredGap = proof.experienceLeadMm - nativeLead;
  const fixedHeading =
    experience.heading.minimumLineHeightPt !== undefined &&
    Math.abs(measuredGap) <= 0.55 &&
    nativeLead >= 1;
  if (experience.heading.flowSurface && !fixedHeading) return;
  const tail = Math.min(
    twips(low) + (fixedHeading ? 2 : 0),
    twips(CV_COMPACT_DESCRIPTION_TRIM_MM) + (fixedHeading ? 3 : 2),
  );
  const lead = fixedHeading ? 0 : twips(Math.min(1.3, measuredGap * 0.85));
  if (
    (!fixedHeading && lead < twips(0.8)) ||
    lead + tail * rows.tails.length > twips(reserveMm + clearance - 1)
  )
    return;
  const mm = (value: number) => (value * 25.4) / 1440;
  experience.heading.beforeMm += mm(lead);
  for (const p of rows.tails) p.afterMm += mm(tail);
}
