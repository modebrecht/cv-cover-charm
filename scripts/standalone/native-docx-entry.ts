/** Isolated native export, with no dependency on React or editor browser state. */
import {resolveLayout} from "../../src/components/cover/resolve";
import {normalizedCoverLabels} from "../../src/components/cover/presentation";
import {resolveColor} from "../../src/components/cover/layouts";
import {FONT_STACKS} from "../../src/components/cover/types";
import { createDossierDocxNextBlob } from "../../src/lib/docx-next/export";
import {
  coverPdfDocumentFromSaved,
  cvPdfDocumentFromSaved,
  letterPdfDocumentFromSaved,
} from "../../src/lib/dossier-pdf-document";
import { toDossierSource } from "../../src/lib/docx-next/source-adapter";
import { normalizeDossierPageMarginsState } from "../../src/lib/dossier-page-margins";
import { dossierChromeStateFromLegacyLetter, normalizeDossierChromeState } from "../../src/lib/dossier-chrome";
import { normalizeCvPhotoPlacement } from "../../src/components/cv/photo-place";
import { normalizeDossierPhotoStyle } from "../../src/lib/dossier-photo";
import { cvWordLayout } from "../../src/lib/docx-next/layouts";
import type { PortableCvState } from "../../src/components/cv/portable-state";
import type { DossierAppSnapshot } from "../../src/lib/docx-next/source";

export function modernSidebarProbeSnapshot(project: {
  kind?: unknown; version?: unknown; cover?: unknown; cv?: unknown; letter?: unknown;
  chrome?: unknown; pageMargins?: unknown;
}): DossierAppSnapshot {
  if (project.kind !== "cv-cover-charm-dossier" || project.version !== 1)
    throw new Error("Expected a CVCC dossier v1.");
  const cover = coverPdfDocumentFromSaved(project.cover);
  const cv = cvPdfDocumentFromSaved(project.cv);
  const letter = letterPdfDocumentFromSaved(project.letter);
  if (!cover || !cv || !letter) throw new Error("Expected all three dossier documents.");
  if ([cover.template, cv.design.template, letter.design.template].some(id => id !== "modern"))
    throw new Error("This test supports a matching Modern dossier only.");
  const rawCv = project.cv as { portableState?: PortableCvState };
  const portable = rawCv.portableState;
  const layout = portable?.layout ?? "modern";
  if (!["classic", "modern", "executive", "minimal", "timeline", "editorial"].includes(layout))
    throw new Error("Unbekanntes Lebenslauf-Layout.");
  const savedPlacements = Object.entries(portable?.placements ?? {}).filter(
    ([key, location]) => (location === "side" || location === "main") &&
      (["kontakt","schule","erfahrung","sprachen","hobbys","staerken","referenzen"].includes(key) ||
        key.startsWith("custom:")),
  );
  const millimetres = (v: unknown) => typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= 120
    ? v : undefined;
  return {
    ...toDossierSource(cover, letter, cv),
    settings: {
      cvLayout: cvWordLayout(layout),
      chrome: normalizeDossierChromeState(project.chrome ?? dossierChromeStateFromLegacyLetter(project.letter)),
      margins: normalizeDossierPageMarginsState(project.pageMargins),
      sidebarSide: (portable?.infoPosition === "mirrored" ||
          (portable?.infoPosition === undefined && portable?.mirrored === true)) ? "right" : "left",
      ...(savedPlacements.length ? { placements: Object.fromEntries(savedPlacements) } : {}),
      cvAlignment: portable?.textAlign === "justify" ? "justify" : "left",
      cvSectionGapMm: millimetres(portable?.sectionGapMm),
      cvContinuationTopMarginMm: millimetres(portable?.continuationTopMarginMm ?? portable?.continuationGapMm),
      ...(portable?.photoStyle ? { cvPhotoStyle: normalizeDossierPhotoStyle(portable.photoStyle) } : {}),
      ...(portable?.photoPlacement ? { cvPhotoPlacement: normalizeCvPhotoPlacement(portable.photoPlacement) } : {}),
    },
  };
}

export async function renderModernSidebarProbe(project: Parameters<typeof modernSidebarProbeSnapshot>[0]) {
  const issues: string[] = [];
  const blob = await createDossierDocxNextBlob(modernSidebarProbeSnapshot(project), {
    onDecorationFailure: (id) => issues.push(id),
  });
  if (issues.length) throw new Error("Failed dossier decoration: " + issues.join(", "));
  return blob;
}

// Use the same saved-project normalization and text measurements as Main.
// The DOM painter remains independent of React.
export function modernAuthoredCover(raw: unknown) {
  const cover = coverPdfDocumentFromSaved(raw);
  if (cover?.template !== "modern") return null;
  const colors = cover.colors.coverPaper
    ? {...cover.colors,bg:cover.colors.coverPaper} : cover.colors;
  const blocks = normalizedCoverLabels(cover.blocks, cover.data.labelKontakt);
  const metrics = resolveLayout(blocks,cover.fontScale);
  return {
    colors, photo:cover.data.foto, fontScale:cover.fontScale,
    initials:[cover.data.vorname,cover.data.nachname].map(v=>v?.[0] ?? "").join("").toUpperCase(),
    blocks:blocks.map(block=>{
      const {y,size} = metrics[block.id];
      const st = block.style;
      return {
        ...block,y,size,
        style:{...st,fontFamily:FONT_STACKS[st.font],color:resolveColor(st.color,colors),
          bg:st.bg ? resolveColor(st.bg,colors) : null, fill:st.fill ? resolveColor(st.fill,colors) : null,
          borderColor:resolveColor(st.borderColor ?? st.color,colors),
          gradFrom:st.gradFrom ? resolveColor(st.gradFrom,colors) : null,
          gradTo:st.gradFrom ? resolveColor(st.gradTo ?? st.gradFrom,colors) : null},
        lines:block.lines.map(line=>typeof line === "string" ? [{t:line}]
          : line.map(seg=>({...seg,color:seg.color ? resolveColor(seg.color,colors) : undefined}))),
      };
    }),
  };
}
