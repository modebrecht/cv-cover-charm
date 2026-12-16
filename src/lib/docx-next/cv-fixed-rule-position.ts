import type { InteriorTextMetrics } from "./interior-metrics";
import type { DocumentPart, Paragraph } from "./model";

type Flow = NonNullable<InteriorTextMetrics["cvPageFlow"]>;
const MM_PER_POINT = 25.4 / 72;

const profile = {
  citrus: { page: 0, pitch: 221, band: 3.207, weight: .554, width: 170, kind: "transparent" },
  gallery: { page: 0, pitch: 244, band: 3.924, weight: .616, width: 154, kind: "transparent" },
  serioes: { page: 1, pitch: 244, band: 3.727, weight: .306, width: 170, kind: "rule" },
} as const;

const near = (actual: number, expected: number, epsilon: number) =>
  Number.isFinite(actual) && Math.abs(actual - expected) <= epsilon;

/** These stock rules share a line-anchored surface whose artwork is one point
 * above its preview position after the native heading pitch is fixed.
 * Shift only the painted stroke, not the line's anchor, text, or bounds:
 * on editing the CV, the decoration still follows its own heading. */
export function projectFixedCvRulePosition(part: DocumentPart, flow: Flow, template: string) {
  if (!Object.hasOwn(profile, template)) return;
  const plan = profile[template as keyof typeof profile];
  const witness = flow.measuredBaselinesByPage;
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.pages !== 2 ||
    flow.freeReference || witness?.length !== 2) return;
  const breaks = part.blocks.flatMap((b, i) => b.kind === "page-break" ? [i] : []);
  if (breaks.length !== 1) return;
  const seam = part.blocks[breaks[0]];
  if (seam.kind !== "page-break" || !seam.pageBreakBefore || seam.id !== "cv.classic.page.2") return;
  const blocks = plan.page === 0 ? part.blocks.slice(0, breaks[0]) : part.blocks.slice(breaks[0] + 1);
  const roles = plan.page === 0
    ? /^cv[.]section[.]erfahrung[.]heading$/
    : /^cv[.]section[.](sprachen|hobbys|staerken|referenzen|custom:[^.]+)[.]heading$/;
  const normalize = (text: string) => text.trim().replace(/\s+/gu, " ").toLocaleLowerCase("de-CH");
  const edits: { heading: Paragraph; offsetMm: number }[] = [];
  for (const b of blocks) {
    if (b.kind !== "section" || !b.heading || !roles.test(b.heading.id)) continue;
    const h = b.heading, s = h.flowSurface, r = s?.rule;
    const [measured, duplicate] = witness[plan.page].filter(field => field.id === h.id);
    if (b.width !== "full" || b.startPage !== 1 || !measured || duplicate ||
      measured.lines !== 1 || h.role !== "heading" || h.align !== "left" || h.list ||
      h.leadingRule || h.bottomRule || h.measuredInlineRule || h.ruleColor ||
      h.runs.length !== 1 || normalize(h.runs[0].text) !== normalize(measured.text) ||
      Math.round((h.exactLineHeightPt ?? 0) * 20) !== plan.pitch || !s || !r ||
      s.paddingYMm || s.paddingXMm || s.outlineMm || s.gradientFill ||
      (plan.kind === "rule" ? s.variant !== "rule" : s.variant || s.fillOpacity !== 0 || s.radiusMm) ||
      !near(s.rowWidthMm, plan.width, .15) || !near(s.heightMm, plan.band, .03) ||
      !near(r.heightMm, plan.weight, .01) || !near(r.opacity, .72, .004) ||
      r.color !== "1F2937" || (r.opticalOffsetMm ?? 0) !== 0) continue;
    const actualPhase = (s.heightMm - r.heightMm) / 2;
    if (actualPhase + MM_PER_POINT + r.heightMm > s.heightMm) continue;
    edits.push({ heading: h, offsetMm: MM_PER_POINT });
  }
  for (const { heading, offsetMm } of edits) {
    const s = heading.flowSurface!;
    heading.flowSurface = { ...s, rule: { ...s.rule!, opticalOffsetMm: offsetMm } };
  }
}
