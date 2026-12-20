import {resolveLayout} from "../../src/components/cover/resolve";
import {normalizedCoverLabels} from "../../src/components/cover/presentation";
import {hasUserStyle} from "../../src/components/cover/user-style-precedence";
import {FONT_STACKS} from "../../src/components/cover/types";
import type {CoverPdfDocument} from "../../src/lib/dossier-pdf-document";
import {FONT} from "../../src/default-config";

/** Shrink only the transparent stock heading frame, not the type or its right
 * edge. This leaves the date capsule and default 100% layout exactly alone. */
export function fitScaledCitrusAttachmentHeading(cover: CoverPdfDocument): CoverPdfDocument {
  if (cover.template!=="citrus" || cover.fontScale<=FONT.DEFAULT_SCALE || typeof document==="undefined") return cover;
  const blocks=normalizedCoverLabels(cover.blocks,cover.data.labelKontakt);
  const heading=blocks.find(block=>block.id==="beilagenTitel");
  const badge=blocks.find(block=>block.id==="lehrbeginn");
  if (!heading || !badge || heading.kind!=="text" || heading.style.hidden || badge.style.hidden ||
      heading.lines.length!==1 || heading.lines[0]!=="Beilagen" || !badge.lines.length ||
      heading.style.align!=="right" || heading.style.bg ||
      (["x","w","y","above","follows","align"] as const).some(key=>hasUserStyle(heading,key))) return cover;

  const layout=resolveLayout(blocks,cover.fontScale);
  const h=layout[heading.id], b=layout[badge.id];
  if (h.y>=b.y+b.height+1 || b.y>=h.y+h.height+1) return cover;
  const canvas=document.createElement("canvas").getContext("2d");
  if (!canvas) return cover;
  const s=heading.style;
  const text=s.uppercase?"BEILAGEN":"Beilagen";
  const pt=Math.ceil(h.size*2)/2;
  // Account for editable Word's font rounding and larger fallback glyphs.
  const pxPerMm=96/25.4;
  canvas.font=`${s.italic?"italic ":""}${Math.max(700,s.weight)} ${pt*96/72}px ${FONT_STACKS[s.font]}`;
  const m=canvas.measureText(text);
  const ink=Math.max(m.width,m.actualBoundingBoxRight+m.actualBoundingBoxLeft)/pxPerMm;
  const tracking=Math.max(0,s.tracking)*text.length*pt*25.4/72;
  const width=Math.ceil((ink+tracking)*1.10+1.5);
  if (!Number.isFinite(width) || width<=0 || width>=s.w) return cover;
  return {...cover,blocks:cover.blocks.map(block=>block.id===heading.id
    ? {...block,style:{...block.style,x:s.x+s.w-width,w:width}} : block)};
}
