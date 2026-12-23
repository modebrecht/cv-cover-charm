import {createA4MeasureFrame,settleA4Frame,CV_PAGE_LIMIT} from "./paginate-modern-cv.mjs";

const fits = (page, limit) => Math.ceil(page.getBoundingClientRect().height) <= limit;
const bodyOf = page => page.querySelector('[data-letter-block="body"]');

// The page and its A4 measuring frame are already connected. Keep formatted
// paragraphs intact rather than slicing the rendered image through the text.
export function paginateModernLetter(page, limit) {
  if (fits(page,limit)) return [page];
  const original = page.querySelector('[data-letter-region="text"]');
  const body = bodyOf(page);
  if (!original || !body ||
      [...body.childNodes].some(node => node.nodeType !== 1 && node.textContent.trim()))
    throw new Error("Dieses Brieflayout lässt sich nicht automatisch aufteilen. Nutze «Drucken».");
  // Images placed before the body are owned by the opening page. A
  // continuation contains only the remaining paragraphs and final tail.
  // Refuse arbitrary inline/nested images rather than duplicating or clipping.
  const pictures = [...original.querySelectorAll("img")];
  if (pictures.some(img => img.parentElement !== original ||
      !["left","right"].includes(getComputedStyle(img).float)))
    throw new Error("Dieses Brieflayout lässt sich nicht automatisch aufteilen. Nutze «Drucken».");
  const paragraphs = [...body.children];
  if (!paragraphs.length) throw new Error("Der Briefkopf ist zu hoch für eine A4-Seite.");
  const tail = [...original.children].slice([...original.children].indexOf(body)+1);
  const continuation = page.cloneNode(false);
  continuation.append(...[...page.children].filter(node=>node!==original && !node.hasAttribute("data-letter-opening-motif")).map(node=>node.cloneNode(true)));
  const flow = original.cloneNode(false);
  flow.append(body.cloneNode(false));
  continuation.append(flow);
  const pages = [page];
  body.replaceChildren();
  tail.forEach(node=>node.remove());
  if (!fits(page,limit))
    throw new Error("Der Briefkopf oder das Bild ist zu hoch für eine A4-Seite. Nutze «Drucken».");
  const next = () => {
    if (pages.length === CV_PAGE_LIMIT)
      throw new Error("Das Dokument überschreitet das Limit von fünf Seiten. Nutze «Drucken».");
    const created = continuation.cloneNode(true);
    pages.at(-1).after(created);
    pages.push(created);
    return created;
  };
  const last = paragraphs.at(-1), prior = paragraphs.at(-2);
  const groupedTail = pictures.length && body.dataset.letterUnified==="true" && prior && last &&
    [prior,last].every(n=>n.textContent.trim() && n.textContent.trim().length<=100);
  const chunks = groupedTail
    ? [...paragraphs.slice(0,-2).map(p=>[p]),[prior,last]]
    : paragraphs.map(p=>[p]);
  for (const [i,chunk] of chunks.entries()) {
    const isLast=i===chunks.length-1;
    const nodes = isLast ? [...chunk,...tail] : chunk;
    const place = on => {
      const region = on.querySelector('[data-letter-region="text"]');
      bodyOf(on).append(...chunk);
      if (isLast) region.append(...tail);
    };
    let current = pages.at(-1);
    place(current);
    if (fits(current,limit)) continue;
    nodes.forEach(node=>node.remove());
    if (!bodyOf(current).childElementCount)
      throw new Error("Ein Briefabsatz passt nicht vollständig auf eine A4-Seite. Nutze «Drucken».");
    current = next();
    place(current);
    if (!fits(current,limit))
      throw new Error("Ein Briefabsatz passt nicht vollständig auf eine A4-Seite. Nutze «Drucken».");
  }
  // Attachment lines in the footer belong to the end, not to every page.
  for (const entry of pages.slice(0,-1)) {
    entry.querySelector('.letter-authored-footer [data-letter-block="attachments"]')?.remove();
  }
  return pages;
}

export async function paginateVisibleModernLetter(letter) {
  const parent = letter.parentElement;
  if (!parent) return;
  letter.dataset.letterPagination = "pending";
  const frame = createA4MeasureFrame();
  const clone = letter.cloneNode(true);
  frame.append(clone);
  document.body.append(frame);
  try {
    const {a4Height} = await settleA4Frame(frame);
    if (!letter.isConnected || letter.parentElement!==parent) return;
    const pages = paginateModernLetter(clone,a4Height);
    for (const [index,page] of pages.entries()) {
      page.dataset.letterPagination = "ready";
      page.dataset.letterPage = String(index+1);
      page.setAttribute("aria-label",`Motivationsschreiben, Seite ${index+1} von ${pages.length}`);
    }
    if (pages.length > 1) letter.replaceWith(...pages);
    else {
      letter.dataset.letterPagination = "ready";
      letter.dataset.letterPage = "1";
    }
  } catch (error) {
    if (letter.isConnected && letter.parentElement===parent) {
      letter.dataset.letterPagination = "unpaged";
      throw error;
    }
  } finally { frame.remove(); }
}

/** Witness the real Web column boundaries at physical A4 width. Word's
 * continuous sections do not balance a single paragraph in all editors.
 * Preserve those boundaries in editable native table tracks instead. */
export async function measureLetterColumns(preview) {
  const pages=[...preview.querySelectorAll('.paper-letter-authored[data-document="letter"]')];
  if(!pages.some(page=>page.querySelector('[data-letter-block="body"] [data-columns]')))return [];
  const frame=createA4MeasureFrame();
  frame.append(...pages.map(page=>page.cloneNode(true)));document.body.append(frame);
  try{
    const {width}=await settleA4Frame(frame),result=[];
    for(const block of frame.querySelectorAll('[data-letter-block="body"] > [data-columns]')){
      const count=Number(block.dataset.columns),box=block.getBoundingClientRect(),style=getComputedStyle(block);
      const gap=parseFloat(style.columnGap),pad=parseFloat(style.paddingLeft)||0;
      const colWidth=(box.width-pad-(count-1)*gap)/count;
      if(![2,3].includes(count)||!(colWidth>0)||!Number.isFinite(gap))throw Error("Die Briefspalten konnten nicht vermessen werden.");
      let column=0;const strings=Array(count).fill("");
      const r=document.createRange();
      function walk(node){
        if(node.nodeType===Node.TEXT_NODE){
          const content=node.textContent??"";
          for(let i=0;i<content.length;){
            const length=content.codePointAt(i)>0xffff?2:1;r.setStart(node,i);r.setEnd(node,i+length);
            const rect=r.getClientRects()[0];
            if(rect?.width>0&&content.slice(i,i+length).trim()){
              const candidate=Math.max(0,Math.min(count-1,Math.floor((rect.left-box.left-pad+gap/2)/(colWidth+gap))));
              if(candidate<column)throw Error("Die Briefspalten konnten nicht eindeutig vermessen werden.");
              column=candidate;
            }
            strings[column]+=content.slice(i,i+length);i+=length;
          }
        }else if(node.nodeType===Node.ELEMENT_NODE){
          if(node.hasAttribute("data-letter-list-marker"))return;
          if(node.tagName==="BR"){strings[column]+="\n";return;}
          for(const child of node.childNodes)walk(child);
        }
      }
      walk(block);
      result.push({count,strings,gapMm:gap*210/width});
    }
    return result;
  }finally{frame.remove();}
}
