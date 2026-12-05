import type { CoverData } from "../../src/components/cover/types";
import type { CvData } from "../../src/components/cv/types";
import type { LetterData } from "../../src/components/letter/types";
import legacy from "./legacy-demo-dossier.json" with { type: "json" };

// Historic pagination and DOCX evidence must not change with the classroom examples.
export const LEGACY_DEMO_COVER = legacy.cover as CoverData;
export const LEGACY_DEMO_CV = legacy.cv as CvData;
export const LEGACY_DEMO_LETTER = legacy.letter as LetterData;
