import html2canvas from "html2canvas-pro";
import {jsPDF} from "jspdf";
import {addCvTextLayer} from "../../src/lib/cv-pdf-text";
import {registerCabinPdfFonts} from "../../src/lib/pdf-fonts";
// Build-time bytes from the same bundled, OFL-licensed Cabin family.
// Do not relax CSP or issue fetches containing document data.
import cabinRegular from "../../public/fonts/Cabin-Regular.ttf";
import cabinBold from "../../public/fonts/Cabin-Bold.ttf";
import cabinItalic from "../../public/fonts/Cabin-Italic.ttf";
import cabinBoldItalic from "../../public/fonts/Cabin-BoldItalic.ttf";
const cabinFonts={"Cabin-Regular.ttf":cabinRegular,"Cabin-Bold.ttf":cabinBold,
  "Cabin-Italic.ttf":cabinItalic,"Cabin-BoldItalic.ttf":cabinBoldItalic};

import {paginateModernCv,createA4MeasureFrame,settleA4Frame,CV_PAGE_LIMIT,hasExplicitCvPageBreak} from "../../standalone/paginate-modern-cv.mjs";

import {paginateModernLetter} from "../../standalone/paginate-modern-letter.mjs";

import {templateSupported} from "../../standalone/template-support.mjs";

const PAGE_LIMIT = CV_PAGE_LIMIT;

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

/** html2canvas deliberately omits outer shadows. As in Main's PDF painter,
 * turn a user-chosen zero-blur photo frame into actual coloured rings in the
 * isolated A4 export copy. Neither text layout nor stored image is touched. */
function materializePhotoFrames(page){
  const base=page.getBoundingClientRect();
  for(const frame of page.querySelectorAll("[data-explicit-photo-frame]")){
    const css=getComputedStyle(frame),rect=frame.getBoundingClientRect();
    if(css.boxShadow==="none")continue;
    const rings=css.boxShadow.split(/,(?![^(]*\))/).map(shadow=>{
      const [color,x,y,blur,spread]=shadow.trim().match(/rgba?\([^)]*\)|-?[\d.]+px/g)??[];
      return {color,x:parseFloat(x),y:parseFloat(y),blur:parseFloat(blur),spread:parseFloat(spread)};
    });
    if(rings.some(r=>!r.color||r.x!==0||r.y!==0||r.blur!==0||!Number.isFinite(r.spread)||r.spread<=0))continue;
    for(const {color,spread} of rings.reverse()){
      const el=document.createElement("div");el.dataset.pdfPhotoFrame="true";el.setAttribute("aria-hidden","true");
      Object.assign(el.style,{position:"absolute",pointerEvents:"none",boxSizing:"border-box",backgroundColor:"transparent",
        left:(rect.left-base.left-spread)+"px",top:(rect.top-base.top-spread)+"px",
        width:(rect.width+2*spread)+"px",height:(rect.height+2*spread)+"px",border:`${spread}px solid ${color}`,
        borderRadius:(parseFloat(css.borderTopLeftRadius)+spread)+"px",opacity:css.opacity,zIndex:String(Math.max(2,Number(css.zIndex)||0)+1)});
      page.append(el);
    }
    frame.style.boxShadow="none";
  }
}
/** Check actual ink against the physical sheet, independent of preview
 * zoom. Decorative shapes and cropped image internals are not text. The
 * same guard runs before the button is enabled and in the real PDF export.
 * The metric follows Main's glyph-bearing box calculation; outer artwork
 * and intended photo crops are allowed to leave their internal frame. */
function physicalOverflow(message) {const error=Error(message);error.code="physical-overflow";return error;}
function assertPrintableBounds(page) {
  const border=page.getBoundingClientRect(),tolerance=2; // CSS px at A4, ~0.53mm
  const ctx=document.createElement("canvas").getContext("2d");
  if(!ctx)throw Error("Die Textgeometrie konnte nicht vermessen werden.");
  const walker=document.createTreeWalker(page,NodeFilter.SHOW_TEXT);
  const range=document.createRange(),outside=(inner,outer)=>inner.left<outer.left-tolerance||inner.right>outer.right+tolerance||inner.top<outer.top-tolerance||inner.bottom>outer.bottom+tolerance;
  const name={cover:"Titelblatt",letter:"Motivationsschreiben",cv:"Lebenslauf"}[page.dataset.document]??"Dokument";
  for(const el of page.querySelectorAll('[data-free-element][data-free-kind="image"]')){
    const r=el.getBoundingClientRect();if(r.width&&r.height&&outside(r,border))
      throw physicalOverflow(name+": Ein freies Bild ragt über den Seitenrand. Verschiebe oder verkleinere es.");
  }
  while(walker.nextNode()){
    const n=walker.currentNode,el=n.parentElement,value=n.textContent??"";
    if(!el||!value.trim()||el.closest("button,template,style,script"))continue;
    const ancestors=[];let visible=true;
    for(let p=el;p&&p!==page;p=p.parentElement){
      const style=getComputedStyle(p);if(style.display==="none"||style.visibility==="hidden"||Number(style.opacity)===0){visible=false;break;}
      ancestors.push({p,style});
    }
    if(!visible)continue;
    const style=getComputedStyle(el);
    ctx.font=style.font||`${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    const metrics=ctx.measureText(value.trim());
    const begin=value.search(/\S/),end=value.trimEnd().length;
    range.setStart(n,begin);range.setEnd(n,end);
    for(const r of range.getClientRects()){
      if(!r.width||!r.height)continue;
      const height=metrics.fontBoundingBoxAscent+metrics.fontBoundingBoxDescent,scale=height?r.height/height:0;
      const ink={left:r.left,right:r.right,top:r.top+(metrics.fontBoundingBoxAscent-metrics.actualBoundingBoxAscent)*scale,
        bottom:r.bottom-(metrics.fontBoundingBoxDescent-metrics.actualBoundingBoxDescent)*scale};
      if(outside(ink,border))throw physicalOverflow(name+": Sichtbarer Text liegt ausserhalb der A4-Seite. Verschiebe oder verkleinere das betroffene Element.");
      // Only a genuine clipping ancestor, not an ordinary text box, owns
      // horizontal or vertical clipping. Intentional decor is not inspected.
      for(const {p,style:s} of ancestors){
        const b=p.getBoundingClientRect();
        if(/hidden|clip|scroll|auto/.test(s.overflowX)&&(ink.left<b.left-tolerance||ink.right>b.right+tolerance)||
           /hidden|clip|scroll|auto/.test(s.overflowY)&&(ink.top<b.top-tolerance||ink.bottom>b.bottom+tolerance))
          throw physicalOverflow(name+": Sichtbarer Text wird in einem Element abgeschnitten. Prüfe dessen Grösse und Position.");
      }
    }
  }
}
async function preparePdfJobs(preview,part) {
  const frame=createA4MeasureFrame();
  // Preserve document order, including Web CV continuation sheets. A single
  // document uses exactly the same painter and pagination as the full dossier.
  const children=[...preview.children];
  const allKinds=["cover","letter","cv"];
  if(part!==undefined&&!allKinds.includes(part))throw new Error("Unbekannter Dossierteil.");
  const kinds=part?[part]:allKinds;
  const groups=kinds.map(kind=>children.filter(page=>page.dataset.document===kind));
  const valid=groups.every((pages,i)=>{
    const kind=kinds[i];
    return pages.length>0&&pages.length<=(kind==="cover"?1:PAGE_LIMIT)&&
      pages.every(page=>templateSupported(kind,page.dataset.template))&&
      (pages.length===1||pages.every((page,j)=>page.dataset[kind+"Pagination"]==="ready"&&page.dataset[kind+"Page"]===String(j+1)));
  });
  if(!valid||(!part&&children.length!==groups.flat().length))
    throw new Error(part?"Dieses Dokument ist noch nicht für den Direktdownload verfügbar.":"Für den Direktdownload müssen alle drei Vorlagen unterstützt sein.");
  const pages=groups.flat().map(page=>page.cloneNode(true));
  frame.append(...pages);
  document.body.append(frame);
  try {
    const {width,a4Height}=await settleA4Frame(frame);
    // Use Chromium's own SVG rendering for the local gradient artwork.
    // The PDF screenshotter does not implement the filter/clip combination.
    for (const art of frame.querySelectorAll('img[data-cover-surface="horizon"], img[data-cover-surface="violetPulse"], img[data-cover-surface="sunrise"], img[data-cover-surface="prism"], img.prism-authored-masthead, img[data-diagonal-art]')) {
      if (!art.src.startsWith("data:image/svg+xml,") &&
          !art.src.startsWith("data:image/svg+xml;charset=utf-8,")) continue;
      await art.decode();
      const height=art.getBoundingClientRect().height;
      const canvas=document.createElement("canvas");
      canvas.width=2*width;
      canvas.height=Math.ceil(2*height);
      const ctx=canvas.getContext("2d");
      if (!ctx || !canvas.height) throw Error("Die Vorlagengrafik konnte nicht für PDF gerendert werden.");
      ctx.drawImage(art,0,0,canvas.width,canvas.height);
      art.src=canvas.toDataURL("image/png");
      canvas.width=canvas.height=0;
      await art.decode();
    }
    const margin = Math.round(width*12/210);
    const exportPages = pages.flatMap(page => page.dataset.cvContinuation &&
        page.dataset.cvPagination!=="ready" && (Math.ceil(page.getBoundingClientRect().height)>a4Height || hasExplicitCvPageBreak(page))
      ? paginateModernCv(page,a4Height,PAGE_LIMIT)
      : page.matches(".paper-letter-authored") && page.dataset.letterPagination!=="ready"
        ? paginateModernLetter(page,a4Height) : [page]);
    for(const page of exportPages)materializePhotoFrames(page);
    const jobs = exportPages.map(page=>{
      const height = Math.ceil(page.getBoundingClientRect().height);
      if(page.dataset.document==="cover"&&height>a4Height)throw physicalOverflow("Das Titelblatt passt nicht auf eine A4-Seite.");
      assertPrintableBounds(page);
      if (page.dataset.cvPage && height>a4Height)
        throw new Error("Die Web-Seiteneinteilung des Lebenslaufs passt nicht in den A4-Export.");
      if (page.matches(".paper-letter-authored") && height>a4Height)
        throw new Error("Die Web-Seiteneinteilung des Briefs passt nicht in den A4-Export.");
      if (height > a4Height*PAGE_LIMIT)
        throw new Error("Das Dokument überschreitet das Limit von fünf Seiten. Nutze «Drucken / als PDF speichern».");
      return {page,height,slices:height <= a4Height ? [{from:0,to:height,inset:0}]
        : verticalSlices(page,height,a4Height,margin)};
    });
    return {frame,jobs,width,a4Height};
  }catch(error){frame.remove();throw error;}
}

/** Measure exactly the same isolated page preparation as the real PDF.
 * This step does not generate a download, rasterize pages or mutate the draft. */
export async function inspectBrowserPdf(preview,part){
  const prepared=await preparePdfJobs(preview,part);
  try{
    const counts={cover:0,cv:0,letter:0};
    for(const job of prepared.jobs)counts[job.page.dataset.document]+=job.slices.length;
    return {counts};
  }finally{prepared.frame.remove();}
}
export async function renderBrowserPdf(preview,part,metadata){
  const {frame,jobs,width,a4Height}=await preparePdfJobs(preview,part);
  try{
    const pdf = new jsPDF({unit:"mm", format:"a4", compress:true, putOnlyUsedFonts:true});
    // Reuse Main's invisible text-layer writer, with fonts embedded at
    // build time so strict CSP and offline operation remain intact.
    await registerCabinPdfFonts(pdf,async file=>cabinFonts[file]);
    let hasPage = false;
    for (const {page,height,slices} of jobs) {
      // Small Times text retains noticeably finer detail at 288 dpi. Keep
      // the existing 192-dpi default on other pages to limit mobile memory.
      const rasterScale=page.dataset.document==="cv" && /Times New Roman/.test(getComputedStyle(page).fontFamily) ? 3 : 2;
      const canvas = await html2canvas(page, {scale:rasterScale, width, height, logging:false, backgroundColor:"#fff"});
      try {
        for (const {from,to,inset} of slices) {
          const chunk = document.createElement("canvas");
          chunk.width = canvas.width;
          chunk.height = rasterScale*(to-from);
          chunk.getContext("2d").drawImage(canvas,0,from*rasterScale,chunk.width,chunk.height,0,0,chunk.width,chunk.height);
          if (hasPage) pdf.addPage();
          hasPage = true;
          const y = inset*297/a4Height;
          const color = getComputedStyle(page).backgroundColor.match(/\d+/g)?.slice(0,3).map(Number) ?? [255,255,255];
          pdf.setFillColor(...color);
          pdf.rect(0,0,210,297,"F");
          pdf.addImage(chunk,"PNG",0,y,210,(to-from)*297/a4Height,undefined,"FAST");
          addCvTextLayer(pdf,page,{from,to,inset,pageHeight:a4Height,preserveSpaces:[...document.fonts].some(face=>face.status==="loaded"&&face.family.includes("CVCC Compatible"))});
          chunk.width = chunk.height = 0;
        }
      } finally {
        canvas.width = canvas.height = 0;
      }
    }
    pdf.setProperties(metadata??{title:"Bewerbungsdossier"});
    return pdf.output("blob");
  } finally {
    frame.remove();
  }
}
