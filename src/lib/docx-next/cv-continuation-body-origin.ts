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
  school.heading!.beforeMm+=mm(profile.school);
  practice.heading!.beforeMm-=mm(profile.practice);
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
