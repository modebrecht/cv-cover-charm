import {cloneSheet} from "./home-stack.mjs";

const editors={
  cover:["titelblatt","Titelblatt","Für deine Lehrstellenbewerbung"],
  cv:["lebenslauf","Lebenslauf","Für deine Lehrstellenbewerbung"],
  letter:["anschreiben","Motivationsschreiben","Für deine Lehrstellenbewerbung"],
};
const WIDTH=794,HEIGHT=1123;

/** Framework-free editor shell. The scaled copies never participate in export or measurement. */
export function connectEditorView({preview,workArea,theme,onPart,onDownload,onImport,onCvPhotoPosition,onLetterImagePosition}) {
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
  const placeZoom=()=>{
    if(compactZoom.matches){zoomSlot.hidden=false;zoomSlot.append(zoomLabel);}
    else {zoomHome.before(zoomLabel);zoomSlot.hidden=true;}
  };
  placeZoom();compactZoom.addEventListener("change",placeZoom);
  const themeHome=document.createComment("theme home");
  theme.after(themeHome);
  const notice=workArea.querySelector("#editor-notice");
  const status=document.querySelector("#status");
  const statusHome=document.createComment("status home");
  status.after(statusHome);
  let part=null, frame=0;
  let menuOpen=false;
  const historyPanel=bar.querySelector("#editor-history");
  const closeHistory=()=>{historyPanel.open=false;};
  const setMenu=(open)=>{
    menuOpen=open;
    if(open)closeHistory();
    else actions.querySelector("#editor-content-confirm").hidden=true;
    workArea.classList.toggle("editor-menu-open",open);
    menu.setAttribute("aria-expanded",String(open));
  };
  const scale=()=>{
    if (!part) return;
    const style=getComputedStyle(viewport);
    const usableWidth=viewport.clientWidth-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight);
    const usableHeight=viewport.clientHeight-parseFloat(style.paddingTop)-parseFloat(style.paddingBottom);
    if (usableWidth<=0||usableHeight<=0) return;
    const automatic=Math.max(.01,Math.floor(100*Math.min(usableWidth/WIDTH,usableHeight/HEIGHT))/100);
    zoom.options[0].textContent=`Auto · ${Math.round(100*automatic)} %`;
    const factor=zoom.value==="auto"?automatic:Number(zoom.value);
    viewport.style.setProperty("--editor-scale",String(factor));
    viewport.style.setProperty("--editor-page-width",`${WIDTH*factor}px`);
  };
  const sync=()=>{
    frame=0;
    if (!part) return;
    const previousTop=viewport.scrollTop,previousLeft=viewport.scrollLeft;
    const copies=[...preview.children].filter(node=>node.dataset.document===part).map(source=>{
      const wrapper=document.createElement("div");
      wrapper.className="editor-scaled-page";
      const area=document.createElement("div");
      area.className="editor-a4-source";
      const copy=cloneSheet(source);
      if(part==="cv"&&onCvPhotoPosition)for(const photo of copy.querySelectorAll("[data-cv-photo-free]")){
        photo.tabIndex=0;photo.setAttribute("role","button");photo.setAttribute("aria-label","Foto verschieben");
        // Keep the image itself clipped, but allow the resize handle to sit
        // outside a circular outline. This wrapper lives only in the clone.
        const clip=document.createElement("div");clip.className="photo-editor-clip";
        clip.append(...photo.childNodes);photo.append(clip);photo.style.overflow="visible";
        const handle=document.createElement("button");handle.type="button";handle.className="photo-resize-handle";handle.setAttribute("aria-label","Fotobreite ändern");photo.append(handle);
      }
      if(part==="letter"&&onLetterImagePosition)for(const img of copy.querySelectorAll("img[data-letter-flow-image]")){
        const box=document.createElement("div");box.className="letter-image-editor-box";box.dataset.letterImageEditor=img.dataset.letterFlowImage;box.dataset.placement=img.dataset.letterImagePlacement;
        box.style.cssText=img.style.cssText;if(box.dataset.placement!=="free")box.style.position="relative";
        box.tabIndex=0;box.setAttribute("role","button");box.setAttribute("aria-label","Bild verschieben");
        img.replaceWith(box);img.removeAttribute("style");img.draggable=false;
        const handle=document.createElement("button");handle.type="button";handle.className="letter-image-resize";handle.setAttribute("aria-label","Bildbreite ändern");box.append(img,handle);
      }
      area.append(copy);
      wrapper.append(area);
      const width=source.offsetWidth;
      const height=Math.max(source.offsetHeight,source.scrollHeight);
      wrapper.style.setProperty("--editor-paper-height",`${width>0?Math.max(HEIGHT,height*WIDTH/width):HEIGHT}px`);
      return wrapper;
    });
    sheets.replaceChildren(...copies);
    scale();
    viewport.scrollTop=previousTop;viewport.scrollLeft=previousLeft;
  };
  const changes=new MutationObserver(()=>{
    if (part&&!frame) frame=requestAnimationFrame(sync);
  });
  changes.observe(preview,{childList:true,subtree:true,attributes:true});
  new ResizeObserver(scale).observe(viewport);
  zoom.addEventListener("change",scale);
  // The visible editor owns interaction; the offscreen measured A4 source is
  // never edited or decorated by gestures. Commit only once on pointer release.
  function physicalPhoto(photo){
    const page=photo.closest('[data-document="cv"]'),b=page.getBoundingClientRect(),r=photo.getBoundingClientRect(),k=210/b.width;
    return {x:(r.x-b.x)*k,y:(r.y-b.y)*k,width:r.width*k,ratio:r.height/r.width,k};
  }
  let photoGesture=null;
  sheets.addEventListener("pointerdown",e=>{
    const photo=e.target.closest("[data-cv-photo-free]");if(!photo||part!=="cv"||!onCvPhotoPosition||e.button!==0)return;
    e.preventDefault();e.stopPropagation();photo.focus({preventScroll:true});
    const start=physicalPhoto(photo),resize=!!e.target.closest(".photo-resize-handle");
    photoGesture={photo,start,resize,id:e.pointerId,clientX:e.clientX,clientY:e.clientY,next:start};
    photo.setPointerCapture?.(e.pointerId);
  });
  sheets.addEventListener("pointermove",e=>{
    const g=photoGesture;if(!g||g.id!==e.pointerId)return;
    const dx=(e.clientX-g.clientX)*g.start.k,dy=(e.clientY-g.clientY)*g.start.k;
    const width=g.resize?Math.max(15,Math.min(90,g.start.width+dx)):g.start.width;
    const x=Math.max(0,Math.min(210-width,g.start.x+(g.resize?0:dx))),y=Math.max(0,Math.min(297-width*g.start.ratio,g.start.y+(g.resize?0:dy)));
    g.next={x,y,width};Object.assign(g.photo.style,{left:x*100/210+"cqw",top:y*100/210+"cqw",width:width*100/210+"cqw",height:width*g.start.ratio*100/210+"cqw"});
  });
  sheets.addEventListener("pointerup",e=>{
    const g=photoGesture;if(!g||g.id!==e.pointerId)return;photoGesture=null;
    onCvPhotoPosition(g.next);
  });
  sheets.addEventListener("pointercancel",e=>{if(photoGesture?.id===e.pointerId){photoGesture=null;sync();}});
  sheets.addEventListener("keydown",e=>{
    const photo=e.target.closest("[data-cv-photo-free]");if(!photo||part!=="cv"||!onCvPhotoPosition)return;
    const step=e.shiftKey?.5:2,deltas={ArrowLeft:[-step,0],ArrowRight:[step,0],ArrowUp:[0,-step],ArrowDown:[0,step]},d=deltas[e.key];if(!d)return;
    e.preventDefault();const box=physicalPhoto(photo);
    if(e.target.closest(".photo-resize-handle"))onCvPhotoPosition({width:box.width+(d[0]||d[1])});
    else onCvPhotoPosition({x:box.x+d[0],y:box.y+d[1]});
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
  function setPanel(open) {
    toggle.setAttribute("aria-expanded",String(open));
    workArea.classList.toggle("editor-panel-closed",!open);
    formScroll.inert=!open;
    viewport.inert=open&&matchMedia("(max-width:767px)").matches;
    requestAnimationFrame(scale);
  }
  const mobile=matchMedia("(max-width:767px)");
  mobile.addEventListener("change",()=>setPanel(toggle.getAttribute("aria-expanded")==="true"));
  toggle.addEventListener("click",()=>setPanel(toggle.getAttribute("aria-expanded")!=="true"));
  backdrop.addEventListener("click",()=>{setPanel(false);toggle.focus({preventScroll:true})});
  menu.addEventListener("click",()=>setMenu(!menuOpen));
  historyPanel.addEventListener("toggle",()=>{if(historyPanel.open)setMenu(false);});
  document.addEventListener("pointerdown",e=>{
    if (menuOpen&&!actions.contains(e.target)&&!menu.contains(e.target)) setMenu(false);
    if(historyPanel.open&&!historyPanel.contains(e.target))closeHistory();
  });
  document.addEventListener("keydown",e=>{
    if (e.key==="Escape"&&menuOpen) {setMenu(false);menu.focus({preventScroll:true})}
    if(e.key==="Escape"&&historyPanel.open){closeHistory();historyPanel.querySelector("summary").focus({preventScroll:true});}
  });
  editorDownload.addEventListener("click",()=>{setMenu(false);onDownload(editorDownload)});
  actions.querySelector("#editor-library").addEventListener("click",()=>setMenu(false));
  actions.querySelector("#editor-import").addEventListener("click",()=>{setMenu(false);onImport()});
  actions.querySelector("#editor-menu-reset").addEventListener("click",()=>setMenu(false));
  actions.querySelector("#print").addEventListener("click",()=>setMenu(false));
  for (const button of actions.querySelectorAll("[data-editor-open]"))
    button.addEventListener("click",()=>onPart(button.dataset.editorOpen));
  function apply(next) {
    if (next&&!editors[next]) return;
    closeHistory();
    if(next===part){setMenu(false);return;}
    part=next;
    setMenu(false);
    bar.hidden=viewport.hidden=backdrop.hidden=notice.hidden=!part;
    if (!part) {
      delete document.body.dataset.editorActive;
      delete workArea.dataset.editorPart;
      formScroll.inert=viewport.inert=false;
      themeHome.before(theme);
      statusHome.before(status);
      sheets.replaceChildren();
      return;
    }
    document.body.dataset.editorActive="";
    workArea.dataset.editorPart=part;
    preview.setAttribute("aria-hidden","true");
    bar.querySelector("#editor-theme-slot").append(theme);
    notice.append(status);
    const [,title,subtitle]=editors[part];
    const heading=bar.querySelector("#editor-title");
    if(part==="letter")heading.replaceChildren("Motivations",document.createElement("wbr"),"schreiben");
    else heading.textContent=title;
    bar.querySelector("#editor-subtitle").textContent=subtitle;
    for (const button of actions.querySelectorAll("[data-editor-open]"))
      button.setAttribute("aria-current",button.dataset.editorOpen===part?"page":"false");
    viewport.scrollTop=formScroll.scrollTop=0;
    setPanel(true);
    sync();
  }
  function show(next) {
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
  return {show,matchHash,resetPosition(){setPanel(true);viewport.scrollTop=formScroll.scrollTop=0;},openPanel:()=>setPanel(true),setDownloadEnabled(enabled){editorDownload.disabled=!enabled}};
}
