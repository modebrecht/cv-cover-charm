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
}: {
  children: ReactNode;
  scale: number;
  overlay?: (scale: number) => ReactNode;
}) {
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

  return (
    <div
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
