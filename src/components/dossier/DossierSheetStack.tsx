import { useEffect, useMemo, useState } from "react";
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
import type { CSSProperties, ReactNode } from "react";
import styles from "./DossierSheetStack.module.css";

const exampleTemplate = "studio3";
const exampleCover = coverPdfDocumentFromSaved({ data: DEMO_DATA, template: exampleTemplate });
const exampleCv = cvPdfDocumentFromSaved({ data: DEMO_CV, design: { template: exampleTemplate } });
const exampleLetter = letterPdfDocumentFromSaved({
  data: DEMO_LETTER,
  design: { template: exampleTemplate },
});
const ignore = () => {};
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
  part: "cover" | "cv" | "letter";
  source: "saved" | "example";
  children: ReactNode;
}) {
  return (
    <div className={styles[position]} data-stack-part={part} data-stack-source={source}>
      <div className={styles.frame}>
        <div className={styles.paper}>{children}</div>
      </div>
    </div>
  );
}

/** First pages of the saved project in a separate, non-interactive preview. */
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
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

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
      className={styles.scene}
      aria-hidden="true"
      inert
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
