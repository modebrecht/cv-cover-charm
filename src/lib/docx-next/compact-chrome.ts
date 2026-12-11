import {
  dossierFooterVisualHeightMmForOptions,
  dossierHeaderVisualHeightMmForOptions,
  effectiveDossierHeaderModeForOptions,
  type DossierChromeOptions,
} from "@/lib/dossier-chrome";
import type { DossierChromeDocumentContent } from "@/lib/dossier-chrome-content";
import { automaticBorderColor, dossierChromePaintSlots, dossierChromePaletteDefaults } from "@/lib/dossier-chrome-colors";
import { cvPalette } from "@/components/cv/palette";
import type { DocumentPart } from "./model";
import { color } from "./colors";
import {
  paintDefaultCompactMasthead,
  paintRuledCompactHeader,
  paintPrismCompactMasthead,
  paintOrbitCompactMasthead,
  paintCoveCompactMasthead,
  paintCoveCompactFooter,
  type RuledCompactHeaderPolicy,
  paintHorizonCompactMasthead,
  paintGlowCompactMasthead,
  paintPaleCanopyMasthead,
  paintNeonCompactMasthead,
  paintCitrusCompactMasthead,
  paintCitrusCompactFooter,
  type CompactMastheadPolicy,
} from "./compact-masthead";
import { applyCvPaintedFooterReserve } from "./cv-painted-footer";

export type SourceCompactBandPolicy = {
  footerOpacity: number;
  defaultColors?: { header: string; footer: string };
  preserveUnsupportedChrome?: true;
  useResolvedPaletteDefaults?: true;
  motifsBelowBands?: true;
  /** In classic CV, keep the required empty footer story outside the body reserve. */
  emptyNativeFooterAtPageEdge?: true;
  /** The browser reserves compact chrome but deliberately suppresses its decoration. */
  geometryOnly?: true;
  /** Edge CV repeats its opaque chrome slice of the stationery rail. */
  edgeCvRail?: true;
  /** Warm-white stationery with a fine accent edge and an outlined central seal. */
  stationerySeal?: true;
  horizonBand?: true;
  paleCanopy?: true;
  neonGlowMasthead?: true;
  glowMasthead?: true;
  defaultMasthead?: CompactMastheadPolicy;
  ruledCompactHeader?: RuledCompactHeaderPolicy;
  prismMasthead?: true;
  ledgerMasthead?: true;
  orbitMasthead?: true;
  coveCompactChrome?: "letter" | "cv";
  cornerCompactChrome?: true;
  transparentDefaultChrome?: true;
  /** Template gradient stops apply only to the shared default surface. */
  defaultGradient?: { angleDeg: number; middlePct: number; endSlot?: string };
  citrusChrome?: true;
  /** A distinct first-page template surface replaces the shared compact head. */
  headerContinuationOnly?: true;
};

/** Source-owned decorative bands. Word story distances never enlarge their paint.
 * Empty compact Web chrome has no implicit name. CV uses the shared band reserve.
 * Semantic/custom chrome requires a separate measured acceptance gate.
 */
export function composeSourceCompactBands(
  part: DocumentPart,
  options: DossierChromeOptions,
  content: DossierChromeDocumentContent,
  policy: SourceCompactBandPolicy,
  palette?: { template: string; colors: Record<string, string>; motifOpacity?: number },
) {
  const source = options.resolvedPalette ?? palette;
  // The synchronized dossier palette can omit individual swatches. CV
  // mastheads should read the same resolved slots as their browser CSS,
  // not restore unrelated template fallback hues (royal blue / indigo).
  const sharedCvMastheadSlots = part.id === "cv" && source &&
    import.meta.env.VITE_CV_FLOW_SHARED_COMPACT_MASTHEAD_LAB === "1"
    ? dossierChromePaintSlots(source.template, source.colors)
    : undefined;
  const defaults =
    policy.useResolvedPaletteDefaults && source
      ? dossierChromePaletteDefaults(source.template, source.colors)
      : policy.defaultColors;
  const coveCvSlots = policy.coveCompactChrome === "cv" && source
    ? dossierChromePaintSlots(source.template, source.colors)
    : undefined;
  const stationery = policy.stationerySeal && source ? cvPalette(source.colors) : undefined;
  const headerColor = options.headerBackgroundColor ?? stationery?.paper ?? defaults?.header;
  const footerColor = options.footerBackgroundColor ?? stationery?.paper ?? defaults?.footer;
  const incompatible = (reason: string) => {
    if (!policy.preserveUnsupportedChrome) throw Error(`DOCX Next compact chrome: ${reason}`);
  };
  if (
    options.headerMode !== "compact" ||
    effectiveDossierHeaderModeForOptions(options, 1) !== "compact" ||
    options.footerMode !== "compact" ||
    Object.values(content).some((text) => text?.trim()) ||
    options.headerGradientColor ||
    options.footerGradientColor ||
    !headerColor ||
    !footerColor
  )
    return incompatible(
      "Leere kompakte Kopf- und Fussstreifen benötigen eine Vollfarbe. Benutzertexte und andere Modi benötigen eine eigene Layoutprüfung.",
    );
  if (
    !Number.isFinite(policy.footerOpacity) ||
    policy.footerOpacity < 0 ||
    policy.footerOpacity > 1
  )
    throw Error("DOCX Next invalid compact footer opacity");
  const headerHeight = dossierHeaderVisualHeightMmForOptions(options);
  const continuationHeight = dossierHeaderVisualHeightMmForOptions(options, 1);
  const footerHeight = dossierFooterVisualHeightMmForOptions(options);
  const border = options.borderEnabled ? options.borderWidthMm : 0;
  if (
    ![headerHeight, continuationHeight, footerHeight, border].every(Number.isFinite) ||
    headerHeight !== continuationHeight ||
    headerHeight <= 0 ||
    footerHeight <= 0 ||
    headerHeight + footerHeight >= part.page.heightMm ||
    border < 0 ||
    border > Math.min(headerHeight, footerHeight)
  )
    return incompatible("Streifen und Trennlinien überschreiten die unterstützte Geometrie.");

  // Retain the renderer's existing empty header carrier: it owns page paint.
  // Replacing it with the renderer's exact-height empty story changes import
  // ordering of opaque page paper in supplementary Writer rendering.
  if ([...part.header, ...(part.firstHeader ?? [])].some((p) => p.runs.some((r) => r.text.trim())))
    return incompatible("Nichtleere Kopfzeile benötigt eine eigene Layoutprüfung.");
  part.footer = [];
  applyCvPaintedFooterReserve(part, options);
  if (policy.emptyNativeFooterAtPageEdge && part.id === "cv" && part.layout.mode === "classic") {
    // The painted surface is already reserved. Writer also reserves a native
    // story's distance even if the story carries no text. Its empty, exact
    // line stays below the visible body rather than taking space twice.
    part.page.footerDistanceMm = 0;
  }
  // Word PDF output can scale separately anchored shallow paint differently
  // despite equal saved extents. Reuse the existing single decorative page
  // asset so compact surfaces and their edge rules share one native transform.
  part.pagePaintComposition = "single-asset";
  part.pagePaintCoverage = "native-grid";
  // Source borders are horizontal band edges, never a full Word page border.
  part.chrome.borderColor = undefined;
  part.artwork = part.artwork.filter(
    (paint) => ![`${part.id}.artwork.header`, `${part.id}.artwork.footer`].includes(paint.id),
  );
  if (policy.geometryOnly) {
    if (policy.edgeCvRail && part.id === "cv" && source) {
      const colors = source.colors;
      const connected = import.meta.env.VITE_CV_FLOW_EDGE_STOCK_MASTHEAD_PAINT_LAB === "1" &&
        !options.headerBackgroundColor && !options.headerDifferentFirstPage && headerHeight === 4;
      const stock = connected ? dossierChromePaintSlots("edge", colors) : undefined;
      part.headerShapes = [
        ...(part.headerShapes ?? []),
        ...[
          { id: "rail", xMm: 0, widthMm: 7, heightMm: headerHeight, fill: stock?.primary ?? colors.primary ?? colors.accent ?? colors.secondary ?? colors.ink },
          { id: "signal", xMm: 7, widthMm: 1.2, heightMm: Math.min(29, headerHeight), fill: stock?.accent ?? colors.accent ?? colors.secondary ?? colors.primary ?? colors.ink },
        ].map((shape) => ({
          kind: "decorative-shape" as const, id: `cv.compact.edge.${shape.id}`,
          semanticText: false as const, shape: "rect" as const,
          xMm: shape.xMm, yMm: 0, widthMm: shape.widthMm, heightMm: shape.heightMm,
          radiusMm: 0, opacity: 1, fill: { color: color(shape.fill, "111111") },
          stroke: { color: "000000", widthMm: 0 },
        })),
      ];
      if (stock) {
        const accent = color(stock.accent, "1F2937");
        const secondary = color(stock.secondary, "1F2937");
        // The existing empty Word story paints the entire CSS signature
        // without allocating a second header paragraph or affecting CV rows.
        part.headerShapes.push({
          kind: "decorative-shape", id: "cv.compact.edge.connected", semanticText: false,
          shape: "rect", xMm: 8.2, yMm: 2.8, widthMm: 38, heightMm: 1.2,
          radiusMm: 0, cornerRadiiMm: [0, .6, .6, 0], opacity: 1,
          fill: { color: accent, angleDeg: 90, stops: [
            { color: accent, offsetPct: 0 }, { color: accent, offsetPct: 300 / 38 },
            { color: secondary, offsetPct: 300 / 38 + .01 }, { color: secondary, offsetPct: 100 },
          ] },
          stroke: { color: "000000", widthMm: 0 },
        });
      }
    }
    return;
  }
  const paint = (suffix: string, yMm: number, heightMm: number, fill: string, opacity: number) => {
    part.headerShapes = [
      ...(part.headerShapes ?? []),
      {
        kind: "decorative-shape",
        id: `${part.id}.compact.${suffix}`,
        semanticText: false,
        shape: "rect",
        xMm: 0,
        yMm,
        widthMm: part.page.widthMm,
        heightMm,
        radiusMm: 0,
        opacity,
        ...(policy.transparentDefaultChrome ? { paintLayer: 3 } : {}),
        ...(policy.headerContinuationOnly && suffix.startsWith("header")
          ? { repeat: "continuation" as const }
          : {}),
        fill: { color: fill },
        stroke: { color: "000000", widthMm: 0 },
      },
    ];
  };
  // A thin or ruled band uses the general editable-document paint below.
  // The unsupported decoration must not prevent exporting the CV body.
  if (stationery && headerHeight >= 2 && footerHeight >= 2 && !border) {
    const accent = color(stationery.accent, "8D6B2D");
    const paper = color(stationery.paper, "FCFBF8");
    for (const [zone, height, picked] of [
      ["header", headerHeight, options.headerBackgroundColor],
      ["footer", footerHeight, options.footerBackgroundColor],
    ] as const) {
      const isHeader = zone === "header";
      const top = isHeader ? 0 : part.page.heightMm - height;
      const edge = picked ? border : 0.28;
      paint(
        zone,
        top + (isHeader ? 0 : edge),
        height - edge,
        color(isHeader ? headerColor : footerColor, paper),
        1,
      );
      if (edge) paint(zone + "-edge", isHeader ? height - edge : top, edge, accent, 1);
      if (part.id === "cv" && source?.template === "edel" && !picked &&
          !options.headerDifferentFirstPage &&
          import.meta.env.VITE_CV_EDEL_STATIONERY_PARITY_LAB === "1") {
        // The second source stripe is 1.25–1.52 mm inside the painted edge.
        // It shares the existing artwork carrier and consumes no story space.
        paint(zone + "-inner-edge", isHeader ? height - edge - 1.52 : top + edge + 1.25,
          0.27, accent, 1);
      }
      const center = isHeader ? height - edge - 0.17 : top + edge + 0.17;
      const diameter = 2.2 * Math.SQRT2 - 0.28;
      part.headerShapes!.push({
        kind: "decorative-shape",
        id: `${part.id}.compact.${zone}-seal`,
        semanticText: false,
        shape: "path",
        path: "M 50 0 L 100 50 L 50 100 L 0 50 L 50 0",
        xMm: (part.page.widthMm - diameter) / 2,
        yMm: center - diameter / 2,
        widthMm: diameter,
        heightMm: diameter,
        radiusMm: 0,
        opacity: 1,
        fill: { color: paper },
        stroke: { color: accent, widthMm: 0.28 },
      });
    }
    return;
  }
  const neonDefaultMasthead = policy.neonGlowMasthead && !options.headerBackgroundColor;
  if (neonDefaultMasthead && (headerHeight <= 0.35 || border))
    return incompatible("Das Neon-Band benötigt genügend Höhe und keine zusätzliche Trennlinie.");
  const defaultGradient =
    policy.defaultGradient &&
    (!options.headerBackgroundColor ||
      options.headerBackgroundColor.toLowerCase() === defaults?.header.toLowerCase())
      ? policy.defaultGradient
      : undefined;
  const citrus = policy.citrusChrome && source ? {
    primary: source.colors.primary ?? defaults?.header ?? headerColor,
    secondary: source.colors.secondary ?? defaults?.footer ?? footerColor,
    paper: source.colors.bg ?? "#fffdf9",
  } : undefined;
  // The decorative Citrus strip has a reviewed short-height shape. For a
  // taller strip or an explicit edge, retain the configured solid bands.
  const paintCitrusMotif =
    citrus && !border && headerHeight > 0.35 && headerHeight <= 8 && footerHeight > 0.35
      ? citrus
      : undefined;
  if ((policy.cornerCompactChrome || policy.transparentDefaultChrome) && border &&
      (!options.headerBackgroundColor || !options.footerBackgroundColor))
    return incompatible("Die dekorativen Grundflächen benötigen bei Standardfarben keinen zusätzlichen Rahmen.");
  const headerBorder = defaultGradient ? 0 : border;
  // CSS border-box edges replace the surface in their strip; avoid double alpha.
  if (headerHeight > headerBorder && !(policy.paleCanopy && options.headerBackgroundColor)) {
    paint("header", 0, headerHeight - headerBorder, color(headerColor, "FFFFFF"),
      policy.transparentDefaultChrome && !options.headerBackgroundColor ? 0 : 1);
    if (paintCitrusMotif) {
      const shapes = part.headerShapes!;
      const base = shapes.pop()!;
      shapes.push(...paintCitrusCompactMasthead(
        base, paintCitrusMotif, palette?.motifOpacity ?? 1, !options.headerBackgroundColor,
      ));
    } else if (defaultGradient && source) {
      const shape = part.headerShapes!.at(-1)!;
      const { angleDeg, middlePct, endSlot = "accent" } = defaultGradient;
      const first = color(defaults?.header, "FFFFFF");
      const fallback = color(defaults?.footer, "FFFFFF");
      shape.fill = {
        color: first,
        angleDeg,
        stops: [
          { color: first, offsetPct: 0 },
          { color: color(source.colors.secondary, fallback), offsetPct: middlePct },
          { color: color(source.colors[endSlot], fallback), offsetPct: 100 },
        ],
      };
    } else if (!options.headerBackgroundColor && policy.glowMasthead && source) {
      const shapes = part.headerShapes!;
      const band = shapes.pop()!;
      shapes.push(...paintGlowCompactMasthead(band, {
        secondary: source.colors.secondary ?? cvPalette(source.colors).accent,
        paper: source.colors.bg ?? cvPalette(source.colors).paper,
      }));
    } else if (neonDefaultMasthead && source) {
      const shapes = part.headerShapes!;
      const band = shapes.pop()!;
      shapes.push(...paintNeonCompactMasthead(band, {
        primary: source.colors.primary ?? headerColor,
        secondary: source.colors.secondary ?? footerColor,
        paper: source.colors.bg ?? "#0d0b2b",
      }));
    } else if (policy.paleCanopy && source) {
      const shapes = part.headerShapes!;
      const band = shapes.pop()!;
      const colors = source.colors;
      shapes.push(...paintPaleCanopyMasthead(band, {
        secondary: colors.secondary ?? cvPalette(colors).accent,
        paper: cvPalette(colors).paper,
        accent: colors.accent ?? cvPalette(colors).accent,
      }));
    } else if (!options.headerBackgroundColor && policy.horizonBand && source) {
      const shapes = part.headerShapes!;
      const band = shapes.pop()!;
      const colors = source.colors;
      shapes.push(
        ...paintHorizonCompactMasthead(
          band,
          {
            secondary: colors.secondary ?? defaults?.footer ?? cvPalette(colors).accent,
            paper: colors.bg ?? cvPalette(colors).paper,
          },
          // Match the authored CV motif opacity without changing letter paint.
          part.id === "cv" ? (palette?.motifOpacity ?? 1) : 1,
        ),
      );
    } else if (!options.headerBackgroundColor && policy.cornerCompactChrome) {
      const shapes = part.headerShapes!;
      const base = shapes.pop()!;
      const width = Math.min(20, base.widthMm / 2);
      shapes.push(
        { ...base, id: `${base.id}.wash:corner-left`, widthMm: width,
          shape: "path", path: "M 0 0 L 100 0 L 0 100" },
        { ...base, id: `${base.id}.wash:corner-right`, xMm: base.widthMm - width, widthMm: width,
          shape: "path", path: "M 100 0 L 100 100 L 0 100" },
      );
    } else if (!options.headerBackgroundColor && policy.coveCompactChrome && source) {
      const shapes = part.headerShapes!;
      shapes.push(...paintCoveCompactMasthead(
        shapes.pop()!, dossierChromePaintSlots(source.template, source.colors),
      ));
    } else if (!options.headerBackgroundColor && policy.orbitMasthead && source) {
      const shapes = part.headerShapes!;
      shapes.push(...paintOrbitCompactMasthead(shapes.pop()!, sharedCvMastheadSlots ?? source.colors, palette?.motifOpacity ?? 1));
    } else if (!options.headerBackgroundColor && policy.prismMasthead && source) {
      const shapes = part.headerShapes!;
      shapes.push(...paintPrismCompactMasthead(shapes.pop()!, sharedCvMastheadSlots ?? source.colors));
    } else if (!options.headerBackgroundColor && policy.ledgerMasthead && source) {
      const shapes = part.headerShapes!;
      const band = shapes.pop()!;
      const slots = dossierChromePaintSlots(source.template, source.colors);
      const indexWidthMm = 9;
      // Non-overlapping native shapes keep the sand tab visible in both
      // section types, independently of Writer's shape stacking order.
      shapes.push({
        ...band, id: band.id + ".wash:sand-index", widthMm: indexWidthMm,
        fill: { color: color(slots.secondary, "D8C9B2") },
      }, {
        ...band, xMm: band.xMm + indexWidthMm, widthMm: band.widthMm - indexWidthMm,
        fill: { color: color(slots.primary, "1F2933") },
      });
    } else if (!options.headerBackgroundColor && policy.ruledCompactHeader && source) {
      const shapes = part.headerShapes!;
      // The stock Ledger browser header uses resolved CSS chrome slots.
      // An omitted secondary swatch is not a request to paint white paper.
      const slots = import.meta.env.VITE_CV_FLOW_LEDGER_COMPACT_PALETTE_LAB === "1" &&
        part.id === "cv" && source.template === "ledger"
        ? dossierChromePaintSlots(source.template, source.colors)
        : {
          primary: source.colors.primary,
          secondary: source.colors.secondary,
          paper: source.colors.bg ?? cvPalette(source.colors).paper,
        };
      shapes.push(...paintRuledCompactHeader(shapes.pop()!, policy.ruledCompactHeader, slots));
    } else if (!options.headerBackgroundColor && policy.defaultMasthead && source) {
      const shapes = part.headerShapes!;
      const band = shapes.pop()!;
      const colors = source.colors;
      shapes.push(
        ...paintDefaultCompactMasthead(
          band,
          policy.defaultMasthead,
          {
            secondary: colors.secondary ?? defaults?.footer ?? cvPalette(colors).accent,
            paper: colors.bg ?? cvPalette(colors).paper,
          },
          palette?.motifOpacity ?? 1,
        ),
      );
    }
  }
  if (footerHeight > border)
    paint(
      "footer",
      part.page.heightMm - footerHeight + border,
      footerHeight - border,
      color(footerColor, "FFFFFF"),
      (policy.cornerCompactChrome || policy.transparentDefaultChrome || policy.ledgerMasthead) &&
      !options.footerBackgroundColor
        ? 0 : policy.footerOpacity,
    );
  if (citrus && !options.footerBackgroundColor) {
    const shapes = part.headerShapes!;
    shapes.push(...paintCitrusCompactFooter(shapes.pop()!, citrus));
  }
  if (policy.coveCompactChrome && source && !options.footerBackgroundColor && footerHeight > border) {
    const shapes = part.headerShapes!;
    shapes.push(...paintCoveCompactFooter(
      shapes.pop()!,
      coveCvSlots ? { ...coveCvSlots, bg: coveCvSlots.paper } : source.colors,
    ));
  }
  if (border) {
    const colors = options.resolvedPalette?.colors ?? {};
    const edge = color(
      options.borderColor ??
        automaticBorderColor({
          colors,
          palette: cvPalette(colors),
          headerBackground: headerColor,
          footerBackground: footerColor,
          headerGradient: null,
          footerGradient: null,
        }),
      "000000",
    );
    if (headerBorder) paint("header-edge", headerHeight - headerBorder, headerBorder, edge, 1);
    paint("footer-edge", part.page.heightMm - footerHeight, border, edge, policy.footerOpacity);
  }
}

/** Match the browser's compact Edge signal on continuation sheets only.
 * Its established empty native header carries the stationery, so the
 * addition cannot reserve body layout space or alter first-page paint. */
export function projectEdgeContinuationSignal(
  part: DocumentPart, colors: Record<string, string>,
): void {
  if (part.id !== "cv" || part.layout.mode !== "classic" || !part.firstHeader ||
    part.pagePaintComposition !== "single-asset" || part.pagePaintCoverage !== "native-grid" ||
    part.blocks.filter(b => b.kind === "page-break").length !== 1) return;
  const shapes = part.headerShapes ?? [];
  if (shapes.some(s => s.id === "cv.compact.edge.connected")) return;
  const base = shapes.find(s => s.id === "cv.compact.edge.rail");
  const stripe = shapes.find(s => s.id === "cv.compact.edge.signal");
  if (!base || !stripe || base.repeat || stripe.repeat || base.widthMm !== 7 ||
    stripe.xMm !== 7 || stripe.widthMm !== 1.2 || base.yMm !== 0 || stripe.yMm !== 0 ||
    base.heightMm !== 4 || stripe.heightMm !== 4) return;
  const slots = dossierChromePaintSlots("edge", colors);
  const accent = color(slots.accent, "1F2937");
  const secondary = color(slots.secondary, "1F2937");
  const stripeEnd = 300 / 38;
  shapes.push({
    kind: "decorative-shape", id: "cv.compact.edge.continuation-signal", semanticText: false,
    repeat: "continuation", shape: "rect", xMm: 8.2, yMm: 2.8, widthMm: 38, heightMm: 1.2,
    radiusMm: 0, cornerRadiiMm: [0, .6, .6, 0], opacity: 1,
    fill: { color: accent, angleDeg: 90, stops: [
      {color: accent, offsetPct: 0}, {color: accent, offsetPct: stripeEnd},
      {color: secondary, offsetPct: stripeEnd + .01}, {color: secondary, offsetPct: 100},
    ] },
    stroke: { color: "000000", widthMm: 0 },
  });
}

/** The authored compact CV header repeats the same non-semantic Sonne seal.
 * The original exported markers prove a stock compact header; only the
 * continuation carrier gets a copy, never a different user-selected header. */
export function projectSolarContinuationSeal(part: DocumentPart): void {
  if (part.id !== "cv" || part.layout.mode !== "classic" || !part.firstHeader ||
      part.pagePaintComposition !== "single-asset" || part.pagePaintCoverage !== "native-grid" ||
      part.blocks.filter(b=>b.kind==="page-break").length !== 1) return;
  const shapes=part.headerShapes;
  if (!shapes?.some(s=>s.id==="cv.compact.header" && !s.repeat && s.heightMm===4)) return;
  const seal=shapes.filter(s=>s.id.startsWith("cv.compact.header.wash:solar-"));
  if (seal.length!==3 || seal.some(s=>s.semanticText || s.shape!=="circle" || s.repeat!=="first" ||
      !s.clipToPage || s.xMm<180 || s.xMm>185 || s.yMm>=0 || s.yMm < -4 ||
      s.widthMm!==s.heightMm || s.widthMm<10 || s.widthMm>13 ||
      s.opacity<=0 || s.opacity>1)) return;
  for (const s of seal) shapes.push({ ...s, id: s.id + ".continuation", repeat: "continuation" });
}
