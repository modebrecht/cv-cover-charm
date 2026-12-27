import { DEFAULTS, FONT } from "@/default-config";
import { dossierDefaultFontKey } from "@/lib/dossier-theme";
import type { Block, BlockStyle, ColorSlot, CoverData, CustomField, TemplateId } from "./types";
import { coverAttachmentValues, withoutBlockGeometry } from "./types";
import { buildBlocks as buildBaseBlocks } from "./layouts-base";
import type { StyleOverrides } from "./layouts-base";
import { isFreshTemplate, isSelectableDossierTemplate } from "./fresh-templates";
import { templateDecorations } from "./template-decorations";
import { applyForestFlowCoverDefaults } from "./forest-flow-cover-defaults";
import { applyOrbitCoverDefaults } from "./orbit-cover-defaults";
import { hasUserStyle, withUserStyleKeys, type UserStyledBlock } from "./user-style-precedence";
import "./editable-decorations.css";
import "./fresh-cover-visual-cleanup.css";
import "./template-typography-fixes.css";
import "./edel-dark.css";

// Keep the established layout catalogue in a stable base module. Simple visual
// primitives live exactly once as editor blocks in template-decorations.ts;
// CoverBackground is reserved for structural masks, frames and page surfaces.
export * from "./layouts-base";

const MODERN_TOP_CLUSTER_OFFSET_MM = 6;
const COVER_BEILAGEN_RIGHT_X_MM = 110;
const COVER_BEILAGEN_WIDTH_MM = 80;
const COVER_BEILAGEN_MAX_BOTTOM_MM = 276;
const DIAGONAL_BEILAGEN_X_MM = 142;
const DIAGONAL_BEILAGEN_WIDTH_MM = 48;

// Authored sizes precede the editor's default scale. This sets a default,
// not a minimum for user-specified sizes or the overall size slider.
const COVER_DETAIL_TEXT_DEFAULT_PT = 14 / FONT.DEFAULT_SCALE;
function withDefaultDetailTextSize(block: Block): Block {
  if (block.kind !== "text" || !["kontakt", "beilagen", "lehrbeginn"].includes(block.id) ||
      hasUserStyle(block, "size") || block.style.size >= COVER_DETAIL_TEXT_DEFAULT_PT)
    return block;
  return { ...block, style: { ...block.style, size: COVER_DETAIL_TEXT_DEFAULT_PT } };
}

const EDITORIAL_HEADING_IDS = new Set(["eyebrow", "kicker", "kontaktTitel", "anTitel"]);
const COVER_FOOTER_BLOCK_IDS = new Set(["kontaktTitel", "kontakt", "beilagenTitel", "beilagen"]);

/**
 * Reconnect Kontakt and Beilagen to the active template's footer grid without
 * discarding deliberate typography, colour or visibility changes.
 */
export function resetCoverFooterGeometry(overrides: StyleOverrides): StyleOverrides {
  return Object.fromEntries(
    Object.entries(overrides).map(([id, style]) => [
      id,
      COVER_FOOTER_BLOCK_IDS.has(id) ? withoutBlockGeometry(style) : style,
    ]),
  );
}

function setDefaultStyle<K extends keyof BlockStyle>(
  patch: Partial<BlockStyle>,
  blockOverrides: Partial<BlockStyle>,
  key: K,
  value: BlockStyle[K],
) {
  if (blockOverrides[key] === undefined) patch[key] = value;
}

/**
 * Visual defaults that need to be applied after the legacy layout catalogue.
 * Explicit per-element edits always win; this only corrects template defaults.
 */
function typographyDefaultPatch(
  template: TemplateId,
  block: Block,
  overrides: StyleOverrides,
): Partial<BlockStyle> {
  const patch: Partial<BlockStyle> = {};
  const blockOverrides = overrides[block.id] ?? {};

  // Fresh templates currently reuse proven legacy geometry, but typography must
  // come from their real dossier family rather than the old Warm/sans fallback.
  if (isFreshTemplate(template)) {
    setDefaultStyle(patch, blockOverrides, "font", dossierDefaultFontKey(template));
  }

  // 02 Editorial deliberately uses one restrained serif system. Keep the
  // profession as the single italic display accent; everything around it is a
  // quieter roman hierarchy rather than a mix of caps, italics and wide tracking.
  if (template === "klassisch") {
    if (EDITORIAL_HEADING_IDS.has(block.id)) {
      setDefaultStyle(patch, blockOverrides, "uppercase", false);
      setDefaultStyle(patch, blockOverrides, "weight", 600);
      setDefaultStyle(patch, blockOverrides, "tracking", 0.04);
    }

    if (block.id === "ortDatum") {
      setDefaultStyle(patch, blockOverrides, "italic", false);
      setDefaultStyle(patch, blockOverrides, "tracking", 0);
    }

    if (block.id === "beruf") {
      setDefaultStyle(patch, blockOverrides, "italic", true);
      setDefaultStyle(patch, blockOverrides, "weight", 600);
      setDefaultStyle(patch, blockOverrides, "tracking", 0);
    }

    if (block.id === "name") {
      setDefaultStyle(patch, blockOverrides, "weight", 700);
      // Match the existing Editorial name line box in the measured DOCX;
      // otherwise the default 1.35 reserve overlaps the Apprenticeship line.
      setDefaultStyle(patch, blockOverrides, "lineHeight", 1.03);
      setDefaultStyle(patch, blockOverrides, "tracking", -0.01);
    }

    if (block.id === "lehrbeginn") {
      setDefaultStyle(patch, blockOverrides, "italic", false);
      setDefaultStyle(patch, blockOverrides, "tracking", 0);
    }
  }

  return patch;
}

function templateDefaultAdjustment(
  template: TemplateId,
  block: Block,
  overrides: StyleOverrides,
): Block {
  let adjusted = block;
  const typographyPatch = typographyDefaultPatch(template, block, overrides);
  if (Object.keys(typographyPatch).length > 0) {
    adjusted = { ...adjusted, style: { ...adjusted.style, ...typographyPatch } };
  }
  adjusted = applyForestFlowCoverDefaults(template, adjusted, overrides);
  if (String(template) === "orbit") adjusted = applyOrbitCoverDefaults(adjusted, overrides);

  // Horizon places the portrait on the same centre axis as the name. Use
  // authored defaults rather than CSS/native offsets so a saved move still wins.
  if (String(template) === "horizon" && (block.id === "foto" || block.id === "lehrbeginn")) {
    const defaults: Partial<BlockStyle> = block.id === "foto"
      ? { x: 80.4, y: 75, w: 49.2 }
      : { bg: "accent", opacity: 1 };
    const patch: Partial<BlockStyle> = {};
    const custom = overrides[block.id] ?? {};
    for (const key of Object.keys(defaults) as (keyof BlockStyle)[])
      setDefaultStyle(patch, custom, key, defaults[key]);
    adjusted = { ...adjusted, style: { ...adjusted.style, ...patch } };
  }

  // Brief intentionally reuses Modern's base geometry. Keep the document label
  // on the same corrected 20mm left margin as Modern unless the user moved it.
  if (
    (template === "modern" || (template as string) === "brief") &&
    block.id === "eyebrow" &&
    overrides[block.id]?.x === undefined
  ) {
    adjusted = { ...adjusted, style: { ...adjusted.style, x: 20 } };
  }

  if (template === "modern") {
    if (
      (block.id === "foto" || block.id === "modernAccentCircle") &&
      overrides[block.id]?.y === undefined
    ) {
      adjusted = {
        ...adjusted,
        style: { ...adjusted.style, y: adjusted.style.y + MODERN_TOP_CLUSTER_OFFSET_MM },
      };
    }
  }

  // Sonne used to stop its lower information cluster around 196mm, leaving a
  // large accidental empty area below it. Match the rest of the catalogue:
  // contact sits on the shared print-safe lower anchor and Beilagen inherits
  // the same anchor from the contact block. Explicit user moves still win.
  if (template === "sonne" && block.id === "kontakt" && overrides[block.id]?.y === undefined) {
    adjusted = {
      ...adjusted,
      style: { ...adjusted.style, y: COVER_BEILAGEN_MAX_BOTTOM_MM, anchorBottom: true },
    };
  }

  // Studio had split one semantic phrase across two unrelated zones: the
  // profession lived in the yellow band while "Bewerbung um eine Lehrstelle
  // als" floated much lower on the white page. Keep the application statement
  // together inside the band, then give the applicant name its own clear level
  // below. These are defaults only; explicit editor moves still win.
  if (template === "studio") {
    const custom = overrides[block.id] ?? {};
    const withDefaults = (patch: Partial<BlockStyle>) => {
      const next: Partial<BlockStyle> = {};
      for (const [key, value] of Object.entries(patch) as Array<
        [keyof BlockStyle, BlockStyle[keyof BlockStyle]]
      >) {
        if (custom[key] === undefined) (next as Record<string, unknown>)[key] = value;
      }
      adjusted = { ...adjusted, style: { ...adjusted.style, ...next } };
    };

    if (block.id === "kicker") {
      withDefaults({
        x: 84,
        y: 34,
        w: 100,
        size: 8.5,
        color: "primary",
        uppercase: true,
        weight: 700,
        tracking: 0.18,
        lineHeight: 1.15,
        follows: null,
        above: null,
        anchorBottom: false,
        maxLines: 2,
      });
    } else if (block.id === "beruf") {
      withDefaults({
        x: 84,
        y: 43,
        w: 100,
        size: 18,
        color: "ink",
        weight: 700,
        tracking: 0.04,
        lineHeight: 1.08,
        follows: null,
        above: null,
        anchorBottom: false,
        maxLines: 2,
      });
    } else if (block.id === "name") {
      withDefaults({
        x: 84,
        y: 72,
        w: 100,
        size: 22,
        color: "ink",
        weight: 800,
        uppercase: true,
        tracking: 0.02,
        lineHeight: 1.05,
        follows: null,
        above: null,
        anchorBottom: false,
      });
    } else if (block.id === "lehrbeginn") {
      withDefaults({
        x: 84,
        y: 94,
        w: 49,
        size: 9,
        color: "ink",
        weight: 700,
        bg: null,
        padX: 0,
        padY: 0,
        follows: null,
        above: null,
        anchorBottom: false,
      });
    } else if (block.id === "ortDatum") {
      withDefaults({
        x: 84,
        y: 104,
        w: 100,
        size: 9,
        color: "ink",
        opacity: 0.6,
        follows: null,
        above: null,
        anchorBottom: false,
      });
    }
  }

  if ((template === "blockig" || template === "colorful") && block.id === "kicker") {
    adjusted = {
      ...adjusted,
      style: {
        ...adjusted.style,
        ...(overrides[block.id]?.w === undefined ? { w: 174 } : {}),
        ...(overrides[block.id]?.maxLines === undefined ? { maxLines: 1 } : {}),
      },
    };
  }

  if (template === "colorful") {
    const defaults: Record<string, Partial<BlockStyle>> = {
      foto: { x: 138, y: 51, fill: "bg", color: "secondary" },
      name: { x: 22, y: 108, w: 161, size: 23, weight: 700, color: "ink", lineHeight: 1.12 },
      kicker: { x: 22, y: 125, w: 160, color: "secondary", follows: "name", gap: 4 },
      beruf: { x: 22, y: 132, w: 166, size: 29, follows: "kicker", gap: 1.5 },
      lehrbeginn: { x: 22, y: 149, follows: "beruf", gap: 3, opacity: 1 },
      kontakt: { x: 22 },
      kontaktTitel: { x: 22, color: "secondary" },
    };
    const patch: Partial<BlockStyle> = {};
    for (const key of Object.keys(defaults[block.id] ?? {}) as (keyof BlockStyle)[])
      setDefaultStyle(patch, overrides[block.id] ?? {}, key, defaults[block.id][key]);
    // Saved manual vertical placement must not acquire an automatic anchor.
    if (overrides[block.id]?.y !== undefined && overrides[block.id]?.follows === undefined)
      delete patch.follows;
    adjusted = { ...adjusted, style: { ...adjusted.style, ...patch } };
  }

  // A continuous left rail and a shallow orange band organise Blockig's cover.
  // User moves, resizes and colour overrides still win.
  if (template === "blockig") {
    const custom = overrides[block.id] ?? {};
    const withDefaults = (patch: Partial<BlockStyle>) => {
      const next: Partial<BlockStyle> = {};
      for (const [key, value] of Object.entries(patch) as Array<
        [keyof BlockStyle, BlockStyle[keyof BlockStyle]]
      >) {
        if (custom[key] === undefined) (next as Record<string, unknown>)[key] = value;
      }
      adjusted = { ...adjusted, style: { ...adjusted.style, ...next } };
    };

    if (block.id === "eyebrow") {
      withDefaults({ x: 15, y: 17, w: 44, size: 9, color: "bg", tracking: 0.28 });
    } else if (block.id === "ortDatum") {
      withDefaults({ x: 126, y: 18, w: 66, size: 9, color: "ink", align: "right" });
    } else if (block.id === "foto") {
      withDefaults({ x: 132, y: 51, w: 48, ratio: 1, radius: 0, color: "accent" });
    } else if (block.id === "kicker") {
      withDefaults({ x: 86, y: 111, w: 104, size: 9, color: "accent", tracking: 0.18 });
    } else if (block.id === "beruf") {
      withDefaults({
        x: 86,
        y: 122,
        w: 108,
        size: 29,
        color: "ink",
        weight: 800,
        uppercase: true,
        tracking: -0.025,
        lineHeight: 1.02,
      });
    } else if (block.id === "name") {
      withDefaults({
        x: 86,
        y: 173,
        w: 104,
        size: 15,
        color: "primary",
        weight: 800,
        uppercase: true,
        tracking: 0.1,
      });
    } else if (block.id === "lehrbeginn") {
      withDefaults({ x: 86, y: 185, w: 104, size: 9.5, color: "ink", weight: 600 });
    } else if (block.id === "kontaktTitel") {
      withDefaults({ x: 10, w: 59, color: "accent", tracking: 0.22 });
    } else if (block.id === "kontakt") {
      withDefaults({ x: 10, y: 283, w: 59, color: "bg", opacity: 1, lineHeight: 1.45 });
    } else if (block.id === "trenner") {
      withDefaults({ hidden: true });
    }
  }

  // Human used to look like unrelated legacy blocks dropped onto two giant
  // circles. Keep every user override intact, but give untouched blocks a
  // deliberate two-column hero, a stable title hierarchy and a calmer lower
  // information area. The profession follows the application kicker so long
  // copy can never collide with it.
  if (template === "human") {
    const custom = overrides[block.id] ?? {};

    if (block.id === "eyebrow") {
      adjusted = {
        ...adjusted,
        style: {
          ...adjusted.style,
          ...(custom.x === undefined ? { x: 20 } : {}),
          ...(custom.y === undefined ? { y: 18 } : {}),
          ...(custom.w === undefined ? { w: 104 } : {}),
          ...(custom.size === undefined ? { size: 9.5 } : {}),
          ...(custom.weight === undefined ? { weight: 500 } : {}),
          ...(custom.tracking === undefined ? { tracking: 0.01 } : {}),
        },
      };
    }

    if (block.id === "ortDatum") {
      adjusted = {
        ...adjusted,
        style: {
          ...adjusted.style,
          ...(custom.x === undefined ? { x: 120 } : {}),
          ...(custom.y === undefined ? { y: 18 } : {}),
          ...(custom.w === undefined ? { w: 70 } : {}),
          ...(custom.size === undefined ? { size: 9 } : {}),
        },
      };
    }

    if (block.id === "foto") {
      adjusted = {
        ...adjusted,
        style: {
          ...adjusted.style,
          ...(custom.x === undefined ? { x: 22 } : {}),
          ...(custom.y === undefined ? { y: 46 } : {}),
          ...(custom.w === undefined ? { w: 46 } : {}),
          ...(custom.font === undefined ? { font: "freundlich" as const } : {}),
          ...(custom.fill === undefined ? { fill: "bg" } : {}),
        },
      };
    }

    if (block.id === "kicker") {
      adjusted = {
        ...adjusted,
        style: {
          ...adjusted.style,
          ...(custom.x === undefined ? { x: 80 } : {}),
          ...(custom.y === undefined ? { y: 50 } : {}),
          ...(custom.w === undefined ? { w: 108 } : {}),
          ...(custom.size === undefined ? { size: 8.5 } : {}),
          ...(custom.weight === undefined ? { weight: 700 } : {}),
          ...(custom.tracking === undefined ? { tracking: 0.12 } : {}),
          ...(custom.lineHeight === undefined ? { lineHeight: 1.18 } : {}),
          ...(custom.maxLines === undefined ? { maxLines: 2 } : {}),
        },
      };
    }

    if (block.id === "beruf") {
      adjusted = {
        ...adjusted,
        style: {
          ...adjusted.style,
          ...(custom.x === undefined ? { x: 80 } : {}),
          ...(custom.w === undefined ? { w: 108 } : {}),
          ...(custom.size === undefined ? { size: 26 } : {}),
          ...(custom.weight === undefined ? { weight: 700 } : {}),
          ...(custom.italic === undefined ? { italic: false } : {}),
          ...(custom.lineHeight === undefined ? { lineHeight: 1.04 } : {}),
          ...(custom.follows === undefined ? { follows: "kicker" } : {}),
          ...(custom.gap === undefined ? { gap: 2.2 } : {}),
        },
      };
    }

    if (block.id === "name") {
      adjusted = {
        ...adjusted,
        style: {
          ...adjusted.style,
          ...(custom.x === undefined ? { x: 20 } : {}),
          ...(custom.y === undefined ? { y: 116 } : {}),
          ...(custom.w === undefined ? { w: 170 } : {}),
          ...(custom.size === undefined ? { size: 18.5 } : {}),
          ...(custom.weight === undefined ? { weight: 700 } : {}),
          ...(custom.tracking === undefined ? { tracking: -0.015 } : {}),
        },
      };
    }

    if (block.id === "lehrbeginn") {
      adjusted = {
        ...adjusted,
        style: {
          ...adjusted.style,
          ...(custom.x === undefined ? { x: 20 } : {}),
          ...(custom.w === undefined ? { w: 165 } : {}),
          ...(custom.size === undefined ? { size: 9.5 } : {}),
          ...(custom.follows === undefined ? { follows: "name" } : {}),
          ...(custom.gap === undefined ? { gap: 1.6 } : {}),
        },
      };
    }

    if (block.id === "kontaktTitel" || block.id === "kontakt") {
      adjusted = {
        ...adjusted,
        style: {
          ...adjusted.style,
          ...(custom.x === undefined ? { x: 20 } : {}),
          ...(custom.w === undefined ? { w: 82 } : {}),
        },
      };
    }

    if (block.id === "kontakt" && custom.y === undefined) {
      adjusted = { ...adjusted, style: { ...adjusted.style, y: 282 } };
    }

    if (block.id === "anTitel" || block.id === "empfaenger") {
      adjusted = {
        ...adjusted,
        style: {
          ...adjusted.style,
          ...(custom.x === undefined ? { x: 110 } : {}),
          ...(custom.w === undefined ? { w: 80 } : {}),
        },
      };
    }
  }

  return adjusted;
}

/**
 * Templates 21-38 were originally registered after the legacy layout switch
 * and therefore fell through to the old Warm content schema. That leaked stale
 * eyebrow copy from another design and placed the complete application kicker
 * plus profession on one flowing line.
 *
 * Keep the proven geometry for now, but give every Fresh cover one explicit
 * content contract:
 * - the top label is the stable document label "Bewerbung";
 * - application kicker and profession are separate logical lines inside the
 *   existing `beruf` block, so all template-specific transforms remain valid;
 * - the profession keeps its accent colour/weight without allowing `ALS` to
 *   flow behind the profession title.
 *
 * User data is not mutated. Switching back to a legacy template still restores
 * a custom eyebrow exactly as entered.
 */
function freshContentAdjustment(template: TemplateId, data: CoverData, block: Block): Block {
  if (!isFreshTemplate(template)) return block;

  if (["prism", "orbit", "cove", "sunrise", "violetPulse"].includes(String(template)) && block.id === "lehrbeginn" &&
      !hasUserStyle(block, "bg")) {
    return {
      ...block,
      lines: data.lehrbeginn ? [`Lehrbeginn: ${data.lehrbeginn}`] : [],
      style: { ...block.style, bg: null },
    };
  }

  if (String(template) === "orbit" && block.id === "foto" && !data.foto && !(block as UserStyledBlock).userStyleKeys?.length) {
    return { ...block, style: { ...block.style, hidden: true } };
  }

  if (block.id === "eyebrow") {
    return {
      ...block,
      lines: ["Bewerbung"],
      style: { ...block.style, maxLines: 1 },
    };
  }

  if (block.id === "beruf") {
    if (!data.beruf.trim()) return { ...block, lines: [] };
    const kicker = data.kicker.trim() || DEFAULTS.KICKER;
    return {
      ...block,
      lines: [kicker, [{
        t: data.beruf,
        color: String(template) === "sunrise" ? (hasUserStyle(block, "color") ? block.style.color : "ink") : "primary",
        weight: 700,
      }]],
      style: {
        ...block.style,
        maxLines: Math.max(3, block.style.maxLines ?? 0),
        lineHeight: hasUserStyle(block, "lineHeight")
          ? block.style.lineHeight
          : Math.max(1.2, block.style.lineHeight),
      },
    };
  }

  return block;
}

export function buildBlocks(
  template: TemplateId,
  data: CoverData,
  customs: CustomField[],
  overrides: StyleOverrides,
  slots: ColorSlot[],
  options?: { legacyFooterTextDefaults?: true },
): Block[] {
  // Edel Dark is a colour/surface variant, not a second geometry. Reuse the
  // established Edel composition so both designs stay aligned as the editor
  // evolves, while keeping their palettes and interior-page contracts separate.
  const layoutTemplate = (template as string) === "edelDark" ? ("edel" as TemplateId) : template;
  const blocks = buildBaseBlocks(layoutTemplate, data, customs, overrides, slots).map((block) => {
    const annotated = withUserStyleKeys(block, overrides[block.id]);
    if (String(template) === "diagonal" && block.id === "foto" && !data.foto &&
        !Object.keys(overrides.foto ?? {}).length) {
      // Without a supplied portrait, leave the blue field unbroken. Keep
      // deliberately styled photo blocks from older dossiers as authored.
      return { ...annotated, style: { ...annotated.style, hidden: true } };
    }
    return freshContentAdjustment(
      template,
      data,
      templateDefaultAdjustment(template, annotated, overrides),
    );
  });
  const legacyForestDate = String(template) === "forestFlow" &&
    blocks.some((block) => block.id === "ortDatum" && block.lines.length > 0);
  // Keep room for the optional saved date; new covers use the lower footer.
  if (legacyForestDate) {
    for (const block of blocks) {
      if ((block.id === "kontaktTitel" || block.id === "kontakt") && !hasUserStyle(block, "y"))
        block.style = { ...block.style, y: block.id === "kontaktTitel" ? 221 : 232 };
    }
  }
  const decorations = templateDecorations(layoutTemplate, overrides).map((block) =>
    templateDefaultAdjustment(template, withUserStyleKeys(block, overrides[block.id]), overrides),
  );

  const companyVisible = data.showBetriebOnCover === true;
  const beilagen = coverAttachmentValues(data).filter((value) => value.trim());
  const beilagenVisible = data.showBeilagenOnCover !== false && beilagen.length > 0;

  // Ausblenden entfernt nur die Darstellung. Die Firmendaten bleiben im
  // Titelblatt gespeichert und stehen weiterhin für das Motivationsschreiben
  // zur Übernahme bereit.
  const contentBlocks = blocks.map((block) => {
    // An explicitly blank optional heading must never be replaced by
    // a template-specific default, including Human's greeting.
    const demoDefaultEyebrow = block.id === "eyebrow" && data.hideDefaultEyebrow &&
      !data.eyebrow?.trim();
    if (demoDefaultEyebrow || (!companyVisible && (block.id === "anTitel" || block.id === "empfaenger")))
      return { ...block, lines: [] };
    return block;
  });

  if (beilagenVisible) {
    const contactBody = blocks.find((block) => block.id === "kontakt");
    const recipientTitle = blocks.find((block) => block.id === "anTitel");
    const recipientBody = blocks.find((block) => block.id === "empfaenger");

    if (recipientTitle && recipientBody) {
      const isDiagonal = (template as string) === "diagonal";
      const attachmentsX = isDiagonal ? DIAGONAL_BEILAGEN_X_MM :
        template === "citrus" ? 102 : COVER_BEILAGEN_RIGHT_X_MM;
      const attachmentsWidth = isDiagonal ? DIAGONAL_BEILAGEN_WIDTH_MM : template === "pastell" ? 70 : COVER_BEILAGEN_WIDTH_MM;
      const titleBase = companyVisible
        ? {
            ...recipientTitle.style,
            above: "beilagen",
            follows: null,
            anchorBottom: false,
            gap: 1.5,
            uppercase: false,
            weight: Math.max(600, recipientTitle.style.weight),
          }
        : {
            ...recipientTitle.style,
            x: attachmentsX,
            ...(template === "terracotta" ? { color: "primary" } : {}),
            w: attachmentsWidth,
            align: "right" as const,
            above: "beilagen",
            follows: null,
            anchorBottom: false,
            gap: 1.5,
            uppercase: false,
            weight: Math.max(600, recipientTitle.style.weight),
          };
      const bodyBase = companyVisible
        ? {
            ...recipientBody.style,
            above: "anTitel",
            follows: null,
            anchorBottom: false,
            gap: 2,
          }
        : {
            ...recipientBody.style,
            // Kolumne keeps its recipient text white because it normally lives
            // on the dark sidebar. Attachments move to the light bottom-right
            // page area, so their default must switch back to readable ink.
            ...(template === "terracotta" ? { color: "ink" } : {}),
            // If the company is hidden, the old recipient chain no longer has
            // a lower anchor. Without an explicit replacement the base `y=20`
            // leaks through and puts Beilagen beside the date/photo. Keep the
            // optional cover attachments in their own stable bottom-right slot,
            // aligned with the contact block where possible but capped at the
            // established print-safe lower edge.
            x: attachmentsX,
            w: attachmentsWidth,
            // Studio's contact column sits near the portrait; its right-hand
            // attachments belong at the foot, not alongside that high anchor.
            y: template === "studio" ? COVER_BEILAGEN_MAX_BOTTOM_MM : Math.min(
              contactBody?.style.anchorBottom === true
                ? contactBody.style.y
                : COVER_BEILAGEN_MAX_BOTTOM_MM,
              COVER_BEILAGEN_MAX_BOTTOM_MM,
            ),
            align: "right" as const,
            follows: null,
            above: null,
            anchorBottom: true,
          };
      const titleOverride = overrides.beilagenTitel ?? {};
      const bodyOverride = overrides.beilagen ?? {};

      contentBlocks.push(
        withUserStyleKeys(
          {
            id: "beilagenTitel",
            label: "Titel Beilagen",
            kind: "text",
            lines: ["Beilagen:"],
            style: {
              ...titleBase,
              ...(template === "human" ? { opacity: 1 } : {}),
              ...(template === "neon" ? { opacity: 1, color: "ink" } : {}),
              ...titleOverride,
              weight: titleOverride.weight ?? Math.max(600, titleBase.weight),
            },
          },
          titleOverride,
        ),
        withUserStyleKeys(
          {
            id: "beilagen",
            ...(template === "studio" && !companyVisible ? { independentAttachmentAnchor: true as const } : {}),
            label: "Beilagen",
            kind: "text",
            lines: beilagen,
            // These words can straddle Human's lower circle. Solid ink
            // preserves contrast across both surfaces in editable DOCX.
            style: {
              ...bodyBase,
              // At 14 pt the larger Diagonal text frame crosses the bounding
              // box of the triangle. Solid ink avoids an ambiguous alpha
              // backdrop in native Word while retaining the saved override.
              ...(["human", "neon", "diagonal"].includes(template) ? { opacity: 1 } : {}),
              ...bodyOverride,
            },
          },
          bodyOverride,
        ),
      );
    }
  }

  // Decorations render first so text/photos/custom content remain above them.
  // They are normal shape blocks, so BlockLayer + ElementBar own dragging,
  // resizing, colours, opacity, reset and removal without a background twin.
  return [...decorations, ...(options?.legacyFooterTextDefaults || !isSelectableDossierTemplate(template)
    ? contentBlocks
    : contentBlocks.map(withDefaultDetailTextSize))];
}
