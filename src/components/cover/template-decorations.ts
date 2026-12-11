import type { Block, BlockStyle, ShapeKind, TemplateId } from "./types";
import type { StyleOverrides } from "./layouts-base";

type DecorSpec = {
  id: string;
  label: string;
  shape: ShapeKind;
  x: number;
  y: number;
  w: number;
  h?: number;
  color: string;
  fill?: string | null;
  opacity?: number;
  strokeWidth?: number;
  radius?: number;
  gradFrom?: string | null;
  gradTo?: string;
  gradAngle?: number;
  path?: string;
};

const baseStyle: BlockStyle = {
  x: 0,
  y: 0,
  w: 10,
  size: 1,
  color: "primary",
  align: "left",
  weight: 400,
  italic: false,
  underline: false,
  uppercase: false,
  tracking: 0,
  lineHeight: 1,
  opacity: 1,
  font: "sans",
  hidden: false,
  list: "none",
  bg: null,
  padX: 0,
  padY: 0,
  bgRadius: 0,
};

const rect = (
  id: string,
  label: string,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  opacity = 1,
): DecorSpec => ({
  id,
  label,
  shape: "rect",
  x,
  y,
  w,
  h,
  color,
  fill: color,
  strokeWidth: 0,
  opacity,
});

const circle = (
  id: string,
  label: string,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  opacity = 1,
): DecorSpec => ({
  id,
  label,
  shape: "circle",
  x,
  y,
  w,
  h,
  color,
  fill: color,
  strokeWidth: 0,
  opacity,
});

const line = (
  id: string,
  label: string,
  x: number,
  y: number,
  w: number,
  thickness: number,
  color: string,
  opacity = 1,
): DecorSpec => ({
  id,
  label,
  shape: "line",
  x,
  y,
  w,
  h: 0,
  color,
  fill: null,
  strokeWidth: thickness,
  opacity,
});

const pathShape = (
  id: string,
  label: string,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  path: string,
): DecorSpec => ({
  id,
  label,
  shape: "path",
  x,
  y,
  w,
  h,
  color,
  fill: color,
  strokeWidth: 0,
  path,
});

/**
 * Simple visual primitives that belong to a template but should behave like
 * normal editor elements. Full-page backgrounds, frames, clipped hero masks
 * and other complex structural artwork deliberately stay in CoverBackground.
 */
const DECORATIONS: Partial<Record<string, DecorSpec[]>> = {
  diagonal: [
    pathShape(
      "decor-diagonal-top",
      "Oberes Dreieck",
      0,
      0,
      210,
      191,
      "primary",
      "M0 0 H100 L0 100 Z",
    ),
    pathShape(
      "decor-diagonal-bottom",
      "Unteres Dreieck",
      62,
      159,
      148,
      138,
      "primary",
      "M100 0 V100 H0 Z",
    ),
  ],

  modern: [
    // Modern bleibt bewusst ruhig: nur die weiche Kreisfläche, keine
    // dekorativen Striche oder Farbbänder im Bewerbungsdossier. Der Halo bleibt
    // konzentrisch zum 52-mm-Foto, endet aber klar unter der Kopfzeile.
    circle("modernAccentCircle", "Kreisfläche", 118, 30, 74, 74, "accent", 0.1),
  ],


  colorful: [
    rect("decor-top-band", "Kopfband", 0, 0, 210, 28, "primary"),
    rect("decor-left-field", "Linke Farbfläche", 0, 28, 70, 80, "secondary"),
    rect("decor-middle-field", "Mittlere Farbfläche", 70, 28, 45, 80, "tertiary"),
    rect("decor-bottom-band", "Unteres Farbband", 0, 289, 210, 8, "secondary"),
  ],

  blockig: [
    rect("decor-top-block", "Linke Fläche", 0, 0, 72, 297, "primary"),
    rect("decor-accent-band", "Akzentband", 72, 0, 138, 34, "accent"),
    // Keep these IDs for deliberately customised legacy shapes.
    rect("decor-top-right", "Eckblock", 174, 0, 36, 18, "primary"),
    rect("decor-bottom-block", "Kontaktblock", 0, 232, 72, 65, "primary"),
  ],

  edelBlockig: [
    rect("decor-top-band", "Kopfband", 0, 0, 210, 36, "primary"),
    line("decor-top-rule", "Obere Trennlinie", 0, 36, 210, 0.159, "accent", 0.7),
    rect("decor-vertical-rule", "Vertikale Trennlinie", 78, 48, 0.6, 82, "accent", 0.5),
    rect("decor-bottom-field", "Fussfläche", 0, 232, 210, 65, "primary"),
  ],

  serioes: [
    rect("decor-top-band", "Kopfband", 0, 0, 210, 6, "primary"),
    line("decor-header-rule", "Kopf-Trennlinie", 20, 36, 170, 0.132, "accent"),
    rect("decor-bottom-band", "Unteres Farbband", 0, 294, 210, 3, "primary"),
  ],

  human: [
    circle("decor-organic-top", "Obere Kreisfläche", -40, -70, 190, 150, "secondary", 0.85),
    circle("decor-organic-bottom", "Untere Kreisfläche", 135, 222, 120, 120, "secondary", 0.6),
  ],

  welle: [
    // Linie und Farbfeld teilen sich dieselbe Kante; das Farbfeld reicht bis A4 unten.
    rect("decor-bottom-field", "Unteres Farbfeld", 0, 176, 210, 121, "primary"),
    line("decor-horizon-rule", "Horizontlinie", 0, 176, 210, 0.6, "secondary"),
  ],

  terracotta: [
    rect("decor-side-column", "Farbspalte", 0, 0, 70, 297, "primary"),
    rect("decor-column-edge", "Spaltenkante", 66, 0, 1.2, 297, "secondary", 0.9),
  ],

  sonne: [
    rect("decor-top-field", "Kopffläche", 0, 0, 210, 148.5, "primary"),
    circle("decor-photo-circle", "Helle Kreisfläche", 114, 16, 78, 78, "bg"),
  ],

  studio: [
    rect("decor-side-column", "Dunkle Spalte", 0, 0, 72, 297, "primary"),
    rect("decor-name-band", "Farbbanner", 72, 24, 138, 38, "accent"),
    circle("decor-soft-circle", "Kreisfläche", 112, 128, 92, 92, "accent", 0.22),
    rect("decor-bottom-band", "Unteres Farbband", 72, 291, 138, 6, "accent"),
  ],

  neon: [
    {
      ...circle("decor-blob-one", "Verlaufsfläche 1", -45, -40, 150, 130, "primary", 0.95),
      gradFrom: "secondary",
      gradTo: "primary",
      gradAngle: 135,
    },
    {
      ...circle("decor-blob-two", "Verlaufsfläche 2", 126, 138, 112, 108, "primary", 0.8),
      gradFrom: "secondary",
      gradTo: "primary",
      gradAngle: 135,
    },
    {
      ...circle("decor-blob-three", "Verlaufsfläche 3", 20, 196, 36, 36, "primary", 0.5),
      gradFrom: "secondary",
      gradTo: "primary",
      gradAngle: 135,
    },
  ],

  aurora: [
    {
      ...rect("decor-bottom-band", "Unteres Farbband", 0, 292, 210, 5, "primary"),
      gradFrom: "primary",
      gradTo: "secondary",
      gradAngle: 90,
    },
  ],

  verlauf: [
    circle("decor-soft-circle-left", "Kreisfläche links", -30, 168, 150, 150, "bg", 0.1),
    circle("decor-soft-circle-right", "Kreisfläche rechts", 128, -24, 110, 110, "bg", 0.12),
  ],

  pastell: [rect("decor-top-band", "Kopfband", 12, 12, 186, 3, "secondary", 0.72)],

  freundlich: [
    rect("decor-top-field", "Kopffläche", 0, 0, 210, 115, "primary"),
    circle("decor-large-circle", "Grosse Kreisfläche", 90, -40, 160, 160, "secondary", 0.9),
    circle("decor-small-circle", "Kleine Kreisfläche", -25, 60, 80, 80, "secondary", 0.55),
  ],
};

function blockFromSpec(spec: DecorSpec, overrides: StyleOverrides): Block {
  const ratio = spec.h === undefined || spec.shape === "line" ? 0 : spec.h / Math.max(spec.w, 0.01);
  const fill = spec.fill !== undefined ? spec.fill : spec.shape === "line" ? null : spec.color;
  return {
    id: spec.id,
    label: spec.label,
    kind: "shape",
    shape: spec.shape,
    path: spec.path,
    lines: [],
    style: {
      ...baseStyle,
      x: spec.x,
      y: spec.y,
      w: spec.w,
      ratio,
      color: spec.color,
      fill,
      opacity: spec.opacity ?? 1,
      strokeWidth: spec.strokeWidth ?? (spec.shape === "line" ? 0.4 : 0),
      bgRadius: spec.radius ?? 0,
      gradFrom: spec.gradFrom,
      gradTo: spec.gradTo,
      gradAngle: spec.gradAngle,
      ...(overrides[spec.id] ?? {}),
    },
  };
}

export function templateDecorations(template: TemplateId, overrides: StyleOverrides): Block[] {
  return (DECORATIONS[template as string] ?? [])
    .filter((spec) => {
      const replacedDefault = template === "colorful" || (template === "pastell" && spec.id === "decor-top-band") ||
        (template === "blockig" && ["decor-top-right", "decor-bottom-block"].includes(spec.id));
      return !replacedDefault || Object.keys(overrides[spec.id] ?? {}).length > 0;
    })
    .map((spec) => blockFromSpec(spec, overrides));
}
