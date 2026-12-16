import { cvPinnedBoldWordAdvance } from "./cv-bold-advance";
import type { InteriorTextMetrics } from "./interior-metrics";
import { walkBlocks, type DocumentPart } from "./model";
import { twips } from "./xml";

type Flow = NonNullable<InteriorTextMetrics["cvPageFlow"]>;

/** Reconcile the width of a long, single editable name in the fixed Diagonal
 * track. Do not change the typeface, font size, letter spacing or line height. */
export function projectDiagonalLongNameAdvance(part: DocumentPart, flow: Flow): boolean {
  const pages=flow.measuredBaselinesByPage;
  const pag=part.layout.pagination;
  if((pag && (pag.firstTopMarginMm!==24 || pag.continuationTopMarginMm!==24 || pag.firstPageLeadMm!==0)) ||
     part.id!=="cv" || part.layout.mode!=="classic" ||
     part.page.widthMm!==210 || part.page.heightMm!==297 || flow.pages!==2 ||
     flow.freeReference || pages?.length!==2) return false;
  const seam=part.blocks.filter(b=>b.kind==="page-break");
  if(seam.length!==1 || seam[0].id!=="cv.classic.page.2" || !seam[0].pageBreakBefore ||
     walkBlocks(part.blocks).some(b=>b.kind==="image"||b.kind==="paragraph-frame"))return false;
  const i=part.blocks.findIndex(b=>b.id==="cv.person.name");
  const title=part.blocks[i-1],name=part.blocks[i],contact=part.blocks[i+1];
  if(name?.kind!=="paragraph" || name.role!=="heading" || name.align!=="left" ||
     name.beforeMm || name.indentMm || name.rightIndentMm || name.list || name.flowSurface ||
     name.fieldControls || name.controlPlacement || name.leadingRule || name.bottomRule || name.ruleColor ||
     name.runs.length!==3 || name.runs[1].text!==" " ||
     title?.kind!=="paragraph" || title.id!=="cv.documentTitle" ||
     contact?.kind!=="section" || contact.id!=="cv.section.person")return false;
  const line=Math.round((name.exactLineHeightPt??0)*20), afterGap=twips(name.afterMm);
  const profile=line===612 && [28,113,142].includes(afterGap) ? {size:30,track:-1.05} :
    line===536 && afterGap===142 ? {size:26.5,track:-.90} :
    line===528 && afterGap===28 ? {size:26,track:-.90} : undefined;
  if(!profile)return false;
  if(name.runs.some(({style:s})=> !/^(Arial|Trebuchet MS)$/.test(s.font) ||
     !s.bold || s.italic || s.allCaps || s.backgroundColor || s.underline ||
     s.horizontalScalePct!==undefined || s.baselineLiftHalfPt!==undefined ||
     Math.round(s.sizePt*2)!==2*profile.size || Math.round((s.trackingPt??0)*20)!==Math.round(profile.track*20)))return false;
  const original=pages[0].filter(f=>f.id===name.id), [observed]=original;
  const head=pages[0].find(f=>f.id===title.id);
  const text=name.runs.map(r=>r.text).join("");
  const len=Array.from(text).length;
  const width=observed?.firstWidthPt, prefix=observed?.toLastOriginPt;
  const lane=(part.page.widthMm-part.page.margins.left-part.page.margins.right)*72/25.4;
  if(original.length!==1 || observed?.lines!==1 || observed.text!==text ||
     head?.lines!==1 || !Number.isFinite(head.xPt) || !Number.isFinite(observed.xPt) ||
     Math.abs(head.xPt!-observed.xPt!)>.35 || observed.xPt!<47 || observed.xPt!>50 ||
     !Number.isFinite(observed.sizePt) || Math.abs(observed.sizePt!-profile.size)>.3 ||
     !width || !prefix || width<275 || width>lane-9 || width-prefix<3 || width-prefix>23 ||
     len<22 || len>40 || Array.from(text).some(c=>c.charCodeAt(0)<32))return false;
  const faces=cvPinnedBoldWordAdvance(text);
  if(!faces)return false;
  const tracking=-(len-1)*profile.track;
  const size=profile.size;
  const unscaled=faces.map(f=>f.full*size-tracking);
  if(unscaled[0]<width+11 || unscaled[0]>width*1.18 ||
     unscaled[1]<width+11 || unscaled[1]>width*1.25)return false;
  const scale=Math.round(100*(width+tracking)/(faces[0].full*size));
  if(scale<90 || scale>97)return false;
  const after=faces.map(f=>f.full*size*scale/100-tracking);
  if(after.some((v,j)=>v>lane-3 ||
       Math.abs(v-width)+8>Math.abs(unscaled[j]-width)) ||
     faces.some(f=>Math.abs(f.prefix*size*scale/100-tracking-prefix)>
                   Math.abs(f.prefix*size-tracking-prefix)))return false;
  name.runs=name.runs.map(r=>({...r,style:{...r.style,horizontalScalePct:scale}}));
  return true;
}
