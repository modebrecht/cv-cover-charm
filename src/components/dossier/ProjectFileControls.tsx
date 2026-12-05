import { useRef, useState, type ChangeEvent } from "react";
import { confirmDossierProjectImport, parseDossierProjectText } from "@/lib/dossier-project-file";
import { importDossierProjectSafely } from "@/lib/dossier-import";

import { ChevronDown, FolderOpen, Save } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function ProjectFileMenu({ canSave, onSave }: { canSave: boolean; onSave: () => void }) {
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
          "Diese Datei enthält kein Bewerbungsdossier. Wähle einen gespeicherten Zwischenstand (.json).",
        );
        return;
      }

      if (!confirmDossierProjectImport(project, { replace: true })) return;

      await importDossierProjectSafely(project, { replace: true });
      window.location.reload();
    } catch {
      window.alert(
        "Die Datei konnte nicht gelesen werden. Wähle einen gespeicherten Zwischenstand (.json).",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            disabled={loading}
            className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-md border border-input bg-background px-2.5 py-2 text-sm font-medium hover:bg-accent disabled:opacity-50 sm:px-3"
          >
            <span>{loading ? "Wird geöffnet…" : "Zwischenstand"}</span>
            <ChevronDown aria-hidden="true" className="h-4 w-4" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={() => fileInputRef.current?.click()}>
            <FolderOpen aria-hidden="true" />
            Datei öffnen…
          </DropdownMenuItem>
          <DropdownMenuItem disabled={!canSave} onSelect={onSave}>
            <Save aria-hidden="true" />
            Datei speichern
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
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
