import { useEffect, useRef, useState, type ReactNode } from "react";
import { PAGE } from "@/default-config";

/**
 * Scales the editor canvas without changing its layout coordinates. The CV
 * can grow to several physical pages; the wrapper reserves their scaled height.
 */
export function ScaledPreview({
  children,
  scale,
  overlay,
  snapCvPaper = false,
  snapCvContinuation = false,
}: {
  children: ReactNode;
  scale: number;
  overlay?: (scale: number) => ReactNode;
  snapCvPaper?: boolean;
  snapCvContinuation?: boolean;
}) {
  const frameRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const [sheetHeight, setSheetHeight] = useState<number>(PAGE.HEIGHT);

  useEffect(() => {
    const sheet = sheetRef.current;
    if (!sheet) return;
    const update = () => setSheetHeight(sheet.offsetHeight);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(sheet);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const frame = frameRef.current;
    const sheet = sheetRef.current;
    if (!snapCvPaper || !frame || !sheet || !(scale > 0)) return;
    // Desktop centring can place the A4 edge between whole CSS pixels
    // even when the surrounding viewport is already aligned. Keep the
    // paper uniformly scaled and do not touch scroll or inter-page spacing.
    const viewport = frame.closest("[data-editor-preview-viewport]");
    const desktop = window.matchMedia("(min-width: 768px)");
    let scheduled = 0;
    const align = () => {
      scheduled = 0;
      if (!desktop.matches) {
        sheet.style.removeProperty("translate");
        return;
      }
      const x = frame.getBoundingClientRect().left + (viewport?.scrollLeft ?? 0);
      sheet.style.translate = `${Math.round(x) - x}px 0px`;
    };
    const settle = () => {
      if (scheduled) return;
      scheduled = window.requestAnimationFrame(align);
    };
    align();
    const observer = new ResizeObserver(settle);
    if (viewport) observer.observe(viewport);
    observer.observe(frame);
    window.addEventListener("resize", settle);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", settle);
      if (scheduled) window.cancelAnimationFrame(scheduled);
      sheet.style.removeProperty("translate");
    };
  }, [scale, snapCvPaper]);

  useEffect(() => {
    const frame = frameRef.current;
    const sheet = sheetRef.current;
    if (!snapCvContinuation || !frame || !sheet || !(scale > 0)) return;
    const viewport = frame.closest("[data-editor-preview-viewport]");
    const narrow = window.matchMedia("(max-width: 767px)");
    const corrections = new Map<HTMLElement, number>();
    let scheduled = 0;
    const clear = (element: HTMLElement) => element.style.removeProperty("translate");
    const align = () => {
      scheduled = 0;
      const live = narrow.matches && scale < 1
        ? [...sheet.querySelectorAll<HTMLElement>(
            '[data-dossier-document="cv"][data-export-mode="false"] [data-cv-page]:not([data-cv-page="0"])',
          )]
        : [];
      for (const [page] of corrections) {
        if (live.includes(page)) continue;
        clear(page);
        corrections.delete(page);
      }
      for (const page of live) {
        const previous = corrections.get(page) ?? 0;
        // A paint-only subpixel offset: no page size, pagination, or
        // unscaled inter-page gap is changed. Scroll coordinates cancel out.
        const y = page.getBoundingClientRect().top + (viewport?.scrollTop ?? 0) - previous * scale;
        const correction = (Math.round(y) - y) / scale;
        if (Math.abs(correction - previous) < 0.01) continue;
        page.style.translate = `0px ${correction}px`;
        corrections.set(page, correction);
      }
    };
    const settle = () => {
      if (!scheduled) scheduled = window.requestAnimationFrame(align);
    };
    align();
    const geometry = new ResizeObserver(settle);
    geometry.observe(sheet);
    if (viewport) geometry.observe(viewport);
    const children = new MutationObserver(settle);
    children.observe(sheet, { childList: true, subtree: true });
    narrow.addEventListener("change", settle);
    return () => {
      narrow.removeEventListener("change", settle);
      geometry.disconnect();
      children.disconnect();
      if (scheduled) window.cancelAnimationFrame(scheduled);
      for (const [page] of corrections) clear(page);
    };
  }, [scale, snapCvContinuation]);

  return (
    <div
      ref={frameRef}
      data-editor-preview-scale={scale}
      className="relative mx-auto"
      style={{ width: PAGE.WIDTH * scale, height: sheetHeight * scale }}
    >
      {/* CSS transforms alone keep the unscaled overflow area scrollable. Clip
          that phantom area without clipping the A4 edge or its small shadow. */}
      <div className="absolute inset-0" style={{ overflow: "clip", overflowClipMargin: "8px" }}>
        <div
          ref={sheetRef}
          style={{
            width: PAGE.WIDTH,
            minHeight: PAGE.HEIGHT,
            transform: `scale(${scale})`,
            transformOrigin: "top left",
          }}
        >
          {children}
        </div>
      </div>
      {overlay?.(scale)}
    </div>
  );
}
