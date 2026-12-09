import { cvPinnedBoldWordAdvance } from "./cv-bold-advance";
import type { InteriorTextMetrics } from "./interior-metrics";
import { walkBlocks, type DocumentPart, type Paragraph } from "./model";
import { twips } from "./xml";

type Flow = NonNullable<InteriorTextMetrics["cvPageFlow"]>;
const NAME = "cv.person.name";

type StockNameProfile = {
  after: number; pitch: number; halfSize: number; track: number;
  phase?: number; nativeGap?: readonly [number,number]; titleLead?: readonly [number,number]; x: readonly [number, number]; minWidth: number; maxPhaseGap: number; minPhaseGap?: number;
};
const compactNameProfile: StockNameProfile = {
  after:128,pitch:580,halfSize:58,track:-20,phase:-2,nativeGap:[3,2],x:[56,57],
  minWidth:112,minPhaseGap:20.65,maxPhaseGap:21.35,
};

const prismPortraitNameProfile: StockNameProfile = {
  ...compactNameProfile, after:133, x:[150.5,151.5], phase:-8, minWidth:130,
};

const profiles: Readonly<Record<string, StockNameProfile>> = {
  warm2: {...compactNameProfile,x:[62,63]},
  warm3: compactNameProfile,
  prism: compactNameProfile,
  orbit: compactNameProfile,
  ribbon: compactNameProfile,
  sunrise: {after:141,pitch:640,halfSize:64,track:-23,phase:-2,nativeGap:[3,2],x:[47,50],minWidth:125,maxPhaseGap:26},
  studio3: {after:110,pitch:500,halfSize:50,track:-11,phase:-2,x:[55,58],minWidth:85,maxPhaseGap:26,titleLead:[30,34]},
  gallery: {after:28,pitch:640,halfSize:64,track:-23,phase:-4,x:[55,58],minWidth:135,maxPhaseGap:26},
  horizon: {after:141,pitch:640,halfSize:64,track:-23,phase:-2,x:[47,50],minWidth:135,maxPhaseGap:26},
  glow: {after:141,pitch:640,halfSize:64,track:-23,phase:-4,x:[47,50],minWidth:110,maxPhaseGap:26},
  verlauf2: {after:12,pitch:755,halfSize:65,track:-23,x:[47,50],minWidth:106,maxPhaseGap:26},
  verlauf3: {after:12,pitch:755,halfSize:65,track:-23,x:[47,50],minWidth:135,maxPhaseGap:26},
};
function profile(template: string): StockNameProfile | undefined {
  return Object.hasOwn(profiles, template) ? profiles[template] : undefined;
}

/** Verify that the native editable name is still in its original fixed-height track. */
function stockNameTrack(p: Paragraph, stock: StockNameProfile) {
  return p.id === NAME && p.role === "heading" && p.align === "left" &&
    twips(p.afterMm) === stock.after && p.beforeMm === 0 && !p.indentMm && !p.rightIndentMm &&
    !p.list && !p.flowSurface && !p.bottomRule && !p.leadingRule && !p.ruleColor &&
    !p.measuredInlineRule && !p.fieldControls && !p.controlPlacement &&
    Math.round((p.exactLineHeightPt ?? 0) * 20) === stock.pitch &&
    p.runs.length === 3 && p.runs[1].text === " " &&
    p.runs.every(({style:s}) => /^(Trebuchet MS|Arial)$/.test(s.font) &&
      s.bold && !s.italic && !s.allCaps && !s.underline && !s.backgroundColor &&
      Math.round(s.sizePt * 2) === stock.halfSize &&
      Math.round((s.trackingPt ?? 0) * 20) === stock.track);
}

export function validStockTwoPageNameInk(p: Paragraph, template: string): boolean {
  const stock = template==="prism" && twips(p.afterMm)===prismPortraitNameProfile.after
    ? prismPortraitNameProfile : profile(template);
  return Boolean(stock && p.stockTwoPageNameInk === true && stockNameTrack(p, stock) &&
    p.runs.every(({style:s}) => Number.isInteger(s.horizontalScalePct) &&
      s.horizontalScalePct! >= 92 && s.horizontalScalePct! <= 96 &&
      s.baselineLiftHalfPt === stock.phase));
}

/** Match the browser's single editable name line. Both office faces must be
 * wider than the measured name; neither the line box nor another row is moved. */
export function projectStockTwoPageNameInk(part: DocumentPart, flow: Flow, template: string): void {
  const stock = profile(template);
  if (!stock || part.id !== "cv" || part.layout.mode !== "classic" || flow.pages !== 2 ||
    flow.freeReference || flow.measuredBaselinesByPage?.length !== 2) return;
  const index = part.blocks.findIndex(p => p.id === NAME);
  const name = part.blocks[index], title = part.blocks[index - 1], contact = part.blocks[index + 1];
  const seam = part.blocks.filter(p => p.kind === "page-break");
  if (name?.kind !== "paragraph" || !stockNameTrack(name, stock) || name.stockTwoPageNameInk ||
    name.runs.some(({style:s}) => s.horizontalScalePct !== undefined || s.baselineLiftHalfPt !== undefined) ||
    title?.kind !== "paragraph" || title.id !== "cv.documentTitle" ||
    contact?.kind !== "section" || contact.id !== "cv.section.person" ||
    seam.length !== 1 || seam[0].id !== "cv.classic.page.2" ||
    walkBlocks(part.blocks).some(p => p.kind === "image" || p.kind === "paragraph-frame")) return;
  const measured = flow.measuredBaselinesByPage[0];
  const field = (id: string) => {
    const found = measured.filter(f => f.id === id);
    return found.length === 1 && found[0].lines === 1 ? found[0] : undefined;
  };
  const a = field(title.id), b = field(NAME), c = field("cv.person.address");
  if (!a || !b || !c || b.xPt! < stock.x[0] || b.xPt! > stock.x[1] || ![a.xPt, b.xPt, c.xPt, b.sizePt, b.firstWidthPt, b.toLastOriginPt,
    a.baselinePt, b.baselinePt, c.baselinePt].every(Number.isFinite) ||
    Math.abs(a.xPt! - b.xPt!) > .3 || Math.abs(c.xPt! - b.xPt!) > .3 ||
    (b.sizePt ?? 0) < (stock.titleLead ? 24 : 32) ||
    (b.sizePt ?? 0) > (stock.titleLead ? 26 : 33) ||
    b.baselinePt - a.baselinePt < (stock.titleLead?.[0] ?? 34) ||
    b.baselinePt - a.baselinePt > (stock.titleLead?.[1] ?? 42) || c.baselinePt - b.baselinePt < (stock.minPhaseGap ?? 21) ||
    c.baselinePt - b.baselinePt > stock.maxPhaseGap) return;
  const text = name.runs.map(r => r.text).join("");
  const count = Array.from(text).length;
  const width = b.firstWidthPt!, prefix = b.toLastOriginPt!;
  if (text !== b.text || count < 8 || count > 24 || /[\r\n\t]/.test(text) ||
    width < stock.minWidth || width > 195 || width - prefix < 4 || width - prefix > 17) return;
  const size = stock.halfSize / 2, tracking = (count - 1) * stock.track / 20;
  const native = cvPinnedBoldWordAdvance(text)?.map(
    face => ({ prefix: face.prefix * size + tracking, full: face.full * size + tracking }),
  );
  const lane = ((part.page.widthMm - part.page.margins.left - part.page.margins.right) * 72) / 25.4;
  if (!native || !Number.isFinite(lane) ||
    native.some(face => face.full < width + (stock.nativeGap?.[0] ?? 8) || face.full > Math.min(lane * .58, width + 42) ||
      face.prefix < prefix + (stock.nativeGap?.[1] ?? 7))) return;
  const percentage = Math.max(92, Math.min(96, Math.round((100 * width) / Math.min(...native.map(f => f.full)))));
  if (native.some(f => Math.abs(f.full * percentage / 100 - width) >= Math.abs(f.full - width) ||
    Math.abs(f.prefix * percentage / 100 - prefix) >= Math.abs(f.prefix - prefix))) return;
  const runs = name.runs.map(r => ({ ...r, style: { ...r.style, horizontalScalePct: percentage, baselineLiftHalfPt: stock.phase } }));
  if (!validStockTwoPageNameInk({...name, runs, stockTwoPageNameInk: true}, template)) return;
  name.stockTwoPageNameInk = true;
  name.runs = runs;
}


/** A stock Prism portrait opens with the same compact name track, but the
 * independent photo lane places its visible ink on a different baseline. */
export function projectPrismPortraitNameInk(part:DocumentPart,flow:Flow):void {
  const page=flow.measuredBaselinesByPage?.[0], stock=prismPortraitNameProfile;
  const cut=part.blocks.findIndex(b=>b.kind==="page-break"&&b.id==="cv.classic.page.2");
  if(part.id!=="cv" || part.layout.mode!=="classic" || flow.pages!==2 || !page ||
    flow.freeReference || flow.measuredBaselinesByPage?.length!==2 || cut<0 ||
    part.blocks.filter(b=>b.kind==="page-break").length!==1)return;
  const blocks=walkBlocks(part.blocks.slice(0,cut));
  const images=blocks.filter(b=>b.kind==="image");
  if(images.length!==1||images[0].id!=="cv.person.photo"||
     blocks.some(b=>b.kind==="paragraph-frame"))return;
  const name=blocks.find(b=>b.id===NAME);
  if(name?.kind!=="paragraph" || !stockNameTrack(name,stock) || name.stockTwoPageNameInk ||
    name.runs.some(r=>r.style.horizontalScalePct!==undefined || r.style.baselineLiftHalfPt!==undefined))return;
  const m=new Map(page.map(f=>[f.id,f]));
  const a=m.get("cv.documentTitle"), b=m.get(NAME), c=m.get("cv.person.address");
  if(m.size!==page.length || !a || !b || !c || [a,b,c].some(f=>f.lines!==1) ||
    !b.xPt || b.xPt<150.5 || b.xPt>151.5 ||
    Math.abs((a.xPt??0)-b.xPt)>.25 || Math.abs((c.xPt??0)-b.xPt)>.25 ||
    Math.abs((b.sizePt??0)-32.39)>.25 || Math.abs(b.baselinePt-a.baselinePt-36.21)>.5 ||
    Math.abs(c.baselinePt-b.baselinePt-20.98)>.5)return;
  const width=b.firstWidthPt, first=b.toLastOriginPt, text=name.runs.map(x=>x.text).join("");
  if(!width||!first||width<130||width>250||width-first<4||width-first>18||
     b.text!==text||text.length<8||text.length>24||/[\t\r\n]/.test(text))return;
  const track=text.length-1;
  const native=cvPinnedBoldWordAdvance(text)?.map(f=>({full:f.full*29-track,prefix:f.prefix*29-track}));
  if(!native || native.some(f=>f.full<width+3||f.full>width+42||f.prefix<first+2))return;
  const pct=Math.max(92,Math.min(96,Math.round(100*width/Math.min(...native.map(f=>f.full)))));
  if(native.some(f=>Math.abs(f.full*pct/100-width)>=Math.abs(f.full-width)||
                   Math.abs(f.prefix*pct/100-first)>=Math.abs(f.prefix-first)))return;
  const runs=name.runs.map(r=>({...r,style:{...r.style,horizontalScalePct:pct,baselineLiftHalfPt:stock.phase}}));
  if(!validStockTwoPageNameInk({...name,runs,stockTwoPageNameInk:true},"prism"))return;
  name.stockTwoPageNameInk=true;name.runs=runs;
}


type JointNameTrack = Readonly<{text: string; phase: number | undefined; width: number; template: string}>;
const jointNameWitnesses = new WeakMap<Paragraph, JointNameTrack>();
const jointNameGeometry: Readonly<Record<string, readonly [number, number, number?]>> = {
  freundlich: [58, -23], welle: [58, -15], neon: [58, -15, -6],
  aurora: [58, -20], verlauf: [58, -17, -6], cove: [58, -20],
  brief: [64, -10], blockig: [64, -23, -2],
};
const jointNamePhase = (template: string, initial: number | undefined) =>
  // In the plain Brief masthead the old position brings the fallback name
  // too close to the type label. Move only its glyphs within the fixed line.
  template === "brief" ? -4 : initial;
function jointNameTrack(p: Paragraph, template: string, width: number | undefined) {
  const profile = jointNameGeometry[template];
  const [size, track, lift] = profile ?? [];
  const pitch = Math.round((p.exactLineHeightPt ?? 0) * 20);
  return !!profile && p.id === NAME && p.role === "heading" && p.align === "left" &&
    pitch >= 550 && pitch <= 690 && !p.beforeMm && !p.indentMm && !p.rightIndentMm &&
    !p.list && !p.flowSurface && !p.leadingRule && !p.bottomRule && !p.ruleColor &&
    !p.stockTwoPageNameInk && !p.stockSafeNameOptics && !p.measuredInlineRule &&
    !p.fieldControls && !p.controlPlacement && p.runs.length === 3 && p.runs[1].text === " " &&
    p.runs.every(({style:s}) => s.bold && !s.italic && !s.allCaps && !s.underline &&
      !s.backgroundColor && /^(Arial|Trebuchet MS|Times New Roman|Cabin)$/.test(s.font) &&
      Math.round(s.sizePt * 2) === size && Math.round((s.trackingPt ?? 0) * 20) === track &&
      s.baselineLiftHalfPt === (width === undefined ? lift : jointNamePhase(template,lift)) &&
      (s.horizontalScalePct ?? 100) === (width ?? 100));
}

export function validJointStockNameWidth(p: Paragraph, template: string): boolean {
  const witness = jointNameWitnesses.get(p);
  return !!witness && witness.template === template &&
    jointNameTrack(p, template, witness.width) && p.runs.map(r => r.text).join("") === witness.text &&
    p.runs[0].style.baselineLiftHalfPt === witness.phase;
}

/** Match the measured optical width of a single editable heading in both
 * Office font paths. The surrounding line boxes, editable fields and
 * document font are unchanged, including when nudging the Brief glyphs. */
export function projectJointStockNameWidth(part: DocumentPart, flow: Flow, template: string) {
  const profile = jointNameGeometry[template];
  const page = flow.measuredBaselinesByPage?.[0];
  if (!profile || !Object.hasOwn(jointNameGeometry,template) || part.id !== "cv" ||
      part.layout.mode !== "classic" || flow.pages !== 2 || flow.freeReference ||
      flow.measuredBaselinesByPage?.length !== 2 || !page) return;
  const seam = part.blocks.findIndex(b => b.kind === "page-break" && b.pageBreakBefore);
  if (seam < 0 || part.blocks[seam].id !== "cv.classic.page.2" ||
      part.blocks.filter(b => b.kind === "page-break").length !== 1) return;
  const opening = walkBlocks(part.blocks.slice(0,seam));
  const paragraphs = opening.filter((b): b is Paragraph => b.kind === "paragraph" && b.id === NAME);
  if (paragraphs.length !== 1 || opening.some(b => b.kind === "image" || b.kind === "paragraph-frame")) return;
  const [name] = paragraphs;
  if (!jointNameTrack(name,template,undefined)) return;
  const fields = new Map(page.map(f => [f.id,f]));
  const seen = fields.get(NAME), title = fields.get("cv.documentTitle");
  if (fields.size !== page.length || !seen || !title || seen.lines !== 1 || title.lines !== 1 ||
      !seen.xPt || !title.xPt || Math.abs(seen.xPt-title.xPt) > .4 ||
      seen.baselinePt-title.baselinePt < 26 || seen.baselinePt-title.baselinePt > 50) return;
  const text = name.runs.map(r => r.text).join("");
  const count = Array.from(text).length;
  const authored = seen.toLastOriginPt, full = seen.firstWidthPt;
  if (text !== seen.text || count < 8 || count > 24 || !authored || !full ||
      authored < 80 || authored > 200 || full-authored < 3 || full-authored > 19 ||
      /[\r\n\t]/.test(text)) return;
  const size = profile[0] / 2, tracking = (count - 1) * profile[1] / 20;
  const faces = cvPinnedBoldWordAdvance(text)?.map(f => ({
    prefix: size*f.prefix+tracking, full: size*f.full+tracking,
  }));
  const lane = (part.page.widthMm - part.page.margins.left - part.page.margins.right) * 72 / 25.4;
  if (!faces || faces.length !== 2 || faces.some(f => f.full > Math.min(lane*.64,full+46) ||
      f.prefix < authored + 4 || f.full < full + 3)) return;
  const [preferred, fallback] = faces;
  const limits = template === "brief" ? [90,92] : template === "blockig" ? [94,95] : [90,94];
  const next = Math.max(limits[0], Math.min(limits[1],
    Math.round(100*authored/(.65*preferred.prefix+.35*fallback.prefix))));
  if (faces.some(f => Math.abs(f.prefix*next/100-authored) > f.prefix-authored-.4 ||
      Math.abs(f.full*next/100-full) > f.full-full-.3)) return;
  const phase = jointNamePhase(template,profile[2]);
  jointNameWitnesses.set(name,Object.freeze({text, width:next, template, phase}));
  for (const run of name.runs)
    run.style = {...run.style,horizontalScalePct:next,baselineLiftHalfPt:phase};
}
