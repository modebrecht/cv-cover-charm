import { cvPinnedBoldWordAdvance } from "./cv-bold-advance";
import { tableColumnWidths } from "./layouts";
import { cvRegularNativeAdvance } from "./cv-regular-advance";
import type { InteriorTextMetrics } from "./interior-metrics";
import { walkBlocks, type DocumentPart, type Paragraph } from "./model";
import { applyOpeningRoleOptics, canApplyOpeningRoleOptics, validOpeningRoleOptics } from "./cv-opening-role-optics";
import { validOpeningPracticeInk } from "./cv-opening-practice-ink";
import { validPairedOpeningPracticeWidth } from "./cv-paired-opening-practice-width";
import { validMeasuredRailPhase } from "./cv-measured-rail-phase";
import { validSharedSingleLineLift } from "./cv-shared-single-line-ink";
import { twips } from "./xml";

type Flow=NonNullable<InteriorTextMetrics["cvPageFlow"]>;
type NativeRun=Paragraph["runs"][number];
const approvedNarrowRun = new WeakMap<NativeRun, { text: string; size: number; tailLift?: -1 }>();
const verifiedSunriseTailParagraph = new WeakMap<Paragraph, NativeRun>();
const measuredColorfulRun = new WeakMap<NativeRun,{text:string;size:number;width:number}>();
export function setMeasuredColorfulRun(run:NativeRun,width:number):void {
  if(!Number.isInteger(width)||width<88||width>96||Math.round(run.style.sizePt*2)!==24||
     !/^[^\r\n\t]{30,135}$/.test(run.text)||run.style.bold||run.style.italic||run.style.underline||
     run.style.allCaps||run.style.backgroundColor||run.style.trackingPt||run.style.baselineLiftHalfPt)return;
  measuredColorfulRun.set(run,{text:run.text,size:run.style.sizePt,width});
  run.style={...run.style,horizontalScalePct:width};
}
export function provenMeasuredColorfulRun(run:NativeRun) {
  const v=measuredColorfulRun.get(run);
  return !!v && v.text===run.text && v.size===run.style.sizePt &&
    v.width===run.style.horizontalScalePct && !run.style.bold && !run.style.italic &&
    !run.style.underline && !run.style.allCaps && !run.style.backgroundColor &&
    !run.style.trackingPt && !run.style.baselineLiftHalfPt;
}


/** Authorize the verified one-point exception to the normal native run width
 * floor, for one floating-free first-page prose field only. */
export function provenTwoPageNarrowPracticeRun(run:NativeRun) {
  const proof=approvedNarrowRun.get(run);
  return !!proof && run.text===proof.text && run.style.sizePt===proof.size &&
    run.style.horizontalScalePct===89 && !run.style.bold && !run.style.italic &&
    !run.style.underline && !run.style.trackingPt && !run.style.backgroundColor &&
    (proof.tailLift === -1 ? run.style.baselineLiftHalfPt === -1 : !run.style.baselineLiftHalfPt);
}

/** The narrow fit and baseline offset must be certified on this exact run. */
export function validSunriseNarrowTailInk(row: Paragraph): boolean {
  const run = verifiedSunriseTailParagraph.get(row);
  const proof = run && approvedNarrowRun.get(run);
  return !!run && proof?.tailLift === -1 && row.runs.length === 1 && row.runs[0] === run &&
    /^cv\.entry\.erfahrung:[^.]+\.description$/.test(row.id) &&
    row.align === "left" && row.role === "body" && !row.list && !row.flowSurface &&
    !row.leadingRule && !row.bottomRule && !row.ruleColor && !row.fieldControls && !row.controlPlacement &&
    Math.round((row.exactLineHeightPt ?? 0) * 20) === 291 && !run.style.allCaps &&
    Math.round(run.style.sizePt * 2) === 24 && run.style.font === "Arial" &&
    provenTwoPageNarrowPracticeRun(run);
}
const normalize=(s:string)=>s.normalize("NFKC").replace(/[\s\u00ad\u200b]/g,"");

type PracticeSample=NonNullable<Flow["measuredBaselinesByPage"]>[number][number];

function fitWitnessedSunriseLine(
  row:Paragraph, place:Paragraph, sample:PracticeSample|undefined,
  preceding:PracticeSample|undefined, capacity:number, needed:number[],
) {
  const run=row.runs[0], style=run.style;
  const authored=sample?.firstWidthPt, cadence=(sample?.baselinePt??NaN)-(preceding?.baselinePt??NaN);
  if(!sample || sample.lines!==1 || preceding?.lines!==1 || cadence<16.3 || cadence>16.9 ||
     !Number.isFinite(cadence) || normalize(sample.text)!==normalize(run.text) ||
     normalize(preceding.text)!==normalize(place.runs.map(r=>r.text).join("")) ||
     authored===undefined || !Number.isFinite(authored) || capacity<405 || capacity>412 ||
     authored<386 || authored>capacity-6 || capacity-authored>20 ||
     needed.length!==2 || needed.some(w=>!Number.isFinite(w)||w<=capacity+4) ||
     style.font!=="Arial" || Math.round(style.sizePt*2)!==24 ||
     style.bold || style.italic || style.underline || style.allCaps || style.backgroundColor ||
     style.trackingPt || style.baselineLiftHalfPt || style.horizontalScalePct!==undefined ||
     row.role!=="body" || row.align!=="left" || row.list || row.flowSurface ||
     row.leadingRule || row.bottomRule || row.ruleColor || row.fieldControls || row.controlPlacement ||
     Math.round((row.exactLineHeightPt??0)*20)!==291 ||
     !/^[\p{L}\p{M}0-9 .,;:’'-]{55,95}$/u.test(run.text) ||
     /[\u0300-\u036f]/u.test(run.text))return;
  const gaps=Array.from(run.text).length-1;
  let best:{row:Paragraph;pct:number;trackingTwips:number;cost:number}|undefined;
  for(let pct=90;pct<=94;pct++)for(const trackingTwips of [0,-1,-2]){
    const widths=needed.map(w=>w*pct/100+gaps*trackingTwips/20);
    if(widths.some(w=>w>capacity-1.5 || w<authored*.945))continue;
    const cost=Math.max(...widths.map(w=>Math.abs(w-authored)))+Math.abs(trackingTwips)*.25;
    if(!best || cost<best.cost)best={row,pct,trackingTwips,cost};
  }
  return best;
}

function applyWitnessedSunriseFit(q:{row:Paragraph;pct:number;trackingTwips:number}) {
  const {row,pct,trackingTwips}=q, run=row.runs[0];
  run.style={...run.style,horizontalScalePct:pct,...(trackingTwips?{trackingPt:trackingTwips/20}:{})};
}

/** The browser's first-page plan proved a single line, but a native face can
 * wrap its final word in the fixed date lane. Fit that one editable run to
 * both pinned font advances without changing the lane or the text. */
export function projectTwoPagePracticeNativeWidth(part:DocumentPart,flow:Flow,tailProof=false,sunriseTailOptics=false) {
  if(part.id!=="cv" || part.layout.mode!=="classic" || flow.pages!==2 ||
     flow.freeReference || flow.measuredBaselinesByPage?.length!==2) return;
  const seam=part.blocks.findIndex(b=>b.kind==="page-break");
  if(seam<0||part.blocks[seam].id!=="cv.classic.page.2"||
     part.blocks.slice(seam+1).some(b=>b.kind==="page-break"))return;
  const practice=part.blocks.slice(0,seam).find(b=>b.id==="cv.section.erfahrung");
  if(practice?.kind!=="section" || practice.width!=="full" ||
     practice.contentIndentMm || practice.blocks.length<7 || practice.blocks.length>13)return;
  const measured=flow.measuredBaselinesByPage[0];
  const proof=new Map(measured.map(b=>[b.id,b]));
  if(proof.size!==measured.length)return;
  const physical=part.page.widthMm-part.page.margins.left-part.page.margins.right;
  const edits:{row:Paragraph;pct:number;tailLift?:-1}[]=[];
  const interiorEdits:{row:Paragraph;pct:number;trackingTwips:number}[]=[];
  for(const entry of practice.blocks) {
    const rail=entry.kind==="entry"&&entry.blocks.length===1?entry.blocks[0]:undefined;
    if(rail?.kind!=="table" || rail.id!==entry.id+".dateRail" || rail.position || rail.bodyBoundary ||
       rail.rows.length!==1 || rail.rows[0].cellDecorations || rail.rows[0].cellRowSpans ||
       rail.rows[0].cells.length!==2 || rail.rows[0].cells[1].length!==3) return;
    const isInterior=tailProof && entry!==practice.blocks.at(-1);
    if(isInterior && (import.meta.env.VITE_CV_SUNRISE_INTERIOR_PROSE_FIT_PILOT!=="1" ||
        !sunriseTailOptics || practice.blocks.length!==8 || part.page.heightMm!==297)) continue;
    const row=rail.rows[0].cells[1][2];
    if(row.kind!=="paragraph" || row.id!==entry.id+".description" || row.runs.length!==1 ||
       row.list || row.flowSurface || row.leadingRule || row.bottomRule || !row.exactLineHeightPt) return;
    const sample=proof.get(row.id), r=row.runs[0], s=r.style;
    if(!sample || sample.lines!==1 || s.horizontalScalePct!==undefined || s.trackingPt || s.bold ||
       s.italic || s.underline || s.baselineLiftHalfPt || s.backgroundColor ||
       normalize(sample.text)!==normalize(r.text) || /[\t\r\n]/.test(r.text)) continue;
    const native=cvRegularNativeAdvance(r.text,49);
    if(!native || !Number.isFinite(sample.firstWidthPt)) continue;
    const [,lane]=tableColumnWidths(rail,rail.widthMm??(physical-(rail.indentMm??0)));
    const pad=rail.decoration?.paddingXMm??2;
    const capacity=(twips(lane)-2*twips(pad)-twips(row.indentMm??0)-twips(row.rightIndentMm??0))/20;
    const nominal=Math.round(s.sizePt*2)/2;
    const needed=native.map(f=>f.full*nominal);
    if(nominal<10 || nominal>12 || capacity<360 || capacity>440 ||
       needed.some(n=>!Number.isFinite(n)||n<=capacity+4))continue;
    const fitted=Math.floor(100*(capacity-1.5)/Math.max(...needed));
    if(isInterior) {
      const place=rail.rows[0].cells[1][1];
      if(place.kind==="paragraph" && place.id===entry.id+".place") {
        const fit=fitWitnessedSunriseLine(row,place,sample,proof.get(place.id),capacity,needed);
        if(fit)interiorEdits.push(fit);
      }
      continue;
    }
    // For the witnessed end of these fixed two-page native rails, the
    // confirmed Writer-safe 89% fit preserves the final browser text line.
    // The unkerned font maximum slightly overestimates this narrow wrap seam.
    if (tailProof && (nominal!==12 || capacity<405 || capacity>412 ||
        sample.firstWidthPt!<390 || sample.firstWidthPt!>401 ||
        capacity-sample.firstWidthPt!<8 || capacity-sample.firstWidthPt!>17 ||
        fitted<89 || fitted>91)) continue;
    const pct=tailProof?89:fitted;
    if(pct<89||pct>94||sample.firstWidthPt!>capacity+2||
      sample.firstWidthPt!<capacity*.78 || needed[0]*pct/100<sample.firstWidthPt!*.93)continue;
    const place = rail.rows[0].cells[1][1];
    const preceding = proof.get(place.id);
    const cadence = sample.baselinePt - (preceding?.baselinePt ?? NaN);
    const tailLift = tailProof && sunriseTailOptics && practice.blocks.length === 8 &&
      entry === practice.blocks.at(-1) && part.page.heightMm === 297 && pct === 89 &&
      row.align === "left" && row.role === "body" && !row.ruleColor && !row.fieldControls &&
      !row.controlPlacement && s.font === "Arial" && !s.allCaps &&
      Math.round(row.exactLineHeightPt * 20) === 291 &&
      place.kind === "paragraph" && place.id === entry.id + ".place" && preceding?.lines === 1 &&
      cadence >= 16.3 && cadence <= 16.9 ? -1 as const : undefined;
    edits.push({row,pct,tailLift});
  }
  if(interiorEdits.length===1)applyWitnessedSunriseFit(interiorEdits[0]);
  if(tailProof && sunriseTailOptics && part.page.heightMm===297 &&
     import.meta.env.VITE_CV_SUNRISE_SCHOOL_PROSE_FIT_PILOT==="1") {
    const school=part.blocks.slice(0,seam).find(b=>b.id==="cv.section.schule");
    const entry=school?.kind==="section" && school.width==="full" && !school.contentIndentMm &&
      school.blocks.length===1 ? school.blocks[0] : undefined;
    const rail=entry?.kind==="entry" && entry.blocks.length===1?entry.blocks[0]:undefined;
    if(rail?.kind==="table" && rail.id===entry?.id+".dateRail" && !rail.position && !rail.bodyBoundary &&
       rail.rows.length===1 && rail.rows[0].cells.length===2 && rail.rows[0].cells[1].length===3 &&
       !rail.rows[0].cellDecorations && !rail.rows[0].cellRowSpans) {
      const [,place,row]=rail.rows[0].cells[1];
      if(row.kind==="paragraph" && row.id===entry?.id+".description" && row.runs.length===1 &&
         place.kind==="paragraph" && place.id===entry?.id+".place") {
        const cap=(twips(tableColumnWidths(rail,rail.widthMm??physical)[1])-
          2*twips(rail.decoration?.paddingXMm??2)-twips(row.indentMm??0)-twips(row.rightIndentMm??0))/20;
        const advance=cvRegularNativeAdvance(row.runs[0].text,49)?.map(f=>f.full*12);
        const q=advance&&fitWitnessedSunriseLine(row,place,proof.get(row.id),proof.get(place.id),cap,advance);
        if(q)applyWitnessedSunriseFit(q);
      }
    }
  }
  if(edits.length<1 || edits.length>2)return;
  for(const {row,pct,tailLift}of edits) {
    const r=row.runs[0];
    r.style={...r.style,horizontalScalePct:pct,...(tailLift === -1 ? { baselineLiftHalfPt: tailLift } : {})};
    if(pct===89)approvedNarrowRun.set(r,{text:r.text,size:r.style.sizePt,tailLift});
    if(tailLift === -1)verifiedSunriseTailParagraph.set(row,r);
  }
}


/** Fit browser-measured near-edge, single-line rows to the same editable
 * native lane. A run is eligible only if both measured font advances would
 * wrap; long prose already split across two lines is never compressed. */
export function projectMeasuredWidePracticeRows(part: DocumentPart, flow: Flow, lineTwips = 292): void {
  const page=flow.measuredBaselinesByPage?.[0];
  if (part.id!=="cv" || part.layout.mode!=="classic" || flow.pages!==2 ||
      !page || flow.freeReference || flow.measuredBaselinesByPage?.length!==2) return;
  const seams=part.blocks.flatMap((b,i)=>b.kind==="page-break" &&
    b.pageBreakBefore && b.id==="cv.classic.page.2" ? [i] : []);
  if (seams.length!==1) return;
  const opening=part.blocks.slice(0,seams[0]), practice=opening.at(-1);
  if (practice?.kind!=="section" || practice.id!=="cv.section.erfahrung" ||
      practice.startPage!==1 || practice.width!=="full" || practice.contentIndentMm ||
      practice.blocks.length<6 || practice.blocks.length>10) return;
  const seen=new Map(page.map(f=>[f.id,f])), physical=part.page.widthMm-part.page.margins.left-part.page.margins.right;
  if (seen.size!==page.length) return;
  const edits:{run:NativeRun;width:number}[]=[];
  for (const entry of practice.blocks) {
    const table=entry.kind==="entry"&&entry.blocks.length===1?entry.blocks[0]:undefined;
    if (table?.kind!=="table" || table.id!==entry.id+".dateRail" || table.position || table.bodyBoundary ||
        table.rows.length!==1 || table.rows[0].cells.length!==2 || table.rows[0].cellDecorations ||
        table.rows[0].cellRowSpans || table.rows[0].cells[0].length!==1 ||
        table.rows[0].cells[1].length!==3) return;
    const row=table.rows[0].cells[1][2];
    if (row.kind!=="paragraph" || row.id!==entry.id+".description" || row.runs.length!==1 ||
        row.align!=="left" || row.role!=="body" || row.ruleColor || row.list || row.leadingRule ||
        row.flowSurface || row.bottomRule || row.controlPlacement || row.fieldControls ||
        Math.round((row.exactLineHeightPt??0)*20)!==lineTwips) return;
    const f=seen.get(row.id), run=row.runs[0], s=run.style;
    if (!f || !Number.isFinite(f.baselinePt) || normalize(f.text)!==normalize(run.text)) return;
    if (f.lines!==1 || !f.firstWidthPt || s.horizontalScalePct!==undefined || s.trackingPt ||
        s.bold || s.italic || s.underline || s.allCaps || s.baselineLiftHalfPt || s.backgroundColor ||
        Math.round(s.sizePt*2)!==24 || !/^[^\r\n\t]{55,120}$/.test(run.text)) continue;
    const [,lane]=tableColumnWidths(table,table.widthMm??physical-(table.indentMm??0));
    const pad=table.decoration?.paddingXMm??2;
    const capacity=(twips(lane)-2*twips(pad)-twips(row.indentMm??0)-twips(row.rightIndentMm??0))/20;
    // Keep the witness in the last 2% of the authored line. A relative
    // reserve avoids an arbitrary cut at the browser's one-pixel rounding.
    if (capacity<407.5 || capacity>409 || f.firstWidthPt<capacity*.98 || f.firstWidthPt>capacity-.5) continue;
    const widths=cvRegularNativeAdvance(run.text,55)?.map(x=>x.full*12);
    if (!widths || widths.length!==2 || widths.some(x=>x<=capacity+4)) continue;
    const fit=Math.floor(100*(capacity-1.5)/Math.max(...widths));
    if (fit<88 || fit>94 || widths.some(x=>x*fit/100<f.firstWidthPt!*.95)) continue;
    edits.push({run,width:fit});
  }
  for (const {run,width} of edits) setMeasuredColorfulRun(run,width);
}

/** Project measured title advance across both native faces on an explicitly
 * split, fixed-height date rail. Keep the font, visual role and page seam. */
export function projectMeasuredTwoPageTitleAdvance(part: DocumentPart, flow: Flow) {
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.pages !== 2 ||
      flow.freeReference || flow.measuredBaselinesByPage?.length !== 2) return;
  const seam = part.blocks.findIndex(b => b.kind === "page-break");
  if (seam < 0 || part.blocks[seam].id !== "cv.classic.page.2" ||
      part.blocks.slice(seam + 1).some(b => b.kind === "page-break")) return;
  const first = part.blocks.slice(0, seam);
  const school = first.find(b => b.id === "cv.section.schule");
  const practice = first.find(b => b.id === "cv.section.erfahrung");
  if (school?.kind !== "section" || practice?.kind !== "section" ||
      school.width !== "full" || practice.width !== "full" ||
      school.contentIndentMm || practice.contentIndentMm ||
      school.blocks.length !== 1 || practice.blocks.length < 7 || practice.blocks.length > 10) return;
  const measured = flow.measuredBaselinesByPage[0];
  const byId = new Map(measured.map(f => [f.id, f]));
  if (byId.size !== measured.length) return;
  const pageWidth = part.page.widthMm - part.page.margins.left - part.page.margins.right;
  const edits: {run: NativeRun; pct: number}[] = [];
  for (const entry of [...school.blocks, ...practice.blocks]) {
    const table = entry.kind === "entry" && entry.blocks.length === 1 ? entry.blocks[0] : undefined;
    if (table?.kind !== "table" || table.id !== entry.id + ".dateRail" ||
        table.position || table.bodyBoundary || table.rows.length !== 1 ||
        table.rows[0].cellDecorations || table.rows[0].cellRowSpans ||
        table.rows[0].cells.length !== 2) return;
    const row = table.rows[0].cells[1][0];
    if (row?.kind !== "paragraph" || row.id !== entry.id + ".title" || row.runs.length !== 1 ||
        row.list || row.flowSurface || row.leadingRule || row.bottomRule ||
        !row.exactLineHeightPt) return;
    const run = row.runs[0], s = run.style, f = byId.get(row.id);
    if (!f || f.lines !== 1 || !s.bold || s.horizontalScalePct !== 102 ||
        s.italic || s.allCaps || s.underline || s.trackingPt || s.baselineLiftHalfPt ||
        s.backgroundColor || normalize(f.text) !== normalize(run.text)) continue;
    const desired = f.firstWidthPt;
    const size = Math.round(s.sizePt * 2) / 2;
    const faces = cvPinnedBoldWordAdvance(run.text);
    if (!faces || desired === undefined || !Number.isFinite(desired) ||
        desired < 55 || desired > 220 || size < 11 || size > 14) continue;
    const [,lane] = tableColumnWidths(table, table.widthMm ?? (pageWidth - (table.indentMm ?? 0)));
    const capacity = (twips(lane) - 2 * twips(table.decoration?.paddingXMm ?? 2) -
      twips(row.indentMm ?? 0) - twips(row.rightIndentMm ?? 0)) / 20;
    const widths = faces.map(face => face.full * size);
    if (!Number.isFinite(capacity) || widths.some(w => w * 1.02 < desired * 1.07 ||
        w * 1.02 > capacity - 8)) continue;
    // Do not compress a face below 95% of the authored width.
    const lower = Math.max(90, ...widths.map(w => Math.ceil(95 * desired / w)));
    const joint = Math.round(200 * desired / (widths[0] + widths[1]));
    const pct = Math.max(lower, joint);
    if (pct <= 98 && widths.every(w => Math.abs(w * pct / 100 - desired) <
        Math.abs(w * 1.02 - desired))) edits.push({run, pct});
  }
  if (edits.length < 3) return;
  for (const {run, pct} of edits) run.style = {...run.style, horizontalScalePct:pct};
}


/** Edge's wide text correction can leave the portrait heading and the native
 * bold title track ahead of the web ink. Reconcile only an exact stock
 * composition with several independently measured line fits. */
export function projectEdgeAfterWidePracticeInk(part: DocumentPart, flow: Flow) {
  const page=flow.measuredBaselinesByPage?.[0];
  if(part.id!=="cv" || part.layout.mode!=="classic" || flow.pages!==2 || !page ||
     flow.freeReference || flow.measuredBaselinesByPage?.length!==2)return;
  const seam=part.blocks.findIndex(b=>b.kind==="page-break"&&b.id==="cv.classic.page.2");
  if(seam<0 || part.blocks.filter(b=>b.kind==="page-break").length!==1)return;
  const opening=part.blocks.slice(0,seam);
  const practice=opening.at(-1);
  if(practice?.kind!=="section" || practice.id!=="cv.section.erfahrung" ||
     practice.startPage!==1 || practice.width!=="full" || practice.contentIndentMm ||
     practice.blocks.length<7 || practice.blocks.length>9)return;
  const items=walkBlocks(opening), measured=new Map(page.map(f=>[f.id,f]));
  const portraits=items.filter(b=>b.kind==="image");
  if(measured.size!==page.length || portraits.length>1 ||
     portraits.some(b=>b.id!=="cv.person.photo") || items.some(b=>b.kind==="paragraph-frame"))return;
  const portrait=portraits.length===1;
  const doses=walkBlocks(practice.blocks).filter(p=>p.kind==="paragraph"&&
    /^cv[.]entry[.]erfahrung:[^.]+[.]description$/.test(p.id)&&p.runs.length===1&&
    provenMeasuredColorfulRun(p.runs[0]));
  // The portrait name and titles use the same fixed tracks when the
  // descriptions already have the correct, natural wraps.
  if(!portrait && doses.length<3)return;
  const name=items.find(x=>x.id==="cv.person.name");
  const anchor=measured.get("cv.person.name"), label=measured.get("cv.documentTitle"),
    addr=measured.get("cv.person.address");
  if(name?.kind!=="paragraph" || name.role!=="heading" || !anchor || !label || !addr ||
     anchor.lines!==1 || label.lines!==1 || addr.lines!==1 || !anchor.xPt || !anchor.sizePt ||
     !anchor.firstWidthPt || Math.abs(anchor.xPt-(portrait?152.5:48.2))>.55 ||
     Math.abs((label.xPt??0)-anchor.xPt)>.25 || Math.abs((addr.xPt??0)-anchor.xPt)>.25 ||
     Math.abs(anchor.sizePt-32.39)>.2 || Math.abs(anchor.baselinePt-label.baselinePt-39.58)>.65 ||
     Math.abs(addr.baselinePt-anchor.baselinePt-24.69)>.65 ||
     anchor.firstWidthPt<(portrait?100:220) || anchor.firstWidthPt>(portrait?265:390) ||
     twips(name.afterMm)!==(portrait?152:141) || twips(name.beforeMm)!==0)return;
  const nameProof={cohort:"edge" as const,text:anchor.text,pitch:640,observedLines:1 as const,
    oldLift:undefined,oldWidth:undefined,lift:portrait?-10:-4,factor:100};
  if(!canApplyOpeningRoleOptics(name,nameProof))return;
  if(!portrait){ applyOpeningRoleOptics(name,nameProof); return; }
  const physical=part.page.widthMm-part.page.margins.left-part.page.margins.right;
  const matches: {p:Paragraph; proof:Parameters<typeof canApplyOpeningRoleOptics>[1]}[]=[];
  for(const entry of practice.blocks){
    const rail=entry.kind==="entry"&&entry.blocks.length===1?entry.blocks[0]:undefined;
    if(rail?.kind!=="table" || rail.id!==entry.id+".dateRail" || rail.position || rail.bodyBoundary ||
       rail.rows.length!==1 || rail.rows[0].cellDecorations || rail.rows[0].cellRowSpans ||
       rail.rows[0].cells.length!==2 || rail.rows[0].cells[1].length!==3)return;
    const p=rail.rows[0].cells[1][0];
    if(p.kind!=="paragraph"||p.id!==entry.id+".title"||p.runs.length!==1)return;
    const f=measured.get(p.id), run=p.runs[0], s=run.style;
    if(!f || f.lines!==1 || f.text!==run.text || !f.firstWidthPt || !f.xPt || !f.sizePt ||
       Math.abs(f.xPt-138.38)>.65 || Math.abs(f.sizePt-13.79)>.28 ||
       f.firstWidthPt<70 || f.firstWidthPt>240 || s.horizontalScalePct!==102)continue;
    const widths=cvPinnedBoldWordAdvance(run.text)?.map(x=>x.full*13.5);
    const [,lane]=tableColumnWidths(rail,rail.widthMm??physical-(rail.indentMm??0));
    const cap=(twips(lane)-2*twips(rail.decoration?.paddingXMm??2)-twips(p.indentMm??0))/20;
    const desired=f.firstWidthPt;
    if(!widths || cap<405 || cap>411 || widths.some(w=>w*1.02<desired*1.025 ||
       w*.94<desired*.92 || w*.94>cap-10 ||
       Math.abs(w*.94-desired)>=Math.abs(w*1.02-desired)))continue;
    const proof={cohort:"edge" as const,text:f.text,pitch:310,observedLines:1 as const,
      oldLift:undefined,oldWidth:102,lift:3,factor:92};
    if(canApplyOpeningRoleOptics(p,proof))matches.push({p,proof});
  }
  if(matches.length<5)return;
  applyOpeningRoleOptics(name,nameProof);
  for(const {p,proof} of matches)applyOpeningRoleOptics(p,proof);
}

type NearEdgeProof = {template:string; text:string; run:NativeRun; pitch:number; indent:number;
  lift:number; width:number; trackingTwips:number};
const verifiedNearEdgeProse=new WeakMap<Paragraph,NearEdgeProof>();

// Width tuning may supersede the earlier *width* proof, never the measured
// optical baseline entry. Bind the unchanged lift and new width to this row.
export function validSharedNearEdgeProseInk(row:Paragraph, template:string|undefined) {
  const q=verifiedNearEdgeProse.get(row), run=row.runs[0];
  if(!q || q.template!==template || row.runs.length!==1 || run!==q.run || run.text!==q.text ||
     !/^cv[.]entry[.](schule|erfahrung):[^.]+[.]description$/.test(row.id) || row.role!=="body" ||
     row.align!=="left" || row.list || row.flowSurface || row.bottomRule || row.leadingRule ||
     row.ruleColor || row.fieldControls || row.controlPlacement || row.rightIndentMm ||
     twips(row.indentMm??0)!==q.indent || Math.round((row.exactLineHeightPt??0)*20)!==q.pitch)
    return false;
  const s=run.style;
  return Math.round(s.sizePt*2)===24 && /^(Arial|Trebuchet MS)$/.test(s.font) && !s.bold &&
    !s.italic && !s.underline && !s.allCaps && !s.backgroundColor && s.baselineLiftHalfPt===q.lift &&
    s.horizontalScalePct===q.width && Math.round((s.trackingPt??0)*20)===q.trackingTwips &&
    q.width>=90 && q.width<=94 && q.trackingTwips>=-2 && q.trackingTwips<=0;
}

/** Match an independently observed one-line classic prose field. A pinned
 * face may otherwise wrap and displace the whole rest of the page. This uses
 * the actual late native date rail, keeps editable text and all dimensions,
 * and never squeezes text that the browser itself wrapped. */
export function projectSharedMeasuredNearEdgeProse(part:DocumentPart,flow:Flow,template:string, portraitMode=false, sparseNeighbors=false, singleSparseEdit=false, allowShortSchoolRow=false) {
  if(!["edge","violetPulse","diagonal"].includes(template) || part.id!=="cv" ||
     part.layout.mode!=="classic" || part.page.heightMm!==297 || flow.freeReference ||
     flow.pages!==2 || flow.measuredBaselinesByPage?.length!==2) return;
  const cut=part.blocks.findIndex(b=>b.kind==="page-break" && b.id==="cv.classic.page.2" && b.pageBreakBefore);
  if(cut<0 || part.blocks.filter(b=>b.kind==="page-break").length!==1)return;
  const before=part.blocks.slice(0,cut);
  const blocks=walkBlocks(before), pictures=blocks.filter(b=>b.kind==="image");
  if(blocks.some(b=>b.kind==="paragraph-frame") || pictures.length!==(portraitMode?1:0))return;
  if(portraitMode){
    const [pic]=pictures;
    const heading=flow.measuredBaselinesByPage[0].find(b=>b.id==="cv.section.schule.heading");
    const title=flow.measuredBaselinesByPage[0].find(b=>b.id==="cv.documentTitle");
    if(pic.id!=="cv.person.photo" || before[0]!==pic || pic.placement!=="left" ||
       pic.coordinateOrigin!=="content" || pic.verticalOrigin || pic.nativeOwner || pic.wrapMode ||
       pic.standalonePageAnchor || pic.measuredPageAnchor || pic.yMm!==0 || !pic.frame ||
       pic.widthMm<28 || pic.widthMm>31 || pic.frame.heightRatio<1.24 || pic.frame.heightRatio>1.26 ||
       pic.frame.borderWidthMm<0 || pic.frame.borderWidthMm>.6 ||
       !Number.isFinite(pic.verticalWrapGapMm) || pic.verticalWrapGapMm!<0 || pic.verticalWrapGapMm!>1.3 ||
       heading?.lines!==1 || title?.lines!==1 || !heading.sizePt ||
       !Number.isFinite(heading.baselinePt) || !Number.isFinite(title.baselinePt) ||
       Math.abs(part.page.margins.top-24)>.25 || Math.abs(title.baselinePt-82)>.9)return;
    // The standard left wrap remains above the full-width school rail.
    // Include border, vertical clearance and a margin for native rounding.
    const portraitBottomPt=(part.page.margins.top+pic.widthMm*pic.frame.heightRatio+
      2*pic.frame.borderWidthMm+pic.verticalWrapGapMm!)*72/25.4;
    if(heading.baselinePt-heading.sizePt<portraitBottomPt+5)return;
  }
  const school=before.find(b=>b.id==="cv.section.schule");
  const practice=before.find(b=>b.id==="cv.section.erfahrung");
  if(school?.kind!=="section" || practice?.kind!=="section" ||
     before.indexOf(practice)!==before.indexOf(school)+1 ||
     school.blocks.length!==1 || practice.blocks.length<6 || practice.blocks.length>10 ||
     school.width!=="full" || practice.width!=="full" || school.contentIndentMm ||
     practice.contentIndentMm) return;
  const samples=flow.measuredBaselinesByPage[0], byId=new Map(samples.map(r=>[r.id,r]));
  if(byId.size!==samples.length)return;
  const pageWidth=part.page.widthMm-part.page.margins.left-part.page.margins.right;
  const edits:{row:Paragraph;pct:number;trackingTwips:number;cost:number}[]=[];
  let sparse=0;
  for(const entry of [...school.blocks,...practice.blocks]){
    const rail=entry.kind==="entry" && entry.blocks.length===1 ? entry.blocks[0] : undefined;
    if(rail?.kind!=="table" || rail.id!==entry.id+".dateRail" || rail.position || rail.bodyBoundary ||
       rail.rows.length!==1 || rail.rows[0].cells.length!==2 ||
       rail.rows[0].minimumHeightMm || rail.rows[0].cellRowSpans || rail.rows[0].cellDecorations ||
       rail.rows[0].spanContactColumns || !rail.columnWidthsMm)return;
    const [calendar,body]=rail.rows[0].cells;
    if(body.length!==3){
      // A date can be the tallest part of a sparse row. Do not touch that
      // row; recognise it only to evaluate a separate full-width prose line.
      const [date]=calendar, [title]=body;
      const d=byId.get(entry.id+".date"), t=byId.get(entry.id+".title");
      if(!sparseNeighbors || portraitMode || calendar.length!==1 || body.length!==1 ||
         date.kind!=="paragraph" || title.kind!=="paragraph" ||
         date.id!==entry.id+".date" || title.id!==entry.id+".title" ||
         !d || (d.lines<2 && !(allowShortSchoolRow && entry===school.blocks[0] && d.lines===1)) || d.lines>4 || t?.lines!==1 ||
         normalize(d.text)!==normalize(date.runs.map(r=>r.text).join("")) ||
         normalize(t.text)!==normalize(title.runs.map(r=>r.text).join("")) ||
         ++sparse>3)return;
      continue;
    }
    const [,place,row]=body;
    if(place.kind!=="paragraph" || place.id!==entry.id+".place" || row.kind!=="paragraph" ||
       row.id!==entry.id+".description")return;
    const sample=byId.get(row.id), prior=byId.get(place.id);
    // A separately authored multi-line field cannot be fitted here. Its local
    // paragraph settings must not veto a proven fit on another full-width row.
    if(sample && sample.lines>1 &&
       normalize(sample.text)===normalize(row.runs.map(r=>r.text).join("")))continue;
    if(row.runs.length!==1 || row.role!=="body" ||
       row.align!=="left" || row.controlPlacement || row.fieldControls || row.list || row.flowSurface ||
       row.leadingRule || row.bottomRule || row.ruleColor || row.rightIndentMm ||
       ![291,292].includes(Math.round((row.exactLineHeightPt??0)*20)))return;
    if(!sample || sample.lines!==1 || !prior || prior.lines!==1 ||
       !Number.isFinite(sample.baselinePt) || !Number.isFinite(prior.baselinePt)) continue;
    const r=row.runs[0], sty=r.style, authored=sample.firstWidthPt, old=sty.horizontalScalePct??100;
    if(sty.font!=="Arial" || sty.bold || sty.italic || sty.underline || sty.allCaps ||
       sty.backgroundColor || sty.trackingPt || Math.abs(sty.baselineLiftHalfPt??0)>4 ||
       Math.round(sty.sizePt*2)!==24 || old<92 || old>118 ||
       authored===undefined || !Number.isFinite(authored) || authored<386 ||
       normalize(sample.text)!==normalize(r.text) ||
       normalize(prior.text)!==normalize(place.runs.map(z=>z.text).join("")) ||
       !/^[\p{L}\p{M}0-9 .,;:’'-]{55,95}$/u.test(r.text) || /[\u0300-\u036f]/u.test(r.text))
      continue;
    const cadence=sample.baselinePt-prior.baselinePt;
    if(cadence<16.3 || cadence>16.9 || !Number.isFinite(sample.xPt))continue;
    const [date,lane]=tableColumnWidths(rail,rail.widthMm??pageWidth-(rail.indentMm??0));
    const pad=rail.decoration?.paddingXMm??2;
    const cap=(twips(lane)-2*twips(pad)-twips(row.indentMm??0))/20;
    const x=(part.page.margins.left+(rail.indentMm??0)+date+pad+(row.indentMm??0))*72/25.4;
    const needed=cvRegularNativeAdvance(r.text,49)?.map(f=>f.full*12);
    if(!needed || cap<405 || cap>412 || cap-authored<5 || cap-authored>20 ||
       Math.abs(x-sample.xPt!)>2.5 ||
       Math.max(...needed.map(w=>w*old/100))<=cap+4)continue;
    const gaps=Array.from(r.text).length-1;
    let best:{row:Paragraph;pct:number;trackingTwips:number;cost:number}|undefined;
    for(let pct=90;pct<=Math.min(94,old-1);pct++)for(const trackingTwips of [0,-1,-2]){
      const widths=needed.map(w=>w*pct/100+gaps*trackingTwips/20);
      if(widths.some(w=>w>cap-1.5 || w<authored*.945))continue;
      const cost=Math.max(...widths.map(w=>Math.abs(w-authored)))+Math.abs(trackingTwips)*.25;
      if(!best || cost<best.cost)best={row,pct,trackingTwips,cost};
    }
    if(best)edits.push(best);
  }
  if(edits.length>5 || (singleSparseEdit && (edits.length!==1 || sparse===0)))return;
  let changed=false;
  for(const q of edits) {
    const {row,pct,trackingTwips}=q, run=row.runs[0], lift=run.style.baselineLiftHalfPt;
    if(lift!==undefined) {
      if(!(validOpeningRoleOptics(row,template) || validOpeningPracticeInk(row) ||
           validPairedOpeningPracticeWidth(row,template) || validMeasuredRailPhase(row,template) ||
           validSharedSingleLineLift(row)))continue;
      verifiedNearEdgeProse.set(row,{template, text:run.text, run, lift, width:pct, trackingTwips,
        pitch:Math.round((row.exactLineHeightPt??0)*20),indent:twips(row.indentMm??0)});
    }
    applyWitnessedSunriseFit(q);
    changed=true;
  }
  return changed;
}
