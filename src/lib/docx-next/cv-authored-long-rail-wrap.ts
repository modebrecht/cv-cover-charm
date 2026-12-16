import { cvPinnedBoldWordAdvance } from "./cv-bold-advance";
import { cvPinnedRegularWordAdvance } from "./cv-regular-advance";
import type { InteriorTextMetrics } from "./interior-metrics";
import { tableColumnWidths } from "./layouts";
import { type DocumentPart, type Paragraph, walkBlocks } from "./model";
import { twips } from "./xml";

type Flow = NonNullable<InteriorTextMetrics["cvPageFlow"]>;
type Face = NonNullable<ReturnType<typeof cvPinnedRegularWordAdvance>>;

function greedyLineCount(words: Face[], space: Face, face: number, cap: number) {
  let lines = 1, current = 0;
  for (const token of words) {
    const width = token[face].full;
    if (width > cap) return undefined;
    const next = current + (current ? space[face].full : 0) + width;
    if (next <= cap) current = next;
    else {lines++; current = width;}
  }
  return lines;
}

const plain = (p: Paragraph, authoredText: string, bold: boolean) => {
  if (p.role !== "body" || p.align !== "left" || p.list || p.flowSurface ||
      p.fieldControls || p.controlPlacement || p.rightIndentMm || p.beforeMm || p.bottomRule ||
      p.leadingRule || p.runs.length !== 1 || !p.exactLineHeightPt) return;
  const r = p.runs[0], s = r.style;
  if (r.text !== authoredText || /(^ | $|  |[\r\n\t\u00a0\u00ad])/u.test(r.text) ||
      !["Arial","Times New Roman","Trebuchet MS"].includes(s.font) ||
      !!s.bold !== bold || s.italic || s.underline || s.trackingPt ||
      s.allCaps || s.baselineLiftHalfPt || s.backgroundColor ||
      (s.horizontalScalePct??100) !== 100 || Math.round(s.sizePt * 2) !== 21) return;
  return r.text;
};

const inset = (nativeCapacityPt: number, lo: number, hi: number, maxMm: number) => {
  if (![nativeCapacityPt,lo,hi].every(Number.isFinite) || hi-lo < 3.5 || nativeCapacityPt < hi + 7) return;
  const window = (lo + hi) / 2;
  const change = Math.round((nativeCapacityPt-window)*20)*25.4/1440;
  return change >= 5 && change <= maxMm ? change : undefined;
};

/** Some faces cannot put the same word on a boundary at any shared
 * width. Preserve both editable lines, allowing a single word to move
 * between them, and choose the smallest inset with a two-point reserve. */
function relaxedTwoLineTitle(words:string[], authorsFirst:number, cap:number) {
  const variants=words.map(w=>cvPinnedBoldWordAdvance(w,1));
  const space=cvPinnedBoldWordAdvance(" ",1);
  if(!space||variants.some(v=>!v))return;
  const all=variants as NonNullable<ReturnType<typeof cvPinnedBoldWordAdvance>>[];
  const stable=(pointWidth:number,face:number)=>{
    let lines=1,current=0,first=0;
    for(const w of all){
      const advance=w[face].full*10.5;
      if(advance>pointWidth)return false;
      const next=current+(current?space[face].full*10.5:0)+advance;
      if(next>pointWidth){lines++;current=advance;}
      else current=next;
      if(lines===1)first++;
    }
    return lines===2&&Math.abs(first-authorsFirst)<=1&&first>=4&&words.length-first>=2;
  };
  for(let w=Math.floor((cap-6)*2)/2;w>=cap-54*72/25.4;w-=.5){
    if([0,1].every(face=>[-2,0,2].every(off=>stable(w+off,face))))
      return Math.round((cap-w)*20)*25.4/1440;
  }
}

/** In a paragraph with a genuinely missing fourth line, a different word
 * break is preferable to copying soft wraps into the editable content. Keep
 * a full line count in both native faces, with no single orphan word. */
function relaxedFourLineProse(tokens:Face[], space:Face, cap:number) {
  const stable=(pointWidth:number,face:number)=>{
    const capacity=pointWidth/10.5;
    let count=0,current=0,lines=1;
    for(const t of tokens){
      const width=t[face].full;
      if(width>capacity)return false;
      const next=current+(current?space[face].full:0)+width;
      if(next>capacity){count=1;current=width;lines++;}
      else {current=next;count++;}
    }
    return lines===4&&count>=2&&current*10.5>=40;
  };
  for(let w=Math.floor((cap-8)*2)/2;w>=cap-24*72/25.4;w-=.5){
    if([0,1].every(face=>[-2,0,2].every(off=>stable(w+off,face))))
      return Math.round((cap-w)*20)*25.4/1440;
  }
}

/** Preserve two-line titles and four-line prose witnessed in the browser when
 * the narrower pinned native type would otherwise swallow a complete line.
 * Reflow remains native and continuous; constrain only the affected paragraph,
 * without adding hard line breaks, changing font size, or moving the rail. */
export function projectAuthoredLongRailWrap(part: DocumentPart, flow: Flow, template: string) {
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.pages !== 2 ||
      flow.freeReference || flow.measuredBaselinesByPage?.length !== 2 ||
      !["colorful","edelDark"].includes(template)) return;
  const seam = part.blocks.findIndex(b => b.kind === "page-break");
  if (seam < 0 || part.blocks[seam].id !== "cv.classic.page.2" ||
      part.blocks.slice(seam+1).some(b=>b.kind==="page-break")) return;
  const width = part.page.widthMm-part.page.margins.left-part.page.margins.right;
  const paperEnd = part.page.heightMm-part.page.margins.bottom;
  const space = cvPinnedRegularWordAdvance(" ");
  if (!space || part.page.heightMm !== 297 || width < 165 || width > 180) return;
  for (let ix=0;ix<2;ix++) {
    const page=flow.measuredBaselinesByPage[ix], y=flow.pageInkBottomMm?.[ix];
    if (!Number.isFinite(y) || y! > paperEnd-8) continue;
    const fields=new Map(page.map(f=>[f.id,f]));
    if (fields.size !== page.length) continue;
    const body=ix===0 ? part.blocks.slice(0,seam) : part.blocks.slice(seam+1);
    const plans: {p:Paragraph; mm:number}[]=[];
    for(const rail of walkBlocks(body)) {
      if (rail.kind !== "table" || !/^cv\.entry\.erfahrung:[^.]+\.dateRail$/.test(rail.id) ||
          rail.position || rail.bodyBoundary || rail.rows.length!==1 ||
          rail.rows[0].cells.length!==2 || rail.rows[0].cellDecorations || rail.rows[0].cellRowSpans) continue;
      const row=rail.rows[0].cells[1]; if(row.length!==3) continue;
      let lane:number;
      try { [,lane]=tableColumnWidths(rail,rail.widthMm??width-(rail.indentMm??0)); }
      catch { continue; }
      const available=(p:Paragraph)=>(twips(lane)-2*twips(rail.decoration?.paddingXMm??2)-twips(p.indentMm??0))/20;
      const prefix=rail.id.slice(0,-".dateRail".length);
      const title=row[0];
      if(ix===1 && title?.kind==="paragraph" && title.id===prefix+".title") {
        const f=fields.get(title.id), t=f && plain(title,f.text,true);
        if(t && f.lines===2 && f.firstLineWords && f.sizePt && f.sizePt>=12.8 && f.sizePt<=14.2 &&
           title.exactLineHeightPt!>=15 && title.exactLineHeightPt!<=16) {
          const words=t.split(" "), j=f.firstLineWords, cap=available(title);
          if(j>=4 && j<=words.length-2 && cap>=340 && cap<=430) {
            const adv=(a:number,b:number)=>cvPinnedBoldWordAdvance(words.slice(a,b).join(" "),1)?.map(x=>x.full*10.5);
            const first=adv(0,j),last=adv(j,words.length),next=adv(0,j+1),whole=adv(0,words.length);
            if(first && last && next && whole && Math.max(...whole)<=cap-4) {
              const mm=inset(cap,Math.max(...first,...last)+3,Math.min(...next)-3,54) ??
                (import.meta.env.VITE_CV_AUTHORED_LONG_RAIL_NEARBY_WORD_PILOT==="1"
                  ? relaxedTwoLineTitle(words,j,cap):undefined);
              if(mm!==undefined)plans.push({p:title,mm});
            }
          }
        }
      }
      const desc=row[2];
      if(template!=="edelDark" || desc?.kind!=="paragraph" || desc.id!==prefix+".description") continue;
      const f=fields.get(desc.id), e=flow.multilinePractice?.[desc.id];
      const t=f && plain(desc,f.text,false);
      if(!t || f.lines!==4 || !e || e.text!==t || e.lines!==4 || e.fittedLines?.length!==4 ||
         desc.exactLineHeightPt!<14 || desc.exactLineHeightPt!>15.1)continue;
      const cap=available(desc);
      if(cap<340 || cap>430 || Math.abs(e.widthPt-cap)>14)continue;
      const lines=e.fittedLines;
      if(lines.some((l,j)=>l.faceWidths.length!==2 || (j<3 && l.withNext?.faceWidths.length!==2)))continue;
      const native=t.split(" ").map(cvPinnedRegularWordAdvance);
      if(native.some(x=>!x) ||
         [0,1].some(face=>greedyLineCount(native as Face[],space,face,cap/10.5)!==3))continue;
      const mm=inset(cap,Math.max(...lines.flatMap(l=>l.faceWidths))*10.5+3,
                     Math.min(...lines.slice(0,-1).flatMap(l=>l.withNext!.faceWidths))*10.5-3,24) ??
                (import.meta.env.VITE_CV_AUTHORED_LONG_RAIL_NEARBY_WORD_PILOT==="1"
                  ? relaxedFourLineProse(native as Face[],space,cap):undefined);
      if(mm!==undefined)plans.push({p:desc,mm});
    }
    if(plans.length>3 || plans.reduce((total,item)=>total+(item.p.exactLineHeightPt??0)*25.4/72,0)>18) continue;
    for(const plan of plans)plan.p.rightIndentMm=plan.mm;
    // A shorter authored final entry can have the opposite mismatch. Check
    // it only when the same continuation had its two long titles restored.
    if(ix===1&&template==="colorful"&&import.meta.env.VITE_CV_AUTHORED_LONG_RAIL_SHORT_TAIL_PILOT==="1"&&
       plans.filter(x=>x.p.id.endsWith(".title")).length===2){
      const continuation=body[0];
      if(continuation?.kind!=="section"||!continuation.id.startsWith("cv.section.erfahrung.continuation.")||
         continuation.heading||continuation.width!=="full"||continuation.contentIndentMm)continue;
      const entry=continuation.blocks.at(-1);
      const rail=entry?.kind==="entry"&&entry.blocks.length===1?entry.blocks[0]:undefined;
      if(rail?.kind!=="table"||rail.id!==entry?.id+".dateRail"||rail.position||rail.bodyBoundary||
         rail.rows.length!==1||rail.rows[0].cells.length!==2||rail.rows[0].cellDecorations||
         rail.rows[0].cellRowSpans)continue;
      const p=rail.rows[0].cells[1][2];
      if(rail.rows[0].cells[1].length!==3||p?.kind!=="paragraph"||p.id!==entry?.id+".description"||
         p.role!=="body"||p.align!=="left"||p.list||p.runs.length!==1||p.flowSurface||
         p.fieldControls||p.controlPlacement||p.rightIndentMm||p.beforeMm||
         !p.exactLineHeightPt||p.exactLineHeightPt<14.2||p.exactLineHeightPt>15.1)continue;
      const r=p.runs[0],s=r.style,f=fields.get(p.id),
        proof=flow.singleLineProseInk?.[p.id],size=Math.round(s.sizePt*2)/2;
      if(!f||f.lines!==1||f.text!==r.text||!proof||proof.text!==r.text||
         !Number.isFinite(proof.originToLastPt)||size!==12||s.bold||s.italic||
         s.underline||s.trackingPt||s.allCaps||s.backgroundColor||s.baselineLiftHalfPt||
         s.horizontalScalePct||!["Arial","Trebuchet MS"].includes(s.font)||
         /(^ | $|  |[\r\n\t\u00a0\u00ad])/u.test(r.text))continue;
      let column:number;
      try {[,column]=tableColumnWidths(rail,rail.widthMm??width-(rail.indentMm??0));}
      catch {continue;}
      const cap=(twips(column)-2*twips(rail.decoration?.paddingXMm??2)-twips(p.indentMm??0))/20;
      if(cap<370||cap>415||proof.originToLastPt<cap*.92||proof.originToLastPt>cap)continue;
      const faces=cvPinnedRegularWordAdvance(r.text);
      if(!faces||faces.some(x=>x.full*size<cap+4||x.full*size>cap+42))continue;
      const scale=Math.floor((cap-1.5)/Math.max(...faces.map(x=>x.full*size))*100);
      if(scale<90||scale>96)continue;
      r.style={...s,horizontalScalePct:scale};
    }

  }
}
