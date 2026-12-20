import {createA4MeasureFrame,settleA4Frame,CV_PAGE_LIMIT} from "./paginate-modern-cv.mjs";

const fits = (page, limit) => Math.ceil(page.getBoundingClientRect().height) <= limit;
const bodyOf = page => page.querySelector('[data-letter-block="body"]');

// The page and its A4 measuring frame are already connected. Keep formatted
// paragraphs intact rather than slicing the rendered image through the text.
export function paginateModernLetter(page, limit) {
  if (fits(page,limit)) return [page];
  const original = page.querySelector('[data-letter-region="text"]');
  const body = bodyOf(page);
  if (!original || !body || original.querySelector("img") ||
      [...body.childNodes].some(node => node.nodeType !== 1 && node.textContent.trim()))
    throw new Error("Dieses Brieflayout lässt sich nicht automatisch aufteilen. Nutze «Drucken / als PDF speichern».");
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
  const next = () => {
    if (pages.length === CV_PAGE_LIMIT)
      throw new Error("Das Dokument überschreitet das Limit von fünf Seiten. Nutze «Drucken / als PDF speichern».");
    const created = continuation.cloneNode(true);
    pages.at(-1).after(created);
    pages.push(created);
    return created;
  };
  for (const [i,paragraph] of paragraphs.entries()) {
    const nodes = i === paragraphs.length - 1 ? [paragraph,...tail] : [paragraph];
    const place = on => {
      const region = on.querySelector('[data-letter-region="text"]');
      bodyOf(on).append(paragraph);
      if (nodes.length>1) region.append(...tail);
    };
    let current = pages.at(-1);
    place(current);
    if (fits(current,limit)) continue;
    nodes.forEach(node=>node.remove());
    if (!bodyOf(current).childElementCount)
      throw new Error("Ein Briefabsatz passt nicht vollständig auf eine A4-Seite. Nutze «Drucken / als PDF speichern».");
    current = next();
    place(current);
    if (!fits(current,limit))
      throw new Error("Ein Briefabsatz passt nicht vollständig auf eine A4-Seite. Nutze «Drucken / als PDF speichern».");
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
