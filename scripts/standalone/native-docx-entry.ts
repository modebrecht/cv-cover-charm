/** Development probe. Not wired to the editor's public export yet. */
import { createDossierDocxNextBlob } from "../../src/lib/docx-next/export";
import {
  coverPdfDocumentFromSaved,
  cvPdfDocumentFromSaved,
  letterPdfDocumentFromSaved,
} from "../../src/lib/dossier-pdf-document";
import { toDossierSource } from "../../src/lib/docx-next/source-adapter";
import type { DossierAppSnapshot } from "../../src/lib/docx-next/source";

export function modernSidebarProbeSnapshot(project: {
  kind?: unknown; version?: unknown; cover?: unknown; cv?: unknown; letter?: unknown;
}): DossierAppSnapshot {
  if (project.kind !== "cv-cover-charm-dossier" || project.version !== 1)
    throw new Error("Expected a CVCC dossier v1.");
  const cover = coverPdfDocumentFromSaved(project.cover);
  const cv = cvPdfDocumentFromSaved(project.cv);
  const letter = letterPdfDocumentFromSaved(project.letter);
  if (!cover || !cv || !letter) throw new Error("Expected all three dossier documents.");
  if ([cover.template, cv.design.template, letter.design.template].some(id => id !== "modern"))
    throw new Error("This test supports a matching Modern dossier only.");
  return { ...toDossierSource(cover, letter, cv), settings: { cvLayout: "sidebar" } };
}

export async function renderModernSidebarProbe(project: Parameters<typeof modernSidebarProbeSnapshot>[0]) {
  const issues: string[] = [];
  const blob = await createDossierDocxNextBlob(modernSidebarProbeSnapshot(project), {
    onDecorationFailure: (id) => issues.push(id),
  });
  if (issues.length) throw new Error("Failed dossier decoration: " + issues.join(", "));
  return blob;
}
