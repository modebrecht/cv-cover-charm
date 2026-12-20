import {standaloneClassicCv} from "./template-support.mjs";
const mm = value => `${value*100/210}cqw`;
export const CV_PAGE_LIMIT=5;
const overflow = () => new Error("Ein Lebenslauf-Abschnitt passt nicht vollständig auf eine A4-Seite. Nutze «Drucken / als PDF speichern».");

// The rail and main content are independent stories, not stripes from one
// tall screenshot. Move each intact entry into the next page of its own story.
export function paginateModernCv(page, pageHeight, pageLimit) {
  const geometry = JSON.parse(page.dataset.cvContinuation);
  const stories = [...page.querySelectorAll(":scope > [data-cv-story]")];
  const classic=standaloneClassicCv(page.dataset.template);
  if (page.querySelector(":scope > .cv-authored-photo") || stories.length !== (classic ? 1 : 2)) throw overflow();
  const continuation = page.cloneNode(false);
  const rail = page.querySelector(".cv-authored-rail")?.cloneNode(false);
  if (rail) Object.assign(rail.style, {
    left:mm(geometry.rail.leftMm), top:mm(geometry.rail.topMm),
    width:mm(geometry.rail.widthMm), bottom:mm(geometry.rail.bottomMm),
  });
  if (rail) continuation.append(rail);
  if (page.dataset.template === "citrus") {
    continuation.classList.add("paper-citrus-cv-next");
    continuation.append(page.querySelector(":scope > .citrus-cv-surface").cloneNode(false));
  }
  const chrome = page.querySelector(":scope > template[data-cv-continuation-chrome]");
  if (chrome) continuation.append(chrome.content.cloneNode(true));
  for (const story of stories) {
    const next = story.cloneNode(false);
    const side = story.dataset.cvStory === "side";
    const box = side ? geometry.sideText : geometry.mainText;
    Object.assign(next.style, {
      marginLeft:mm(box.leftMm), width:mm(box.widthMm), paddingTop:mm(box.topMm),
      paddingBottom:mm(side ? geometry.rail.padding.bottom : geometry.mainText.bottom),
    });
    continuation.append(next);
  }
  const pages = [page];
  const at = index => {
    if (index === pageLimit)
      throw new Error("Das Dokument überschreitet das Limit von fünf Seiten. Nutze «Drucken / als PDF speichern».");
    if (!pages[index]) {
      pages[index] = continuation.cloneNode(true);
      pages[index-1].after(pages[index]);
    }
    return pages[index];
  };
  const fits = story => story.getBoundingClientRect().height <= pageHeight;
  for (const original of stories) {
    const blocks = [...original.children];
    original.replaceChildren();
    let index = 0;
    let story = original;
    const moveToNext = () => {
      story = at(++index).querySelector(`[data-cv-story="${original.dataset.cvStory}"]`);
    };
    for (const block of blocks) {
      const rows = [...block.children].filter(node => node.classList.contains("paper-row"));
      if (!rows.length) {
        // The name, subtitle and in-flow portrait belong on the first page.
        story.append(block);
        if (!fits(story)) throw overflow();
        continue;
      }
      const heading = block.querySelector(":scope > :is(.paper-label,[data-cv-rubric-row])");
      let group;
      for (const [i,row] of rows.entries()) {
        if (!group) {
          group = block.cloneNode(false);
          if (i === 0 && heading) group.append(heading);
          story.append(group);
        }
        group.append(row);
        if (fits(story)) continue;
        row.remove();
        // Move an orphan heading with its first entry, not onto its own page.
        if (!group.querySelector(".paper-row")) group.remove();
        const first = group.parentNode === null && !story.children.length;
        if (first && index > 0) throw overflow();
        moveToNext();
        group = block.cloneNode(false);
        if (i === 0 && heading) group.append(heading);
        group.append(row);
        story.append(group);
        if (!fits(story)) throw overflow();
      }
    }
  }
  return pages;
}


// Measure independent of phone width or transient preview scale. Export and Web
// use the same A4 frame and the same page break code.
export function createA4MeasureFrame() {
  const frame=document.createElement("div");
  frame.className="pdf-export-frame";
  frame.setAttribute("aria-hidden","true");
  frame.inert=true;
  return frame;
}

export async function settleA4Frame(frame) {
  await Promise.all([...frame.querySelectorAll("img")].map(image=>image.decode()));
  await document.fonts.ready;
  const width=Math.round(frame.getBoundingClientRect().width);
  return {width,a4Height:Math.ceil(width*297/210)};
}

export async function paginateVisibleModernCv(cv) {
  const parent=cv.parentElement;
  if (!parent || !cv.dataset.cvContinuation) return;
  cv.dataset.cvPagination="pending";
  const frame=createA4MeasureFrame();
  const clone=cv.cloneNode(true);
  frame.append(clone);
  document.body.append(frame);
  try {
    const {a4Height}=await settleA4Frame(frame);
    if (!cv.isConnected || cv.parentElement!==parent) return;
    if (Math.ceil(clone.getBoundingClientRect().height)<=a4Height) {
      cv.dataset.cvPagination="ready";
      cv.dataset.cvPage="1";
      return;
    }
    const pages=paginateModernCv(clone,a4Height,CV_PAGE_LIMIT);
    for (const [index,page] of pages.entries()) {
      page.dataset.cvPagination="ready";
      page.dataset.cvPage=String(index+1);
      page.setAttribute("aria-label",`Lebenslauf, Seite ${index+1} von ${pages.length}`);
    }
    cv.replaceWith(...pages);
  } catch (error) {
    if (cv.isConnected && cv.parentElement===parent) {
      cv.dataset.cvPagination="unpaged";
      throw error;
    }
  } finally {
    frame.remove();
  }
}
