import { FolderOpen } from "lucide-react";
import { useRef, useState, type ChangeEvent } from "react";
import { confirmDossierProjectImport, parseDossierProjectText } from "@/lib/dossier-project-file";
import { importDossierProjectSafely } from "@/lib/dossier-import";

export function ProjectLoadButton() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = useState(false);

  const loadProject = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setLoading(true);
    try {
      const project = parseDossierProjectText(await file.text());
      if (!project) {
        window.alert(
          "Diese Datei kann hier nicht als Dossier geöffnet werden. Wähle einen gespeicherten Zwischenstand (.json).",
        );
        return;
      }

      if (!confirmDossierProjectImport(project, { replace: true })) return;

      await importDossierProjectSafely(project, { replace: true });
      window.location.reload();
    } catch {
      window.alert(
        "Die Dossierdatei konnte nicht gelesen werden. Wähle einen gespeicherten Zwischenstand (.json).",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => fileInputRef.current?.click()}
        disabled={loading}
        title="Ein früher gespeichertes Dossier aus einer JSON-Datei öffnen und weiterbearbeiten. Die Datei wird nicht hochgeladen."
        className="inline-flex min-h-11 items-center gap-2 rounded-md border border-input bg-background px-3 py-2 text-sm font-medium transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-50"
      >
        <FolderOpen className="size-5 shrink-0" aria-hidden="true" />
        <span>{loading ? "Dossier wird geöffnet…" : "Dossier öffnen"}</span>
      </button>
      <input
        ref={fileInputRef}
        type="file"
        accept="application/json,.json"
        className="hidden"
        onChange={loadProject}
      />
    </>
  );
}
