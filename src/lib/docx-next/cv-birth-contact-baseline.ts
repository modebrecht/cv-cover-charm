import { cvPinnedRegularWordAdvance } from "./cv-regular-advance";
import type { DocumentPart } from "./model";
import { tableColumnWidths } from "./layouts";

/** A measured contact grid has one birth row, not two independent line boxes.
 * Preserve the taller proved single-line pitch so the rest of the CV does not
 * move. Unmeasured and custom rows keep their established native geometry. */
export function alignPlainBirthContactBaseline(part: DocumentPart, shareContactPitch=false) {
  const contact=part.blocks.find(b=>b.id==="cv.section.person");
  if (part.id!=="cv" || part.layout.mode!=="classic" || contact?.kind!=="section" ||
      contact.blocks.length!==1) return;
  const t=contact.blocks[0];
  if(t.kind!=="table" || t.id!=="cv.person.contact" || t.widths.length!==2 || t.position) return;
  const row=t.rows.find(r=>r.cells[0]?.[0]?.id==="cv.person.geburtsdatum.label");
  if (!row || row.cells.length!==2 || row.cells.some(c=>c.length!==1) ||
      row.cellDecorations || row.cellRowSpans || row.spanContactColumns) return;
  const [[label],[date]]=row.cells;
  if (label.kind!=="paragraph" || date.kind!=="paragraph" ||
      date.id!=="cv.person.geburtsdatum" || label.align!=="left" || date.align!=="left" ||
      label.beforeMm!==date.beforeMm || label.afterMm!==date.afterMm) return;
  const spans=[label,date];
  const previousPitch=Math.max(...spans.flatMap(q=>[q.exactLineHeightPt??0,q.minimumLineHeightPt??0]));
  const peer=t.rows.flatMap(r=>r.cells.flat()).find(x=>x.id==="cv.person.address");
  const bodyPitch = shareContactPitch && peer?.kind==="paragraph" && peer.runs.length===1 &&
    Math.round((peer.runs[0].style.sizePt??0)*2)===Math.round((date.runs[0]?.style.sizePt??0)*2)
      ? peer.exactLineHeightPt : undefined;
  // Reuse the same exact line box already used by the neighbouring contact
  // text at this native size. Otherwise retain the conservative larger pitch.
  const pitch=bodyPitch!==undefined && Math.abs(bodyPitch-previousPitch)<=2 ? bodyPitch : previousPitch;
  if(!Number.isFinite(pitch)||pitch<13||pitch>18 || spans.every(q=>q.exactLineHeightPt===pitch))return;
  const maxWidth=part.page.widthMm-part.page.margins.left-part.page.margins.right-(t.indentMm??0);
  let widths: number[];
  try { widths=tableColumnWidths(t,t.widthMm??maxWidth); }
  catch { return; }
  const dateLift=date.runs[0]?.style.baselineLiftHalfPt;
  const canReconcileLegacyLift=dateLift!==undefined && Math.abs(dateLift)<=2 &&
    (date.exactLineHeightPt??previousPitch)<previousPitch-.5 && label.runs[0]?.style.baselineLiftHalfPt===undefined;
  const pad=(t.decoration?.paddingXMm??1.25)*2;
  if(!spans.every((p,i)=>{
    if (p.runs.length!==1 || p.flowSurface || p.list || p.bottomRule) return false;
    const {style:s,text}=p.runs[0];
    if(s.bold || s.italic || s.underline || s.allCaps || (s.baselineLiftHalfPt!==undefined && !(i===1 && canReconcileLegacyLift)) ||
       s.horizontalScalePct || s.trackingPt || !/^(Arial|Trebuchet MS)$/.test(s.font) || s.sizePt<9 || s.sizePt>12 ||
       pitch < s.sizePt*1.2 || !text.trim() || /[\r\n\t]/u.test(text))return false;
    const advance=cvPinnedRegularWordAdvance(text);
    const room=(widths[i]-pad-(p.indentMm??0)-(p.rightIndentMm??0))*72/25.4;
    // The Word serializer uses half-point font sizes. The unrounded Web
    // figure overstates the visible label width in narrow native grids.
    const nativeSizePt = Math.round(s.sizePt * 2) / 2;
    return !!advance && advance.every(f=>f.full * nativeSizePt + 1.4 <= room);
  }))return;
  if(label.runs[0].style.sizePt!==date.runs[0].style.sizePt || label.runs[0].style.font!==date.runs[0].style.font) return;
  if(canReconcileLegacyLift) delete date.runs[0].style.baselineLiftHalfPt;
  for(const q of spans) {
    q.exactLineHeightPt=pitch;
    delete q.minimumLineHeightPt;
  }
}

/** One value track for the whole contact grid, based on its real Web column.
 * Change cell widths only after confirming plain content fits both native faces. */
export function matchBirthContactValueTrack(
  part: DocumentPart, flow: import("./interior-metrics").InteriorTextMetrics["cvPageFlow"],
) {
  if (part.id!=="cv" || part.layout.mode!=="classic" || !flow || flow.freeReference ||
      flow.pages!==2) return;
  const ids=[["address","place"],["phone","email"],["geburtsdatum.label","geburtsdatum"]]
    .map(row=>row.map(id=>"cv.person."+id));
  const ps=flow.measuredBaselinesByPage?.[0]??flow.measuredBaselines??[];
  const [address,place,phone,email,birth]=[ids[0][0],ids[0][1],ids[1][0],ids[1][1],ids[2][1]]
     .map(id=>ps.find(p=>p.id===id));
  if (!address || !place || !phone || !email || !birth ||
      [address,place,phone,email,birth].some(p=>p.lines!==1 || p.xPt==null || !Number.isFinite(p.xPt)) ||
      Math.abs(address.xPt!-phone.xPt!)>.5 || Math.abs(place.xPt!-email.xPt!)>.5 ||
      Math.abs(place.xPt!-birth.xPt!)>.5) return;
  const offset=place.xPt!-address.xPt!;
  if(offset<80 || offset>89) return;
  const q=part.blocks.find(b=>b.id==="cv.section.person");
  const t=q?.kind==="section"&&q.blocks.length===1?q.blocks[0]:undefined;
  if(t?.kind!=="table" || t.id!=="cv.person.contact" || t.position ||
     !t.widthMm || t.widths.length!==2 || t.rows.length!==3 ||
     t.decoration?.borderWidthMm || t.rows.some(row=>row.cells.length!==2 ||
      row.cellRowSpans || row.cellDecorations || row.spanContactColumns))return;
  const ptmm=25.4/72;
  const pad=t.decoration?.paddingXMm??0;
  const origin=(part.page.margins.left+(t.indentMm??0)+pad)/ptmm;
  if(pad<0 || pad>1.5 || Math.abs(origin-address.xPt!)>.9)return;
  const want=Math.round(offset*20)/20;
  const current=tableColumnWidths(t,t.widthMm)[0]/ptmm;
  if(current-want<1 || current-want>17 || t.widthMm/ptmm-want<100)return;
  for(const [i,row] of t.rows.entries()) for(const [j,cell] of row.cells.entries()) {
    const item=cell.length===1 ? cell[0]:undefined;
    if(item?.kind!=="paragraph" || item.id!==ids[i][j] || item.runs.length!==1 ||
       item.align!=="left" || item.flowSurface || item.list || item.indentMm ||
       item.rightIndentMm) return;
    const {text,style}=item.runs[0];
    if(!text.trim() || style.bold || style.italic || style.underline || style.allCaps ||
       style.trackingPt || style.horizontalScalePct || !/^(Arial|Trebuchet MS)$/.test(style.font))
       return;
    const literal=ps.find(p=>p.id===item.id);
    if(literal && literal.text.trim()!==text.trim())return;
    const measured=cvPinnedRegularWordAdvance(text.trim());
    if(!measured)return;
    const demand=Math.max(...measured.map(x=>x.full))*Math.round(style.sizePt*2)/2;
    if(demand+2>(j===0?want:t.widthMm/ptmm-want))return;
  }
  // The contact rows share type, so they can share the address baseline
  // and exact line box. Keep recovered space below the contact block.
  if (import.meta.env.VITE_CV_BIRTH_CONTACT_CADENCE_276_PILOT==="1") {
    const groups=t.rows.map(row=>row.cells.map(cell=>cell[0]));
    if(groups.every(row=>row.every(item=>item.kind==="paragraph"))) {
      const cells=groups.flat().filter(item=>item.kind==="paragraph");
      if(cells.length===6) {
        const anchor=cells[0], pitch=anchor.exactLineHeightPt;
        const lift=anchor.runs[0].style.baselineLiftHalfPt??0;
        const last=cells.slice(4);
        const reserve=Math.max(...last.map(item=>Math.max(item.exactLineHeightPt??0,item.minimumLineHeightPt??0)));
        const size=anchor.runs[0].style.sizePt;
        if(pitch!==undefined && Math.abs(lift)<=5 && pitch>=size*1.2 &&
           reserve>=pitch-.05 && reserve-pitch<=2.3 &&
           cells.slice(0,4).every(item=>Math.abs((item.exactLineHeightPt??0)-pitch)<.05 && (item.minimumLineHeightPt??pitch)<=pitch+2.3) &&
           cells.every(item=>Math.abs(item.beforeMm??0)<.008 && Math.abs(item.afterMm??0)<.008 &&
             Math.round(item.runs[0].style.sizePt*2)===Math.round(size*2) && item.runs[0].style.font===anchor.runs[0].style.font &&
             Math.abs(item.runs[0].style.baselineLiftHalfPt??0)<=8)) {
          for(const item of cells) {
            if(lift) item.runs[0].style.baselineLiftHalfPt=lift;
            else delete item.runs[0].style.baselineLiftHalfPt;
          }
          for(const item of last) {
            item.exactLineHeightPt=pitch;
            delete item.minimumLineHeightPt;
            item.afterMm=Math.max(0,reserve-pitch)*ptmm;
          }
          if(lift) for(const item of cells)
            contactCadenceProof.set(item,{part,run:item.runs[0],pitch,lift,afterMm:item.afterMm??0});
        }
      }
    }
  }
  t.columnWidthsMm=[want*ptmm,null];
  if(pad && t.decoration) {
    t.indentMm=(t.indentMm??0)+pad;
    t.decoration={...t.decoration,paddingXMm:0};
  }
}

type CadenceParagraph = import("./model").Paragraph;
type CadenceRun = CadenceParagraph["runs"][number];
const contactCadenceProof=new WeakMap<CadenceParagraph,{
  part:DocumentPart;run:CadenceRun;pitch:number;lift:number;afterMm:number;
}>();
export function validProvedBirthContactCadence(part:DocumentPart,p:CadenceParagraph,r:CadenceRun){
  const proof=contactCadenceProof.get(p);
  return !!proof && proof.part===part && proof.run===r && p.runs.length===1 && p.runs[0]===r &&
    part.id==="cv" && part.layout.mode==="classic" && p.align==="left" && !p.list && !p.flowSurface &&
    /^cv[.]person[.](address|place|phone|email|geburtsdatum([.]label)?)$/.test(p.id) &&
    !r.style.bold && !r.style.italic && !r.style.underline && !r.style.allCaps && !r.style.trackingPt &&
    !r.style.horizontalScalePct && !r.style.backgroundColor &&
    p.exactLineHeightPt===proof.pitch && proof.pitch>=r.style.sizePt*1.2 &&
    r.style.baselineLiftHalfPt===proof.lift && Number.isInteger(proof.lift) && proof.lift>=1 && proof.lift<=5 &&
    (p.afterMm??0)===proof.afterMm && proof.afterMm>=0 && proof.afterMm<=.82;
}
