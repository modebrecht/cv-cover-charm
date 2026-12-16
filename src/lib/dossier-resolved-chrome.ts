import type {
  CoverPdfDocument,
  CvPdfDocument,
  LetterPdfDocument,
} from "@/lib/dossier-pdf-document";
import type { DossierChromeState } from "@/lib/dossier-chrome";
import {
  dossierContactFromCv,
  dossierContactFromLetter,
  resolveDossierContact,
} from "@/lib/dossier-contact-data";
import { resolveDossierChromePalette } from "./dossier-chrome-palette";
import { resolveTemplateChromeOptions } from "@/lib/template-chrome";
import {
  resolveDossierChromeDocumentContent,
  withDossierChromeDocumentContent,
} from "@/lib/dossier-chrome-content";

/** Missing authored documents may have an empty structural placeholder in an
 * exporter. That placeholder must not own synchronized palette intent. */
export type DossierChromeMissingDocuments = { letter?: true; cv?: true };

/** Capture semantic chrome before asynchronous export work starts. */
export function resolveDossierChromeSnapshot(
  documents: {
    cover: CoverPdfDocument | null;
    letter: LetterPdfDocument | null;
    cv: CvPdfDocument | null;
    settings?: { chromeMissingDocuments?: DossierChromeMissingDocuments };
  },
  state: DossierChromeState,
) {
  const missing = documents.settings?.chromeMissingDocuments;
  const real = {
    letter: missing?.letter ? null : documents.letter,
    cv: missing?.cv ? null : documents.cv,
  };
  const shared = state.sync
    ? resolveDossierContact({
        cover: documents.cover?.data,
        letter: real.letter?.data,
        cv: real.cv?.data,
      })
    : null;
  const resolve = (scope: "letter" | "cv") => {
    const document = documents[scope];
    const defaultTitle =
      scope === "cv" ? documents.cv?.data.titel?.trim() || "Lebenslauf" : "Motivationsschreiben";
    const content = resolveDossierChromeDocumentContent(
      document?.design.chromeContent,
      defaultTitle,
    );
    const resolved=resolveTemplateChromeOptions(
      document?.design.template ?? "brief",
      document?.design.colors ?? {},
      resolveDossierChromePalette(
        { letter: real.letter?.design, cv: real.cv?.design },
        state,
        scope,
      ),
    );
    const options=withDossierChromeDocumentContent(
      scope==="cv"&&state.nativeCvReserve ? {...resolved,...state.nativeCvReserve} : resolved,
      content,
    );
    return {
      options,
      content,
      contact:
        shared ??
        (scope === "letter"
          ? dossierContactFromLetter(documents.letter?.data)
          : dossierContactFromCv(documents.cv?.data)),
    };
  };
  return { letter: resolve("letter"), cv: resolve("cv") };
}
export type ResolvedDossierChrome = ReturnType<typeof resolveDossierChromeSnapshot>;
