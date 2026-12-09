import { cvPinnedBoldWordAdvance } from "./cv-bold-advance";
import { cvPinnedRegularWordAdvance } from "./cv-regular-advance";
import { withoutContinuationOrdinal } from "./cv-neon-continuation-optics";
import type { InteriorTextMetrics } from "./interior-metrics";
import { type DocumentPart, type Paragraph, type TextRun, walkBlocks } from "./model";

const tracks = {
  "sprachen.name": [2, 275, 21, 116, true],
  "sprachen.level": [2, 278, 23, 102, false],
  hobbys: [2, 291, 24, 99, false],
  staerken: [2, 291, 24, 99, false],
  "referenzen.name": [1, 291, 21, 123, true],
  "referenzen.role": [1, 276, 23, 101, false],
  "referenzen.contact": [1, 285, 23, 101, false],
  "custom.title": [1, 310, 21, 129, true],
  "custom.place": [1, 276, 23, 101, false],
  "custom.description": [1, 291, 24, 92, false],
} as const;
const edelDarkTracks = {
  "sprachen.name": [2, 277, 21, 117, true],
  "sprachen.level": [2, 280, 21, 112, false],
  hobbys: [2, 292, 21, 113, false],
  staerken: [2, 292, 21, 113, false],
  "referenzen.name": [1, 293, 21, 123, true],
  "referenzen.role": [1, 277, 21, 111, false],
  "referenzen.contact": [1, 286, 21, 111, false],
  "custom.title": [1, 312, 21, 129, true],
  "custom.place": [1, 277, 21, 111, false],
  "custom.description": [1, 292, 21, 100, false],
} as const;
type Track = keyof typeof tracks;
type Profile = "gallery" | "edelDark" | "blockig";
const blockigTracks = {
  "sprachen.name": [2, 275, 24, 101, true],
  "sprachen.level": [2, 278, 23, 102, false],
  hobbys: [2, 291, 24, 99, false],
  staerken: [2, 291, 24, 99, false],
  "referenzen.name": [1, 291, 26, 99, true],
  "referenzen.role": [1, 276, 23, 101, false],
  "referenzen.contact": [1, 285, 23, 101, false],
  "custom.title": [1, 310, 27, 102, true],
  "custom.place": [1, 276, 23, 101, false],
  "custom.description": [1, 291, 24, 100, false],
} as const;
type Witness = { track: Track; text: string; width: number; old: number; profile: Profile };
type Flow = NonNullable<InteriorTextMetrics["cvPageFlow"]>;
const proof = new WeakMap<Paragraph, Witness>();
const proofByRun = new WeakMap<TextRun, Witness>();
const placement = (track: Track, profile: Profile) =>
  profile === "edelDark" ? undefined : profile === "blockig" ? -2 : track === "custom.title" ? 0 : -1;
const specs = (profile: Profile) => profile === "edelDark" ? edelDarkTracks : profile === "blockig" ? blockigTracks : tracks;
const bullet = (track: Track) => track === "hobbys" || track === "staerken";
const tidy = (s: string) => s.normalize("NFKC").replace(/\s+/gu, " ").trim();

export function validGalleryContinuationInk(p: Paragraph, template?: string) {
  const owned = proof.get(p);
  const r = p.runs[0];
  return !!owned && (template === undefined || template === owned.profile) && !!r &&
    p.runs.length === 1 && r.text === owned.text && p.align === "left" && p.role === "body" &&
    Math.round((p.exactLineHeightPt ?? 0) * 20) === specs(owned.profile)[owned.track][1] &&
    (bullet(owned.track) ? p.list === "bullet" && !!p.listGroupId : !p.list) &&
    !p.flowSurface && !p.bottomRule && !p.leadingRule &&
    r.style.baselineLiftHalfPt === placement(owned.track, owned.profile) && r.style.horizontalScalePct === owned.width;
}

export function provenBlockigContinuationWidth(run: TextRun) {
  const q = proofByRun.get(run);
  return !!q && q.profile === "blockig" && q.text === run.text &&
    run.style.horizontalScalePct === q.width && q.width >= 89 && q.width < q.old &&
    run.style.baselineLiftHalfPt === -2;
}

export function galleryInkPreservesListWidth(p: Paragraph, old: number) {
  const owned = proof.get(p);
  return !!owned && bullet(owned.track) && old === owned.old && validGalleryContinuationInk(p);
}

/** Keep Gallery's full-width, exact-height continuation editable. Use the native
 * text width only where both supported faces overshoot the authored line. A
 * half-point optical correction leaves the line box and list marker untouched. */
export function projectGalleryContinuationInk(part: DocumentPart, flow: Flow, profile: Profile = "gallery") {
  const actualTracks = specs(profile);
  if (part.id !== "cv" || part.layout.mode !== "classic" || flow.pages !== 2 ||
      flow.freeReference || flow.measuredBaselinesByPage?.length !== 2) return;
  const seams = part.blocks.flatMap((b, i) => b.kind === "page-break" && b.id === "cv.classic.page.2" ? [i] : []);
  if (seams.length !== 1) return;
  const measured = flow.measuredBaselinesByPage[1];
  const anchors = new Map(measured.map(m => [m.id, m]));
  if (measured.length !== 20 || anchors.size !== measured.length) return;
  const changes: { p: Paragraph; witness: Witness }[] = [];
  const count = new Map<Track, number>();
  for (const p of walkBlocks(part.blocks.slice(seams[0] + 1))) {
    if (p.kind !== "paragraph") continue;
    const id = withoutContinuationOrdinal(p.id);
    const match = /^cv\.entry\.(sprachen|hobbys|staerken|referenzen|custom):[^.]+(?:\.(name|level|role|contact|title|place|description))?$/.exec(id);
    const lane = match ? match[1] + (match[2] ? "." + match[2] : "") : "";
    if (!Object.hasOwn(actualTracks, lane)) continue;
    const track = lane as Track;
    const [, pitch, halfSize, expectedWidth, bold] = actualTracks[track];
    const a = anchors.get(id);
    const r = p.runs[0];
    const s = r?.style;
    const authored = a?.firstWidthPt ?? NaN;
    const before = s?.horizontalScalePct ?? 100;
    const fittedProject = profile === "gallery" && track === "custom.description" && before >= 90 && before <= 101;
    if (!a || !r || !s || a.lines !== 1 || tidy(a.text) !== tidy(r.text) ||
        !Number.isFinite(authored) || authored < 25 || authored > 350 ||
        p.runs.length !== 1 || p.role !== "body" || p.align !== "left" ||
        p.flowSurface || p.bottomRule || p.leadingRule || p.ruleColor ||
        (bullet(track) ? p.list !== "bullet" || !p.listGroupId : !!p.list) ||
        Math.round((p.exactLineHeightPt ?? 0) * 20) !== pitch ||
        Math.round(s.sizePt * 2) !== halfSize || Boolean(s.bold) !== bold ||
        s.italic || s.allCaps || s.underline || s.backgroundColor ||
        (profile === "blockig" ? s.baselineLiftHalfPt !== -2 : !!s.baselineLiftHalfPt) || Math.abs(s.trackingPt ?? 0) > .02 ||
        (before !== expectedWidth && !fittedProject)) return;
    const pinned = bold ? cvPinnedBoldWordAdvance(r.text, 3) : cvPinnedRegularWordAdvance(r.text);
    if (!pinned) return;
    const [lo, hi] = pinned.map(f => f.full * halfSize / 2 * before / 100 +
      (s.trackingPt ?? 0) * Math.max(0, Array.from(r.text).length - 1)).sort((x, y) => x - y);
    let width = before;
    if (profile === "gallery") {
      if (lo > authored * 1.015 && hi <= authored * 1.22) {
        width = Math.min(before, Math.max(90,
          Math.round(before * (authored + .5) / ((lo + hi) / 2))));
      }
    } else if (lo > authored * 1.012 && hi <= authored * 1.24 ||
        profile === "edelDark" && hi < authored * .988 && lo >= authored * .91) {
      width = Math.max(89, Math.min(114, Math.round(before * authored / ((lo + hi) / 2))));
      // Both font advances must remain near the measured reading track.
      if (hi * width / before > authored * 1.1 || lo * width / before < authored * .91)
        width = before;
    }
    changes.push({ p, witness: { track, text: r.text, width, old: before, profile } });
    count.set(track, (count.get(track) ?? 0) + 1);
  }
  if (Object.entries(actualTracks).some(([track, [n]]) => count.get(track as Track) !== n)) return;
  for (const { p, witness } of changes) {
    if (profile !== "gallery" && witness.width === witness.old) continue;
    proof.set(p, Object.freeze(witness));
    const r = p.runs[0];
    proofByRun.set(r, witness);
    r.style = { ...r.style, horizontalScalePct: witness.width, baselineLiftHalfPt: placement(witness.track, witness.profile) };
  }
}
