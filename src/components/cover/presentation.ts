import { TEMPLATES, type Block, type BlockStyle, type TemplateId } from "./types";
import { dossierThemeFor } from "@/lib/dossier-theme";
import { hasUserStyle } from "./user-style-precedence";

export function coverTextRole(block: Block, template?: TemplateId) {
  if (block.kind !== "text") return undefined;
  if ((template === "modern" || String(template) === "horizon") && block.id === "lehrbeginn" && block.style.bg) return "badge";
  if (block.id === "name") return "name";
  if (block.id === "beruf") return "subtitle";
  if (["eyebrow", "kicker", "kontaktTitel", "anTitel", "beilagenTitel"].includes(block.id))
    return "heading";
  if (["ortDatum", "lehrbeginn"].includes(block.id)) return "muted";
  if (["kontakt", "empfaenger", "beilagen"].includes(block.id)) return "body";
  return undefined;
}

/** Shared visible copy; the saved authored blocks remain immutable. */
export function normalizedCoverLabels(blocks: Block[], contactLabel: string): Block[] {
  return blocks.map((block) => {
    if (block.kind !== "text") return block;
    if (block.id === "kontaktTitel" && !contactLabel.trim() && block.lines.length)
      return { ...block, lines: ["Kontakt"] };
    if (block.id === "beilagenTitel")
      return {
        ...block,
        lines: block.lines.map((line) =>
          typeof line === "string" && line.trim().toLocaleLowerCase("de-CH") === "beilagen:"
            ? line.replace(/:\s*$/, "")
            : line,
        ),
      };
    return block;
  });
}

/** Match the light end of these two gradients without changing the hero or
 * the canvas's authored geometry, typography, or saved overrides. */
export function gradientCoverDetailInk(block: Block, template: TemplateId) {
  if (
    block.kind !== "text" ||
    (!["kontaktTitel", "kontakt", "beilagenTitel", "beilagen"].includes(block.id) &&
      !(block.id === "lehrbeginn" && block.style.bg))
  ) return undefined;
  if (String(template) === "verlauf2") return "#102d4a";
  if (String(template) === "verlauf3") return "#351b32";
  if (String(template) === "sunrise") return "#3a2a24";
  if (String(template) === "horizon" && block.id === "lehrbeginn") return "ink";
  if (String(template) === "forestFlow" && block.id === "lehrbeginn" && block.style.bg) return "#ffffff";
  return undefined;
}

export function gradientCoverDetailStyle(block: Block, template: TemplateId, colors: Record<string, string>) {
  const ink = gradientCoverDetailInk(block, template);
  if (!ink) return undefined;
  return {
    color: hasUserStyle(block, "color") ? block.style.color : colors.coverInk || ink,
    opacity: hasUserStyle(block, "opacity") ? block.style.opacity : 1,
  };
}

/** Pure role defaults from the existing dossier theme. Explicit element edits win.
 * Template-specific CSS is outside this contract; native consumers require a declaration.
 */
export function coverTextPresentation(
  block: Block,
  template: TemplateId,
  colors: Record<string, string>,
) {
  const role = coverTextRole(block, template),
    style = { ...block.style };
  const theme = dossierThemeFor(template),
    t = theme.typography;
  const set = <K extends keyof BlockStyle>(key: K, value: BlockStyle[K]) => {
    if (!hasUserStyle(block, key)) style[key] = value;
  };
  if (role === "name") {
    set("weight", t.nameWeight);
    set("tracking", t.nameTrackingEm);
    set("lineHeight", t.nameLineHeight);
  }
  if (role === "subtitle") {
    set("weight", t.subtitleWeight);
    set("tracking", t.subtitleTrackingEm);
    set("lineHeight", t.subtitleLineHeight);
  }
  if (role === "heading") {
    set("weight", theme.headingStyle.weight);
    set("tracking", theme.headingStyle.trackingEm);
    set("lineHeight", theme.headingStyle.lineHeight);
    set("uppercase", theme.headingStyle.uppercase);
  }
  if (role === "body" || role === "muted" || role === "badge") {
    set("weight", t.bodyWeight);
    set("lineHeight", t.bodyLineHeight);
  }
  if (role === "muted") set("opacity", t.mutedOpacity);
  if (["prism", "orbit", "cove", "sunrise", "violetPulse"].includes(String(template)) && block.id === "lehrbeginn" && !style.bg) {
    set("opacity", 1);
    set("color", colors.coverInk || (["sunrise", "violetPulse"].includes(String(template)) ? "ink" : "#172554"));
  }
  if (template === "verlauf" && block.id === "lehrbeginn" && style.bg) {
    set("opacity", 1);
    set("color", "#492ab5");
  }
  const gradientDetail = gradientCoverDetailStyle(block, template, colors);
  if (gradientDetail) Object.assign(style, gradientDetail);
  // Solid footer ink can cross the frame rule without baking the text into artwork.
  const frameFooter = template === "pastell" &&
    ["kontaktTitel", "kontakt", "anTitel", "empfaenger", "beilagenTitel", "beilagen"].includes(block.id);
  const neonAttachments = template === "neon" && ["beilagenTitel", "beilagen"].includes(block.id);
  if (frameFooter || neonAttachments) set("opacity", 1);
  // Default palette only. More readable foregrounds on the two bright
  // gradient/detail surfaces; explicit element styling and custom colours win.
  const stockNeon = template === "neon" && colors.bg?.toLowerCase() === "#0d0b2b" && colors.primary?.toLowerCase() === "#e11d8f";
  const neonHeading = stockNeon && ["kicker", "kontaktTitel"].includes(block.id);
  const neonStart = stockNeon && block.id === "lehrbeginn" && !!style.bg;
  const stockVerlauf = template === "verlauf" && colors.primary?.toLowerCase() === "#7f5af0" && colors.secondary?.toLowerCase() === "#2cb67d";
  const verlaufFooter = stockVerlauf && ["kontaktTitel","kontakt","beilagenTitel","beilagen"].includes(block.id);
  const darkGold = template === "edelDark" && colors.bg?.toLowerCase() === "#171716" &&
    colors.accent?.toLowerCase() === "#c7a35a" && ["eyebrow","kicker","lehrbeginn","kontaktTitel","beilagenTitel"].includes(block.id);
  if (darkGold) set("opacity",1);
  if (neonHeading) { set("color", "#ff89d4"); set("opacity", 1); }
  if (neonStart) { set("color", "#ffffff"); set("bg", "#a4126d"); set("opacity", 1); }
  if (verlaufFooter) { set("color", "#14273b"); set("opacity", 1); }
  if (["kontaktTitel", "beilagenTitel"].includes(block.id)) {
    set("uppercase", true);
    set("tracking", 0);
  }
  if (role && colors.coverInk) set("color", colors.coverInk);
  return {
    style,
    paintOpacity:
      !frameFooter && !neonAttachments && !gradientDetail && !neonHeading && !neonStart && !verlaufFooter && !darkGold && (role === "heading" || role === "badge") && !hasUserStyle(block, "opacity")
        ? theme.accentTreatment.opacity
        : 1,
  };
}

/** Match the Web's existing authored typography without enabling role defaults on a template. */
export function coverTextPresentationForDocx(
  block: Block,
  template: TemplateId,
  colors: Record<string, string>,
) {
  const profile = TEMPLATES.find((item) => item.id === template)?.authoredCoverPresentation;
  if (profile === "template-values") return { style: block.style, paintOpacity: 1 };
  const presentation = coverTextPresentation(block, template, colors);
  if (template === "blockig" || template === "colorful") {
    // Adopt the Web typographic roles, but keep the already-reviewed authored
    // ink/alpha when type sits over editable paint with an unknown background.
    presentation.style.opacity = block.style.opacity;
    presentation.paintOpacity = 1;
  }
  if (["cove","sunrise"].includes(String(template)) && block.id === "lehrbeginn" && !presentation.style.bg) {
    // The production cover paints this unbadged subtitle in muted ink.
    if (!hasUserStyle(block, "color")) presentation.style.color = colors.coverInk || "ink";
    if (!hasUserStyle(block, "opacity")) presentation.style.opacity = 0.68;
  }
  if (template === "verlauf" && block.id === "lehrbeginn" && presentation.style.bg) {
    presentation.style.bg = "#ffffff";
    // The filled pill keeps the Main cover's muted-role group alpha. The
    // editable Word badge composites it against the measured gradient.
    if (!hasUserStyle(block, "opacity"))
      presentation.style.opacity = dossierThemeFor(template).typography.mutedOpacity;
  }
  // These Fresh heroes default to left alignment in CSS; explicit saved
  // element alignment still wins in the editor and native export.
  if (
    (template === ("glow" as TemplateId) || template === ("monoLuxe" as TemplateId) || template === ("studio3" as TemplateId) || template === ("studio2" as TemplateId) || template === ("ledger" as TemplateId) || template === ("prism" as TemplateId) || template === ("orbit" as TemplateId) || template === ("cove" as TemplateId) || template === ("gallery" as TemplateId)) &&
    ["name", "beruf", "lehrbeginn"].includes(block.id) &&
    !hasUserStyle(block, "align")
  )
    presentation.style.align = "left";
  if (template === ("glow" as TemplateId)) {
    if (block.id === "kontaktTitel") {
      presentation.style.color = "primary";
      presentation.style.opacity = 1;
      presentation.paintOpacity = 1;
    }
    if (block.id === "kontakt") {
      presentation.style.color = "ink";
      presentation.style.opacity = 0.9;
    }
  }
  if (template === ("forestFlow" as TemplateId)) {
    const set = <K extends keyof BlockStyle>(key: K, value: BlockStyle[K]) => {
      if (!hasUserStyle(block, key)) presentation.style[key] = value;
    };
    if (block.id === "kontakt") {
      set("lineHeight", 1.42);
    }
    if (block.id === "ortDatum") {
      set("size", 9.2);
      set("tracking", 0.22);
    }
  }
  return presentation;
}
