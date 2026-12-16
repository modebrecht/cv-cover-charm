import { cvPinnedBoldWordAdvance } from "./cv-bold-advance";

export type ReferenceWordStart = Readonly<{ offset: number; advancePt: number }>;
type Proof = Readonly<{ text: string; starts: readonly ReferenceWordStart[]; widthPt: number; sizePt: number }>;

/** Reconcile only word advance on a left-anchored single line. Keep the
 * original optical size, line pitch and editability in both Word font paths. */
export function fitMeasuredReferenceName(
  proof: Proof, nativeSizePt: number, laneWidthMm: number,
): number | undefined {
  const { text, widthPt, sizePt, starts } = proof;
  if (text.length < 9 || text.length > 48 || !Number.isFinite(sizePt) ||
      !Number.isFinite(nativeSizePt) || Math.abs(sizePt - nativeSizePt) > .4 ||
      nativeSizePt < 10 || nativeSizePt > 14 || !Number.isFinite(widthPt) ||
      widthPt < 35 || widthPt > 240 || !Number.isFinite(laneWidthMm) || laneWidthMm < 36 ||
      starts.length < 2 || starts.length > 5) return;

  const words = [...text.matchAll(/[^\s]+/gu)];
  if (words.length !== starts.length + 1 || words[0]?.index !== 0 ||
      /[\n\r\t]|  /.test(text) || text.trim() !== text) return;
  for (const [i, start] of starts.entries()) {
    if (start.offset !== words[i + 1]?.index ||
        !Number.isFinite(start.advancePt) || start.advancePt < 8 || start.advancePt >= widthPt ||
        (i > 0 && start.advancePt <= starts[i - 1].advancePt)) return;
  }

  const spans = starts.map(({offset}) => cvPinnedBoldWordAdvance(text.slice(0, offset), 1));
  const total = cvPinnedBoldWordAdvance(text, 1);
  const lanePt = laneWidthMm * 72 / 25.4;
  if (!total || spans.some(x => !x) || total.some(f => f.full * nativeSizePt > lanePt - 12)) return;
  const residuals = (scale: number) =>
    [0, 1].map(face => spans.map((p, i) => p![face].full * nativeSizePt * scale / 100 - starts[i].advancePt));
  const original = residuals(100);
  const after = (v: number[]) => Math.max(...v.map(Math.abs));
  if (original.some(x => x.at(-1)! < 5.7 || x.some(v => v < -1.0)) ||
      total.some(x => x.full * nativeSizePt - widthPt < 5 || x.full * nativeSizePt > widthPt * 1.26)) return;
  let best: {pct: number; score: number} | undefined;
  for (let pct = 99; pct >= 90; pct--) {
    const corrected = residuals(pct);
    if (after(corrected[0]) > 4 || after(corrected[1]) > 9 ||
        corrected.some((v, i) =>
          after(v) > after(original[i]) - 2.5 ||
          v.some((d, j) => Math.abs(d) > Math.max(3, Math.abs(original[i][j])) + .25)
        ) ||
        total.some((x,i) => Math.abs(x.full*nativeSizePt*pct/100-widthPt) >
          Math.abs(x.full*nativeSizePt-widthPt) - (i === 0 ? 1 : .5))) continue;
    const score = corrected[0].reduce((sum, v) => sum + v*v, 0) +
      .65 * corrected[1].reduce((sum, v) => sum + v*v, 0);
    if (!best || score < best.score) best = {pct, score};
  }
  return best?.pct;
}

/** The current compact label uses narrower native glyphs than its source.
 * Bring its actual word starts toward the authored layout without resizing
 * the text, changing its baseline, entering a different lane, or widening
 * any name whose fallback face already fits. */
export function expandMeasuredCompactReferenceName(
  proof: Proof, nativeSizePt: number, laneWidthMm: number,
): number|undefined {
  const {text,starts,widthPt,sizePt}=proof;
  if(nativeSizePt!==9.5||!Number.isFinite(laneWidthMm+widthPt+sizePt)||
      sizePt<9.25||sizePt>13.5||laneWidthMm<36||widthPt<42||widthPt>135||
      text.length<9||text.length>37||/[^\S ]| {2,}/u.test(text)||text.trim()!==text||
      starts.length<2||starts.length>3)return;
  const words=[...text.matchAll(/\S+/gu)];
  if(starts.length!==words.length-1||starts.some((s,i)=>s.offset!==words[i+1]?.index||
      !Number.isFinite(s.advancePt)||s.advancePt<8||s.advancePt>=widthPt||
      (i>0&&s.advancePt<=starts[i-1].advancePt)))return;
  const prefix=starts.map(q=>cvPinnedBoldWordAdvance(text.slice(0,q.offset),1));
  const name=cvPinnedBoldWordAdvance(text,1);
  if(!name||prefix.some(x=>!x))return;
  const room=laneWidthMm*72/25.4;
  const errors=(pct:number)=>[0,1].map(face=>prefix.map((p,j)=>
    starts[j].advancePt-p![face].full*nativeSizePt*pct/100));
  const orig=errors(100);
  if(orig[0].at(-1)!<4.2 || orig[1].at(-1)!<1.7 ||
     orig.some((face,i)=>face.some(q=>q<(i===0?-.8:-1.0)))||
     name.some((f,i)=>widthPt-f.full*nativeSizePt<(i===0?4.5:1.0)||
       f.full*nativeSizePt>room-12))return;
  let best:{pct:number;score:number}|undefined;
  for(let pct=101;pct<=109;pct++){
    const e=errors(pct);
    if(e.some((v,i)=>Math.abs(v.at(-1)!)>Math.abs(orig[i].at(-1)!)-(i===0?1.2:.45)||
      v.some((q,j)=>Math.abs(q)>Math.max(Math.abs(orig[i][j])+.15,1.65)))||
      name.some((f,i)=>f.full*nativeSizePt*pct/100>room-12||
        Math.abs(widthPt-f.full*nativeSizePt*pct/100)>widthPt-f.full*nativeSizePt-(i===0?1:.3)))continue;
    const loss=.68*e[0].reduce((a,x)=>a+x*x,0)+.32*e[1].reduce((a,x)=>a+x*x,0)+(pct-100)*.06;
    if(!best||loss<best.score)best={pct,score:loss};
  }
  return best?.pct;
}

/** Still-close references need only a modest native width change, and only
 * when the measured word origins and both native fonts support it. */
export function fitMildMeasuredReferenceName(proof:Proof,nativePt:number,laneMm:number){
  const {text,starts,widthPt,sizePt}=proof;
  if(nativePt!==11.5||sizePt<12.7||sizePt>13.2||starts.length!==2||
     ![widthPt,laneMm].every(Number.isFinite)||laneMm<55||widthPt<52||widthPt>150||
     text.length<10||text.length>48||/[^\S ]| {2,}/u.test(text)||text.trim()!==text)return;
  const words=[...text.matchAll(/\S+/gu)];
  if(words.length!==3||starts.some((q,i)=>q.offset!==words[i+1].index||!Number.isFinite(q.advancePt)||
     q.advancePt<8||q.advancePt>=widthPt||(i&&q.advancePt<=starts[i-1].advancePt)))return;
  const normalized=starts.map(q=>cvPinnedBoldWordAdvance(text.slice(0,q.offset),1));
  const whole=cvPinnedBoldWordAdvance(text,1);
  if(!whole||normalized.some(n=>!n)||whole.some(f=>f.full*nativePt>laneMm*72/25.4-10))return;
  const error=(pct:number)=>[0,1].map(i=>normalized.map((parts,j)=>parts![i].full*nativePt*pct/100-starts[j].advancePt));
  const base=error(100);
  if(base[0][1]<2.7||base[0][1]>5.7||base[1][1]<4||base[1][1]>10||base.some(v=>v.some(x=>x<.25)))return;
  let best:{pct:number;score:number}|undefined;
  for(let pct=97;pct>=94;pct--){
    const d=error(pct);
    if(d.some((s,i)=>Math.abs(s[1])>base[i][1]-1.15||
      s.some((v,j)=>Math.abs(v)>Math.max(1.3,Math.abs(base[i][j])+.08))))continue;
    const score=d[0].reduce((a,x)=>a+x*x,0)+.6*d[1].reduce((a,x)=>a+x*x,0)+.02*(100-pct);
    if(!best||score<best.score)best={pct,score};
  }
  return best?.pct;
}
