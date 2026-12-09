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

function witnessedModernCompactChrome(page: HTMLElement): CompactChromeBand[] {
  const root = page.closest<HTMLElement>('[data-cv-template="modern"][data-cv-layout="modern"]');
  if (!root || page.querySelector("[data-cv-sidebar]")?.getAttribute("data-cv-sidebar-side") !== "left") return [];
  const chrome = page.querySelector<HTMLElement>(
    '[data-dossier-chrome="cv"][data-dossier-header-custom-surface="false"]',
  );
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

/** Use from both single-CV and combined-dossier downloads. */
export function captureVisibleCvPageRaster(page: HTMLElement, fieldIds: ReadonlySet<string>,
    capture: () => Promise<HTMLCanvasElement>) {
  if (import.meta.env.VITE_CV_FAIL_CLOSED_EMPTY_RASTER_LAB !== "1") return capture();
  const samples=cvRasterTextSamples(page,fieldIds);
  const chrome = import.meta.env.VITE_CV_FLOW_PDF_COMPACT_CHROME_RETRY_LAB === "1"
    ? witnessedModernCompactChrome(page) : [];
  if (samples.length < 2 && chrome.length !== 2) return capture();
  let chromeLost = false;
  return captureCvRasterWithRetry(capture, c => {
    const ctx = c.getContext("2d");
    chromeLost = !!ctx && rasterLostModernCompactChrome(chrome, (x, y) =>
      ctx.getImageData(Math.floor(x*c.width), Math.floor(y*c.height), 1, 1).data);
    return chromeLost || cvRasterLooksBlank(c,samples);
  }, ()=>new Promise<void>(resolve=>{
    const view = page.ownerDocument.defaultView ?? window;
    view.requestAnimationFrame(() => chromeLost ? view.requestAnimationFrame(() => resolve()) : resolve());
  }), () => chromeLost
    ? new CvRasterCaptureError("Im PDF fehlen die Farbstreifen am oberen und unteren Rand. Bitte versuche den Download erneut.")
    : new CvRasterCaptureError());
}
