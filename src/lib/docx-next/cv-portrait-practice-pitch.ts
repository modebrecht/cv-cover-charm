import type { InteriorTextMetrics } from "./interior-metrics";
import type { DocumentPart, Paragraph } from "./model";
import { twips } from "./xml";

type Flow = NonNullable<InteriorTextMetrics["cvPageFlow"]>;
const text = (value: string) => value.normalize("NFKC").replace(/\s+/gu, " ").trim();
const asMm = (n: number) => n * 25.4 / 1440;

/** The contact grid keeps its own measured geometry; the full-width
 * practice rows below it still need the browser's measured vertical cadence.
 * Keep the line pitch, original native text, image, controls and page seam.
 * Only give back the excess trailing spacing on precisely witnessed rows. */
export function projectMeasuredPortraitPracticePitch(part: DocumentPart, flow: Flow, widenedContact: boolean | "compact" = false) {
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.freeReference ||
      flow.pages !== 2 || flow.measuredBaselinesByPage?.length !== 2) return;
  const seam = part.blocks.findIndex(x => x.kind === "page-break" && x.id === "cv.classic.page.2");
  if (seam < 0) return;
  const first = part.blocks.slice(0, seam);
  if (!first.some(x => x.kind === "image" && x.placement === "left")) return;
  const practice = first.find(x => x.id === "cv.section.erfahrung");
  if (practice?.kind !== "section" || practice.width !== "full" || practice.startPage !== 1 ||
      practice.blocks.length < 7 || practice.blocks.length > 10) return;
  const measured = flow.measuredBaselinesByPage[0];
  const sample = new Map(measured.map(row => [row.id,row]));
  if (measured.length !== sample.size) return;
  const compact = widenedContact === "compact";
  const tail = compact ? 27 : widenedContact ? 5 : 34;
  const rows: {body:Paragraph; baseline:number; nativePitch:number}[] = [];
  const order = ["title","place","description"];
  for (const entry of practice.blocks) {
    if (entry.kind !== "entry" || entry.blocks.length !== 1) return;
    const rail = entry.blocks[0];
    if (rail.kind !== "table" || rail.position || rail.id !== entry.id + ".dateRail" ||
        rail.rows.length !== 1 || rail.rows[0].cells.length !== 2 ||
        rail.compactReadingBoundaries !== "one-twip" || rail.rows[0].cellRowSpans ||
        rail.rows[0].spanContactColumns || rail.decoration?.paddingYMm) return;
    const right = rail.rows[0].cells[1];
    if (right.length !== 3 || !right.every((p): p is Paragraph => p.kind === "paragraph")) return;
    const fields = right as [Paragraph, Paragraph, Paragraph];
    const [title, , body] = fields;
    if (fields.some((p,j) => {
      const a = sample.get(p.id);
      return !a || a.lines !== (j===2 ? 2 : 1) || !Number.isFinite(a.baselinePt) ||
        p.id !== entry.id + "." + order[j] || p.runs.length !== 1 ||
        text(p.runs[0].text) !== text(a.text) || p.flowSurface || p.list || p.bottomRule ||
        p.beforeMm || twips(p.afterMm) !== (j===2 ? tail : 28) ||
        !p.exactLineHeightPt || Math.round(p.exactLineHeightPt*20) !== [281,249,263][j];
    })) return;
    // The date cell stays shorter and does not own row height. The native
    // text advances by title, place, two description lines and its tail.
    const nativePitch = fields.reduce((sum,p,j)=>sum+Math.round(p.exactLineHeightPt!*20)*(j===2?2:1)+twips(p.afterMm),2);
    rows.push({body,baseline:sample.get(title.id)!.baselinePt,nativePitch});
  }
  const loss = rows.slice(0,-1).map((r,j) =>
    r.nativePitch - Math.round((rows[j+1].baseline-r.baseline)*20));
  const least = Math.min(...loss), most = Math.max(...loss);
  if (most-least>1 || (compact ? least < -1 || most > 1 : widenedContact ? least < -23 || most > -21 : least < 5 || most > 9))return;
  if (widenedContact) {
    const h=practice.heading, mark=h && sample.get(h.id);
    // Fixing the wrapped contact frees the body budget. The first heading
    // had retained legacy lead reserved for the taller, squeezed contact.
    if (!h||!mark||mark.lines!==1||h.runs.length!==1||
        text(mark.text)!==text(h.runs[0].text)||twips(h.beforeMm)!==(compact?139:180)||
        Math.round((h.exactLineHeightPt??0)*20)!==244||twips(h.afterMm)!==28)return;
    if (compact) {
      const school=first.find(b=>b.id==="cv.section.schule");
      const sh=school?.kind==="section"?school.heading:undefined;
      const marker=sh&&sample.get(sh.id);
      if(rows.length!==8||!sh||!marker||marker.lines!==1||sh.runs.length!==1||
         text(marker.text)!==text(sh.runs[0].text)||twips(sh.beforeMm)!==291||
         twips(sh.afterMm)!==28||Math.round((sh.exactLineHeightPt??0)*20)!==244)return;
      sh.beforeMm=asMm(166);
      h.beforeMm=asMm(15);
    } else h.beforeMm=asMm(90);
  }
  for (const row of rows) row.body.afterMm = asMm(tail-least);
  return true;
}
