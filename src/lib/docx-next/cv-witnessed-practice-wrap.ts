import { cvPinnedBoldWordAdvance } from "./cv-bold-advance";
import type { InteriorTextMetrics } from "./interior-metrics";
import { tableColumnWidths } from "./layouts";
import { type DocumentPart, type Paragraph, walkBlocks } from "./model";
import { twips } from "./xml";

type Flow = NonNullable<InteriorTextMetrics["cvPageFlow"]>;

/** Project browser line ownership onto native editable dated headings. Never
 * split the run, force line breaks, change the date column or move the seam. */
export function projectWitnessedPracticeWrap(part: DocumentPart, flow: Flow) {
  const sheets = flow.measuredBaselinesByPage;
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.pages !== 2 ||
      flow.freeReference || sheets?.length !== 2) return;
  const headings = sheets.flat().filter(f => /^cv\.entry\.erfahrung:[^.]+\.title$/.test(f.id));
  const witness = new Map(headings.map(f => [f.id, f]));
  if (witness.size !== headings.length || !headings.some(f=> f.lines === 2 && f.firstLineWords)) return;
  const seams = part.blocks.filter(b => b.kind === "page-break");
  if (seams.length !== 1 || seams[0].id !== "cv.classic.page.2") return;
  const changed = new Set<string>();
  const physical = part.page.widthMm - part.page.margins.left - part.page.margins.right;
  for (const table of walkBlocks(part.blocks)) {
    if (table.kind !== "table" || !table.id.endsWith(".dateRail") || table.position ||
        table.rows.length !== 1 || table.rows[0].cells.length !== 2 ||
        table.rows[0].cellRowSpans || table.rows[0].cellDecorations) continue;
    const p = table.rows[0].cells[1][0];
    if (p?.kind !== "paragraph" || p.role !== "body" || p.align !== "left" || p.runs.length !== 1 ||
        !p.exactLineHeightPt || p.list || p.fieldControls || p.controlPlacement || p.flowSurface ||
        p.bottomRule || p.leadingRule || p.rightIndentMm) continue;
    const f = witness.get(p.id), r = p.runs[0], s = r.style;
    if (!f || f.text !== r.text || !f.firstWidthPt || !f.sizePt || ![1,2].includes(f.lines) ||
        !s.bold || s.italic || s.underline || s.allCaps || s.backgroundColor || s.baselineLiftHalfPt ||
        s.trackingPt || (s.horizontalScalePct ?? 100) !== 100 || /(^ | $|  |[\r\n\t])/u.test(r.text)) continue;
    const words = r.text.split(" ");
    const i = f.lines === 1 ? words.length : f.firstLineWords;
    if (!i || i < 2 || (f.lines === 2 && i >= words.length)) continue;
    const widths = (start: number, end: number) => cvPinnedBoldWordAdvance(words.slice(start,end).join(" "),1)?.map(m=>m.full);
    const first = widths(0,i), second = i === words.length ? [0,0] : widths(i,words.length);
    const next = i === words.length ? undefined : widths(0,i+1);
    if (!first || !second || (f.lines === 2 && !next)) continue;
    let w: number;
    try {
      [,w] = tableColumnWidths(table,table.widthMm ?? physical - (table.indentMm ?? 0));
    } catch {
      continue;
    }
    const cap = (twips(w)-2*twips(table.decoration?.paddingXMm ?? 2)-twips(p.indentMm ?? 0))/20;
    if (!Number.isFinite(cap) || cap < 200 || cap > 460) continue;
    const original = Math.round(s.sizePt*2)/2;
    if (original < 9 || original > 15) continue;
    const widest = Math.max(...first,...second);
    if (f.lines === 1 && first[0]*original < cap-1) continue;
    if (f.lines === 2 && first[0]*original < cap-4 && next && next[0]*original > cap+4 &&
        second[0]*original < cap-4) continue;
    // Bring over-compressed titles back toward the authored width, while
    // leaving a fallback reserve for wider native glyphs.
    const target = Math.min(f.firstWidthPt/first[0], (cap-2)/widest, original+2, p.exactLineHeightPt-1);
    let size = Math.max(original, Math.round(target*2)/2);
    while (size > original-1.5 && target/size < .9) size -= .5;
    const scale = Math.min(100,Math.floor(target/size*100));
    if (scale < 90 || size < 9) continue;
    const factor = size * scale/100;
    if (next && next[0]*factor < cap+2) {
      const lower = Math.max(first[0], second[0])*factor+3;
      const upper = next[0]*factor-3;
      if (upper < lower || cap < lower || second[1]*factor > upper-2) continue;
      const space = Math.min(cap,Math.max((lower+upper)/2,Math.min(upper,widest*factor+2)));
      p.rightIndentMm = Math.round((cap-space)*20)*25.4/1440;
    }
    r.style = {...s, sizePt:size, horizontalScalePct:scale === 100 ? undefined : scale};
    changed.add(p.id);
  }
  if (!changed.size) return;
  // Only project prose within a sheet that also required a title correction.
  for (const sheet of sheets) {
    if (!sheet.some(f => changed.has(f.id))) continue;
    const author = new Map(sheet.map(f => [f.id,f]));
    if (author.size !== sheet.length) continue;
    for (const rail of walkBlocks(part.blocks)) {
      if (rail.kind !== "table" || !/^cv[.]entry[.]erfahrung:[^.]+[.]dateRail$/.test(rail.id) ||
          rail.position || rail.rows.length !== 1 || rail.rows[0].cells.length !== 2 ||
          rail.rows[0].cellDecorations || rail.rows[0].cellRowSpans) continue;
      const para = rail.rows[0].cells[1][2];
      if (para?.kind !== "paragraph" || !para.id.endsWith(".description") ||
          author.get(para.id)?.lines !== 3 || author.get(para.id)?.text !== para.runs[0]?.text) continue;
      let width: number;
      try {
        [,width] = tableColumnWidths(rail,rail.widthMm ?? physical - (rail.indentMm ?? 0));
      } catch {
        continue;
      }
      fitNativeProse(para, flow, (twips(width)-2*twips(rail.decoration?.paddingXMm ?? 2)-
        twips(para.indentMm ?? 0))/20);
    }
  }
  if (sheets[1].some(f => changed.has(f.id))) restoreContinuationOrigin(part, sheets[1]);
  if (sheets[0].some(f => changed.has(f.id)))
    restoreMeasuredGaps(part, sheets[0]);
}

/** A measured natural three-line paragraph may reflow onto four lines in
 * Writer. Prefer a joint face reserve on large prose. For smaller prose,
 * centre the Trebuchet fit interval. Never split the run or reduce its size. */
function fitNativeProse(p: Paragraph, flow: Flow, cap: number) {
  if (p.runs.length !== 1 || !p.exactLineHeightPt || p.align !== "left" ||
      p.list || p.flowSurface || p.fieldControls || p.controlPlacement || p.rightIndentMm ||
      !Number.isFinite(cap) || cap < 380 || cap > 445) return;
  const run = p.runs[0], s = run.style, size = Math.round(s.sizePt*2)/2;
  if (!Number.isFinite(size) || size < 10 || size > 12 || s.bold || s.italic || s.allCaps ||
      s.underline || s.backgroundColor || s.trackingPt || s.baselineLiftHalfPt ||
      // The caller has already checked the effective Word face. Here the legacy
      // template can still hold its original stock font, before serialization.
      !["Trebuchet MS","Arial","Times New Roman"].includes(s.font) || (s.horizontalScalePct ?? 100) !== 100) return;
  const evidence = flow.multilinePractice?.[p.id], lines = evidence?.fittedLines;
  if (!evidence || evidence.text !== run.text || evidence.lines !== 3 || lines?.length !== 3 ||
      lines.some((l,i) => l.faceWidths.length !== 2 ||
        (i<2 && l.withNext?.faceWidths.length !== 2) ||
        [...l.faceWidths, ...(l.withNext?.faceWidths ?? [])].some(v => !Number.isFinite(v) || v<=0))) return;
  const hi = (cap-1)/Math.max(...lines.map(l => l.faceWidths[0]));
  const lo = (cap+1)/Math.min(...lines.slice(0,-1).map(l => l.withNext!.faceWidths[0]));
  const both = (cap-1)/Math.max(...lines.flatMap(l => l.faceWidths));
  if (hi >= size || hi <= lo) return;
  const scale = size >= 11.5 ? Math.floor(both*100/size) : Math.round((lo+hi)*50/size);
  if (scale < 90 || scale > 97) return;
  run.style = {...s, horizontalScalePct: scale};
}

type Sheet = NonNullable<Flow["measuredBaselinesByPage"]>[number];
/** For a continuation that starts directly with a wrapped dated entry, the
 * author may inset the entire pair below the native top margin. Restore the
 * shared origin once, never shift the two rails independently. */
function restoreContinuationOrigin(part: DocumentPart, sheet: Sheet) {
  const [d,t] = sheet;
  if (!d || !t || !/^cv[.]entry[.]erfahrung:[^.]+[.]date$/.test(d.id) ||
      t.id !== d.id.slice(0,-4)+"title" || d.lines !== 1 || t.lines !== 2 ||
      !Number.isFinite(d.baselinePt) || Math.abs(d.baselinePt-t.baselinePt)>2 ||
      !sheet.every(f => Number.isFinite(f.baselinePt) && f.baselinePt < 730)) return;
  const seam = part.blocks.findIndex(b=>b.kind==="page-break");
  const rail = walkBlocks(part.blocks.slice(seam+1)).find(b=>b.kind==="table");
  if (rail?.kind !== "table" || rail.position || rail.rows.length !== 1 || rail.rows[0].cells.length !== 2 ||
      rail.rows[0].cellDecorations || rail.rows[0].cellRowSpans) return;
  const [[date],[title]] = rail.rows[0].cells;
  if (date?.kind !== "paragraph" || title?.kind !== "paragraph" || date.id !== d.id || title.id !== t.id ||
      date.runs.length !== 1 || title.runs.length !== 1 || date.runs[0].text !== d.text ||
      title.runs[0].text !== t.text || date.beforeMm || title.beforeMm || !date.exactLineHeightPt) return;
  // Approximate the date baseline from its exact pitch, excluding one point
  // reserved for the descender in this compact row.
  const delta = Math.round(20*(d.baselinePt - date.exactLineHeightPt + 1)) - twips(part.page.margins.top);
  if (!Number.isFinite(delta) || delta<30 || delta>200) return;
  date.beforeMm = title.beforeMm = delta*25.4/1440;
}

/** Returning a heading to one line can expose accumulated spacing drift. Restore
 * only the repeated missing inter-row gap, witnessed on the same physical page.
 * Never adjust paragraph pitch, the last row, the seam or column geometry. */
function restoreMeasuredGaps(part: DocumentPart, sheet: NonNullable<Flow["measuredBaselinesByPage"]>[number]) {
  const source = new Map(sheet.map(f => [f.id, f]));
  if (source.size !== sheet.length || part.page.heightMm !== 297) return;
  const seam = part.blocks.findIndex(b => b.kind === "page-break");
  const rows: { start: number; height: number; tail: Paragraph }[] = [];
  for (const rail of walkBlocks(part.blocks.slice(0,seam))) {
    if (rail.kind !== "table" || !/^cv[.]entry[.]erfahrung:[^.]+[.]dateRail$/.test(rail.id)) continue;
    if (rail.position || rail.rows.length !== 1 || rail.rows[0].cells.length !== 2 ||
        rail.rows[0].cellDecorations || rail.rows[0].cellRowSpans) return;
    const body = rail.rows[0].cells[1];
    const tail = body[2];
    if (body.length !== 3 || tail?.kind !== "paragraph" || !tail.id.endsWith(".description")) return;
    const title = source.get(body[0].id);
    if (!title || !Number.isFinite(title.baselinePt)) return;
    let height = 0;
    for (const p of body) {
      const field = source.get(p.id);
      if (p.kind !== "paragraph" || !p.exactLineHeightPt || p.beforeMm || p.list || p.flowSurface ||
          !field || field.lines < 1 || field.lines > 4 || p.runs.length !== 1 ||
          p.runs[0].text !== field.text) return;
      height += Math.round(p.exactLineHeightPt*20)*field.lines + twips(p.afterMm);
    }
    rows.push({ start:title.baselinePt, height, tail });
  }
  if (rows.length < 4 || rows.length > 12) return;
  const last = rows.at(-1)!;
  const estimatedEnd = last.start + last.height/20;
  if (estimatedEnd > 790) {
    const end = (source.get(last.tail.id) as { lastBottomPt?: number } | undefined)?.lastBottomPt;
    const bodyEnd = (part.page.heightMm-part.page.margins.bottom)*72/25.4;
    if (!end || !Number.isFinite(end) || !Number.isFinite(bodyEnd) || estimatedEnd > bodyEnd-3 ||
        end <= last.start || end > bodyEnd-12 || sheet.at(-1)?.id !== last.tail.id ||
        rows.some(r=>r.tail.exactLineHeightPt! < 14 || r.tail.exactLineHeightPt! > 15)) return;
  }
  // Account for the compact cell end and the native table separator.
  const gaps = rows.slice(0,-1).map((r,i) => Math.round(20*(rows[i+1].start-r.start))-r.height-3);
  if (Math.min(...gaps) < 6 || Math.max(...gaps) > 38 ||
      Math.max(...gaps)-Math.min(...gaps) > 3 || gaps.reduce((a,b)=>a+b,0) > 340) return;
  gaps.forEach((gap,i) => {rows[i].tail.afterMm += gap*25.4/1440;});
}
