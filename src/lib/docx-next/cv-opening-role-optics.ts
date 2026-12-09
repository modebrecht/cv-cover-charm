import type { Paragraph } from "./model";

export type OpeningRole = "citrus" | "neon" | "klassisch" | "edel" | "pastell" | "colorful" | "edelDark" | "blockig" | "edge" | "studio" | "violetPulse" | "terracotta" | "human" | "welle" | "monoLuxe" | "sunrise" | "studio3" | "horizon" | "aurora" | "ledger" | "cove";
type Proof = Readonly<{
  cohort: OpeningRole;
  text: string;
  pitch: number;
  observedLines: 1 | 2;
  oldLift: number | undefined;
  oldWidth: number | undefined;
  lift: number;
  factor: number;
  naturalPairWidth?: number;
  edelTitleLift?: 1;
}>;
const witnessed = new WeakMap<Paragraph, Proof>();
const field = /^cv\.(?:documentTitle|person\.(?:name|address|place|phone|email|geburtsdatum)|section\.(?:schule|erfahrung)\.heading|entry\.(?:schule|erfahrung):[^.]+\.(?:date|title|place|description))$/;
const widthOf = (w: Proof) => w.naturalPairWidth ?? (w.factor === 100 ? w.oldWidth : Math.round((w.oldWidth ?? 100) * w.factor / 100));
const liftOf = (w: Proof) => w.lift === 0 && !w.edelTitleLift
  ? w.oldLift : (w.oldLift ?? 0) + w.lift + (w.edelTitleLift ?? 0);
function valid(p: Paragraph, w: Proof, applied: boolean) {
  const r = p.runs[0], s = r?.style;
  const name = p.id === "cv.person.name";
  const oldWidth = w.oldWidth ?? 100;
  const pairedDescription = (w.cohort === "studio" || w.cohort === "terracotta") && w.observedLines === 2 &&
    /^cv\.entry\.erfahrung:[^.]+\.description$/.test(p.id) &&
    w.pitch === 263 && w.factor === 100 && p.runs.length === 1 && s?.sizePt === 10.5 && !s.bold;
  const sharedTitleAdvance = /^cv\.entry\.erfahrung:[^.]+\.title$/.test(p.id) &&
    w.observedLines === 1 && w.lift === 0 && s?.bold && (
    (w.cohort === "welle" || w.cohort === "edel" || w.cohort === "pastell") &&
      w.pitch === 281 && oldWidth === 100 && w.factor === 92 && Math.round(s.sizePt * 2) === 25 ||
    w.cohort === "klassisch" && w.pitch === 281 && oldWidth === 96 && w.factor === 96 &&
      w.oldLift === 1 && Math.round(s.sizePt * 2) === 25 ||
    w.cohort === "monoLuxe" && w.pitch === 310 && oldWidth === 129 && w.factor === 91 && Math.round(s.sizePt * 2) === 21 ||
    w.cohort === "edelDark" && w.pitch === 312 && oldWidth === 129 && w.factor === 91 && Math.round(s.sizePt * 2) === 21 ||
    w.cohort === "violetPulse" && w.pitch === 310 && oldWidth === 98 && w.factor === 92 && Math.round(s.sizePt * 2) === 27);
  const edelPortraitSchool = w.cohort==="edelDark" && w.observedLines===1 &&
    /^cv[.]entry[.]schule:[^.]+[.]title$/.test(p.id) && w.pitch===312 &&
    w.oldLift===undefined && oldWidth===129 && w.factor===93 && w.lift===3 &&
    s?.bold && Math.round(s.sizePt*2)===21 && !s.trackingPt;
  const edelDenseTailTitle = w.cohort==="edelDark" && w.observedLines===1 &&
    /^cv[.]entry[.]erfahrung:[^.]+[.]title$/.test(p.id) && w.pitch===312 &&
    w.oldLift===undefined && oldWidth===129 && w.factor===93 &&
    (w.lift===-4 || w.lift===-6) && s?.bold && Math.round(s.sizePt*2)===21 && !s.trackingPt;
  const measuredRegularAdvance = w.cohort === "edelDark" &&
    w.observedLines === 1 && /^cv\.entry\.erfahrung:[^.]+\.description$/.test(p.id) &&
    w.lift === 0 && !s?.bold && w.pitch === 292 && Math.round((s?.sizePt ?? 0) * 2) === 21 &&
    oldWidth >= 90 && oldWidth <= 104 && w.factor >= 95 && w.factor <= 105 &&
    (widthOf(w) ?? 100) <= 109;
  const measuredProfileLift = w.cohort==="studio3" ? -2 : w.cohort==="horizon" ? -1 :
    w.cohort==="aurora" || w.cohort==="ledger" || w.cohort==="cove" ? 1 : null;
  const measuredPairedProfile = measuredProfileLift===null ||
    (w.observedLines===1 && /^cv[.]entry[.]erfahrung:[^.]+[.]description$/.test(p.id) &&
      w.lift===measuredProfileLift && (w.factor===99 || (w.factor===100 && oldWidth===90)) &&
      (w.cohort==="aurora" || w.cohort==="ledger" ?
        w.oldLift===1 && Math.round((s?.sizePt??0)*2)===20 && oldWidth>=95 && oldWidth<=97 :
        w.oldLift===undefined) &&
      w.pitch>=225 && w.pitch<=330 && !!s && s.sizePt>=8.5 && s.sizePt<=14 && !s.bold &&
      !s.allCaps && oldWidth>=90 && oldWidth<=108);
  const citrusSchoolDescription = w.cohort !== "citrus" ||
    (w.observedLines === 1 && /^cv[.]entry[.]schule:[^.]+[.]description$/.test(p.id) &&
      w.pitch === 254 && w.oldLift === undefined && oldWidth === 113 &&
      w.lift === 2 && w.factor === 100 && Math.round((s?.sizePt ?? 0) * 2) === 19 && !s.bold && !s.trackingPt);
  const variantDescriptionProof = w.cohort !== "human" || (w.observedLines === 1 &&
    /^cv\.entry\.erfahrung:[^.]+\.description$/.test(p.id) && w.factor === 100 &&
    w.pitch === 263 && s?.sizePt === 10.5 && !s.bold);
  const edgeName = w.cohort==="edge" && name && p.role==="heading" && w.pitch===640 &&
    w.oldLift===undefined && w.oldWidth===undefined && w.factor===100 &&
    (w.lift===-4 || w.lift===-10) && s?.bold && Math.round(s.sizePt*2)===64 &&
    p.runs.length===3 && p.runs[1].text===" " && p.runs.every(r=>Math.round((r.style.trackingPt??0)*20)===-16);
  const edgePortraitTitle = w.cohort==="edge" && w.observedLines===1 &&
    /^cv[.]entry[.]erfahrung:[^.]+[.]title$/.test(p.id) && w.pitch===310 &&
    w.oldLift===undefined && oldWidth===102 && w.factor===92 && w.lift===3 &&
    s?.bold && Math.round(s.sizePt*2)===27 && !s.trackingPt;
  const naturalPairOkay = w.naturalPairWidth === undefined || (pairedDescription &&
    w.cohort === "studio" && oldWidth === 98 && Number.isInteger(w.naturalPairWidth) &&
    w.naturalPairWidth >= 92 && w.naturalPairWidth <= 96);
  const edelTitleLiftOkay = w.edelTitleLift === undefined || (
    w.edelTitleLift === 1 && sharedTitleAdvance && w.cohort === "edelDark" && w.oldLift === undefined
      && p.role === "body" && !p.bottomRule && !p.ruleColor
  );
  return edelTitleLiftOkay && naturalPairOkay && (w.observedLines === 1 || pairedDescription) && measuredPairedProfile && citrusSchoolDescription && variantDescriptionProof && field.test(p.id) && p.align === "left" && !p.list && !p.flowSurface &&
    !p.fieldControls && !p.controlPlacement && (name ? p.runs.length >= 1 && p.runs.length <= 3 : p.runs.length === 1) && !!s &&
    p.runs.map(run => run.text).join("") === w.text && !!w.text.trim() && !/[\t\r\n]/.test(w.text) &&
    w.pitch >= 200 && w.pitch <= 900 && Math.round((p.exactLineHeightPt ?? 0) * 20) === w.pitch &&
    Number.isInteger(w.lift) && (Math.abs(w.lift) <= 3 || edgeName || edelDenseTailTitle) &&
    Number.isInteger(w.factor) && (sharedTitleAdvance || measuredRegularAdvance || edgePortraitTitle || edelPortraitSchool || w.factor >= 96 && w.factor <= 103) &&
    (w.lift !== 0 || w.factor !== 100) &&
    Number.isInteger(oldWidth) && oldWidth >= 90 && (oldWidth <= 120 || sharedTitleAdvance || edelPortraitSchool || edelDenseTailTitle) &&
    (widthOf(w) ?? 100) >= 90 && (widthOf(w) ?? 100) <= 125 &&
    Math.abs(liftOf(w) ?? 0) <= 11 &&
    p.runs.every(({ style }) =>
      style.horizontalScalePct === (applied ? widthOf(w) : w.oldWidth) &&
      style.baselineLiftHalfPt === (applied ? liftOf(w) : w.oldLift) &&
      Number.isFinite(style.sizePt) && style.sizePt >= 8 && style.sizePt <= 34 &&
      !style.backgroundColor && !style.underline && !style.italic &&
      style.font === s.font && style.sizePt === s.sizePt && style.bold === s.bold &&
      (/^(Arial|Trebuchet MS|Cabin)$/.test(style.font) ||
       (w.cohort === "klassisch" || w.cohort === "edelDark" || sharedTitleAdvance || measuredRegularAdvance) && style.font === "Times New Roman"));
}
export const canApplyOpeningRoleOptics = (p: Paragraph, w: Proof) => valid(p, w, false);
export function applyOpeningRoleOptics(p: Paragraph, w: Proof) {
  if (!canApplyOpeningRoleOptics(p, w)) return false;
  witnessed.set(p, Object.freeze({ ...w }));
  for (const run of p.runs) run.style = { ...run.style, baselineLiftHalfPt: liftOf(w), horizontalScalePct: widthOf(w) };
  return true;
}
export function validOpeningRoleOptics(p: Paragraph, template?: string) {
  const w = witnessed.get(p);
  return !!w && template === w.cohort && valid(p, w, true);
}

/** Tighten only the measured two-line Studio description. Keep the
 * native optical baseline witness already checked for this exact run. */
export function adoptVerifiedStudioPairWidth(p: Paragraph, width: number) {
  const w = witnessed.get(p);
  if (!w || w.cohort!=="studio" || w.naturalPairWidth!==undefined || !valid(p,w,true)) return;
  const updated={...w,naturalPairWidth:width};
  const run=p.runs[0];
  const previous=run.style;
  run.style={...previous,horizontalScalePct:width};
  if (!valid(p,updated,true)) { run.style=previous; return; }
  witnessed.set(p,Object.freeze(updated));
}
