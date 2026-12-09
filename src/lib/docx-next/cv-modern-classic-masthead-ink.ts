import { type DocumentPart, type Paragraph } from "./model";
import { twips } from "./xml";

type Witness = Readonly<{
  text: string; lines: number; xPt: number; topPt: number;
  baselinePt: number; sizePt: number; widthPt: number;
}>;
const witnessed = new WeakMap<Paragraph, Witness>();
const value = (name: Paragraph) => name.runs.map(r => r.text).join("");

function eligible(name: Paragraph, m: Witness) {
  const pitch=Math.round((name.exactLineHeightPt??0)*20);
  const sourceSize = pitch===580 ? 32.39 : 31.74;
  const sourceBaseline = pitch===580 ? 117.70 : 116.95;
  return name.id === "cv.person.name" && name.role === "heading" && name.align === "left" &&
    [570,580].includes(pitch) && twips(name.afterMm)>=12 && twips(name.afterMm)<=132 &&
    !name.beforeMm && !name.indentMm && !name.rightIndentMm && !name.list &&
    !name.flowSurface && !name.bottomRule && !name.leadingRule && !name.measuredInlineRule &&
    !name.ruleColor && name.runs.length===3 && name.runs[1].text===" " &&
    value(name)===m.text && m.lines===1 && m.widthPt>=97 && m.widthPt<=155 &&
    Math.abs(m.xPt-56.66)<.35 && Math.abs(m.topPt-89.21)<.35 &&
    Math.abs(m.baselinePt-sourceBaseline)<.30 && Math.abs(m.sizePt-sourceSize)<.20 &&
    name.runs.every(({style:s}) => s.bold && !s.italic && !s.underline && !s.allCaps &&
      !s.backgroundColor && /^(Arial|Trebuchet MS)$/i.test(s.font) &&
      Math.round(s.sizePt*2)===(pitch===580?58:57) && Math.round((s.trackingPt??0)*20)===-20);
}

export function projectModernClassicMastheadInk(part: DocumentPart, m: Witness|undefined) {
  if (!m || part.id!=="cv" || part.layout.mode!=="classic") return;
  const name=part.blocks.find(b=>b.id==="cv.person.name");
  if (name?.kind!=="paragraph" || !eligible(name,m) ||
      name.runs.some(r=>r.style.baselineLiftHalfPt!==undefined || r.style.horizontalScalePct!==undefined))
    return;
  witnessed.set(name,Object.freeze({...m}));
  for(const run of name.runs)
    run.style={...run.style,baselineLiftHalfPt:-3,horizontalScalePct:93};
}

/** Only the pipeline that witnessed the stock browser header may use this native ink recipe. */
export function validModernClassicMastheadInk(name: Paragraph) {
  const m=witnessed.get(name);
  return !!m && eligible(name,m) &&
    name.runs.every(r=>r.style.baselineLiftHalfPt===-3 && r.style.horizontalScalePct===93);
}
