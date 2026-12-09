import type { InteriorTextMetrics } from "./interior-metrics";
import type { DocBlock } from "./model";

type Leads = NonNullable<InteriorTextMetrics["cvPageFlow"]>["datedRubricLeads"];

/** Cap only extra heading lead immediately following a measured, complete
 * editable date row. Explicitly measured native heading owners stay intact. */
export function applyMeasuredCvDatedRubricLead(blocks: DocBlock[], leads: Leads): void {
  if (!leads) return;
  const sequence = ["schule", "erfahrung", "sprachen"];
  for (let i = 1; i < blocks.length; i++) {
    const previous = blocks[i - 1],
      next = blocks[i];
    if (
      previous.kind !== "section" ||
      next.kind !== "section" ||
      previous.width !== "full" ||
      next.width !== "full" ||
      previous.startPage !== 1 ||
      next.startPage !== 1
    )
      continue;
    const index = sequence.findIndex((s) => next.id === "cv.section." + s);
    if (index < 1 || previous.id !== "cv.section." + sequence[index - 1]) continue;
    const p = next.heading;
    if (
      !p ||
      p.minimumLineHeightPt !== undefined ||
      p.exactLineHeightPt !== undefined ||
      p.flowSurface?.paddingYMm ||
      p.leadingRule ||
      p.bottomRule ||
      p.ruleColor
    )
      continue;
    const lead = leads[p.id];
    if (!lead || !Number.isFinite(lead.leadMm) || lead.leadMm < 0 || lead.leadMm > 10) continue;
    const entry = previous.blocks.at(-1);
    const rail = entry?.kind === "entry" && entry.blocks.length === 1 ? entry.blocks[0] : undefined;
    if (
      rail?.kind !== "table" ||
      rail.position ||
      !rail.id.endsWith(".dateRail") ||
      rail.rows.length !== 1 ||
      rail.rows[0].cells.length !== 2
    )
      continue;
    const last = rail.rows[0].cells[1].at(-1);
    if (
      last?.kind !== "paragraph" ||
      last.id !== lead.previousId ||
      !lead.previousText ||
      last.runs
        .map((run) => run.text)
        .join("")
        .trim() !== lead.previousText
    )
      continue;
    const ceiling = lead.leadMm + 0.15;
    if (p.beforeMm - ceiling >= 0.35 && p.beforeMm - ceiling <= 5) p.beforeMm = ceiling;
  }
}
