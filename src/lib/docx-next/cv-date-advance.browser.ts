export const CV_WORD_MEASUREMENT_FACES = [
  '"Trebuchet MS", "Noto Sans", Arial, sans-serif',
  '"Noto Sans", Arial, sans-serif',
] as const;

export type CvDateAdvance = { text: string; advancePerPt: number; boldAdvancePerPt?: number };

/** Only fit an authored one-line date. Leave intentionally wrapped dates to native flow. */
export function measureSingleLineCvDate(
  node: HTMLElement,
  canvas: CanvasRenderingContext2D,
): CvDateAdvance | undefined {
  const id = node.dataset.dossierFieldId ?? "";
  const text = node.textContent?.trim() ?? "";
  if (
    !/^cv\.entry\.(schule|erfahrung|custom:).+\.date$/.test(id) ||
    !text ||
    text.length > 120 ||
    node.children.length ||
    /[\r\n]/.test(text)
  )
    return;
  const range = document.createRange();
  range.selectNodeContents(node);
  const rows = new Set(
    [...range.getClientRects()].filter((r) => r.width > 0).map((r) => Math.round(r.top * 2)),
  );
  if (rows.size !== 1) return;
  const advance = (weight: "normal" | "bold") =>
    Math.max(
      ...CV_WORD_MEASUREMENT_FACES.flatMap((font) =>
        ["normal", "italic"].map((style) => {
          canvas.font = `${style} ${weight} 48pt ${font}`;
          return (canvas.measureText(text).width * 0.75) / 48;
        }),
      ),
    );
  const advancePerPt = advance("normal");
  const boldAdvancePerPt = advance("bold");
  if ([advancePerPt, boldAdvancePerPt].every((v) => Number.isFinite(v) && v > 0))
    return { text, advancePerPt, boldAdvancePerPt };
}


export type CvWrappedSchoolDate = { text: string; title: string; rows: string[] };

/** Observe actual browser word boundaries, never infer them from label length. */
export function measureWrappedSparseSchoolDate(node:HTMLElement):CvWrappedSchoolDate|undefined {
  const id=node.dataset.dossierFieldId;
  const sibling=node.nextElementSibling;
  const title=sibling?.firstElementChild;
  const child=node.firstChild;
  if(!id || !/^cv\.entry\.schule:[^.]+\.date$/.test(id) ||
     !node.hasAttribute("data-cv-wrap-date") ||
     !node.parentElement?.matches("[data-cv-entry]") || node.parentElement.children.length!==2 ||
     sibling?.children.length!==1 || title?.getAttribute("data-dossier-field-id")!==id.slice(0,-5)+".title" ||
     node.childNodes.length!==1 || child?.nodeType!==3 || !child.textContent || !title.textContent?.trim())return;
  const text=child.textContent.trim(), rows=new Map<number,string[]>();
  if(!/^[\p{L}0-9. ]{29,62}$/u.test(text))return;
  for(const match of child.textContent.matchAll(/\S+/gu)){
    const range=node.ownerDocument.createRange();
    range.setStart(child,match.index!);
    range.setEnd(child,match.index!+match[0].length);
    const rects=Array.from(range.getClientRects()).filter(r=>r.width>0);
    if(rects.length!==1)return;
    const mark=Math.round(rects[0].top*2);
    rows.set(mark,[...(rows.get(mark)??[]),match[0]]);
  }
  const parts=Array.from(rows.values(),words=>words.join(" "));
  const titleRange=node.ownerDocument.createRange();
  titleRange.selectNodeContents(title);
  if(parts.length!==3 || parts.join(" ")!==text || titleRange.getClientRects().length!==1)return;
  return {text,title:title.textContent.trim(),rows:parts};
}
