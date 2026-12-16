import { useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { CoverCanvas } from "@/components/cover/CoverCanvas";
import { DEMO_DATA } from "@/components/cover/types";
import { CvCanvas } from "@/components/cv/CvCanvas";
import { DEMO_CV } from "@/components/cv/types";
import { LetterDocument } from "@/components/letter/LetterDocument";
import { DEMO_LETTER } from "@/components/letter/types";
import { PAGE } from "@/default-config";
import type { DossierChromeState } from "@/lib/dossier-chrome";
import {
  coverPdfDocumentFromSaved,
  cvPdfDocumentFromSaved,
  letterPdfDocumentFromSaved,
  type CoverPdfDocument,
  type CvPdfDocument,
  type LetterPdfDocument,
} from "@/lib/dossier-pdf-document";
import { resolveDossierChromeSnapshot } from "@/lib/dossier-resolved-chrome";
import type { CSSProperties, PointerEvent, ReactNode } from "react";
import styles from "./DossierSheetStack.module.css";
import { DossierStackPage, type StackDocumentPart } from "./DossierStackPage";

const exampleTemplate = "studio3";
const exampleCover = coverPdfDocumentFromSaved({ data: DEMO_DATA, template: exampleTemplate });
const exampleCv = cvPdfDocumentFromSaved({ data: DEMO_CV, design: { template: exampleTemplate } });
const exampleLetter = letterPdfDocumentFromSaved({
  data: DEMO_LETTER,
  design: { template: exampleTemplate },
});
const ignore = () => {};
const sheetRoutes = { cover: "/titelblatt", cv: "/lebenslauf", letter: "/anschreiben" } as const;
type SheetPart = StackDocumentPart;
const tapSlop = 9;
const maxTouchTapDuration = 450;

function partAt(scene: HTMLDivElement, x: number, y: number): SheetPart | null {
  // The top hit can be the 3D parent rather than the painted paper.
  for (const hit of scene.ownerDocument.elementsFromPoint(x, y)) {
    const sheet = hit.closest<HTMLElement>("[data-stack-part]");
    const part = sheet?.dataset.stackPart;
    if (
      sheet &&
      scene.contains(sheet) &&
      (part === "cover" || part === "cv" || part === "letter")
    ) {
      return part;
    }
  }
  return null;
}

const paperSize = {
  "--paper-width": `${PAGE.WIDTH}px`,
  "--paper-height": `${PAGE.HEIGHT}px`,
} as CSSProperties;

function Sheet({
  position,
  part,
  source,
  children,
}: {
  position: "left" | "right" | "front";
  part: SheetPart;
  source: "saved" | "example";
  children: ReactNode;
}) {
  return (
    <div className={styles[position]} data-stack-part={part} data-stack-source={source}>
      <div className={styles.frame} inert>
        <DossierStackPage part={part}>{children}</DossierStackPage>
      </div>
    </div>
  );
}

/** Read-only first pages. Pointing at a sheet previews it; a tap opens its editor. */
export function DossierSheetStack({
  documents,
  chromeState,
  suspend,
}: {
  documents: {
    cover: CoverPdfDocument | null;
    cv: CvPdfDocument | null;
    letter: LetterPdfDocument | null;
  };
  chromeState: DossierChromeState;
  suspend: boolean;
}) {
  const sceneRef = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    const updateWidth = (width: number) => {
      if (width > 0) {
        scene.style.setProperty("--scene-to-paper", String(width / PAGE.WIDTH));
      }
    };
    updateWidth(scene.clientWidth);
    const observer = new ResizeObserver(([entry]) => updateWidth(entry.contentRect.width));
    observer.observe(scene);
    return () => observer.disconnect();
  }, []);
  const navigate = useNavigate();
  const contactPointer = useRef<number | null>(null);
  const pointerType = useRef("");
  const press = useRef<{
    id: number;
    part: SheetPart;
    x: number;
    y: number;
    dragged: boolean;
    time: number;
  } | null>(null);
  const activate = useRef<SheetPart | null>(null);

  const followPointer = (event: PointerEvent<HTMLDivElement>) => {
    if (!event.isPrimary) return;
    if (event.pointerType !== "mouse" && event.pointerId !== contactPointer.current) return;
    const origin = press.current;
    if (
      origin?.id === event.pointerId &&
      Math.hypot(event.clientX - origin.x, event.clientY - origin.y) > tapSlop
    ) {
      origin.dragged = true;
    }
    const scene = event.currentTarget;
    const bounds = scene.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;

    // The tracking area is untransformed, so the tilt cannot move its own origin.
    const normal = (offset: number, size: number) =>
      Math.max(-1, Math.min(1, (offset / size) * 2 - 1));
    const x = normal(event.clientX - bounds.left, bounds.width);
    const y = normal(event.clientY - bounds.top, bounds.height);
    scene.style.setProperty("--stack-pan-x", `${x * 8}px`);
    scene.style.setProperty("--stack-pan-y", `${y * 5}px`);
    scene.style.setProperty("--stack-pitch", `${y * -5}deg`);
    scene.style.setProperty("--stack-yaw", `${x * 7}deg`);

    // Touch implicitly captures the first target. Hit-test the actual point so a
    // horizontal drag can still bring a different sheet to the front.
    const part = partAt(scene, event.clientX, event.clientY);
    if (part) {
      scene.dataset.activeSheet = part;
    } else if (event.pointerType === "mouse") {
      delete scene.dataset.activeSheet;
    }
  };

  const resetPointer = (event: PointerEvent<HTMLDivElement>) => {
    if (!event.isPrimary) return;
    const scene = event.currentTarget;
    contactPointer.current = null;
    delete scene.dataset.activeSheet;
    for (const property of ["--stack-pan-x", "--stack-pan-y", "--stack-pitch", "--stack-yaw"]) {
      scene.style.removeProperty(property);
    }
  };

  const cover = documents.cover ?? exampleCover;
  const cv = documents.cv ?? exampleCv;
  const letter = documents.letter ?? exampleLetter;
  const chrome = useMemo(
    () => resolveDossierChromeSnapshot(documents, chromeState),
    [documents, chromeState],
  );
  const exampleChrome = useMemo(
    () =>
      resolveDossierChromeSnapshot(
        { cover: exampleCover, cv: exampleCv, letter: exampleLetter },
        chromeState,
      ),
    [chromeState],
  );
  const cvChrome = documents.cv ? chrome.cv : exampleChrome.cv;
  const letterChrome = documents.letter ? chrome.letter : exampleChrome.letter;

  return (
    <div
      ref={sceneRef}
      className={styles.scene}
      aria-hidden="true"
      onPointerMove={followPointer}
      onPointerDown={(event) => {
        activate.current = null;
        press.current = null;
        if (!event.isPrimary || event.button !== 0) return;
        pointerType.current = event.pointerType;
        const part = partAt(event.currentTarget, event.clientX, event.clientY);
        if (part) {
          press.current = {
            id: event.pointerId,
            part,
            x: event.clientX,
            y: event.clientY,
            dragged: false,
            time: event.timeStamp,
          };
        }
        if (event.pointerType !== "mouse") {
          contactPointer.current = event.pointerId;
          followPointer(event);
        }
      }}
      onPointerUp={(event) => {
        const origin = press.current;
        press.current = null;
        if (
          event.isPrimary &&
          origin?.id === event.pointerId &&
          !origin.dragged &&
          (event.pointerType === "mouse" || event.timeStamp - origin.time <= maxTouchTapDuration) &&
          Math.hypot(event.clientX - origin.x, event.clientY - origin.y) <= tapSlop
        ) {
          activate.current = origin.part;
        }
        if (event.pointerType !== "mouse") resetPointer(event);
      }}
      onClick={() => {
        const part = activate.current;
        activate.current = null;
        if (part) void navigate({ to: sheetRoutes[part] });
      }}
      onContextMenu={(event) => {
        // A long touch is for inspecting the lifted page, not the browser's
        // selection/callout menu. Leave ordinary right clicks alone.
        if (pointerType.current !== "touch" && pointerType.current !== "pen") return;
        event.preventDefault();
        press.current = null;
        activate.current = null;
      }}
      onPointerCancel={(event) => {
        press.current = null;
        activate.current = null;
        resetPointer(event);
      }}
      onLostPointerCapture={resetPointer}
      onPointerLeave={(event) => {
        press.current = null;
        resetPointer(event);
      }}
      data-dossier-sheet-stack
      style={paperSize}
    >
      {/* Do not mount a second set of document nodes while the export dialog is active. */}
      {mounted && !suspend ? (
        <div className={styles.stack}>
          {cv ? (
            <Sheet position="left" part="cv" source={documents.cv ? "saved" : "example"}>
              <CvCanvas
                data={cv.data}
                design={cv.design}
                chromeOptions={cvChrome.options}
                chromeContact={cvChrome.contact}
                elements={cv.elements}
                elementStyles={cv.elementStyles}
                exportMode
                manageGlobalTemplateScope={false}
              />
            </Sheet>
          ) : null}
          {letter ? (
            <Sheet position="right" part="letter" source={documents.letter ? "saved" : "example"}>
              <LetterDocument
                data={letter.data}
                design={letter.design}
                chromeOptions={letterChrome.options}
                chromeContact={letterChrome.contact}
                exportMode
                ariaLabel="Vorschau Motivationsschreiben"
              />
            </Sheet>
          ) : null}
          {cover ? (
            <Sheet position="front" part="cover" source={documents.cover ? "saved" : "example"}>
              <CoverCanvas
                template={cover.template}
                data={cover.data}
                colors={cover.colors}
                blocks={cover.blocks}
                selected={null}
                onSelect={ignore}
                onMove={ignore}
                fontScale={cover.fontScale}
                editable={false}
                manageGlobalTemplateScope={false}
              />
            </Sheet>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
