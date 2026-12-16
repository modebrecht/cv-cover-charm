import { adoptVerifiedStudioPairWidth, applyOpeningRoleOptics, canApplyOpeningRoleOptics } from "./cv-opening-role-optics";
import { planReservedLedgerWrapSpans } from "./cv-ledger-wrap-spans";
import { planCvNaturalWrap } from "../cv-natural-wrap-plan";
import type { CvReadingGeometry, CvTwoLineReadingTrack } from "../cv-layout-plan";
import type { CvMultilineReadingTrack } from "./cv-two-line-reading.browser";
import { cvPinnedBoldWordAdvance } from "./cv-bold-advance";
import { cvPinnedRegularWordAdvance, cvRegularNativeAdvance } from "./cv-regular-advance";
import { tableColumnWidths } from "./layouts";
import type { InteriorTextMetrics } from "./interior-metrics";
import { twips } from "./xml";
import { walkBlocks, type DocumentPart, type Paragraph, type TableBlock } from "./model";

function availablePracticeTrack(part: DocumentPart, rail: TableBlock, body: Paragraph, laneMm?: number) {
  const page = laneMm ?? part.page.widthMm - part.page.margins.left - part.page.margins.right;
  const width = rail.widthMm ?? page - (rail.indentMm ?? 0);
  if (width > page || width < 30 || !rail.columnWidthsMm || rail.widths.length !== 2) return;
  const [date, track] = tableColumnWidths(rail, width);
  if (!(date > 0 && track > 0)) return;
  const cell = rail.rows[0].cellDecorations?.[1];
  const padding = rail.decoration?.paddingXMm ?? 2;
  return (
    track -
    (cell?.paddingLeftMm ?? cell?.paddingXMm ?? padding) -
    (cell?.paddingRightMm ?? cell?.paddingXMm ?? padding) -
    (body.indentMm ?? 0) -
    (body.rightIndentMm ?? 0)
  );
}

/** Project complete, single-line browser fields to the physical native
 * reading track instead of assuming its CSS wrapper width. Never replace
 * authored wraps, change font size, or fit already adjusted paragraphs. */
export function applyCvReadingGeometry(part: DocumentPart, proof: CvReadingGeometry | undefined) {
  if (!proof || part.id !== "cv" || part.layout.mode !== "classic") return;
  const clearance = part.page.heightMm - part.page.margins.bottom - proof.inkBottomMm;
  if (!Number.isFinite(clearance) || clearance < 12) return;

  const school = part.blocks.find((b) => b.id === "cv.section.schule");
  const practice = part.blocks.find((b) => b.id === "cv.section.erfahrung");
  if (
    school?.kind !== "section" ||
    practice?.kind !== "section" ||
    school.width !== "full" ||
    practice.width !== "full" ||
    !school.heading ||
    part.blocks.indexOf(practice) !== part.blocks.indexOf(school) + 1 ||
    practice.blocks.length !== proof.practice.length ||
    practice.blocks.length < 3 ||
    practice.blocks.length > 8 ||
    walkBlocks(part.blocks).some(
      (b) =>
        b.kind === "image" ||
        b.kind === "page-break" ||
        (b.kind === "table" && (b.position || b.rows.some((row) => row.minimumHeightMm))),
    )
  )
    return;

  const fits: { body: Paragraph; pct: number }[] = [];
  for (const [i, entry] of practice.blocks.entries()) {
    const field = proof.practice[i];
    const rail = entry.kind === "entry" && entry.blocks.length === 1 ? entry.blocks[0] : undefined;
    if (
      rail?.kind !== "table" ||
      rail.position ||
      rail.id !== entry.id + ".dateRail" ||
      rail.rows.length !== 1 ||
      rail.rows[0].cells.length !== 2 ||
      rail.rows[0].spanContactColumns
    )
      return;
    const body = rail.rows[0].cells[1].at(-1);
    if (
      body?.kind !== "paragraph" ||
      body.id !== entry.id + ".description" ||
      body.id !== field.id ||
      body.runs.length !== 1 ||
      body.runs[0].text.trim() !== field.text ||
      body.list ||
      body.flowSurface ||
      !Number.isFinite(field.widthMm) ||
      !Number.isFinite(field.advancePerPt) ||
      field.advancePerPt <= 0
    )
      return;
    const run = body.runs[0];
    if (run.style.horizontalScalePct !== undefined) continue;
    if (run.style.bold || run.style.italic || run.style.trackingPt) return;
    const track = availablePracticeTrack(part, rail, body);
    if (!track || track < 50 || field.widthMm < track - 0.5) return;
    const sizePt = Math.round(run.style.sizePt * 2) / 2;
    const advance = (field.advancePerPt * sizePt * 25.4) / 72;
    if (advance <= track + 0.3) continue;
    const pct = Math.max(90, Math.floor(((track - 0.45) * 100) / advance));
    if (pct > 98 || (advance * pct) / 100 > track - 0.25) return;
    fits.push({ body, pct });
  }
  // Do not retune a document for one glyph at a marginal wrap. Use the
  // shared plan only when multiple complete rows show a track deficit.
  if (fits.length < 2) return;
  const lead = Math.min(1.5, (proof.schoolLeadMm - school.heading.beforeMm) / 2);
  if (!Number.isFinite(lead) || lead < 0.5) return;
  school.heading.beforeMm += lead;
  for (const { body, pct } of fits)
    body.runs[0].style = { ...body.runs[0].style, horizontalScalePct: pct };
}


/** Correct only a confirmed native wrap in a single-line classic practice
 * field, using the laid-out table's real horizontal track, not the Web box. */
export function fitMeasuredSingleLinePractice(part: DocumentPart, proof: Record<string, {
  text: string; widthMm: number; advancePerPt: number;
}> | undefined) {
  if (!proof || part.id !== "cv" || part.layout.mode !== "classic") return;
  const section = part.blocks.find((s) => s.id === "cv.section.erfahrung");
  if (section?.kind !== "section" || section.width !== "full") return;
  for (const entry of section.blocks) {
    const rail = entry.kind === "entry" && entry.blocks.length === 1 ? entry.blocks[0] : undefined;
    if (rail?.kind !== "table" || rail.position || rail.rows.length !== 1 ||
      rail.id !== entry.id + ".dateRail" || rail.rows[0].cells.length !== 2 ||
      rail.rows[0].spanContactColumns || rail.rows[0].cellRowSpans) continue;
    const body = rail.rows[0].cells[1].at(-1);
    if (body?.kind !== "paragraph" || body.id !== entry.id + ".description" ||
      body.runs.length !== 1 || body.flowSurface || body.list || body.align !== "left")
      continue;
    const m = proof[body.id];
    const run = body.runs[0];
    if (!m || m.text !== run.text.trim() || /[\r\n\t]/.test(run.text) ||
      run.style.bold || run.style.italic || run.style.trackingPt || run.style.allCaps) continue;
    const track = availablePracticeTrack(part, rail, body);
    const sizePt = Math.round(run.style.sizePt * 2) / 2;
    const advance = m.advancePerPt * sizePt * 25.4 / 72;
    if (!track || track < 70 || !Number.isFinite(m.widthMm) || !Number.isFinite(advance) ||
      m.widthMm < track - 0.75 || m.widthMm > track + 9 || advance <= track + 0.25) continue;
    const current = run.style.horizontalScalePct ?? 100;
    const wanted = Math.max(90, Math.floor((track - 0.65) * 100 / advance));
    if (wanted > current - 2) continue;
    const residue = advance * wanted / 100 - track;
    if (residue <= 0.2) {
      run.style = { ...run.style, horizontalScalePct: wanted };
      continue;
    }
    // When the font-width floor leaves only a small residual, native tracking
    // may recover the remaining twips. Use exact browser/native track parity;
    // never extend the page or alter the original field text just to fit.
    const glyphGaps = Array.from(m.text).length - 1;
    if (wanted !== 90 || glyphGaps < 35 || residue > 2 ||
      Math.abs(m.widthMm - track) > 0.35 || /[\u0300-\u036f\u200c-\u200d]/u.test(m.text))
      continue;
    const trackingTwips = Math.ceil((residue + 0.4) * (72 / 25.4) * 20 / glyphGaps);
    if (trackingTwips < 1 || trackingTwips > 2) continue;
    run.style = { ...run.style, horizontalScalePct: wanted, trackingPt: -trackingTwips / 20 };
  }
}

/** Use the verified line boundary only in a native row that already owns
 * both lines' height. Do not put artificial breaks into the editable text. */
export function fitMeasuredTwoLinePractice(
  part: DocumentPart, proof: Record<string, CvTwoLineReadingTrack> | undefined,
) {
  if (!proof || part.id !== "cv" || part.layout.mode !== "classic") return;
  const section = part.blocks.find((b) => b.id === "cv.section.erfahrung");
  if (section?.kind !== "section" || section.width !== "full") return;
  for (const rail of walkBlocks(section.blocks)) {
    if (rail.kind !== "table" || rail.position || rail.rows.length !== 1 ||
        !rail.id.endsWith(".dateRail") || rail.rows[0].cells.length !== 2 ||
        !rail.rows[0].minimumHeightMm || rail.rows[0].cellRowSpans || rail.rows[0].spanContactColumns)
      continue;
    const body = rail.rows[0].cells[1].at(-1);
    if (body?.kind !== "paragraph" || !body.id.endsWith(".description") ||
        body.runs.length !== 1 || body.rightIndentMm || body.align !== "left" ||
        body.list || body.flowSurface || !body.exactLineHeightPt) continue;
    const m = proof[body.id], run = body.runs[0];
    if (!m || run.text.trim() !== m.text || run.style.bold || run.style.italic ||
        run.style.trackingPt || run.style.horizontalScalePct || run.style.allCaps) continue;
    const track = availablePracticeTrack(part, rail, body);
    const factor = Math.round(run.style.sizePt * 2) / 2 * 25.4 / 72;
    const minimum = m.longestAuthoredLinePerPt * factor + 1.5;
    const maximum = m.firstLineWithNextWordPerPt * factor - 1.5;
    if (!track || track < 80 || ![m.widthMm, minimum, maximum].every(Number.isFinite) ||
        Math.abs(track - m.widthMm) > 3 || minimum <= 0 ||
        maximum - minimum < 2 || maximum > track - 1.5) continue;
    const corrected = maximum - Math.min(2, (maximum - minimum) / 5);
    if (track - corrected > track * 0.24) continue;
    body.rightIndentMm = track - corrected;
  }
}

/** Project a mixed Brief group to known, natural two-line word breaks.
 * An existing two-line native row plus a separately reserved neighbour
 * establish the group budget; never insert manual line breaks. */
export function fitMeasuredBriefMasonryProse(
  part: DocumentPart,
  proof: Record<string, CvTwoLineReadingTrack> | undefined,
) {
  if (!proof || part.id !== "cv" || part.layout.mode !== "classic" ||
    !part.blocks.some((b) => b.kind === "group" && b.id.startsWith("cv.reading-columns:"))) return;
  const section = part.blocks.find((b) => b.id === "cv.section.erfahrung");
  if (section?.kind !== "section" || section.width !== "full") return;
  const edits: { paragraph: Paragraph; right: number; nativeTwo: boolean; reserved: boolean }[] = [];
  for (const rail of walkBlocks(section.blocks)) {
    if (rail.kind !== "table" || rail.position || rail.rows.length !== 1 ||
        !rail.id.endsWith(".dateRail") || rail.rows[0].cells.length !== 2 ||
        rail.rows[0].cellRowSpans || rail.rows[0].spanContactColumns) continue;
    const lane = rail.rows[0].cells[1], paragraph = lane.at(-1);
    if (lane.length !== 3 || paragraph?.kind !== "paragraph" ||
        !paragraph.id.endsWith(".description") || paragraph.runs.length !== 1 ||
        paragraph.rightIndentMm || !paragraph.indentMm ||
        paragraph.indentMm < 2.8 || paragraph.indentMm > 5.2 ||
        paragraph.flowSurface || paragraph.list ||
        paragraph.align !== "left" || Math.abs((paragraph.exactLineHeightPt ?? 0) - 14.55) > 0.12)
      continue;
    const m = proof[paragraph.id], run = paragraph.runs[0];
    const widths = m?.pinnedRegular;
    if (!m || m.text !== run.text.trim() || !widths || widths.wholePerPt.length !== 2 ||
        run.style.bold || run.style.italic || run.style.allCaps || run.style.trackingPt ||
        run.style.horizontalScalePct || Math.round(run.style.sizePt*2) !== 21)
      continue;
    const widthMm = availablePracticeTrack(part, rail, paragraph);
    if (!widthMm || widthMm < 131 || widthMm > 144 ||
      !Number.isFinite(m.widthMm) || Math.abs(widthMm-m.widthMm) > 3) continue;
    const size = 10.5, mmPerPt = 25.4 / 72, capacity = widthMm / mmPerPt;
    const least = widths.longestLinePerPt * size;
    const most = widths.firstOverflowPerPt * size;
    if (![least,most,...widths.wholePerPt].every(Number.isFinite) ||
        least < 225 || most-least < 10 || most > capacity-38) continue;
    const target = (least+most)/2;
    const right = widthMm - target*mmPerPt;
    if (right < 26 || right > widthMm*0.36) continue;
    const reserve = rail.rows[0].minimumHeightMm;
    const nativeTwo = Math.min(...widths.wholePerPt)*size > capacity+7;
    const reserved = !!reserve && reserve/mmPerPt >= 60.8 && reserve/mmPerPt <= 66 &&
      Math.min(...widths.wholePerPt)*size < capacity-3;
    if (!nativeTwo && !reserved) continue;
    edits.push({paragraph,right,nativeTwo,reserved});
  }
  if (edits.length !== 2 || !edits.some((e)=>e.nativeTwo) || !edits.some((e)=>e.reserved)) return;
  for (const {paragraph,right} of edits) paragraph.rightIndentMm = right;
}

/** Fit a browser-proven two-line description into a native dated row that
 * already reserves its height. Borrow at most a small internal tail gap,
 * never the surrounding paragraph or a page break. */
export function fitReservedBriefMasonryProse(
  part: DocumentPart,
  proof: Record<string, CvTwoLineReadingTrack> | undefined,
  allowMixedFontRow = false,
) {
  if (!proof || part.id !== "cv" || part.layout.mode !== "classic" ||
      !part.blocks.some((b) => b.kind === "group" && b.id.startsWith("cv.reading-columns:"))) return;
  const section = part.blocks.find((b) => b.id === "cv.section.erfahrung");
  if (section?.kind !== "section" || section.width !== "full" || section.startPage !== 1) return;
  const validCell = (cell: unknown[]) => cell.every((block) => {
    const q = block as Paragraph;
    return q.kind === "paragraph" && q.runs.length === 1 && !!q.exactLineHeightPt &&
      !q.list && !q.flowSurface && !q.bottomRule && !q.leadingRule && !q.ruleColor &&
      q.align === "left" && q.beforeMm >= 0 && q.afterMm >= 0 &&
      Number.isFinite(q.beforeMm + q.afterMm + q.exactLineHeightPt) &&
      !/[\r\n]/.test(q.runs[0].text);
  });
  const footprint = (parts: Paragraph[], lastLines: number) => {
    let height = 0, after = 0;
    for (const [i,p] of parts.entries()) {
      height += Math.max(after,twips(p.beforeMm)) +
        Math.round(p.exactLineHeightPt!*20)*(i===parts.length-1?lastLines:1);
      after = twips(p.afterMm);
    }
    return height + after + 1; // existing compact cell-ending paragraph
  };
  const candidates: { p: Paragraph; rightMm: number; afterMm: number }[] = [];
  const mixed: { p: Paragraph; rightMm: number }[] = [];
  for (const rail of walkBlocks(section.blocks)) {
    if (rail.kind !== "table" || rail.position || rail.bodyBoundary ||
        rail.firstCellStartParagraph || rail.decoration?.paddingYMm ||
        rail.compactReadingBoundaries !== "one-twip" || rail.rows.length !== 1 ||
        !rail.id.endsWith(".dateRail")) continue;
    const row = rail.rows[0];
    if (row.cells.length !== 2 || row.cells[0].length !== 1 || row.cells[1].length !== 3 ||
        row.cellDecorations || row.cellRowSpans || row.spanContactColumns ||
        !row.minimumHeightMm || !row.cells.every(validCell)) continue;
    const [date,body] = row.cells as Paragraph[][];
    const p = body[2], run = p.runs[0], m = proof[p.id], widths = m?.pinnedRegular;
    if (!p.id.endsWith(".description") || !m || !widths || widths.wholePerPt.length !== 2 ||
        !date[0].id.endsWith(".date") || !body[0].id.endsWith(".title") ||
        !body[1].id.endsWith(".place") ||
        p.runs[0].text.trim() !== m.text || p.rightIndentMm || p.beforeMm ||
        !p.indentMm || p.indentMm < 2.8 || p.indentMm > 5.2 ||
        Math.abs(p.exactLineHeightPt! - 14.55) > 0.12 ||
        run.style.bold || run.style.italic || run.style.allCaps || run.style.trackingPt ||
        run.style.horizontalScalePct || Math.round(run.style.sizePt*2) !== 21)
      continue;
    const widthMm = availablePracticeTrack(part,rail,p);
    const reserve = twips(row.minimumHeightMm);
    if (!widthMm || widthMm < 131 || widthMm > 144 || !Number.isFinite(m.widthMm) ||
        Math.abs(widthMm-m.widthMm) > 3 || reserve < 1200 || reserve > 1260) continue;
    const capacity=widthMm*72/25.4, size=10.5;
    const lo=widths.longestLinePerPt*size, hi=widths.firstOverflowPerPt*size;
    const max=Math.max(...widths.wholePerPt)*size,min=Math.min(...widths.wholePerPt)*size;
    const splitBetweenFaces=allowMixedFontRow && min<capacity-2 && max>capacity+1.5 &&
      max<capacity+24;
    if (![lo,hi,...widths.wholePerPt].every(Number.isFinite) || lo<225 || hi-lo<15 ||
        (!splitBetweenFaces && max>capacity-3)) continue;
    const dateTrack = tableColumnWidths(rail,rail.widthMm ??
      part.page.widthMm-part.page.margins.left-part.page.margins.right)[0];
    const fitsOne = (q:Paragraph,limit:number) => {
      const s=q.runs[0].style, text=q.runs[0].text.trim();
      const stretch=(s.horizontalScalePct??100)/100;
      if (!text || !Number.isFinite(stretch) || stretch<0.9 || stretch>1.10 ||
          s.trackingPt || s.allCaps) return false;
      // Reserve extra room for the common italic/bold faces, never presume
      // a left rail label or a body heading is already a single native line.
      const nominal=Math.round(s.sizePt*2)/2;
      const advance=cvPinnedRegularWordAdvance(text);
      return (advance ? Math.max(...advance.map(v=>v.full)) *
        (s.bold?1.18:s.italic?1.13:1.02) : Infinity) * nominal * stretch + 3 < limit;
    };
    const dateCapacity=(dateTrack-2*(rail.decoration?.paddingXMm??2))*72/25.4;
    if (!(dateCapacity>0) || !fitsOne(date[0],dateCapacity) ||
        !fitsOne(body[0],capacity) || !fitsOne(body[1],capacity)) continue;
    const delta=footprint(body,2)-reserve;
    const tail=twips(p.afterMm);
    const inset=widthMm-(lo+hi)*0.5*25.4/72;
    if (footprint(body,1)>=reserve || footprint(date,1)>=reserve ||
        delta<10 || delta>32 || tail-delta<4 || inset<26 || inset>widthMm*0.36) continue;
    if(splitBetweenFaces && delta>=23 && delta<=29 && tail>=31 && tail<=33) {
      // The wider face already consumes two native lines. Preserve that
      // vertical footprint; the narrower face may finally use it too.
      mixed.push({p,rightMm:inset});
    } else if(!splitBetweenFaces)candidates.push({p,rightMm:inset,afterMm:(tail-delta)*25.4/1440});
  }
  // Only a self-contained, independently verified row may be tightened.
  if (candidates.length!==1) return;
  const {p,rightMm,afterMm}=candidates[0];
  p.rightIndentMm=rightMm;
  p.afterMm=afterMm;
  if(mixed.length===1)mixed[0].p.rightIndentMm=mixed[0].rightMm;
}

/** Restore a missing natural line inside a pre-reserved dense practice row.
 * Font size changes by at most one native half point. Existing exact leading
 * and the left rail keep their row budget; no soft breaks are inserted. */
export function fitReservedDenseNaturalProse(
  part: DocumentPart, flow: NonNullable<InteriorTextMetrics["cvPageFlow"]>,
) {
  if (part.id!=="cv" || part.layout.mode!=="classic" || flow.pages!==1 ||
      flow.freeReference || !flow.naturalWrapPractice) return;
  const scope=part.blocks.find(b=>b.id==="cv.section.erfahrung");
  if (scope?.kind!=="section" || scope.width!=="full" || scope.startPage!==1) return;
  const edits: {p:Paragraph; inset:number; before:number; after:number}[]=[];
  for (const rail of walkBlocks(scope.blocks)) {
    if (rail.kind!=="table" || rail.position || rail.bodyBoundary || rail.firstCellStartParagraph ||
        rail.compactReadingBoundaries!=="one-twip" || rail.decoration?.paddingYMm ||
        rail.rows.length!==1 || !rail.id.endsWith(".dateRail")) continue;
    const row=rail.rows[0];
    if (!row.minimumHeightMm || row.cellDecorations || row.cellRowSpans || row.spanContactColumns ||
        row.cells.length!==2 || row.cells[0].length!==1 || row.cells[1].length!==3) continue;
    const [d,body]=row.cells;
    if (![...d,...body].every((q)=>q.kind==="paragraph" && q.runs.length===1 &&
        q.exactLineHeightPt && !q.list && !q.flowSurface && !q.ruleColor && !q.bottomRule &&
        !q.leadingRule && q.align==="left" && !q.beforeMm && q.afterMm>=0 &&
        Number.isFinite(q.exactLineHeightPt+q.afterMm) && !/[\r\n]/.test(q.runs[0].text))) continue;
    const [title,place,p]=body as Paragraph[];
    const date=d[0] as Paragraph;
    if (!p.id.endsWith(".description") || !title.id.endsWith(".title") ||
        !place.id.endsWith(".place") || !date.id.endsWith(".date") ||
        p.rightIndentMm || Math.round(p.exactLineHeightPt!*20)!==221) continue;
    const run=p.runs[0],s=run.style, proof=flow.naturalWrapPractice[p.id];
    if (!proof || proof.text!==run.text.trim() || proof.lines.length!==4 ||
        proof.wordsPerLine.length!==4 || s.bold || s.italic || s.allCaps || s.trackingPt ||
        s.horizontalScalePct || s.baselineLiftHalfPt || Math.round(s.sizePt*2)!==16) continue;
    const track=availablePracticeTrack(part,rail,p);
    if (!track) continue;
    const lane=track*72/25.4, reserve=twips(row.minimumHeightMm);
    const tail=twips(p.afterMm), prefix=[title,place].reduce((sum,q)=>
      sum+Math.round(q.exactLineHeightPt!*20)+twips(q.afterMm),0);
    if (lane<390 || lane>410 || Math.abs(lane-proof.sourceLanePt)>4 ||
        reserve<1390 || reserve>1440 || tail<26 || tail>35 ||
        prefix+3*221+tail+1>=reserve || prefix+4*220+tail+1>reserve) continue;
    const dateWidth=tableColumnWidths(rail,rail.widthMm??part.page.widthMm-
      part.page.margins.left-part.page.margins.right)[0]-
      2*(rail.decoration?.paddingXMm??2);
    const nativeSingle=(q:Paragraph,cap:number)=>{
      const t=q.runs[0].style, w=cvPinnedRegularWordAdvance(q.runs[0].text);
      if (t.horizontalScalePct || t.trackingPt || t.allCaps || !w) return false;
      return Math.max(...w.map(v=>v.full))*(Math.round(t.sizePt*2)/2)*
        (t.bold?1.18:t.italic?1.13:1.02)+3<cap;
    };
    if (!nativeSingle(date,dateWidth*72/25.4) || !nativeSingle(title,lane) || !nativeSingle(place,lane) ||
        Math.round(date.exactLineHeightPt!*20)+twips(date.afterMm)+1>=reserve) continue;

    const words=proof.text.split(" ");
    const expected:number[]=[];
    for (const num of proof.wordsPerLine)
      expected.push((expected.at(-1)??0)+num);
    if (expected.at(-1)!==words.length) continue;
    const cut=(size:number,cap:number,tracking:number,face:number)=>{
      const lengths:number[]=[];
      let start=0;
      while(start<words.length){
        let chosen=start;
        for(let end=start;end<words.length;end++){
          const span=words.slice(start,end+1).join(" ");
          const w=cvPinnedRegularWordAdvance(span);
          if (!w || w[face].full*size+(Array.from(span).length-1)*tracking>cap) break;
          chosen=end+1;
        }
        if(chosen===start)return;
        lengths.push(chosen);start=chosen;
      }
      return lengths;
    };
    const chosenLane=Math.floor(lane*2)/2;
    const pick=[0,1].flatMap(face=>[-1,0,1].map(d=>cut(8.5,chosenLane+d,0.1,face)));
    const orig=[0,1].flatMap(face=>[-1,0,1].map(d=>cut(8,lane+d,0,face)));
    if(orig.some(x=>x?.length!==3) ||
       pick.some(x=>x?.length!==4 || x.some((v,i)=>Math.abs(v-expected[i])>1)))continue;
    const shift=15; // a bounded transfer inside this already-owned row
    edits.push({p, inset:(lane-chosenLane)*25.4/72,
      before:(twips(place.afterMm)+shift)*25.4/1440,after:(tail-shift)*25.4/1440});
  }
  if(edits.length!==1)return;
  const {p,inset,before,after}=edits[0];
  p.beforeMm=before;p.afterMm=after;p.exactLineHeightPt=11;
  if (inset>0) p.rightIndentMm=inset;
  p.runs[0].style={...p.runs[0].style,sizePt:8.5,trackingPt:0.1};
}

/** Visit only the complete reserved Ledger practice group. The spans are
 * formatting runs in one editable native field, never manual Word breaks. */
export function fitReservedLedgerNaturalWrapSpans(
  part: DocumentPart, flow: NonNullable<InteriorTextMetrics["cvPageFlow"]>,
) {
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.pages !== 1 ||
      flow.freeReference || !flow.naturalWrapPractice) return;
  const section = part.blocks.find(b => b.id === "cv.section.erfahrung");
  if (section?.kind !== "section" || section.width !== "full" || section.startPage !== 1) return;
  const edits: { p: Paragraph; plan: NonNullable<ReturnType<typeof planReservedLedgerWrapSpans>> }[] = [];
  for (const rail of walkBlocks(section.blocks)) {
    if (rail.kind !== "table" || !rail.id.endsWith(".dateRail")) continue;
    const row = rail.rows[0], p = row?.cells[1]?.at(-1);
    if (rail.position || rail.bodyBoundary || rail.firstCellStartParagraph ||
        rail.compactReadingBoundaries !== "one-twip" || rail.rows.length !== 1 ||
        row.cellRowSpans || row.spanContactColumns || row.cellDecorations ||
        row.cells.length !== 2 || row.cells[1].length !== 3 ||
        p?.kind !== "paragraph" || !p.id.endsWith(".description") || p.runs.length !== 1 ||
        p.list || p.flowSurface || p.fieldControls || p.controlPlacement ||
        p.align !== "left" || p.rightIndentMm ||
        Math.round((p.exactLineHeightPt ?? 0) * 20) !== 221 ||
        twips(p.beforeMm)!==0 || twips(p.afterMm)!==31)
      continue;
    const run=p.runs[0], st=run.style, authored=flow.naturalWrapPractice[p.id];
    if (!authored || authored.text!==run.text || authored.lines.length!==3 ||
        !/^(Trebuchet MS|Arial)$/i.test(st.font) || st.bold || st.italic || st.allCaps ||
        st.trackingPt || st.baselineLiftHalfPt !== undefined || st.horizontalScalePct !== 91 ||
        Math.round(st.sizePt*2)!==16) continue;
    const lane=(availablePracticeTrack(part,rail,p)??0)*72/25.4;
    const plan=planReservedLedgerWrapSpans(authored,lane);
    if (!plan || plan.spans.map(x=>x.text).join("")!==run.text) return;
    edits.push({p,plan});
  }
  if (edits.length!==2) return;
  for (const {p,plan} of edits) {
    const run=p.runs[0];
    p.reservedLedgerWrapSpans=true;
    p.rightIndentMm=plan.insetTwips*25.4/1440;
    p.runs=plan.spans.map((span,i)=>({ ...run, id: `${run.id}.wrap.${i+1}`,text:span.text,
      style:{...run.style,sizePt:8.5,trackingPt:span.tracking/20,
        horizontalScalePct:span.scale,baselineLiftHalfPt:-2} }));
  }
}

/** Reuse the natural span fitter in the already reserved four-line Ledger
 * row. Unlike the three-line optics this needs no baseline shift. */
export function fitReservedLedgerFourLineWrapSpans(
  part: DocumentPart, flow: NonNullable<InteriorTextMetrics["cvPageFlow"]>,
) {
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.pages !== 1 ||
      flow.freeReference || !flow.naturalWrapPractice) return;
  const section = part.blocks.find(b=>b.id==="cv.section.erfahrung");
  if (section?.kind!=="section" || section.width!=="full" || section.startPage!==1) return;
  const edits: { p:Paragraph; plan:NonNullable<ReturnType<typeof planReservedLedgerWrapSpans>> }[]=[];
  for (const rail of walkBlocks(section.blocks)) {
    if (rail.kind!=="table" || rail.position || rail.bodyBoundary || rail.firstCellStartParagraph ||
        rail.compactReadingBoundaries!=="one-twip" || rail.rows.length!==1 || !rail.id.endsWith(".dateRail")) continue;
    const row=rail.rows[0],p=row.cells[1]?.at(-1);
    if (row.cells.length!==2 || row.cells[1].length!==3 || row.cellRowSpans || row.spanContactColumns ||
        row.cellDecorations || !row.minimumHeightMm || twips(row.minimumHeightMm)<1390 ||
        twips(row.minimumHeightMm)>1440 || p?.kind!=="paragraph" ||
        !p.id.endsWith(".description") || p.runs.length!==1 || p.list || p.flowSurface ||
        p.align!=="left" || p.fieldControls || p.controlPlacement ||
        Math.round((p.exactLineHeightPt??0)*20)!==220 || twips(p.beforeMm)!==41 ||
        twips(p.afterMm)!==16 || twips(p.rightIndentMm??0)!==6) continue;
    const run=p.runs[0],st=run.style,authored=flow.naturalWrapPractice[p.id];
    if (!authored || authored.text!==run.text || authored.lines.length!==4 ||
       !/^(Trebuchet MS|Arial)$/i.test(st.font) || st.bold || st.italic || st.allCaps ||
       st.horizontalScalePct || st.baselineLiftHalfPt!==undefined ||
       Math.round(st.sizePt*2)!==17 || Math.round((st.trackingPt??0)*20)!==2) continue;
    const rest=availablePracticeTrack(part,rail,p);
    if (!rest) return;
    const lane=(rest+(p.rightIndentMm??0))*72/25.4;
    const plan=planReservedLedgerWrapSpans(authored,lane,4);
    if (!plan || plan.spans.map(x=>x.text).join("")!==run.text) return;
    edits.push({p,plan});
  }
  if (edits.length!==1) return;
  const {p,plan}=edits[0],run=p.runs[0];
  p.rightIndentMm=plan.insetTwips*25.4/1440;
  p.runs=plan.spans.map((span,i)=>({...run,id:`${run.id}.wrap.${i+1}`,text:span.text,
    style:{...run.style,trackingPt:span.tracking/20,horizontalScalePct:span.scale}}));
}

/** Prefer the authored wrap only when the exact Word row has sufficient
 * line budget and a measurable interval for both font stacks. Keep the
 * original size, line height, content and natural word wrapping. */
export function fitMeasuredMultilinePractice(
  part: DocumentPart,
  proof: Record<string, CvMultilineReadingTrack> | undefined,
) {
  if (!proof || part.id !== "cv" || part.layout.mode !== "classic") return;
  const candidates: { body: Paragraph; pct: number }[] = [];
  for (const section of part.blocks) {
    if (section.kind !== "section" || section.width !== "full" ||
      !/^cv\.section\.erfahrung(?:$|\.)/.test(section.id)) continue;
    for (const rail of walkBlocks(section.blocks)) {
      if (rail.kind !== "table" || rail.position || rail.rows.length !== 1 ||
        !rail.id.endsWith(".dateRail") || rail.rows[0].cells.length !== 2 ||
        rail.rows[0].cellRowSpans || rail.rows[0].spanContactColumns) continue;
      const body = rail.rows[0].cells[1].at(-1);
      if (body?.kind !== "paragraph" || !body.id.endsWith(".description") ||
        body.runs.length !== 1 || body.rightIndentMm || body.align !== "left" ||
        body.list || body.flowSurface || !body.exactLineHeightPt) continue;
      const m = proof[body.id], run = body.runs[0];
      if (!m || m.text !== run.text.trim() || m.lines < 3 || m.lines > 5 ||
        run.style.bold || run.style.italic || run.style.trackingPt ||
        run.style.horizontalScalePct || run.style.allCaps) continue;
      const trackMm = availablePracticeTrack(part, rail, body);
      const size = Math.round(run.style.sizePt * 2) / 2;
      const fitWidthPt = (trackMm ?? 0) * 72 / 25.4;
      const authoredWidthPt = m.widthPt;
      if (![fitWidthPt, authoredWidthPt, m.longestInkPt, m.longestLinePerPt,
        m.firstWordOverflowPerPt].every(Number.isFinite) ||
        authoredWidthPt < 350 || fitWidthPt < 350 || Math.abs(fitWidthPt - authoredWidthPt) > 2.5 ||
        size < 9.5 || size > 12 || body.exactLineHeightPt < size * 1.14 ||
        m.longestInkPt < authoredWidthPt * 0.88 || m.longestInkPt > authoredWidthPt + 1) continue;
      const target = Math.min(fitWidthPt, authoredWidthPt);
      const pct = Math.round(100 * Math.min(m.longestInkPt * 1.02, target - 3) /
        (size * m.longestLinePerPt));
      if (pct < 90 || pct > 92) continue;
      const min = size * m.longestLinePerPt * pct / 100;
      const max = size * m.firstWordOverflowPerPt * pct / 100;
      if (target < min + 1.2 || target > max - 1.2) continue;
      candidates.push({ body, pct });
    }
  }
  // A single measured line is insufficient to retune a densely packed CV.
  if (candidates.length < 2) return;
  for (const { body, pct } of candidates)
    body.runs[0].style = { ...body.runs[0].style, horizontalScalePct: pct };
}

/** Fit two narrow right-sidebar word breaks within the already reserved
 * lines, with an independent native-font width interval for each row. */
export function fitMeasuredRightSidebarProse(
  part: DocumentPart,
  proof: Record<string,CvTwoLineReadingTrack> | undefined,
) {
  if (!proof || part.id!=="cv" || part.layout.mode!=="sidebar" ||
      part.layout.side!=="right") return;
  const table=part.blocks.find((b)=>b.id==="cv.sidebar");
  if (table?.kind!=="table" || table.position || table.rows.length!==1 ||
      table.rows[0].cells.length!==3 || table.rows[0].cellRowSpans ||
      table.rows[0].spanContactColumns) return;
  const page=part.page.widthMm-part.page.margins.left-part.page.margins.right;
  const cols=tableColumnWidths(table,table.widthMm??page-(table.indentMm??0));
  const cell=table.rows[0].cellDecorations?.[0], pad=table.decoration?.paddingXMm??2;
  const laneWidth=cols[0]-(cell?.paddingLeftMm??cell?.paddingXMm??pad) -
    (cell?.paddingRightMm??cell?.paddingXMm??pad);
  const scope=walkBlocks(table.rows[0].cells[0]).find((b)=>b.id==="cv.section.erfahrung");
  if (scope?.kind!=="section" || scope.width!=="full" || scope.contentIndentMm ||
      laneWidth<110 || laneWidth>135) return;
  const picks: Paragraph[]=[];
  for (const rail of walkBlocks(scope.blocks)) {
    if (rail.kind!=="table" || rail.position || rail.rows.length!==1 ||
      !rail.id.endsWith(".dateRail") || rail.rows[0].cells.length!==2 ||
      rail.rows[0].cellRowSpans || rail.rows[0].spanContactColumns) continue;
    const lane=rail.rows[0].cells[1], p=lane.at(-1);
    if (lane.length!==3 || p?.kind!=="paragraph" || !p.id.endsWith(".description") ||
        p.align!=="left" || p.runs.length!==1 || p.list || p.flowSurface || p.rightIndentMm ||
        Math.abs((p.exactLineHeightPt??0)-13.15)>0.08) continue;
    const m=proof[p.id], q=m?.pinnedRegular, s=p.runs[0].style;
    if (!m || !q || q.wholePerPt.length!==2 || m.text!==p.runs[0].text.trim() ||
      s.bold || s.italic || s.allCaps || s.horizontalScalePct || s.trackingPt ||
      Math.round(s.sizePt*2)!==21) continue;
    const w=availablePracticeTrack(part,rail,p,laneWidth);
    if (!w || !Number.isFinite(m.widthMm) || Math.abs(w-m.widthMm)>9 ||
        w<91 || w>99) continue;
    const capacity=w*72/25.4, fitSize=10.5*0.9;
    const least=q.longestLinePerPt*fitSize, most=q.firstOverflowPerPt*fitSize;
    if (![least,most,...q.wholePerPt].every(Number.isFinite) ||
        least+1.5>capacity || most-1.5<capacity ||
        least/0.9<capacity+4 || Math.min(...q.wholePerPt)*fitSize<capacity+5) continue;
    picks.push(p);
  }
  if (picks.length!==2) return;
  for (const p of picks)
    p.runs[0].style={...p.runs[0].style,horizontalScalePct:90};
}

/** Preserve authored native word boundaries in an owned two-line sidebar
 * rail. Only the first-page lane is affected and no hard breaks are written. */
export function projectNarrowRightSidebarNaturalWrap(
  part: DocumentPart,
  flow: NonNullable<InteriorTextMetrics["cvPageFlow"]>,
  allowLeft = false,
  allowWideRight = false,
) {
  if(part.id!=="cv" || part.layout.mode!=="sidebar" || flow.freeReference ||
     !flow.sidebarNaturalWrapPractice)return;
  const left=part.layout.side==="left";
  const wideRight=!left && flow.pages===1 && allowWideRight;
  if (!(left?allowLeft && [1,2].includes(flow.pages):flow.pages===2 || wideRight))return;
  const wide=left || wideRight;
  const lane=firstSidebarMainLane(part);
  if(!lane)return;
  const scope=walkBlocks(lane.blocks).find(b=>b.id==="cv.section.erfahrung");
  if(scope?.kind!=="section" || scope.width!=="full" || scope.contentIndentMm)return;
  const edits: {p:Paragraph; scale:number; spacing:number; inset:number}[]=[];
  for(const rail of walkBlocks(scope.blocks)){
    if(rail.kind!=="table" || rail.position || !rail.id.endsWith(".dateRail") ||
        rail.rows.length!==1 || rail.rows[0].cells.length!==2 || rail.rows[0].minimumHeightMm ||
        rail.rows[0].cellRowSpans || rail.rows[0].spanContactColumns)continue;
    const body=rail.rows[0].cells[1],p=body.at(-1);
    if(body.length!==3 || p?.kind!=="paragraph" || !p.id.endsWith(".description") ||
        p.align!=="left" || p.list || p.flowSurface || p.runs.length!==1 || (p.rightIndentMm??0)>(wide?4:0) ||
        !(left?[263,290]:[263]).includes(Math.round((p.exactLineHeightPt??0)*20)))continue;
    const proof=flow.sidebarNaturalWrapPractice[p.id],s=p.runs[0].style,t=p.runs[0].text.trim();
    if(!proof || proof.text!==t || proof.lines.length!==2 || s.bold || s.italic || s.allCaps ||
        s.trackingPt || s.baselineLiftHalfPt || (s.horizontalScalePct??100)<(wide?90:99) ||
        Math.round(s.sizePt*2)!==21)continue;
    const w=availablePracticeTrack(part,rail,p,lane.laneMm),nativeLanePt=(w??0)*72/25.4;
    if(nativeLanePt<(wideRight?260:205) || nativeLanePt>(wide?275:245)) continue;
    const whole=cvPinnedRegularWordAdvance(t);
    if(!whole || whole.some(a=>a.full*10.5*(s.horizontalScalePct??100)/100<nativeLanePt+2))continue;
    const plan=planCvNaturalWrap({nativeFontSizePt:10.5,nativeLanePt,
      sourceLanePt:proof.sourceLanePt,lines:proof.lines});
    if(!plan || plan.horizontalScalePct>=(wide?100:97) || plan.rightInsetTwips>(wide?215:150))continue;
    edits.push({p,scale:plan.horizontalScalePct,spacing:plan.trackingTwips/20,inset:plan.rightInsetTwips});
  }
  if(edits.length<(wide?2:4))return;
  for(const {p,scale,spacing,inset} of edits){
    p.runs[0].style={...p.runs[0].style,horizontalScalePct:scale,...(spacing?{trackingPt:spacing}:{})};
    if(inset)p.rightIndentMm=(p.rightIndentMm??0)+inset*25.4/1440;
  }
}

/** Refit natural two-line word boundaries in the proven first-page
 * sidebar track. The dated rail retains its original exact row pitch. */
export function projectIndependentSidebarWrap(part:DocumentPart, flow:NonNullable<InteriorTextMetrics["cvPageFlow"]>) {
  if (part.id!=="cv" || part.layout.mode!=="sidebar" || part.layout.side!=="left" ||
    flow.pages!==1 || flow.freeReference || !flow.independentSidebarWrap) return;
  const lane=firstSidebarMainLane(part);
  if (!lane) return;
  const scope=walkBlocks(lane.blocks).find(b=>b.id==="cv.section.erfahrung");
  if (scope?.kind!=="section" || scope.width!=="full" || scope.contentIndentMm) return;
  for (const rail of walkBlocks(scope.blocks)) {
    if (rail.kind!=="table" || !rail.id.endsWith(".dateRail") || rail.position ||
        rail.rows.length!==1 || rail.rows[0].minimumHeightMm || rail.rows[0].cells.length!==2 ||
        rail.rows[0].cellRowSpans || rail.rows[0].spanContactColumns) continue;
    const body=rail.rows[0].cells[1], p=body.at(-1);
    const pitch = p?.kind === "paragraph" ? Math.round((p.exactLineHeightPt ?? 0) * 20) : 0;
    const roomyFallback = import.meta.env.VITE_CV_FLOW_LEFT_WIDE_FALLBACK_WRAP_LAB === "1" && pitch === 286;
    if (body.length!==3 || p?.kind!=="paragraph" || !p.id.endsWith(".description") ||
        p.align!=="left" || p.list || p.flowSurface || p.runs.length!==1 || p.fieldControls ||
        p.controlPlacement || (p.rightIndentMm??0)>1.3 ||
        (pitch !== 263 && !roomyFallback)) continue;
    const proof=flow.independentSidebarWrap[p.id], run=p.runs[0], s=run.style;
    if (!proof || proof.text!==run.text.trim() || proof.lines.length!==2 || proof.wordsPerLine.length!==2 ||
        s.bold || s.italic || s.allCaps || s.baselineLiftHalfPt || Math.abs(s.trackingPt??0)>.05 ||
        !/^(Arial|Trebuchet MS)$/.test(s.font) || Math.round(s.sizePt*2)!==21) continue;
    const oldScale=s.horizontalScalePct??100, oldSpacing=s.trackingPt??0;
    if (oldScale<96 || oldScale>101) continue;
    const laneMm=availablePracticeTrack(part,rail,p,lane.laneMm);
    const capacity=(laneMm??0)*72/25.4;
    if (capacity<215 || capacity>281) continue;
    const words=proof.text.split(" ");
    const original=([0,1] as const).map((face)=>{
      const measure=(text:string)=>{
        const width=cvPinnedRegularWordAdvance(text)?.[face].full;
        return width===undefined ? Infinity : width * 10.5 * oldScale/100 +(text.length-1)*oldSpacing;
      };
      let n=0;
      for (;n<words.length;n++) if(measure(words.slice(0,n+1).join(" "))>capacity)break;
      if (n===0 || n===words.length || measure(words.slice(n).join(" "))>capacity-1)return;
      return n;
    });
    if (original.some(x=>x===undefined) || original.every(x=>x===proof.wordsPerLine[0])) continue;
    if (roomyFallback && (capacity < 265 || capacity > 281 || oldScale !== 100 || oldSpacing ||
        original[0] !== proof.wordsPerLine[0] || (original[1] ?? Infinity) >= proof.wordsPerLine[0])) continue;
    const plan=planCvNaturalWrap({nativeFontSizePt:10.5,nativeLanePt:capacity,
      sourceLanePt:proof.sourceLanePt,lines:proof.lines});
    if(!plan || plan.rightInsetTwips>(roomyFallback?80:220) || (roomyFallback && plan.horizontalScalePct>94) ||
      (plan.horizontalScalePct===oldScale && plan.trackingTwips===oldSpacing*20 && !plan.rightInsetTwips))continue;
    run.style={...s,horizontalScalePct:plan.horizontalScalePct,trackingPt:plan.trackingTwips/20};
    if(plan.rightInsetTwips)p.rightIndentMm=(p.rightIndentMm??0)+plan.rightInsetTwips*25.4/1440;
  }
}

/** Recover a proven four-line first-page break interval in both native
 * faces. This is local pitch, not a new default font or a frozen paragraph. */
export function fitMeasuredContinuationProseInk(
  part: DocumentPart,
  flow: NonNullable<InteriorTextMetrics["cvPageFlow"]>,
) {
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.pages !== 2 ||
    flow.freeReference || !flow.multilinePractice || Object.keys(flow.multilinePractice).length < 3)
    return;
  const seam = part.blocks.findIndex((b) => b.kind === "page-break" && b.pageBreakBefore);
  if (seam < 4) return;
  const practice = part.blocks.slice(0,seam).find((b)=>b.id==="cv.section.erfahrung");
  if (practice?.kind!=="section" || practice.width!=="full") return;
  const candidates: Paragraph[] = [];
  for (const rail of walkBlocks(practice.blocks)) {
    if (rail.kind!=="table" || rail.position || rail.rows.length!==1 ||
      !rail.id.endsWith(".dateRail") || rail.rows[0].cells.length!==2 ||
      rail.rows[0].minimumHeightMm || rail.rows[0].cellRowSpans || rail.rows[0].spanContactColumns)
      continue;
    const lane=rail.rows[0].cells[1], p=lane.at(-1);
    if (lane.length!==3 || p?.kind!=="paragraph" || !p.id.endsWith(".description") ||
      p.align!=="left" || p.rightIndentMm || p.list || p.flowSurface || p.runs.length!==1 ||
      Math.abs((p.exactLineHeightPt??0)-13.15)>0.08) continue;
    const probe=flow.multilinePractice[p.id], s=p.runs[0].style, lines=probe?.fittedLines;
    if (!probe || probe.lines!==4 || !lines || lines.length!==4 ||
      probe.text!==p.runs[0].text.trim() || s.bold || s.italic || s.allCaps || s.trackingPt ||
      s.horizontalScalePct || Math.round(s.sizePt*2)!==21)
      continue;
    const width=availablePracticeTrack(part,rail,p);
    const w=(width??0)*72/25.4;
    if (!Number.isFinite(probe.widthPt) || w<385 || w>408 ||
      Math.abs(w-probe.widthPt)>3 || !Number.isFinite(probe.longestLinePerPt) ||
      probe.longestLinePerPt*10.5 < w+25) continue;
    const adjust=(line:{count:number;faceWidths:number[]}) =>
      line.faceWidths.length===2 && Number.isSafeInteger(line.count) && line.count>=12 && line.count<=140 &&
      line.faceWidths.every((v)=>Number.isFinite(v) && v>0)
        ? line.faceWidths.map((v)=>10.5*v*0.9-(line.count-1)*0.1)
        : undefined;
    const lineBounds=lines.map(adjust);
    const joins=lines.slice(0,-1).map((line)=>line.withNext?adjust(line.withNext):undefined);
    if (lineBounds.some(x=>!x) || joins.some(x=>!x)) continue;
    const safeMin=Math.max(...lineBounds.flatMap(v=>v!));
    const safeMax=Math.min(...joins.flatMap(v=>v!));
    if (safeMin+1.2>w || safeMax-1.2<w) continue;
    candidates.push(p);
  }
  if (candidates.length!==1) return;
  const run=candidates[0].runs[0];
  run.style={...run.style,horizontalScalePct:90,trackingPt:-0.1};
}

/** Prefer taller native ink in a compact, single-line Brief practice row
 * without widening the text track or changing the paragraph's line pitch. */
export function projectCompactBriefReadingInk(
  part: DocumentPart,
  flow: NonNullable<InteriorTextMetrics["cvPageFlow"]>,
) {
  if(part.id!=="cv" || part.layout.mode!=="classic" || flow.pages!==1 || flow.freeReference ||
      !flow.briefMasonryInk?.length || !flow.singleLineProseInk || !flow.measuredBaselines) return;
  const section=part.blocks.find(b=>b.id==="cv.section.erfahrung");
  if(section?.kind!=="section" || section.width!=="full")return;
  const edits: {run:Paragraph["runs"][number]; size:number; scale:number; tracking:number}[]=[];
  for(const rail of walkBlocks(section.blocks)){
    if(rail.kind!=="table" || rail.position || !rail.id.endsWith(".dateRail") || rail.rows.length!==1 ||
        rail.rows[0].minimumHeightMm || rail.rows[0].cellRowSpans || rail.rows[0].spanContactColumns ||
        rail.rows[0].cells.length!==2)continue;
    const body=rail.rows[0].cells[1],p=body.at(-1);
    if(body.length!==3 || p?.kind!=="paragraph" || !p.id.endsWith(".description") || p.align!=="left" ||
        p.list || p.flowSurface || p.runs.length!==1 || !p.exactLineHeightPt ||
        Math.round(p.exactLineHeightPt*20)<268 || Math.round(p.exactLineHeightPt*20)>285)continue;
    const run=p.runs[0],s=run.style,t=run.text.trim(),proof=flow.singleLineProseInk[p.id];
    const visible=flow.measuredBaselines.find(f=>f.id===p.id);
    const width=availablePracticeTrack(part,rail,p);
    const cap=(width??0)*72/25.4;
    if(cap<380 || cap>400 || !proof || proof.text.trim()!==t || !visible ||
        visible.lines!==1 || visible.text.trim()!==t || (visible.sizePt??0)<10.8 ||
        s.bold || s.italic || s.allCaps || s.baselineLiftHalfPt || /[\r\n\t]/.test(t))continue;
    const base=Math.round(s.sizePt*2);
    if(base<19 || base>21)continue;
    const next=base+(base===21?1:2), size=next/2;
    const scale=Math.max(90,Math.round((s.horizontalScalePct??100)*base/next));
    const tracking=(Math.round((s.trackingPt??0)*20)-1)/20;
    const adv=cvPinnedRegularWordAdvance(t);
    if(!adv || p.exactLineHeightPt<size+2 || adv.some(w=>w.full*size*scale/100+
        (Array.from(t).length-1)*tracking>cap-4))continue;
    edits.push({run,size,scale,tracking});
  }
  if(edits.length<7)return;
  for(const {run,size,scale,tracking} of edits)
    run.style={...run.style,sizePt:size,horizontalScalePct:scale,trackingPt:tracking,baselineLiftHalfPt:1};
}

/** Align optical ink inside an existing, editable four-line Modern row.
 * A Word run offset does not alter paragraph leading or row pagination. */
export function projectDenseContinuationPracticeOpticalLead(
  part: DocumentPart,
  flow: NonNullable<InteriorTextMetrics["cvPageFlow"]>,
) {
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.pages !== 2 ||
      flow.freeReference || !flow.naturalWrapPractice || !flow.measuredBaselinesByPage) return;
  const seam=part.blocks.findIndex(b=>b.kind==="page-break" && b.pageBreakBefore);
  if(seam<4)return;
  const candidates=([0,1] as const).map(page=>{
    const blocks=page===0?part.blocks.slice(0,seam):part.blocks.slice(seam+1);
    const section=blocks.find(b=>b.id===(page===0?"cv.section.erfahrung":"cv.section.erfahrung.continuation.2"));
    if(section?.kind!=="section" || section.width!=="full")return [];
    return [...walkBlocks(section.blocks)].flatMap(rail=>{
      if(rail.kind!=="table" || rail.position || rail.rows.length!==1 ||
          !rail.id.endsWith(".dateRail") || rail.rows[0].minimumHeightMm ||
          rail.rows[0].cellRowSpans || rail.rows[0].spanContactColumns || rail.rows[0].cells.length!==2)
        return [];
      const body=rail.rows[0].cells[1],p=body.at(-1);
      if(body.length!==3 || p?.kind!=="paragraph" || !p.id.endsWith(".description") ||
          p.align!=="left" || p.list || p.flowSurface || p.runs.length!==1 ||
          Math.round((p.exactLineHeightPt??0)*20)!==263)return [];
      const run=p.runs[0],s=run.style,t=run.text.trim(),proof=flow.naturalWrapPractice?.[p.id];
      const visible=flow.measuredBaselinesByPage?.[page]?.find(m=>m.id===p.id);
      if(s.bold || s.italic || s.allCaps || s.baselineLiftHalfPt || Math.round(s.sizePt*2)!==21 ||
          ![90,91].includes(s.horizontalScalePct??0) || !proof ||
          proof.text!==t || proof.lines.length!==4 ||
          !visible || visible.text.trim()!==t || visible.lines!==4 ||
          (visible.sizePt??0)<11 || (visible.sizePt??0)>13)return [];
      return [run];
    });
  });
  if(candidates[0].length!==3 || candidates[1].length!==1 ||
      candidates[0][0].style.horizontalScalePct!==91 ||
      candidates[1][0].style.horizontalScalePct!==90 ||
      candidates[0][0].style.trackingPt || candidates[1][0].style.trackingPt)return;
  candidates[0][0].style={...candidates[0][0].style,baselineLiftHalfPt:1};
  candidates[1][0].style={...candidates[1][0].style,baselineLiftHalfPt:2};
}

/** The generic body-sized masthead may not own enough native size. Keep
 * its proven exact line and restore a face-safe size only for a real
 * one-line heading measured on the authored sheet. */
export function projectMeasuredCvMastheadName(
  part: DocumentPart, proof: { text: string; sizePt: number; widthPt: number } | undefined,
) {
  if (!proof || part.id !== "cv" || part.layout.mode !== "classic" ||
      ![proof.sizePt, proof.widthPt].every(Number.isFinite) ||
      proof.sizePt < 28 || proof.sizePt > 38 || proof.widthPt < 95) return;
  const name = part.blocks.find((item) => item.id === "cv.person.name");
  if (name?.kind !== "paragraph" || name.role !== "heading" || name.align !== "left" ||
      name.runs.length < 1 || name.runs.length > 3 ||
      name.runs.map((r) => r.text).join("").normalize("NFC") !== proof.text.normalize("NFC") ||
      name.list || name.flowSurface || !name.exactLineHeightPt || name.exactLineHeightPt < 29 ||
      name.runs.some((r) => !r.style.bold || r.style.italic || r.style.trackingPt ||
        r.style.horizontalScalePct || r.style.baselineLiftHalfPt || r.style.sizePt < 10 ||
        r.style.sizePt > 16 || r.style.sizePt > proof.sizePt / 2)) return;
  const widthPt = (part.page.widthMm - part.page.margins.left - part.page.margins.right -
    (name.indentMm ?? 0) - (name.rightIndentMm ?? 0)) * 72 / 25.4;
  const size = Math.round(Math.min(proof.sizePt * 0.8, name.exactLineHeightPt - 4) * 2) / 2;
  if (size < 23 || size > 30 || proof.widthPt * 1.3 > widthPt * 0.8) return;
  for (const run of name.runs) run.style = { ...run.style, sizePt: size };
}

export type CvDenseClassicName = { text: string; sizePt: number; advancePerPt: number };

/** Restore a modest amount of the authored name's size inside its existing
 * exact Word line. No page or contact-row geometry needs to move. */
export function projectDenseClassicName(part: DocumentPart, proof: CvDenseClassicName | undefined) {
  if (!proof || part.id !== "cv" || part.layout.mode !== "classic" ||
    ![proof.sizePt, proof.advancePerPt].every(Number.isFinite) ||
    proof.sizePt < 28 || proof.sizePt > 34 || proof.advancePerPt <= 0) return;
  const name = part.blocks.find((b) => b.id === "cv.person.name");
  if (name?.kind !== "paragraph" || name.role !== "heading" || name.align !== "left" ||
    name.list || name.flowSurface || !name.exactLineHeightPt || name.exactLineHeightPt < 29 ||
    name.exactLineHeightPt > 34 || name.runs.length !== 3 ||
    name.runs.map((r) => r.text).join("").trim().normalize("NFC") !== proof.text.normalize("NFC"))
    return;
  const size = Math.round(name.runs[0].style.sizePt * 2) / 2;
  if (size < 21 || size > 24.5 || size / proof.sizePt > 0.79 ||
    name.runs.some(({ style }) => !style.bold || style.italic || style.trackingPt ||
      style.horizontalScalePct || style.baselineLiftHalfPt ||
      Math.abs(style.sizePt - size) > 0.25)) return;
  const next = size + 3.5;
  const width = (part.page.widthMm - part.page.margins.left - part.page.margins.right -
    (name.indentMm ?? 0) - (name.rightIndentMm ?? 0)) * 72 / 25.4;
  // Check all editable glyphs against both measurement faces and reserve
  // enough ascent/descent for a real exact-height Word line.
  if (next > proof.sizePt - 0.6 || next > name.exactLineHeightPt - 3.5 ||
    next * proof.advancePerPt + 10 > width * 0.67) return;
  for (const run of name.runs) run.style = { ...run.style, sizePt: next };
}

export type CvDatedValueTrack = {
  date: string;
  offsetPt: number;
  fields: { id: string; text: string }[];
};

/** Project a shared authored date/content track without reducing the native
 * date cell (important for full German month names). Transfer exactly the
 * same twips to the trailing indent, so the paragraph cannot gain or lose
 * an available line width, even if native Word already scales its glyphs. */
export function projectDatedValueTracks(
  part: DocumentPart,
  proof: Record<string, CvDatedValueTrack> | undefined,
) {
  if (!proof || part.id !== "cv" || part.layout.mode !== "classic") return;
  const pageMm = part.page.widthMm - part.page.margins.left - part.page.margins.right;
  const same = (x: string, y: string) => x.trim().normalize("NFC") === y.trim().normalize("NFC");
  const candidates: { value: Paragraph; indentTwips: number; trailingTwips: number; oldOffsetPt: number; sourceOffsetPt: number }[] = [];
  for (const section of part.blocks) {
    if (section.kind !== "section" || section.width !== "full" ||
      section.startPage !== 1 || section.contentIndentMm) continue;
    for (const row of walkBlocks(section.blocks)) {
      if (row.kind !== "table" || row.position || row.indentMm ||
        !row.id.endsWith(".dateRail") || !row.columnWidthsMm || row.widths.length !== 2 ||
        row.rows.length !== 1 || row.rows[0].cells.length !== 2 ||
        row.rows[0].cellDecorations || row.rows[0].cellRowSpans ||
        row.rows[0].spanContactColumns || row.decoration?.paddingXMm) continue;
      const p = proof[row.id.slice(0, -".dateRail".length)];
      if (!p || p.fields.length < 2 || !Number.isFinite(p.offsetPt) ||
        p.offsetPt < 75 || p.offsetPt > 89) continue;
      const date = row.rows[0].cells[0].length === 1 ? row.rows[0].cells[0][0] : undefined;
      const values = row.rows[0].cells[1];
      if (date?.kind !== "paragraph" || date.indentMm || date.runs.length !== 1 ||
        !same(p.date, date.runs[0].text) || values.length !== p.fields.length) continue;
      const widthMm = row.widthMm ?? pageMm;
      if (widthMm < 155 || widthMm > pageMm + 0.05) continue;
      const [dateMm, valueMm] = tableColumnWidths(row, widthMm);
      if (!Number.isFinite(dateMm) || !Number.isFinite(valueMm) || dateMm < 24 || dateMm > 31) continue;
      const fitted: typeof candidates = [];
      for (const [index, v] of values.entries()) {
        const measured = p.fields[index];
        if (v.kind !== "paragraph" || !v.indentMm || v.indentMm < 2.5 ||
          v.indentMm > 5.25 || v.align !== "left" || v.rightIndentMm || v.flowSurface ||
          v.list || v.runs.length !== 1 || v.id !== measured.id ||
          !same(v.runs[0].text, measured.text)) break;
        const existing = (dateMm + v.indentMm) * 72 / 25.4;
        const gap = existing - p.offsetPt;
        const size = Math.round(v.runs[0].style.sizePt * 2) / 2;
        const oldIndent = Math.round(v.indentMm * 1440 / 25.4);
        if (gap < 7.8 || gap > 10.6 || size < 8.5 || size > 12 || valueMm - v.indentMm < 110)
          break;
        const target = Math.max(0, Math.round((p.offsetPt - dateMm * 72 / 25.4) * 20));
        if (oldIndent - target < 100 || dateMm * 72 / 25.4 + target / 20 > p.offsetPt + 1.25)
          break;
        fitted.push({ value: v, indentTwips: target, trailingTwips: oldIndent - target,
          oldOffsetPt: existing, sourceOffsetPt: p.offsetPt });
      }
      if (fitted.length === values.length) candidates.push(...fitted);
    }
  }
  if (candidates.length < 12 ||
    Math.max(...candidates.map((x) => x.sourceOffsetPt)) -
      Math.min(...candidates.map((x) => x.sourceOffsetPt)) > 0.6 ||
    Math.max(...candidates.map((x) => x.oldOffsetPt)) -
      Math.min(...candidates.map((x) => x.oldOffsetPt)) > 0.6) return;
  for (const { value, indentTwips, trailingTwips } of candidates) {
    value.indentMm = indentTwips ? indentTwips * 25.4 / 1440 : undefined;
    value.rightIndentMm = trailingTwips * 25.4 / 1440;
  }
}

export type CvSingleLineTitleTrack = {
  sourceSizePt?: number;
  text: string;
  originToLastPt: number;
  faces: { prefixPerPt: number; fullPerPt: number }[];
};

function firstSidebarMainLane(part: DocumentPart) {
  if (part.layout.mode !== "sidebar") return;
  let blocks: DocumentPart["blocks"], laneMm: number;
    const table = part.blocks.find((x) => x.id === "cv.sidebar");
    if (table?.kind !== "table" || table.position || table.rows.length !== 1 ||
      table.rows[0].cells.length !== 3 || table.rows[0].cellRowSpans ||
      table.rows[0].spanContactColumns) return;
    const index = part.layout.side === "left" ? 2 : 0;
    const width = part.page.widthMm - part.page.margins.left - part.page.margins.right;
    const slab = table.rows[0].cellDecorations?.[index];
    if (!slab) return;
    const padding = table.decoration?.paddingXMm ?? 2;
    laneMm = tableColumnWidths(table, table.widthMm ?? width)[index] -
      (slab.paddingLeftMm ?? slab.paddingXMm ?? padding) -
      (slab.paddingRightMm ?? slab.paddingXMm ?? padding);
    blocks = table.rows[0].cells[index];
    const main = blocks.length === 1 ? blocks[0] : undefined;
    if (main?.kind === "table") {
      if (main.id !== "cv.sidebar.main-story" || main.position || main.rows.length !== 1 ||
        main.rows[0].cells.length !== 1 || main.rows[0].cellRowSpans ||
        main.rows[0].spanContactColumns) return;
      const edge = main.rows[0].cellDecorations?.[0];
      const pad = main.decoration?.paddingXMm ?? 2;
      laneMm = (main.widthMm ?? laneMm - (main.indentMm ?? 0)) -
        (edge?.paddingLeftMm ?? edge?.paddingXMm ?? pad) -
        (edge?.paddingRightMm ?? edge?.paddingXMm ?? pad);
      blocks = main.rows[0].cells[0];
    }
    if (laneMm < 92 || laneMm > 168) return;
  return { blocks, laneMm };
}

/** Correct a measured horizontal overshoot in ordinary editable dated
 * titles. The adjustment is bidirectional only when both font stacks
 * predict the same direction and the useful Word width leaves its full
 * editing reserve. Font, paragraph pitch and indent are unchanged. */
export function projectSingleLineTitleTracks(
  part: DocumentPart,
  proof: Record<string, CvSingleLineTitleTrack> | undefined,
  allowSidebar = false,
) {
  if (!proof || part.id !== "cv") return;
  let blocks = part.blocks, laneMm: number | undefined;
  if (part.layout.mode === "sidebar") {
    if (!allowSidebar) return;
    const lane = firstSidebarMainLane(part);
    if (!lane) return;
    ({ blocks, laneMm } = lane);
  } else if (part.layout.mode !== "classic") return;
  for (const section of blocks) {
    if (section.kind !== "section" || section.width !== "full" ||
      !/^cv\.section\.(schule|erfahrung)(?:$|\.)/.test(section.id) ||
      (laneMm !== undefined && section.contentIndentMm)) continue;
    for (const rail of walkBlocks(section.blocks)) {
      if (rail.kind !== "table" || rail.position || rail.rows.length !== 1 ||
        !rail.id.endsWith(".dateRail") || rail.rows[0].cells.length !== 2 ||
        rail.rows[0].cellRowSpans || rail.rows[0].spanContactColumns) continue;
      const title = rail.rows[0].cells[1].find((p): p is Paragraph =>
        p.kind === "paragraph" && p.id === rail.id.slice(0, -".dateRail".length) + ".title");
      if (!title || title.align !== "left" || title.list || title.flowSurface ||
        !title.exactLineHeightPt || title.runs.length !== 1) continue;
      const run = title.runs[0], style = run.style, m = proof[title.id];
      if (!m || m.text !== run.text.trim() || !style.bold || style.italic ||
        style.trackingPt || style.horizontalScalePct || style.allCaps ||
        !/^(Arial|Trebuchet MS)$/i.test(style.font) || m.faces.length !== 2) continue;
      const size = Math.round(style.sizePt * 2) / 2;
      if (size < 9 || size > 15 || title.exactLineHeightPt < size + 0.5) continue;
      const fits = m.faces.map(({ prefixPerPt, fullPerPt }) => ({
        prefix: prefixPerPt * size, full: fullPerPt * size,
      }));
      const source = m.originToLastPt;
      const track = availablePracticeTrack(part, rail, title, laneMm);
      const nativePt = (track ?? 0) * 72 / 25.4;
      if (source < 30 || !Number.isFinite(source) || nativePt < 100 ||
        fits.some((f) => ![f.prefix, f.full].every(Number.isFinite) ||
          f.prefix < 25 || f.full < f.prefix || f.full > nativePt - 16)) continue;
      const measuredRatios = fits.map((f) => source / f.prefix);
      if (!measuredRatios.every((r) => r >= 1.04) &&
          !measuredRatios.every((r) => r <= 0.96)) continue;
      // Use the least correction indicated by either font. The available
      // width proof does not rely on the edited width of any sibling field.
      const target = measuredRatios[0] > 1 ? Math.min(...measuredRatios) : Math.max(...measuredRatios);
      if (target < 0.73 || target > 1.36) continue;
      const pct = Math.max(90, Math.min(110, Math.round(100 * (0.15 + 0.85 * target))));
      if (Math.abs(pct - 100) < 4 ||
          fits.some((f) => f.full * pct / 100 > nativePt - 16)) continue;
      run.style = { ...style, horizontalScalePct: pct };
    }
  }
}

/** Restore the visible weight of single-line native dated titles in an
 * already reserved row. Re-use the measured authored advance and preserve
 * the actual width budget in both pinned font faces. */
export function restoreReservedDatedTitleSize(
  part: DocumentPart,
  proof: Record<string, CvSingleLineTitleTrack> | undefined,
  masonryOpening?: ReadonlySet<string>,
) {
  if (!proof || part.id !== "cv" || part.layout.mode !== "classic") return;
  const captured = proof;
  const fullWidth = part.page.widthMm - part.page.margins.left - part.page.margins.right;
  function handle(blocks: readonly DocumentPart["blocks"][number][], laneMm:number) {
    for (const section of blocks) {
      if (section.kind === "group") {
        handle(section.blocks,laneMm);
        continue;
      }
      if (section.kind === "table" && section.id.startsWith("cv.reading-columns:") &&
        !section.position && section.rows.length === 1 && !section.rows[0].cellRowSpans &&
        !section.rows[0].spanContactColumns) {
        const widths = tableColumnWidths(section, section.widthMm ?? laneMm);
        for (const [index, cell] of section.rows[0].cells.entries()) {
          const dec = section.rows[0].cellDecorations?.[index];
          const padding = section.decoration?.paddingXMm ?? 2;
          const space = widths[index] - (dec?.paddingLeftMm ?? dec?.paddingXMm ?? padding) -
            (dec?.paddingRightMm ?? dec?.paddingXMm ?? padding);
          if (space >= 66) handle(cell,space);
        }
        continue;
      }
      if (section.kind !== "section" || section.contentIndentMm ||
        !/^cv\.section\.(schule|erfahrung)(?:$|\.)/.test(section.id)) continue;
      for (const rail of walkBlocks(section.blocks)) {
        if (rail.kind !== "table" || rail.position || rail.rows.length !== 1 ||
          !rail.id.endsWith(".dateRail") || rail.rows[0].cells.length !== 2 ||
          rail.rows[0].cellRowSpans || rail.rows[0].spanContactColumns) continue;
        const title = rail.rows[0].cells[1].find((p):p is Paragraph=>
          p.kind === "paragraph" && p.id === rail.id.slice(0,-".dateRail".length)+".title");
        if (!title || (masonryOpening && !masonryOpening.has(title.id)) || title.align !== "left" || title.list || title.flowSurface ||
          title.fieldControls || title.controlPlacement || !title.exactLineHeightPt ||
          title.runs.length !== 1) continue;
        const run = title.runs[0], style = run.style, m = captured[title.id];
        if (!m || m.text !== run.text.trim() || !style.bold || style.italic ||
          style.allCaps || style.baselineLiftHalfPt || Math.abs(style.trackingPt ?? 0) > .15 ||
          !/^(Arial|Trebuchet MS)$/.test(style.font) || /[\t\r\n]/.test(run.text)) continue;
        const size = Math.round(style.sizePt*2)/2;
        const where = m.sourceSizePt;
        const source = m.originToLastPt;
        if (where === undefined || !Number.isFinite(where) || !Number.isFinite(source) ||
          source < 45 || source > 220 || size < 9.5 || size > 12 ||
          where - size < 1.25 || title.exactLineHeightPt - size < (masonryOpening ? 2.4 : 2.8)) continue;
        const usefulPt = (availablePracticeTrack(part,rail,title,laneMm) ?? 0) * 72 / 25.4;
        const measured = cvPinnedBoldWordAdvance(run.text);
        if (!measured || usefulPt < 138) continue;
        const [primary, fallback] = measured;
        const next = size + (masonryOpening ? .5 : 1);
        const scale = Math.round(source / ((primary.prefix * .7 + fallback.prefix * .3) * next) * 100);
        if (scale < 87 || scale > 116) continue;
        const pct = Math.max(90,Math.min(113,scale));
        if (Math.max(primary.full,fallback.full) * next * pct/100 > usefulPt-23) continue;
        run.style = {...style,sizePt:next,horizontalScalePct:pct,...(masonryOpening ? { baselineLiftHalfPt: 1 } : {})};
      }
    }
  }
  handle(part.blocks,fullWidth);
}

/** Reduce measured horizontal ink only for native regular descriptions
 * that already have room for their existing line in both renderers. */
export function projectSingleLineProseInk(
  part: DocumentPart,
  proof: Record<string, { text: string; originToLastPt: number }> | undefined,
) {
  if (!proof || part.id !== "cv") return;
  const lane = part.layout.mode === "sidebar" ? firstSidebarMainLane(part) : undefined;
  if (part.layout.mode !== "classic" && !lane) return;
  const changes: { body: Paragraph; pct: number }[] = [];
  for (const b of lane?.blocks ?? part.blocks) {
    if (b.kind !== "section" || b.width !== "full" || b.contentIndentMm ||
        !/^cv\.section\.(schule|erfahrung)(?:$|\.)/.test(b.id)) continue;
    for (const rail of walkBlocks(b.blocks)) {
      if (rail.kind !== "table" || rail.position || rail.rows.length !== 1 ||
          !rail.id.endsWith(".dateRail") || rail.rows[0].cells.length !== 2 ||
          rail.rows[0].cellRowSpans || rail.rows[0].spanContactColumns) continue;
      const body = rail.rows[0].cells[1].at(-1);
      if (body?.kind !== "paragraph" || !body.id.endsWith(".description") ||
          body.align !== "left" || body.list || body.flowSurface || body.runs.length !== 1) continue;
      const p = proof[body.id], run = body.runs[0], style = run.style;
      if (!p || p.text !== run.text || !Number.isFinite(p.originToLastPt) ||
          style.bold || style.italic || style.allCaps || style.trackingPt ||
          style.horizontalScalePct !== undefined || /[\r\n\t]/.test(run.text)) continue;
      const advances = cvRegularNativeAdvance(p.text);
      const laneWidth = availablePracticeTrack(part, rail, body, lane?.laneMm);
      const trackPt = (laneWidth ?? 0) * 72 / 25.4;
      const sizePt = Math.round(style.sizePt * 2) / 2;
      if (!advances || sizePt < 8 || sizePt > 13 || trackPt < 125 ||
          advances.some((a) => a.full * sizePt > trackPt - 6)) continue;
      const ratios = advances.map((a) => p.originToLastPt / (a.prefix * sizePt));
      const lower = Math.min(...ratios), upper = Math.max(...ratios);
      if (lower < 0.85 || upper > 0.955) continue;
      const pct = Math.max(91, Math.round((0.15 + 0.85 * upper) * 100));
      if (pct <= 97) changes.push({ body, pct });
    }
  }
  if (changes.length < 2) return;
  for (const { body, pct } of changes) {
    const run = body.runs[0];
    run.style = { ...run.style, horizontalScalePct: pct };
  }
}

/** A reserved single-line paragraph can be much narrower in native Word
 * than its authored line after an earlier compact-flow safety fit. Restore
 * only the part of the advance supported in both pinned font faces. Leave
 * short compact rails and every wrapping or complex-layout row unchanged. */
export function restoreReservedSingleLineProse(
  part: DocumentPart,
  proof: Record<string, {text:string; originToLastPt:number}> | undefined,
  fitExpandedSchool = false,
) {
  if (part.id !== "cv" || part.layout.mode !== "classic" || !proof) return;
  for (const section of part.blocks) {
    if (section.kind !== "section" || section.width !== "full" || section.contentIndentMm) continue;
    const school = fitExpandedSchool && /^cv\.section\.schule(?:$|\.)/.test(section.id);
    if (!school && !/^cv\.section\.erfahrung(?:$|\.)/.test(section.id)) continue;
    for (const rail of walkBlocks(section.blocks)) {
      if (rail.kind !== "table" || rail.position || rail.rows.length !== 1 ||
        !rail.id.endsWith(".dateRail") || rail.rows[0].cells.length !== 2 || rail.indentMm ||
        rail.rows[0].cellRowSpans || rail.rows[0].spanContactColumns ||
        rail.rows[0].cellDecorations || !rail.columnWidthsMm?.[0] || rail.columnWidthsMm[0] < 23) continue;
      const p = rail.rows[0].cells[1].at(-1);
      if (p?.kind !== "paragraph" || !p.id.endsWith(".description") ||
        p.align !== "left" || p.list || p.flowSurface || p.runs.length !== 1 ||
        !p.exactLineHeightPt || p.exactLineHeightPt < 13 || p.exactLineHeightPt > 15 ||
        p.fieldControls || p.controlPlacement || p.rightIndentMm) continue;
      const m = proof[p.id], run = p.runs[0], s = run.style;
      if (!m || m.text !== run.text || !Number.isFinite(m.originToLastPt) || m.originToLastPt < (school ? 130 : 285) ||
        s.bold || s.italic || s.allCaps || s.baselineLiftHalfPt || s.trackingPt || /[\r\n\t]/.test(run.text) ||
        !/^(Arial|Trebuchet MS)$/.test(s.font)) continue;
      const advance = cvRegularNativeAdvance(run.text);
      const trackMm = availablePracticeTrack(part, rail, p);
      const trackPt = (trackMm ?? 0) * 72 / 25.4;
      const size = Math.round(s.sizePt * 2) / 2;
      const pct = s.horizontalScalePct ?? 100;
      if (!advance || trackPt < 350 || size < 9 || size > 11) continue;
      if (school) {
        // Prior optical expansion sometimes overshoots the authored line in
        // both faces. Still leave the narrower face enough native advance.
        if (pct < 110 || pct > 117 || m.originToLastPt > 230 || !p.indentMm) continue;
        const shortest = Math.min(...advance.map(w => w.prefix)) * size;
        if (shortest * pct / 100 - m.originToLastPt < 5) continue;
        const target = Math.max(100, Math.ceil(m.originToLastPt / shortest * 100));
        if (pct - target < 3 ||
          advance.some(w => w.full * size * target / 100 > trackPt - 12)) continue;
        run.style = { ...s, horizontalScalePct: target };
        continue;
      }
      if (pct < 91 || pct > 100) continue;
      const oldWidest = Math.max(...advance.map(w => w.prefix * size * pct / 100));
      if (m.originToLastPt - oldWidest < 11) continue;
      const fullPerPt = Math.max(...advance.map(w => w.full));
      const prefixPerPt = Math.max(...advance.map(w => w.prefix));
      const target = Math.min(108, pct + 12, Math.floor(m.originToLastPt / (size * prefixPerPt) * 100));
      // Preserve room even in the wider face; never rely on width lost to clipping.
      if (target - pct < 4 || fullPerPt * size * target / 100 > trackPt - 12) continue;
      run.style = { ...s, horizontalScalePct: target };
    }
  }
}

/** Transfer already available spacing to the two authored body lines.
 * Every row and page keeps its exact original flow height. */
export function projectSidebarTwoLinePitch(
  part: DocumentPart,
  flow: NonNullable<InteriorTextMetrics["cvPageFlow"]>,
) {
  if (part.id !== "cv" || part.layout.mode !== "sidebar" || flow.pages !== 2 ||
      flow.freeReference || !flow.sidebarTwoLinePractice || !flow.measuredBaselinesByPage?.[0])
    return;
  const lane = firstSidebarMainLane(part);
  if (!lane) return;
  const authored = new Map(flow.measuredBaselinesByPage[0].map((f) => [f.id, f]));
  const changes: { body: Paragraph; location: Paragraph; title: Paragraph; pitch: number;
    locationAfter: number; titleAfter: number }[] = [];
  for (const section of lane.blocks) {
    if (section.kind !== "section" || section.id !== "cv.section.erfahrung" ||
        section.width !== "full" || section.contentIndentMm) continue;
    let ordinal = 0;
    for (const rail of walkBlocks(section.blocks)) {
      if (rail.kind !== "table" || rail.position || rail.rows.length !== 1 ||
          !rail.id.endsWith(".dateRail") || rail.rows[0].cells.length !== 2 ||
          rail.rows[0].cellRowSpans || rail.rows[0].spanContactColumns) continue;
      // Preserve the section's first arrival point, including its page header.
      if (ordinal++ === 0) continue;
      const stem = rail.id.slice(0, -".dateRail".length);
      const [title, location, body, ...extra] = rail.rows[0].cells[1];
      if (extra.length || title?.kind !== "paragraph" || location?.kind !== "paragraph" ||
          body?.kind !== "paragraph" || title.id !== stem + ".title" ||
          location.id !== stem + ".place" || body.id !== stem + ".description" ||
          [title, location, body].some((p) => p.list || p.flowSurface || p.beforeMm ||
            p.align !== "left" || p.runs.length !== 1 || !p.exactLineHeightPt)) continue;
      const first = authored.get(body.id), previous = authored.get(location.id);
      const proof = flow.sidebarTwoLinePractice[body.id];
      const run = body.runs[0];
      if (!first?.leadingPx || !first.sizePt || !first.sizePx || first.lines !== 2 ||
          !previous || previous.lines !== 1 || !proof?.nativeBoundaries ||
          proof.nativeBoundaries.length !== 2 || first.text.trim() !== run.text.trim() ||
          proof.text !== run.text.trim() || previous.text.trim() !== location.runs[0].text.trim() ||
          run.style.bold || run.style.italic || run.style.allCaps ||
          run.style.trackingPt || run.style.baselineLiftHalfPt) continue;
      const cssPitch = first.leadingPx * first.sizePt / first.sizePx;
      const cssLead = first.baselinePt - previous.baselinePt;
      const native = body.exactLineHeightPt!;
      const widthPt = (availablePracticeTrack(part, rail, body, lane.laneMm) ?? 0) * 72 / 25.4;
      const size = Math.round(run.style.sizePt * 2) / 2 * (run.style.horizontalScalePct ?? 100) / 100;
      const placeGap = twips(location.afterMm);
      const titleGap = twips(title.afterMm);
      if (![cssPitch, cssLead, widthPt, size].every(Number.isFinite) ||
          cssPitch < 14.3 || cssPitch > 15.2 || cssLead < 13.8 || cssLead > 14.8 ||
          native < 13 || native > 13.35 || placeGap < 35 || placeGap > 43 ||
          titleGap < 16 || titleGap > 26 || widthPt < 175 || widthPt > 405) continue;
      if (!proof.nativeBoundaries.every((f) => f.wholePerPt * size > widthPt + 1.5 &&
          f.options.some((span) => span.leftPerPt * size <= widthPt - 1.5 &&
            span.rightPerPt * size <= widthPt - 1.5))) continue;
      const increase = Math.min(Math.floor((placeGap + titleGap - 2) / 2),
        Math.round((cssPitch - native) * 20), 29);
      if (increase < 20) continue;
      const placeSpend = Math.min(placeGap, 2 * increase);
      changes.push({
        body, location, title, pitch: native + increase / 20,
        locationAfter: (placeGap - placeSpend) * 25.4 / 1440,
        titleAfter: (titleGap - (2 * increase - placeSpend)) * 25.4 / 1440,
      });
    }
  }
  if (changes.length < 4) return;
  for (const p of changes) {
    p.body.exactLineHeightPt = p.pitch;
    p.location.afterMm = p.locationAfter;
    p.title.afterMm = p.titleAfter;
  }
}

/** Match the authored break only when both native faces already fit exactly
 * two lines and share a provable width interval for the authored break. */
export function projectSidebarPracticeBreaks(
  part: DocumentPart,
  proof: Record<string, CvTwoLineReadingTrack> | undefined,
) {
  if (!proof || part.id !== "cv" || part.layout.mode !== "sidebar") return;
  const lane = firstSidebarMainLane(part);
  if (!lane) return;
  const changes: { body: Paragraph; inset?: number; advance?: number }[] = [];
  for (const section of lane.blocks) {
    if (section.kind !== "section" || section.id !== "cv.section.erfahrung" ||
      section.width !== "full" || section.contentIndentMm) continue;
    for (const rail of walkBlocks(section.blocks)) {
      if (rail.kind !== "table" || rail.position || rail.rows.length !== 1 ||
        !rail.id.endsWith(".dateRail") || rail.rows[0].cells.length !== 2 ||
        rail.rows[0].cellRowSpans || rail.rows[0].spanContactColumns) continue;
      const body = rail.rows[0].cells[1].at(-1);
      if (body?.kind !== "paragraph" || !body.id.endsWith(".description") ||
        body.runs.length !== 1 || body.rightIndentMm || body.align !== "left" ||
        body.list || body.flowSurface || !body.exactLineHeightPt) continue;
      const m = proof[body.id], run = body.runs[0];
      if (!m || !m.nativeBoundaries || m.nativeBoundaries.length !== 2 ||
        run.text.trim() !== m.text || run.style.bold || run.style.italic ||
        run.style.trackingPt || run.style.horizontalScalePct || run.style.allCaps ||
        run.style.baselineLiftHalfPt) continue;
      const nativeMm = availablePracticeTrack(part, rail, body, lane.laneMm);
      const track = (nativeMm ?? 0) * 72 / 25.4;
      const size = Math.round(run.style.sizePt * 2) / 2;
      if (track < 178 || track > 405 || Math.abs((nativeMm ?? 0) - m.widthMm) > 3 ||
        size < 9.5 || size > 12 || body.exactLineHeightPt < size + 0.65) continue;
      const stable = m.nativeBoundaries.every((f) =>
        Number.isFinite(f.wholePerPt) && f.wholePerPt * size > track + 1.5 &&
        f.options.some((o) => [o.leftPerPt, o.rightPerPt].every((w) =>
          Number.isFinite(w) && w > 0 && w * size <= track - 1.5)));
      if (!stable) continue;
      const min = m.longestAuthoredLinePerPt * size + 1.1;
      const max = m.firstLineWithNextWordPerPt * size - 1.1;
      if (![min,max].every(Number.isFinite) || min <= 0 || max - min < 1.8) continue;
      let wanted: number, inset: number | undefined, advance: number | undefined;
      if (max <= track - 2 && track - max <= 33) {
        wanted = max - Math.min(1.2, (max - min) / 4);
        inset = (track - wanted) * 25.4 / 72;
      } else if (min >= track + 2) {
        // The same Word cell remains exactly the same width. Leave the
        // font/leading alone while reducing only horizontal glyph advance.
        const pct = Math.round(100 * track / ((min + max) / 2));
        if (pct < 90 || pct >= 98) continue;
        wanted = (100 * track) / pct;
        if (wanted < min || wanted > max) continue;
        advance = pct;
      } else continue;
      if (m.nativeBoundaries.some((f) => f.wholePerPt * size <= wanted + 1.5)) continue;
      changes.push({ body, inset, advance });
    }
  }
  if (changes.length < 2) return;
  for (const {body, inset, advance} of changes) {
    if (inset !== undefined) body.rightIndentMm = inset;
    else if (advance !== undefined)
      body.runs[0].style = { ...body.runs[0].style, horizontalScalePct: advance };
  }
}

/** Fit regular one-line ink to a dense authored sheet using the existing
 * Word line box. Content, font family, and the horizontal cell stay native. */
export function projectDenseDatedRegularInk(
  part: DocumentPart,
  flow: NonNullable<InteriorTextMetrics["cvPageFlow"]>,
) {
  const proof=flow.measuredBaselines;
  if (part.id!=="cv" || part.layout.mode!=="classic" || flow.pages!==1 ||
      flow.freeReference || !proof?.length ||
      !part.blocks.some((b)=>b.kind==="group" &&
        b.id.startsWith("cv.reading-columns:") && b.id.endsWith(".flow")) ||
      walkBlocks(part.blocks).some((b)=>b.kind==="image" || b.kind==="page-break")) return;
  const authored=new Map(proof.map((f)=>[f.id,f]));
  if (authored.size!==proof.length) return;
  const practice=part.blocks.find((b)=>b.id==="cv.section.erfahrung");
  if (practice?.kind!=="section" || practice.width!=="full" ||
      practice.blocks.length<9 || practice.blocks.length>12 ||
      practice.blocks.some((entry)=>entry.kind!=="entry" ||
        authored.get(entry.id+".description")?.lines!==1 ||
        authored.get(entry.id+".title")?.lines!==1)) return;
  const patched: { row: Paragraph; nextSize: number; nextWidth: number }[]=[];
  for (const section of part.blocks) {
    if (section.kind!=="section" || section.width!=="full" ||
        section.contentIndentMm || !["cv.section.schule",practice.id].includes(section.id)) continue;
    for (const rail of walkBlocks(section.blocks)) {
      if (rail.kind!=="table" || !rail.id.endsWith(".dateRail") || rail.position ||
          rail.rows.length!==1 || rail.rows[0].cells.length!==2 ||
          rail.rows[0].cellRowSpans || rail.rows[0].spanContactColumns) continue;
      for (const [column,cell] of rail.rows[0].cells.entries()) for (const row of cell) {
        if (row.kind!=="paragraph" || !/\.(date|place|description)$/.test(row.id) ||
          row.runs.length!==1 || row.flowSurface || row.list || !row.exactLineHeightPt) continue;
        const run=row.runs[0], style=run.style, target=authored.get(row.id);
        const old=Math.round(style.sizePt*2)/2, scale=style.horizontalScalePct??100;
        if (old<9.25 || old>9.75 || !/^(Trebuchet MS|Arial)$/i.test(style.font) ||
            style.bold || style.italic || style.trackingPt || style.allCaps || style.baselineLiftHalfPt ||
            !target || target.lines!==1 || target.text!==run.text || !target.sizePt ||
            !target.toLastOriginPt || target.toLastOriginPt<33 ||
            target.sizePt-old<.6 || target.sizePt-old>2.1) continue;
        const fits=cvRegularNativeAdvance(run.text,10);
        const safeTrack=column===1 ? availablePracticeTrack(part,rail,row) :
          (rail.widthMm && rail.columnWidthsMm
            ? tableColumnWidths(rail,rail.widthMm)[0]-2*(rail.decoration?.paddingXMm??2)
              -(row.indentMm??0)-(row.rightIndentMm??0) : undefined);
        if (!fits || !safeTrack || safeTrack<14) continue;
        const nextSize=old+Math.min(1,Math.round((target.sizePt-old)*1.3)/2);
        if (nextSize<=old || row.exactLineHeightPt<nextSize+1.1) continue;
        const ratio=fits.map((x)=>target.toLastOriginPt!/(x.prefix*old*scale/100));
        if (Math.min(...ratio)<.83 || Math.max(...ratio)>1.17 ||
            Math.abs(ratio[0]-ratio[1])>.08) continue;
        const nextWidth=Math.round(scale*old/nextSize*(1+((ratio[0]+ratio[1])/2-1)*.65));
        if (nextWidth<90 || nextWidth>112 ||
            fits.some(x=>Math.max(x.full*nextSize*nextWidth,x.full*old*scale)/100>
              safeTrack*72/25.4-3)) continue;
        patched.push({row,nextSize,nextWidth});
      }
    }
  }
  if (patched.filter(({row})=>row.id.startsWith("cv.entry.erfahrung:")).length<8) return;
  for (const {row,nextSize,nextWidth} of patched) {
    const run=row.runs[0];
    run.style={...run.style,sizePt:nextSize,horizontalScalePct:nextWidth};
  }
}

/** Keep a native list's marker location and complete text width while
 * projecting the authored bullet text start onto its existing list track. */
export function projectMeasuredPlainListTracks(
  part: DocumentPart,
  flow: NonNullable<InteriorTextMetrics["cvPageFlow"]>,
) {
  const measured=flow.measuredBaselines;
  if (part.id!=="cv" || part.layout.mode!=="classic" || flow.pages!==1 ||
      flow.freeReference || !measured?.length) return;
  const targets=new Map(measured.map(x=>[x.id,x]));
  if (targets.size!==measured.length) return;
  for (const b of part.blocks) {
    if (b.kind!=="section" || !["cv.section.hobbys","cv.section.staerken"].includes(b.id) ||
        b.width!=="full" || b.startPage!==1 || b.contentIndentMm ||
        !b.heading || b.heading.indentMm || b.blocks.length<2 || b.blocks.length>8) continue;
    const h=targets.get(b.heading.id);
    if (!h || h.lines!==1 || h.xPt===undefined || !Number.isFinite(h.xPt)) continue;
    // A decorated heading can sit inside the page origin while its native
    // list still begins in the original track. Do not transfer this offset
    // without independent authored controls for the marker origin.
    const pageOrigin=Math.round(part.page.margins.left*1440/25.4)/20;
    if (Math.abs(h.xPt-pageOrigin)>.45) continue;
    const patched: { row:Paragraph; indent:number }[]=[];
    for (const row of b.blocks) {
      if (row.kind!=="paragraph" || !row.list || row.list==="number" ||
          !row.listGroupId || row.indentMm || row.listIndentMm || row.rightIndentMm ||
          row.flowSurface || row.align!=="left" || row.runs.length!==1) break;
      const p=targets.get(row.id);
      if (!p || p.lines!==1 || p.xPt===undefined || !Number.isFinite(p.xPt) ||
         p.text.trim().normalize("NFC")!==row.runs[0].text.trim().normalize("NFC")) break;
      const n=Math.round((p.xPt-h.xPt)*20);
      if (n<183 || n>225 || patched.some(q=>Math.abs(q.indent-n)>1)) break;
      patched.push({row,indent:n});
    }
    if (patched.length!==b.blocks.length) continue;
    for (const {row,indent} of patched) {
      row.listIndentMm=indent*25.4/1440;
      row.rightIndentMm=(240-indent)*25.4/1440;
    }
  }
}


/** Only use the shared plan when both modeled native defaults and the authored
 * row have the same line count. Keep prior safe native tracks and page ownership. */
export function fitMeasuredSharedNaturalWrap(
  part: DocumentPart,
  flow: NonNullable<InteriorTextMetrics["cvPageFlow"]>,
) {
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.freeReference ||
      !flow.naturalWrapPractice || flow.pages < 1 || flow.pages > 2) return;
  for (const section of part.blocks) {
    if (section.kind !== "section" || section.width !== "full" ||
        !/^cv\.section\.erfahrung(?:$|\.)/.test(section.id)) continue;
    for (const rail of walkBlocks(section.blocks)) {
      if (rail.kind !== "table" || rail.position || rail.rows.length !== 1 ||
          !rail.id.endsWith(".dateRail") || rail.rows[0].cells.length !== 2 ||
          rail.rows[0].cellRowSpans || rail.rows[0].spanContactColumns) continue;
      const p = rail.rows[0].cells[1].at(-1);
      if (p?.kind !== "paragraph" || !p.id.endsWith(".description") || p.runs.length !== 1 ||
          !p.exactLineHeightPt || p.list || p.flowSurface || p.align !== "left")
        continue;
      const run = p.runs[0], style = run.style;
      if (style.bold || style.italic || style.allCaps || style.trackingPt || style.horizontalScalePct ||
          style.baselineLiftHalfPt || !/^(Arial|Trebuchet MS)$/i.test(style.font)) continue;
      const proof = flow.naturalWrapPractice[p.id];
      if (!proof || proof.text !== run.text.trim()) continue;
      const size = Math.round(style.sizePt*2)/2;
      const track = availablePracticeTrack(part,rail,p);
      const existingInset = p.rightIndentMm ?? 0;
      if (!track || !Number.isFinite(existingInset) || existingInset < 0 ||
          existingInset > (track + existingInset)*0.19 || p.exactLineHeightPt < size*1.11) continue;
      const nativeLanePt = track*72/25.4;
      const words = proof.text.split(" ");
      const measureDefaultBreaks = (face: number, capacityPt: number) => {
        const counts: number[] = [];
        let start = 0;
        while (start < words.length) {
          let end = start, chosen = start;
          for (; end < words.length; end++) {
            const span = words.slice(start,end+1).join(" ");
            if (span.length > 135) return;
            const modeled = cvPinnedRegularWordAdvance(span);
            if (!modeled) return;
            const width = modeled[face].full*size;
            if (width>capacityPt) break;
            chosen = end+1;
          }
          if (chosen===start) return;
          counts.push(chosen-start);
          start=chosen;
        }
        return counts;
      };
      // A word close to the edge may move under native rounding. A fit is
      // still safe if a one-point tolerance in either direction leaves the
      // same number of native lines (and hence the same editable row budget).
      const original = [0,1].flatMap((face) =>
        [-1,0,1].map((margin) => measureDefaultBreaks(face,nativeLanePt+margin)));
      if (original.some((counts) => !counts || counts.length!==proof.lines.length) ||
          original.every((counts) => counts!.every((n,i)=>n===proof.wordsPerLine[i]))) continue;
      const plan = planCvNaturalWrap({ nativeFontSizePt: size, nativeLanePt,
        sourceLanePt: proof.sourceLanePt, lines: proof.lines });
      if (!plan || (plan.horizontalScalePct===100 && !plan.trackingTwips && !plan.rightInsetTwips)) continue;
      if (plan.rightInsetTwips) p.rightIndentMm=existingInset + plan.rightInsetTwips*25.4/1440;
      run.style={...style,
        ...(plan.horizontalScalePct<100?{horizontalScalePct:plan.horizontalScalePct}:{}),
        ...(plan.trackingTwips?{trackingPt:plan.trackingTwips/20}:{})};
    }
  }
}

/** Restore the measured two-line boundary in a wide native date rail.
 * Both installed native faces must admit the same boundary. A right
 * paragraph inset changes neither the field text nor any neighbouring cell. */
export function fitMeasuredOpeningTwoLineLane(part: DocumentPart, flow: NonNullable<InteriorTextMetrics["cvPageFlow"]>) {
  const page=flow.measuredBaselinesByPage?.[0];
  if (part.id!=="cv" || part.layout.mode!=="classic" || flow.pages!==2 || flow.freeReference ||
      flow.measuredBaselinesByPage?.length!==2 || !page || !flow.naturalWrapPractice) return;
  const breaks=part.blocks.flatMap((b,i)=>b.kind==="page-break"&&b.id==="cv.classic.page.2"?[i]:[]);
  if (breaks.length!==1) return;
  const section=part.blocks.slice(0,breaks[0]).find(b=>b.id==="cv.section.erfahrung");
  if (section?.kind!=="section" || section.width!=="full" || section.contentIndentMm ||
      section.blocks.length<6 || section.blocks.length>10) return;
  const fields=new Map(page.map(f=>[f.id,f]));
  if(fields.size!==page.length)return;
  for (const entry of section.blocks) {
    const rail=entry.kind==="entry"&&entry.blocks.length===1?entry.blocks[0]:undefined;
    if (rail?.kind!=="table" || rail.id!==entry.id+".dateRail" || rail.position || rail.bodyBoundary ||
        rail.rows.length!==1 || rail.rows[0].cellDecorations || rail.rows[0].cellRowSpans ||
        rail.rows[0].cells.length!==2 || rail.rows[0].cells[1].length!==3) return;
    const q=rail.rows[0].cells[1][2];
    if (q.kind!=="paragraph" || q.id!==entry.id+".description" || q.runs.length!==1 ||
        q.align!=="left" || q.role!=="body" || q.flowSurface || q.list || q.rightIndentMm ||
        Math.round((q.exactLineHeightPt??0)*20)!==292) continue;
    const f=fields.get(q.id), proof=flow.naturalWrapPractice[q.id], run=q.runs[0], style=run.style;
    if (!f || f.lines!==2 || f.text!==run.text.trim() || !proof ||
        proof.text!==run.text.trim() || proof.lines.length!==2 ||
        !proof.lines[0].withNext || (proof.wordsPerLine[1]??0)<2 ||
        style.bold || style.italic || style.underline || style.allCaps || style.trackingPt ||
        style.horizontalScalePct || style.baselineLiftHalfPt || Math.round(style.sizePt*2)!==21) continue;
    const track=availablePracticeTrack(part,rail,q);
    if (!track) continue;
    const lane=track*72/25.4, widths=cvRegularNativeAdvance(run.text)?.map(x=>x.full*10.5);
    if (!widths || widths.length!==2 || lane<395 || lane>399 ||
        Math.min(...widths)>lane+.5 || Math.abs(proof.sourceLanePt-lane)>.5) continue;
    const lo=Math.max(...proof.lines.flatMap(line=>line.nativeAdvancePerPt))*10.5;
    const hi=Math.min(...proof.lines[0].withNext.nativeAdvancePerPt)*10.5;
    const inset=lane-(lo+hi)/2;
    // At the rounding edge the shorter face can accept the complete text.
    // Use a narrower common break interval only if authored line ink and
    // measured native fit agree closely and leave separate rounding reserves.
    const roundingEdge = Math.abs(Math.min(...widths)-lane)<=.5 &&
      Math.abs(proof.sourceLanePt-lane)<=.25 && !!f.firstWidthPt &&
      Math.abs(f.firstWidthPt-lo)<=3;
    if (hi-lo<(roundingEdge?7.5:12) || lo<270 || hi>lane-30 || inset<45 || inset>105) continue;
    q.rightIndentMm=inset*25.4/72;
  }
  // In a portrait the verified opening uses an older 129% school title.
  // Only adjust its ink when both native faces are demonstrably too wide.
  const opening=walkBlocks(part.blocks.slice(0,breaks[0]));
  const photo=opening.some(b=>b.kind==="image"&&b.id==="cv.person.photo");
  if (section.blocks.length===8 || (photo && section.blocks.length===9)) {
    const titleRows=section.blocks.map(entry=> {
      const row=entry.kind==="entry"&&entry.blocks.length===1?entry.blocks[0]:undefined;
      const title=row?.kind==="table"?row.rows[0]?.cells[1]?.[0]:undefined;
      const prose=fields.get(entry.id+".description");
      const source=fields.get(entry.id+".title");
      return title?.kind==="paragraph"&&title.id===entry.id+".title"&&prose && (prose.lines===1 || prose.lines===2)&&source?.lines===1
        ?{title,source,lines:prose.lines}:undefined;
    });
    const start=titleRows[0]?.source.baselinePt, finish=titleRows.at(-1)?.source.baselinePt;
    // The dense closing band can contain either all two-line rows, or a
    // measured mixture. Each neighbour must preserve the proven one-/two-
    // line rhythm. This projection owns only the titles' visible ink.
    const extended=section.blocks.length===9;
    const late=extended || !photo ? 3 : 2;
    const rhythm=titleRows.every((item,i)=>{
      const previous=titleRows[i-1];
      return !!item && (i===0 || !!previous &&
        Math.abs(item.source.baselinePt-previous.source.baselinePt-48.83-(previous.lines-1)*14.6124)<.5);
    });
    if(start!==undefined && finish!==undefined && start>=282 && start<=284 &&
        ((extended && finish>=774 && finish<=778) || (!extended && finish>=726 && finish<=729)) &&
        rhythm && titleRows.filter(x=>x?.lines===2).length>=7){
      const edits:Array<{p:Paragraph;proof:Parameters<typeof applyOpeningRoleOptics>[1]}>=[];
      for (const item of titleRows.slice(-late)) {
        if(!item)continue;
        const {title,source}=item;
        if(!source.firstWidthPt || source.firstWidthPt<82 || source.firstWidthPt>220 ||
           Math.abs((source.xPt??0)-144.5)>.65)continue;
        const desired=source.firstWidthPt;
        const advances=cvPinnedBoldWordAdvance(source.text)?.map(a=>a.full*10.5);
        if(!advances || advances.some(a=>a*1.29<=desired*1.025 || a*1.2<desired*.92 ||
             Math.abs(a*1.2-desired)>=Math.abs(a*1.29-desired)))continue;
        const proof={cohort:"edelDark" as const,text:source.text,pitch:312,observedLines:1 as const,
          oldLift:undefined,oldWidth:129,lift:photo&&!extended?-4:-6,factor:93};
        if(canApplyOpeningRoleOptics(title,proof))edits.push({p:title,proof});
      }
      if(edits.length===late)for(const {p,proof} of edits)applyOpeningRoleOptics(p,proof);
    }
  }
  if(!photo)return;
  const school=opening.find(b=>b.kind==="section"&&b.id==="cv.section.schule");
  if(school?.kind!=="section"||school.blocks.length!==1)return;
  const title=walkBlocks(school.blocks).find(b=>b.kind==="paragraph"&&
    /^cv[.]entry[.]schule:[^.]+[.]title$/.test(b.id));
  if(title?.kind!=="paragraph" || title.runs.length!==1)return;
  const a=fields.get(title.id), style=title.runs[0].style;
  if(!a || a.lines!==1 || !a.firstWidthPt || !a.sizePt || !a.xPt ||
     Math.abs(a.sizePt-14.16)>1.1 || Math.abs(a.xPt-144.5)>.65 || Math.abs(a.baselinePt-217.48)>.5 ||
     a.text!==title.runs[0].text || a.firstWidthPt<115 || a.firstWidthPt>220 ||
     style.horizontalScalePct!==129)return;
  const expected=a.firstWidthPt;
  const proposed=cvPinnedBoldWordAdvance(a.text)?.map(f=>f.full*10.5);
  if(!proposed || proposed.some(x=>x*1.29<=expected*1.025 ||
    x*1.2<expected*.92 || Math.abs(x*1.2-expected)>=Math.abs(x*1.29-expected)))return;
  applyOpeningRoleOptics(title,{cohort:"edelDark",text:a.text,pitch:312,observedLines:1,
    oldLift:undefined,oldWidth:129,lift:3,factor:93});
}

/** A two-line source paragraph with a balanced tail can fit the existing
 * reserved row even when Word's greedy wrap puts too much on line one.
 * Use the measured word boundary, not a forced break or a rewritten field. */
export function fitReservedBalancedPractice(
  part: DocumentPart, flow: NonNullable<InteriorTextMetrics["cvPageFlow"]>,
) {
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.pages !== 1 ||
      flow.freeReference || !flow.naturalWrapPractice || !flow.measuredBaselines) return;
  const section = part.blocks.find((b) => b.id === "cv.section.erfahrung");
  if (section?.kind !== "section" || section.width !== "full" || section.startPage !== 1) return;
  const edits: {p: Paragraph; inset: number; scale: number; lead: number; tail: number}[] = [];
  for (const rail of walkBlocks(section.blocks)) {
    if (rail.kind !== "table" || rail.position || rail.bodyBoundary ||
        rail.decoration?.paddingYMm || rail.rows.length !== 1 ||
        !rail.id.endsWith(".dateRail")) continue;
    const row = rail.rows[0];
    if (!row.minimumHeightMm || row.cellDecorations || row.cellRowSpans ||
        row.spanContactColumns || row.cells.length !== 2 || row.cells[0].length !== 1 ||
        row.cells[1].length !== 3) continue;
    const [title, place, p] = row.cells[1], date = row.cells[0][0];
    if (title.kind !== "paragraph" || place.kind !== "paragraph" || p.kind !== "paragraph" ||
        date.kind !== "paragraph" || !p.id.endsWith(".description") ||
        !title.id.endsWith(".title") || !place.id.endsWith(".place") ||
        !date.id.endsWith(".date") || p.rightIndentMm) continue;
    if (![title, place, p, date].every((x) => x.runs.length === 1 && x.align === "left" &&
        x.exactLineHeightPt && !x.beforeMm && x.afterMm >= 0 &&
        !x.list && !x.flowSurface && !x.ruleColor && !x.bottomRule && !x.leadingRule &&
        !/[\r\n\t]/.test(x.runs[0].text))) continue;
    const run = p.runs[0], s = run.style, proof = flow.naturalWrapPractice[p.id];
    if (!proof || proof.text !== run.text.trim() || proof.lines.length !== 2 ||
        proof.wordsPerLine.length !== 2 || proof.wordsPerLine[1] < 2 ||
        proof.wordsPerLine[0] < 5 || s.bold || s.italic || s.allCaps || s.trackingPt ||
        s.horizontalScalePct || s.baselineLiftHalfPt || !/^(Arial|Trebuchet MS)$/i.test(s.font)) continue;
    if (![title, place, date].every((x) => flow.measuredBaselines?.some(
      (m) => m.id === x.id && m.text.trim() === x.runs[0].text.trim() && m.lines === 1))) continue;

    const track = availablePracticeTrack(part, rail, p);
    if (!track) continue;
    const lane = track * 72 / 25.4, reserve = twips(row.minimumHeightMm);
    const pitch = Math.round(p.exactLineHeightPt! * 20), font = Math.round(s.sizePt * 2) / 2;
    const prefix = [title, place].reduce((sum, q) =>
      sum + Math.round(q.exactLineHeightPt! * 20) + twips(q.afterMm), 0);
    const boundary = rail.compactReadingBoundaries === "one-twip" ? 1 :
      rail.compactReadingBoundaries === "half-point" ? 10 : 20;
    const twoLineBudget = prefix + 2 * pitch + twips(p.afterMm) + boundary;
    if (lane < 380 || lane > 430 || Math.abs(lane - proof.sourceLanePt) > 5 ||
        font < 9.5 || font > 11.5 || pitch < 260 || pitch > 320 ||
        reserve < twoLineBudget - 40 || reserve > twoLineBudget + 28) continue;

    const [first, last] = proof.lines;
    if (!first.withNext || last.withNext || last.authoredAdvancePt < first.authoredAdvancePt * .42 ||
        first.authoredAdvancePt > lane * .78 || first.authoredAdvancePt < lane * .5) continue;
    const widths = [...first.nativeAdvancePerPt, ...last.nativeAdvancePerPt,
      ...first.withNext.nativeAdvancePerPt];
    if (!widths.every((n) => Number.isFinite(n) && n > 0)) continue;
    const inkError = (scale: number) => Math.max(...proof.lines.flatMap(line =>
      line.nativeAdvancePerPt.map(w => Math.abs(w * font * scale / 100 - line.authoredAdvancePt))));
    let best: {p: Paragraph; inset: number; scale: number; cost: number} | undefined;
    for (let scale = 100; scale <= 108; scale++) {
      const px = font * scale / 100;
      const overflow = Math.min(...first.withNext.nativeAdvancePerPt) * px;
      const fit = Math.max(...first.nativeAdvancePerPt, ...last.nativeAdvancePerPt) * px;
      // Margin between whole-word advances in both pinned final faces:
      // more room is needed than same-count cases because this is editorial balancing.
      const capacity = Math.floor(Math.min(lane - 48, overflow - 8) * 20) / 20;
      const inset = lane - capacity, error = inkError(scale);
      const cost = error + (scale - 100) * .08 + inset * .015;
      if (capacity < fit + 8 || inset > 88 || error > 20 ||
          (best && cost >= best.cost)) continue;
      best = {p, inset: inset * 25.4 / 72, scale, cost};
    }
    if (best) {
      const a = flow.measuredBaselines.find((x) => x.id === place.id && x.lines === 1);
      const b = flow.measuredBaselines.find((x) => x.id === p.id && x.lines === 2);
      if (!a || !b) continue;
      // Exact Word lines share this fixed baseline convention. Transfer
      // only real, missing space from this paragraph's tail into its lead.
      // The compact row's text, line height and total space stay unchanged.
      const placePitch = Math.round(place.exactLineHeightPt! * 20);
      const prior = twips(place.afterMm);
      const predictedGap = placePitch * .2 + pitch * .8 + prior;
      const transfer = Math.round((b.baselinePt - a.baselinePt) * 20 - predictedGap);
      const tail = twips(p.afterMm);
      if (transfer < 8 || transfer > 20 || tail - transfer < 9) continue;
      edits.push({...best, lead: prior + transfer, tail: tail - transfer});
    }
  }
  if (edits.length !== 1) return;
  const {p, inset, scale, lead, tail} = edits[0];
  p.beforeMm = lead * 25.4 / 1440;
  p.afterMm = tail * 25.4 / 1440;
  p.rightIndentMm = inset;
  if (scale > 100) p.runs[0].style = {...p.runs[0].style, horizontalScalePct: scale};
}

/** A stock native track may already wrap correctly while painting
 * both editable lines wider than their authored equivalents. Preserve their
 * natural words and position; give back only optically unused trailing width. */
export function fitOversizeDatedProseInk(
  part: DocumentPart,
  flow: NonNullable<InteriorTextMetrics["cvPageFlow"]>,
) {
  if (part.id !== "cv" || flow.pages !== 1 || flow.freeReference) return;
  const basis = part.layout.mode === "classic"
    ? flow.naturalWrapPractice
    : part.layout.side === "left" ? flow.independentSidebarWrap : flow.sidebarNaturalWrapPractice;
  if (!basis) return;
  const lane = part.layout.mode === "classic" ? {
    blocks: part.blocks, laneMm: part.page.widthMm - part.page.margins.left - part.page.margins.right,
  } : firstSidebarMainLane(part);
  if (!lane) return;
  const section = lane.blocks.find(b => b.id === "cv.section.erfahrung") ??
    walkBlocks(lane.blocks).find(b => b.id === "cv.section.erfahrung");
  if (section?.kind !== "section" || section.width !== "full" || section.contentIndentMm) return;
  for (const rail of walkBlocks(section.blocks)) {
    if (rail.kind !== "table" || rail.position || rail.rows.length !== 1 ||
        !rail.id.endsWith(".dateRail") || rail.rows[0].cells.length !== 2 ||
        rail.rows[0].minimumHeightMm || rail.rows[0].cellRowSpans || rail.rows[0].spanContactColumns) continue;
    const body = rail.rows[0].cells[1], p = body.at(-1);
    if (body.length !== 3 || p?.kind !== "paragraph" || !p.id.endsWith(".description") ||
        p.align !== "left" || p.runs.length !== 1 || p.list || p.flowSurface ||
        p.rightIndentMm || p.fieldControls || p.controlPlacement ||
        ![263, 286].includes(Math.round((p.exactLineHeightPt ?? 0) * 20))) continue;
    const proof = basis[p.id], r = p.runs[0], s = r.style;
    if (!proof || proof.text !== r.text || proof.lines.length !== 2 || s.bold || s.italic ||
        s.allCaps || s.trackingPt || s.baselineLiftHalfPt || (s.horizontalScalePct ?? 100) !== 100 ||
        Math.round(s.sizePt * 2) !== 21 || !/^(Arial|Trebuchet MS)$/.test(s.font)) continue;
    const nativeLanePt = (availablePracticeTrack(part, rail, p, lane.laneMm) ?? 0) * 72 / 25.4;
    if (nativeLanePt < 220 || nativeLanePt > 283 ||
        proof.lines.some(line => line.nativeAdvancePerPt.some(w =>
          w * 10.5 - line.authoredAdvancePt < 4 || w * 10.5 - line.authoredAdvancePt > 33 ||
          w * 10.5 > nativeLanePt - 1.4) ||
          line.withNext?.nativeAdvancePerPt.some(w => w * 10.5 < nativeLanePt + 1.4))) continue;
    const plan = planCvNaturalWrap({ nativeFontSizePt: 10.5, nativeLanePt,
      sourceLanePt: proof.sourceLanePt, lines: proof.lines });
    if (!plan || plan.horizontalScalePct > 96 || plan.rightInsetTwips > 510 || plan.maxLineAdvanceErrorPt > 11.5) continue;
    r.style = { ...s, horizontalScalePct: plan.horizontalScalePct,
      ...(plan.trackingTwips ? { trackingPt: plan.trackingTwips / 20 } : {}) };
    p.rightIndentMm = plan.rightInsetTwips * 25.4 / 1440;
  }
}

/** Correct the subsequent prose baselines of the verified stock portrait
 * cadence. Never move dates, titles, editable text boundaries, or the
 * initial paragraph, whose baseline has a separate opening owner. */
export function alignRightPortraitProseBaselines(
  part: DocumentPart,
  flow: NonNullable<InteriorTextMetrics["cvPageFlow"]>,
  includeWholeStockPhase = false,
) {
  if (part.id !== "cv" || part.layout.mode !== "sidebar" || part.layout.side !== "right" ||
      flow.pages !== 1 || flow.freeReference || !flow.sidebarNaturalWrapPractice) return;
  const lane = firstSidebarMainLane(part);
  const photo = part.blocks.find(b => b.kind === "image" && b.id === "cv.person.photo");
  if (!lane || photo?.kind !== "image" || photo.nativeOwner !== "page-picture" ||
      photo.placement !== "free" || photo.wrapMode !== "none" || (photo.xMm ?? 0) <= part.page.widthMm / 2) return;
  const section = walkBlocks(lane.blocks).find(b => b.id === "cv.section.erfahrung");
  if (section?.kind !== "section" || section.width !== "full" || section.contentIndentMm) return;
  const rails = walkBlocks(section.blocks).filter((b): b is TableBlock => b.kind === "table" &&
    /^cv\.entry\.erfahrung:[^.]+\.dateRail$/.test(b.id));
  if (rails.length < 5 || rails.length > 8) return;
  const candidates: Paragraph[] = [];
  let opening: Paragraph | undefined;
  for (const [i, rail] of rails.entries()) {
    const [row] = rail.rows;
    if (rail.position || rail.rows.length !== 1 || row.cells.length !== 2 ||
        row.minimumHeightMm || row.cellRowSpans || row.spanContactColumns) return;
    const body = row.cells[1], p = body[2];
    if (body.length !== 3 || p?.kind !== "paragraph" || p.id !== rail.id.replace(/\.dateRail$/, ".description") ||
        p.align !== "left" || p.runs.length !== 1 || p.list || p.flowSurface ||
        p.fieldControls || p.controlPlacement || Math.round((p.exactLineHeightPt ?? 0) * 20) !== 263) return;
    const proof = flow.sidebarNaturalWrapPractice[p.id], r = p.runs[0], s = r.style;
    if (!proof || proof.text !== r.text || proof.lines.length !== 2 ||
        s.bold || s.italic || s.allCaps || s.trackingPt || s.baselineLiftHalfPt ||
        !/^(Arial|Trebuchet MS)$/.test(s.font) || Math.round(s.sizePt * 2) !== 21 ||
        (s.horizontalScalePct ?? 100) < 90 || (s.horizontalScalePct ?? 100) > 92) return;
    const nativeTrackPt = ((availablePracticeTrack(part, rail, p, lane.laneMm) ?? 0) +
      (p.rightIndentMm ?? 0)) * 72 / 25.4;
    if (nativeTrackPt < 265 || nativeTrackPt > 270) return;
    if (i === 0) {
      const inset = twips(p.rightIndentMm ?? 0);
      if (inset < 300 || inset > 410 || s.horizontalScalePct !== 91) return;
      opening = p;
    } else {
      if (twips(p.rightIndentMm ?? 0) > 100) return;
      candidates.push(p);
    }
  }
  if (includeWholeStockPhase && rails.length === 6 && candidates.length === 5 && opening) {
    opening.stockPortraitPracticeInk = "right-opening";
    opening.runs[0].style = { ...opening.runs[0].style, baselineLiftHalfPt: 2 };
    for (const p of candidates) {
      p.stockPortraitPracticeInk = "right-following";
      p.runs[0].style = { ...p.runs[0].style, baselineLiftHalfPt: 5 };
    }
    return;
  }
  for (const p of candidates) {
    p.stockRightPortraitProseBaseline = true;
    p.runs[0].style = { ...p.runs[0].style, baselineLiftHalfPt: 3 };
  }
}

/** Retain the measured native word-wrap band while matching taller authored ink.
 * The stock four-line body remains one continually editable Word paragraph. */
export function projectNaturalLongProseInk(
  part: DocumentPart,
  flow: NonNullable<InteriorTextMetrics["cvPageFlow"]>,
) {
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.pages !== 2 ||
      flow.freeReference || !flow.multilinePractice || flow.measuredBaselinesByPage?.length !== 2)
    return;
  const seam = part.blocks.findIndex(b => b.kind === "page-break" && b.pageBreakBefore &&
    b.id === "cv.classic.page.2");
  if (seam < 4 || part.blocks.slice(seam+1).some(b => b.kind==="page-break" && b.pageBreakBefore)) return;
  const first = flow.measuredBaselinesByPage[0];
  const visible = new Map(first.map(f => [f.id,f]));
  if (visible.size !== first.length) return;
  const group = part.blocks.slice(0,seam).find(b => b.id==="cv.section.erfahrung");
  if (group?.kind !== "section" || group.width !== "full" || group.contentIndentMm) return;
  for (const rail of walkBlocks(group.blocks)) {
    if (rail.kind !== "table" || rail.position || rail.indentMm || rail.rows.length !== 1 ||
        !/^cv\.entry\.erfahrung:[^.]+\.dateRail$/.test(rail.id)) continue;
    const row = rail.rows[0];
    if (row.cells.length !== 2 || row.cells[1].length !== 3 || row.cellRowSpans ||
        row.minimumHeightMm || row.spanContactColumns || row.cellDecorations) continue;
    const p = row.cells[1][2];
    if (p.kind !== "paragraph" || p.id !== rail.id.replace(/\.dateRail$/, ".description") ||
        p.align !== "left" || p.list || p.flowSurface || p.runs.length !== 1 || p.rightIndentMm ||
        p.fieldControls || p.controlPlacement || Math.abs((p.exactLineHeightPt ?? 0)-13.15) > .05)
      continue;
    const r=p.runs[0], s=r.style, a=visible.get(p.id), probe=flow.multilinePractice[p.id];
    if (!a || !probe || a.lines!==4 || probe.lines!==4 || probe.fittedLines?.length!==4 ||
        a.text!==r.text || probe.text!==r.text || (a.sizePt ?? 0)<11.6 || a.sizePt!>12.2 ||
        s.horizontalScalePct!==91 || Math.round(s.sizePt*2)!==21 ||
        !/^(Trebuchet MS|Arial)$/.test(s.font) || s.bold || s.italic || s.allCaps || s.underline ||
        s.trackingPt || s.backgroundColor || Math.abs(s.baselineLiftHalfPt ?? 0)>1 ||
        /[\r\n\t]/.test(r.text)) continue;
    const lane = (availablePracticeTrack(part,rail,p) ?? 0)*72/25.4;
    const trackingPt=-0.15;
    const advance=(r:{count:number;faceWidths:number[]}) =>
      r.faceWidths.map(v => v*11*.90 + (r.count-1)*trackingPt);
    const lineWidths = probe.fittedLines.flatMap(advance);
    const stops = probe.fittedLines.slice(0,-1).flatMap(l=>l.withNext?advance(l.withNext):[]);
    if (lane < 380 || lane > 410 || Math.abs(lane-probe.widthPt)>3 ||
        lineWidths.length!==8 || stops.length!==6 || [...lineWidths,...stops].some(v => !Number.isFinite(v)))
      continue;
    if (Math.max(...lineWidths)+.35>lane || Math.min(...stops)-.35<lane) continue;
    r.style={...s,sizePt:11,horizontalScalePct:90,trackingPt};
  }
}

/** Preserve the author's narrower practice paragraph in an otherwise
 * full-width editable row. Word gets a paragraph inset, not explicit breaks. */
export function projectAuthoredNarrowPracticeLane(
  part: DocumentPart,
  flow: NonNullable<InteriorTextMetrics["cvPageFlow"]>,
) {
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.pages !== 2 ||
      flow.freeReference || !flow.naturalWrapPractice || flow.measuredBaselinesByPage?.length !== 2)
    return;
  const seam = part.blocks.findIndex(b => b.kind === "page-break" && b.pageBreakBefore &&
    b.id === "cv.classic.page.2");
  if (seam < 4) return;
  const group = part.blocks.slice(0,seam).find(b => b.id==="cv.section.erfahrung");
  if (group?.kind !== "section" || group.width !== "full" || group.contentIndentMm) return;
  const authored = new Map(flow.measuredBaselinesByPage[0].map(f => [f.id,f]));
  if (authored.size !== flow.measuredBaselinesByPage[0].length) return;
  for (const rail of walkBlocks(group.blocks)) {
    if (rail.kind !== "table" || rail.position || rail.indentMm || rail.rows.length !== 1 ||
        !/^cv\.entry\.erfahrung:[^.]+\.dateRail$/.test(rail.id)) continue;
    const row = rail.rows[0];
    if (row.cells.length !== 2 || row.cells[1].length !== 3 || row.cellRowSpans ||
        row.minimumHeightMm || row.spanContactColumns || row.cellDecorations) continue;
    const p = row.cells[1][2];
    if (p.kind !== "paragraph" || p.id !== rail.id.replace(/\.dateRail$/, ".description") ||
        p.align !== "left" || p.list || p.flowSurface || p.runs.length !== 1 || p.rightIndentMm ||
        p.fieldControls || p.controlPlacement || Math.round((p.exactLineHeightPt??0)*20)!==291)
      continue;
    const r=p.runs[0], s=r.style, evidence=flow.naturalWrapPractice[p.id], a=authored.get(p.id);
    if (!a || !evidence || a.lines!==2 || evidence.lines.length!==2 ||
        a.text!==r.text || evidence.text!==r.text || r.text.length<55 || r.text.length>90 ||
        Math.abs((a.sizePt??0)-12)>.35 || Math.round(s.sizePt*2)!==24 ||
        (s.horizontalScalePct??100)!==100 || s.trackingPt || s.baselineLiftHalfPt ||
        s.bold || s.italic || s.allCaps || s.underline || s.backgroundColor ||
        !/^(Trebuchet MS|Arial)$/.test(s.font) || /[\r\n\t]/.test(r.text))
      continue;
    const [first,last]=evidence.lines;
    const lane=(availablePracticeTrack(part,rail,p)??0)*72/25.4;
    const source=evidence.sourceLanePt, join=first.withNext?.nativeAdvancePerPt;
    if (!join || lane<375 || lane>408 || !Number.isFinite(source) ||
        Math.abs(lane-source)>4 || first.authoredAdvancePt<source*.52 || first.authoredAdvancePt>source*.68 ||
        first.authoredAdvancePt<205 || first.authoredAdvancePt>270 ||
        last.authoredAdvancePt<115 || last.authoredAdvancePt>205 ||
        join.length!==2 || join.some(v=>!Number.isFinite(v) || v*12>lane-14)) continue;
    const lines=evidence.lines.flatMap(l=>l.nativeAdvancePerPt.map(v=>v*12*.90));
    const fill=Math.max(...lines), overflow=Math.min(...join)*12*.90;
    if (lines.length!==4 || lines.some(v=>!Number.isFinite(v)) || overflow-fill<21) continue;
    // A wide wrapper can still have a much narrower painted first line.
    // Its measured words, not that wrapper, own the authored reading seam.
    const target = Math.max(fill+8,Math.min(Math.max(first.authoredAdvancePt+15,last.authoredAdvancePt+15),overflow-5));
    const inset = Math.round((lane-target)*20);
    if (inset<1700 || inset>2850 ||
        evidence.lines.some(l => l.nativeAdvancePerPt.some(w => Math.abs(w*12*.90-l.authoredAdvancePt)>18)))
      continue;
    p.rightIndentMm=inset*25.4/1440;
    r.style={...s,horizontalScalePct:90};
  }
}

/** An existing paragraph inset can lie between the two native next-word
 * thresholds. Give both faces the same natural wrap without writing a break. */
export function projectSplitFacePracticeSeam(
  part: DocumentPart,
  flow: NonNullable<InteriorTextMetrics["cvPageFlow"]>,
) {
  if (part.id!=="cv" || flow.freeReference) return;
  const classic=part.layout.mode==="classic" && flow.pages===1;
  const sidebar=part.layout.mode==="sidebar" && part.layout.side==="left" && flow.pages===2;
  if (!classic && !sidebar) return;
  const main=sidebar ? firstSidebarMainLane(part) : {
    blocks:part.blocks, laneMm:part.page.widthMm-part.page.margins.left-part.page.margins.right,
  };
  const measures=classic ? flow.naturalWrapPractice : (flow.sidebarNaturalWrapPractice ?? flow.independentSidebarWrap);
  if (!main || !measures) return;
  const section=walkBlocks(main.blocks).find(x=>x.id==="cv.section.erfahrung");
  if (section?.kind!=="section" || section.width!=="full" || section.contentIndentMm) return;
  for(const rail of walkBlocks(section.blocks)){
    if(rail.kind!=="table" || rail.position || rail.indentMm || rail.rows.length!==1 ||
        !/^cv\.entry\.erfahrung:[^.]+\.dateRail$/.test(rail.id))continue;
    const row=rail.rows[0];
    if(row.cells.length!==2 || row.cells[1].length!==3 || row.cellRowSpans ||
        row.spanContactColumns || row.cellDecorations)continue;
    const stockClassicFloor=classic && Number.isFinite(row.minimumHeightMm) &&
      (row.minimumHeightMm??0)>=21.5 && (row.minimumHeightMm??0)<=22.8;
    if(row.minimumHeightMm && !stockClassicFloor)continue;
    const p=row.cells[1][2], id=rail.id.replace(/\.dateRail$/,".description");
    if(p.kind!=="paragraph" || p.id!==id || p.align!=="left" || p.runs.length!==1 || p.list ||
        p.flowSurface || p.fieldControls || p.controlPlacement)continue;
    const inset=twips(p.rightIndentMm??0), pitch=Math.round((p.exactLineHeightPt??0)*20);
    if(classic ? (inset<1120 || inset>1440 || pitch!==291) : (inset<150 || inset>230 || pitch!==290))continue;
    const evidence=measures[p.id], r=p.runs[0], s=r.style;
    if(!evidence || evidence.text!==r.text || evidence.lines.length!==2 || evidence.wordsPerLine.length!==2 ||
        s.bold || s.italic || s.allCaps || s.underline || s.backgroundColor || s.trackingPt ||
        s.baselineLiftHalfPt || (s.horizontalScalePct??100)!==100 ||
        Math.round(s.sizePt*2)!==21 || !/^(Arial|Trebuchet MS)$/.test(s.font))continue;
    const cap=(availablePracticeTrack(part,rail,p,main.laneMm)??0)*72/25.4;
    const match=evidence.lines[0].withNext?.nativeAdvancePerPt;
    if(!match || match.length!==2 || match.some(w=>!Number.isFinite(w)) ||
        (classic ? cap<325 || cap>355 : cap<250 || cap>279))continue;
    const [narrow,wide]=match.map(w=>w*10.5);
    if (cap-narrow<2.5 || cap-narrow>17 || wide-cap<1.1 || wide-cap>19)continue;
    const scale=classic?100:92;
    const limit=narrow*scale/100-6;
    const lineWidths=evidence.lines.flatMap(l=>l.nativeAdvancePerPt.map(w=>w*10.5*scale/100));
    if(lineWidths.length!==4 || lineWidths.some(w=>!Number.isFinite(w)) ||
        Math.max(...lineWidths)+3>limit)continue;
    const delta=Math.round((cap-limit)*20);
    if(classic ? delta<180 || delta>430 : delta<430 || delta>770)continue;
    p.rightIndentMm=(inset+delta)*25.4/1440;
    if(!classic)r.style={...s,horizontalScalePct:scale};
  }
}

/** Final DOCX pass for a stock first-page seam painted by the shared renderer.
 * Recheck the actual native cell width instead of trusting the CSS estimate. */
export function projectJointClassicPracticeWrap(
  part: DocumentPart, flow: NonNullable<InteriorTextMetrics["cvPageFlow"]>,
) {
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.pages !== 2 ||
      flow.freeReference || !flow.naturalWrapPractice) return;
  const seam = part.blocks.findIndex((block) => block.kind === "page-break" && block.pageBreakBefore);
  if (seam < 4) return;
  const section = part.blocks.slice(0, seam).find((block) => block.id === "cv.section.erfahrung");
  if (section?.kind !== "section" || section.width !== "full") return;
  for (const rail of walkBlocks(section.blocks)) {
    if (rail.kind !== "table" || rail.position || !rail.id.endsWith(".dateRail") ||
        rail.rows.length !== 1 || rail.rows[0].cells.length !== 2 ||
        rail.rows[0].cellRowSpans || rail.rows[0].spanContactColumns) continue;
    const body = rail.rows[0].cells[1].at(-1);
    if (body?.kind !== "paragraph" || !body.id.endsWith(".description") ||
        body.runs.length !== 1 || body.list || body.align !== "left" ||
        body.flowSurface || body.rightIndentMm ||
        Math.abs((body.exactLineHeightPt ?? 0) - 13.15) > .08) continue;
    const proof = flow.naturalWrapPractice[body.id], run = body.runs[0], style = run.style;
    if (!proof || !proof.sharedTrackingPt || proof.lines.length !== 4 ||
        proof.text !== run.text || style.bold || style.italic || style.backgroundColor ||
        style.underline || style.allCaps || style.trackingPt ||
        style.baselineLiftHalfPt || (style.horizontalScalePct ?? 100) < 90 ||
        Math.round(style.sizePt * 2) !== 21 || !/^(Arial|Trebuchet MS)$/i.test(style.font)) continue;
    const cap = (availablePracticeTrack(part, rail, body) ?? 0) * 72 / 25.4;
    if (cap < 385 || cap > 408 || Math.abs(cap - proof.sourceLanePt) > .25) continue;
    const fit = planCvNaturalWrap({
      sourceLanePt: proof.sourceLanePt, nativeLanePt: cap, nativeFontSizePt: 10.5, lines: proof.lines,
    });
    if (!fit || fit.horizontalScalePct !== 90 || !fit.trackingTwips || fit.rightInsetTwips) continue;
    run.style = { ...style, horizontalScalePct: fit.horizontalScalePct, trackingPt: fit.trackingTwips / 20 };
  }
}

/** Keep the modern, wide right-portrait rail stable while aligning the
 * editable body ink. The measured two-line pitch must be common across the
 * entire rubric; title spacing and every other page property stay intact. */
export function projectMeasuredStableRightPortraitBodies(
  part: DocumentPart, flow: NonNullable<InteriorTextMetrics["cvPageFlow"]>,
  includeTitleWidth = false,
) {
  if (part.id !== "cv" || part.layout.mode !== "sidebar" || part.layout.side !== "right" ||
      flow.pages !== 1 || flow.freeReference || !flow.stablePortraitBodyCadence) return;
  const lane = firstSidebarMainLane(part);
  const photo = part.blocks.find(b => b.kind === "image" && b.id === "cv.person.photo");
  if (!lane || photo?.kind !== "image" || photo.nativeOwner !== "page-picture" ||
      photo.placement !== "free" || photo.wrapMode !== "none" || (photo.xMm ?? 0) <= part.page.widthMm/2)
    return;
  const section = walkBlocks(lane.blocks).find(b=>b.id==="cv.section.erfahrung");
  if (section?.kind!=="section" || section.width!=="full" || section.contentIndentMm) return;
  const rails = walkBlocks(section.blocks).filter((b): b is TableBlock => b.kind==="table" &&
    /^cv\.entry\.erfahrung:[^.]+\.dateRail$/.test(b.id));
  const authored = new Map(flow.stablePortraitBodyCadence.map(f=>[f.id,f]));
  if (rails.length < 5 || rails.length > 7 || authored.size !== rails.length*3 ||
      authored.size !== flow.stablePortraitBodyCadence.length) return;
  const safe: Paragraph[] = [];
  const fittedTitles: Paragraph["runs"][number][] = [];
  for (const rail of rails) {
    const row = rail.rows[0];
    if (rail.position || rail.rows.length!==1 || row.cells.length!==2 || row.minimumHeightMm ||
        row.cellRowSpans || row.spanContactColumns || row.cells[1].length!==3) return;
    const [title,place,body]=row.cells[1];
    if (title?.kind!=="paragraph" || place?.kind!=="paragraph" || body?.kind!=="paragraph" ||
        body.align!=="left" || body.runs.length!==1 || body.list || body.flowSurface ||
        body.fieldControls || body.controlPlacement || Math.round((body.exactLineHeightPt??0)*20)!==263) return;
    const t=authored.get(title.id), p=authored.get(place.id), b=authored.get(body.id);
    if (!t||!p||!b || t.lines!==1 || p.lines!==1 || b.lines!==2 ||
        b.text!==body.runs[0].text || t.text!==title.runs.map(r=>r.text).join("") ||
        p.text!==place.runs.map(r=>r.text).join("") ||
        b.xPt===undefined || t.xPt===undefined || Math.abs(b.xPt-t.xPt)>.1 ||
        !(b.baselinePt-t.baselinePt>=27.3 && b.baselinePt-t.baselinePt<=28) ||
        !(b.baselinePt-p.baselinePt>=14.1 && b.baselinePt-p.baselinePt<=14.6))return;
    const r=body.runs[0], s=r.style, inset=twips(body.rightIndentMm??0);
    const cap=((availablePracticeTrack(part,rail,body,lane.laneMm)??0)+(body.rightIndentMm??0))*72/25.4;
    if (inset<0 || inset>112 || cap<265 || cap>270 || s.bold || s.italic || s.underline ||
        s.allCaps || s.trackingPt || s.baselineLiftHalfPt || Math.round(s.sizePt*2)!==21 ||
        (s.horizontalScalePct??100)<90 || (s.horizontalScalePct??100)>92 ||
        /[\r\n\t]/.test(r.text)) return;
    safe.push(body);
    if (includeTitleWidth && title.runs.length===1 && t.firstWidthPt &&
        t.firstWidthPt>=94 && t.firstWidthPt<=165 && !title.flowSurface && !title.list) {
      const run=title.runs[0], style=run.style, old=style.horizontalScalePct??100;
      if (style.bold && !style.italic && !style.allCaps && !style.underline && !style.trackingPt &&
          (style.baselineLiftHalfPt??0)===(safe.length===1?0:3) && Math.round(style.sizePt*2)===25 &&
          old>90 && old<=100 && /^(Arial|Trebuchet MS)$/.test(style.font)) {
        const faces=cvPinnedBoldWordAdvance(run.text);
        const authoredWidth=t.firstWidthPt;
        if (faces && faces.length===2 && faces.every(({full})=>{
          const previous=full*12.5*old/100, next=full*12.5*.90;
          return previous>=authoredWidth+6 && next>=authoredWidth && next<authoredWidth+16 &&
            next>=95 && next<=190;
        })) fittedTitles.push(run);
      }
    }
  }
  for (const [i,p] of safe.entries()) {
    p.stableRightPortraitTwoLineBody = true;
    p.runs[0].style={...p.runs[0].style,baselineLiftHalfPt:i===0?2:4};
  }
  if (fittedTitles.length===safe.length)
    for (const run of fittedTitles) run.style={...run.style,horizontalScalePct:90};
}

/** Fill more of an already measured one-line native track. Never spend the
 * last points of clearance: a second native face may lay out a wider line. */
export function projectReservedWideBriefProse(
  part: DocumentPart, flow: NonNullable<InteriorTextMetrics["cvPageFlow"]>,
) {
  if (part.id!=="cv" || part.layout.mode!=="classic" || flow.pages!==1 ||
      flow.freeReference || !flow.briefMasonryInk?.length || !flow.measuredBaselines?.length) return;
  const section=part.blocks.find(b=>b.id==="cv.section.erfahrung");
  if (section?.kind!=="section" || section.width!=="full" || section.contentIndentMm) return;
  const measured=new Map(flow.measuredBaselines.map(f=>[f.id,f]));
  if(measured.size!==flow.measuredBaselines.length)return;
  const candidates: Paragraph["runs"][number][]=[];
  for(const rail of walkBlocks(section.blocks)){
    if(rail.kind!=="table" || rail.position || rail.rows.length!==1 || !rail.id.endsWith(".dateRail") ||
        rail.rows[0].cells.length!==2 || rail.rows[0].minimumHeightMm ||
        rail.rows[0].cellRowSpans || rail.rows[0].spanContactColumns) continue;
    const p=rail.rows[0].cells[1].at(-1);
    if(p?.kind!=="paragraph" || !p.id.endsWith(".description") || p.align!=="left" ||
        p.list || p.flowSurface || p.fieldControls || p.controlPlacement || p.rightIndentMm ||
        p.runs.length!==1 || Math.round((p.exactLineHeightPt??0)*20)!==291)continue;
    const r=p.runs[0], s=r.style, f=measured.get(p.id), cap=(availablePracticeTrack(part,rail,p)??0)*72/25.4;
    if(!f||f.lines!==1||f.text!==r.text||!f.firstWidthPt||f.firstWidthPt<374||f.firstWidthPt>389||
      (f.sizePt??0)<11.7||(f.sizePt??0)>12.05|| cap<389||cap>394 ||
      Math.round(s.sizePt*2)!==20||s.horizontalScalePct!==90||s.bold||s.italic||s.underline||
      s.allCaps||s.trackingPt||s.baselineLiftHalfPt||!/^(Arial|Trebuchet MS)$/.test(s.font)||
      /[\r\n\t]/.test(r.text))continue;
    const metrics=cvPinnedRegularWordAdvance(r.text);
    const original=metrics?.map(x=>x.full*9), newer=metrics?.map(x=>x.full*10.6);
    if(!original||!newer||Math.max(...original)>f.firstWidthPt-35||
      Math.max(...newer)+3.25>cap||
      Math.abs(Math.max(...newer)-f.firstWidthPt)>10||
      Math.min(...newer)<f.firstWidthPt-29)continue;
    candidates.push(r);
  }
  if(candidates.length<3||candidates.length>5)return;
  for(const r of candidates)r.style={...r.style,horizontalScalePct:106};
}

/** A bounded common role-title correction: both native faces must have
 * excess horizontal ink relative to a single-line authored field. */
export function projectMeasuredRoleTitleCohort(
  part: DocumentPart, flow: NonNullable<InteriorTextMetrics["cvPageFlow"]>,
  finalWordFont: string,
) {
  if (finalWordFont!=="Trebuchet MS" || part.id!=="cv" || flow.pages!==1 || flow.freeReference || !flow.authoredRoleTitleWidths) return;
  const area=part.layout.mode==="sidebar" ? firstSidebarMainLane(part) :
    {blocks:part.blocks,laneMm:part.page.widthMm-part.page.margins.left-part.page.margins.right};
  if (!area) return;
  const source=new Map(flow.authoredRoleTitleWidths.map(a=>[a.id,a]));
  if(source.size!==flow.authoredRoleTitleWidths.length||source.size<4)return;
  const pending: {r:Paragraph["runs"][number]; value:number}[]=[];
  for (const rail of walkBlocks(area.blocks)) {
    if (rail.kind!=="table" || rail.position || rail.rows.length!==1 ||
        !/^cv\.entry\.(schule|erfahrung):[^.]+\.dateRail$/.test(rail.id)) continue;
    const cells=rail.rows[0].cells;
    if (cells.length!==2 || !cells[1].length || rail.rows[0].cellRowSpans ||
        rail.rows[0].spanContactColumns) continue;
    const p=cells[1][0];
    if(p?.kind!=="paragraph" || p.align!=="left" || p.runs.length!==1 || p.list ||
        p.flowSurface || p.fieldControls || p.controlPlacement || !p.exactLineHeightPt ||
        p.id!==rail.id.replace(/\.dateRail$/,".title"))continue;
    const a=source.get(p.id),r=p.runs[0],s=r.style,old=s.horizontalScalePct??100;
    const size=Math.round(s.sizePt*2)/2;
    if(!a||a.text!==r.text||a.widthPt<65||a.widthPt>240||old!==100||
        !s.bold||s.italic||s.underline||s.allCaps||s.trackingPt||s.baselineLiftHalfPt||
        s.backgroundColor || ![11,12.5].includes(size)||/[\r\n\t]/.test(r.text))continue;
    const m=cvPinnedBoldWordAdvance(r.text);
    const width=(availablePracticeTrack(part,rail,p,area.laneMm)??0)*72/25.4;
    if(!m || m.length!==2 || width<130)continue;
    const advances=m.map(x=>x.full*size);
    if(advances.some(w=>w-a.widthPt<5 || w-a.widthPt>38 || w+3>width))continue;
    const mid=(advances[0]+advances[1])/2;
    const value=Math.max(90,Math.round(100*(1-.65*(1-a.widthPt/mid))));
    if(value>=98 || advances.some(w=>w*value/100<a.widthPt-4))continue;
    pending.push({r,value});
  }
  if(pending.length<3)return;
  for(const {r,value}of pending)
    r.style={...r.style,horizontalScalePct:value};
}

/** Restore undersized one-line practice ink in a proven dense classic track.
 * Native paragraph height, row ownership and every other editable field stay fixed. */
export function projectDenseBriefUnderfilledProse(
  part: DocumentPart, flow: NonNullable<InteriorTextMetrics["cvPageFlow"]>,
) {
  if (part.id!=="cv" || part.layout.mode!=="classic" || flow.pages!==1 ||
      flow.freeReference) return;
  const observed=flow.measuredBaselines;
  if (!observed?.length) return;
  const fields=new Map(observed.map(f=>[f.id,f]));
  if (fields.size!==observed.length) return;
  const experience=part.blocks.find(b=>b.id==="cv.section.erfahrung");
  if(experience?.kind!=="section" || experience.width!=="full" || experience.contentIndentMm ||
    experience.blocks.length<8 || experience.blocks.length>11) return;
  const fit:Paragraph["runs"][number][]=[];
  for(const rail of walkBlocks(experience.blocks)){
    if(rail.kind!=="table" || rail.position || rail.rows.length!==1 || !rail.id.endsWith(".dateRail") ||
      rail.rows[0].cells.length!==2 || rail.rows[0].minimumHeightMm ||
      rail.rows[0].cellRowSpans || rail.rows[0].spanContactColumns) continue;
    const p=rail.rows[0].cells[1].at(-1);
    if(p?.kind!=="paragraph" || !p.id.endsWith(".description") || p.align!=="left" ||
      p.list || p.flowSurface || p.fieldControls || p.controlPlacement || p.rightIndentMm ||
      p.runs.length!==1 || twips(p.indentMm??0)!==283 ||
      Math.round((p.exactLineHeightPt??0)*20)!==253 || twips(p.afterMm)!==36) continue;
    const run=p.runs[0], s=run.style, f=fields.get(p.id);
    const cap=(availablePracticeTrack(part,rail,p)??0)*72/25.4;
    if(!f || f.lines!==1 || f.text!==run.text || !f.firstWidthPt ||
      f.firstWidthPt<370 || f.firstWidthPt>386 ||
      (f.sizePt??0)<10.2 || (f.sizePt??0)>10.5 || cap<387 || cap>395 ||
      Math.round(s.sizePt*2)!==17 || s.horizontalScalePct!==90 ||
      s.bold || s.italic || s.underline || s.allCaps || s.trackingPt ||
      s.baselineLiftHalfPt || !/^(Arial|Trebuchet MS)$/.test(s.font) || /[\r\n\t]/.test(run.text)) continue;
    const measures=cvPinnedRegularWordAdvance(run.text);
    if(!measures || measures.length!==2 ||
      measures.some(({full})=>full*8.5*.9>f.firstWidthPt!-45 ||
        full*9.5*.97+8>cap || full*9.5*.97<f.firstWidthPt!-26)) continue;
    fit.push(run);
  }
  if(fit.length!==1)return;
  const r=fit[0];
  r.style={...r.style,sizePt:9.5,horizontalScalePct:97,baselineLiftHalfPt:1};
}

/** Two distinct underfilled tracks in a compact Brief layout. Require both
 * pinned native faces to retain their one-line budget, including a reserve. */
export function projectShortBriefMasonryPair(
  part: DocumentPart, flow: NonNullable<InteriorTextMetrics["cvPageFlow"]>,
) {
  if(part.id!=="cv" || part.layout.mode!=="classic" || flow.pages!==1 || flow.freeReference ||
    !flow.briefMasonryInk?.length || !flow.measuredBaselines) return;
  const practice=part.blocks.find(b=>b.id==="cv.section.erfahrung");
  if(practice?.kind!=="section" || practice.width!=="full" || practice.contentIndentMm ||
    practice.blocks.length<6 || practice.blocks.length>8) return;
  const observed=new Map(flow.measuredBaselines.map(f=>[f.id,f]));
  if(observed.size!==flow.measuredBaselines.length)return;
  const fit:{run:Paragraph["runs"][number]; width:number}[]=[];
  for(const rail of walkBlocks(practice.blocks)){
    if(rail.kind!=="table" || rail.position || rail.rows.length!==1 || !rail.id.endsWith(".dateRail") ||
      rail.rows[0].cells.length!==2 || rail.rows[0].minimumHeightMm || rail.rows[0].cellRowSpans ||
      rail.rows[0].spanContactColumns) continue;
    const p=rail.rows[0].cells[1].at(-1);
    if(p?.kind!=="paragraph" || !p.id.endsWith(".description") || p.align!=="left" ||
      p.list || p.flowSurface || p.fieldControls || p.controlPlacement || p.rightIndentMm ||
      p.runs.length!==1 || Math.round((p.exactLineHeightPt??0)*20)!==291)continue;
    const r=p.runs[0], s=r.style, f=observed.get(p.id);
    const cap=(availablePracticeTrack(part,rail,p)??0)*72/25.4;
    if(!f || f.lines!==1 || f.text!==r.text || !f.firstWidthPt ||
      (f.sizePt??0)<11.7 || (f.sizePt??0)>12.05 || cap<389 || cap>394 ||
      s.horizontalScalePct!==90 || s.bold || s.italic || s.underline || s.allCaps ||
      s.trackingPt || s.baselineLiftHalfPt || !/^(Arial|Trebuchet MS)$/.test(s.font) ||
      /[\r\n\t]/.test(r.text))continue;
    const visible=f.firstWidthPt, size=Math.round(s.sizePt*2)/2;
    const width=size===10 && visible>=381 && visible<=389 ?106:
      size===10.5 && visible>=366 && visible<=374 ?104:0;
    if(!width)continue;
    const a=cvPinnedRegularWordAdvance(r.text);
    if(!a || a.length!==2 ||
      a.some(({full})=>full*size*.9>visible-30 || full*size*width/100+5>cap ||
        Math.abs(full*size*width/100-visible)>18))continue;
    fit.push({run:r,width});
  }
  if(fit.length!==2 || new Set(fit.map(x=>x.width)).size!==2)return;
  for(const x of fit)x.run.style={...x.run.style,horizontalScalePct:x.width};
}

/** Move only the editable ink in a proven first-page group. Native line
 * boxes and the existing natural line breaks retain their owners. */
export function projectFirstPagePracticeInkPhase(
  part: DocumentPart, flow: NonNullable<InteriorTextMetrics["cvPageFlow"]>,
  profile: string,
) {
  if (part.id!=="cv" || flow.pages!==2 || flow.freeReference ||
      flow.measuredBaselinesByPage?.length!==2) return;
  const cases = part.layout.mode==="sidebar" && part.layout.side==="left" && profile==="modern"
    ? {mode:"left-two" as const, lines:2, count:9, size:11.88, x:270.03, lift:2, pitch:[263,290]}
    : part.layout.mode==="sidebar" && part.layout.side==="right" && profile==="neon"
    ? {mode:"right-two" as const, lines:2, count:10, size:11.88, x:134.01, lift:1, pitch:[263]}
    : part.layout.mode==="classic" && profile==="studio3"
    ? {mode:"classic-four" as const, lines:4, count:3, size:10.5, x:147.33, lift:-2, pitch:[263]}
    : undefined;
  if(!cases)return;
  const pattern=/^cv\.entry\.erfahrung:[^.]+\.description$/;
  const evidence=flow.measuredBaselinesByPage[0].filter((f)=>pattern.test(f.id)&&f.lines>1);
  if(evidence.length!==cases.count || new Set(evidence.map(f=>f.id)).size!==cases.count ||
    evidence.some(e=>e.lines!==cases.lines || !e.xPt || Math.abs(e.xPt-cases.x)>.75 ||
      !e.sizePt || Math.abs(e.sizePt-cases.size)>.25 || !e.text.trim())) return;
  if(flow.measuredBaselinesByPage[1].some(f=>evidence.some(a=>a.id===f.id))) return;
  const lane=part.layout.mode==="sidebar" ? firstSidebarMainLane(part) : {blocks:part.blocks};
  if(!lane)return;
  const native=walkBlocks(lane.blocks);
  const fits:Paragraph[]=[];
  for(const f of evidence){
    const exact=native.filter(x=>x.id===f.id);
    if(exact.length!==1)return;
    const p=exact[0];
    if(p.kind!=="paragraph" || p.runs.length!==1 || p.align!=="left" ||
      p.flowSurface || p.list || p.controlPlacement || p.fieldControls ||
      !p.exactLineHeightPt || !cases.pitch.includes(Math.round(p.exactLineHeightPt*20))) return;
    const r=p.runs[0], s=r.style;
    if(r.text!==f.text || /[\r\n\t]/.test(r.text) || Math.round(s.sizePt*2)!==21 ||
      s.bold || s.italic || s.underline || s.allCaps || s.baselineLiftHalfPt ||
      !/^(Arial|Trebuchet MS|Cabin)$/.test(s.font))return;
    fits.push(p);
  }
  for(const p of fits) {
    p.firstPracticeInkPhase=cases.mode;
    const r=p.runs[0];
    r.style={...r.style,baselineLiftHalfPt:cases.lift};
  }
}

/** In the measured stock Blockig portrait only, move the three native
 * two-line practice fields without changing their exact line boxes. */
export function projectBlockigPortraitPracticeInk(
  part: DocumentPart, flow: NonNullable<InteriorTextMetrics["cvPageFlow"]>,
) {
  if(part.id!=="cv" || part.layout.mode!=="classic" || flow.pages!==1 || flow.freeReference ||
    !flow.measuredBaselines?.length) return;
  const blocks=walkBlocks(part.blocks);
  if(!blocks.some(b=>b.kind==="image" && b.id==="cv.person.photo"))return;
  const proof=flow.measuredBaselines.filter(f=>/^cv\.entry\.erfahrung:[^.]+\.description$/.test(f.id)&&f.lines>1);
  if(proof.length!==3 || new Set(proof.map(f=>f.id)).size!==3 || proof.some(f=>
    f.lines!==2 || !f.sizePt || Math.abs(f.sizePt-11.88)>.2 || !f.xPt || Math.abs(f.xPt-166.72)>.8))return;
  const rows:Paragraph[]=[];
  for(const f of proof){
    const candidates=blocks.filter(b=>b.id===f.id);
    if(candidates.length!==1)return;
    const p=candidates[0];
    if(p.kind!=="paragraph" || p.runs.length!==1 || p.role!=="body" || p.align!=="left" ||
      p.list || p.flowSurface || p.fieldControls || p.controlPlacement ||
      Math.round((p.exactLineHeightPt??0)*20)!==291) return;
    const r=p.runs[0],s=r.style;
    if(r.text!==f.text || /[\r\n\t]/.test(r.text) || Math.round(s.sizePt*2)!==24 ||
      s.horizontalScalePct!==92 || s.baselineLiftHalfPt || s.bold || s.italic || s.allCaps ||
      s.underline || s.backgroundColor || Math.abs(s.trackingPt??0)>.1 ||
      !/^(Arial|Trebuchet MS|Cabin)$/.test(s.font))return;
    rows.push(p);
  }
  for(const p of rows) {
    p.stockPortraitPracticeInk="blockig";
    const r=p.runs[0];r.style={...r.style,baselineLiftHalfPt:-2};
  }
}

/** Stock single-line native prose can keep its exact line box but track
 * authored optical baselines more closely. Require the entire known group. */
export function projectStockSinglePracticeInk(
  part: DocumentPart, flow: NonNullable<InteriorTextMetrics["cvPageFlow"]>, profile: string,
) {
  if (part.id!=="cv" || part.layout.mode!=="classic" || flow.freeReference) return;
  const shape = profile==="ledger" && flow.pages===2 ? {count:13,x:138.25,size:11.88,pitch:263}
    : profile==="studio3" && flow.pages===2 ? {count:6,x:147.33,size:10.5,pitch:263}
    : profile==="neon" && flow.pages===1 ? {count:10,x:138.25,size:10.45,pitch:231}
    : undefined;
  if(!shape)return;
  const source=flow.pages===2?flow.measuredBaselinesByPage?.[0]:flow.measuredBaselines;
  if(!source)return;
  const evidence=source.filter(f=>/^cv\.entry\.erfahrung:[^.]+\.description$/.test(f.id)&&f.lines===1);
  if(evidence.length!==shape.count || new Set(evidence.map(f=>f.id)).size!==shape.count ||
    evidence.some(e=>!e.xPt || Math.abs(e.xPt-shape.x)>.8 || !e.sizePt ||
      Math.abs(e.sizePt-shape.size)>.22 || !e.text.trim()) ||
    flow.measuredBaselinesByPage?.[1]?.some(f=>evidence.some(e=>e.id===f.id))) return;
  const blocks=walkBlocks(part.blocks);
  const selected:{p:Paragraph;offset:number}[]=[];
  for(const f of evidence){
    const matches=blocks.filter(b=>b.id===f.id);
    if(matches.length!==1)return;
    const p=matches[0];
    if(p.kind!=="paragraph"||p.role!=="body"||p.align!=="left"||p.runs.length!==1||
      p.list||p.flowSurface||p.fieldControls||p.controlPlacement||
      Math.round((p.exactLineHeightPt??0)*20)!==shape.pitch)return;
    const r=p.runs[0],s=r.style;
    if(r.text!==f.text||/[\r\n\t]/.test(r.text)||s.bold||s.italic||s.underline||
      s.allCaps||s.backgroundColor||s.trackingPt||!/^(Arial|Trebuchet MS|Cabin)$/.test(s.font))return;
    const size=Math.round(s.sizePt*2), width=s.horizontalScalePct??100, previous=s.baselineLiftHalfPt??0;
    if(profile==="ledger" && !((size===20&&width>=95&&width<=97&&previous===1) ||
      (size===19&&(width===97||width===100)&&previous===0)))return;
    if(profile==="studio3" && !((size===21&&width>=93&&width<=97&&previous===0)||
      (size===20&&width===90&&previous===0)))return;
    if(profile==="neon" && (size!==17 || s.horizontalScalePct!==undefined || previous!==0))return;
    selected.push({p,offset:previous+(profile==="studio3"?-1:1)});
  }
  for(const {p,offset} of selected) {
    p.stockSinglePracticeInk=profile as NonNullable<Paragraph["stockSinglePracticeInk"]>;
    p.runs[0].style={...p.runs[0].style,baselineLiftHalfPt:offset};
  }
}

/** Two proved authored lines remain an editable paragraph. Select an inset
 * within the shared next-word interval, rather than inserting a soft break. */
export function projectBlockigOpeningNaturalProse(
  part: DocumentPart, flow: NonNullable<InteriorTextMetrics["cvPageFlow"]>,
): void {
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.pages !== 2 ||
      flow.freeReference || !flow.naturalWrapPractice || flow.measuredBaselinesByPage?.length !== 2) return;
  const seam = part.blocks.findIndex(b => b.kind === "page-break" && b.pageBreakBefore &&
    b.id === "cv.classic.page.2");
  if (seam < 4 || part.blocks.slice(seam + 1).some(b => b.kind === "page-break")) return;
  const group = part.blocks.slice(0,seam).find(b => b.id === "cv.section.erfahrung");
  if (group?.kind !== "section" || group.width !== "full" || group.contentIndentMm || group.startPage !== 1) return;
  const authored = new Map(flow.measuredBaselinesByPage[0].map(a => [a.id,a]));
  const rails=walkBlocks(group.blocks).filter((b): b is TableBlock => b.kind==="table" &&
    /^cv[.]entry[.]erfahrung:[^.]+[.]dateRail$/.test(b.id));
  if (rails.length !== 8 || authored.size !== flow.measuredBaselinesByPage[0].length) return;
  for (const rail of rails.slice(2)) {
    if (rail.position || rail.indentMm || rail.rows.length !== 1) continue;
    const row=rail.rows[0], p=row.cells[1]?.[2];
    const id=rail.id.replace(/[.]dateRail$/,".description"), a=authored.get(id), f=flow.naturalWrapPractice[id];
    if (row.cells.length!==2 || row.cells[1].length!==3 || row.cellRowSpans ||
        row.spanContactColumns || row.cellDecorations || p?.kind!=="paragraph" ||
        p.id!==id || p.align!=="left" || p.list || p.flowSurface || p.fieldControls ||
        p.controlPlacement || p.runs.length!==1 || p.rightIndentMm ||
        Math.round((p.exactLineHeightPt??0)*20)!==291 ||
        a?.lines!==2 || f?.lines.length!==2 || a.text!==f.text) continue;
    const run=p.runs[0], s=run.style, scale=.9;
    if (run.text!==a.text || run.text.length<62 || run.text.length>84 ||
        /[\r\n\t\u00ad]/u.test(run.text) || s.bold || s.italic || s.underline || s.allCaps ||
        s.backgroundColor || s.trackingPt || s.baselineLiftHalfPt || (s.horizontalScalePct??100)!==100 ||
        !/^(Trebuchet MS|Arial)$/.test(s.font) || Math.round(s.sizePt*2)!==24 ||
        Math.abs((a.sizePt??0)-12)>.35) continue;
    const natural=(availablePracticeTrack(part,rail,p)??0)*72/25.4, [first,last]=f.lines;
    const lead=first.authoredAdvancePt;
    if (natural<360 || natural>410 || !Number.isFinite(f.sourceLanePt) || Math.abs(f.sourceLanePt-natural)>.75 ||
        !Number.isFinite(lead) || !Number.isFinite(last.authoredAdvancePt) ||
        !(lead>=305 && lead<=330 || lead>=215 && lead<=245) ||
        first.nativeAdvancePerPt.length!==2 || last.nativeAdvancePerPt.length!==2 ||
        first.withNext?.nativeAdvancePerPt.length!==2) continue;
    const current=first.nativeAdvancePerPt.map(w=>w*12);
    const firstWidths=current.map(w=>w*scale);
    const tail=last.nativeAdvancePerPt.map(w=>w*12*scale);
    const next=first.withNext.nativeAdvancePerPt.map(w=>w*12*scale);
    if ([...current,...tail,...next].some(v=>!Number.isFinite(v)) ||
        current.some((w,i)=>Math.abs(w-lead)<=Math.abs(firstWidths[i]-lead) || w-lead<13 || w-lead>48) ||
        firstWidths.some(w=>Math.abs(w-lead)>14) ||
        tail.some(w=>Math.abs(w-last.authoredAdvancePt)>14)) continue;
    const lower=Math.max(...firstWidths,...tail), upper=Math.min(...next);
    if (upper-lower<11 || upper-lower>58) continue;
    const target=lower+(upper-lower)*(upper-lower<22?.36:.48);
    const delta=natural-target;
    if (delta<33 || delta>132 || target-lower<4 || upper-target<7) continue;
    p.rightIndentMm=Math.round(delta*20)*25.4/1440;
    run.style={...s,horizontalScalePct:90};
  }
}

/** Match measured two-line practice text if the actual content can
 * reserve one extra line per change in the existing first-page body.
 * Use the native paragraph width, never a hard break or changed text. */
export function projectMeasuredTerminalPracticeSeam(
  part: DocumentPart,
  flow: NonNullable<InteriorTextMetrics["cvPageFlow"]>,
  wordFont: "Trebuchet MS" | undefined,
) {
  if (wordFont !== "Trebuchet MS" || part.id !== "cv" || part.layout.mode !== "classic" || flow.pages !== 2 ||
      flow.freeReference || flow.measuredBaselinesByPage?.length !== 2 || !flow.naturalWrapPractice) return;
  const cut = part.blocks.findIndex(b => b.kind === "page-break" && b.pageBreakBefore &&
    b.id === "cv.classic.page.2");
  if (cut < 4 || part.blocks.slice(cut + 1).some(b => b.kind === "page-break")) return;
  const practice = part.blocks[cut - 1];
  if (practice?.kind !== "section" || practice.id !== "cv.section.erfahrung" ||
      practice.width !== "full" || practice.contentIndentMm ||
      practice.blocks.length < 6 || practice.blocks.length > 10) return;
  const measured: {body:Paragraph; inset:number; linePt:number}[] = [];
  for (const end of practice.blocks) {
  const rail = end?.kind === "entry" && end.blocks.length === 1 ? end.blocks[0] : undefined;
  if (rail?.kind !== "table" || rail.id !== end!.id + ".dateRail" || rail.position ||
      rail.bodyBoundary || rail.rows.length !== 1 || rail.rows[0].cells.length !== 2 ||
      rail.rows[0].cells[1].length !== 3 || rail.rows[0].cellRowSpans ||
      rail.rows[0].spanContactColumns || rail.rows[0].cellDecorations) continue;
  const body = rail.rows[0].cells[1][2];
  if (body.kind !== "paragraph" || body.id !== end!.id + ".description" ||
      body.role !== "body" || body.align !== "left" || body.runs.length !== 1 ||
      body.rightIndentMm || !body.exactLineHeightPt || body.list || body.flowSurface ||
      body.controlPlacement || body.fieldControls || body.bottomRule || body.leadingRule) continue;
  const r = body.runs[0], s = r.style, proof = flow.naturalWrapPractice[body.id];
  const a = flow.measuredBaselinesByPage[0].find(f => f.id === body.id);
  if (!proof || proof.lines.length !== 2 || proof.wordsPerLine.length !== 2 ||
      proof.text !== r.text || !a || a.lines !== 2 || a.text !== r.text ||
      !Number.isFinite(a.baselinePt) || a.baselinePt < 270 || a.baselinePt > 728 ||
      s.bold || s.italic || s.allCaps || s.underline || s.backgroundColor || s.trackingPt ||
      s.baselineLiftHalfPt || s.horizontalScalePct || !/^(Arial|Trebuchet MS|Times New Roman)$/.test(s.font)) continue;
  const size = Math.round(s.sizePt * 2) / 2, physical = (availablePracticeTrack(part, rail, body) ?? 0)*72/25.4;
  if (size !== 10.5 || Math.abs(body.exactLineHeightPt - 14.55) > .08 ||
      physical < 385 || physical > 430 || !Number.isFinite(proof.sourceLanePt)) continue;
  const [first,last] = proof.lines;
  if (!first.withNext || !a.firstWidthPt || Math.abs(first.authoredAdvancePt - a.firstWidthPt) > 2 ||
      first.authoredAdvancePt < 225 || first.authoredAdvancePt > 310 ||
      last.authoredAdvancePt < 90 || last.authoredAdvancePt > first.authoredAdvancePt - 8) continue;
  const needed = Math.max(...[...first.nativeAdvancePerPt, ...last.nativeAdvancePerPt])*size + 4;
  const overflowing = Math.min(...first.withNext.nativeAdvancePerPt)*size - 4;
  if (![needed, overflowing].every(Number.isFinite) || overflowing-needed < 20 ||
      physical - overflowing < 2.5 || proof.sourceLanePt < first.authoredAdvancePt) continue;
  // Both faces must leave the next word for line two. Keep this indent a
  // paragraph property, not a line break, so the user can still edit in Word.
  const target = Math.min(overflowing, Math.max(needed, proof.sourceLanePt));
  const inset = Math.round((physical - target)*20);
  if (inset < 50 || inset > 2860) continue;
  measured.push({body,inset,linePt:body.exactLineHeightPt});
  }
  const anchor=flow.pageInkBottomMm?.[0];
  // Assume every corrected row grows by a full native line, even when it has
  // already taken two lines in one face. No pages or content are inserted.
  const reserve=measured.reduce((sum,row)=>sum+row.linePt*25.4/72,0);
  if (!measured.length || measured.length>3 || !Number.isFinite(anchor) ||
      anchor!+reserve+3>=part.page.heightMm-part.page.margins.bottom)return;
  for (const {body,inset} of measured) body.rightIndentMm = inset*25.4/1440;
}

/** Keep one actual two-line paragraph's reading seam across the native
 * first-face and fallback. Fit the same authored words, never the whole row. */
export function projectMeasuredStudioPracticePair(
  part: DocumentPart, flow: NonNullable<InteriorTextMetrics["cvPageFlow"]>,
  wordFont: "Trebuchet MS" | undefined,
) {
  if (wordFont!=="Trebuchet MS" || part.id!=="cv" || part.layout.mode!=="classic" ||
      flow.pages!==2 || flow.freeReference || !flow.naturalWrapPractice ||
      flow.measuredBaselinesByPage?.length!==2) return;
  const seam=part.blocks.findIndex(b=>b.kind==="page-break" && b.id==="cv.classic.page.2");
  if(seam<4 || part.blocks.slice(seam+1).some(b=>b.kind==="page-break"))return;
  const opening=part.blocks.slice(0,seam), section=opening.find(b=>b.id==="cv.section.erfahrung");
  if(section?.kind!=="section" || section.width!=="full" || section.contentIndentMm ||
     section.blocks.length<6 || section.blocks.length>10 || walkBlocks(opening).some(b=>b.kind==="image"))return;
  for(const rail of walkBlocks(section.blocks)){
    if(rail.kind!=="table" || !rail.id.endsWith(".dateRail") || rail.position ||
       rail.rows.length!==1 || rail.rows[0].cells.length!==2 ||
       rail.rows[0].cellRowSpans || rail.rows[0].spanContactColumns)continue;
    const body=rail.rows[0].cells[1].at(-1);
    if(body?.kind!=="paragraph" || !body.id.endsWith(".description") || body.rightIndentMm ||
       body.role!=="body" || body.align!=="left" || body.list || body.flowSurface ||
       body.runs.length!==1 || Math.round((body.exactLineHeightPt??0)*20)!==263)continue;
    const e=flow.naturalWrapPractice[body.id], run=body.runs[0], style=run.style;
    const a=flow.measuredBaselinesByPage[0].find(f=>f.id===body.id);
    if(!e || !a || e.text!==run.text || a.text!==run.text || a.lines!==2 || e.lines.length!==2 ||
       style.horizontalScalePct!==98 || style.sizePt!==10.5 || style.trackingPt)continue;
    const native=(availablePracticeTrack(part,rail,body)??0)*72/25.4;
    const [first,last]=e.lines;
    if(!first.withNext || native<220 || native>240 || Math.abs(e.sourceLanePt-native)>10 ||
       first.authoredAdvancePt<195 || first.authoredAdvancePt>235 ||
       [first.nativeAdvancePerPt,last.nativeAdvancePerPt,first.withNext.nativeAdvancePerPt]
         .some(w=>w.length!==2 || w.some(x=>!Number.isFinite(x)||x<=0)))continue;
    const fits=Math.max(...first.nativeAdvancePerPt,...last.nativeAdvancePerPt)*10.5;
    const overflow=Math.min(...first.withNext.nativeAdvancePerPt)*10.5;
    // Existing width must actually split the two fonts. Match the next-word
    // threshold as well as the new line capacity, including native rounding.
    const shorter=Math.min(...first.nativeAdvancePerPt)*10.5;
    if (shorter*.98>native || fits*.98<native+2 || overflow*.98<native+2)continue;
    const scale=[96,95,94,93,92].find(pct=>fits*pct/100<=native-.5 &&
      overflow*pct/100>=native+2.5);
    if(scale!==undefined) {
      if(style.baselineLiftHalfPt===undefined)
        run.style={...style,horizontalScalePct:scale};
      else adoptVerifiedStudioPairWidth(body,scale);
    }
  }
}

/** Existing editable portrait-side content already owns two native lines.
 * A measured common right inset keeps the first native face from taking one
 * extra word, while leaving the fallback's established line and all styling. */
export function projectMeasuredLeftPortraitPracticePair(
  part: DocumentPart, flow: NonNullable<InteriorTextMetrics["cvPageFlow"]>,
  wordFont: "Trebuchet MS" | undefined,
) {
  if (wordFont!=="Trebuchet MS" || part.id!=="cv" || part.layout.mode!=="sidebar" ||
      part.layout.side!=="left" || flow.pages!==2 || flow.freeReference ||
      !flow.sidebarNaturalWrapPractice || flow.measuredBaselinesByPage?.length!==2) return;
  const lane=firstSidebarMainLane(part);
  if(!lane)return;
  const section=walkBlocks(lane.blocks).find(b=>b.id==="cv.section.erfahrung");
  if(section?.kind!=="section" || section.width!=="full" || section.contentIndentMm)return;
  const candidates:{p:Paragraph;inset:number}[]=[];
  for(const rail of walkBlocks(section.blocks)){
    if(rail.kind!=="table" || !rail.id.endsWith(".dateRail") || rail.position ||
       rail.rows.length!==1 || rail.rows[0].cells.length!==2 ||
       rail.rows[0].cellRowSpans || rail.rows[0].spanContactColumns)continue;
    const body=rail.rows[0].cells[1].at(-1);
    if(body?.kind!=="paragraph" || !body.id.endsWith(".description") || body.rightIndentMm ||
       body.role!=="body" || body.align!=="left" || body.list || body.flowSurface ||
       body.runs.length!==1 || body.firstPracticeInkPhase!=="left-two" ||
       Math.round((body.exactLineHeightPt??0)*20)!==290)continue;
    const e=flow.sidebarNaturalWrapPractice[body.id], run=body.runs[0], style=run.style;
    const a=flow.measuredBaselinesByPage[0].find(f=>f.id===body.id);
    if(!e || !a || e.text!==run.text || a.text!==run.text || a.lines!==2 || e.lines.length!==2 ||
       style.horizontalScalePct || Math.round(style.sizePt*2)!==21 || style.trackingPt ||
       style.baselineLiftHalfPt!==2)continue;
    const track=(availablePracticeTrack(part,rail,body,lane.laneMm)??0)*72/25.4;
    const [first,last]=e.lines;
    if(!first.withNext || track<254 || track>272 || Math.abs(e.sourceLanePt-track)>9 ||
       first.authoredAdvancePt<204 || first.authoredAdvancePt>240 ||
       [first.nativeAdvancePerPt,last.nativeAdvancePerPt,first.withNext.nativeAdvancePerPt]
         .some(w=>w.length!==2 || w.some(x=>!Number.isFinite(x)||x<=0)))continue;
    const fill=Math.max(...first.nativeAdvancePerPt,...last.nativeAdvancePerPt)*10.5;
    const [narrow,wide]=first.withNext.nativeAdvancePerPt.map(x=>x*10.5).sort((a,b)=>a-b);
    if(narrow>track+1.25 || wide<track+5 || track-fill<10)continue;
    const wanted=Math.min(track-5,narrow-3.5);
    const inset=Math.round((track-wanted)*20);
    if(wanted<fill+4 || inset<90 || inset>280)continue;
    candidates.push({p:body,inset});
  }
  if(candidates.length!==1)return;
  for(const {p,inset} of candidates)p.rightIndentMm=inset*25.4/1440;
}

/** Reconcile a plain school section's observed shared date/value axis.
 * Move left and right indents by opposite twip amounts, preserving the
 * width and therefore both native font paths' wrap decisions. */
export function projectMeasuredSchoolDateRail(
  part: DocumentPart,
  flow: NonNullable<InteriorTextMetrics["cvPageFlow"]>,
) {
  if(part.id!=="cv"||part.layout.mode!=="classic"||flow.pages!==1||flow.freeReference||
      !flow.measuredBaselines?.length)return;
  const measured=new Map(flow.measuredBaselines.map(x=>[x.id,x]));
  if(measured.size!==flow.measuredBaselines.length)return;
  const section=part.blocks.find(x=>x.id==="cv.section.schule");
  if(section?.kind!=="section"||section.width!=="full"||section.startPage!==1||section.contentIndentMm)return;
  const all=walkBlocks(section.blocks).filter(x=>x.kind==="table"&&x.id.endsWith(".dateRail"));
  if(all.length!==2)return;
  const fits:{row:Paragraph,original:number,target:number;rail:number}[]=[];
  const point=72/25.4,pageWidth=part.page.widthMm-part.page.margins.left-part.page.margins.right;
  const norm=(x:string)=>x.trim().replace(/\s+/gu," ").normalize("NFC");
  for(const table of all){
    if(table.kind!=="table"||table.position||table.indentMm||table.widths.length!==2||
        !table.columnWidthsMm||table.decoration?.paddingXMm||table.rows.length!==1)return;
    const row=table.rows[0];
    if(row.cells.length!==2||row.cellDecorations||row.cellRowSpans||row.spanContactColumns||
       row.cells[0].length!==1||row.cells[1].length<2||row.cells[1].length>3)return;
    const [date]=row.cells[0], values=row.cells[1];
    if(date.kind!=="paragraph"||date.runs.length!==1||date.indentMm||date.flowSurface)return;
    const authoredDate=measured.get(date.id);
    if(!authoredDate||authoredDate.lines!==1||!Number.isFinite(authoredDate.xPt)||norm(authoredDate.text)!==norm(date.runs[0].text))return;
    const [dateMm,valMm]=tableColumnWidths(table,table.widthMm??pageWidth);
    if(![dateMm,valMm].every(Number.isFinite)||dateMm<25||dateMm>30||valMm<125)return;
    for(const v of values){
      if(v.kind!=="paragraph"||v.runs.length!==1||v.align!=="left"||v.list||v.flowSurface||v.rightIndentMm||
        Math.abs((v.indentMm??0)-5)>.05||
        !/^cv[.]entry[.]schule:[^.]+[.](title|description|place)$/.test(v.id))return;
      const web=measured.get(v.id);
      if(!web||web.lines!==1||!Number.isFinite(web.xPt)||norm(web.text)!==norm(v.runs[0].text))return;
      const sourceRail=(web.xPt!-authoredDate.xPt!)/point;
      const target=Math.round((sourceRail-dateMm)*1440/25.4);
      const original=Math.round(v.indentMm!*1440/25.4);
      if(target<40||target>144||original-target<125||original-target>218)return;
      fits.push({row:v,original,target,rail:sourceRail});
    }
  }
  if(fits.length<4||Math.max(...fits.map(x=>x.rail))-Math.min(...fits.map(x=>x.rail))>.38)return;
  const target=Math.round(fits.reduce((a,x)=>a+x.target,0)/fits.length);
  for(const p of fits){
    p.row.indentMm=target*25.4/1440;
    p.row.rightIndentMm=(p.original-target)*25.4/1440;
  }
}

/** Recover the visible left starts of a native two-page CV's dated rows.
 * Read each authored axis separately; the date, body and headings need not
 * have the same offset. No fixed indents or typography changes are needed. */
export function projectObservedOpeningDatedOrigins(
  part: DocumentPart, flow: NonNullable<InteriorTextMetrics["cvPageFlow"]>,
) {
  const source=flow.measuredBaselinesByPage?.[0];
  if(part.id!=="cv"||part.layout.mode!=="classic"||flow.pages!==2||flow.freeReference||
     flow.measuredBaselinesByPage?.length!==2||!source)return;
  const fields=new Map(source.map(f=>[f.id,f]));
  if(fields.size!==source.length)return;
  const mmToPt=72/25.4, page=part.page.widthMm-part.page.margins.left-part.page.margins.right;
  const sections=part.blocks.filter(b=>b.id==="cv.section.schule"||b.id==="cv.section.erfahrung");
  if(sections.length!==2)return;
  const edits: {p:Paragraph; indent:number; column:number; delta:number}[]=[];
  const newWidths: {rail:TableBlock; dateMm:number}[]=[];
  for(const sec of sections) {
    if(sec.kind!=="section"||sec.width!=="full"||sec.startPage!==1||sec.contentIndentMm)return;
    const rails=walkBlocks(sec.blocks).filter(b=>b.kind==="table"&&b.id.endsWith(".dateRail"));
    if(rails.length!==sec.blocks.length||rails.length<1)return;
    for(const rail of rails) {
      if(rail.kind!=="table"||rail.position||rail.indentMm||!rail.columnWidthsMm||
         rail.decoration?.paddingXMm!==0||rail.rows.length!==1||rail.widths.length!==2)return;
      const row=rail.rows[0];
      if(row.cellDecorations||row.cellRowSpans||row.spanContactColumns||row.cells.length!==2||
         row.cells[0].length!==1||row.cells[1].length<2||row.cells[1].length>3)return;
      const widths=tableColumnWidths(rail,rail.widthMm??page);
      if(widths[0]<20||widths[0]>30||widths[1]<120||
         rail.columnWidthsMm[0]!==widths[0]||rail.columnWidthsMm[1]!==null)return;
      let dateShift=0;
      for(const [column,paragraphs] of row.cells.entries()) for (const p of paragraphs) {
        if(p.kind!=="paragraph"||p.align!=="left"||p.list||p.flowSurface||p.rightIndentMm||
           !p.exactLineHeightPt||p.runs.length!==1)return;
        const f=fields.get(p.id), run=p.runs[0], style=run.style;
        if(!f||f.lines!==1||f.xPt==null||!f.firstWidthPt||!Number.isFinite(f.xPt)||
           f.text.trim().normalize("NFC")!==run.text.trim().normalize("NFC"))return;
        const actual=(part.page.margins.left+(column?widths[0]:0)+(p.indentMm??0))*mmToPt;
        const delta=Math.round((f.xPt-actual)*20);
        if(delta<30||delta>90)return;
        if (column===0) {
          // Preserve the native date lane by transferring this inset from the body cell.
          dateShift=delta/20/mmToPt;
          newWidths.push({rail,dateMm:widths[0]+dateShift});
          edits.push({p,indent:(p.indentMm??0)+dateShift,column,delta});
          continue;
        }
        const proposedIndent=(p.indentMm??0)+delta/20/mmToPt-dateShift;
        if(proposedIndent<0||proposedIndent>6)return;
        const predicted=(style.bold?cvPinnedBoldWordAdvance(run.text):cvPinnedRegularWordAdvance(run.text));
        if(!predicted)return;
        const capacity=(widths[column]-dateShift-proposedIndent)*mmToPt;
        const width=Math.max(...predicted.map(f=>f.full))*Math.round(style.sizePt*2)/2*
          (style.horizontalScalePct??100)/100+Math.max(0,style.trackingPt??0)*run.text.length;
        if(Math.max(width*(style.italic?1.105:1),f.firstWidthPt)+3>capacity)return;
        edits.push({p,indent:proposedIndent,column,delta});
      }
    }
  }
  if(edits.length<16)return;
  for(const col of [0,1]) {
    const group=edits.filter(e=>e.column===col);
    if(!group.length||Math.max(...group.map(e=>e.delta))-Math.min(...group.map(e=>e.delta))>5)return;
  }
  for(const {rail,dateMm} of newWidths)rail.columnWidthsMm=[dateMm,null];
  for(const {p,indent} of edits)p.indentMm=indent;
}

/** Keep a native practice paragraph on its two observed editable lines
 * when the first installed face otherwise collapses the authored break. */
export function projectObservedWidePracticeWrap(
  part: DocumentPart, flow: NonNullable<InteriorTextMetrics["cvPageFlow"]>,
) {
  const page = flow.measuredBaselinesByPage?.[0];
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.pages !== 2 ||
      flow.freeReference || !page || !flow.naturalWrapPractice ||
      flow.measuredBaselinesByPage?.length !== 2) return;
  const breaks = part.blocks.flatMap((b,i) =>
    b.kind === "page-break" && b.id === "cv.classic.page.2" ? [i] : []);
  if (breaks.length !== 1) return;
  const sec = part.blocks.slice(0,breaks[0]).at(-1);
  if (sec?.kind !== "section" || sec.id !== "cv.section.erfahrung" ||
      sec.startPage !== 1 || sec.width !== "full" || sec.contentIndentMm ||
      sec.blocks.length < 6 || sec.blocks.length > 10) return;
  const fields = new Map(page.map(f=>[f.id,f]));
  if (fields.size !== page.length) return;
  const mapped = sec.blocks.map(entry => {
    if (entry.kind !== "entry" || entry.blocks.length !== 1) return;
    const rail = entry.blocks[0];
    if (rail.kind !== "table" || rail.id !== entry.id + ".dateRail" || rail.position ||
        rail.rows.length !== 1 || rail.rows[0].cells.length !== 2 ||
        rail.rows[0].cellDecorations || rail.rows[0].cellRowSpans ||
        rail.rows[0].spanContactColumns || rail.rows[0].cells[1].length !== 3) return;
    const field = rail.rows[0].cells[1].at(-1), authored = fields.get(entry.id+".description");
    if (field?.kind !== "paragraph" || field.id !== authored?.id || !authored ||
        field.role !== "body" || field.align !== "left" || field.runs.length !== 1 ||
        field.list || field.flowSurface || !Number.isFinite(authored.baselinePt) ||
        authored.text.trim() !== field.runs[0].text.trim()) return;
    return {rail,field,authored};
  });
  if (mapped.some(v=>!v || ![1,2].includes(v.authored.lines))) return;
  const wrapped = mapped.filter(v=>v?.authored.lines===2);
  if(wrapped.length!==1) return;
  const {rail,field,authored}=wrapped[0]!;
  const last = mapped.at(-1)?.authored;
  if (!last || part.page.heightMm*72/25.4-last.baselinePt-(last.lines-1)*14.55-6 < 80 ||
      Math.round((field.exactLineHeightPt??0)*20)!==291 || field.rightIndentMm)
    return;
  const n = field.runs[0].style;
  if (n.bold || n.italic || n.underline || n.allCaps || n.trackingPt ||
      n.horizontalScalePct || n.baselineLiftHalfPt || Math.round(n.sizePt*2)!==21) return;
  const proof = flow.naturalWrapPractice[field.id];
  if (!proof || proof.text !== authored.text.trim() || proof.lines.length!==2 ||
      proof.wordsPerLine[1]<2 || !proof.lines[0].withNext) return;
  const lane = availablePracticeTrack(part,rail,field);
  const whole = cvRegularNativeAdvance(proof.text);
  if (!lane || !whole || whole.length!==2 || authored.firstWidthPt==null) return;
  const lanePt = lane*72/25.4, size=10.5;
  const least = Math.min(...whole.map(f=>f.full))*size;
  const lo = Math.max(...proof.lines.flatMap(line=>line.nativeAdvancePerPt))*size;
  const hi = Math.min(...proof.lines[0].withNext.nativeAdvancePerPt)*size;
  if (lanePt<401 || lanePt>416 || least>lanePt+2 || least<lanePt-7 ||
      Math.abs(authored.firstWidthPt-lo)>5 || hi-lo<25 || hi>=lanePt-30) return;
  const target=hi-6;
  const inset=lanePt-target;
  if (inset<60 || inset>100) return;
  field.rightIndentMm=Math.round(inset*20)*25.4/1440;
}
