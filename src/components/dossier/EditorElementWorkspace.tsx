import type { ReactNode } from "react";

export function EditorElementInspector({
  children,
  placement,
  hint = false,
}: {
  children: ReactNode;
  placement: "sidebar" | "sheet" | "drawing";
  hint?: boolean;
}) {
  const locations = {
    sidebar: "p-2",
    sheet:
      "absolute inset-x-2 bottom-2 z-[8] mx-auto max-h-[min(48%,360px)] max-w-[900px] overflow-auto overscroll-contain rounded-xl border bg-background shadow-lg",
    drawing: "absolute inset-x-2 top-2 z-[8] mx-auto max-w-[900px] rounded-xl shadow-lg",
  };
  return (
    <section
      data-editor-element-inspector={placement}
      aria-label={placement === "drawing" ? "Freihand zeichnen" : "Element bearbeiten"}
      className={locations[placement]}
    >
      {hint && (
        <p role="status" className="px-3 py-1.5 text-xs text-muted-foreground">
          Zieh das Element auf dem Blatt an die gewünschte Stelle.
        </p>
      )}
      {children}
    </section>
  );
}
