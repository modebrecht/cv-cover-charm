/** html2canvas omits the two zero-blur inset shadows that produce Edel's
 * second line. Repaint only that stripe on the disposable CV clone. */
const strip = "(rgba?\\([^)]*\\))\\s+0px\\s+(-?[0-9.]+)px\\s+0px\\s+0px\\s+inset";
const doubleStrip = new RegExp(`^${strip},\\s*${strip}$`);

export function edelInsetStripeGradient(shadow: string, edge: "top" | "bottom"): string | undefined {
  const m = doubleStrip.exec(shadow);
  if (!m) return;
  const [, , first, ink, second] = m;
  const a = Number(first), b = Number(second);
  const sign = edge === "top" ? 1 : -1;
  const near = sign * a, far = sign * b;
  // Browser CSS: two inset planes 1.25 and 1.52 mm from the same edge.
  if (!(near > 4.6 && near < 4.9 && far > 5.65 && far < 5.85)) return;
  return `linear-gradient(to ${edge === "top" ? "bottom" : "top"}, transparent 0px, transparent ${near}px, ${ink} ${near}px, ${ink} ${far}px, transparent ${far}px)`;
}

export function restoreEdelCvRasterChrome(page: HTMLElement): void {
  if (!page.hasAttribute("data-cv-page")) return;
  const view = page.ownerDocument.defaultView;
  if (!view) return;
  const fixed = '[data-dossier-chrome="cv"][data-dossier-template-chrome="edel"]' +
    '[data-dossier-effective-header-mode="compact"][data-dossier-footer-mode="compact"]' +
    '[data-dossier-first-page-different="false"][data-dossier-border-enabled="false"]';
  const selectors = [
    [fixed + '[data-dossier-header-custom-surface="false"] [data-dossier-compact-header]', "bottom"],
    [fixed + '[data-dossier-footer-custom-surface="false"] [data-dossier-footer]', "top"],
  ] as const;
  for (const [selector, edge] of selectors) {
    for (const band of page.querySelectorAll<HTMLElement>(selector)) {
      if (band.closest(fixed)?.textContent?.trim()) continue;
      const css = view.getComputedStyle(band);
      if (css.backgroundImage !== "none") continue;
      const fill = edelInsetStripeGradient(css.boxShadow, edge);
      if (!fill) continue;
      band.style.setProperty("box-shadow", "none", "important");
      band.style.setProperty("background-image", fill, "important");
      band.style.setProperty("background-origin", "padding-box", "important");
      band.style.setProperty("background-repeat", "no-repeat", "important");
    }
  }
}
