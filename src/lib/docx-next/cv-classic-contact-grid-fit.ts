import { tableColumnWidths } from "./layouts";
import type {DocumentPart} from "./model";
import { cvPinnedRegularWordAdvance } from "./cv-regular-advance";
import { twips } from "./xml";

export const CONTACT_GRID_IDS=[
 ["cv.person.address","cv.person.place"],
 ["cv.person.phone","cv.person.email"],
 ["cv.person.geburtsdatum.label","cv.person.geburtsdatum"],
] as const;
export type ClassicGridFitProof = {leftPt:number;offsetPt:number;
 fields:Record<string,{text:string}>};
const MM=25.4/72;
const fromTw=(t:number)=>t*25.4/1440;

/** Match the two authored editable tracks without narrowing the birth label
 * onto a second line in either native fallback face. No spacing is changed. */
export function projectClassicContactGridFit(part:DocumentPart,proof:ClassicGridFitProof|undefined) {
 if(!proof || part.id!=="cv" || part.layout.mode!=="classic" ||
   ![proof.leftPt,proof.offsetPt].every(Number.isFinite) || proof.offsetPt<70 || proof.offsetPt>82) return;
 const who=part.blocks.find(b=>b.id==="cv.section.person");
 const t=who?.kind==="section"&&who.blocks.length===1?who.blocks[0]:undefined;
 if(t?.kind!=="table" || t.id!=="cv.person.contact" || t.position || !t.widthMm ||
    t.widths.length!==2 || !t.columnWidthsMm || t.decoration?.borderWidthMm ||
    t.rows.length!==3 || t.rows.some(r=>r.cells.length!==2 || r.cells.some(c=>c.length!==1) ||
      r.cellDecorations||r.cellRowSpans||r.spanContactColumns))return;
 const pad=t.decoration?.paddingXMm??2;
 if(!Number.isFinite(pad)||pad<0||pad>1.4)return;
 const [a,b]=tableColumnWidths(t,t.widthMm);
 const existing=twips(a);
 const want=Math.round(proof.offsetPt*20);
 if(existing-want<55 || existing-want>205 || want<1400 || want>1640 ||
    fromTw(want)>t.widthMm*.49) return;
 const leftOrigin=(part.page.margins.left+(t.indentMm??0)+pad)/MM;
 const correction=proof.leftPt-leftOrigin;
 if(!Number.isFinite(correction)||Math.abs(correction)>4.6 ||
   correction < -0.75 || (correction>.75 && !(t.indentMm && t.indentMm>=20)))return;
 const nextIndent=twips(t.indentMm??0)+(correction>.75?Math.round(correction*20):0);
 const lane=[fromTw(want),t.widthMm-fromTw(want)];
 if(nextIndent<0 || lane[1]<28 ||
    fromTw(nextIndent)+t.widthMm>part.page.widthMm-part.page.margins.left+0.5)return;
 let label;
 for(const [i,row] of t.rows.entries()) {
  for(const [j,c] of row.cells.entries()) {
   const p=c[0];
   const id=CONTACT_GRID_IDS[i][j];
   if(p.kind!=="paragraph" || p.id!==id || p.runs.length!==1 || p.align!=="left" ||
      p.list||p.flowSurface||p.indentMm||p.rightIndentMm||
      !p.exactLineHeightPt||!proof.fields[id])return;
   const run=p.runs[0],s=run.style;
   if(run.text.trim()!==proof.fields[id].text || !run.text.trim() || run.text.length>46 ||
      s.bold||s.italic||s.allCaps||s.trackingPt||s.horizontalScalePct||
      !/^(Arial|Trebuchet MS)$/.test(s.font))return;
   const fontSize=Math.round(s.sizePt*2)/2;
   if(fontSize<8.5||fontSize>11.5)return;
   const m=cvPinnedRegularWordAdvance(run.text.trim());
   if(!m)return;
   const capacity=(lane[j]-2*pad)/MM;
   const maxWidth=Math.max(...m.map(x=>x.full))*fontSize;
   if(j===0 && i===2) {
    if(!/^.{5,23}:$/u.test(run.text) || maxWidth*.95>capacity+0.2 ||
      (a-2*pad)/MM-capacity<2.75)return;
    label=run;
   } else if(maxWidth+2.5>capacity)return;
  }
 }
 if(!label||!(b>20))return;
 label.style={...label.style,horizontalScalePct:95};
 t.columnWidthsMm=[lane[0],null];
 if(correction>.75)t.indentMm=fromTw(nextIndent);
}
