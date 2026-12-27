import {assertDeviceWritable,readDeviceGeneration} from "./device-transfer-lock.mjs";
import {openPdfAttachmentLibrary,createTemporaryPdfAttachmentLibrary} from "./pdf-attachment-library.mjs";
import {isAttachmentExcluded,reviseOneAttachmentExclusion,reviseAttachmentExclusions,portableAttachmentExclusions,readPortableAttachmentExclusions} from "./attachment-selection.mjs";
import {fingerprintPdf} from "./attachment-fingerprint.mjs";
import {connectAttachmentPreview} from "./pdf-attachment-preview.mjs";
import {safePdfName} from "./pdf-attachment-backup.mjs";

// Temporarily-selected PDFs come from a persistent browser-only collection.
// New dossiers and newly-added files are selected by default. Explicit
// exclusions stay with the relevant dossier, not the global collection.
export function connectPdfAttachments(root,onChange,storageKey,saveDownload){
  const deviceGeneration=readDeviceGeneration(storageKey);
  const input=root.querySelector("#pdf-attachments-input");
  const add=root.querySelector("#pdf-attachments-add"),backup=root.querySelector("#pdf-attachments-backup"),selectAll=root.querySelector("#pdf-attachments-select-all");
  const list=root.querySelector("#pdf-attachments-list");
  const summary=root.querySelector("#pdf-attachments-summary");
  const report=root.querySelector("#pdf-attachments-status");
  const unsupported=root.querySelector("#pdf-attachments-other-format");
  const privacy=root.querySelector(".pdf-attachment-privacy");
  const manage=root.querySelector("#pdf-attachments-manage"),selectToolbar=root.querySelector("#pdf-attachments-select-toolbar"),instruction=root.querySelector("#pdf-attachments-instruction"),rootSummary=root.querySelector("summary");
  const manager=document.querySelector("#pdf-attachment-manager-dialog"),managerHost=document.querySelector("#pdf-attachment-manager-content"),managerClose=document.querySelector("#pdf-attachment-manager-close"),libraryTrigger=document.querySelector("#library-attachments");
  const exportParent=root.parentNode,exportNext=root.nextSibling;
  const preview=connectAttachmentPreview(document.querySelector("#pdf-attachment-preview-dialog"),
    async id=>(await getLibrary()).read(id),(bytes,name)=>saveDownload(new Blob([bytes],{type:"application/pdf"}),safePdfName(name)));
  let managing=false,managerTrigger=null,returnToExport=false,wasExpanded=false,reordering=false;
  let attachments=[],selected=new Set(),errors=[],loading=false,enabled=false,busy=false,generation=0,dragId=null,deleteId=null,available=false;
  let libraryPromise,library,temporary=false,renameId=null,renameValue="",selectionKey=null;
  const sessionExclusions=new Map(),failedSelectionWrites=new Set();
  const url=()=>import("./pdf-merge.mjs");
  const pageLabel=n=>n+(n===1?" Seite":" Seiten");
  const sizeLabel=n=>n>=1024*1024?new Intl.NumberFormat("de-CH",{maximumFractionDigits:1}).format(n/(1024*1024))+" MB":Math.max(1,Math.round(n/1024))+" KB";
  const signature=rows=>JSON.stringify(rows.map(a=>[a.id,a.name,a.position,a.pages]));
  const interactive=()=>managing||enabled;
  function selection(){return attachments.filter(a=>selected.has(a.id));}
  function exclusionsFor(key){
    if(!key)return new Set();
    try{if(!failedSelectionWrites.has(key)){const raw=localStorage.getItem(key);if(raw===null)return new Set();const ids=JSON.parse(raw);if(Array.isArray(ids))return new Set(ids);}}
    catch{}
    return new Set(sessionExclusions.get(key)??[]);
  }
  const storageSelectionKey=id=>id?storageKey+":attachment-exclusions:"+id:null;
  function writeExclusions(key,excluded){
    if(!key)return;
    try{assertDeviceWritable(storageKey,deviceGeneration);}catch(error){errors.push(error.message);return;}
    sessionExclusions.set(key,excluded);
    try{localStorage.setItem(key,JSON.stringify(excluded));failedSelectionWrites.delete(key);}catch{failedSelectionWrites.add(key);}
  }
  function copySelection(from,to){writeExclusions(storageSelectionKey(to),[...exclusionsFor(storageSelectionKey(from))]);}
  function restoreSelection(id,project){writeExclusions(storageSelectionKey(id),readPortableAttachmentExclusions(project));}
  function ensureSelection(id,project){
    const key=storageSelectionKey(id),refs=readPortableAttachmentExclusions(project);
    if(!key||!refs.length||sessionExclusions.has(key))return;
    try{const raw=localStorage.getItem(key);if(raw!==null&&Array.isArray(JSON.parse(raw)))return;}catch{}
    writeExclusions(key,refs);
  }
  async function exportSelections(ids){
    // Convert existing local-ID references using metadata only, without
    // transferring or reading the original PDF blobs.
    const values=new Map(ids.map(id=>[id,exclusionsFor(storageSelectionKey(id))]));
    let rows=[];
    if([...values.values()].some(set=>set.size>0)){
      try{
        const store=await getLibrary();rows=await store.list();
        const oldIds=new Set([...values.values()].flatMap(set=>[...set]));
        for(const row of rows)if(!row.fingerprint&&oldIds.has(row.id)){
          try{row.fingerprint=await fingerprintPdf(await store.read(row.id));}catch{}
        }
      }catch{}
    }
    return new Map([...values].map(([id,excluded])=>[id,portableAttachmentExclusions(excluded,rows)]));
  }
  function forgetSelection(id){const key=storageSelectionKey(id);if(!key)return;try{assertDeviceWritable(storageKey,deviceGeneration);localStorage.removeItem(key);}catch{}sessionExclusions.delete(key);failedSelectionWrites.delete(key);}
  function refreshSelected(){
    const excluded=exclusionsFor(selectionKey);
    selected=new Set(attachments.filter(a=>!isAttachmentExcluded(a,excluded)).map(a=>a.id));
  }
  function rememberOne(row,checked){
    if(!selectionKey)return;
    writeExclusions(selectionKey,reviseOneAttachmentExclusion(exclusionsFor(selectionKey),row,checked));
    refreshSelected();
  }
  function rememberSelection(){
    if(!selectionKey)return;
    const excluded=reviseAttachmentExclusions(exclusionsFor(selectionKey),attachments,selected);
    writeExclusions(selectionKey,excluded);
  }
  function state(){const chosen=selection();return {loading,count:chosen.length,total:attachments.length,pages:chosen.reduce((n,a)=>n+a.pages,0)};}
  function notify(){onChange(state());}
  function button(label,aria,fn,disabled=false){
    const b=document.createElement("button");b.type="button";b.textContent=label;
    const paths={"↑":"M12 19V5m-6 6 6-6 6 6","↓":"M12 5v14m-6-6 6 6 6-6","×":"M6 6l12 12M18 6 6 18","✎":"M12 20H4v-4L15.5 4.5a2 2 0 0 1 3 3L7 19M14 6l4 4","⇩":"M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4","V":"M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0z"};
    if(paths[label]){
      const icon=document.createElementNS("http://www.w3.org/2000/svg","svg");icon.setAttribute("viewBox","0 0 24 24");icon.setAttribute("aria-hidden","true");icon.setAttribute("fill","none");icon.setAttribute("stroke","currentColor");icon.setAttribute("stroke-width","1.8");icon.setAttribute("stroke-linecap","round");icon.setAttribute("stroke-linejoin","round");
      const path=document.createElementNS(icon.namespaceURI,"path");path.setAttribute("d",paths[label]);icon.append(path);b.replaceChildren(icon);
      if(label==="×")b.classList.add("pdf-attachment-remove");
    }b.setAttribute("aria-label",aria);b.title=aria;b.disabled=disabled||busy||loading;b.addEventListener("click",fn);return b;
  }
  async function readRows(store,upgrade=false){
    let rows=await store.list();
    // Old collections on non-HTTPS hosts may lack fingerprints. Upgrade
    // only those records, without rewriting names or original PDF bytes.
    if(upgrade){
      let changed=false;
      for(const row of rows)if(!row.fingerprint){
        try{await store.setFingerprint(row.id,await fingerprintPdf(await store.read(row.id)));changed=true;}catch{}
      }
      if(changed)rows=await store.list();
    }
    return rows;
  }
  async function getLibrary(){
    assertDeviceWritable(storageKey,deviceGeneration);
    if(!libraryPromise)libraryPromise=openPdfAttachmentLibrary(storageKey).catch(()=>{temporary=true;return createTemporaryPdfAttachmentLibrary();});
    library=await libraryPromise;return library;
  }
  async function begin(dossierId=null){
    reset();
    selectionKey=storageSelectionKey(dossierId);
    const token=generation;loading=true;render();notify();
    try{
      const store=await getLibrary();const rows=await readRows(store,true);
      if(token!==generation)return;
      attachments=rows;const excluded=exclusionsFor(selectionKey);selected=new Set(rows.filter(a=>!isAttachmentExcluded(a,excluded)).map(a=>a.id));
      if(rows.length)root.open=true;
    }catch{if(token===generation){errors.push("Gespeicherte Beilagen konnten nicht gelesen werden. Öffne die Beilagenverwaltung erneut.");}}
    finally{if(token===generation){loading=false;render();notify();}}
  }
  async function reorder(id,index){
    if(busy||loading||!managing)return;
    const prev=attachments.findIndex(a=>a.id===id);if(prev<0||index<0||index>=attachments.length||prev===index)return;
    const focus=document.activeElement?.getAttribute("aria-label"),token=generation;
    const order=attachments.slice(),[item]=order.splice(prev,1);order.splice(index,0,item);
    // Reordering only changes positions. Do not insert the loading notice
    // or resize the modal while the IndexedDB write is pending.
    reordering=true;loading=true;render();notify();
    try{const rows=await library.reorder(order.map(a=>a.id));if(token===generation)attachments=rows;}
    catch{if(token===generation)errors.push("Die neue Reihenfolge konnte nicht gespeichert werden.");}
    finally{if(token===generation){
      loading=false;render();reordering=false;notify();
      if(focus){
        const moved=list.querySelector('[data-attachment-id="'+id+'"]');
        const buttons=[...moved?.querySelectorAll("button")??[]];
        (buttons.find(el=>el.getAttribute("aria-label")===focus&&!el.disabled)
          ??buttons.find(el=>/ nach (oben|unten)$/.test(el.getAttribute("aria-label")??"")&&!el.disabled))?.focus({preventScroll:true});
      }
    }}
  }
  async function remove(id){
    if(busy||loading||!managing)return;
    const token=generation,attachment=attachments.find(a=>a.id===id);
    loading=true;deleteId=null;render();notify();
    try{await library.remove(id);if(token===generation){attachments=attachments.filter(a=>a.id!==id);refreshSelected();}}
    catch{if(token===generation)errors.push("«"+attachment?.name+"» konnte nicht aus der Sammlung entfernt werden.");}
    finally{if(token===generation){loading=false;render();notify();}}
  }
  function focusRename(id){
    list.querySelector('[data-attachment-id="'+id+'"] .pdf-attachment-pencil')?.focus({preventScroll:true});
  }
  function cancelRename(id){renameId=null;renameValue="";render();focusRename(id);}
  async function saveRename(id,field){
    if(busy||loading||!managing||renameId!==id)return;
    const value=field.value.trim().replace(/\.pdf$/i,"").trim();
    if(!value){field.setCustomValidity("Gib einen Namen für die Beilage ein.");field.reportValidity();return;}
    const name=safePdfName(value),token=generation,previous=attachments.find(a=>a.id===id);
    if(!previous)return;
    if(name===previous.name){cancelRename(id);return;}
    loading=true;render();notify();
    try{
      const updated=await library.rename(id,name);
      if(token===generation){attachments=attachments.map(a=>a.id===id?updated:a);renameId=null;renameValue="";}
    }catch{
      if(token===generation)errors.push("«"+previous.name+"» konnte nicht umbenannt werden. Versuche es erneut.");
    }finally{
      if(token===generation){loading=false;render();notify();if(renameId===id)list.querySelector(".pdf-attachment-rename input")?.focus({preventScroll:true});else focusRename(id);}
    }
  }
  function positionControl(row,a,index){
    const order=document.createElement("div");order.className="pdf-attachment-order";
    const aria="Position ändern: "+a.name;
    const change=button(String(index+1),aria,editPosition,attachments.length<2);
    const digit=document.createElement("span");digit.className="pdf-attachment-position-digit";digit.textContent=String(index+1);change.replaceChildren(digit);
    change.classList.add("pdf-attachment-position");change.title="Position ändern ("+ (index+1) +" von "+attachments.length+")";
    const grip=document.createElement("span");grip.className="pdf-attachment-grip";grip.title="Beilage ziehen";grip.setAttribute("aria-hidden","true");
    const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");svg.setAttribute("viewBox","0 0 18 18");
    for(const x of [6,12])for(const y of [6,12]){const dot=document.createElementNS(svg.namespaceURI,"circle");dot.setAttribute("cx",x);dot.setAttribute("cy",y);dot.setAttribute("r","1.5");svg.append(dot);}
    grip.append(svg);order.append(change,grip);
    function editPosition(){
      if(busy||loading||attachments.length<2)return;
      row.draggable=false;
      const field=document.createElement("input");field.type="text";field.inputMode="numeric";field.pattern="[0-9]+";field.maxLength=8;field.value=String(index+1);
      field.className="pdf-attachment-position-input";field.setAttribute("aria-label",aria);field.title="Position 1 bis "+attachments.length;
      change.replaceWith(field);
      let settled=false;
      const valid=()=>/^\d+$/.test(field.value)&&Number(field.value)>=1&&Number(field.value)<=attachments.length;
      const restore=focus=>{if(settled)return;settled=true;field.replaceWith(change);row.draggable=!busy&&!loading&&renameId!==a.id;if(focus)change.focus({preventScroll:true});};
      const commit=focus=>{
        if(settled)return;
        if(!valid()){field.setCustomValidity("Gib eine Zahl von 1 bis "+attachments.length+" ein.");field.reportValidity();return;}
        const target=Number(field.value)-1;restore(focus);
        if(target!==index)void reorder(a.id,target);
      };
      field.addEventListener("input",()=>field.setCustomValidity(""));
      field.addEventListener("keydown",e=>{
        if(e.key==="Enter"){e.preventDefault();commit(true);}
        if(e.key==="Escape"){e.preventDefault();e.stopPropagation();restore(true);}
      });
      field.addEventListener("blur",()=>{if(settled||!field.isConnected)return;if(valid())commit(false);else restore(false);});
      field.focus({preventScroll:true});field.select();
    }
    // Native HTML drag remains supported on the row. This visible grip also
    // uses pointer capture, so the same gesture works on touchscreens.
    grip.addEventListener("pointerdown",e=>{
      if(busy||loading||renameId===a.id||attachments.length<2||!e.isPrimary||e.button!==0)return;
      e.preventDefault();grip.setPointerCapture(e.pointerId);
      const startX=e.clientX,startY=e.clientY;let y=startY,x=startX,dragging=false,target=index,raf=0,finished=false;
      const rows=()=>[...list.querySelectorAll("li[data-attachment-id]")];
      const clear=()=>list.querySelectorAll(".pdf-attachment-drop").forEach(el=>el.classList.remove("pdf-attachment-drop"));
      function pick(){
        const host=managerHost.getBoundingClientRect();
        if(x<host.left||x>host.right||y<host.top||y>host.bottom){clear();target=-1;return;}
        const current=rows();let hit=current.find(el=>{const r=el.getBoundingClientRect();return y>=r.top&&y<=r.bottom;});
        // A gap between rows is also a valid drop target. During autoscroll
        // it is easy to release on a gap instead of the highlighted card.
        const bounds=list.getBoundingClientRect();
        if(!hit&&y>=bounds.top&&y<=bounds.bottom&&current.length){
          hit=current.reduce((best,el)=>{const dist=node=>{const r=node.getBoundingClientRect();return Math.min(Math.abs(y-r.top),Math.abs(y-r.bottom));};return dist(el)<dist(best)?el:best;});
        }
        if(hit){const next=current.indexOf(hit);if(next!==target||!hit.classList.contains("pdf-attachment-drop")){clear();target=next;if(target!==index)hit.classList.add("pdf-attachment-drop");}}
        else{clear();target=-1;}
      }
      function frame(){
        if(finished||!dragging)return;const r=managerHost.getBoundingClientRect(),edge=44;
        if(y>=r.top&&y<=r.bottom&&x>=r.left&&x<=r.right){
          const speed=y<r.top+edge?-Math.ceil((r.top+edge-y)/5):y>r.bottom-edge?Math.ceil((y-r.bottom+edge)/5):0;
          if(speed)managerHost.scrollTop+=speed;
        }pick();raf=requestAnimationFrame(frame);
      }
      function move(event){
        if(event.pointerId!==e.pointerId)return;
        x=event.clientX;y=event.clientY;
        if(!dragging&&Math.hypot(x-startX,y-startY)>6){dragging=true;row.classList.add("pdf-attachment-dragging");row.draggable=false;raf=requestAnimationFrame(frame);}
        if(dragging){event.preventDefault();pick();}
      }
      function finish(event){
        if(event.pointerId!==e.pointerId||finished)return;
        finished=true;cancelAnimationFrame(raf);clear();row.classList.remove("pdf-attachment-dragging");
        row.draggable=!busy&&!loading&&renameId!==a.id;
        grip.removeEventListener("pointermove",move);grip.removeEventListener("pointerup",finish);grip.removeEventListener("pointercancel",finish);grip.removeEventListener("lostpointercapture",finish);
        if(grip.hasPointerCapture(e.pointerId))grip.releasePointerCapture(e.pointerId);
        if(event.type==="pointerup"&&dragging&&target>=0&&target!==index)void reorder(a.id,target);
      }
      grip.addEventListener("pointermove",move);grip.addEventListener("pointerup",finish);grip.addEventListener("pointercancel",finish);grip.addEventListener("lostpointercapture",finish);
    });
    return order;
  }
  function render(){
    const scrollPosition=reordering&&managing?managerHost.scrollTop:null;
    const {count,total,pages}=state(),active=document.activeElement,focus=list.contains(active)?active.getAttribute("aria-label"):null,focusId=active?.closest("[data-attachment-id]")?.dataset.attachmentId;
    summary.textContent=(total?count+" von "+total+" "+(total===1?"Beilage":"Beilagen")+" · "+pageLabel(pages):"Optional")+(errors.length?" · "+errors.length+(errors.length===1?" Hinweis":" Hinweise"):"");
    summary.toggleAttribute("data-warning",errors.length>0);
    add.disabled=busy||loading||!managing;input.disabled=add.disabled;add.hidden=!managing;manage.hidden=managing;
    manage.disabled=busy||loading;managerClose.disabled=loading||busy;
    backup.hidden=!managing||total===0;backup.disabled=busy||loading||!total;
    selectToolbar.hidden=managing;selectAll.hidden=managing||total<2;selectAll.disabled=busy||loading;selectAll.textContent=count===total?"Alle abwählen":"Alle auswählen";
    rootSummary.hidden=managing;
    instruction.hidden=managing;
    instruction.textContent="Wähle die Beilagen für dieses Dossier.";
    const collection=root.querySelector("#pdf-attachments-collection-info");
    collection.hidden=!managing||!total;
    collection.textContent=total+" "+(total===1?"Beilage":"Beilagen")+" · "+pageLabel(attachments.reduce((n,a)=>n+a.pages,0))+" · "+sizeLabel(attachments.reduce((n,a)=>n+a.size,0));
    root.querySelector("#pdf-attachments-controls").hidden=!interactive();
    unsupported.hidden=interactive()||total===0;root.hidden=!managing&&(!available||(!enabled&&!total));
    if(managing)root.open=true;
    privacy.textContent=failedSelectionWrites.has(selectionKey)?"Die Auswahl ist nur in diesem Tab gespeichert. Sichere die Dossier-Datei, um sie zu behalten.":temporary?
      "Dieser Browser erlaubt gerade keine dauerhafte Speicherung. Die Beilagen stehen nur in diesem Tab zur Verfügung.":
      managing?"Die Beilagen bleiben in diesem Browser gespeichert. Lade das ZIP-Archiv herunter, wenn du das Gerät wechselst.":selectionKey?"Deine Auswahl bleibt für dieses Dossier gespeichert, auch beim Sichern der Dossier-Datei.":"Einmal hinzufügen, in allen Dossiers dieses Browsers verwenden.";
    const rowsFragment=document.createDocumentFragment();
    if(interactive())attachments.forEach((a,index)=>{
      const li=document.createElement("li");li.dataset.attachmentId=a.id;li.toggleAttribute("data-selected",!managing&&selected.has(a.id));li.draggable=managing&&!busy&&!loading&&renameId!==a.id;
      const detail=document.createElement(managing?"div":"label");detail.className="pdf-attachment-detail";
      const check=document.createElement("input");check.type="checkbox";check.checked=selected.has(a.id);check.disabled=busy||loading;check.setAttribute("aria-label",a.name+" anhängen");
      check.addEventListener("change",()=>{if(check.checked)selected.add(a.id);else selected.delete(a.id);rememberOne(a,check.checked);render();notify();});
      const info=document.createElement("div");info.className="pdf-attachment-file";
      const name=document.createElement("strong"),extension=a.name.match(/\.pdf$/i);if(extension)name.append(a.name.slice(0,-extension[0].length),document.createElement("wbr"),extension[0]);else name.textContent=a.name;
      const count=document.createElement("small");count.textContent=managing?"("+pageLabel(a.pages)+", "+sizeLabel(a.size)+")":pageLabel(a.pages);
      if(managing){count.className="pdf-attachment-meta";info.append(name,document.createTextNode(" "),count);}else info.append(name,count);
      if(a.signed){const warning=document.createElement("small");warning.textContent="Digitale Signatur: Original behalten, die Signatur bleibt in der zusammengefügten Datei nicht gültig.";info.append(warning);}
      let content=li;
      if(managing){
        const order=positionControl(li,a,index);
        content=document.createElement("div");content.className="pdf-attachment-ticket-content";li.append(order,content);
      }else detail.append(check);
      detail.append(info);content.append(detail);
      const view=button("V",a.name+" ansehen",()=>void preview.open(a,view));
      view.classList.add("pdf-attachment-preview-button");
      if(!managing)li.append(view);
      if(managing){
      const actions=document.createElement("div");actions.className="pdf-attachment-actions";actions.append(view);
      const pencil=button("✎",a.name+" umbenennen",()=>{
        if(renameId===a.id){cancelRename(a.id);return;}
        deleteId=null;renameId=a.id;renameValue=a.name.replace(/\.pdf$/i,"");
        render();const field=list.querySelector(".pdf-attachment-rename input");field?.focus();field?.select();
      });pencil.classList.add("pdf-attachment-pencil");pencil.setAttribute("aria-expanded",String(renameId===a.id));
      actions.append(button("⇩",a.name+" einzeln sichern",()=>void saveOriginal(a)),pencil,
        button("×",a.name+" aus Sammlung entfernen",()=>{renameId=null;renameValue="";deleteId=a.id;render();list.querySelector(".pdf-attachment-confirm button:last-child")?.focus({preventScroll:true});}));
      content.append(actions);
      const sort=document.createElement("div");sort.className="pdf-attachment-sort";
      sort.append(button("↑",a.name+" nach oben",()=>void reorder(a.id,index-1),index===0),
        button("↓",a.name+" nach unten",()=>void reorder(a.id,index+1),index===attachments.length-1));
      li.append(sort);
      if(renameId===a.id){
        const panel=document.createElement("div");panel.className="pdf-attachment-rename";
        const label=document.createElement("label");label.textContent="Name der Beilage";
        const box=document.createElement("span");box.className="pdf-attachment-name-input";
        const field=document.createElement("input");field.type="text";field.value=renameValue;field.required=true;field.maxLength=250;field.disabled=busy||loading;field.setAttribute("aria-label","Name der Beilage");
        field.addEventListener("input",()=>{const value=field.value.replace(/\.pdf$/i,"");if(value!==field.value)field.value=value;renameValue=value;field.setCustomValidity("");});
        field.addEventListener("keydown",event=>{
          if(event.key==="Enter"){event.preventDefault();void saveRename(a.id,field);}
          if(event.key==="Escape"){event.preventDefault();event.stopPropagation();cancelRename(a.id);}
        });
        const suffix=document.createElement("span");suffix.className="pdf-attachment-fixed-extension";suffix.textContent=".pdf";suffix.id="pdf-attachment-fixed-extension";field.setAttribute("aria-describedby",suffix.id);
        box.append(field,suffix);label.append(box);
        panel.append(label,button("Abbrechen","Umbenennen abbrechen",()=>cancelRename(a.id)),button("Speichern","Beilage umbenennen speichern",()=>void saveRename(a.id,field)));
        content.append(panel);
      }
      if(deleteId===a.id){const confirm=document.createElement("div");confirm.className="pdf-attachment-confirm";const note=document.createElement("span");note.textContent="Aus der Sammlung und allen Dossiers entfernen? Die Originaldatei auf deinem Gerät bleibt erhalten.";confirm.append(note,button("Entfernen",a.name+" endgültig aus Sammlung entfernen",()=>void remove(a.id)),button("Abbrechen","Entfernen abbrechen",()=>{deleteId=null;render();list.querySelector('[data-attachment-id="'+a.id+'"] .pdf-attachment-remove')?.focus({preventScroll:true});}));content.append(confirm);}
      li.addEventListener("dragstart",event=>{if(busy||loading||renameId===a.id){event.preventDefault();return;}dragId=a.id;event.dataTransfer?.setData("text/plain",a.id);});
      li.addEventListener("dragover",event=>{if(dragId&&!busy&&!loading){event.preventDefault();li.classList.add("pdf-attachment-drop");}});
      li.addEventListener("dragleave",()=>li.classList.remove("pdf-attachment-drop"));
      li.addEventListener("drop",event=>{if(dragId){event.preventDefault();event.stopPropagation();void reorder(dragId,index);dragId=null;}});
      li.addEventListener("dragend",()=>{dragId=null;li.classList.remove("pdf-attachment-drop");});
      }
      rowsFragment.append(li);
    });
    if(interactive()&&!attachments.length&&!loading){const empty=document.createElement("p");empty.className="pdf-attachment-empty";empty.textContent=managing?"Noch keine Beilagen gespeichert.":"Noch keine Beilagen vorhanden.";rowsFragment.append(empty);}
    list.replaceChildren(rowsFragment);
    if(focus)[...list.querySelectorAll("input,button")].find(x=>x.getAttribute("aria-label")===focus&&!x.disabled&&(!focusId||x.closest("[data-attachment-id]")?.dataset.attachmentId===focusId))?.focus({preventScroll:true});
    const showLoading=loading&&!reordering;
    report.hidden=!showLoading&&!errors.length;
    report.replaceChildren();
    if(showLoading)report.append(document.createTextNode("Beilagen werden vorbereitet …"));
    if(errors.length){
      const messages=document.createElement("div");messages.className="pdf-attachment-messages";
      for(const error of errors){const line=document.createElement("p");line.textContent=error;messages.append(line);}
      report.append(messages);
      if(!showLoading){const close=button("×","Beilagenhinweise schliessen",()=>{errors=[];render();notify();(managing?add:manage).focus({preventScroll:true});});close.classList.add("pdf-attachment-status-dismiss");report.append(close);}
    }
    if(scrollPosition!==null)managerHost.scrollTop=scrollPosition;
    // Loading can disable the initially focused close button. Some browser
    // versions then focus the body. Keep focus in the active modal, without
    // stealing it from an attachment preview opened above the manager.
    if(managing&&manager.open&&!document.querySelector("#pdf-attachment-preview-dialog").open&&!manager.contains(document.activeElement)){
      const heading=manager.querySelector("h2");heading.tabIndex=-1;
      (managerClose.disabled?heading:managerClose).focus({preventScroll:true});
    }

  }
  async function load(files){
    if(loading||busy||!managing||!files.length)return;
    const token=generation;loading=true;errors=[];root.open=true;render();notify();
    try{
      const module=await url(),store=await getLibrary();await readRows(store,true);
      for(const source of files){
        if(token!==generation)return;
        let inputs;
        try{inputs=/\.zip$/i.test(source.name)?await (await import("./pdf-attachment-backup.mjs")).readAttachmentBackup(source):[source];}
        catch(error){if(token===generation)errors.push("«"+source.name+"»: "+error.message);continue;}
        for(const file of inputs){
        if(token!==generation)return;
        try{
          const a=await module.inspectAttachment(file);
          if(token!==generation)return;
          a.fingerprint=await fingerprintPdf(a.bytes);
          if(token!==generation)return;
          let meta;
          try{meta=await store.add(a);}
          catch{errors.push("«"+file.name+"» konnte nicht im Browser gespeichert werden. Prüfe den verfügbaren Speicher und versuche es erneut.");continue;}
          if(token!==generation)return;
          if(!attachments.some(x=>x.id===meta.id)){attachments.push(meta);if(!isAttachmentExcluded(meta,exclusionsFor(selectionKey)))selected.add(meta.id);}
          else errors.push("«"+file.name+"» ist bereits in deiner Sammlung. Deine Auswahl bleibt unverändert.");
        }catch(error){if(token===generation)errors.push(error.message);}
        }
      }
      if(token===generation){const rows=await store.list();if(token===generation){attachments=rows;refreshSelected();}}
    }catch{if(token===generation)errors.push("PDF-Beilagen konnten nicht vorbereitet werden. Lade die Seite neu und versuche es nochmals.");}
    finally{if(token===generation){loading=false;render();notify();}}
  }
  async function saveBackup(){
    if(loading||busy||!managing||!attachments.length)return;
    const token=generation,rows=attachments.slice();
    loading=true;render();notify();
    try{
      const {createAttachmentBackup,assertAttachmentBackupSize}=await import("./pdf-attachment-backup.mjs"),store=await getLibrary();
      assertAttachmentBackupSize(rows);
      const entries=[];
      for(const row of rows){if(token!==generation)return;entries.push({name:row.name,bytes:await store.read(row.id)});}
      const blob=createAttachmentBackup(entries);
      if(token===generation)saveDownload(blob,"cvcc-beilagen-"+new Date().toISOString().slice(0,10)+".zip");
    }catch(error){if(token===generation)errors.push(error.message||"Die Beilagen konnten nicht gesichert werden.");}
    finally{if(token===generation){loading=false;render();notify();backup.focus({preventScroll:true});}}
  }
  async function saveOriginal(row){
    if(loading||busy||!managing)return;
    const token=generation;loading=true;render();notify();
    try{
      const {safePdfName}=await import("./pdf-attachment-backup.mjs"),store=await getLibrary();
      const bytes=await store.read(row.id);
      if(token===generation)saveDownload(new Blob([bytes],{type:"application/pdf"}),safePdfName(row.name));
    }catch{if(token===generation)errors.push("«"+row.name+"» konnte nicht gesichert werden. Prüfe die Sammlung und versuche es erneut.");}
    finally{if(token===generation){loading=false;render();notify();list.querySelector('[data-attachment-id="'+row.id+'"] .pdf-attachment-actions button')?.focus({preventScroll:true});}}
  }
  backup.addEventListener("click",()=>void saveBackup());
  selectAll.addEventListener("click",()=>{
    if(loading||busy||managing)return;
    selected=state().count===attachments.length?new Set():new Set(attachments.map(a=>a.id));rememberSelection();render();notify();
  });
  async function refreshManager(){
    const token=generation;loading=true;render();notify();
    try{
      const store=await getLibrary(),rows=await readRows(store,true);if(token!==generation)return;
      const ids=new Set(rows.map(a=>a.id)),missing=[...selected].some(id=>!ids.has(id));
      const known=new Set(attachments.map(a=>a.id));
      const excluded=exclusionsFor(selectionKey);
      selected=new Set(rows.filter(a=>selectionKey?!isAttachmentExcluded(a,excluded):known.has(a.id)?selected.has(a.id):true).map(a=>a.id));attachments=rows;
      if(missing)errors.push("Eine zuvor gewählte Beilage wurde in einem anderen Fenster entfernt. Prüfe die Auswahl vor dem Download.");
      if(rows.some(a=>!known.has(a.id)))errors.push("Neue Beilagen aus einem anderen Fenster wurden hinzugefügt. Prüfe die Auswahl vor dem Download.");
    }catch{if(token===generation)errors.push("Die Beilagen konnten nicht aktualisiert werden. Versuche es erneut.");}
    finally{if(token===generation){loading=false;render();notify();}}
  }
  function openManager(trigger,fromExport){
    if(manager.open||busy||loading)return;
    managerTrigger=trigger;returnToExport=fromExport;wasExpanded=root.open;managing=true;
    managerHost.append(root);root.open=true;manager.showModal();render();
    if(fromExport)void refreshManager();else void begin();
  }
  function closeManager(){
    if(loading||busy)return;
    manager.close();
  }
  manage.addEventListener("click",()=>openManager(manage,true));
  libraryTrigger.addEventListener("click",()=>openManager(libraryTrigger,false));
  const homeTrigger=document.querySelector("#home-attachments");
  homeTrigger.addEventListener("click",()=>openManager(homeTrigger,false));
  managerClose.addEventListener("click",closeManager);
  manager.addEventListener("cancel",event=>{if(loading||busy)event.preventDefault();});
  manager.addEventListener("close",()=>{
    managing=false;renameId=null;renameValue="";deleteId=null;dragId=null;
    exportParent.insertBefore(root,exportNext);
    if(returnToExport){refreshSelected();root.open=wasExpanded;render();notify();}
    else reset();
    managerTrigger?.focus({preventScroll:true});managerTrigger=null;
  });
  add.addEventListener("click",()=>input.click());
  input.addEventListener("change",()=>{const files=[...input.files];input.value="";void load(files);});
  root.addEventListener("dragover",event=>{if(managing&&!busy&&!loading&&event.dataTransfer?.types.includes("Files"))event.preventDefault();});
  root.addEventListener("drop",event=>{if(managing&&event.dataTransfer?.files.length){event.preventDefault();void load([...event.dataTransfer.files]);}});
  function reset(){generation++;reordering=false;attachments=[];selected=new Set();errors=[];input.value="";loading=false;dragId=null;deleteId=null;renameId=null;renameValue="";selectionKey=null;root.open=false;render();}
  function sync({available:nextAvailable,include,busy:locked}){
    const changed=available!==nextAvailable||enabled!==include||busy!==locked;
    available=nextAvailable;enabled=include;busy=locked;
    if(changed)render();
  }
  async function verifySelection(chosen){
    if(!selectionKey||temporary||failedSelectionWrites.has(selectionKey))return true;
    const token=generation;
    let rows;
    try{rows=await (await getLibrary()).list();}
    catch{if(chosen.length)throw Error("Die Beilagen konnten nicht geprüft werden. Öffne die Beilagenverwaltung erneut oder lade das Dossier ohne Beilagen herunter.");return true;}
    if(token!==generation)return false;
    const excluded=exclusionsFor(selectionKey),current=rows.filter(a=>!isAttachmentExcluded(a,excluded));
    if(signature(rows)===signature(attachments)&&signature(current)===signature(chosen))return true;
    attachments=rows;selected=new Set(current.map(a=>a.id));root.open=true;
    errors.push("Die Beilagen oder ihre Auswahl wurden in einem anderen Fenster geändert. Prüfe die aktuelle Auswahl und starte den Download erneut.");
    render();notify();
    return false;
  }
  async function append(blob,chosen){
    if(!chosen.length)return blob;
    let module;
    try{module=await url();}catch{throw Error("PDF-Beilagen konnten nicht vorbereitet werden. Lade die Seite neu und versuche es nochmals.");}
    const store=await getLibrary(),files=[];
    for(const attachment of chosen){
      try{files.push({...attachment,bytes:await store.read(attachment.id)});}
      catch{throw Error("«"+attachment.name+"» ist nicht mehr in der Sammlung. Öffne das Download-Fenster erneut.");}
    }
    return module.appendPdfAttachments(blob,files);
  }
  async function assertDeviceTransferReady(){
    await getLibrary();
    if(temporary||failedSelectionWrites.size)throw Error("Ein Teil deiner Beilagen oder ihrer Auswahl ist nur vorübergehend in diesem Tab gespeichert. Sichere die Beilagen einzeln, bevor du den Browser wechselst.");
  }
  return {assertDeviceTransferReady,state,begin,reset,sync,selection,verifySelection,append,copySelection,forgetSelection,restoreSelection,ensureSelection,exportSelections};
}
