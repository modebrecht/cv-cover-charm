import { PanelLeft } from "lucide-react";

export function EditorFormToggle({
  open,
  onToggle,
  mobileOnly,
}: {
  open: boolean;
  onToggle: () => void;
  mobileOnly?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label="Formular"
      aria-expanded={open}
      title={open ? "Formular ausblenden" : "Formular anzeigen"}
      onClick={onToggle}
      className={`inline-flex min-h-10 min-w-10 shrink-0 items-center justify-center rounded-md border border-input px-2.5 hover:bg-accent ${mobileOnly ? "md:hidden" : ""}`}
    >
      <PanelLeft aria-hidden="true" className="h-3.5 w-3.5" />
    </button>
  );
}
