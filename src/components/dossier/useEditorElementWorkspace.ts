import { useEffect, useState, useSyncExternalStore } from "react";

// Portrait tablets use the contextual sheet, even if the form and preview fit side by side.
const SHEET_QUERY = "(max-width: 767px), (max-width: 1024px) and (orientation: portrait)";
const subscribe = (listener: () => void) => {
  const query = window.matchMedia(SHEET_QUERY);
  query.addEventListener("change", listener);
  return () => query.removeEventListener("change", listener);
};
const getSnapshot = () => window.matchMedia(SHEET_QUERY).matches;
const getServerSnapshot = () => false;

export function useEditorElementWorkspace(panelOpen: boolean, closePanel: () => void) {
  const preferSheet = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const [addedId, setAddedId] = useState<string | null>(null);
  useEffect(() => {
    if (!addedId) return;
    const timer = window.setTimeout(() => setAddedId(null), 4000);
    return () => window.clearTimeout(timer);
  }, [addedId]);

  return {
    inSidebar: panelOpen && !preferSheet,
    addedId,
    noteAdded: setAddedId,
    // Below 768px the form covers the preview; on portrait tablets both may stay open.
    revealPreview: () => {
      if (window.matchMedia("(max-width: 767px)").matches) closePanel();
    },
  };
}
