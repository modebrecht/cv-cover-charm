import type { InteriorTextMetrics } from "./interior-metrics";
import { type DocumentPart, walkBlocks } from "./model";
import { twips } from "./xml";

type Flow = NonNullable<InteriorTextMetrics["cvPageFlow"]>;
/** Move the duplicate birth-row space below the contact table. The first
 * body heading and later editable flow keep their previous positions. */
export function projectVerlaufBirthPhase(cv: DocumentPart, flow: Flow) {
  if(cv.id!=="cv"||cv.layout.mode!=="classic"||flow.pages!==1||flow.freeReference)return;
  const i=cv.blocks.findIndex(q=>q.id==="cv.section.person");
  const name=cv.blocks[i-1],contact=cv.blocks[i],school=cv.blocks[i+1];
  if(name?.kind!=="paragraph"||name.id!=="cv.person.name"||
    Math.round((name.exactLineHeightPt??0)*20)!==755 || twips(name.afterMm)!==142 ||
    contact?.kind!=="section"||contact.blocks.length!==1||school?.kind!=="section"||school.id!=="cv.section.schule")return;
  const table=contact.blocks[0];
  if(table.kind!=="table"||table.id!=="cv.person.contact"||table.rows.length!==3||table.position)return;
  const row=table.rows.at(-1)!;
  if(row.cells.length!==2||row.cellRowSpans||row.spanContactColumns||row.minimumHeightMm||
     row.cells.some(c=>c.length!==1))return;
  const [z,a]=row.cells.map(c=>c[0]);
  if(z.kind!=="paragraph"||a.kind!=="paragraph"||
     z.id!=="cv.person.geburtsdatum.label"||a.id!=="cv.person.geburtsdatum"||
     [z,a].some(p=>p.runs.length!==1||p.align!=="left"||p.flowSurface||p.list||
       Math.round((p.exactLineHeightPt??0)*20)!==298||twips(p.beforeMm)!==76||twips(p.afterMm)!==0))return;
  const h=walkBlocks([school]).find(p=>p.id==="cv.section.schule.heading");
  if(h?.kind!=="paragraph"||twips(h.beforeMm)!==0||
     Math.round((h.exactLineHeightPt??0)*20)!==244 || twips(h.afterMm)!==0)return;
  z.beforeMm=0; a.beforeMm=0;
  h.beforeMm=76*25.4/1440;
}
