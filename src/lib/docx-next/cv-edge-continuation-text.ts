import { cvPinnedBoldWordAdvance } from "./cv-bold-advance";
import { cvPinnedRegularWordAdvance } from "./cv-regular-advance";
import type { InteriorTextMetrics } from "./interior-metrics";
import { withoutContinuationOrdinal } from "./cv-neon-continuation-optics";
import { type DocumentPart, type Paragraph, type TextRun, walkBlocks } from "./model";

type Flow = NonNullable<InteriorTextMetrics["cvPageFlow"]>;
const options = {
  "sprachen.name": [275, 24, 95, true, -1, 2],
  "sprachen.level": [278, 23, 96, false, -1, 2],
  "referenzen.role": [276, 23, 95, false, 0, 1],
  "referenzen.contact": [285, 23, 95, false, 0, 1],
  "custom.title": [310, 27, 96, true, 0, 1],
  heading: [244, 21, 100, true, 0, 5],
} as const;
type Role = keyof typeof options;
type Proof = { role: Role; text: string; width: number; lift: number; pitch: number };
const witnessed = new WeakMap<Paragraph, Proof>();
const runs = new WeakMap<TextRun, Proof>();
const words = (s: string) => s.normalize("NFKC").replace(/\s+/gu, " ").trim();
function roleOf(id: string): Role | undefined {
  if (/^cv\.section\.(sprachen|hobbys|staerken|referenzen|custom:[^.]+)\.heading$/.test(id)) return "heading";
  const m = /^cv\.entry\.(sprachen|referenzen|custom):[^.]+\.(name|level|role|contact|title)$/.exec(id);
  const key = m && m[1] + "." + m[2];
  return key && Object.hasOwn(options, key) ? key as Role : undefined;
}

export function validEdgeContinuationText(p: Paragraph, template?: string) {
  const q = witnessed.get(p), r = p.runs[0];
  return !!q && (template === undefined || template === "edge") &&
    !!r && p.runs.length === 1 && r.text === q.text && p.align === "left" &&
    q.role === roleOf(withoutContinuationOrdinal(p.id)) &&
    Math.round((p.exactLineHeightPt ?? 0) * 20) === q.pitch &&
    r.style.horizontalScalePct === q.width && r.style.baselineLiftHalfPt === q.lift;
}

export function provenEdgeContinuationRun(r: TextRun) {
  const q = runs.get(r);
  return !!q && q.text === r.text && r.style.horizontalScalePct === q.width &&
    (r.style.baselineLiftHalfPt ?? 0) === q.lift && q.width >= 89 && q.width <= 114;
}

/** Correct the width of the existing editable captions and fields without
 * resizing the text box, changing the words or altering the page break. */
export function projectEdgeContinuationText(part: DocumentPart, flow: Flow) {
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.pages !== 2 ||
      flow.freeReference || flow.measuredBaselinesByPage?.length !== 2) return;
  const seam = part.blocks.flatMap((b, i) => b.kind === "page-break" && b.id === "cv.classic.page.2" ? [i] : []);
  if (seam.length !== 1) return;
  const observed = flow.measuredBaselinesByPage[1];
  const anchors = new Map(observed.map(e => [e.id, e]));
  if (observed.length !== 20 || anchors.size !== observed.length) return;
  const output: { p: Paragraph; q: Proof }[] = [];
  const seen = new Map<Role, number>();
  for (const p of walkBlocks(part.blocks.slice(seam[0] + 1))) {
    if (p.kind !== "paragraph") continue;
    const id = withoutContinuationOrdinal(p.id);
    const role = roleOf(id);
    if (!role) continue;
    const head = role === "heading";
    const [pitch, half, old, bold, lift] = options[role];
    const a = anchors.get(id), r = p.runs[0], s = r?.style;
    const authored = a?.firstWidthPt ?? NaN;
    const visible = head ? r?.text.toLocaleUpperCase("de-CH") : r?.text;
    if (!a || !r || !s || !visible || a.lines !== 1 || words(a.text) !== words(visible) ||
        !Number.isFinite(authored) || authored < 35 || authored > 180 ||
        p.runs.length !== 1 || p.align !== "left" || p.list ||
        (head ? p.role !== "heading" : p.role !== "body" || !!p.flowSurface || !!p.bottomRule || !!p.leadingRule) ||
        Math.round((p.exactLineHeightPt ?? 0) * 20) !== pitch ||
        Math.round(s.sizePt * 2) !== half || (s.horizontalScalePct ?? 100) !== old ||
        Boolean(s.bold) !== bold || Boolean(s.allCaps) !== head || s.italic || s.underline ||
        s.backgroundColor || s.baselineLiftHalfPt ||
        Math.abs((s.trackingPt ?? 0) - (head ? 1.15 : 0)) > .025) return;
    const bank = bold ? cvPinnedBoldWordAdvance(visible, 3) : cvPinnedRegularWordAdvance(visible);
    if (!bank) return;
    const ink = bank.map(m => (m.full * half / 2 +
      (s.trackingPt ?? 0) * (Array.from(visible).length - 1)) * old / 100);
    const [lo, hi] = ink.sort((x, y) => x - y);
    let width: number = old;
    if (head) {
      if (lo < authored * .84 || hi > authored * .975) return;
      width = Math.round(old * 2 * authored / (lo + hi));
      if (width < 106 || width > 114) return;
    } else if (role.startsWith("referenzen.") || role === "custom.title") {
      if (lo < authored * 1.015 || hi > authored * 1.145) return;
      width = Math.max(89, Math.round(old * 2 * authored / (lo + hi)));
      if (width >= old || width < 89) return;
    }
    output.push({ p, q: { role, text: r.text, width, lift, pitch } });
    seen.set(role, (seen.get(role) ?? 0) + 1);
  }
  if (Object.entries(options).some(([role, item]) => seen.get(role as Role) !== item[5])) return;
  for (const { p, q } of output) {
    const r = p.runs[0];
    witnessed.set(p, q);
    runs.set(r, q);
    r.style = {
      ...r.style,
      ...(q.width !== options[q.role][2] ? { horizontalScalePct: q.width } : {}),
      ...(q.lift ? { baselineLiftHalfPt: q.lift } : {}),
    };
  }
}
