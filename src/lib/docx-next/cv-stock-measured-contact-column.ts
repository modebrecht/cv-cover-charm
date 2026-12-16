import type { DocumentPart, Paragraph } from "./model";
import type { InteriorTextMetrics } from "./interior-metrics";
import { tableColumnWidths } from "./layouts";
import { cvPinnedRegularWordAdvance } from "./cv-regular-advance";

const pointMm=25.4/72;
const templates=new Set(["blockig","colorful","edge","forestFlow","gallery","glow","horizon","sunrise","violetPulse"]);
const fields=["address","place","phone","email","geburtsdatum.label","geburtsdatum"].map(x=>"cv.person."+x);

/** Keep the stock editable table and text metrics; align its second column
 * to the actual Web track only when every existing contact fits both native faces. */
export function alignStockMeasuredContactColumn(part:DocumentPart,flow:InteriorTextMetrics["cvPageFlow"],template:string){
  if(part.id!=="cv" || part.layout.mode!=="classic" || !templates.has(template) ||
     !flow || flow.freeReference || flow.pages!==2)return;
  const section=part.blocks.find(b=>b.id==="cv.section.person");
  if(section?.kind!=="section" || section.blocks.length!==1 || section.startPage!==1)return;
  const table=section.blocks[0];
  if(table.kind!=="table" || table.id!=="cv.person.contact" || table.position ||
     table.widths.length!==2 || !table.widthMm || table.rows.length!==3 ||
     table.decoration?.paddingXMm || table.decoration?.borderWidthMm ||
     table.rows.some(r=>r.cells.length!==2 || r.cells.some(c=>c.length!==1) ||
       r.cellRowSpans || r.cellDecorations || r.spanContactColumns))return;
  const rows=table.rows.flatMap(r=>r.cells.map(c=>c[0]));
  if(!rows.every((r,i):r is Paragraph=>r.kind==="paragraph" && r.id===fields[i] &&
     r.role==="body" && r.align==="left" && !r.indentMm && !r.rightIndentMm &&
     !r.flowSurface && !r.list && !r.bottomRule && r.runs.length===1))return;
  const observed=flow.measuredBaselinesByPage?.[0]??flow.measuredBaselines??[];
  const sample=fields.map(id=>observed.find(o=>o.id===id));
  if(![0,1,2,3,5].every(i=>sample[i]?.lines===1 && Number.isFinite(sample[i].xPt) &&
     sample[i].text.trim()===rows[i].runs[0].text.trim()))return;
  const [address,place,phone,email,,birth]=sample;
  const l=address!.xPt!,r=place!.xPt!;
  if(Math.abs(phone!.xPt!-l)>.45 || Math.abs(email!.xPt!-r)>.45 || Math.abs(birth!.xPt!-r)>.45)return;
  const start=(part.page.margins.left+(table.indentMm??0))/pointMm;
  if(Math.abs(l-start)>.8)return;
  const desired=Math.round((r-l)*20)/20;
  // Noto measures the stock birth label wider than Cabin. Preserve its
  // single line and leave a small visible gap before the date.
  const birthLabel=rows[4].runs[0];
  const labelFaces=cvPinnedRegularWordAdvance(birthLabel.text.trim());
  if(!labelFaces)return;
  const labelSize=Math.round(birthLabel.style.sizePt*2)/2;
  const labelFloor=Math.ceil((Math.max(...labelFaces.map(f=>f.full))*labelSize+.42)*20)/20;
  const width=Math.max(labelFloor,desired);
  const total=table.widthMm/pointMm;
  const previous=tableColumnWidths(table,table.widthMm)[0]/pointMm;
  if(desired<69 || desired>86 || previous-desired<4.5 || previous-desired>9 || previous-width<.75 ||
     total-width<100)return;
  for(const [i,row] of rows.entries()){
    const {text,style}=row.runs[0];
    if(!text.trim() || /[\r\n\t]/u.test(text) || !/^(Arial|Trebuchet MS)$/.test(style.font) ||
       style.bold || style.italic || style.underline || style.allCaps || style.backgroundColor ||
       Math.abs(style.trackingPt??0)>.05 || (style.horizontalScalePct??100)>100 ||
       style.sizePt<9 || style.sizePt>13)return;
    const nativeSize=Math.round(style.sizePt*2)/2;
    const faces=cvPinnedRegularWordAdvance(text.trim());
    // Use uncondensed advance to preserve line count even if fallback differs.
    if(!faces || !faces.every(f=>f.full*nativeSize+(i===4?.42:2)<=(i%2===0?width:total-width)+1e-9))return;
  }
  table.columnWidthsMm=[width*pointMm,null];
}
