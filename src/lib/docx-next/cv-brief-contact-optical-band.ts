import type { Paragraph } from "./model";
import { twips } from "./xml";
import { isStableContactRun } from "./cv-contact-row-optics";

type Sample = Readonly<{ text: string; residualPt: number; lines: number }>;
const witness = new WeakMap<Paragraph, Sample>();
const address = new Set(["cv.person.address", "cv.person.place"]);
const reach = new Set(["cv.person.phone", "cv.person.email"]);
function matchedLift(p: Paragraph, m: Sample): number | undefined {
  if (!(address.has(p.id) || reach.has(p.id)) || !isStableContactRun(p) ||
      p.runs[0].text.trim() !== m.text.trim() || m.lines!==1 ||
      m.text.trim().length < 5 || m.text.trim().length > 28 || !Number.isFinite(m.residualPt)) return;
  const s=p.runs[0].style;
  if (s.sizePt<8.8 || s.sizePt>9.8 || s.horizontalScalePct!==undefined ||
      Math.round(p.exactLineHeightPt!*20)<270 || Math.round(p.exactLineHeightPt!*20)>297) return;
  if (address.has(p.id) && twips(p.beforeMm)>=60 && twips(p.beforeMm)<=82 &&
      twips(p.afterMm)===3 && m.residualPt>=-2.65 && m.residualPt<=-2.43) return -5;
  if (reach.has(p.id) && !p.beforeMm && twips(p.afterMm)===34 &&
      m.residualPt>=-1.46 && m.residualPt<=-1.29) return -3;
}

/** Keep both exact paired contact rows intact and adjust only their editable ink. */
export function applyMeasuredBriefContactBand(rows: ReadonlyArray<{p:Paragraph;sample:Sample}>) {
  const expected=["cv.person.address","cv.person.place","cv.person.phone","cv.person.email"];
  if(rows.length!==4 || rows.some(({p},i)=>p.id!==expected[i] ||
      p.runs[0]?.style.baselineLiftHalfPt!==undefined))return;
  const values=rows.map(({p,sample})=>matchedLift(p,sample));
  if(values.some(x=>x===undefined))return;
  if(Math.abs(rows[0].sample.residualPt-rows[1].sample.residualPt)>.15 ||
     Math.abs(rows[2].sample.residualPt-rows[3].sample.residualPt)>.15)return;
  rows.forEach(({p,sample},i)=>{
    witness.set(p,Object.freeze({...sample}));
    p.runs[0].style={...p.runs[0].style,baselineLiftHalfPt:values[i]};
  });
}

export function validMeasuredBriefContactBand(p: Paragraph) {
  const s=witness.get(p);
  if (!s) return false;
  const v=matchedLift(p,s);
  return v!==undefined && p.runs[0].style.baselineLiftHalfPt===v;
}
