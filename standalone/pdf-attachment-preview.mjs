// Local, read-only PDF inspection. Only a canvas is rendered; no PDF links,
// embedded scripts, forms or external annotations are made interactive.
export function connectAttachmentPreview(dialog,read,save){
  const title=dialog.querySelector("#pdf-preview-title"),status=dialog.querySelector("#pdf-preview-status");
  const canvas=dialog.querySelector("canvas"),stage=dialog.querySelector("#pdf-preview-stage");
  const prev=dialog.querySelector("#pdf-preview-prev"),next=dialog.querySelector("#pdf-preview-next"),close=dialog.querySelector("#pdf-preview-close"),download=dialog.querySelector("#pdf-preview-save"),zoomButton=dialog.querySelector("#pdf-preview-zoom");
  let generation=0,loadingTask,documentProxy,renderTask,bytes,row,trigger,page=1,total=0,rendering=false,zoom=1;
  const asset=name=>new URL("./pdf-preview-assets/"+name,import.meta.url).href;
  function controls(){prev.disabled=rendering||page<=1;next.disabled=rendering||!total||page>=total;download.disabled=!bytes;zoomButton.disabled=rendering||!total;zoomButton.setAttribute("aria-pressed",String(zoom>1));zoomButton.textContent=zoom>1?"Ganze Seite":"Vergrössern";dialog.querySelector("#pdf-preview-page").textContent=total?"Seite "+page+" von "+total:"";}
  function showError(){status.textContent=bytes?"Diese Beilage kann hier nicht angezeigt werden. Sichere das Original und öffne es in deinem PDF-Programm.":"Diese Beilage konnte nicht gelesen werden. Öffne die Beilagenverwaltung erneut.";status.hidden=false;canvas.hidden=true;}
  function release(){
    generation++;renderTask?.cancel();renderTask=null;
    if(loadingTask)void loadingTask.destroy().catch(()=>{});
    loadingTask=null;documentProxy=null;bytes=null;row=null;total=0;page=1;rendering=false;zoom=1;stage.removeAttribute("data-zoomed");canvas.width=canvas.height=1;canvas.hidden=true;controls();
  }
  async function draw(number){
    if(!documentProxy||rendering||number<1||number>total)return;
    const token=generation,proxy=documentProxy;
    page=number;rendering=true;controls();status.hidden=false;status.textContent="Seite wird geladen …";canvas.hidden=true;
    try{
      const p=await proxy.getPage(number);
      if(token!==generation)return;
      const size=p.getViewport({scale:1});
      // Render one page at a time. A4 scans and huge custom formats cannot
      // take over the whole phone's memory with an unbounded backing canvas.
      const width=Math.max(200,stage.clientWidth-20)*zoom,ratio=Math.min(2,window.devicePixelRatio||1);
      const scale=Math.min(width*ratio/size.width,Math.sqrt(3_000_000/(size.width*size.height)),2200/Math.max(size.width,size.height));
      const viewport=p.getViewport({scale});
      canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height);
      canvas.style.width=width+"px";stage.toggleAttribute("data-zoomed",zoom>1);
      canvas.style.height="auto";
      renderTask=p.render({canvas,viewport,background:"#fff"});
      await renderTask.promise;if(token!==generation)return;
      p.cleanup();renderTask=null;canvas.hidden=false;stage.scrollTop=0;
      canvas.setAttribute("aria-label",row.name+", Seite "+number+" von "+total);
      status.hidden=true;
    }catch{if(token===generation)showError();}
    finally{if(token===generation){rendering=false;controls();}}
  }
  async function open(attachment,button){
    if(dialog.open)return;release();
    row=attachment;trigger=button;const token=generation;
    title.textContent=row.name;status.textContent="Beilage wird geladen …";status.hidden=false;
    dialog.showModal();close.focus({preventScroll:true});controls();
    try{
      const original=await read(row.id);if(token!==generation)return;
      // PDF.js may transfer its data array to a worker. Retain an exact copy
      // for the original-download fallback, independent of the decoder.
      bytes=original;controls();
      const pdfjs=await import(asset("pdf.min.mjs"));if(token!==generation)return;
      pdfjs.GlobalWorkerOptions.workerSrc=asset("pdf.worker.min.mjs");
      loadingTask=pdfjs.getDocument({data:original.slice(),cMapUrl:asset("cmaps/"),standardFontDataUrl:asset("standard_fonts/"),wasmUrl:asset("wasm/"),iccUrl:asset("iccs/"),enableXfa:false,stopAtErrors:true,verbosity:0});
      const proxy=await loadingTask.promise;
      if(token!==generation)return;
      documentProxy=proxy;total=documentProxy.numPages;await draw(1);
    }catch{if(token===generation)showError();}
  }
  close.addEventListener("click",()=>dialog.close());
  dialog.addEventListener("close",()=>{release();trigger?.focus({preventScroll:true});trigger=null;});
  prev.addEventListener("click",()=>void draw(page-1));next.addEventListener("click",()=>void draw(page+1));
  zoomButton.addEventListener("click",()=>{if(!rendering&&total){zoom=zoom===1?2:1;void draw(page);}});
  dialog.addEventListener("keydown",event=>{
    if(event.key==="ArrowLeft"&&!prev.disabled){event.preventDefault();void draw(page-1);}
    else if(event.key==="ArrowRight"&&!next.disabled){event.preventDefault();void draw(page+1);}
  });
  download.addEventListener("click",()=>{if(bytes&&row)save(bytes,row.name);});
  controls();return {open};
}
