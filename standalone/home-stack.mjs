const motion = ["--stack-pan-x", "--stack-pan-y", "--stack-pitch", "--stack-yaw"];
const sheetPart = (scene, x, y) => document.elementsFromPoint(x,y)
  .map(hit=>hit.closest("[data-stack-part]")).find(sheet=>scene.contains(sheet))?.dataset.stackPart;

export function cloneSheet(source) {
  const copy=source.cloneNode(true);
  // Authored standalone papers contain no SVG URL references.
  // Keep document anchors unique when one paper is shown twice.
  for (const node of [copy,...copy.querySelectorAll("[id]")]) node.removeAttribute("id");
  return copy;
}

/** Same hit-testing and pan/tilt as Main, using a copy of the measured A4 page. */
export function connectHomeStack(scene, preview, openPart) {
  const sheets = [...scene.querySelectorAll("[data-stack-part]")];
  let gesture, activation, frame = 0, lastType = "";
  const home=scene.parentElement,bar=document.querySelector(".home-bar"),controls=home.querySelector(".dossier-home-controls"),nav=home.querySelector(".home-nav");
  const set=(key,value)=>{value=String(value);if(scene.style.getPropertyValue(key)!==value)scene.style.setProperty(key,value);};
  // Keep the width-based A4 scene, but cap its height only when a normal
  // laptop/tablet viewport would otherwise hide the three editor buttons.
  // Status messages sit below those buttons and never change this scale.
  const width = () => {
    if(!scene.clientWidth)return;
    set("--scene-to-paper",scene.clientWidth/(210*96/25.4));
    if(innerWidth<640||innerHeight<600){set("--home-height-scale",1);return;}
    const css=getComputedStyle(home),px=value=>parseFloat(value)||0,
      rem=px(getComputedStyle(document.documentElement).fontSize)||16,
      reserved=bar.getBoundingClientRect().height+controls.getBoundingClientRect().height+
        nav.getBoundingClientRect().height+px(css.paddingTop)+px(css.paddingBottom)+2*px(css.rowGap),
      inset=(innerWidth>=900?8:5.25)*rem,
      maxScale=Math.max(.20,(innerHeight-reserved-inset-2)/(297*96/25.4));
    set("--home-height-scale",maxScale.toFixed(5));
  };
  const sync = () => {
    frame=0;
    for (const sheet of sheets) {
      const part=sheet.dataset.stackPart;
      const source=preview.querySelector(`[data-document="${part}"]`);
      const paper=sheet.querySelector(".home-paper");
      if (source) {
        paper.replaceChildren(cloneSheet(source));
        sheet.dataset.stackSource="saved";
      } else if (sheet.dataset.stackSource!=="example") {
        const image=new Image();
        image.src=`./example-${part}.svg`;
        image.alt="";
        image.draggable=false;
        paper.replaceChildren(image);
        sheet.dataset.stackSource="example";
      }
    }
  };
  let widthFrame=0;
  const observer=new ResizeObserver(()=>{if(!widthFrame)widthFrame=requestAnimationFrame(()=>{widthFrame=0;width();});});
  [scene,bar,controls,nav].forEach(el=>observer.observe(el));
  window.addEventListener("resize",()=>{if(!widthFrame)widthFrame=requestAnimationFrame(()=>{widthFrame=0;width();});});
  width();
  const changes=new MutationObserver(()=>{
    if (!frame) frame=requestAnimationFrame(sync);
  });
  changes.observe(preview,{childList:true,subtree:true,attributes:true});
  sync();
  const reset=()=>{
    delete scene.dataset.activeSheet;
    for (const key of motion) scene.style.removeProperty(key);
  };
  function follow(e) {
    if (!e.isPrimary || e.pointerType!=="mouse" && gesture?.id!==e.pointerId) return;
    const b=scene.getBoundingClientRect();
    if (!b.width || !b.height) return;
    const normal=(offset,length)=>Math.max(-1,Math.min(1,offset/length*2-1));
    const x=normal(e.clientX-b.left,b.width),y=normal(e.clientY-b.top,b.height);
    [`${x*8}px`,`${y*5}px`,`${y*-5}deg`,`${x*7}deg`]
      .forEach((value,i)=>scene.style.setProperty(motion[i],value));
    const part=sheetPart(scene,e.clientX,e.clientY);
    if (part) scene.dataset.activeSheet=part;
    else if (e.pointerType==="mouse") delete scene.dataset.activeSheet;
    if (gesture?.id===e.pointerId && Math.hypot(e.clientX-gesture.x,e.clientY-gesture.y)>9)
      gesture.dragged=true;
  }
  scene.addEventListener("pointermove",follow);
  scene.addEventListener("pointerdown",e=>{
    if (!e.isPrimary||e.button!==0) return;
    const part=sheetPart(scene,e.clientX,e.clientY);
    lastType=e.pointerType;
    activation=null;
    gesture=part ? {part,id:e.pointerId,x:e.clientX,y:e.clientY,time:e.timeStamp} : null;
    if (lastType!=="mouse") follow(e);
  });
  scene.addEventListener("pointerup",e=>{
    if (!e.isPrimary) return;
    if (gesture?.id===e.pointerId && !gesture.dragged &&
        Math.hypot(e.clientX-gesture.x,e.clientY-gesture.y)<=9 &&
        (e.pointerType==="mouse" || e.timeStamp-gesture.time<=450)) activation=gesture.part;
    gesture=null;
    if (e.pointerType!=="mouse") reset();
  });
  scene.addEventListener("click",()=>{
    const part=activation;
    activation=null;
    if (part) openPart(part);
  });
  scene.addEventListener("contextmenu",e=>{
    if (lastType==="touch" || lastType==="pen") {e.preventDefault();gesture=null;activation=null}
  });
  scene.addEventListener("pointercancel",()=>{gesture=null;activation=null;reset()});
  scene.addEventListener("lostpointercapture",e=>{
    // Capture also ends after a successful touch-up, before its click.
    // Clear an interrupted press without swallowing an already accepted tap.
    if (gesture?.id===e.pointerId) {gesture=null;activation=null}
    reset();
  });
  scene.addEventListener("pointerleave",()=>{gesture=null;reset()});
}
