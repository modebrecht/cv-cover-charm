import {assertDeviceWritable,readDeviceGeneration} from "./device-transfer-lock.mjs";
import {cloneSheet} from "./home-stack.mjs";
import {clampShapeAxis,shapeSizeBounds} from "./free-element-geometry.mjs";

const editors={
  cover:["titelblatt","Titelblatt"],
  cv:["lebenslauf","Lebenslauf"],
  letter:["anschreiben","Motivationsschreiben"],
};
// Keep the same physical CSS A4 width as the source and PDF. Rounding to
// 794 px can rewrap a borderline justified line because its cqw font changes.
const WIDTH=210*96/25.4,HEIGHT=297*96/25.4;

/** Framework-free editor shell. The scaled copies never participate in export or measurement. */
export function connectEditorView({preview,workArea,theme,onPart,onDownload,onImport,onCvPhotoPosition,onCvRubricGeometry,onLetterImagePosition,onFreeElementSelect,onFreeElementGeometry,onFreeElementDraw,onFreeElementInspect,onFreeElementRemove}) {
  const bar=workArea.querySelector(".editor-bar");
  const home=bar.querySelector("#editor-home");
  const toggle=bar.querySelector("#editor-form-toggle");
  const menu=bar.querySelector("#editor-menu");
  const editorDownload=bar.querySelector("#editor-download");
  const actions=workArea.querySelector("#standalone-actions");
  const viewport=workArea.querySelector(".editor-preview");
  const sheets=viewport.querySelector("#editor-sheets");
  const formScroll=workArea.querySelector("[data-editor-form-scroll]");
  const backdrop=workArea.querySelector(".editor-backdrop");
  const zoom=bar.querySelector("#editor-zoom");
  const zoomLabel=zoom.closest("label"),zoomSlot=actions.querySelector("#editor-zoom-slot");
  const zoomHome=document.createComment("zoom home");zoomLabel.after(zoomHome);
  const compactZoom=matchMedia("(max-width:767px)");
  let lastFocusedZoom=false;
  document.addEventListener("focusin",e=>{lastFocusedZoom=e.target===zoom;});
  document.addEventListener("pointerdown",e=>{if(!zoom.contains(e.target))lastFocusedZoom=false;});
  const placeZoom=()=>{
    // CSS may hide the toolbar zoom just before the resize event and blur it.
    const focused=document.activeElement===zoom||(lastFocusedZoom&&document.activeElement===document.body);
    if(compactZoom.matches){zoomSlot.hidden=false;zoomSlot.append(zoomLabel);}
    else {zoomHome.before(zoomLabel);zoomSlot.hidden=true;}
    if(focused){
      const hidden=compactZoom.matches&&!workArea.classList.contains("editor-menu-open");
      (hidden?menu:zoom).focus({preventScroll:true});
    }
  };
  placeZoom();compactZoom.addEventListener("change",placeZoom);
  const themeHome=document.createComment("theme home");
  theme.after(themeHome);
  const notice=workArea.querySelector("#editor-notice");
  const status=document.querySelector("#status-notice");
  const statusHome=document.createComment("status home");
  status.after(statusHome);
  let part=null, frame=0;
  let photoGesture=null,photoSelected=false;
  let freeDrawing=null,freeGesture=null;const freeSelected={cover:null,cv:null,letter:null};
  const selectionBar=document.createElement("div");selectionBar.className="free-selection-bar";selectionBar.hidden=true;
  const editSelection=document.createElement("button"),removeSelection=document.createElement("button"),clearSelection=document.createElement("button");
  editSelection.type=removeSelection.type=clearSelection.type="button";editSelection.textContent="Bearbeiten";editSelection.id="edit-selected-element";editSelection.setAttribute("aria-label","Element bearbeiten");
  removeSelection.id="remove-selected-element";removeSelection.className="free-selection-remove";
  removeSelection.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18M8 6V4h8v2m3 0-1 14H6L5 6m5 4v6m4-6v6"/></svg><span>Löschen</span>';
  clearSelection.textContent="×";clearSelection.setAttribute("aria-label","Element abwählen");
  selectionBar.append(editSelection,removeSelection,clearSelection);workArea.append(selectionBar);
  const selectedBox=()=>part&&freeSelected[part]?sheets.querySelector('[data-free-element="'+CSS.escape(freeSelected[part])+'"]'):null;
  const positionSelectionBar=()=>{
    if(selectionBar.hidden)return;
    const box=selectedBox();if(!box)return;
    const area=viewport.getBoundingClientRect(),r=box.getBoundingClientRect(),w=selectionBar.offsetWidth,h=selectionBar.offsetHeight;
    const left=Math.max(8,area.left+8),right=Math.min(innerWidth-8,area.right-8),top=Math.max(8,area.top+8),bottom=Math.min(innerHeight-8,area.bottom-8);
    if(right-left<w||bottom-top<h){selectionBar.style.removeProperty("left");selectionBar.style.removeProperty("top");return;}
    const x=Math.max(left,Math.min(right-w,r.left+(r.width-w)/2));
    // Keep actions next to the visible selection, never on the resize handle.
    const above=Math.min(bottom-h,r.top-h-8),below=Math.max(top,r.bottom+8);
    const y=above>=top?above:below+h<=bottom?below:bottom-h;
    selectionBar.style.left=x+"px";selectionBar.style.top=y+"px";
  };
  viewport.addEventListener("scroll",positionSelectionBar,{passive:true});
  window.addEventListener("resize",positionSelectionBar,{passive:true});
  const updateSelectionBar=()=>{
    const box=selectedBox();selectionBar.hidden=!part||!box||!!freeDrawing||(matchMedia("(max-width:767px)").matches&&toggle.getAttribute("aria-expanded")==="true");
    if(box){const stock=box.dataset.stockElement==="true",label=stock?"Ausblenden":"Löschen";removeSelection.querySelector("span").textContent=label;removeSelection.setAttribute("aria-label","Element "+label.toLowerCase());removeSelection.title=label;positionSelectionBar();}
  };
  editSelection.addEventListener("click",()=>{const id=freeSelected[part];if(id){setPanel(true);onFreeElementInspect?.(part,id);}});
  removeSelection.addEventListener("click",()=>{const box=selectedBox();if(box)onFreeElementRemove?.(part,box.dataset.freeElement);});
  clearSelection.addEventListener("click",()=>{if(part)onFreeElementSelect?.(part,null);});

  let menuOpen=false;
  const historyPanel=bar.querySelector("#editor-history");
  // Popovers and notices follow the actual responsive header height.
  const syncBarHeight=()=>{const h=bar.getBoundingClientRect().height;if(h)workArea.style.setProperty("--editor-bar-height",h+"px");};
  new ResizeObserver(syncBarHeight).observe(bar);
  const closeHistory=()=>{historyPanel.open=false;};
  const setMenu=(open)=>{
    menuOpen=open;
    if(open)closeHistory();
    else actions.querySelector("#editor-content-confirm").hidden=true;
    workArea.classList.toggle("editor-menu-open",open);
    menu.setAttribute("aria-expanded",String(open));
    menu.title=open?"Menü schliessen":"Menü öffnen";
  };
  const setChanged=(node,key,value)=>{if(node.style.getPropertyValue(key)!==value)node.style.setProperty(key,value)};
  const scale=()=>{
    if (!part) return;
    const style=getComputedStyle(viewport);
    const usableWidth=viewport.clientWidth-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight);
    const usableHeight=viewport.clientHeight-parseFloat(style.paddingTop)-parseFloat(style.paddingBottom);
    if (usableWidth<=0||usableHeight<=0) return;
    const automatic=Math.max(.01,Math.floor(100*Math.min(usableWidth/WIDTH,usableHeight/HEIGHT))/100);
    const label=`Auto · ${Math.round(100*automatic)} %`;
    if(zoom.options[0].textContent!==label)zoom.options[0].textContent=label;
    const factor=zoom.value==="auto"?automatic:Number(zoom.value);
    setChanged(viewport,"--editor-scale",String(factor));
    setChanged(viewport,"--editor-page-width",`${WIDTH*factor}px`);
  };
  const sync=()=>{
    frame=0;
    if (!part||photoGesture||freeGesture||rubricGesture||freeDrawing?.pointer!=null) return;
    // A new authored CV begins as one unpaginated source. Retain the old
    // visible sheets until the actual async pagination is ready so preserving
    // scrollTop does not clamp page two to zero during a rubric move.
    if(part==="cv"&&sheets.children.length&&preview.querySelector('[data-document="cv"][data-cv-pagination="pending"]'))return;
    const previousTop=viewport.scrollTop,previousLeft=viewport.scrollLeft;
    const photoFocus=document.activeElement?.closest("[data-cv-photo-interactive]"),restorePhotoFocus=sheets.contains(photoFocus),photoResizeFocus=!!document.activeElement?.closest(".photo-resize-handle");
    const rubricFocus=document.activeElement?.closest("[data-cv-free-section]"),rubricFocusId=sheets.contains(rubricFocus)?rubricFocus?.dataset.cvFreeSection:null,rubricResizeFocus=!!document.activeElement?.closest(".free-rubric-resize");
    const focused=document.activeElement?.closest("[data-free-element]"),focusId=sheets.contains(focused)?focused?.dataset.freeElement:null,resizeFocus=!!document.activeElement?.closest(".free-element-resize");

    const copies=[...preview.children].filter(node=>node.dataset.document===part).map((source,pageIndex)=>{
      const wrapper=document.createElement("div");
      wrapper.className="editor-scaled-page";
      const area=document.createElement("div");
      area.className="editor-a4-source";
      const copy=cloneSheet(source);
      if(part==="cv"&&onCvPhotoPosition)for(const photo of copy.querySelectorAll(".cv-authored-photo")){
        photo.dataset.cvPhotoInteractive="true";photo.toggleAttribute("data-photo-selected",photoSelected);
        photo.tabIndex=0;photo.setAttribute("role","button");photo.setAttribute("aria-label","Foto verschieben");
        // Keep the image itself clipped, but allow the resize handle to sit
        // outside a circular outline. This wrapper lives only in the clone.
        const clip=document.createElement("div");clip.className="photo-editor-clip";
        clip.append(...photo.childNodes);photo.append(clip);photo.style.overflow="visible";
        const handle=document.createElement("button");handle.type="button";handle.className="photo-resize-handle";handle.setAttribute("aria-label","Fotobreite ändern");photo.append(handle);
      }
      if(part==="cv"&&onCvRubricGeometry)for(const box of copy.querySelectorAll("[data-cv-free-section]")){
        box.tabIndex=0;box.setAttribute("role","button");box.setAttribute("aria-label",(box.dataset.cvSectionLabel??"Rubrik")+" verschieben");
        const handle=document.createElement("button");handle.type="button";handle.className="free-rubric-resize";handle.setAttribute("aria-label","Rubrikgrösse ändern");box.append(handle);
      }
      if(part==="letter"&&onLetterImagePosition)for(const img of copy.querySelectorAll("img[data-letter-flow-image]")){
        const box=document.createElement("div");box.className="letter-image-editor-box";box.dataset.letterImageEditor=img.dataset.letterFlowImage;box.dataset.placement=img.dataset.letterImagePlacement;
        box.style.cssText=img.style.cssText;if(box.dataset.placement!=="free")box.style.position="relative";
        box.tabIndex=0;box.setAttribute("role","button");box.setAttribute("aria-label","Bild verschieben");
        img.replaceWith(box);img.removeAttribute("style");img.draggable=false;
        const handle=document.createElement("button");handle.type="button";handle.className="letter-image-resize";handle.setAttribute("aria-label","Bildbreite ändern");box.append(img,handle);
      }
      if(part==="cover"&&onFreeElementSelect)for(const box of copy.querySelectorAll("[data-cover-block]:not([data-free-element])")){
        box.dataset.freeElement=box.dataset.coverBlock;box.dataset.freeKind=box.dataset.coverKind==="photo"?"image":box.dataset.coverKind;box.dataset.freeShape=box.dataset.coverShape;box.dataset.freeRatioLocked=box.dataset.coverRatioLocked;box.dataset.stockElement="true";
      }
      if(onFreeElementSelect)for(const box of copy.querySelectorAll("[data-free-element]")){
        box.classList.add("free-preview-element");box.tabIndex=0;box.setAttribute("role","button");box.setAttribute("aria-label",box.dataset.stockElement?"Vorlagenelement verschieben":"Eigenes Element verschieben");
        if(box.dataset.freeKind==="image"){
          const clip=document.createElement("div");clip.className="free-preview-clip";
          // The renderer centres initials when a portrait is not supplied.
          // Preserve that alignment inside the editor-only crop wrapper.
          if(box.style.display==="grid"){clip.style.display="grid";clip.style.placeItems=box.style.placeItems||"center";}
          clip.append(...box.childNodes);box.append(clip);box.style.overflow="visible";
        }
        if(box.dataset.freeElement===freeSelected[part]){box.dataset.freeSelected="true";
          const handle=document.createElement("button");handle.type="button";handle.className="free-element-resize";handle.setAttribute("aria-label","Element skalieren");box.append(handle);}
      }
      if(freeDrawing?.scope===part){
        const ns="http://www.w3.org/2000/svg",overlay=document.createElementNS(ns,"svg");overlay.setAttribute("viewBox","0 0 210 297");overlay.classList.add("free-drawing-overlay");overlay.setAttribute("aria-label","Freihand zeichnen");copy.append(overlay);
      }
      area.append(copy);
      wrapper.append(area);
      const rect=source.getBoundingClientRect();
      const width=rect.width;
      // Only an actual decorative bleed may extend scrollHeight; do not
      // mask ordinary overflowing content from legacy/long documents.
      const shapeBottom=Math.max(0,...[...source.querySelectorAll('[data-cover-kind="shape"],[data-free-kind="shape"]')].map(el=>el.getBoundingClientRect().bottom-rect.top));
      const height=shapeBottom>rect.height+.5&&shapeBottom>=source.scrollHeight-1?rect.height:Math.max(rect.height,source.scrollHeight);
      wrapper.style.setProperty("--editor-paper-height",`${width>0?Math.max(HEIGHT,height*WIDTH/width):HEIGHT}px`);
      return wrapper;
    });
    sheets.replaceChildren(...copies);
    scale();
    for(const box of sheets.querySelectorAll("[data-free-selected]"))placeFreeHandle(box);
    viewport.scrollTop=previousTop;viewport.scrollLeft=previousLeft;
    if(restorePhotoFocus){const next=sheets.querySelector("[data-cv-photo-interactive]");(photoResizeFocus?next?.querySelector(".photo-resize-handle")??next:next)?.focus({preventScroll:true});}
    if(rubricFocusId){const next=sheets.querySelector('[data-cv-free-section="'+CSS.escape(rubricFocusId)+'"]');(rubricResizeFocus?next?.querySelector(".free-rubric-resize")??next:next)?.focus({preventScroll:true});}
    if(focusId){const next=sheets.querySelector('[data-free-element="'+CSS.escape(focusId)+'"]');(resizeFocus?next?.querySelector(".free-element-resize")??next:next)?.focus({preventScroll:true});}
    updateSelectionBar();
  };
  const changes=new MutationObserver(()=>{
    if (part&&!frame) frame=requestAnimationFrame(sync);
  });
  changes.observe(preview,{childList:true,subtree:true,attributes:true});
  let sizingFrame=0;
  const scheduleSizing=()=>{if(!sizingFrame)sizingFrame=requestAnimationFrame(()=>{
    sizingFrame=0;
    if(formScroll.offsetWidth){const gutter=Math.max(0,(formScroll.offsetWidth-formScroll.clientWidth)/2);setChanged(formScroll,"--editor-form-gutter",gutter+"px");}
    scale();
  });};
  const sizingObserver=new ResizeObserver(scheduleSizing);
  sizingObserver.observe(viewport);sizingObserver.observe(formScroll);
  zoom.addEventListener("change",scale);
  // The visible editor owns interaction; the offscreen measured A4 source is
  // never edited or decorated by gestures. Commit only once on pointer release.
  function physicalPhoto(photo){
    const page=photo.closest('[data-document="cv"]'),b=page.getBoundingClientRect(),r=photo.getBoundingClientRect(),k=210/b.width;
    return {x:(r.x-b.x)*k,y:(r.y-b.y)*k,width:r.width*k,ratio:r.height/r.width,k,page:Number(page.dataset.cvPage??1)};
  }
  sheets.addEventListener("pointerdown",e=>{
    const photo=e.target.closest("[data-cv-photo-interactive]");
    if(!photo||part!=="cv"||!onCvPhotoPosition||e.button!==0){
      if(part==="cv"&&!photo){photoSelected=false;sheets.querySelectorAll("[data-photo-selected]").forEach(el=>el.removeAttribute("data-photo-selected"));}
      return;
    }
    e.preventDefault();e.stopPropagation();photoSelected=true;photo.setAttribute("data-photo-selected","");photo.focus({preventScroll:true});
    const start=physicalPhoto(photo),resize=!!e.target.closest(".photo-resize-handle");
    photoGesture={photo,start,resize,id:e.pointerId,clientX:e.clientX,clientY:e.clientY,next:null};
    photo.setPointerCapture?.(e.pointerId);
  });
  sheets.addEventListener("pointermove",e=>{
    const g=photoGesture;if(!g||g.id!==e.pointerId)return;
    if(!g.next&&Math.hypot(e.clientX-g.clientX,e.clientY-g.clientY)<2)return;
    const dx=(e.clientX-g.clientX)*g.start.k,dy=(e.clientY-g.clientY)*g.start.k;
    const width=g.resize?Math.max(15,Math.min(90,210-g.start.x,(297-g.start.y)/g.start.ratio,g.start.width+dx)):g.start.width;
    const x=Math.max(0,Math.min(210-width,g.start.x+(g.resize?0:dx))),y=Math.max(0,Math.min(297-width*g.start.ratio,g.start.y+(g.resize?0:dy)));
    g.next={x,y,width,page:g.start.page};
    // Translate the editor copy without changing the authored A4 flow.
    // The default template pose remains untouched until the actual gesture ends.
    Object.assign(g.photo.style,{transform:`translate(${(x-g.start.x)*100/210}cqw,${(y-g.start.y)*100/210}cqw)`,width:width*100/210+"cqw",height:width*g.start.ratio*100/210+"cqw",zIndex:6});
  });
  sheets.addEventListener("pointerup",e=>{
    const g=photoGesture;if(!g||g.id!==e.pointerId)return;photoGesture=null;
    if(g.next)onCvPhotoPosition(g.next);
    else if(frame===0)frame=requestAnimationFrame(sync);
  });
  sheets.addEventListener("pointercancel",e=>{if(photoGesture?.id===e.pointerId){photoGesture=null;sync();}});
  sheets.addEventListener("keydown",e=>{
    const photo=e.target.closest("[data-cv-photo-interactive]");if(!photo||part!=="cv"||!onCvPhotoPosition)return;
    const step=e.shiftKey?.5:2,deltas={ArrowLeft:[-step,0],ArrowRight:[step,0],ArrowUp:[0,-step],ArrowDown:[0,step]},d=deltas[e.key];if(!d)return;
    e.preventDefault();const box=physicalPhoto(photo);photoSelected=true;
    if(e.target.closest(".photo-resize-handle"))onCvPhotoPosition({x:box.x,y:box.y,width:box.width+(d[0]||d[1]),page:box.page});
    else onCvPhotoPosition({x:box.x+d[0],y:box.y+d[1],width:box.width,page:box.page});
  });
  let rubricGesture=null;
  const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
  const round=v=>Math.round(v*100)/100;
  const rubricPatch=(start,dx,dy,resize)=>resize?{widthMm:round(clamp(start.widthMm+dx,20,start.pageRight-start.x)),heightMm:round(clamp(start.heightMm+dy,10,start.pageBottom-start.y))}:{x:round(clamp(start.x+dx,start.minX,start.maxX)),y:round(clamp(start.y+dy,start.minY,start.maxY))};
  sheets.addEventListener("pointerdown",e=>{
    const el=e.target.closest("[data-cv-free-section]");if(e.target.closest("[data-cv-photo-interactive],[data-cv-photo-continuation]")||!el||!onCvRubricGeometry||e.button!==0||part!=="cv"||!el.dataset.cvFreeBox)return;
    e.preventDefault();e.stopPropagation();el.focus({preventScroll:true});
    const start=JSON.parse(el.dataset.cvFreeBox),k=210/el.closest('[data-document="cv"]').getBoundingClientRect().width;
    rubricGesture={el,start,k,resize:!!e.target.closest(".free-rubric-resize"),id:e.pointerId,x:e.clientX,y:e.clientY};el.setPointerCapture?.(e.pointerId);
  });
  sheets.addEventListener("pointermove",e=>{
    const g=rubricGesture;if(!g||g.id!==e.pointerId)return;
    g.patch=rubricPatch(g.start,(e.clientX-g.x)*g.k,(e.clientY-g.y)*g.k,g.resize);
    for(const [key,v] of Object.entries(g.patch))g.el.style[{x:"left",y:"top",widthMm:"width",heightMm:"minHeight"}[key]]=v*100/210+"cqw";
  });
  sheets.addEventListener("pointerup",e=>{const g=rubricGesture;if(!g||g.id!==e.pointerId)return;rubricGesture=null;if(g.patch)onCvRubricGeometry(g.el.dataset.cvFreeSection,g.patch);});
  sheets.addEventListener("pointercancel",e=>{if(rubricGesture?.id===e.pointerId){rubricGesture=null;sync();}});
  sheets.addEventListener("keydown",e=>{
    const el=e.target.closest("[data-cv-free-section]");if(e.target.closest("[data-cv-photo-interactive],[data-cv-photo-continuation]")||!el?.dataset.cvFreeBox||!onCvRubricGeometry)return;
    const n=e.shiftKey?.5:2,d={ArrowLeft:[-n,0],ArrowRight:[n,0],ArrowUp:[0,-n],ArrowDown:[0,n]}[e.key];if(!d)return;
    e.preventDefault();onCvRubricGeometry(el.dataset.cvFreeSection,rubricPatch(JSON.parse(el.dataset.cvFreeBox),d[0],d[1],!!e.target.closest(".free-rubric-resize")));
  });
  function letterPhysical(box){
    const page=box.closest('[data-document="letter"]'),region=box.closest('[data-letter-region="text"]'),p=page.getBoundingClientRect(),r=region.getBoundingClientRect(),b=box.getBoundingClientRect(),k=210/p.width;
    return {x:(b.x-r.x)*k,y:(b.y-r.y)*k,width:b.width*k,contentWidth:r.width*k,k,placement:box.dataset.placement};
  }
  let letterGesture=null;
  sheets.addEventListener("pointerdown",e=>{
    const box=e.target.closest("[data-letter-image-editor]");if(!box||part!=="letter"||!onLetterImagePosition||e.button!==0)return;
    e.preventDefault();e.stopPropagation();box.focus({preventScroll:true});
    const start=letterPhysical(box);
    letterGesture={box,start,resize:!!e.target.closest(".letter-image-resize"),pointer:e.pointerId,x:e.clientX,y:e.clientY,patch:null};
    box.setPointerCapture?.(e.pointerId);
  });
  sheets.addEventListener("pointermove",e=>{
    const g=letterGesture;if(!g||g.pointer!==e.pointerId)return;
    const dx=(e.clientX-g.x)*g.start.k,dy=(e.clientY-g.y)*g.start.k,s=g.start;
    if(g.resize){
      const max=Math.min(78,s.placement==="free"?s.contentWidth-s.x:s.contentWidth-12);
      const w=Math.max(16,Math.min(max,s.width+(s.placement==="right"?-dx:dx)));
      g.patch={widthMm:w};g.box.style.width=w*100/210+"cqw";
    }else{
      const x=Math.max(0,Math.min(s.contentWidth-s.width,s.x+dx)),y=Math.max(0,Math.min(150,s.y+dy));
      g.patch={placement:"free",xMm:x,topMm:y};
      Object.assign(g.box.style,{position:"absolute",float:"none",margin:"0",left:x*100/210+"cqw",top:y*100/210+"cqw"});
    }
  });
  sheets.addEventListener("pointerup",e=>{
    const g=letterGesture;if(!g||g.pointer!==e.pointerId)return;letterGesture=null;
    if(g.patch)onLetterImagePosition(g.box.dataset.letterImageEditor,g.patch);else sync();
  });
  sheets.addEventListener("pointercancel",e=>{if(letterGesture?.pointer===e.pointerId){letterGesture=null;sync();}});
  sheets.addEventListener("keydown",e=>{
    const box=e.target.closest("[data-letter-image-editor]");if(!box||part!=="letter"||!onLetterImagePosition)return;
    const step=e.shiftKey?.5:2,deltas={ArrowLeft:[-step,0],ArrowRight:[step,0],ArrowUp:[0,-step],ArrowDown:[0,step]},d=deltas[e.key];if(!d)return;
    e.preventDefault();const b=letterPhysical(box);
    const patch=e.target.closest(".letter-image-resize")?{widthMm:b.width+(d[0]||d[1])}:{placement:"free",xMm:b.x+d[0],topMm:b.y+d[1]};
    onLetterImagePosition(box.dataset.letterImageEditor,patch);
  });
  function pagePoint(page,x,y){
    const rect=page.getBoundingClientRect(),k=210/rect.width;
    return {x:Math.max(0,Math.min(210,(x-rect.x)*k)),y:Math.max(0,Math.min(297,(y-rect.y)*k)),k};
  }
  function freePhysical(box){
    const page=box.closest("[data-document]"),b=page.getBoundingClientRect(),r=box.getBoundingClientRect(),k=210/b.width;
    return {x:(r.x-b.x)*k,y:(r.y-b.y)*k,w:r.width*k,h:r.height*k,k};
  }
  function placeFreeHandle(box){
    if(box.dataset.freeKind!=="shape")return;
    const handle=box.querySelector(":scope > .free-element-resize"),r=freePhysical(box);
    if(!handle||!Number.isFinite(r.k)||!r.k)return;
    const mm=n=>n*100/210+"cqw";
    // The grip is at the visible corner, even when its true corner is off-page.
    handle.style.right="max(-4px, calc("+mm(r.x+r.w-210)+" + 8px))";
    handle.style.bottom="max(-4px, calc("+mm(r.y+r.h-297)+" + 8px))";
  }
  function selectFreeElement(scope,id){
    freeSelected[scope]=id;updateSelectionBar();
    // A selection never re-renders the active pointer target mid-gesture.
    for(const box of sheets.querySelectorAll("[data-free-element]")){
      const on=box.dataset.freeElement===id&&scope===part;box.toggleAttribute("data-free-selected",on);
      const old=box.querySelector(":scope > .free-element-resize");
      if(on&&!old){const handle=document.createElement("button");handle.type="button";handle.className="free-element-resize";handle.setAttribute("aria-label","Element skalieren");box.append(handle);}else if(!on)old?.remove();
      if(on)placeFreeHandle(box);
    }
  }
  function beginFreeDrawing(scope){
    if(part!==scope)return;freeDrawing={scope,points:[],pointer:null};selectFreeElement(scope,null);if(toggle.getAttribute("aria-expanded")==="true"&&matchMedia("(max-width:767px)").matches)setPanel(false);sync();
  }
  function cancelFreeDrawing(){if(freeDrawing){freeDrawing=null;sync();}}
  workArea.addEventListener("keydown",e=>{if(e.key==="Escape"&&freeDrawing){e.preventDefault();cancelFreeDrawing();}});
  sheets.addEventListener("pointerdown",e=>{
    const overlay=e.target.closest(".free-drawing-overlay");
    if(overlay&&freeDrawing&&e.button===0){
      e.preventDefault();e.stopPropagation();const page=overlay.closest("[data-document]");
      const p=pagePoint(page,e.clientX,e.clientY);freeDrawing.points=[{x:p.x,y:p.y}];freeDrawing.pointer=e.pointerId;freeDrawing.page=page;freeDrawing.overlay=overlay;
      const ns="http://www.w3.org/2000/svg",path=document.createElementNS(ns,"path");path.setAttribute("fill","none");path.setAttribute("stroke","#2563eb");path.setAttribute("stroke-width",".8");path.setAttribute("stroke-linecap","round");overlay.append(path);freeDrawing.path=path;overlay.setPointerCapture?.(e.pointerId);return;
    }
    const box=e.target.closest("[data-free-element]");if(!box||e.button!==0||!onFreeElementSelect){
      if(onFreeElementSelect&&freeSelected[part]&&e.target.closest(".paper")&&!e.target.closest("[data-cv-photo-interactive],[data-letter-image-editor]"))onFreeElementSelect(part,null);
      return;
    }
    e.preventDefault();e.stopPropagation();onFreeElementSelect(part,box.dataset.freeElement);box.focus({preventScroll:true});
    const start=freePhysical(box);freeGesture={scope:part,id:box.dataset.freeElement,box,start,pointer:e.pointerId,resize:!!e.target.closest(".free-element-resize"),cx:e.clientX,cy:e.clientY,patch:null};
    box.setPointerCapture?.(e.pointerId);
  });
  sheets.addEventListener("pointermove",e=>{
    const draw=freeDrawing;if(draw?.pointer===e.pointerId){
      const p=pagePoint(draw.page,e.clientX,e.clientY),last=draw.points.at(-1);
      if(Math.hypot(p.x-last.x,p.y-last.y)>.35&&draw.points.length<500){draw.points.push({x:p.x,y:p.y});draw.path.setAttribute("d",draw.points.map((q,i)=>(i?"L":"M")+q.x+" "+q.y).join(" "));}
      return;
    }
    const g=freeGesture;if(!g||g.pointer!==e.pointerId)return;
    const s=g.start,dx=(e.clientX-g.cx)*s.k,dy=(e.clientY-g.cy)*s.k;
    const mm=n=>n*100/210+"cqw";
    if(g.resize){
      const kind=g.box.dataset.freeKind,shape=g.box.dataset.freeShape,locked=g.box.dataset.freeRatioLocked==="true";
      const isShape=kind==="shape";
      const maxW=isShape?shapeSizeBounds(s.h/s.w,locked,shape).maxWidth:locked&&shape!=="line"?Math.min(210-s.x,(297-s.y)*s.w/s.h):210-s.x;
      const w=Math.max(kind==="text"?10:1,Math.min(maxW,s.w+dx));
      let h=shape==="line"?s.h:locked?w*s.h/s.w:Math.max(1,s.h+dy);
      if(!isShape&&s.y+h>297){h=297-s.y;}
      if(isShape&&shape!=="line")h=Math.min(297,Math.max(w*.05,Math.min(w*10,h)));
      g.patch={w,...(kind==="text"?{h}:shape==="line"?{}:{ratio:h/w})};
      g.box.style.width=mm(w);if(kind==="text")g.box.style.minHeight=mm(h);else g.box.style.height=mm(h);
      if(isShape){
        const x=clampShapeAxis(s.x,w,210,shape),y=clampShapeAxis(s.y,h,297,shape);
        if(Math.abs(x-s.x)>.05)g.patch.x=x;if(Math.abs(y-s.y)>.05)g.patch.y=y;
        Object.assign(g.box.style,{left:mm(x),top:mm(y)});placeFreeHandle(g.box);
      }
    }else{
      const shape=g.box.dataset.freeShape,allow=g.box.dataset.freeKind==="shape";
      const x=allow?clampShapeAxis(s.x+dx,s.w,210,shape):Math.max(0,Math.min(210-s.w,s.x+dx)),y=allow?clampShapeAxis(s.y+dy,s.h,297,shape):Math.max(0,Math.min(297-s.h,s.y+dy));
      g.patch={x,y,follows:null,above:null,anchorBottom:false};
      Object.assign(g.box.style,{left:mm(x),top:mm(y)});placeFreeHandle(g.box);
    }
  });
  sheets.addEventListener("pointerup",e=>{
    const draw=freeDrawing;if(draw?.pointer===e.pointerId){const points=draw.points,page=Number(draw.page.dataset[part+"Page"]??1);freeDrawing=null;sync();if(points.length>=2)onFreeElementDraw?.(part,points,page);return;}
    const g=freeGesture;if(!g||g.pointer!==e.pointerId)return;freeGesture=null;if(g.patch)onFreeElementGeometry?.(g.scope,g.id,g.patch);else sync();
  });
  sheets.addEventListener("pointercancel",e=>{if(freeDrawing?.pointer===e.pointerId)cancelFreeDrawing();if(freeGesture?.pointer===e.pointerId){freeGesture=null;sync();}});
  sheets.addEventListener("keydown",e=>{
    const box=e.target.closest("[data-free-element]");if(e.key==="Escape"){if(freeDrawing)cancelFreeDrawing();else if(box)onFreeElementSelect?.(part,null);return;}
    if(!box)return;
    if((e.key==="Delete"||e.key==="Backspace")&&freeSelected[part]===box.dataset.freeElement){e.preventDefault();onFreeElementRemove?.(part,box.dataset.freeElement);return;}
    if(e.key==="Enter"||e.key===" "){e.preventDefault();onFreeElementSelect?.(part,box.dataset.freeElement);if(e.key==="Enter"){setPanel(true);onFreeElementInspect?.(part,box.dataset.freeElement);}return;}
    const n=e.shiftKey?.5:2,d={ArrowLeft:[-n,0],ArrowRight:[n,0],ArrowUp:[0,-n],ArrowDown:[0,n]}[e.key];if(!d)return;
    e.preventDefault();const r=freePhysical(box);
    if(e.target.closest(".free-element-resize")){
      const locked=box.dataset.freeRatioLocked==="true",shape=box.dataset.freeShape;
      const width=box.dataset.freeKind==="shape"?shapeSizeBounds(r.h/r.w,locked,shape).maxWidth:210-r.x;
      const w=Math.max(1,Math.min(width,r.w+(d[0]||d[1])));onFreeElementGeometry?.(part,box.dataset.freeElement,{w,...(locked?{}:{ratio:r.h/w})});
    }else onFreeElementGeometry?.(part,box.dataset.freeElement,{x:r.x+d[0],y:r.y+d[1],follows:null,above:null,anchorBottom:false});
  });
  function setPanel(open) {
    toggle.setAttribute("aria-expanded",String(open));
    toggle.title=open?"Formular ausblenden":"Formular anzeigen";
    toggle.setAttribute("aria-label",toggle.title);
    workArea.classList.toggle("editor-panel-closed",!open);
    if(!open)stopResize();
    formScroll.inert=!open;
    viewport.inert=open&&matchMedia("(max-width:767px)").matches;
    updateSelectionBar();requestAnimationFrame(scale);
  }
  const mobile=matchMedia("(max-width:767px)");
  // Same bounds, persistence key, reset and keyboard increments as Main.
  // A desktop resize never modifies the project, page or form scroll.
  const panel=workArea.querySelector("#editor-panel"),resizeHandle=panel.querySelector("[data-editor-panel-resize-handle]");
  const DEVICE_KEY="cvcc-standalone:v1:"+new URL("./",location.href).pathname,WIDTH_KEY=DEVICE_KEY+":editor-panel-width",LEGACY_WIDTH_KEY="bewerbungsdossier:editor-panel-width",DEVICE_GENERATION=readDeviceGeneration(DEVICE_KEY),MIN_PANEL=220,MAX_PANEL=1100,PREVIEW_MIN=220;
  const maxWidth=()=>Math.max(MIN_PANEL,Math.min(MAX_PANEL,window.innerWidth-PREVIEW_MIN));
  const clampWidth=n=>Math.round(Math.min(maxWidth(),Math.max(MIN_PANEL,n)));
  let customWidth=null,resizeDrag=null;
  try{const value=Number(localStorage.getItem(WIDTH_KEY)??localStorage.getItem(LEGACY_WIDTH_KEY));if(Number.isFinite(value)&&value>=MIN_PANEL)customWidth=Math.min(MAX_PANEL,value);}catch{}
  const writeWidth=()=>{try{assertDeviceWritable(DEVICE_KEY,DEVICE_GENERATION);if(customWidth===null)localStorage.setItem(WIDTH_KEY,"");else localStorage.setItem(WIDTH_KEY,String(customWidth));}catch{}};
  function syncPanelWidth(){
    if(customWidth!==null&&!mobile.matches)panel.style.setProperty("--editor-panel-width",clampWidth(customWidth)+"px");
    else panel.style.removeProperty("--editor-panel-width");
    const current=Math.round(panel.getBoundingClientRect().width)||380;
    resizeHandle.setAttribute("aria-valuemax",String(maxWidth()));
    resizeHandle.setAttribute("aria-valuenow",String(clampWidth(current)));
    resizeHandle.setAttribute("aria-valuetext","Formularbreite "+clampWidth(current)+" Pixel");
    requestAnimationFrame(scale);
  }
  function applyPanelWidth(n,persist=false){customWidth=clampWidth(n);syncPanelWidth();if(persist)writeWidth();}
  function stopResize(persist=true){if(!resizeDrag)return;const drag=resizeDrag;resizeDrag=null;delete workArea.dataset.panelResizing;resizeHandle.dataset.resizing="false";
    if(resizeHandle.hasPointerCapture(drag.id))resizeHandle.releasePointerCapture(drag.id);
    if(persist)writeWidth();
  }
  const resetPanelWidth=()=>{stopResize(false);customWidth=null;writeWidth();syncPanelWidth();};
  resizeHandle.addEventListener("pointerdown",e=>{
    if(mobile.matches||!e.isPrimary||e.button!==0)return;
    resizeDrag={id:e.pointerId,x:e.clientX,width:panel.getBoundingClientRect().width};resizeHandle.setPointerCapture(e.pointerId);
    resizeHandle.focus({preventScroll:true});resizeHandle.dataset.resizing="true";workArea.dataset.panelResizing="true";e.preventDefault();
  });
  resizeHandle.addEventListener("pointermove",e=>{if(resizeDrag?.id===e.pointerId)applyPanelWidth(resizeDrag.width+e.clientX-resizeDrag.x);});
  resizeHandle.addEventListener("pointerup",e=>{if(resizeDrag?.id===e.pointerId)stopResize();});
  resizeHandle.addEventListener("pointercancel",()=>stopResize());resizeHandle.addEventListener("lostpointercapture",()=>stopResize());
  resizeHandle.addEventListener("dblclick",resetPanelWidth);
  resizeHandle.addEventListener("keydown",e=>{
    if(mobile.matches)return;
    if(e.key==="Home"){e.preventDefault();resetPanelWidth();return;}
    if(!["ArrowRight","ArrowLeft"].includes(e.key))return;
    e.preventDefault();applyPanelWidth(panel.getBoundingClientRect().width+(e.key==="ArrowRight"?1:-1)*(e.shiftKey?50:20),true);
  });
  window.addEventListener("resize",syncPanelWidth);
  mobile.addEventListener("change",()=>{if(mobile.matches&&document.activeElement===resizeHandle)toggle.focus({preventScroll:true});stopResize();syncPanelWidth();setPanel(toggle.getAttribute("aria-expanded")==="true");});
  syncPanelWidth();
  toggle.addEventListener("click",()=>setPanel(toggle.getAttribute("aria-expanded")!=="true"));
  backdrop.addEventListener("click",()=>{setPanel(false);toggle.focus({preventScroll:true})});
  menu.addEventListener("click",event=>{
    setMenu(!menuOpen);
    if(menuOpen&&event.detail===0)actions.querySelector("[data-editor-open]:not(:disabled)")?.focus({preventScroll:true});
  });
  historyPanel.addEventListener("toggle",()=>{if(historyPanel.open)setMenu(false);});
  document.addEventListener("pointerdown",e=>{
    if (menuOpen&&!actions.contains(e.target)&&!menu.contains(e.target)) setMenu(false);
    if(historyPanel.open&&!historyPanel.contains(e.target))closeHistory();
  });
  document.addEventListener("focusin",e=>{
    if(menuOpen&&!actions.contains(e.target)&&!menu.contains(e.target))setMenu(false);
    if(historyPanel.open&&!historyPanel.contains(e.target))closeHistory();
  });
  document.addEventListener("keydown",e=>{
    if (e.key==="Escape"&&menuOpen) {setMenu(false);menu.focus({preventScroll:true})}
    if(e.key==="Escape"&&historyPanel.open){closeHistory();historyPanel.querySelector("summary").focus({preventScroll:true});}
  });
  editorDownload.addEventListener("click",()=>{setMenu(false);onDownload(editorDownload)});
  actions.querySelector("#editor-library").addEventListener("click",()=>setMenu(false));
  actions.querySelector("#editor-import").addEventListener("click",()=>{setMenu(false);menu.focus({preventScroll:true});onImport()});
  actions.querySelector("#new").addEventListener("click",()=>{setMenu(false);menu.focus({preventScroll:true});});
  actions.querySelector("#editor-menu-reset").addEventListener("click",()=>{setMenu(false);menu.focus({preventScroll:true});});
  actions.querySelectorAll("[data-cv-fit]").forEach(button=>button.addEventListener("click",()=>{setMenu(false);menu.focus({preventScroll:true});}));
  actions.querySelector("#print").addEventListener("click",()=>{setMenu(false);menu.focus({preventScroll:true});});
  for (const button of actions.querySelectorAll("[data-editor-open]"))
    button.addEventListener("click",async()=>{
      await onPart(button.dataset.editorOpen);
      if(part===button.dataset.editorOpen)bar.querySelector("#editor-title").focus({preventScroll:true});
    });
  function apply(next) {
    if (next&&!editors[next]) return;
    closeHistory();
    if(next===part){setMenu(false);return;}
    part=next;
    actions.querySelector("#cv-page-fit-control").hidden=part!=="cv";
    setMenu(false);
    bar.hidden=viewport.hidden=backdrop.hidden=notice.hidden=!part;
    if (!part) {
      delete document.body.dataset.editorActive;
      delete workArea.dataset.editorPart;
      formScroll.inert=viewport.inert=false;
      themeHome.before(theme);
      statusHome.before(status);
      sheets.replaceChildren();updateSelectionBar();
      return;
    }
    document.body.dataset.editorActive="";
    workArea.dataset.editorPart=part;
    preview.setAttribute("aria-hidden","true");
    bar.querySelector("#editor-theme-slot").append(theme);
    notice.append(status);
    const [,title]=editors[part];
    const heading=bar.querySelector("#editor-title");
    heading.textContent=title;heading.title=title;
    actions.querySelector("#editor-clear").title=title+" leeren";
    syncBarHeight();
    for (const button of actions.querySelectorAll("[data-editor-open]"))
      button.setAttribute("aria-current",button.dataset.editorOpen===part?"page":"false");
    viewport.scrollTop=formScroll.scrollTop=0;
    setPanel(true);
    syncPanelWidth();
    sync();
  }
  function show(next) {
    if(freeDrawing?.scope!==next)freeDrawing=null;freeGesture=null;
    const hash=next?"#"+editors[next][0]:"";
    if (location.hash!==hash) {
      const method=next&&part?"replaceState":"pushState";
      history[method](null,"",hash||location.pathname+location.search);
    }
    apply(next);
  }
  function matchHash() {
    return Object.keys(editors).find(key=>"#"+editors[key][0]===location.hash)??null;
  }
  home.addEventListener("click",()=>{
    const previous=part;
    show(null);
    window.scrollTo(0,0);
    document.querySelector(`[data-open-part="${previous}"]`)?.focus({preventScroll:true});
  });
  window.addEventListener("popstate",()=>{const target=matchHash(); if (target) onPart(target); else apply(null);});
  return {show,matchHash,selectFreeElement,beginFreeDrawing,resetPosition(){freeDrawing=null;freeGesture=null;for(const key of ["cover","cv","letter"])freeSelected[key]=null;setPanel(true);viewport.scrollTop=formScroll.scrollTop=0;},openPanel:()=>setPanel(true),setDownloadEnabled(enabled){editorDownload.disabled=!enabled}};
}
