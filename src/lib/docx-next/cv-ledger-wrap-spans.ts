import { cvPinnedRegularWordAdvance } from "./cv-regular-advance";
import type { CvAuthoredNaturalWrap } from "./cv-two-line-reading.browser";

type Option = { scale: number; tracking: number; width: number[]; start: number[]; cost: number };
type Path = { first: Option; items: Option[]; cost: number };

/** Fit three measured editable segments with no authored hard breaks or
 * altered characters. Both pinned native metric faces must support each
 * word boundary with the same lane and a physical rounding allowance. */
export function planReservedLedgerWrapSpans(proof: CvAuthoredNaturalWrap, lane: number, count: 3 | 4 = 3) {
  const size = 8.5;
  if (!Number.isFinite(lane) || lane < 395 || lane > 405 ||
      !Number.isFinite(proof.sourceLanePt) || Math.abs(lane-proof.sourceLanePt) > 4 ||
      proof.lines.length !== count || proof.wordsPerLine.length !== count ||
      proof.text.length < 245 || proof.text.length > 350 ||
      /[\r\n\t\u00a0\u00ad]| {2,}/u.test(proof.text)) return;
  const words = proof.text.split(" ");
  if (proof.wordsPerLine.some((n,i) => !Number.isInteger(n) || n < (count===4 && i===count-1 ? 2 : 8) || n > 18) ||
      proof.wordsPerLine.reduce((a,b) => a+b,0) !== words.length) return;
  let start=0;
  const texts=proof.wordsPerLine.map(n => {
    const text=words.slice(start,start+n).join(" ");
    start+=n;
    return text;
  });
  const data=texts.map((text,i) => {
    const ink=cvPinnedRegularWordAdvance(text);
    const prefix=cvPinnedRegularWordAdvance(" "+text.split(" ")[0]);
    const line=proof.lines[i];
    if (!ink || !prefix || line.graphemes!==Array.from(text).length ||
        !Number.isFinite(line.authoredAdvancePt) || line.authoredAdvancePt<(count===4 && i===count-1 ? 45 : 340) ||
        line.authoredAdvancePt>proof.sourceLanePt+1 ||
        ink.some((f,j) => Math.abs(f.full-line.nativeAdvancePerPt[j])>.00001)) return;
    return { ink, prefix, count: line.graphemes, firstCount: Array.from(text.split(" ")[0]).length,
      target: line.authoredAdvancePt };
  });
  if (!data.every(Boolean)) return;
  let best: { items: Option[]; cost: number; insetTwips: number } | undefined;
  for (let cap=Math.floor(lane); cap >= Math.floor(lane)-(count===4 ? 12 : 4); cap--) {
    const options=data.map(item => {
      const row=item!;
      const out: Option[]=[];
      for (let scale=90;scale<=105;scale++) for (let tracking=-4;tracking<=4;tracking++) {
        const width=row.ink.map(f => f.full*size*scale/100+(row.count-1)*tracking/20);
        if (Math.max(...width)>cap-1.4 || Math.max(...width.map(w=>Math.abs(w-row.target)))>36) continue;
        const start=row.prefix.map(f=>f.full*size*scale/100+row.firstCount*tracking/20);
        const error=width.reduce((a,z)=>a+Math.abs(z-row.target),0)/2;
        out.push({scale,tracking,width,start,cost:error+Math.abs(100-scale)*.18+Math.abs(tracking)*.22});
      }
      return out;
    });
    let paths:Path[]=options[count-1].map(v => ({first:v,items:[v],cost:v.cost}));
    for (let i=count-2;i>=0;i--) {
      const next: Path[]=[];
      for (const v of options[i]) {
        let chosen:Path|undefined;
        for (const prev of paths) {
          if (!v.width.every((w,j)=>w+prev.first.start[j]>cap+1.4)) continue;
          const cost=v.cost+prev.cost+Math.abs(v.scale-prev.first.scale)*.20+
            Math.abs(v.tracking-prev.first.tracking)*.13;
          if (!chosen || cost<chosen.cost) chosen={first:v,cost,items:[v,...prev.items]};
        }
        if (chosen) next.push(chosen);
      }
      paths=next;
    }
    for (const {items,cost} of paths) {
      const combined=cost+.1*(lane-cap);
      if (!best || combined<best.cost)
        best={items,cost:combined,insetTwips:Math.round((lane-cap)*20)};
    }
  }
  if (!best) return;
  return { insetTwips:best.insetTwips,
    spans:texts.map((text,i)=>({text:text+(i<texts.length-1?" ":""),
      scale:best!.items[i].scale,tracking:best!.items[i].tracking})) };
}
