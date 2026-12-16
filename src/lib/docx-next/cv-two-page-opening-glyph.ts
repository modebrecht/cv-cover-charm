import type { InteriorTextMetrics } from "./interior-metrics";
import { walkBlocks, type DocumentPart, type Paragraph } from "./model";

type Flow = NonNullable<InteriorTextMetrics["cvPageFlow"]>;
type Run = Paragraph["runs"][number];
const fitted = new WeakMap<Paragraph, {template:string; lift:number; runs:ReadonlySet<Run>}>();
const normalized = (s:string) => s.normalize("NFKC").replace(/[\s\u00ad\u200b]/g,"").toUpperCase();

export function validTwoPageOpeningGlyph(p:Paragraph,run:Run,template:string) {
  const witness=fitted.get(p);
  return witness?.template===template && witness.runs.has(run) &&
    run.style.baselineLiftHalfPt===witness.lift;
}

/** Move only a measured editable glyph line in its fixed native line box.
 * Do not change either page break, surrounding row heights or authored text. */
export function alignMeasuredTwoPageOpeningGlyph(part:DocumentPart,flow:Flow,template:string,portrait=false) {
  if(part.id!=="cv" || part.layout.mode!=="classic" || flow.pages!==2 ||
     flow.freeReference || flow.measuredBaselinesByPage?.length!==2) return;
  const profile=template==="colorful"?{name:true,size:28.5,pitch:638,lift:-5}:
    template==="edge"?{name:true,size:32,pitch:640,lift:-2}:
    template==="verlauf2"||template==="verlauf3"?{name:false,size:11.5,pitch:312,lift:portrait?10:6}:undefined;
  if(!profile)return;
  const seam=part.blocks.findIndex(b=>b.kind==="page-break");
  if(seam<0||part.blocks[seam].id!=="cv.classic.page.2"||
     part.blocks.slice(seam+1).some(b=>b.kind==="page-break"))return;
  const opening=part.blocks.slice(0,seam);
  const school=opening.find(b=>b.id==="cv.section.schule");
  const practice=opening.at(-1);
  const shorterGradient=import.meta.env.VITE_CV_FLOW_GRADIENT_VARIATION_INK_LAB==="1" &&
    (template==="verlauf2"||template==="verlauf3") && practice?.kind==="section" && practice.blocks.length<7;
  const shorterColorful=template==="colorful" && import.meta.env.VITE_CV_FLOW_COLORFUL_WRAP_BUDGET_LAB==="1" &&
    practice?.kind==="section" && practice.blocks.length<7;

  if(school?.kind!=="section"||school.width!=="full"||school.blocks.length!==1||
     school.contentIndentMm||practice?.kind!=="section"||practice.id!=="cv.section.erfahrung"||
     practice.width!=="full"||practice.blocks.length<(shorterColorful||shorterGradient?5:7)||practice.blocks.length>10)return;
  const entry=school.blocks[0];
  const p=profile.name?opening.find(p=>p.id==="cv.person.name"):
    entry?.kind==="entry"?walkBlocks(entry.blocks).find(b=>b.id===entry.id+".title"):undefined;
  if(p?.kind!=="paragraph"||p.flowSurface||p.list||p.runs.length!==(profile.name?3:1)||
     !p.exactLineHeightPt||Math.round(p.exactLineHeightPt*20)!==profile.pitch||
     // Compare the half-point size actually emitted in the native Word run.
     p.runs.some(r=>!Number.isFinite(r.style.sizePt)||Math.round(r.style.sizePt*2)!==profile.size*2||
       !r.style.bold||r.style.italic||
       r.style.baselineLiftHalfPt||r.style.backgroundColor||
       (profile.name?!!r.style.horizontalScalePct:
          r.style.horizontalScalePct!==107||!!r.style.trackingPt)||
       /[\r\n\t]/.test(r.text)))return;
  const observed=flow.measuredBaselinesByPage[0].filter(m=>m.id===p.id);
  const text=p.runs.map(r=>r.text).join("");
  const width=observed[0]?.firstWidthPt;
  if(observed.length!==1||observed[0].lines!==1||!Number.isFinite(observed[0].baselinePt)||
     !Number.isFinite(width)||width===undefined||width<30||width>(profile.name?255:220)||
     normalized(observed[0].text)!==normalized(text)||!normalized(text))return;
  // The compact name shares the same fixed line box. Check the measured
  // heading origin and browser scale before admitting the smaller cohort.
  if(shorterColorful && (Math.abs((observed[0].xPt??0)-82.39)>.5 ||
      Math.abs((observed[0].sizePt??0)-32.39)>.45 ||
      Math.abs(observed[0].baselinePt-127.46)>1.25 || width<141 || width>212))return;
  if(shorterGradient||portrait) {
    const a=observed[0];
    const heading=opening.flatMap(b=>b.kind==="section"&&b.id==="cv.section.schule"&&b.heading?[b.heading]:[]);
    if(profile.name || heading.length!==1 ||
       Math.abs((heading[0].exactLineHeightPt??0)*20-244)>.01 || heading[0].beforeMm || heading[0].afterMm ||
       Math.abs((a.xPt??0)-138.84)>.45 || width<162 || width>210)return;
    const picture=walkBlocks(opening).filter(b=>b.kind==="image");
    if(portrait ? picture.length!==1 || picture[0].id!=="cv.person.photo" : picture.length!==0)return;
  }
  // On the paired gradients the unraised school title and its date are
  // already on adjacent baselines. Raising only the title breaks this pair.
  if (import.meta.env.VITE_CV_WITNESSED_PRACTICE_WRAP_PILOT === "1" &&
      !profile.name && !portrait && entry.kind === "entry") {
    const dates = flow.measuredBaselinesByPage[0].filter(m=>m.id===entry.id+".date");
    const date = dates[0];
    if (dates.length===1 && date.lines===1 && Number.isFinite(date.baselinePt) &&
        Math.abs(observed[0].baselinePt-date.baselinePt) < 1.5) return;
  }
  fitted.set(p,{template,lift:profile.lift,runs:new Set(p.runs)});
  for(const r of p.runs)r.style={...r.style,baselineLiftHalfPt:profile.lift};
}
