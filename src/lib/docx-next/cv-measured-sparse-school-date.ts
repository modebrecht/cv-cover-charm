import { cvPinnedRegularWordAdvance } from "./cv-regular-advance";
import type { CvWrappedSchoolDate } from "./cv-date-advance.browser";
import type { InteriorTextMetrics } from "./interior-metrics";
import { walkBlocks, type DocumentPart } from "./model";
import { twips } from "./xml";

type Flow = NonNullable<InteriorTextMetrics["cvPageFlow"]>;

/** Keep the measured date's natural lines without changing the font or moving
 * the title. Borrow only part of the adjacent native indent, and only when both
 * native faces fit each measured line with room to spare. */
export function sparseSchoolDateBorrow(proof: CvWrappedSchoolDate, railTwips:number,
    titleIndentTwips:number, sizePt:number): number {
  const lines=proof.rows;
  if(lines.length!==3 || lines.join(" ")!==proof.text ||
     !/^[\p{L}0-9. ]{29,62}$/u.test(proof.text) ||
     !Number.isFinite(railTwips) || !Number.isFinite(titleIndentTwips) ||
     sizePt!==11 || railTwips<1490 || railTwips>1560 ||
     titleIndentTwips<260 || titleIndentTwips>294)return 0;
  const advances=(s:string)=>cvPinnedRegularWordAdvance(s)?.map(x=>x.full*sizePt);
  const full=lines.map(advances);
  const extended=lines.slice(0,-1).map((s,i)=>advances(s+" "+lines[i+1].split(" ")[0]));
  if(full.some(x=>!x)||extended.some(x=>!x))return 0;
  const longest=Math.max(...full.flatMap(x=>x!));
  const firstNext=Math.min(...extended.flatMap(x=>x!));
  if(longest<=railTwips/20+.25)return 0;
  for(let delta=20;delta<=160 && titleIndentTwips-delta>=105;delta+=20){
    const width=(railTwips+delta)/20;
    if(longest+1.5<=width && width+1.5<firstNext)return delta;
  }
  return 0;
}

export function planSparseSchoolDate(part:DocumentPart,flow:Flow,datePitch=264) {
  if(part.id!=="cv" || part.layout.mode!=="classic" || flow.pages!==2 || flow.freeReference ||
     part.page.widthMm!==210 || part.page.heightMm!==297)return;
  const seam=part.blocks.findIndex(b=>b.kind==="page-break" && b.id==="cv.classic.page.2" && b.pageBreakBefore);
  if(seam<0 || part.blocks.filter(b=>b.kind==="page-break").length!==1)return;
  const first=part.blocks.slice(0,seam);
  if(walkBlocks(first).some(b=>b.kind==="image"||b.kind==="paragraph-frame"))return;
  const section=first.find(b=>b.kind==="section" && b.id==="cv.section.schule");
  if(section?.kind!=="section" || section.width!=="full" || section.contentIndentMm ||
     section.blocks.length!==1)return;
  const [entry]=section.blocks;
  if(entry.kind!=="entry" || entry.blocks.length!==1)return;
  const [rail]=entry.blocks;
  if(rail.kind!=="table" || rail.id!==entry.id+".dateRail" || rail.position || rail.bodyBoundary ||
     rail.rows.length!==1 || rail.rows[0].cells.length!==2 ||
     rail.rows[0].minimumHeightMm || rail.rows[0].cellDecorations ||
     rail.rows[0].cellRowSpans || rail.rows[0].spanContactColumns ||
     rail.decoration?.paddingXMm)return;
  const [a,b]=rail.rows[0].cells;
  const [date]=a, [title]=b;
  const widths=rail.columnWidthsMm;
  if(a.length!==1 || b.length!==1 || date.kind!=="paragraph" || title.kind!=="paragraph" ||
     date.id!==entry.id+".date" || title.id!==entry.id+".title" || date.runs.length!==1 ||
     date.align!=="left" || title.align!=="left" || date.indentMm || date.rightIndentMm ||
     title.rightIndentMm || !title.indentMm || !widths || widths.length!==2 || !widths[0] ||
     Math.round((date.exactLineHeightPt??0)*20)!==datePitch)return;
  const f=flow.fields[date.id], h=flow.fields[title.id];
  const proof=f?.wrappedSchoolDate;
  if(f?.page!==1 || h?.page!==1 || !proof ||
     title.runs.map(r=>r.text).join("").trim()!==proof.title)return;
  const run=date.runs[0], s=run.style;
  if(run.text.trim()!==proof.text || s.bold || s.italic || s.trackingPt || s.baselineLiftHalfPt ||
     s.horizontalScalePct || !/^(Arial|Trebuchet MS)$/.test(s.font))return;
  const delta=sparseSchoolDateBorrow(proof,twips(widths[0]),twips(title.indentMm),Math.round(s.sizePt*2)/2);
  if(!delta)return;
  const mm=delta*25.4/1440;
  const initialWidth=widths[0], initialIndent=title.indentMm;
  return () => {
    widths[0] = initialWidth+mm;
    if(widths[1]!=null)widths[1]-=mm;
    title.indentMm = initialIndent-mm;
  };
}

/** Only replace the font-relative opening box with the measured single-line
 * pitch. Keep multiline names on native flow. The guarded sparse date/prose
 * combination may also use a short one-line name with up to two descenders. */
export function planDiagonalSparseNamePitch(part:DocumentPart,flow:Flow, nativeReservePt=0, allowShortDescenders=false) {
  if(part.id!=="cv" || part.layout.mode!=="classic" || flow.pages!==2 || flow.freeReference)return;
  const a=part.blocks.find(b=>b.id==="cv.person.name");
  const m=flow.measuredBaselinesByPage?.[0]?.find(b=>b.id==="cv.person.name");
  const addr=flow.measuredBaselinesByPage?.[0]?.find(b=>b.id==="cv.person.address");
  if(a?.kind!=="paragraph" || a.role!=="heading" || a.align!=="left" || a.exactLineHeightPt ||
     a.lineHeight<=0 || Math.round(a.lineHeight*240)!==209 || twips(a.afterMm)<138 || twips(a.afterMm)>146 ||
     a.flowSurface || a.list || a.rightIndentMm || !a.runs.length || a.runs.length>3 ||
     a.runs.some(r=>!r.style.bold || r.style.italic || r.style.baselineLiftHalfPt || r.style.horizontalScalePct ||
       !/^(Arial|Trebuchet MS)$/.test(r.style.font) || Math.round(r.style.sizePt*2)!==65) ||
     m?.lines!==1 || addr?.lines!==1 || !m.leadingPx || !m.sizePx || !m.sizePt ||
     !m.firstWidthPt || m.firstWidthPt<(allowShortDescenders ? 136 : 190) || m.firstWidthPt>242 ||
     !m.xPt || Math.abs(m.xPt-(addr.xPt??0))>.2 ||
     Math.abs(m.sizePt-32.39)>.15 || Math.abs(addr.baselinePt-m.baselinePt-24.14)>.7 ||
     !/^[A-Za-zÀ-ž '’-]{8,34}$/u.test(m.text) ||
     (allowShortDescenders ? !/^[^gjpqy]*[gjpqy](?:[^gjpqy]*[gjpqy])?[^gjpqy]*$/.test(m.text) || m.firstWidthPt>=190 : /[gjpqy]/.test(m.text)) ||
     a.runs.map(r=>r.text).join("").trim()!==m.text.trim())return;
  const pitch=Math.round(m.leadingPx*m.sizePt/m.sizePx*20)/20;
  if(!Number.isFinite(pitch) || pitch<32 || pitch>32.15 || pitch<m.sizePt*.985)return;
  return ()=>{a.exactLineHeightPt=pitch+nativeReservePt;};
}
