import type { DocumentPart, Paragraph } from "./model";
import { cvPinnedBoldWordAdvance } from "./cv-bold-advance";
import { twips } from "./xml";

export type CvStockNameInk = {
  text: string; sizePt: number; widthPt: number; ascentPt: number; advancePerPt: number[];
};
export function validReservedStockNameOptics(name: Paragraph): boolean {
  const pitch = Math.round((name.exactLineHeightPt ?? 0) * 20);
  if (name.id !== "cv.person.name" || name.role !== "heading" || name.align !== "left" ||
    ![640, 580].includes(pitch) || name.beforeMm || name.list || name.flowSurface ||
    name.runs.length !== 3 || name.runs[1].text !== " ") return false;
  const size = pitch === 640 ? 64 : 58, lift = pitch === 640 ? -2 : -7;
  return name.runs.every(({style:s}) => Math.round(s.sizePt * 2) === size &&
    s.baselineLiftHalfPt === lift && !s.italic && s.bold && !s.allCaps &&
    /^[0-9A-F]{6}$/.test(s.color) && s.trackingPt !== undefined && s.trackingPt <= -.49 &&
    s.trackingPt >= -1.11 && (s.horizontalScalePct ?? 100) >= 90 && (s.horizontalScalePct ?? 100) <= 93);
}

/** Keep the actual Word font and exact paragraph height. Fit the native
 * editable name ink within a previously reserved stock opening line. */
export function projectReservedStockNameOptics(part: DocumentPart, proof: CvStockNameInk | undefined) {
  if (!proof || part.id !== "cv" || part.layout.mode !== "classic" ||
    ![proof.sizePt, proof.widthPt, proof.ascentPt].every(Number.isFinite) ||
    proof.sizePt < 31.5 || proof.sizePt > 33.3 || proof.widthPt < 102 || proof.widthPt > 145 ||
    proof.ascentPt < 27 || proof.ascentPt > 30 || proof.advancePerPt.length !== 2 ||
    proof.advancePerPt.some((v) => !Number.isFinite(v) || v <= 0)) return;
  const p = part.blocks.find((p) => p.id === "cv.person.name");
  if (p?.kind !== "paragraph" || p.runs.length !== 3 || p.stockSafeNameOptics ||
    p.runs.map((r) => r.text).join("").trim() !== proof.text || p.indentMm ||
    p.rightIndentMm || p.measuredInlineRule || p.bottomRule || p.leadingRule || p.ruleColor) return;
  const pitch = Math.round((p.exactLineHeightPt ?? 0) * 20);
  const stock = pitch === 640 && twips(p.afterMm) >= 36 && twips(p.afterMm) <= 54;
  const compact = pitch === 580 && twips(p.afterMm) >= 94 && twips(p.afterMm) <= 104;
  if (!stock && !compact) return;
  const size = stock ? 32 : 29;
  const lift = stock ? -2 : -7;
  const priorLift = stock ? undefined : -3;
  if (p.runs.some(({style:s}) => s.baselineLiftHalfPt !== priorLift || s.horizontalScalePct !== undefined ||
      !/^(Arial|Trebuchet MS)$/.test(s.font) || Math.round(s.sizePt * 2) !== 2*size) ||
    (stock ? size * 1.069 - proof.ascentPt < 5.1 : size * 1.069 - proof.ascentPt < 1.9)) return;
  const letters = Array.from(proof.text).length;
  const nativeWidth = size * (.65 * proof.advancePerPt[0] + .35 * proof.advancePerPt[1]) +
    (p.runs[0].style.trackingPt ?? 0) * letters;
  const fit = proof.widthPt / nativeWidth;
  if (fit < .66 || fit > .98) return;
  const pct = Math.max(90, Math.min(93, Math.round(fit * 100)));
  const runs = p.runs.map((r) => ({ ...r, style: {...r.style, horizontalScalePct:pct, baselineLiftHalfPt:lift} }));
  if (!validReservedStockNameOptics({...p,runs})) return;
  p.stockSafeNameOptics = true;
  p.runs = runs;
}

/** In Brief's roomy stock opening both native faces can set a long
 * single-line name substantially wider than the authored text. Fit the
 * existing editable runs without modifying size, baseline or paragraph. */
export function projectReservedBriefNameAdvance(part: DocumentPart, proof: CvStockNameInk | undefined) {
  if (!proof || part.id !== "cv" || part.layout.mode !== "classic" ||
    ![proof.sizePt, proof.widthPt, proof.ascentPt].every(Number.isFinite) ||
    proof.sizePt < 32 || proof.sizePt > 33 || proof.widthPt < 143 ||
    proof.widthPt > 228 || proof.advancePerPt.length !== 2 ||
    proof.advancePerPt.some((x) => !Number.isFinite(x) || x <= 0)) return;
  const name = part.blocks.find((p) => p.id === "cv.person.name");
  if (name?.kind !== "paragraph" || name.align !== "left" || name.role !== "heading" ||
    Math.round((name.exactLineHeightPt ?? 0) * 20) !== 664 ||
    twips(name.afterMm) < 148 || twips(name.afterMm) > 184 ||
    name.beforeMm || name.indentMm || name.rightIndentMm || name.flowSurface ||
    name.leadingRule || name.bottomRule || name.ruleColor || name.measuredInlineRule ||
    name.runs.length !== 3 || name.runs[1].text !== " " ||
    name.runs.map(({ text }) => text).join("") !== proof.text ||
    name.runs.some(({ style }) => !style.bold || style.italic || style.allCaps ||
      Math.round(style.sizePt * 2) !== 64 || Math.round((style.trackingPt ?? 0) * 20) !== -10 ||
      style.horizontalScalePct !== undefined || style.baselineLiftHalfPt !== undefined ||
      !/^(Arial|Trebuchet MS)$/.test(style.font))) return;
  const track = (Array.from(proof.text).length - 1) * .5;
  const native = proof.advancePerPt.map((x) => 32 * x - track);
  if (native.some((x) => x < proof.widthPt + 7 || x > proof.widthPt * 1.3)) return;
  const ratio = proof.widthPt / (.65 * native[0] + .35 * native[1]);
  if (ratio < .83 || ratio > .95) return;
  const pct = Math.max(90, Math.min(95, Math.round(ratio*100)));
  for (const run of name.runs) run.style = { ...run.style, horizontalScalePct:pct };
}

/** Balance long single-line bold name ink across both Word faces. The reserved
 * 32-point line box and the rest of the document must stay untouched. */
export function projectLongClassicStockNameSize(part:DocumentPart, proof:CvStockNameInk|undefined) {
  if(!proof || part.id!=="cv" || part.layout.mode!=="classic" ||
      ![proof.sizePt,proof.widthPt,proof.ascentPt].every(Number.isFinite) ||
      proof.sizePt<30 || proof.sizePt>34.5 || proof.widthPt<146 || proof.widthPt>245 ||
      proof.ascentPt<26 || proof.ascentPt>33 || proof.advancePerPt.length!==2 ||
      proof.advancePerPt.some(x=>!Number.isFinite(x)||x<=0))return;
  const p=part.blocks.find(x=>x.id==="cv.person.name");
  if(p?.kind!=="paragraph" || p.align!=="left" || p.role!=="heading" ||
     Math.round((p.exactLineHeightPt??0)*20)!==640 || p.beforeMm || p.indentMm || p.rightIndentMm ||
     p.flowSurface || p.measuredInlineRule || p.bottomRule || p.leadingRule || p.ruleColor ||
     p.runs.length!==3 || p.runs[1].text!==" " || p.runs.map(r=>r.text).join("")!==proof.text ||
     ![39,51].includes(twips(p.afterMm)) || p.runs.some(({style:s})=>!s.bold || s.italic || s.allCaps ||
      typeof s.trackingPt!=="number" || s.trackingPt<-.76 || s.trackingPt>-.54 ||
      s.horizontalScalePct || s.baselineLiftHalfPt || s.backgroundColor || Math.round(s.sizePt*2)!==64))
    return;
  const size=30.5;
  const pinned=cvPinnedBoldWordAdvance(proof.text);
  if (!pinned) return;
  const tracking=p.runs[0].style.trackingPt!*(Array.from(proof.text).length-1);
  const widths=pinned.map(face=>size*face.full+tracking);
  const lane=(part.page.widthMm-part.page.margins.left-part.page.margins.right)*72/25.4;
  if (!Number.isFinite(lane) ||
      widths.some(x=>x<proof.widthPt-3 || x>Math.min(lane*.65,proof.widthPt*1.28))) return;
  for(const r of p.runs)r.style={...r.style,sizePt:size};
}
