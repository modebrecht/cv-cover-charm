import { CONTACT_GRID_IDS } from "./cv-classic-contact-grid-fit";
import type { InteriorTextMetrics } from "./interior-metrics";
import { type DocumentPart, type Paragraph, walkBlocks } from "./model";
import { twips } from "./xml";

type Flow = NonNullable<InteriorTextMetrics["cvPageFlow"]>;
const fromTwips = (value: number) => value * 25.4 / 1440;

/** Transfer the stock Studio 3's duplicate masthead whitespace to the
 * break between contact and body. Font, contact rows and body stay native. */
export function projectStudioStockContactSpacing(part: DocumentPart, flow: Flow) {
  if (part.id !== "cv" || part.layout.mode !== "classic" ||
      flow.pages !== 1 || flow.freeReference ||
      part.blocks.some(b => b.kind === "page-break")) return;
  const titleIndex = part.blocks.findIndex(b => b.id === "cv.documentTitle");
  const title = part.blocks[titleIndex];
  const name = part.blocks[titleIndex + 1];
  const person = part.blocks[titleIndex + 2];
  const school = part.blocks[titleIndex + 3];
  if (title?.kind !== "paragraph" || name?.kind !== "paragraph" ||
      name.id !== "cv.person.name" || person?.kind !== "section" ||
      person.id !== "cv.section.person" || person.blocks.length !== 1 ||
      school?.kind !== "section" || school.id !== "cv.section.schule" ||
      title.align !== "left" || name.align !== "left" ||
      twips(title.afterMm) !== 150 || twips(name.afterMm) !== 142 ||
      Math.round((title.exactLineHeightPt ?? 0) * 20) !== 270 ||
      Math.round((name.exactLineHeightPt ?? 0) * 20) !== 794) return;
  const table = person.blocks[0];
  if (table.kind !== "table" || table.id !== "cv.person.contact" || table.position ||
      table.rows.length !== 3 || table.rows.some(row => row.cells.length !== 2 ||
        row.cellRowSpans || row.spanContactColumns || row.minimumHeightMm)) return;
  const contact: Paragraph[] = [];
  for (const [i, row] of table.rows.entries()) {
    for (const [j, cell] of row.cells.entries()) {
      const p = cell[0];
      if (cell.length !== 1 || p?.kind !== "paragraph" || p.id !== CONTACT_GRID_IDS[i][j] ||
          p.runs.length !== 1 || p.align !== "left" || p.flowSurface || p.list ||
          !p.runs[0].text.trim() || /[\r\n\t]/u.test(p.runs[0].text) ||
          twips(p.afterMm) !== 0 || twips(p.beforeMm) !== (i === 2 ? 76 : 0) ||
          Math.round((p.exactLineHeightPt ?? 0) * 20) !== (i === 2 ? 298 : 321)) return;
      contact.push(p);
    }
  }
  const heading = walkBlocks([school]).find(p => p.id === "cv.section.schule.heading");
  if (heading?.kind !== "paragraph") return;
  const schoolGap = twips(heading.beforeMm);
  const schoolLine = Math.round((heading.exactLineHeightPt ?? 0) * 20);
  // Stock rubric projection can select the gold rule's taller line.
  if (!((schoolGap === 227 && schoolLine === 225) ||
        (schoolGap === 212 && schoolLine === 244)) || twips(heading.afterMm) !== 28) return;
  const measured = flow.measuredBaselinesByPage?.[0] ?? flow.measuredBaselines;
  const measuredById = new Map(measured?.map(r => [r.id,r]));
  // Unavailable proof for the simple stock contact is okay if the renderer
  // already emits the exact stock geometry; measured continuation is not.
  if ([name, ...contact].some(p => {
    const m = measuredById.get(p.id);
    return m !== undefined && m.lines !== 1;
  })) return;
  const birthBefore = twips(contact[4].beforeMm);
  const moved = twips(title.afterMm) + twips(name.afterMm) + birthBefore;
  title.afterMm = 0;
  name.afterMm = 0;
  contact[4].beforeMm = 0;
  contact[5].beforeMm = 0;
  heading.beforeMm = fromTwips(twips(heading.beforeMm) + moved);
}
