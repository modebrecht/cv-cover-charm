import {walkBlocks, type DocumentPart} from "./model";

/** Resolved paint from one unfragmented, authored field on a real CV sheet. */
export type CvDatedNeutralInk = {id: string; text: string; weight: string; color: string; lines: number};
const role = /^cv\.entry\.(schule|erfahrung):.+\.(date|place)$/;
const neutral = /^rgb\(\s*93\s*,\s*93\s*,\s*93\s*\)$/;

/** The time and location are secondary to the entry title. Copy the stock
 * neutral colour to ordinary location fields only when the associated
 * visible date uses the regular face and the native date already carries
 * that colour. The separate semibold-date path is restricted to the
 * tested legacy regular italic date rail. It colours the place only: the
 * date itself needs a separate native font/fit proof. */
export function projectDatedNeutralInk(part: DocumentPart, ink?: CvDatedNeutralInk[], separateSemiboldDate = false) {
  if (part.id !== "cv" || !ink?.length) return;
  const visible = new Map<string, CvDatedNeutralInk | null>();
  for (const row of ink) {
    if (!role.test(row.id)) continue;
    visible.set(row.id, visible.has(row.id) ? null : row);
  }
  for (const entry of walkBlocks(part.blocks)) {
    if (entry.kind !== "entry" || !/^cv\.entry\.(schule|erfahrung):/.test(entry.id)) continue;
    const nodes = walkBlocks(entry.blocks);
    const here = (role: string, weight = "400") => {
      const id = entry.id + "." + role;
      const p = nodes.filter(p => p.id === id);
      const proof = visible.get(id);
      if (p.length !== 1 || p[0].kind !== "paragraph" || p[0].role !== "body" ||
          p[0].runs.length !== 1 || p[0].list || p[0].flowSurface || p[0].fieldControls ||
          p[0].controlPlacement || !proof || proof.lines !== 1 || proof.weight !== weight ||
          !neutral.test(proof.color)) return;
      const r = p[0].runs[0];
      if (r.text !== proof.text || r.style.bold || r.style.backgroundColor ||
          !/^(Arial|Trebuchet MS)$/.test(r.style.font) || /[\r\n\t]/.test(r.text)) return;
      return r;
    };
    const date = here("date"), place = here("place");
    const heavy = separateSemiboldDate && here("date", "650");
    const separateDateProof = heavy && heavy.style.italic && heavy.style.color === "111111";
    if ((date?.style.color !== "5D5D5D" && !separateDateProof) ||
        place?.style.color !== "111111") continue;
    place.style = {...place.style, color: "5D5D5D"};
  }
}

/** Reference titles, like location labels, are authored secondary text. */
export function projectReferenceRoleInk(part: DocumentPart, ink?: CvDatedNeutralInk[]) {
  if (part.id !== "cv" || !ink?.length) return;
  const supported = /^cv\.entry\.referenzen:[^.]+\.role$/;
  const seen = new Map<string,CvDatedNeutralInk|null>();
  for (const o of ink) if (supported.test(o.id))
    seen.set(o.id,seen.has(o.id)?null:o);
  for (const p of walkBlocks(part.blocks)) {
    if (p.kind !== "paragraph" || p.role !== "body" ||
        !supported.test(p.id) || p.runs.length !== 1 ||
        p.list || p.flowSurface || p.fieldControls || p.controlPlacement) continue;
    const proof=seen.get(p.id), r=p.runs[0], s=r.style;
    if (!proof || proof.lines !== 1 || proof.weight !== "400" || proof.text !== r.text ||
        !neutral.test(proof.color) || s.color !== "111111" || s.backgroundColor ||
        s.bold || s.italic || s.allCaps || !/^(Arial|Trebuchet MS)$/.test(s.font) ||
        /[\r\n\t]/.test(r.text)) continue;
    r.style={...s,color:"5D5D5D"};
  }
}
