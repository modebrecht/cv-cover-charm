import {emptyOrganizer,addOrganizerFiles,moveOrganizerFile,moveOrganizerPage,removeOrganizerFile,removeOrganizerPages,organizerFileIds,organizerPlan} from "./pdf-organizer-model.mjs";
import {portableFileStem} from "./download-names.mjs";

const $=id=>document.getElementById(id),dialog=$("pdf-organizer-dialog"),preview=$("po-preview-dialog"),trigger=$("home-pdf-organizer");
const filesList=$("po-files"),pagesList=$("po-pages"),scroll=$("po-scroll"),status=$("po-status"),errors=$("po-errors");
const add=$("po-add"),input=$("po-input"),removeSelected=$("po-remove-selected"),selectAll=$("po-select-all"),undoButton=$("po-undo"),previewButton=$("po-preview"),download=$("po-download"),nameInput=$("po-filename");
const prev=$("po-preview-prev"),next=$("po-preview-next"),previewDownload=$("po-preview-download"),previewStatus=$("po-preview-status"),previewCanvas=preview.querySelector("canvas");
let state=emptyOrganizer(),history=[],selected=new Set(),sequence=0,busy=false,merged=null,observer=null,thumbnailGeneration=0,thumbnailQueue=[],thumbnailWorking=false;
let loadingPreview=null,previewDoc=null,previewPage=1,previewTotal=0,previewRender=null,previewGeneration=0,previewDrawing=false;
const sourceTasks=new Map(),thumbCache=new Map();
let mergeModule;
const merger=()=>mergeModule??=import("./pdf-merge.mjs").catch(error=>{mergeModule=null;throw error;});
const asset=path=>new URL("./pdf-preview-assets/"+path,import.meta.url).href;
let viewer;
async function pdfViewer(){
  viewer??=import(asset("pdf.min.mjs")).then(module=>{module.GlobalWorkerOptions.workerSrc=asset("pdf.worker.min.mjs");return module;}).catch(error=>{viewer=null;throw error;});
  return viewer;
}
function loadPdf(view,bytes){
  return view.getDocument({data:bytes.slice(),cMapUrl:asset("cmaps/"),standardFontDataUrl:asset("standard_fonts/"),wasmUrl:asset("wasm/"),iccUrl:asset("iccs/"),enableXfa:false,stopAtErrors:true,verbosity:0});
}
function node(tag,cls,txt){const element=document.createElement(tag);if(cls)element.className=cls;if(txt!==undefined)element.textContent=txt;return element;}
function labelPages(count){return count+(count===1?" Seite":" Seiten");}
function labelSize(bytes){return bytes>=1024*1024?(bytes/1024/1024).toFixed(1).replace(".",",")+" MB":Math.max(1,Math.round(bytes/1024))+" KB";}
function message(text){status.textContent=text;}
function report(list){
  errors.replaceChildren();errors.hidden=!list.length;
  if(!list.length)return;
  const content=node("div","po-error-lines");for(const line of list)content.append(node("p","",line));
  const close=button("×","Meldung schliessen",()=>{errors.hidden=true;errors.replaceChildren();},"error-close");
  errors.append(content,close);
}
function button(text,label,handler,key,disabled=false){
  const b=node("button","",text);b.type="button";b.setAttribute("aria-label",label);b.title=label;b.dataset.focus=key;b.disabled=busy||disabled;b.addEventListener("click",handler);return b;
}
function focusKey(key){
  if(key)[...dialog.querySelectorAll("[data-focus]")].find(e=>e.dataset.focus===key&&!e.disabled)?.focus({preventScroll:true});
}
function update(nextState,notice,focus){
  if(busy||state===nextState)return;
  history.push(state);if(history.length>30)history.shift();
  state=nextState;merged=null;selected=new Set([...selected].filter(id=>state.pages.some(page=>page.id===id)));
  message(notice);paint(focus);
}
function undo(){
  if(busy||!history.length)return;
  state=history.pop();merged=null;selected=new Set([...selected].filter(id=>state.pages.some(page=>page.id===id)));
  message("Letzte Änderung rückgängig gemacht.");paint("undo");if(!history.length)add.focus({preventScroll:true});
}
function reorderFile(id,to,key){update(moveOrganizerFile(state,id,to),"Dateien neu sortiert.",key);}
function reorderPage(id,to,key){update(moveOrganizerPage(state,id,to),"Seite verschoben.",key);}
function positionControl(index,count,description,key,change){
  const n=node("input","po-position");n.type="number";n.min="1";n.max=String(count);n.step="1";n.inputMode="numeric";n.value=String(index+1);n.disabled=busy||count<2;n.dataset.focus=key;n.setAttribute("aria-label","Position: "+description);n.title="Neue Position eingeben (1 bis "+count+")";
  const commit=()=>{
    if(!n.isConnected)return;
    const v=Number(n.value);
    if(!Number.isInteger(v)||v<1||v>count){n.setCustomValidity("Gib eine Zahl von 1 bis "+count+" ein.");n.reportValidity();return;}
    n.setCustomValidity("");if(v!==index+1)change(v-1,key);
  };
  n.addEventListener("input",()=>n.setCustomValidity(""));
  n.addEventListener("change",commit);
  n.addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();commit();}if(e.key==="Escape"){e.stopPropagation();n.value=String(index+1);n.setCustomValidity("");}});
  n.addEventListener("blur",()=>{if(!n.checkValidity()){n.value=String(index+1);n.setCustomValidity("");}});
  return n;
}
function dragGrip(row,list,selector,index,reorder,description){
  const grip=node("span","po-grip","⠿");grip.title=description+" ziehen";grip.setAttribute("aria-hidden","true");
  grip.addEventListener("pointerdown",e=>{
    if(busy||!e.isPrimary||e.button!==0||list.children.length<2)return;
    e.preventDefault();grip.setPointerCapture(e.pointerId);
    const x0=e.clientX,y0=e.clientY;let x=x0,y=y0,target=-1,dragging=false,raf=0,done=false;
    function clear(){list.querySelectorAll(".po-drop-target").forEach(el=>el.classList.remove("po-drop-target"));}
    function pick(){
      clear();
      let hit=document.elementFromPoint(x,y)?.closest(selector),rows=[...list.querySelectorAll(selector)];
      if(!hit||!list.contains(hit)){
        const r=list.getBoundingClientRect(),visible=scroll.getBoundingClientRect();
        if(x>=r.left&&x<=r.right&&y>=Math.max(r.top,visible.top)&&y<=Math.min(r.bottom,visible.bottom)&&rows.length){
          const distance=node=>{const b=node.getBoundingClientRect();return Math.hypot(Math.max(b.left-x,0,x-b.right),Math.max(b.top-y,0,y-b.bottom));};
          hit=rows.reduce((best,row)=>distance(row)<distance(best)?row:best);
        }
      }
      target=hit&&list.contains(hit)?rows.indexOf(hit):-1;
      if(target>=0&&target!==index)rows[target].classList.add("po-drop-target");
    }
    function frame(){
      if(done||!dragging)return;
      const r=scroll.getBoundingClientRect(),edge=45;
      if(Math.abs(y-y0)>12&&x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom){
        scroll.scrollTop+=y<r.top+edge&&y<y0?-Math.ceil((r.top+edge-y)/4):y>r.bottom-edge&&y>y0?Math.ceil((y-r.bottom+edge)/4):0;
      }pick();raf=requestAnimationFrame(frame);
    }
    function move(event){
      if(event.pointerId!==e.pointerId)return;
      x=event.clientX;y=event.clientY;
      if(!dragging&&Math.hypot(x-x0,y-y0)>6){dragging=true;row.classList.add("po-dragging");raf=requestAnimationFrame(frame);}
      if(dragging){event.preventDefault();pick();}
    }
    function finish(event){
      if(done||event.pointerId!==e.pointerId)return;done=true;cancelAnimationFrame(raf);clear();row.classList.remove("po-dragging");
      grip.removeEventListener("pointermove",move);grip.removeEventListener("pointerup",finish);grip.removeEventListener("pointercancel",finish);grip.removeEventListener("lostpointercapture",finish);
      if(grip.hasPointerCapture(e.pointerId))grip.releasePointerCapture(e.pointerId);
      if(event.type==="pointerup"&&dragging&&target>=0&&target!==index)reorder(target);
    }
    grip.addEventListener("pointermove",move);grip.addEventListener("pointerup",finish);grip.addEventListener("pointercancel",finish);grip.addEventListener("lostpointercapture",finish);
  });
  return grip;
}
function fileCard(file,index,counts){
  const row=node("li","po-file-card");row.dataset.poFile=file.id;
  const key=file.id+"-filepos";
  const order=node("div","po-order");
  order.append(positionControl(index,state.files.length,file.name,key,(to,focus)=>reorderFile(file.id,to,focus)),
    dragGrip(row,filesList,"li[data-po-file]",index,to=>reorderFile(file.id,to,key),file.name));
  const detail=node("div","po-file-details"),title=node("strong","",file.name),remaining=counts.get(file.id)??0;
  title.title=file.name;detail.append(title,node("small","",labelPages(file.pages)+", "+labelSize(file.size)+(remaining!==file.pages?" · "+remaining+" im Ergebnis":"")));
  if(file.signed)detail.append(node("small","po-signed","Digitale Unterschriften sind in der neuen Datei nicht mehr gültig."));
  const actions=node("div","po-file-actions");
  actions.append(button("↑",file.name+" nach oben",()=>reorderFile(file.id,index-1,key),file.id+"-up",index===0),
    button("↓",file.name+" nach unten",()=>reorderFile(file.id,index+1,key),file.id+"-down",index===state.files.length-1),
    button("×",file.name+" entfernen",()=>update(removeOrganizerFile(state,file.id),"Datei aus dem Arbeitsstand entfernt.","undo"),file.id+"-remove"));
  row.append(order,detail,actions);return row;
}
function pageCard(page,index,file){
  const row=node("li","po-page-card");row.dataset.poPage=page.id;const key=page.id+"-pagepos",description=file.name+", Seite "+(page.index+1);
  const heading=node("div","po-page-heading"),label=node("label","po-checkbox"),check=node("input");
  check.type="checkbox";check.checked=selected.has(page.id);check.disabled=busy;check.dataset.focus=page.id+"-check";check.setAttribute("aria-label",description+" auswählen");
  label.append(check,node("span","home-sr-only",description+" auswählen"));heading.append(label,positionControl(index,state.pages.length,description,key,(to,focus)=>reorderPage(page.id,to,focus)),dragGrip(row,pagesList,"li[data-po-page]",index,to=>reorderPage(page.id,to,key),description));
  const thumb=node("div","po-thumbnail"),image=node("img");image.alt="";image.hidden=true;image.draggable=false;
  thumb.append(node("span","po-thumbnail-placeholder","Seite "+(page.index+1)),image);
  thumb.addEventListener("click",()=>{if(!busy){check.checked=!check.checked;check.dispatchEvent(new Event("change"));}});
  const source=node("div","po-page-source"),title=node("strong","",file.name);title.title=file.name;
  source.append(title,node("small","","Originalseite "+(page.index+1)+" von "+file.pages));
  const actions=node("div","po-page-actions");
  actions.append(button("↑",description+" nach vorne",()=>reorderPage(page.id,index-1,key),page.id+"-up",index===0),button("↓",description+" nach hinten",()=>reorderPage(page.id,index+1,key),page.id+"-down",index===state.pages.length-1),
    button("×",description+" entfernen",()=>update(removeOrganizerPages(state,new Set([page.id])),"Seite entfernt.","undo"),page.id+"-remove"));
  row.append(heading,thumb,source,actions);
  check.addEventListener("change",()=>{if(check.checked)selected.add(page.id);else selected.delete(page.id);row.classList.toggle("po-selected",check.checked);syncSelection();});
  row.classList.toggle("po-selected",check.checked);return row;
}
function syncSelection(){
  $("po-selected-count").textContent=selected.size?selected.size+" ausgewählt":"";
  removeSelected.disabled=busy||!selected.size;selectAll.disabled=busy||!state.pages.length;
  selectAll.textContent=selected.size&&selected.size===state.pages.length?"Alle abwählen":"Alle auswählen";
}
function paint(focus=null){
  const scrollTop=scroll.scrollTop;
  const counts=new Map();for(const page of state.pages)counts.set(page.fileId,(counts.get(page.fileId)??0)+1);
  const byId=organizerFileIds(state);
  filesList.replaceChildren(...state.files.map((file,index)=>fileCard(file,index,counts)));
  pagesList.replaceChildren(...state.pages.map((page,index)=>pageCard(page,index,byId.get(page.fileId))));
  $("po-file-count").textContent="("+state.files.length+")";$("po-page-count").textContent="("+state.pages.length+")";
  $("po-file-help").hidden=state.files.length<2;$("po-empty").hidden=!!state.pages.length;
  $("po-empty").textContent=state.files.length?"Keine Seiten mehr im Ergebnis. Änderungen können rückgängig gemacht werden.":"Hier erscheinen die Seiten deiner PDFs.";
  $("po-selection-actions").hidden=!state.pages.length&&!history.length;
  undoButton.disabled=busy||!history.length;
  add.disabled=busy;$("po-drop").classList.toggle("po-disabled",busy);previewButton.disabled=download.disabled=busy||!state.pages.length;
  $("po-close").disabled=busy;nameInput.disabled=busy;input.disabled=busy;
  syncSelection();scroll.scrollTop=scrollTop;
  observeThumbnails();focusKey(focus);
}
async function sourceDoc(file){
  let task=sourceTasks.get(file.id);
  if(!task){
    const view=await pdfViewer();
    if(!dialog.open)throw Error("closed");
    task=sourceTasks.get(file.id);
    if(!task){
      // The thumbnail queue is serial. Keep only a few active decoders so
      // many separately uploaded scans do not keep dozens of workers alive.
      if(sourceTasks.size>=3){
        const key=sourceTasks.keys().next().value,old=sourceTasks.get(key);
        sourceTasks.delete(key);void old.destroy().catch(()=>{});
      }
      task=loadPdf(view,file.bytes);sourceTasks.set(file.id,task);
    }
  }
  sourceTasks.delete(file.id);sourceTasks.set(file.id,task);
  return task.promise;
}
function observeThumbnails(){
  observer?.disconnect();thumbnailGeneration++;thumbnailQueue=[];
  if(!dialog.open)return;
  const token=thumbnailGeneration;
  observer=new IntersectionObserver(entries=>{
    for(const entry of entries){
      const row=entry.target,image=row.querySelector("img"),placeholder=row.querySelector(".po-thumbnail-placeholder"),id=row.dataset.poPage;
      if(entry.isIntersecting){
        row.dataset.poVisible="true";
        const cached=thumbCache.get(id);
        if(cached){image.src=cached;image.hidden=false;placeholder.hidden=true;}
        else if(!thumbnailQueue.some(item=>item.row===row)){thumbnailQueue.push({row,id,token});}
      }else{
        delete row.dataset.poVisible;thumbnailQueue=thumbnailQueue.filter(item=>item.row!==row);
        if(image.hasAttribute("src")){image.removeAttribute("src");image.hidden=true;placeholder.hidden=false;}
      }
    }
    void renderThumbnails();
  },{root:scroll,rootMargin:"220px 0px"});
  pagesList.querySelectorAll("li").forEach(row=>observer.observe(row));
}
async function renderThumbnails(){
  if(thumbnailWorking)return;thumbnailWorking=true;
  try{
    while(thumbnailQueue.length){
      const {row,id,token}=thumbnailQueue.shift();if(token!==thumbnailGeneration||!row.isConnected||!dialog.open||!row.dataset.poVisible)continue;
      const page=state.pages.find(page=>page.id===id),file=state.files.find(file=>file.id===page?.fileId);if(!file)continue;
      const image=row.querySelector("img"),placeholder=row.querySelector(".po-thumbnail-placeholder");
      try{
        const doc=await sourceDoc(file);if(token!==thumbnailGeneration)continue;
        const p=await doc.getPage(page.index+1);if(token!==thumbnailGeneration)continue;
        const size=p.getViewport({scale:1}),viewport=p.getViewport({scale:Math.min(200/size.width,240/size.height)});
        const canvas=node("canvas");canvas.width=Math.max(1,Math.ceil(viewport.width));canvas.height=Math.max(1,Math.ceil(viewport.height));
        await p.render({canvas,viewport,background:"#fff"}).promise;p.cleanup();
        if(token!==thumbnailGeneration||!row.isConnected)continue;
        const data=canvas.toDataURL("image/png");canvas.width=canvas.height=1;
        thumbCache.set(id,data);
        if(thumbCache.size>96)thumbCache.delete(thumbCache.keys().next().value);
        if(row.dataset.poVisible){image.src=data;image.hidden=false;placeholder.hidden=true;}
      }catch{if(token===thumbnailGeneration){placeholder.textContent="Keine Vorschau";placeholder.hidden=false;}}
    }
  }finally{thumbnailWorking=false;if(thumbnailQueue.length)void renderThumbnails();}
}
async function addFiles(incoming){
  if(busy||!incoming.length)return;
  busy=true;report([]);message("PDFs werden gelesen …");paint();
  const added=[],failures=[];
  try{
    const module=await merger();
    for(const file of incoming){
      try{const scanned=await module.inspectAttachment(file);added.push({...scanned,id:"f"+(++sequence)});}
      catch(error){failures.push(error.message||"«"+file.name+"» konnte nicht gelesen werden.");}
    }
  }catch{failures.push("PDF-Dateien konnten nicht vorbereitet werden. Lade die Seite neu und versuche es nochmals.");}
  finally{
    busy=false;
    if(added.length)update(addOrganizerFiles(state,added),added.length+" "+(added.length===1?"Datei hinzugefügt.":"Dateien hinzugefügt."),"");
    else{message("");paint();}
    report(failures);add.focus({preventScroll:true});
  }
}
function filename(){return portableFileStem(nameInput.value.trim().replace(/\.pdf$/i,""),"Zusammengestelltes PDF")+".pdf";}
nameInput.addEventListener("blur",()=>{nameInput.value=nameInput.value.trim().replace(/\.pdf$/i,"")||"Zusammengestelltes PDF";});
function save(blob){
  const href=URL.createObjectURL(blob),a=node("a");a.href=href;a.download=filename();
  a.click();setTimeout(()=>URL.revokeObjectURL(href),2000);
}
async function getResult(){
  if(!merged)merged=await (await merger()).assemblePdfPages(organizerPlan(state));
  return merged;
}
async function downloadResult(){
  if(busy||!state.pages.length)return;busy=true;message("PDF wird erstellt …");report([]);paint();
  try{save(await getResult());message("PDF mit "+labelPages(state.pages.length)+" heruntergeladen.");}
  catch(error){message("");report([error.message||"Das PDF konnte nicht erstellt werden."]);}
  finally{busy=false;paint();download.focus({preventScroll:true});}
}
function previewControls(){
  prev.disabled=previewDrawing||previewPage<=1;next.disabled=previewDrawing||!previewTotal||previewPage>=previewTotal;previewDownload.disabled=!merged;
  $("po-preview-counter").textContent=previewTotal?"Seite "+previewPage+" von "+previewTotal:"";
}
function releasePreview(){
  previewGeneration++;previewRender?.cancel();previewRender=null;
  if(loadingPreview)void loadingPreview.destroy().catch(()=>{});
  loadingPreview=null;previewDoc=null;previewPage=1;previewTotal=0;previewDrawing=false;previewCanvas.hidden=true;previewCanvas.width=previewCanvas.height=1;previewControls();
}
async function drawPreview(number){
  if(!previewDoc||previewDrawing||number<1||number>previewTotal)return;
  const token=previewGeneration;previewPage=number;previewDrawing=true;previewControls();
  previewStatus.hidden=false;previewStatus.textContent="Seite wird geladen …";previewCanvas.hidden=true;
  try{
    const p=await previewDoc.getPage(number);if(token!==previewGeneration)return;
    const base=p.getViewport({scale:1}),width=Math.max(180,$("po-preview-stage").clientWidth-24);
    const viewport=p.getViewport({scale:Math.min(width*Math.min(2,window.devicePixelRatio||1)/base.width,Math.sqrt(3_000_000/(base.width*base.height)),2200/Math.max(base.width,base.height))});
    previewCanvas.width=Math.ceil(viewport.width);previewCanvas.height=Math.ceil(viewport.height);
    // Preserve original aspect ratio, and fit the complete page in the view.
    previewRender=p.render({canvas:previewCanvas,viewport,background:"#fff"});await previewRender.promise;
    if(token!==previewGeneration)return;p.cleanup();previewRender=null;previewCanvas.hidden=false;previewStatus.hidden=true;previewCanvas.setAttribute("aria-label","Seite "+number+" von "+previewTotal);$("po-preview-stage").scrollTop=0;
  }catch{if(token===previewGeneration){previewStatus.textContent="Diese Seite kann hier nicht angezeigt werden. Lade das PDF herunter, um es in deinem PDF-Programm zu öffnen.";}}
  finally{if(token===previewGeneration){previewDrawing=false;previewControls();}}
}
async function showPreview(){
  if(busy||!state.pages.length)return;
  releasePreview();let token=null;busy=true;message("PDF wird erstellt …");report([]);paint();
  try{
    const blob=await getResult();busy=false;message("");paint();preview.showModal();$("po-preview-close").focus();
    token=previewGeneration;previewStatus.hidden=false;previewStatus.textContent="Vorschau wird geladen …";previewControls();
    const pdfjs=await pdfViewer();if(token!==previewGeneration)return;
    const bytes=new Uint8Array(await blob.arrayBuffer());if(token!==previewGeneration)return;
    loadingPreview=loadPdf(pdfjs,bytes);const doc=await loadingPreview.promise;if(token!==previewGeneration)return;
    previewDoc=doc;previewTotal=doc.numPages;await drawPreview(1);
  }catch(error){
    if(token!==null&&token!==previewGeneration)return;
    if(preview.open){previewStatus.hidden=false;previewStatus.textContent="Die Vorschau konnte nicht geladen werden. Du kannst das fertige PDF trotzdem herunterladen.";previewControls();}
    else{busy=false;message("");paint();report([error.message||"Das PDF konnte nicht erstellt werden."]);}
  }
}
function closeDialog(){
  if(busy)return;dialog.close();
}
trigger.addEventListener("click",()=>{if(dialog.open)return;dialog.showModal();paint();add.focus({preventScroll:true});});
$("po-close").addEventListener("click",closeDialog);
dialog.addEventListener("cancel",event=>{if(busy)event.preventDefault();});
dialog.addEventListener("keydown",event=>{
  if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==="z"&&!event.shiftKey&&!event.target.matches("input,textarea")&&!busy&&history.length){event.preventDefault();undo();}
});
dialog.addEventListener("close",()=>{
  observer?.disconnect();thumbnailGeneration++;thumbnailQueue=[];thumbCache.clear();
  for(const task of sourceTasks.values())void task.destroy().catch(()=>{});sourceTasks.clear();
  trigger.focus({preventScroll:true});
});
add.addEventListener("click",()=>input.click());$("po-drop").addEventListener("click",()=>{if(!busy)input.click();});
input.addEventListener("change",()=>{const incoming=[...input.files];input.value="";void addFiles(incoming);});
dialog.addEventListener("dragover",e=>{if(e.dataTransfer?.types.includes("Files")){e.preventDefault();e.dataTransfer.dropEffect=busy?"none":"copy";}});
dialog.addEventListener("drop",e=>{if(e.dataTransfer?.files.length){e.preventDefault();if(!busy)void addFiles([...e.dataTransfer.files]);}});
selectAll.addEventListener("click",()=>{selected=selected.size===state.pages.length?new Set():new Set(state.pages.map(page=>page.id));paint();selectAll.focus({preventScroll:true});});
removeSelected.addEventListener("click",()=>update(removeOrganizerPages(state,selected),labelPages(selected.size)+" entfernt.","undo"));
undoButton.dataset.focus="undo";undoButton.addEventListener("click",undo);
previewButton.addEventListener("click",()=>void showPreview());download.addEventListener("click",()=>void downloadResult());
$("po-preview-close").addEventListener("click",()=>preview.close());
preview.addEventListener("close",()=>{releasePreview();previewButton.focus({preventScroll:true});});
prev.addEventListener("click",()=>void drawPreview(previewPage-1));next.addEventListener("click",()=>void drawPreview(previewPage+1));
previewDownload.addEventListener("click",()=>{if(merged)save(merged);});
preview.addEventListener("keydown",e=>{if(e.key==="ArrowLeft"&&!prev.disabled){e.preventDefault();void drawPreview(previewPage-1);}if(e.key==="ArrowRight"&&!next.disabled){e.preventDefault();void drawPreview(previewPage+1);}});
