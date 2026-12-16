import { Download } from "lucide-react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { DossierSheetStack } from "@/components/dossier/DossierSheetStack";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { ThemeToggle } from "@/components/cover/ThemeToggle";
import {
  DossierExportDialog,
  type DossierExportFormat,
} from "@/components/dossier/DossierExportDialog";
import { DossierPdfCanvas } from "@/components/dossier/DossierPdfCanvas";
import { DossierNativePrintRoot } from "@/components/dossier/DossierNativePrintRoot";
import { useDossierNativePrint } from "@/components/dossier/useDossierNativePrint";
import { ProjectLoadButton } from "@/components/dossier/ProjectFileControls";
import { letterReadiness } from "@/components/letter/preflight";
import type { CvLayoutWarning } from "@/components/cv/CvCanvas";
import {
  coverPdfDocumentFromSaved,
  coverPdfHasContent,
  cvPdfDocumentFromSaved,
  cvPdfHasContent,
  letterPdfDocumentFromSaved,
  type CoverPdfDocument,
  type CvPdfDocument,
  type LetterPdfDocument,
} from "@/lib/dossier-pdf-document";
import { downloadCombinedDossierPdf } from "@/lib/dossier-pdf";
import { CvRasterCaptureError } from "@/lib/cv-pdf-raster-ink";
import type { PdfAdvisoryConsent } from "@/lib/pdf-preflight";
import { docxDownloadErrorMessage } from "@/lib/docx-next/app-source";
import {
  COVER_STORAGE_KEY,
  CV_STORAGE_KEY,
  LETTER_STORAGE_KEY,
  readStoredDossierPart,
} from "@/lib/dossier-project";
import {
  DEFAULT_DOSSIER_CHROME_STATE,
  getDossierChromeState,
  subscribeDossierChrome,
} from "@/lib/dossier-chrome";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Bewerbungsdossier – Titelblatt, Motivationsschreiben und Lebenslauf" },
      {
        name: "description",
        content:
          "Titelblatt, Motivationsschreiben und Lebenslauf für deine Lehrstellenbewerbung in der Schweiz – im gleichen Design.",
      },
    ],
  }),
  component: Start,
});

type DossierDocuments = {
  cover: CoverPdfDocument | null;
  letter: LetterPdfDocument | null;
  cv: CvPdfDocument | null;
};

type DossierReadiness = {
  cover: boolean;
  letter: boolean;
  cv: boolean;
  missingLetterFields: string[];
  complete: boolean;
};

function readDossierDocuments(): DossierDocuments {
  return {
    cover: coverPdfDocumentFromSaved(readStoredDossierPart(COVER_STORAGE_KEY)),
    letter: letterPdfDocumentFromSaved(readStoredDossierPart(LETTER_STORAGE_KEY)),
    cv: cvPdfDocumentFromSaved(readStoredDossierPart(CV_STORAGE_KEY)),
  };
}

function dossierReadiness(documents: DossierDocuments): DossierReadiness {
  const cover = !!documents.cover && coverPdfHasContent(documents.cover.data);
  const letterState = documents.letter ? letterReadiness(documents.letter.data) : null;
  const letter = letterState?.started ?? false;
  const missingLetterFields = letterState?.started ? letterState.missing : [];
  const cv = !!documents.cv && cvPdfHasContent(documents.cv.data);
  return {
    cover,
    letter,
    cv,
    missingLetterFields,
    complete: cover && letter && missingLetterFields.length === 0 && cv,
  };
}

const formatMissingItems = new Intl.ListFormat("de-CH");

/** Kompakte Direkteinstiege unter dem Dossier. */
function DocumentLink({
  to,
  title,
  shortTitle,
  missing,
}: {
  to: "/titelblatt" | "/lebenslauf" | "/anschreiben";
  title: string;
  shortTitle?: string;
  missing?: string;
}) {
  return (
    <Link
      to={to}
      aria-label={title}
      aria-describedby={missing ? "dossier-letter-missing-fields" : undefined}
      className="group flex min-h-11 min-w-0 items-center justify-center rounded-lg border border-border/80 bg-card px-1.5 py-2 text-center text-xs font-semibold text-card-foreground shadow-xs transition-colors hover:border-primary/40 hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:px-3 sm:text-sm"
    >
      <span className="min-w-0">
        {shortTitle ? (
          <>
            <span className="sm:hidden">{shortTitle}</span>
            <span className="hidden sm:inline">{title}</span>
          </>
        ) : (
          title
        )}
        {missing ? (
          <span
            id="dossier-letter-missing-fields"
            className="mt-0.5 block break-words text-xs font-normal text-muted-foreground"
          >
            Fehlt: {missing}
          </span>
        ) : null}
      </span>
    </Link>
  );
}

function Start() {
  const chromeState = useSyncExternalStore(
    subscribeDossierChrome,
    getDossierChromeState,
    () => DEFAULT_DOSSIER_CHROME_STATE,
  );
  const [documents, setDocuments] = useState<DossierDocuments>({
    cover: null,
    letter: null,
    cv: null,
  });
  const [reviewOpen, setReviewOpen] = useState(false);
  const [warnings, setWarnings] = useState<CvLayoutWarning[] | null>(null);
  const [cvPageCount, setCvPageCount] = useState(0);
  const [downloading, setDownloading] = useState(false);
  const [dossierNote, setDossierNote] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const dossierExportRef = useRef<HTMLDivElement>(null);
  const nativePrint = useDossierNativePrint(dossierExportRef);

  const refreshDocuments = useCallback(() => {
    const next = readDossierDocuments();
    // Returning from another window must not restart a settled paginator when
    // the saved content is unchanged. Real storage edits still replace it.
    setDocuments((current) => (JSON.stringify(current) === JSON.stringify(next) ? current : next));
  }, []);

  useEffect(() => {
    refreshDocuments();
    const onStorage = (event: StorageEvent) => {
      if (
        event.key === COVER_STORAGE_KEY ||
        event.key === LETTER_STORAGE_KEY ||
        event.key === CV_STORAGE_KEY
      ) {
        refreshDocuments();
      }
    };
    window.addEventListener("focus", refreshDocuments);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener("focus", refreshDocuments);
      window.removeEventListener("storage", onStorage);
    };
  }, [refreshDocuments]);

  const readiness = useMemo(() => dossierReadiness(documents), [documents]);
  const missingLetterFields = readiness.missingLetterFields.length
    ? formatMissingItems.format(readiness.missingLetterFields)
    : undefined;

  const openDossierReview = () => {
    const freshDocuments = readDossierDocuments();
    setDocuments(freshDocuments);
    if (!dossierReadiness(freshDocuments).complete) return;
    setDossierNote(null);
    setExportError(null);
    setWarnings(null);
    setCvPageCount(0);
    setReviewOpen(true);
  };

  const closeDossierReview = useCallback(() => {
    if (!downloading) setReviewOpen(false);
  }, [downloading]);

  const receiveWarnings = useCallback((next: CvLayoutWarning[]) => {
    setWarnings((current) => {
      const before = current?.map((warning) => `${warning.id}:${warning.message}`).join("|");
      const after = next.map((warning) => `${warning.id}:${warning.message}`).join("|");
      return before === after ? current : next;
    });
  }, []);

  const downloadDossier = async (consent?: PdfAdvisoryConsent) => {
    const root = dossierExportRef.current;
    if (!root || !readiness.complete) {
      setDossierNote("Das Dossier ist noch nicht vollständig.");
      return;
    }

    const coverName = documents.cover
      ? [documents.cover.data.vorname, documents.cover.data.nachname].filter(Boolean).join(" ")
      : "";
    const cvName = documents.cv
      ? [documents.cv.data.person.vorname, documents.cv.data.person.nachname]
          .filter(Boolean)
          .join(" ")
      : "";
    const author = coverName || cvName || "Bewerbungsdossier";
    const fileName =
      author === "Bewerbungsdossier" ? "Bewerbungsdossier.pdf" : `Bewerbungsdossier-${author}.pdf`;

    setDownloading(true);
    setExportError(null);
    try {
      await downloadCombinedDossierPdf(
        root,
        fileName,
        {
          title: `Bewerbungsdossier – ${author}`,
          author,
          subject: "Lehrstellenbewerbung",
          keywords: "Bewerbung, Titelblatt, Motivationsschreiben, Lebenslauf",
        },
        consent,
      );
      setReviewOpen(false);
      setDossierNote("Gesamtdossier wurde als PDF erstellt.");
    } catch (error) {
      if (error instanceof CvRasterCaptureError) setExportError(error.message);
      else setDossierNote(
        error instanceof Error ? error.message : "Das Gesamtdossier konnte nicht erstellt werden.",
      );
    } finally {
      setDownloading(false);
    }
  };

  const downloadDocx = async () => {
    if (downloading) return;
    setDownloading(true);
    try {
      const { downloadSavedDossierDocxNext } = await import("@/lib/dossier-docx-next-export");
      await downloadSavedDossierDocxNext();
      setReviewOpen(false);
      setDossierNote("DOCX-Datei wurde erstellt.");
    } catch (error) {
      setDossierNote(docxDownloadErrorMessage(error));
    } finally {
      setDownloading(false);
    }
  };

  const downloadExport = async (format: DossierExportFormat, consent?: PdfAdvisoryConsent) => {
    if (format === "json") return;
    if (format === "docx") {
      await downloadDocx();
      return;
    }
    await downloadDossier(consent);
  };

  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-b from-background via-background to-muted/20">
      <header className="flex items-center gap-3 border-b border-border/70 bg-background/95 px-4 py-3 shadow-sm backdrop-blur sm:px-6">
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-sm font-semibold sm:text-base">Bewerbungsdossier</h1>
          <p className="hidden truncate text-xs text-muted-foreground sm:block">
            Für die Lehrstellenbewerbung in der Schweiz
          </p>
        </div>
        <ProjectLoadButton />
        <ThemeToggle />
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-4 px-3 py-4 sm:gap-5 sm:px-6 sm:py-8 lg:py-9">
        <DossierSheetStack
          documents={documents}
          chromeState={chromeState}
          suspend={reviewOpen || downloading}
        />
        <nav
          aria-label="Dossierteile"
          className="mx-auto grid w-full max-w-xl grid-cols-3 gap-1.5 sm:gap-2.5"
        >
          <DocumentLink to="/titelblatt" title="Titelblatt" />
          <DocumentLink to="/lebenslauf" title="Lebenslauf" />
          <DocumentLink
            to="/anschreiben"
            title="Motivationsschreiben"
            shortTitle="Anschreiben"
            missing={missingLetterFields}
          />
        </nav>

        <div className="flex flex-col items-center gap-1.5 text-center">
          <button
            type="button"
            disabled={!readiness.complete}
            aria-describedby={
              readiness.complete
                ? "dossier-download-formats"
                : "dossier-download-formats dossier-download-hint"
            }
            onClick={openDossierReview}
            className="inline-flex min-h-11 items-center justify-center gap-2.5 rounded-lg bg-primary px-3.5 py-2 text-left text-sm font-medium text-primary-foreground hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground"
          >
            <Download aria-hidden="true" className="h-4 w-4" />
            <span className="flex min-w-0 flex-col items-start gap-0.5">
              <span>Gesamtdossier herunterladen</span>
              <span aria-hidden="true" className="text-xs opacity-90">
                PDF oder Word
              </span>
            </span>
          </button>
          <span id="dossier-download-formats" className="sr-only">
            Als PDF oder Word.
          </span>
          {!readiness.complete && (
            <p id="dossier-download-hint" className="text-xs text-muted-foreground">
              Zum Herunterladen alle drei Dokumente ausfüllen.
            </p>
          )}
        </div>

        {dossierNote ? (
          <p role="status" className="text-xs leading-relaxed text-muted-foreground">
            {dossierNote}
          </p>
        ) : null}
      </main>

      <DossierExportDialog
        open={reviewOpen && readiness.complete}
        cvPageCount={cvPageCount}
        warnings={warnings}
        coverChanged={false}
        downloading={downloading}
        showProjectOption={false}
        pdfAvailable={readiness.complete}
        onNativePrint={nativePrint.print}
        nativePrinting={nativePrint.printing}
        nativePrintError={nativePrint.error}
        exportError={exportError}
        onClose={closeDossierReview}
        onDownload={downloadExport}
      />

      {readiness.complete && (reviewOpen || downloading) ? (
        <DossierNativePrintRoot>
          <DossierPdfCanvas
            ref={dossierExportRef}
            cover={documents.cover}
            letter={documents.letter}
            cv={documents.cv}
            chromeState={chromeState}
            onCvLayoutWarnings={receiveWarnings}
            onCvPageCount={setCvPageCount}
          />
        </DossierNativePrintRoot>
      ) : null}
    </div>
  );
}
