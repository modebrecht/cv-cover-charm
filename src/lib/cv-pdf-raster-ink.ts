import { lostStudioTwoSignal, witnessStudioTwoSignal } from "./cv-studio-paper-raster";

export type CvRasterTextSample = {x: number; y: number; width: number; height: number};

/** Measure the actual visible field boxes, normalised to the page. This is a
 * conservative paint check rather than OCR: exclude decorative elements,
 * skip ambiguous fragmented fields, and allow pages with no usable samples. */
export function cvRasterTextSamples(page: HTMLElement, fields: ReadonlySet<string>) {
  const box = page.getBoundingClientRect();
  const doc = page.ownerDocument;
  if (!box.width || !box.height || !doc.defaultView) return [];
  const out: CvRasterTextSample[] = [];
  for (const el of page.querySelectorAll<HTMLElement>("[data-dossier-field-id]")) {
    if (!el.dataset.dossierFieldId || !fields.has(el.dataset.dossierFieldId) ||
        !el.textContent?.trim() || el.childNodes.length !== 1 ||
        el.firstChild?.nodeType !== Node.TEXT_NODE) continue;
    const style = doc.defaultView.getComputedStyle(el);
    if (style.visibility !== "visible" || Number(style.opacity) < .5) continue;
    const range = doc.createRange();
    range.selectNode(el.firstChild);
    const rs = [...range.getClientRects()].filter(r=>r.width > 9 && r.height > 6 &&
      r.left >= box.left && r.right <= box.right && r.top >= box.top && r.bottom <= box.bottom);
    if (rs.length !== 1) continue;
    const r = rs[0];
    // Use just a narrow strip of each actual field's paint area. This
    // avoids picking up neighbouring rules, photos, and page decorations.
    const rect={x:(r.left-box.left)/box.width,y:(r.top-box.top)/box.height,
      width:Math.min(r.width,170)/box.width,height:r.height/box.height};
    if (!out.some(o=>Math.abs(o.x-rect.x)+Math.abs(o.y-rect.y)<.003)) out.push(rect);
    if (out.length >= 10) break;
  }
  return out;
}

export function rasterSampleHasInk(pixels: Uint8ClampedArray, width: number, height: number) {
  const lum = (i:number) => (2*pixels[i]+5*pixels[i+1]+pixels[i+2])/8;
  let horizontal=0, vertical=0;
  for(let y=1;y<height-1;y++)for(let x=1;x<width-1;x++){
    const i=(y*width+x)*4;
    if (Math.abs(lum(i+4)-lum(i)) >= 24) horizontal++;
    if (Math.abs(lum(i+width*4)-lum(i)) >= 24) vertical++;
    // A rubric rule or flat sidebar edge alone is not painted text.
    if (horizontal>=12 && vertical>=12) return true;
  }
  return false;
}

/** Do not block an ambiguous or unreadable check. A failed condition means
 * no high-contrast text-like paint in any independent box of a populated page. */
export function cvRasterLooksBlank(canvas: HTMLCanvasElement, samples: readonly CvRasterTextSample[]) {
  if (samples.length < 2) return false;
  const ctx=canvas.getContext("2d");
  if (!ctx) return false;
  let checked=0, painted=0;
  const required=samples.length>=4 ? 2 : 1;
  try {
    for(const m of samples){
      const w=canvas.width,h=canvas.height;
      const x=Math.max(0,Math.floor(m.x*w));
      const y=Math.max(0,Math.floor(m.y*h));
      const width=Math.min(w-x,Math.floor(m.width*w));
      const height=Math.min(h-y,Math.floor(m.height*h));
      if (!(width>=12 && height>=8)) continue;
      checked++;
      if (rasterSampleHasInk(ctx.getImageData(x,y,width,height).data,width,height) &&
          ++painted >= required) return false;
    }
  } catch { return false; } // A CORS-tainted canvas is already handled by the exporter.
  return checked>=2 && painted < (checked>=4 ? 2 : 1);
}

export class CvRasterCaptureError extends Error {
  constructor(message = "Im PDF-Raster für den Lebenslauf fehlt sichtbarer Text. Bitte versuche den Download erneut.") {
    super(message);
    this.name = "CvRasterCaptureError";
  }
}

export async function captureCvRasterWithRetry<T>(capture:()=>Promise<T>, looksBlank:(canvas:T)=>boolean,
    settle:()=>Promise<unknown>, incomplete = () => new CvRasterCaptureError()) {
  const first=await capture();
  if (!looksBlank(first)) return first;
  await settle();
  const second=await capture();
  if (!looksBlank(second)) return second;
  throw incomplete();
}

type CompactChromeBand = { top: number; height: number; edge: "top" | "bottom" };
type PixelReader = (x: number, y: number) => ArrayLike<number>;
const MODERN_COMPACT_RGB = [51, 65, 85] as const;

function witnessedModernCompactChrome(page: HTMLElement, side: "left" | "right" = "left"): CompactChromeBand[] {
  const root = page.closest<HTMLElement>('[data-cv-template="modern"][data-cv-layout="modern"]');
  if (!root || page.querySelector("[data-cv-sidebar]")?.getAttribute("data-cv-sidebar-side") !== side ||
      (side==="right" && page.getAttribute("data-cv-page")!=="0")) return [];
  const rightStock = side==="right"
    ? '[data-dossier-effective-header-mode="compact"][data-dossier-footer-mode="compact"]' : "";
  const chrome = page.querySelector<HTMLElement>(
    '[data-dossier-chrome="cv"][data-dossier-header-custom-surface="false"]'+rightStock,
  );
  if (side==="right" && chrome?.querySelector("[data-dossier-footer-custom-content]")) return [];
  const frame = page.getBoundingClientRect(), view = page.ownerDocument.defaultView;
  if (!chrome || !view || !frame.height || !frame.width) return [];
  const filters = [
    ["[data-dossier-compact-header]", "top"],
    ['[data-dossier-footer="compact"]', "bottom"],
  ] as const;
  return filters.flatMap(([selector, edge]) => {
    const element = chrome.querySelector<HTMLElement>(selector);
    if (!element) return [];
    const b = element.getBoundingClientRect(), s = view.getComputedStyle(element);
    const height = b.height / frame.height, top = (b.top - frame.top) / frame.height;
    if (s.visibility !== "visible" || s.opacity !== "1" || s.backgroundImage !== "none" ||
        s.backgroundColor !== "rgb(51, 65, 85)" || height < .012 || height > .015 ||
        Math.abs(b.width / frame.width - 1) > .005 || Math.abs((b.left-frame.left)/frame.width) > .005 ||
        (edge === "top" ? Math.abs(top) : Math.abs(top + height - 1)) > .002) return [];
    return [{ top, height, edge }];
  });
}

/** Treat only a confidently observed loss of BOTH flat stock bands as an
 * incomplete paint. Partial matches, gradients and custom chrome are not
 * evidence. The callback and sample coordinates are normalized to the sheet. */
export function rasterLostModernCompactChrome(bands: readonly CompactChromeBand[], pixel: PixelReader): boolean {
  if (bands.length !== 2 || !bands.some(b=>b.edge === "top") || !bands.some(b=>b.edge === "bottom")) return false;
  try {
    return bands.every(b => {
      let evidence = 0;
      for (const row of [.27, .45]) for (const x of [.14, .39, .64, .89]) {
        const rgb = pixel(x, b.top + b.height * row);
        if (rgb.length < 4 || rgb[3] < 250) return false;
        if (MODERN_COMPACT_RGB.every((v, i) => Math.abs(v - rgb[i]) <= 22)) return false;
        const neutralPaper = Math.min(rgb[0], rgb[1], rgb[2]) > 155 &&
          Math.max(rgb[0], rgb[1], rgb[2]) - Math.min(rgb[0], rgb[1], rgb[2]) < 22;
        if (neutralPaper) evidence++;
      }
      return evidence >= 7;
    });
  } catch { return false; }
}


/** The actual missing-footer captures changed the entire clone (including
 * visible character spacing), not just one stripe. A confirmed stock
 * colour mismatch must retry the capture, not paint over the symptom. */
function witnessedFlatCompactChrome(page: HTMLElement, family: "serioes" | "neon" | "verlauf" | "sunrise" | "violetPulse" | "citrus"): CompactChromeBand[] {
  if (!page.closest(`[data-cv-template="${family}"][data-dossier-document="cv"]`)) return [];
  if (family === "citrus" && (page.getAttribute("data-cv-page") !== "1" ||
      !page.closest('[data-cv-template="citrus"][data-cv-layout="classic"]'))) return [];
  if (family === "verlauf" && (page.getAttribute("data-cv-page") !== "1" ||
      !page.closest('[data-cv-template="verlauf"][data-cv-layout="classic"]'))) return [];
  if (family === "sunrise" && (page.getAttribute("data-cv-page") !== "0" ||
      !page.closest('[data-cv-template="sunrise"][data-cv-layout="classic"]'))) return [];
  if (family === "violetPulse" && (page.getAttribute("data-cv-page") !== "1" ||
      !page.closest('[data-cv-template="violetPulse"][data-cv-layout="classic"]'))) return [];
  const expected = family === "neon" ? "rgb(67, 38, 87)"
    : family === "violetPulse" ? "rgb(67, 56, 202)" : "rgb(31, 41, 55)";
  const chrome = page.querySelector<HTMLElement>(
    `[data-dossier-chrome="cv"][data-dossier-template-chrome="${family}"]` +
    '[data-dossier-effective-header-mode="compact"][data-dossier-footer-mode="compact"]' +
    '[data-dossier-header-custom-surface="false"][data-dossier-footer-custom-surface="false"]' +
    '[data-dossier-border-enabled="false"]',
  );
  const rect = page.getBoundingClientRect(), view = page.ownerDocument.defaultView;
  if (!chrome || !view || !(rect.width > 0 && rect.height > 0) ||
      chrome.querySelector("[data-dossier-footer-custom-content]")) return [];
  return ([
    ["[data-dossier-compact-header]", "top"],
    ['[data-dossier-footer="compact"]', "bottom"],
  ] as const).flatMap(([selector, edge]) => {
    const band = chrome.querySelector<HTMLElement>(selector);
    if (!band) return [];
    const b = band.getBoundingClientRect(), css = view.getComputedStyle(band);
    const top = (b.top - rect.top) / rect.height, height = b.height / rect.height;
    const stockSolid = css.backgroundImage === "none" && css.backgroundColor === expected;
    const flatNamedGradient = (family === "verlauf" || family === "sunrise" || family === "violetPulse") &&
      css.backgroundImage === `linear-gradient(90deg, ${expected}, ${expected})`;

    const flatCitrusGradient = family === "citrus" && css.backgroundImage === (
      edge === "top"
        ? `linear-gradient(112deg, ${expected} 0%, ${expected} 48%, ${expected} 100%)`
        : `linear-gradient(90deg, ${expected}, ${expected})`);
    if (css.visibility !== "visible" || css.opacity !== "1" ||
        (!stockSolid && !flatNamedGradient && !flatCitrusGradient) ||
        Math.abs(height - 4 / 297) > .001 ||
        Math.abs(b.width / rect.width - 1) > .005 ||
        Math.abs(b.left - rect.left) / rect.width > .005 ||
        (edge === "top" ? Math.abs(top) : Math.abs(top + height - 1)) > .002) return [];
    return [{ top, height, edge }];
  });
}

export function rasterHasSerioesCompactFallback(bands: readonly CompactChromeBand[], pixel: PixelReader) {
  if (bands.length !== 2 ||
      new Set(bands.map(v => v.edge)).size !== 2) return false;
  try {
    return bands.every(({ top, height, edge }) => {
      if (!Number.isFinite(height) || Math.abs(height - 4 / 297) > .001 || !Number.isFinite(top) ||
          (edge === "top" ? Math.abs(top) : Math.abs(top + height - 1)) > .002) return false;
      for (const y of [.26, .62]) for (const x of [.16, .38, .62, .85]) {
        const rgba = pixel(x, top + height * y);
        if (rgba.length < 4 || rgba[3] < 250) return false;
        const channels = [rgba[0], rgba[1], rgba[2]];
        if (!channels.every(Number.isFinite)) return false;
        if (edge === "top") {
          if (channels.some(v => v < 36 || v > 45) ||
              Math.max(...channels) - Math.min(...channels) > 3) return false;
        } else if (Math.min(...channels) < 205 ||
            Math.max(...channels) - Math.min(...channels) > 14) return false;
      }
      return true;
    });
  } catch { return false; }
}

/** Retry only when both independently witnessed dark bars are paper-coloured.
 * A custom gradient, clipping ambiguity, or partial paint is not evidence. */
export function rasterLostNeonCompactChrome(bands: readonly CompactChromeBand[], pixel: PixelReader): boolean {
  if (bands.length !== 2 || new Set(bands.map(b => b.edge)).size !== 2) return false;
  try {
    return bands.every(({top,height,edge}) => {
      if (!Number.isFinite(top + height) || Math.abs(height - 4 / 297) > .001 ||
          (edge === "top" ? Math.abs(top) : Math.abs(top + height - 1)) > .002) return false;
      for (const row of [.26,.58]) for (const x of [.18,.39,.63,.83]) {
        const rgba = pixel(x,top + height*row);
        if (rgba.length < 4 || rgba[3] < 250) return false;
        const rgb = [rgba[0],rgba[1],rgba[2]];
        if (!rgb.every(Number.isFinite) || Math.min(...rgb) < 232 ||
            Math.max(...rgb) - Math.min(...rgb) > 19) return false;
      }
      return true;
    });
  } catch { return false; }
}

const LEDGER_STOCK_HEADER_BACKGROUND =
  "linear-gradient(90deg, rgb(31, 41, 55) 0px, rgb(31, 41, 55) 9mm, rgb(31, 41, 55) 9mm, rgb(31, 41, 55) 100%)";

function witnessedLedgerCompactHeader(page: HTMLElement): CompactChromeBand | undefined {
  if (!page.closest('[data-cv-template="ledger"][data-cv-layout="classic"]')) return;
  const chrome = page.querySelector<HTMLElement>(
    '[data-dossier-chrome="cv"][data-dossier-template-chrome="ledger"]' +
    '[data-dossier-header-custom-surface="false"][data-dossier-effective-header-mode="compact"]' +
    '[data-dossier-border-enabled="false"]',
  );
  const band = chrome?.querySelector<HTMLElement>("[data-dossier-compact-header]");
  const view = page.ownerDocument.defaultView;
  if (!band || !view) return;
  const sheet = page.getBoundingClientRect(), b = band.getBoundingClientRect();
  if (!(sheet.width > 0 && sheet.height > 0)) return;
  const css = view.getComputedStyle(band);
  const height = b.height / sheet.height, top = (b.top - sheet.top) / sheet.height;
  // Unlike Modern, Ledger intentionally has no painted footer. Require the
  // proven full-width, solid stock signature and leave custom chrome alone.
  if (css.visibility !== "visible" || css.opacity !== "1" ||
      css.backgroundImage !== LEDGER_STOCK_HEADER_BACKGROUND ||
      Math.abs(b.width / sheet.width - 1) > .005 ||
      Math.abs(b.left - sheet.left) / sheet.width > .005 ||
      Math.abs(top) > .002 || height < .012 || height > .015) return;
  return { top, height, edge: "top" };
}

export function rasterLostLedgerCompactHeader(band: CompactChromeBand, pixel: PixelReader): boolean {
  if (band.edge !== "top" || !Number.isFinite(band.top) || Math.abs(band.top) > .002 ||
      !Number.isFinite(band.height) || band.height < .012 || band.height > .015) return false;
  try {
    for (const y of [.25, .55]) for (const x of [.18, .38, .62, .85]) {
      const rgba = pixel(x, band.top + band.height * y);
      if (rgba.length < 4 || rgba[3] < 250) return false;
      const channels = [rgba[0], rgba[1], rgba[2]];
      if (Math.min(...channels) < 205 || Math.max(...channels) - Math.min(...channels) > 20)
        return false;
    }
    return true;
  } catch { return false; }
}

/** Only a completely unpainted white canvas warrants a different clone
 * placement. Never use this as evidence that a second capture is complete. */
export function cvRasterIsUnpaintedWhite(canvas: HTMLCanvasElement) {
  const ctx=canvas.getContext("2d");
  const w=canvas.width,h=canvas.height;
  if (!ctx || !(w>0 && h>0) || w*h>12_000_000) return false;
  try {
    const {data}=ctx.getImageData(0,0,w,h);
    for(let i=0;i<data.length;i++)if(data[i]!==255)return false;
    return true;
  } catch { return false; }
}

/** Pin only the selected page, and only in a disposable retry clone.
 * The other pages and visible editor must retain their original positions. */
export function pinCvRasterRetryPage(page:HTMLElement) {
  const rect=page.getBoundingClientRect();
  const view=page.ownerDocument.defaultView;
  if(!view || page.dataset.cvPage===undefined || rect.left>=-100 ||
     rect.width<780 || rect.width>805 || rect.height<1108 || rect.height>1138 ||
     view.getComputedStyle(page).transform!=="none")return false;
  const old=page.getAttribute("style");
  for(const [key,value] of [
    ["position","fixed"],["left","0px"],["right","auto"],["top","0px"],["bottom","auto"],
    ["margin-top","0px"],["margin-left","0px"],["margin-right","0px"],["margin-bottom","0px"],
  ])page.style.setProperty(key,value,"important");
  const now=page.getBoundingClientRect();
  if(Math.abs(now.left)>.5 || Math.abs(now.top)>.5 ||
     Math.abs(now.width-rect.width)>.25 || Math.abs(now.height-rect.height)>.25){
    if(old===null)page.removeAttribute("style");else page.setAttribute("style",old);
    return false;
  }
  return true;
}

type CvRasterRecovery = "pin-offscreen-page";
/** Use from both single-CV and combined-dossier downloads. */
export function captureVisibleCvPageRaster(page: HTMLElement, fieldIds: ReadonlySet<string>,
    capture: (recovery?:CvRasterRecovery) => Promise<HTMLCanvasElement>,
    canPinRetry = false) {
  if (import.meta.env.VITE_CV_FAIL_CLOSED_EMPTY_RASTER_LAB !== "1") return capture();
  const samples=cvRasterTextSamples(page,fieldIds);
  const leftChrome = import.meta.env.VITE_CV_FLOW_PDF_COMPACT_CHROME_RETRY_LAB === "1"
    ? witnessedModernCompactChrome(page) : [];
  // Same paired-paint failure observed with the stock photo/sidebar on the
  // right. Keep the existing left behaviour and use its proven retry check.
  const chrome = leftChrome.length===0 && import.meta.env.VITE_CV_MODERN_RIGHT_PDF_RASTER_RETRY_PILOT === "1"
    ? witnessedModernCompactChrome(page,"right") : leftChrome;
  const ledger = import.meta.env.VITE_CV_LEDGER_STOCK_PDF_HEADER_PILOT === "1"
    ? witnessedLedgerCompactHeader(page) : undefined;
  const serioes = import.meta.env.VITE_CV_SERIOES_PDF_RASTER_RETRY_PILOT === "1"
    ? witnessedFlatCompactChrome(page, "serioes") : [];
  const neon = import.meta.env.VITE_CV_NEON_PDF_RASTER_RETRY_PILOT === "1"
    ? witnessedFlatCompactChrome(page, "neon") : [];
  const verlauf = import.meta.env.VITE_CV_VERLAUF_PDF_RASTER_RETRY_PILOT === "1"
    ? witnessedFlatCompactChrome(page, "verlauf") : [];
  const sunrise = import.meta.env.VITE_CV_SUNRISE_PDF_RASTER_RETRY_PILOT === "1"
    ? witnessedFlatCompactChrome(page, "sunrise") : [];
  const violetPulse = import.meta.env.VITE_CV_VIOLET_PULSE_PDF_RASTER_RETRY_PILOT === "1"
    ? witnessedFlatCompactChrome(page, "violetPulse") : [];
  // Citrus continuation: both stock bars were navy in the preview but
  // occasionally unpainted in the PDF snapshot. Require both witnesses.
  const citrus = import.meta.env.VITE_CV_CITRUS_PDF_RASTER_RETRY_PILOT === "1"
    ? witnessedFlatCompactChrome(page, "citrus") : [];
  const studioSignal = import.meta.env.VITE_CV_STUDIO_TWO_PDF_SIGNAL_RETRY_PILOT === "1"
    ? witnessStudioTwoSignal(page) : undefined;
  if (!studioSignal && samples.length < 2 && chrome.length !== 2 && serioes.length !== 2 &&
      neon.length !== 2 && verlauf.length !== 2 && sunrise.length !== 2 && violetPulse.length !== 2 && citrus.length !== 2 &&
      !ledger) return capture();
  let chromeLost = false;
  let ledgerLost = false;
  let serioesLost = false;
  let neonLost = false;
  let verlaufLost = false;
  let sunriseLost = false;
  let violetPulseLost = false;
  let studioSignalLost = false;
  let citrusLost = false;
  let recoveredCanvasOrigin = false;
  return captureCvRasterWithRetry(() => capture(recoveredCanvasOrigin ? "pin-offscreen-page" : undefined), c => {
    const ctx = c.getContext("2d");
    const pixel: PixelReader = (x, y) =>
      ctx!.getImageData(Math.floor(x*c.width), Math.floor(y*c.height), 1, 1).data;
    ledgerLost = !!ctx && !!ledger && rasterLostLedgerCompactHeader(ledger, pixel);
    chromeLost = !!ctx && rasterLostModernCompactChrome(chrome, pixel);
    serioesLost = !!ctx && rasterHasSerioesCompactFallback(serioes, pixel);
    neonLost = !!ctx && rasterLostNeonCompactChrome(neon, pixel);
    verlaufLost = !!ctx && rasterLostNeonCompactChrome(verlauf, pixel);
    sunriseLost = !!ctx && rasterLostNeonCompactChrome(sunrise, pixel);
    violetPulseLost = !!ctx && rasterLostNeonCompactChrome(violetPulse, pixel);
    studioSignalLost = !!ctx && lostStudioTwoSignal(studioSignal,pixel);
    citrusLost = !!ctx && rasterLostNeonCompactChrome(citrus,pixel);
    const blank=cvRasterLooksBlank(c,samples);
    recoveredCanvasOrigin = import.meta.env.VITE_CV_PIN_WHITE_RASTER_RETRY_PILOT==="1" &&
      canPinRetry && blank && !ledgerLost && !chromeLost && !serioesLost && !neonLost && !verlaufLost && !sunriseLost && !violetPulseLost && !studioSignalLost && !citrusLost && page.getBoundingClientRect().left < -100 &&
      cvRasterIsUnpaintedWhite(c);
    return ledgerLost || chromeLost || serioesLost || neonLost || verlaufLost || sunriseLost || violetPulseLost || studioSignalLost || citrusLost || blank;
  }, ()=>new Promise<void>(resolve=>{
    const view = page.ownerDocument.defaultView ?? window;
    view.requestAnimationFrame(() => (chromeLost || ledgerLost || serioesLost || neonLost || verlaufLost || sunriseLost || violetPulseLost || studioSignalLost || citrusLost) ? view.requestAnimationFrame(() => resolve()) : resolve());
  }), () => studioSignalLost
    ? new CvRasterCaptureError("Die Kopfgestaltung von Studio 2 wurde im PDF nicht richtig dargestellt. Bitte versuche den Download erneut.")
    : ledgerLost
    ? new CvRasterCaptureError("Im PDF fehlt der Farbstreifen am oberen Rand. Bitte versuche den Download erneut.")
    : chromeLost || serioesLost || neonLost || verlaufLost || sunriseLost || violetPulseLost || citrusLost
      ? new CvRasterCaptureError("Im PDF fehlen die Farbstreifen am oberen und unteren Rand. Bitte versuche den Download erneut.")
      : new CvRasterCaptureError());
}
