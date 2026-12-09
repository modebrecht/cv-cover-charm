import type { CvSidebarTextMetrics } from "./cv-sidebar-text-metrics";
import { cvPinnedBoldWordAdvance } from "./cv-bold-advance";
import { tableColumnWidths } from "./layouts";
import { walkBlocks, type DocumentPart, type Paragraph } from "./model";
import { twips } from "./xml";

function uniqueParagraph(blocks: ReturnType<typeof walkBlocks>, id: string) {
  const p = blocks.filter((b): b is Paragraph => b.kind === "paragraph" && b.id === id);
  return p.length === 1 ? p[0] : undefined;
}

/** A narrow opt-in for a measured single-page Terracotta grid where two
 * originally single-line practice titles do not both fit the Word lane.
 * Pin the otherwise fallback-dependent compact rubric heights and preserve
 * exact editable text, content order, colours and the source rule positions. */
export function projectTerracottaReadingGrid(part: DocumentPart, metrics?: CvSidebarTextMetrics) {
  if (part.id !== "cv" || part.layout.mode !== "sidebar" || part.layout.side !== "left" ||
      !metrics?.physical || metrics.longFlow || metrics.fieldPages || metrics.automaticSidePhoto ||
      metrics.contactHeaders) return;
  const sidebar = part.blocks.find(x => x.id === "cv.sidebar");
  if (sidebar?.kind !== "table" || sidebar.position || sidebar.rows.length !== 1) return;
  const row = sidebar.rows[0];
  if (row.cells.length !== 3 || row.cellRowSpans || row.spanContactColumns) return;
  const lanes = [walkBlocks(row.cells[0]), walkBlocks(row.cells[2])];
  if (lanes.flat().some(x => x.kind === "image" || x.kind === "page-break" || x.id === "cv.section.referenzen"))
    return;
  const fields = metrics.fields;
  const name = uniqueParagraph(lanes[1], "cv.person.name");
  if (!name || name.role !== "heading" || name.align !== "left" || name.beforeMm ||
      twips(name.afterMm) !== 352 || name.exactLineHeightPt !== undefined ||
      Math.round(name.lineHeight * 240) !== 206 || name.runs.length !== 3 ||
      name.runs.some(r => Math.round(r.style.sizePt * 2) !== 65 || !r.style.bold ||
         r.style.italic || r.style.horizontalScalePct || r.style.baselineLiftHalfPt) ||
      fields[name.id]?.visibleLineCount !== 1) return;
  const headings: {p:Paragraph; pitch:number}[] = [];
  for (const [lane, keys] of [
    ["person","sprachen","hobbys","staerken"], ["schule","erfahrung"],
  ].entries()) {
    for (const key of keys) {
      const h=uniqueParagraph(lanes[lane],"cv.section."+key+".heading");
      if (!h || h.role !== "heading" || h.align !== "left" || h.beforeMm ||
          twips(h.afterMm) !== (lane ? 31 : 34) ||
          h.runs.length !== 1 || !h.runs[0].style.bold ||
          Math.round(h.runs[0].style.sizePt*2)!==22 ||
          h.exactLineHeightPt!==undefined || h.minimumLineHeightPt ||
          Math.round(h.lineHeight*240)!==224 || fields[h.id]?.visibleLineCount!==1) return;
      headings.push({p:h,pitch:lane ? 10.9 : 11.65});
    }
  }
  const area=(part.page.widthMm-part.page.margins.left-part.page.margins.right);
  const main=tableColumnWidths(sidebar,sidebar.widthMm??area)[2];
  const practice=lanes[1].filter(b=>b.kind==="table" && /^cv\.entry\.erfahrung:[^.]+\.dateRail$/.test(b.id));
  if(practice.length!==2) return;
  const titles:Paragraph[]=[];
  for(const t of practice) {
    if(t.kind!=="table" || t.position || t.rows.length!==1 || t.rows[0].cells.length!==2 ||
       t.rows[0].cellRowSpans || t.rows[0].cellDecorations) return;
    const p=t.rows[0].cells[1][0];
    if(p?.kind!=="paragraph" || !p.id.endsWith(".title") || p.runs.length!==1 || p.align!=="left" ||
       p.indentMm || p.rightIndentMm || Math.round((p.exactLineHeightPt??0)*20)!==278 ||
       !fields[p.id]) return;
    const r=p.runs[0],s=r.style;
    if(r.text!==fields[p.id].text || !s.bold || s.italic || s.backgroundColor || s.trackingPt ||
       s.horizontalScalePct || s.baselineLiftHalfPt || Math.round(s.sizePt*2)!==25) return;
    const pp=cvPinnedBoldWordAdvance(r.text);
    const w=tableColumnWidths(t,t.widthMm??main)[1];
    const lane=(w-2*(t.decoration?.paddingXMm??0))*72/25.4;
    if(!pp || !Number.isFinite(lane) || lane<240 || lane>255) return;
    const measured=fields[p.id];
    const unused=lane-(measured.unbrokenTextWidthPt??Infinity);
    // The pre-pagination clone may wrap in a narrower track. Require a
    // matching single-line title already proven in this same compact lane
    // and independent browser ink within 2 pt of the physical track.
    // Leave deliberate multi-line titles untouched.
    const compactCloneWrap=titles.length===1 && measured.visibleLineCount===2 &&
      Math.abs(measured.documentScale-.9)<.005 && Math.abs(unused)<=2;
    if (measured.visibleLineCount!==1 && !compactCloneWrap) return;
    const max=Math.max(...pp.map(v=>v.full*12.5));
    if(max<lane-2 || max*.90>lane-1) return;
    titles.push(p);
  }
  const rubric=headings.find(x=>x.p.id==="cv.section.erfahrung.heading")?.p;
  if(!rubric || !rubric.rightIndentMm || twips(rubric.rightIndentMm)<3150 ||
     twips(rubric.rightIndentMm)>3460 || rubric.runs[0].style.horizontalScalePct)return;
  name.exactLineHeightPt=32.5;
  for(const {p,pitch} of headings)p.exactLineHeightPt=pitch;
  rubric.runs[0].style={...rubric.runs[0].style,horizontalScalePct:92};
  for(const p of titles)p.runs[0].style={...p.runs[0].style,horizontalScalePct:90};
}
