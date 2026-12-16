import type { DecorativeArtwork, DecorativeShape, DocumentPart } from "./model";
import type { DecorationPaint } from "./decoration";
import { twips } from "./xml";

/** Word page sizes use integer twips, while picture extents use EMU. The
 * returned Word PDF floors the exact-mm picture and rounds the paper upward.
 * Snap decorative coverage to the page grid plus one native unit. Never use
 * this for semantic pictures, text or body margins. */
export function nativePagePaintGeometry(page: DocumentPart["page"]) {
  return {
    xMm: 0,
    yMm: 0,
    widthMm: ((twips(page.widthMm) + 1) * 25.4) / 1440,
    heightMm: ((twips(page.heightMm) + 1) * 25.4) / 1440,
  };
}
/** Map a bounded piece of the same decorative canvas onto its native page grid.
 * The drawing keeps the piece's real extent; transparent page-sized hit areas
 * must never be used for body-owned bands. */
export function nativePagePaintFragmentGeometry(
  shape: DecorativeShape,
  page: DocumentPart["page"],
) {
  const bounds = decorationPageGeometry(shape, page),
    native = nativePagePaintGeometry(page);
  const scaleX = native.widthMm / page.widthMm,
    scaleY = native.heightMm / page.heightMm;
  return {
    xMm: bounds.xMm * scaleX,
    yMm: bounds.yMm * scaleY,
    widthMm: bounds.widthMm * scaleX,
    heightMm: bounds.heightMm * scaleY,
  };
}
export function artworkApplies(value: Pick<DecorativeArtwork, "repeat">, first: boolean): boolean {
  return value.repeat === undefined || value.repeat === (first ? "first" : "continuation");
}
/** Pure page intersection of paint; semantic pictures use independent native crop. */
export function decorationPageGeometry(shape: DecorativeShape, page: DocumentPart["page"]) {
  const xMm = Math.max(0, shape.xMm),
    yMm = Math.max(0, shape.yMm);
  const right = Math.min(page.widthMm, shape.xMm + shape.widthMm),
    bottom = Math.min(page.heightMm, shape.yMm + shape.heightMm);
  if (right <= xMm || bottom <= yMm)
    throw new Error(`DOCX Next decoration has no page intersection ${shape.id}`);
  if (
    !shape.clipToPage &&
    (xMm !== shape.xMm ||
      yMm !== shape.yMm ||
      right !== shape.xMm + shape.widthMm ||
      bottom !== shape.yMm + shape.heightMm)
  )
    throw new Error(`DOCX Next decoration outside page ${shape.id}`);
  const percent = (length: number, full: number) => Math.round((length / full) * 100000);
  return {
    xMm,
    yMm,
    widthMm: right - xMm,
    heightMm: bottom - yMm,
    crop: {
      left: percent(xMm - shape.xMm, shape.widthMm),
      top: percent(yMm - shape.yMm, shape.heightMm),
      right: percent(shape.xMm + shape.widthMm - right, shape.widthMm),
      bottom: percent(shape.yMm + shape.heightMm - bottom, shape.heightMm),
    },
  };
}
/** Distinct first-page paint may accompany identical editable chrome content. */
export function ensureFirstHeader(part: DocumentPart): void {
  if (part.firstHeader) return;
  part.firstHeader = part.header.map((p) => ({
    ...p,
    id: `${p.id}.first`,
    runs: p.runs.map((run) => ({
      ...run,
      id: `${run.id}.first`,
      ...(p.controlPlacement === "field-runs" && run.fieldId
        ? { fieldId: `${run.fieldId}.first` }
        : {}),
    })),
  }));
}

/** Native importers must see anchors in the same order as their declared paint layers. */
export function orderedPagePaint(
  part: DocumentPart,
  first: boolean,
): (DecorativeArtwork | DecorativeShape)[] {
  const paint = [...part.artwork, ...(part.headerShapes ?? [])].filter((value) =>
    artworkApplies(value, first),
  );
  if (part.paintOrder === undefined) return paint;
  if (part.paintOrder !== "layer") throw new Error("DOCX Next unsupported page paint ordering");
  // Authored chrome without a layer remains above descriptor background paint.
  const top = Math.max(0, ...paint.map((value) => value.paintLayer ?? 0));
  if (paint.some((value) => value.paintLayer === undefined) && top + paint.length > 0x7fffffff)
    throw new Error("DOCX Next page paint ordering exceeds native layer range");
  return paint
    .map((value, index) => ({ ...value, paintLayer: value.paintLayer ?? top + index + 1 }))
    .sort((a, b) => a.paintLayer - b.paintLayer);
}

/** Keep a quarter-mm optical bleed on the native A4 bitmap of a plain compact
 * head. Native image resampling can make the original hard edge appear about
 * one rendered pixel early. Do not alter flow, the editable header story, the
 * original shape geometry, clipping paths, or non-CV page paint. */
export function nativeA4TopBandRasterLayers(
  part: Pick<DocumentPart, "id" | "page" | "pagePaintCoverage" | "firstPageChromePaintOwner">,
  layers: DecorativeShape[],
  matchFlatPurpleBand = false,
): DecorativeShape[] {
  if (part.id !== "cv" || part.pagePaintCoverage !== "native-grid" ||
      part.firstPageChromePaintOwner || part.page.widthMm !== 210 || part.page.heightMm !== 297)
    return layers;
  const band = layers.find((layer) => layer.id === "cv.compact.header") ??
    (matchFlatPurpleBand ? layers.find((layer) => layer.id === "cv.artwork.header" &&
      layer.fill?.color.toUpperCase() === "432657") : undefined);
  const measuredPurpleSidebar = band?.id === "cv.artwork.header" && matchFlatPurpleBand &&
    band.fill?.color.toUpperCase()==="432657";
  const matchesHeight = measuredPurpleSidebar ?
    Math.abs((band?.heightMm ?? 0) - 4) <= 0.12 : band?.heightMm === 4;
  if (!band || band.shape !== "rect" || band.xMm || band.yMm || band.widthMm !== 210 ||
      !matchesHeight || band.opacity !== 1 || band.radiusMm || band.cornerRadiiMm ||
      band.clipFrame || band.stroke.widthMm || band.blurMm ||
      !band.fill || Object.keys(band.fill).length !== 1 ||
      !(["111111", "1F2937"].includes(band.fill.color.toUpperCase()) ||
        (matchFlatPurpleBand && band.fill.color.toUpperCase() === "432657")) ||
      layers.some((layer) => layer.id === band.id + "-edge"))
    return layers;
  return layers.map((layer) => layer === band ? { ...layer, heightMm: 4.25 } : layer);
}

/** Adjust backend-only raster phase on the reviewed Forest continuation. */
export function nativeA4ForestContinuationPaintPhase(
  part: Pick<DocumentPart,"id"|"layout"|"page"|"pagePaintCoverage"|"firstPageChromePaintOwner"|"blocks">,
  layers: DecorativeShape[], first: boolean,
): DecorativeShape[] {
  if(first || part.id!=="cv" || part.layout.mode!=="classic" || part.pagePaintCoverage!=="native-grid" ||
     part.firstPageChromePaintOwner || part.page.widthMm!==210 || part.page.heightMm!==297 ||
     part.blocks.filter(b=>b.kind==="page-break").length!==1 ||
     layers.filter(s=>s.id==="cv.compact.header.canopy" && s.shape==="path" && s.opacity===.24).length!==1)
    return layers;
  const forestLine=layers.find(s=>s.id==="cv.compact.header.line" &&
    s.shape==="rect" && s.xMm===18 && s.widthMm===34 && Math.abs(s.yMm-.8)<.01 &&
    s.heightMm===1.2 && s.opacity===.9);
  const forestEdge=layers.find(s=>s.id==="cv.compact.header.edge" &&
    s.shape==="rect" && !s.xMm && s.widthMm===210 && Math.abs(s.yMm-3.65)<.01 &&
    s.heightMm===.35 && s.opacity===.6 && s.fill?.color===forestLine?.fill?.color);
  return forestLine && forestEdge ? layers.map(s=>s===forestLine||s===forestEdge
    ? {...s,yMm:s.yMm+.25}:s):layers;
}

/** Native image resampling can move the hard boundary of the compact
 * two-colour full-width header by nearly one output pixel. Calibrate only
 * its nonsemantic page-paint layer; keep the logical Word header untouched. */
export function nativeA4TwoToneBandRasterLayers(
  part: Pick<DocumentPart, "id" | "page" | "pagePaintCoverage" | "firstPageChromePaintOwner">,
  layers: DecorativeShape[],
): DecorativeShape[] {
  if(part.id!=="cv" || part.pagePaintCoverage!=="native-grid" || part.firstPageChromePaintOwner ||
     part.page.widthMm!==210 || part.page.heightMm!==297)return layers;
  const band=layers.filter(l=>l.id==="cv.compact.header"),edge=layers.filter(l=>l.id==="cv.compact.header-edge");
  if(band.length!==1 || edge.length!==1)return layers;
  const [head]=band,[rule]=edge;
  const flat=(v:DecorativeShape,colour:string)=>v.shape==="rect" && !v.xMm &&
    v.widthMm===210 && v.opacity===1 && !v.radiusMm && !v.cornerRadiiMm &&
    !v.clipFrame && !v.stroke.widthMm && !v.blurMm && v.fill &&
    Object.keys(v.fill).length===1 && v.fill.color.toUpperCase()===colour;
  if(!flat(head,"334155") || !flat(rule,"F43F5E") || head.yMm!==0 ||
      head.heightMm<3.25 || head.heightMm>3.65 ||
      Math.abs(head.heightMm-rule.yMm)>0.001 || Math.abs(rule.yMm+rule.heightMm-4)>0.001)
    return layers;
  const opticalBleedMm=0.375;
  return layers.map(l=>l===head?{...l,heightMm:l.heightMm+opticalBleedMm}:l===rule?
    {...l,yMm:l.yMm+opticalBleedMm}:l);
}

/** Calibrate the measured two-tone artwork on a header-owned left sidebar.
 * A body-owned band is emitted differently and must keep its authored edge. */
export function nativeA4LeftSidebarBandRasterLayers(
  part: Pick<DocumentPart, "id" | "layout" | "page" | "pagePaintCoverage" | "firstPageChromePaintOwner">,
  layers: DecorativeShape[],
): DecorativeShape[] {
  if (part.id !== "cv" || part.layout.mode !== "sidebar" || part.layout.side !== "left" ||
      part.pagePaintCoverage !== "native-grid" || part.firstPageChromePaintOwner ||
      part.page.widthMm !== 210 || part.page.heightMm !== 297) return layers;
  const caps = layers.filter(l => l.id === "cv.artwork.header");
  const edges = layers.filter(l => l.id === "cv.artwork.header-edge");
  if (caps.length !== 1 || edges.length !== 1) return layers;
  const [cap] = caps, [edge] = edges;
  const covers = (v: DecorativeShape, colour: string) => v.shape === "rect" &&
    v.xMm === 0 && v.widthMm === 210 && v.opacity === 1 && !v.radiusMm && !v.cornerRadiiMm &&
    !v.clipFrame && !v.stroke.widthMm && !v.blurMm && v.fill &&
    Object.keys(v.fill).length === 1 && v.fill.color.toUpperCase() === colour;
  if (!covers(cap, "334155") || !covers(edge, "F43F5E") || cap.yMm !== 0 ||
      Math.abs(cap.heightMm - 4) > .01 || Math.abs(edge.yMm - 3.47) > .02 ||
      Math.abs(edge.heightMm - .53) > .02 || Math.abs(cap.heightMm - edge.yMm - edge.heightMm) > .005)
    return layers;
  const opticalBleedMm = .25;
  return layers.map(l => l === cap ? { ...l, heightMm: l.heightMm + opticalBleedMm }
    : l === edge ? { ...l, yMm: l.yMm + opticalBleedMm } : l);
}

/** Register the existing compact top band at the native A4 optical edge.
 * The dark stock variants have decorative gradients or transparent washes
 * even where the band is otherwise solid. Extending the native paint does
 * not change the header story, body margins, or the authored band model. */
export function nativeA4OwnedCompactDarkBand(
  part: Pick<DocumentPart,"id"|"layout"|"header"|"firstHeader"|"page"|"pagePaintCoverage"|"firstPageChromePaintOwner">,
  layers: DecorativeShape[],
): DecorativeShape[] {
  if(part.id!=="cv"||part.layout.mode!=="classic"||part.pagePaintCoverage!=="native-grid"||
    part.firstPageChromePaintOwner||part.page.widthMm!==210||part.page.heightMm!==297||
    [...part.header,...(part.firstHeader??[])].some(p=>p.runs.some(r=>r.text.trim())))return layers;
  const group=layers.filter(l=>l.id==="cv.compact.header"||l.id.startsWith("cv.compact.header."));
  const band=group.find(l=>l.id==="cv.compact.header");
  if(!band||group.filter(l=>l.id==="cv.compact.header").length!==1||
    layers.some(l=>l.id==="cv.compact.header-edge")||
    band.shape!=="rect"||band.xMm!==0||band.yMm!==0||band.widthMm!==210||band.heightMm!==4||
    band.stroke.widthMm||band.blurMm||band.radiusMm||band.clipFrame||band.cornerRadiiMm||
    band.opacity!==1||band.fill?.color.toUpperCase()!=="1F2937")return layers;
  const fill=band.fill!;
  const singlePaintDefinition=(fill.endColor===undefined)!==(fill.stops===undefined);
  if(!singlePaintDefinition)return layers;
  const named=(suffix:string)=>group.find(l=>l.id==="cv.compact.header.wash:"+suffix);
  const human=group.length===3&&fill.endColor==="1F2937"&&fill.angleDeg===108&&fill.startPct===70;
  const glow=group.length===2&&fill.endColor==="1F2937"&&fill.angleDeg===104&&fill.startPct===64;
  const welle=group.length===3&&fill.angleDeg===90&&fill.stops?.length===2&&
    fill.stops.every(s=>s.color==="1F2937");
  const borderOwned:DecorativeShape[]=[];
  const rectangular=(l:DecorativeShape)=>l.shape==="rect"&&!l.stroke.widthMm&&!l.radiusMm&&!l.blurMm&&
    !l.clipFrame&&!l.cornerRadiiMm&&Number.isFinite(l.heightMm)&&l.heightMm>0;
  if(human){
    const a=named("0"),b=named("1");
    // The two Human washes are weak authored paths, not rectangles.
    // Leave their path geometry untouched; extend the opaque base only.
    if(!a||!b||![a,b].every(l=>l.shape==="path"&&Boolean(l.path)&&!l.stroke.widthMm&&
        !l.blurMm&&!l.clipFrame&&l.xMm===0&&l.yMm===0&&l.widthMm===210&&l.heightMm===4)||
      a.fill?.color!=="1F2937"||a.opacity!==.11||b.fill?.color!=="FFFFFF"||b.opacity!==.045) return layers;
  }else if(glow){
    const a=named("trace");
    // Glow deliberately rounds the short reflection; do not alter it.
    if(!a||a.shape!=="rect"||a.radiusMm!==.35||a.stroke.widthMm||a.blurMm||a.clipFrame||
      a.xMm!==161||a.yMm!==1||a.widthMm!==34||a.heightMm!==.7||
      a.fill?.stops?.length!==4)return layers;
  }else if(welle){
    const a=named("horizon"),b=named("glint");
    if(!a||!b||![a,b].every(rectangular)||a.xMm!==0||Math.abs(a.yMm-.8)>1e-6||a.widthMm!==210||a.heightMm!==3.2||
      a.fill?.stops?.length!==4||!a.fill.stops.every(s=>s.color==="1F2937")||
      b.xMm!==18||Math.abs(b.yMm-.37)>1e-6||b.widthMm!==174||b.heightMm!==.38)return layers;
    borderOwned.push(a);
  }else return layers;
  const bleed=.25;
  return layers.map(l=>l===band||borderOwned.includes(l)?{...l,heightMm:l.heightMm+bleed}:l);
}

/** Native whole-sheet PNG coverage ends a fraction early on the stock
 * 4 mm dark caps. Correct only verified first-page decorations, not their
 * declared header height, the underlying sidebar, or any editable story. */
export function nativeA4QuietSharedCompactBand(
  part: Pick<DocumentPart,"id"|"layout"|"header"|"firstHeader"|"page"|"pagePaintCoverage"|"firstPageChromePaintOwner">,
  layers: DecorativeShape[],
): DecorativeShape[] {
  if(part.id!=="cv"||part.pagePaintCoverage!=="native-grid"||part.firstPageChromePaintOwner||
    part.page.widthMm!==210||part.page.heightMm!==297||
    part.layout.mode!=="classic"||
    [...part.header,...(part.firstHeader??[])].some(p=>p.runs.some(r=>r.text.trim())))return layers;
  const prefix="cv.compact.header";
  const group=layers.filter(l=>l.id===prefix||l.id.startsWith(prefix+"."));
  const bands=group.filter(l=>l.id===prefix);
  if(bands.length!==1||layers.some(l=>l.id===prefix+"-edge"))return layers;
  const [band]=bands;
  if(band.shape!=="rect"||band.xMm!==0||band.yMm!==0||band.widthMm!==210||
    Math.abs(band.heightMm-4)>.02||band.stroke.widthMm||band.blurMm||band.radiusMm||
    band.clipFrame||band.cornerRadiiMm||band.opacity!==1)return layers;
  const fill=band.fill;
  if(!fill||fill.endColor)return layers;
  const dark=fill.color.toUpperCase()==="1F2937";
  const sharedStops=(angle:number,mid:number)=>dark&&fill.angleDeg===angle&&fill.stops?.length===3&&
    fill.stops.every((s,i)=>s.color.toUpperCase()==="1F2937"&&s.offsetPct===[0,mid,100][i]);
  const has=(suffix:string,shape:DecorativeShape["shape"])=>
    group.some(l=>l.id===prefix+".wash:"+suffix&&l.shape===shape);
  const orbit=group.length===3&&sharedStops(102,68)&&has("outer","circle")&&has("inner","circle");
  const aurora=group.length===1&&sharedStops(100,56);
  const prism=group.length===3&&fill.color.toUpperCase()==="1E2837"&&fill.angleDeg===104&&fill.stops?.length===3&&
    [1,2].every(i=>fill.stops![i].color.toUpperCase()==="1F2937")&&
    has("navy","path")&&has("blue","path");
  // Keep Citrus's three decorative washes at the authored height. Only
  // compensate the native-grid edge of the opaque stock 4 mm background.
  const citrus=import.meta.env.VITE_CV_FLOW_CITRUS_TOP_BAND_EDGE_LAB==="1" &&
    group.length===4 && sharedStops(112,48) &&
    ["citrus-ring","citrus-spoke-0","citrus-spoke-1"].every(suffix=>
      group.some(l=>l.id===prefix+".wash:"+suffix&&l.shape==="path"&&Boolean(l.path)&&
        l.xMm===0&&l.yMm===0&&l.widthMm===210&&l.heightMm===4&&l.fill?.color==="FFFDF9"&&
        Number.isFinite(l.opacity)&&l.opacity>0&&l.opacity<=.2&&!l.stroke.widthMm&&!l.blurMm&&!l.clipFrame));
  // Petrol uses the plain 90-degree default profile. When all three
  // resolved fills coincide this is its flat stock cap, not a user gradient.
  const petrol=import.meta.env.VITE_CV_PETROL_FLAT_CAP_PILOT==="1" &&
    group.length===1 && sharedStops(90,67);
  if(!aurora&&!orbit&&!prism&&!citrus&&!petrol)return layers;
  return layers.map(l=>l===band?{...l,heightMm:l.heightMm+(petrol ? .375 : .25)}:l);
}

/** Flatten only decorative geometry, avoiding importer ordering between independent page anchors. */
export function compositePagePaint(
  part: DocumentPart,
  first: boolean,
): DecorationPaint | undefined {
  const values = orderedPagePaint(part, first);
  if (!values.length) return;
  const layers = values.map(
    (value): DecorativeShape =>
      value.kind === "decorative-artwork"
        ? {
            kind: "decorative-shape",
            id: value.id,
            semanticText: false,
            shape: "rect",
            xMm: value.xMm,
            yMm: value.yMm,
            widthMm: value.widthMm,
            heightMm: value.heightMm,
            radiusMm: 0,
            opacity: 1,
            fill: { ...value.fill, ...(value.fill.endColor ? { angleDeg: 180 } : {}) },
            stroke: { color: "000000", widthMm: 0 },
          }
        : { ...value, paintLayer: undefined },
  );
  const painted = import.meta.env.VITE_CV_FLOW_NATIVE_TOP_BAND_BLEED_LAB === "1"
    ? nativeA4TopBandRasterLayers(part, layers, import.meta.env.VITE_CV_FLOW_PURPLE_COMPACT_BAND_PARITY_LAB === "1")
    : layers;
  // This continuation story uses the same native paint grid and exact
  // stock shape guards as the opening page, with no editable header text.
  // Keep the original one-sheet path and all configured shapes untouched.
  const matchDarkEdge = first ||
    (import.meta.env.VITE_CV_FLOW_DARK_CONTINUATION_MASTHEAD_LAB === "1" &&
      part.id === "cv" && part.layout.mode === "classic" &&
      part.blocks.filter(b => b.kind === "page-break").length === 1);
  const owned = matchDarkEdge && import.meta.env.VITE_CV_FLOW_OWNED_DARK_TOP_BAND_LAB==="1"
    ? nativeA4OwnedCompactDarkBand(part,painted):painted;
  const quiet = matchDarkEdge && import.meta.env.VITE_CV_FLOW_SHARED_COMPACT_MASTHEAD_LAB === "1"
    ? nativeA4QuietSharedCompactBand(part, owned) : owned;
  const flat = import.meta.env.VITE_CV_FLOW_NATIVE_TWO_TONE_BAND_LAB === "1"
    ? nativeA4TwoToneBandRasterLayers(part, quiet) : quiet;
  const final = import.meta.env.VITE_CV_FLOW_FOREST_CONTINUATION_PAINT_PHASE_LAB === "1"
    ? nativeA4ForestContinuationPaintPhase(part, flat, first) : flat;
  return {
    kind: "decorative-shape",
    id: `${part.id}.page-paint.${first ? "first" : "continuation"}`,
    // The composed page is an underlay. Its XML emission order must never
    // put opaque reading planes above line-relative body decorations.
    paintLayer: 0,
    semanticText: false,
    shape: "rect",
    xMm: 0,
    yMm: 0,
    widthMm: part.page.widthMm,
    heightMm: part.page.heightMm,
    radiusMm: 0,
    opacity: 1,
    stroke: { color: "000000", widthMm: 0 },
    layers: import.meta.env.VITE_CV_FLOW_LEFT_SIDEBAR_BAND_BLEED_LAB === "1"
      ? nativeA4LeftSidebarBandRasterLayers(part, final) : final,
  };
}

/** Two tightly bounded source-owned bands. A transparent middle would still
 * create a page-sized selectable object in Word, so no body asset spans it. */
export function firstPageChromePaint(part: DocumentPart): {
  header?: DecorationPaint;
  body: DecorationPaint[];
} {
  const zoneFor = (id: string) => {
    for (const zone of ["header", "footer"] as const)
      for (const owner of ["compact", "artwork"]) {
        const base = `${part.id}.${owner}.${zone}`;
        if (
          id === base ||
          id === `${base}-edge` ||
          (owner === "compact" && id === `${base}-seal`) ||
          (owner === "compact" && id.startsWith(`${base}.wash:`))
        )
          return zone;
      }
    return undefined;
  };
  const select = (bands: boolean) => ({
    ...part,
    artwork: part.artwork.filter((value) => !!zoneFor(value.id) === bands),
    headerShapes: (part.headerShapes ?? []).filter((value) => !!zoneFor(value.id) === bands),
  });
  const body = compositePagePaint(select(true), true);
  if (!body) throw Error("DOCX Next compact body paint has no source-owned bands");
  return {
    header: compositePagePaint(select(false), true),
    body: ["header", "footer"].map((zone) => {
      const layers = body.layers!.filter((layer) => zoneFor(layer.id) === zone);
      if (!layers.length) throw Error(`DOCX Next compact body paint is missing ${zone}`);
      // A clipped ornament does not enlarge the physical chrome sticker.
      const bounds = layers.map((layer) => {
        const layerTop = Math.max(layer.yMm, layer.clipFrame?.yMm ?? layer.yMm);
        const layerBottom = Math.min(layer.yMm + layer.heightMm,
          layer.clipFrame ? layer.clipFrame.yMm + layer.clipFrame.heightMm : layer.yMm + layer.heightMm);
        return layer.clipToPage
          ? { top: Math.max(0, layerTop), bottom: Math.min(part.page.heightMm, layerBottom) }
          : { top: layerTop, bottom: layerBottom };
      }).filter(({ top, bottom }) => bottom > top);
      const top = Math.min(...bounds.map((bound) => bound.top));
      const bottom = Math.max(...bounds.map((bound) => bound.bottom));
      if (!(bottom > top) || bottom - top > part.page.heightMm / 4)
        throw Error(`DOCX Next compact body paint has invalid ${zone} bounds`);
      return {
        ...body,
        id: `${part.id}.chrome-paint.first.${zone}`,
        yMm: top,
        heightMm: bottom - top,
        layers: layers.map((layer) => ({
          ...layer, yMm: layer.yMm - top,
          ...(layer.clipFrame ? {
            clipFrame: { ...layer.clipFrame, yMm: layer.clipFrame.yMm - top },
          } : {}),
        })),
      };
    }),
  };
}
