import html2canvas from "html2canvas-pro";
import {jsPDF} from "jspdf";

import {paginateModernCv} from "./paginate-modern-cv.mjs";
export {paginateModernCv};

const PAGE_LIMIT = 5;

// Break in whitespace rather than through letters or photographs.
function verticalSlices(page, height, pageHeight, margin) {
  const top = page.getBoundingClientRect().top;
  const spans = [...page.querySelectorAll("img,.paper-row")].flatMap(node =>
    [...node.getClientRects()].map(rect=>[rect.top-top,rect.bottom-top]));
  for (const heading of page.querySelectorAll(".paper-rubric > .paper-label,.paper-subject")) {
    if (!heading.nextElementSibling) continue;
    spans.push([heading.getBoundingClientRect().top-top,heading.nextElementSibling.getBoundingClientRect().bottom-top]);
  }
  const walker = document.createTreeWalker(page,NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  while (walker.nextNode()) {
    range.selectNodeContents(walker.currentNode);
    for (const rect of range.getClientRects())
      if (rect.height > 0 && rect.width > 0) spans.push([rect.top-top,rect.bottom-top]);
  }
  const pages = [];
  for (let from=0; from<height;) {
    if (pages.length === PAGE_LIMIT)
      throw new Error("Das Dokument überschreitet das Limit von fünf Seiten. Nutze «Drucken / als PDF speichern».");
    const inset = from ? margin : 0;
    let to = Math.min(height, Math.floor(from+pageHeight-inset-(height>pageHeight ? margin : 0)));
    if (to < height) {
      // Reserve at least one pixel between rows when scaling the crop.
      for (;;) {
        const crossing = spans.filter(([a,b])=>a<to+1 && b>to-1);
        if (!crossing.length) break;
        to = Math.min(to-1,...crossing.map(([a])=>Math.floor(a-2)));
      }
    }
    if (to <= from)
      throw new Error("Ein Abschnitt passt nicht vollständig auf eine A4-Seite. Nutze «Drucken / als PDF speichern».");
    pages.push({from,to,inset});
    from = to;
  }
  return pages;
}

export async function renderBrowserPdf(preview) {
  const frame = document.createElement("div");
  frame.className = "pdf-export-frame";
  frame.setAttribute("aria-hidden", "true");
  frame.inert = true;
  // The editor can present CV before Letter. Export in the same order
  // as Main and the native Word dossier, independent of the editor order.
  const children = [...preview.children];
  const pages = ["cover","letter","cv"].map(kind=>
    children.find(page=>page.dataset.document===kind)?.cloneNode(true));
  if (children.length !== 3 || pages.some(page=>!page))
    throw new Error("Für den Direktdownload müssen alle drei Dokumente Modern verwenden.");
  frame.append(...pages);
  document.body.append(frame);
  try {
    for (const image of frame.querySelectorAll("img")) await image.decode();
    await document.fonts.ready;
    const width = Math.round(frame.getBoundingClientRect().width);
    const a4Height = Math.ceil(width*297/210);
    const margin = Math.round(width*12/210);
    const exportPages = pages.flatMap(page => page.dataset.cvContinuation &&
        Math.ceil(page.getBoundingClientRect().height)>a4Height
      ? paginateModernCv(page,a4Height,PAGE_LIMIT) : [page]);
    const jobs = exportPages.map(page=>{
      const height = Math.ceil(page.getBoundingClientRect().height);
      if (height > a4Height*PAGE_LIMIT)
        throw new Error("Das Dokument überschreitet das Limit von fünf Seiten. Nutze «Drucken / als PDF speichern».");
      return {page,height,slices:height <= a4Height ? [{from:0,to:height,inset:0}]
        : verticalSlices(page,height,a4Height,margin)};
    });
    const pdf = new jsPDF({unit:"mm", format:"a4", compress:true});
    let hasPage = false;
    for (const {page,height,slices} of jobs) {
      const canvas = await html2canvas(page, {scale:2, width, height, logging:false, backgroundColor:"#fff"});
      try {
        for (const {from,to,inset} of slices) {
          const chunk = document.createElement("canvas");
          chunk.width = canvas.width;
          chunk.height = 2*(to-from);
          chunk.getContext("2d").drawImage(canvas,0,from*2,chunk.width,chunk.height,0,0,chunk.width,chunk.height);
          if (hasPage) pdf.addPage();
          hasPage = true;
          const y = inset*297/a4Height;
          const color = getComputedStyle(page).backgroundColor.match(/\d+/g)?.slice(0,3).map(Number) ?? [255,255,255];
          pdf.setFillColor(...color);
          pdf.rect(0,0,210,297,"F");
          pdf.addImage(chunk,"PNG",0,y,210,(to-from)*297/a4Height,undefined,"FAST");
          chunk.width = chunk.height = 0;
        }
      } finally {
        canvas.width = canvas.height = 0;
      }
    }
    pdf.setProperties({title:"Bewerbungsdossier"});
    return pdf.output("blob");
  } finally {
    frame.remove();
  }
}
