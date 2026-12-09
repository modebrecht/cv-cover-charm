import { walkBlocks, type DocumentPart } from "./model";
import { cvPinnedRegularWordAdvance } from "./cv-regular-advance";

export const CV_CONTACT_INK_IDS = ["cv.person.address","cv.person.phone","cv.person.email"] as const;
export type CvContactInk = Partial<Record<typeof CV_CONTACT_INK_IDS[number], {
  text:string; prefixPt:number;
}>>;

/** Only compress a genuine width excess in both supported font profiles. */
export function cvSidebarContactScale(text:string, sizePt:number, prefixPt:number) {
  if (Array.from(text).length < 8 || Array.from(text).length > 38 ||
    !(prefixPt >= 37 && prefixPt <= 106) || ![10.5,11.5].includes(sizePt)) return;
  const advances = cvPinnedRegularWordAdvance(text);
  if (!advances) return;
  const [a,b] = advances.map(({prefix})=>prefix * sizePt);
  if (Math.min(a,b) < prefixPt + 2.4 || Math.max(a,b) > prefixPt * 1.28) return;
  const pct = Math.round(100 * prefixPt / (.7*a + .3*b));
  if (pct < 83 || pct > 97) return;
  return Math.max(90,pct);
}

/** Retain the existing editable structured fields and exact contact pitch. */
export function projectSidebarContactInk(part:DocumentPart, proof:CvContactInk|undefined) {
  if (!proof || part.id !== "cv" || part.layout.mode !== "sidebar") return;
  const frame = part.blocks.find(p=>p.id==="cv.sidebar");
  if (frame?.kind!=="table" || frame.position || frame.rows.length!==1 ||
    frame.rows[0].cells.length!==3 || frame.rows[0].cellRowSpans || frame.rows[0].spanContactColumns) return;
  const cell=frame.rows[0].cells[part.layout.side==="left"?0:2];
  for (const p of walkBlocks(cell)) {
    if (p.kind!=="paragraph" || p.align!=="left" || p.flowSurface || p.list ||
      p.runs.length !== 1 || !p.exactLineHeightPt ||
      ![280,286].includes(Math.round(p.exactLineHeightPt*20))) continue;
    const run=p.runs[0], style=run.style;
    const id=CV_CONTACT_INK_IDS.find(id=>id===run.fieldId);
    if (!id || !proof[id] || proof[id].text !== run.text.trim() ||
      style.bold || style.italic || style.allCaps || style.baselineLiftHalfPt ||
      style.horizontalScalePct || Math.abs(style.trackingPt??0)>.025 ||
      !/^(Arial|Trebuchet MS)$/.test(style.font)) continue;
    const pct=cvSidebarContactScale(proof[id].text,Math.round(style.sizePt*2)/2,proof[id].prefixPt);
    if (pct) run.style={...style,horizontalScalePct:pct};
  }
}
