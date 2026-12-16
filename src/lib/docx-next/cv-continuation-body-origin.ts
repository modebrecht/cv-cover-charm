import { planCvNaturalWrap } from "../cv-natural-wrap-plan";
import { CITRUS_CV_TEXT_LIFT_MM } from "../citrus-cv-head";
import { cvPinnedRegularWordAdvance } from "./cv-regular-advance";
import { walkBlocks, type DocumentPart, type Paragraph, type TableBlock } from "./model";
import { tableColumnWidths } from "./layouts";
import type { InteriorTextMetrics } from "./interior-metrics";
import { twips } from "./xml";

type Flow = NonNullable<InteriorTextMetrics["cvPageFlow"]>;
const mm = (twip: number) => twip * 25.4 / 1440;
const normalized = (v: string) => v.normalize("NFKC").replace(/[\s\u00ad\u200b]/g, "");
const movedList = new WeakMap<Paragraph, { start: number; hanging: number; text: string }>();
const listId = /^cv\.entry\.(hobbys|staerken):[^.]+$/;

export function validContinuationBodyListTab(row: Paragraph) {
  const proof = movedList.get(row);
  return !!proof && row.list === "bullet" && !!row.listGroupId && row.align === "left" &&
    row.role === "body" && listId.test(row.id) && !row.controlPlacement && !row.fieldControls &&
    !row.flowSurface && !row.rightIndentMm && !row.authoredListTabMm &&
    row.runs.length === 1 && row.runs[0].text === proof.text &&
    row.tabStopsMm?.length === 1 && Number.isFinite(row.tabStopsMm[0]) &&
    Number.isFinite(row.indentMm) && Number.isFinite(row.listIndentMm) &&
    twips(row.indentMm!) === proof.start && twips(row.listIndentMm!) === proof.hanging &&
    twips(row.tabStopsMm[0]) === proof.start + proof.hanging &&
    proof.start >= 156 && proof.start <= 181 && proof.hanging >= 175 && proof.hanging <= 390;
}

/** Numbering owns the same absolute Word tab as the paragraph override.
 * Writer can then save and reopen it without taking the earlier stock tab. */
export function continuationNumberingTrack(row:Paragraph) {
  const proof=movedList.get(row);
  return proof && validContinuationBodyListTab(row)
    ? {tab:proof.start+proof.hanging,hanging:proof.hanging}
    : undefined;
}

/** Move a stock continuation from the default native margin to its measured
 * authored body origin. Keep the dates and label columns' relative widths
 * and carry explicit bullet tabs so Writer does not apply its default indent. */
export function projectContinuationBodyOrigin(part: DocumentPart, flow: Flow) {
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.pages !== 2 ||
      flow.freeReference || flow.measuredBaselinesByPage?.length !== 2) return;
  const seam = part.blocks.findIndex(block=>block.kind==="page-break");
  if (seam<0 || part.blocks[seam].id!=="cv.classic.page.2" ||
      part.blocks.slice(seam+1).some(block=>block.kind==="page-break")) return;
  const second=part.blocks.slice(seam+1);
  if (second.length!==5 || second.some(block=>block.kind!=="section" ||
    !/^cv\.section\.(sprachen|hobbys|staerken|referenzen|custom:[^.]+)$/.test(block.id))) return;
  const proof=flow.measuredBaselinesByPage[1];
  if (!proof?.length) return;
  const measured=new Map(proof.map(f=>[f.id,f]));
  if (measured.size!==proof.length) return;
  const width=part.page.widthMm-part.page.margins.left-part.page.margins.right;
  const nominalMargin=part.page.margins.left * 72/25.4;
  const anchors=proof.filter(f=>/^cv\.entry\.(sprachen:[^.]+\.name|referenzen:[^.]+\.name)$/.test(f.id));
  if (anchors.length!==3 || anchors.some(f=>f.lines!==1 || !Number.isFinite(f.xPt))) return;
  const positions=anchors.map(f=>Math.round((f.xPt!-nominalMargin)*20));
  const shift=Math.round(positions.reduce((a,b)=>a+b,0)/positions.length);
  if (shift<156 || shift>181 || Math.max(...positions)-Math.min(...positions)>10) return;
  const shiftMm=mm(shift);
  const paragraphs: Paragraph[]=[];
  const bullets:{row:Paragraph;hanging:number}[]=[];
  const tables:{table:TableBlock;widthMm:number;widths:number[]}[]=[];
  function paragraph(row:Paragraph) {
    if (row.controlPlacement || row.fieldControls || row.rightIndentMm || row.tabStopsMm ||
        row.authoredListTabMm || row.listIndentMm || row.runs.length!==1) return false;
    const f=measured.get(row.id);
    if (!f || f.lines!==1) return false;
    const actual=normalized(row.runs[0].text), source=normalized(f.text);
    if (source!==actual && !(row.role==="heading" && row.runs[0].style.allCaps &&
        source===actual.toLocaleUpperCase("de-CH"))) return false;
    if (row.list) {
      if (!listId.test(row.id) || row.list!=="bullet" || !row.listGroupId || row.flowSurface ||
          row.align!=="left" || row.role!=="body" || row.indentMm || !Number.isFinite(f.xPt)) return false;
      const hanging=Math.round((f.xPt!-nominalMargin)*20)-shift;
      if (hanging<175 || hanging>390) return false;
      bullets.push({row,hanging});
    } else paragraphs.push(row);
    return true;
  }
  function table(table:TableBlock) {
    if (table.position || table.indentMm || table.bodyBoundary || table.rows.length!==1 ||
        table.rows[0].cellDecorations || table.rows[0].cellRowSpans || table.rows[0].cells.length!==2 ||
        !/\.(dateRail|languageRow)$/.test(table.id)) return false;
    const physical=table.widthMm ?? width;
    const next=Math.min(physical,width-shiftMm);
    if (physical>width+.001 || next<110) return false;
    const tracks=tableColumnWidths(table,physical);
    if (tracks.length!==2) return false;
    const right=next-tracks[0];
    const padding=table.decoration?.paddingXMm??2;
    const capacity=(right-2*padding)*72/25.4;
    const fits=table.rows[0].cells.every((cell,i)=>cell.length>0&&cell.every(p=>{
      const f=measured.get(p.id);
      return p.kind==="paragraph" && p.runs.length===1 && !p.list && f?.lines===1 &&
        normalized(f.text)===normalized(p.runs[0].text) &&
        (i===0 || f.firstWidthPt!==undefined && f.firstWidthPt+5<=capacity);
    }));
    if (!fits) return false;
    tables.push({table,widthMm:next,widths:[tracks[0],right]});
    return true;
  }
  for (const block of second) {
    if (block.kind!=="section" || block.contentIndentMm || !block.heading || !paragraph(block.heading)) return;
    for (const node of block.blocks) {
      if (node.kind==="paragraph") {if (!paragraph(node)) return;continue;}
      if (node.kind==="table") {if (!table(node)) return;continue;}
      if (node.kind!=="entry" || !node.blocks.length) return;
      for (const child of node.blocks) {
        if (child.kind==="paragraph" ? !paragraph(child) : child.kind!=="table" || !table(child)) return;
      }
    }
  }
  if (tables.length!==3 || paragraphs.length!==8 || bullets.length!==4) return;
  const tabByGroup=new Map<string,number>();
  for(const {row,hanging}of bullets) {
    const key=row.listGroupId!;
    if(tabByGroup.has(key)&&tabByGroup.get(key)!==hanging)return;
    tabByGroup.set(key,hanging);
  }
  // A shared native list group must never mix two different numbering tracks.
  if(walkBlocks(part.blocks.slice(0,seam)).some(b=>b.kind==="paragraph"&&
     b.listGroupId&&tabByGroup.has(b.listGroupId)))return;

  for (const p of paragraphs) p.indentMm=(p.indentMm??0)+shiftMm;
  for (const {row,hanging} of bullets) {
    movedList.set(row,{start:shift,hanging,text:row.runs[0].text});
    row.indentMm=shiftMm;
    row.listIndentMm=mm(hanging);
    row.tabStopsMm=[mm(shift+hanging)];
  }
  for (const {table,widthMm,widths} of tables) {
    table.indentMm=shiftMm;
    table.widthMm=widthMm;
    table.columnWidthsMm=widths;
  }
}

/** The hero templates' first-page school block sits measured high, whereas
 * practice rows already sit in their intended lane. Transfer only a bounded
 * part of the neighbouring gap; do not touch the continuation geometry. */
function fitVerlaufSchoolDescription(
  part:DocumentPart, school: Extract<DocumentPart["blocks"][number], {kind:"section"}>,
  fields: NonNullable<Flow["measuredBaselinesByPage"]>[number],
) {
  const entry=school.blocks[0];
  const table=entry?.kind==="entry" && entry.blocks.length===1 ? entry.blocks[0] : undefined;
  if(table?.kind!=="table" || !table.id.endsWith(".dateRail") || table.position || table.indentMm ||
     table.rows.length!==1 || table.rows[0].cells.length!==2 || table.rows[0].cells[1].length!==3 ||
     table.rows[0].cellRowSpans || table.rows[0].cellDecorations || !table.columnWidthsMm) return false;
  const row=table.rows[0].cells[1][2];
  if(row.kind!=="paragraph" || !row.id.endsWith(".description") || row.align!=="left" ||
     row.list || row.flowSurface || row.fieldControls || row.controlPlacement || row.rightIndentMm ||
     row.runs.length!==1 || Math.abs((row.exactLineHeightPt??0)-13.15)>.06) return false;
  const f=fields.find(g=>g.id===row.id), run=row.runs[0], style=run.style;
  if(!f || f.lines!==2 || !f.firstLineWords || !f.firstWidthPt ||
     !f.secondWidthPt || !f.authoredLanePt || f.text!==run.text ||
     style.bold || style.italic || style.underline || style.allCaps || style.trackingPt ||
     style.horizontalScalePct || style.baselineLiftHalfPt ||
     !/^(Arial|Trebuchet MS)$/.test(style.font) || Math.round(style.sizePt*2)!==21 ||
     !/^[\p{L}\p{M}0-9 ’'(),.;:–-]+$/u.test(run.text)) return false;
  const width=part.page.widthMm-part.page.margins.left-part.page.margins.right;
  const physical=table.widthMm??width;
  const [date,track]=tableColumnWidths(table,physical);
  const lane=(track-2*(table.decoration?.paddingXMm??2)-(row.indentMm??0))*72/25.4;
  if(!Number.isFinite(physical)||physical>width+.01||!date||lane<380||lane>420||
     Math.abs(lane-f.authoredLanePt)>20) return false;
  const words=run.text.split(" ");
  if(words.some(w=>!w) || f.firstLineWords<3 || f.firstLineWords>words.length-3) return false;
  const widths=(s:string)=>{
    const a=cvPinnedRegularWordAdvance(s);
    return a ? [a[0].full,a[1].full] as const : undefined;
  };
  const lines=[words.slice(0,f.firstLineWords).join(" "),words.slice(f.firstLineWords).join(" ")];
  const a=widths(lines[0]),b=widths(lines[1]),extended=lines[0]+" "+words[f.firstLineWords];
  const c=widths(extended);
  if(!a || !b || !c) return false;
  const size=10.5;
  const greedy=(face:0|1,capacity:number)=>{
    let s=words[0], count=1;
    for(const word of words.slice(1)){
      const joined=s+" "+word, w=widths(joined)?.[face];
      if(w===undefined)return;
      if(w*size>capacity){s=word;count++;}else s=joined;
    }
    return count;
  };
  if(([0,1] as const).some(face=>[-1,0,1].some(g=>greedy(face,lane+g)!==3)))return false;
  const plan=planCvNaturalWrap({nativeFontSizePt:size,nativeLanePt:lane,sourceLanePt:f.authoredLanePt,lines:[
    {graphemes:lines[0].length,authoredAdvancePt:f.firstWidthPt,nativeAdvancePerPt:a,
      withNext:{graphemes:extended.length,nativeAdvancePerPt:c}},
    {graphemes:lines[1].length,authoredAdvancePt:f.secondWidthPt,nativeAdvancePerPt:b},
  ]});
  if(!plan || plan.horizontalScalePct<90 || plan.rightInsetTwips>30 ||
     plan.maxLineAdvanceErrorPt>20)return false;
  run.style={...style,horizontalScalePct:plan.horizontalScalePct,
    ...(plan.trackingTwips?{trackingPt:plan.trackingTwips/20}:{})};
  if(plan.rightInsetTwips)row.rightIndentMm=mm(plan.rightInsetTwips);
  return true;
}

export function projectTwoPageHeroSchoolLead(part:DocumentPart,flow:Flow,template:string) {
  if(part.id!=="cv" || part.layout.mode!=="classic" || flow.pages!==2 ||
     flow.freeReference || flow.measuredBaselinesByPage?.length!==2)return;
  const profile=template==="neon"?{expected:[293,274],school:170,practice:81}:
    template==="verlauf"?{expected:[276,257],school:205,practice:70}:undefined;
  if(!profile)return;
  const cut=part.blocks.findIndex(b=>b.kind==="page-break");
  if(cut<0 || part.blocks[cut].id!=="cv.classic.page.2" ||
     part.blocks.slice(cut+1).some(b=>b.kind==="page-break"))return;
  const open=part.blocks.slice(0,cut);
  const school=open.find(b=>b.id==="cv.section.schule");
  const practice=open.find(b=>b.id==="cv.section.erfahrung");
  if(school?.kind!=="section" || practice?.kind!=="section" ||
     school.width!=="full" || practice.width!=="full" || school.blocks.length!==1 ||
     practice.blocks.length<7 || practice.blocks.length>10 || open.indexOf(practice)!==open.indexOf(school)+1 ||
     school.contentIndentMm || practice.contentIndentMm)return;
  const first=flow.measuredBaselinesByPage[0];
  if(!first?.length)return;
  const headings=[school.heading,practice.heading];
  for(const [i,h]of headings.entries()){
    if(!h || h.runs.length!==1 || h.list || !h.exactLineHeightPt ||
       Math.round(h.exactLineHeightPt*20)!==221 || !h.flowSurface ||
       !h.flowSurface.spacingOwner && !Number.isFinite(h.flowSurface.paddingYMm))return;
    const proof=first.find(f=>f.id===h.id);
    if(!proof||proof.lines!==1||!Number.isFinite(proof.baselinePt)||
       normalized(proof.text).toLocaleUpperCase("de-CH")!==normalized(h.runs[0].text).toLocaleUpperCase("de-CH"))return;
    const effective=twips(h.beforeMm+(h.flowSurface.spacingOwner?0:h.flowSurface.paddingYMm));
    if(Math.abs(effective-profile.expected[i])>6)return;
  }
  if(practice.heading!.beforeMm<mm(profile.practice)+1.5)return;
  // Where the authored school block is longer than the native leading
  // would suggest, transfer room from the following gap, not to the page.
  const fields=first.filter(f=>f.id.startsWith("cv.entry.schule:"));
  const schoolBaseline=first.find(f=>f.id===school.heading?.id)?.baselinePt;
  const practiceBaseline=first.find(f=>f.id===practice.heading?.id)?.baselinePt;
  const safeExtra=template==="verlauf" && schoolBaseline!==undefined && practiceBaseline!==undefined &&
    fields.length===4 && fields.every(f=>Number.isFinite(f.baselinePt)) &&
    practice.heading!.beforeMm>=mm(profile.practice+100)+.4 &&
    practice.heading!.beforeMm+(practice.heading!.flowSurface?.spacingOwner
      ? 0 : practice.heading!.flowSurface!.paddingYMm)>=mm(profile.practice+100)+1.4;
  const single=import.meta.env.VITE_CV_VERLAUF_SCHOOL_WINDOW_PILOT === "1" &&
    safeExtra && schoolBaseline!==undefined && practiceBaseline!==undefined &&
    practiceBaseline-schoolBaseline>=60 && practiceBaseline-schoolBaseline<=70 &&
    fields.every(f=>f.lines===1) && fields.some(f=>f.id.endsWith(".description")&&
      f.baselinePt>=schoolBaseline+40&&f.baselinePt<=practiceBaseline-14);
  const wrapped=import.meta.env.VITE_CV_VERLAUF_WRAPPED_SCHOOL_PILOT === "1" &&
    safeExtra && schoolBaseline!==undefined && practiceBaseline!==undefined &&
    practiceBaseline-schoolBaseline>=72 && practiceBaseline-schoolBaseline<=82 &&
    fields.filter(f=>f.lines===2).length===1 &&
    (flow.pageInkBottomMm?.[0]??Infinity)+5<part.page.heightMm-part.page.margins.bottom &&
    fitVerlaufSchoolDescription(part,school,fields);
  const extra=single||wrapped?100:0;
  school.heading!.beforeMm+=mm(profile.school+extra);
  practice.heading!.beforeMm-=mm(profile.practice+extra);
}

/** In the short continuation shared by these stock styles the first rubric
 * starts a fraction of a line too early. Adjust the existing first heading
 * before-space, leaving the real page break, editable rows and artwork alone. */
export function projectMeasuredContinuationTopPhase(part:DocumentPart,flow:Flow,template:string) {
  if(!["edge","horizon","violetPulse"].includes(template) || part.id!=="cv" ||
     part.layout.mode!=="classic" || flow.pages!==2 || flow.freeReference ||
     flow.measuredBaselinesByPage?.length!==2)return;
  const seam=part.blocks.findIndex(x=>x.kind==="page-break");
  if(seam<0||part.blocks[seam].id!=="cv.classic.page.2"||
     part.blocks.slice(seam+1).some(b=>b.kind==="page-break"))return;
  const tail=part.blocks.slice(seam+1);
  const names=["sprachen","hobbys","staerken","referenzen"];
  if(tail.length!==5||tail.some((b,i)=>b.kind!=="section"||b.width!=="full"||b.contentIndentMm||
     (i===4?!/^cv\.section\.custom:[^.]+$/.test(b.id):b.id!=="cv.section."+names[i])))return;
  const first=tail[0],next=tail[1];
  const h=first.kind==="section"?first.heading:undefined;
  if(!h||h.id!=="cv.section.sprachen.heading"||h.align!=="left"||h.runs.length!==1||
     h.indentMm||h.list||h.rightIndentMm||twips(h.beforeMm)!==31||twips(h.afterMm)!==0||
     !h.exactLineHeightPt||Math.round(h.exactLineHeightPt*20)!==244||
     Math.round(h.runs[0].style.sizePt*2)!==21||!h.runs[0].style.bold)return;
  const rows=flow.measuredBaselinesByPage[1];
  if(rows.length<15||rows.length>50||new Set(rows.map(r=>r.id)).size!==rows.length)return;
  const a=rows.find(r=>r.id===h.id),b=rows.find(r=>r.id===next.id+".heading");
  if(!a||!b||a.lines!==1||b.lines!==1 ||
     normalized(a.text).toLocaleUpperCase("de-CH")!==normalized(h.runs[0].text).toLocaleUpperCase("de-CH")||
     !Number.isFinite(a.baselinePt+b.baselinePt)||!Number.isFinite(a.xPt)||
     a.baselinePt<79||a.baselinePt>82||b.baselinePt-a.baselinePt<45||b.baselinePt-a.baselinePt>49||
     Math.abs(a.xPt!-part.page.margins.left*72/25.4)>1)return;
  const observedBottom=flow.pageInkBottomMm?.[1];
  if(!Number.isFinite(observedBottom)||observedBottom!+6>part.page.heightMm-part.page.margins.bottom)return;
  h.beforeMm+=mm(18);
  return true;
}

/** The continuation uses a narrower browser face. Reduce only the advance
 * of witnessed single-line body text in the established editable tracks. */
export function projectMeasuredContinuationReadingWidth(part:DocumentPart,flow:Flow,fitRegularLists=false) {
  if(part.id!=="cv"||part.layout.mode!=="classic"||flow.pages!==2||
     flow.freeReference||flow.measuredBaselinesByPage?.length!==2)return;
  const seam=part.blocks.findIndex(b=>b.kind==="page-break");
  if(seam<0||part.blocks[seam].id!=="cv.classic.page.2")return;
  const tail=part.blocks.slice(seam+1),first=tail[0];
  if(first?.kind!=="section"||first.id!=="cv.section.sprachen"||
     !first.heading||twips(first.heading.beforeMm)!==49)return;
  const proof=flow.measuredBaselinesByPage[1];
  const map=new Map(proof.map(f=>[f.id,f]));
  if(map.size!==proof.length)return;
  const supported=/^cv\.entry\.(sprachen|referenzen|custom|hobbys|staerken):/;
  const rows=walkBlocks(tail).filter(p=>p.kind==="paragraph"&&supported.test(p.id));
  if(rows.length<12||rows.length>36)return;
  const edits: {row:Paragraph;pct:number}[]=[];
  for(const row of rows) {
    if(row.kind!=="paragraph"||row.runs.length!==1||row.flowSurface||
       !row.exactLineHeightPt||row.controlPlacement||row.fieldControls)return;
    const r=row.runs[0],s=r.style,a=map.get(row.id);
    const current=s.horizontalScalePct??100, size=Math.round(s.sizePt*2);
    if(!a||a.lines!==1||!Number.isFinite(a.firstWidthPt)||
       a.firstWidthPt!<15||a.firstWidthPt!>410||
       normalized(a.text)!==normalized(r.text)||/[\r\n\t]/.test(r.text)||
       size<21||size>27||current<98||current>104|| s.italic||s.underline||
       s.trackingPt||s.backgroundColor||s.baselineLiftHalfPt)return;
    edits.push({row,pct:Math.max(90,Math.round(current*.94))});
  }
  if (fitRegularLists) {
    // In this witnessed narrow two-rubric reading track, a small additional
    // fit keeps native bullets plus their editable labels consistent through
    // both font paths and the existing Writer paragraph.
    const lists = edits.filter(({row}) => /^cv\.entry\.(hobbys|staerken):/.test(row.id));
    if (lists.length === 4 && lists.filter(({row}) => row.id.startsWith("cv.entry.hobbys:")).length === 2 &&
        lists.every(({row,pct}) => {
          const r = row.runs[0], a = map.get(row.id), desired = a?.firstWidthPt;
          const faces = cvPinnedRegularWordAdvance(r.text);
          return !!row.list && !!faces && !r.style.bold && Math.round(r.style.sizePt * 2) === 24 &&
            pct === 93 && desired !== undefined && desired >= 42 && desired <= 140 &&
            faces.every(face => {
              const full = face.full * 12;
              // The CSS Range can include list leader spacing which the
              // advance table intentionally does not count as glyphs.
              return full*.93 >= desired*.92 && full*.93 <= desired*1.15 && full*.91 >= desired*.90;
            });
        })) for (const x of lists) x.pct -= 2;
  }
  for(const {row,pct}of edits)row.runs[0].style={...row.runs[0].style,horizontalScalePct:pct};
}

/** Reserves the start-of-page whitespace of Citrus's editable continuation.
 * It belongs to the first paragraph after the page break, not to the header or
 * to every section. Skip a tightly packed or externally styled continuation. */
export function projectCitrusContinuationStart(part: DocumentPart, flow: Flow) {
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.pages !== 2 ||
      flow.freeReference || flow.measuredBaselinesByPage?.length !== 2) return;
  const seams = part.blocks.flatMap((block, i) =>
    block.kind === "page-break" && block.pageBreakBefore && block.id === "cv.classic.page.2" ? [i] : []);
  if (seams.length !== 1) return;
  const start = part.blocks[seams[0] + 1];
  const heading = start?.kind === "section" && start.width === "full" && !start.contentIndentMm
    ? start.heading : undefined;
  if (!heading || heading.runs.length !== 1 || heading.align !== "left" ||
      heading.list || heading.fieldControls || heading.controlPlacement) return;
  const first = flow.measuredBaselinesByPage[1].find(field => field.id === heading.id);
  const inkBottom = flow.pageInkBottomMm?.[1];
  if (!first || first.lines !== 1 || !Number.isFinite(first.baselinePt) ||
      first.baselinePt * 25.4 / 72 < 26 || first.baselinePt * 25.4 / 72 > 31 ||
      normalized(first.text).toLocaleUpperCase("de-CH") !== normalized(heading.runs[0].text).toLocaleUpperCase("de-CH") ||
      inkBottom === undefined || !Number.isFinite(inkBottom) ||
      inkBottom + 7 > part.page.heightMm - part.page.margins.bottom) return;
  heading.beforeMm += mm(168);
  // A long name retains the opening margin. A flowing DOCX section inherits
  // that margin on page 2, so consume just the extra continuation lead.
  if (import.meta.env.VITE_CV_CITRUS_LONG_NAME_FIT_PILOT === "1" &&
      import.meta.env.VITE_CV_CITRUS_SOFT_HEAD_LAB === "1" &&
      import.meta.env.VITE_CV_CITRUS_HEADER_BREATHING_ROOM_LAB === "1" &&
      !part.layout.pagination && Math.abs(part.page.margins.top - 23) <= .05 &&
      first.baselinePt >= 77 && first.baselinePt <= 80 &&
      heading.beforeMm >= CITRUS_CV_TEXT_LIFT_MM + .5) {
    const name = walkBlocks(part.blocks.slice(0,seams[0])).find(b => b.id === "cv.person.name");
    const nameProof = flow.measuredBaselinesByPage[0].find(f => f.id === "cv.person.name");
    if (name?.kind === "paragraph" && nameProof?.lines === 1 &&
        name.runs.map(r=>r.text).join("") === nameProof.text &&
        Array.from(nameProof.text).length > 32 && Array.from(nameProof.text).length <= 60)
      heading.beforeMm -= CITRUS_CV_TEXT_LIFT_MM;
  }

  // Writer's fixed-line surface paints below the authored reading centre
  // after the page-break reserve. Offset only matching measured hairlines.
  // Do not change the section heading or paragraph again.
  const rails = flow.measuredContinuationRuleGeometry;
  if (!rails) return;
  for (const block of part.blocks.slice(seams[0] + 1)) {
    if (block.kind !== "section" || block.width !== "full" || block.contentIndentMm ||
        !block.heading || block.heading.runs.length !== 1) continue;
    const row = block.heading;
    const surface = row.flowSurface;
    const rule = surface?.rule;
    const observed = rails[row.id];
    if (!surface || !rule || !observed?.surface.rule ||
        !Number.isFinite(observed.centrePt) || surface.fillOpacity !== 0 ||
        surface.gradientFill || surface.outlineMm || surface.radiusMm ||
        rule.color !== observed.surface.rule.color ||
        Math.abs(rule.heightMm - observed.surface.rule.heightMm) > .06 ||
        normalized(observed.text).toLocaleUpperCase("de-CH") !==
          normalized(row.runs[0].text).toLocaleUpperCase("de-CH")) continue;
    const offset = (rule.opticalOffsetMm ?? 0) - 0.75;
    if (Math.abs(offset) > (surface.heightMm - rule.heightMm) / 2) continue;
    surface.rule = {...rule, opticalOffsetMm: offset};
  }
}
