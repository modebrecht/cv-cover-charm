import { useEffect, useRef, useState } from "react";
import { PAGE } from "@/default-config";

/** 100 % is the editor canvas at 1 CSS pixel per layout pixel, not the fitted size. */
function fitPreviewScale(width: number, height: number): number {
  return Math.max(0.01, Math.floor(100 * Math.min(width / PAGE.WIDTH, height / PAGE.HEIGHT)) / 100);
}

function padding(value: string): number {
  return Number.parseFloat(value) || 0;
}

export function useEditorPreviewZoom() {
  const viewportRef = useRef<HTMLDivElement>(null);
  const [choice, setChoice] = useState("auto");
  const [automatic, setAutomatic] = useState(0.4);

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    const remeasure = () => {
      const style = getComputedStyle(viewport);
      const width = viewport.clientWidth - padding(style.paddingLeft) - padding(style.paddingRight);
      const height =
        viewport.clientHeight - padding(style.paddingTop) - padding(style.paddingBottom);
      if (width > 0 && height > 0) setAutomatic(fitPreviewScale(width, height));
    };
    remeasure();
    // The viewport itself changes if the sidebar moves, the toolbar wraps,
    // or browser chrome changes the available height.
    const observer = new ResizeObserver(remeasure);
    observer.observe(viewport);
    return () => observer.disconnect();
  }, []);

  return {
    viewportRef,
    choice,
    setChoice,
    automatic,
    scale: choice === "auto" ? automatic : Number(choice),
  };
}
