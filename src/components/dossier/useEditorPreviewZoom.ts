import { useEffect, useRef, useState } from "react";
import { PAGE } from "@/default-config";

/** 100 % is the editor canvas at 1 CSS pixel per layout pixel, not the fitted size. */
function fitPreviewScale(width: number, height: number): number {
  return Math.max(0.01, Math.floor(100 * Math.min(width / PAGE.WIDTH, height / PAGE.HEIGHT)) / 100);
}

function padding(value: string): number {
  return Number.parseFloat(value) || 0;
}

export function useEditorPreviewZoom({ retainNarrowSheetEdge = false } = {}) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const [choice, setChoice] = useState("auto");
  const [automatic, setAutomatic] = useState(0.4);
  const [narrowSheetInset, setNarrowSheetInset] = useState(0);

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    const narrow = window.matchMedia("(max-width: 1023px)");
    const remeasure = () => {
      const style = getComputedStyle(viewport);
      const width = viewport.clientWidth - padding(style.paddingLeft) - padding(style.paddingRight);
      const height =
        viewport.clientHeight - padding(style.paddingTop) - padding(style.paddingBottom);
      if (width > 0 && height > 0) setAutomatic(fitPreviewScale(width, height));
      // Keep the fit scale (and text rasterization) unchanged. The classic
      // double gutter can cut into a centered preview on narrow Chromium
      // scrollports, so move the sheet into the middle of the painted area.
      if (retainNarrowSheetEdge) {
        const gutters = style.scrollbarGutter === "stable both-edges" && narrow.matches
          ? viewport.offsetWidth - viewport.clientWidth - padding(style.borderLeftWidth) -
            padding(style.borderRightWidth)
          : 0;
        setNarrowSheetInset(Math.max(0, Math.floor(gutters / 4)));
      }
    };
    remeasure();
    // The viewport itself changes if the sidebar moves, the toolbar wraps,
    // or browser chrome changes the available height.
    const observer = new ResizeObserver(remeasure);
    observer.observe(viewport);
    if (retainNarrowSheetEdge) narrow.addEventListener("change", remeasure);
    return () => {
      observer.disconnect();
      if (retainNarrowSheetEdge) narrow.removeEventListener("change", remeasure);
    };
  }, [retainNarrowSheetEdge]);

  return {
    viewportRef,
    choice,
    setChoice,
    automatic,
    automaticInlineOffset: choice === "auto" ? -narrowSheetInset : 0,
    scale: choice === "auto" ? automatic : Number(choice),
  };
}
