import {openPdfAttachmentLibrary,createTemporaryPdfAttachmentLibrary} from "./pdf-attachment-library.mjs";

// Temporarily-selected PDFs come from a persistent browser-only collection.
// A new download dialog selects all saved attachments by default.
export function connectPdfAttachments(root,onChange,storageKey){
  const input=root.querySelector("#pdf-attachments-input");
  const add=root.querySelector("#pdf-attachments-add");
  const list=root.querySelector("#pdf-attachments-list");
  const summary=root.querySelector("#pdf-attachments-summary");
  const report=root.querySelector("#pdf-attachments-status");
  const unsupported=root.querySelector("#pdf-attachments-other-format");
  const privacy=root.querySelector(".pdf-attachment-privacy");
  let attachments=[],selected=new Set(),errors=[],loading=false,enabled=false,busy=false,generation=0,dragId=null,deleteId=null,available=false;
  let libraryPromise,library,temporary=false,renameId=null,renameValue="";
  const url=()=>import("./pdf-merge.mjs");
  const pageLabel=n=>n+(n===1?" Seite":" Seiten");
  function selection(){return attachments.filter(a=>selected.has(a.id));}
  function state(){const chosen=selection();return {loading,count:chosen.length,total:attachments.length,pages:chosen.reduce((n,a)=>n+a.pages,0)};}
  function notify(){onChange(state());}
  function button(label,aria,fn,disabled=false){
    const b=document.createElement("button");b.type="button";b.textContent=label;
    const paths={"↑":"M12 19V5m-6 6 6-6 6 6","↓":"M12 5v14m-6-6 6 6 6-6","×":"M6 6l12 12M18 6 6 18","✎":"M12 20H4v-4L15.5 4.5a2 2 0 0 1 3 3L7 19M14 6l4 4"};
    if(paths[label]){
      const icon=document.createElementNS("http://www.w3.org/2000/svg","svg");icon.setAttribute("viewBox","0 0 24 24");icon.setAttribute("aria-hidden","true");icon.setAttribute("fill","none");icon.setAttribute("stroke","currentColor");icon.setAttribute("stroke-width","1.8");icon.setAttribute("stroke-linecap","round");icon.setAttribute("stroke-linejoin","round");
      const path=document.createElementNS(icon.namespaceURI,"path");path.setAttribute("d",paths[label]);icon.append(path);b.replaceChildren(icon);
      if(label==="×")b.classList.add("pdf-attachment-remove");
    }b.setAttribute("aria-label",aria);b.title=aria;b.disabled=disabled||busy||loading;b.addEventListener("click",fn);return b;
  }
  async function getLibrary(){
    if(!libraryPromise)libraryPromise=openPdfAttachmentLibrary(storageKey).catch(()=>{temporary=true;return createTemporaryPdfAttachmentLibrary();});
    library=await libraryPromise;return library;
  }
  async function begin(){
    reset();
    const token=generation;loading=true;render();notify();
    try{
      const store=await getLibrary();const rows=await store.list();
      if(token!==generation)return;
      attachments=rows;selected=new Set(rows.map(a=>a.id));
      if(rows.length)root.open=true;
    }catch{if(token===generation){errors.push("Gespeicherte Beilagen konnten nicht gelesen werden. Öffne das Download-Fenster erneut.");}}
    finally{if(token===generation){loading=false;render();notify();}}
  }
  async function reorder(id,index){
    if(busy||loading||!enabled)return;
    const prev=attachments.findIndex(a=>a.id===id);if(prev<0||index<0||index>=attachments.length||prev===index)return;
    const focus=document.activeElement?.getAttribute("aria-label"),token=generation;
    const order=attachments.slice(),[item]=order.splice(prev,1);order.splice(index,0,item);
    loading=true;render();notify();
    try{const rows=await library.reorder(order.map(a=>a.id));if(token===generation)attachments=rows;}
    catch{if(token===generation)errors.push("Die neue Reihenfolge konnte nicht gespeichert werden.");}
    finally{if(token===generation){loading=false;render();notify();if(focus)[...list.querySelectorAll("button")].find(el=>el.getAttribute("aria-label")===focus&&!el.disabled)?.focus({preventScroll:true});}}
  }
  async function remove(id){
    if(busy||loading||!enabled)return;
    const token=generation,attachment=attachments.find(a=>a.id===id);
    loading=true;deleteId=null;render();notify();
    try{await library.remove(id);if(token===generation){attachments=attachments.filter(a=>a.id!==id);selected.delete(id);}}
    catch{if(token===generation)errors.push("«"+attachment?.name+"» konnte nicht aus der Sammlung entfernt werden.");}
    finally{if(token===generation){loading=false;render();notify();}}
  }
  function focusRename(id){
    list.querySelector('[data-attachment-id="'+id+'"] .pdf-attachment-pencil')?.focus({preventScroll:true});
  }
  function cancelRename(id){renameId=null;renameValue="";render();focusRename(id);}
  async function saveRename(id,field){
    if(busy||loading||!enabled||renameId!==id)return;
    const value=field.value.trim().replace(/\.pdf$/i,"").trim();
    if(!value){field.setCustomValidity("Gib einen Namen für die Beilage ein.");field.reportValidity();return;}
    const name=value+".pdf",token=generation,previous=attachments.find(a=>a.id===id);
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
  function render(){
    const {count,total,pages}=state(),focus=list.contains(document.activeElement)?document.activeElement.getAttribute("aria-label"):null;
    summary.textContent=(total?count+" von "+total+" "+(total===1?"Beilage":"Beilagen")+" · "+pageLabel(pages):"Optional")+(errors.length?" · "+errors.length+(errors.length===1?" Hinweis":" Hinweise"):"");
    summary.toggleAttribute("data-warning",errors.length>0);
    add.disabled=busy||loading||!enabled;input.disabled=add.disabled;
    root.querySelector("#pdf-attachments-controls").hidden=!enabled;
    unsupported.hidden=enabled||total===0;root.hidden=!available||(!enabled&&!total);
    privacy.textContent=temporary?
      "Dieser Browser erlaubt gerade keine dauerhafte Speicherung. Die Beilagen stehen nur in diesem Tab zur Verfügung.":
      "Einmal hinzufügen, in allen Dossiers dieses Browsers verwenden.";
    list.replaceChildren();
    if(enabled)attachments.forEach((a,index)=>{
      const li=document.createElement("li");li.dataset.attachmentId=a.id;li.toggleAttribute("data-selected",selected.has(a.id));li.draggable=!busy&&!loading&&renameId!==a.id;
      const detail=document.createElement("label");detail.className="pdf-attachment-detail";
      const check=document.createElement("input");check.type="checkbox";check.checked=selected.has(a.id);check.disabled=busy||loading;check.setAttribute("aria-label",a.name+" anhängen");
      check.addEventListener("change",()=>{if(check.checked)selected.add(a.id);else selected.delete(a.id);render();notify();});
      const info=document.createElement("div");info.className="pdf-attachment-file";
      const name=document.createElement("strong");name.textContent=a.name;
      const count=document.createElement("small");count.textContent=pageLabel(a.pages);info.append(name,count);
      if(a.signed){const warning=document.createElement("small");warning.textContent="Digitale Signatur: Original behalten, die Signatur bleibt in der zusammengefügten Datei nicht gültig.";info.append(warning);}
      detail.append(check,info);
      const actions=document.createElement("div");actions.className="pdf-attachment-actions";
      const pencil=button("✎",a.name+" umbenennen",()=>{
        if(renameId===a.id){cancelRename(a.id);return;}
        deleteId=null;renameId=a.id;renameValue=a.name;
        render();const field=list.querySelector(".pdf-attachment-rename input");field?.focus();field?.select();
      });pencil.classList.add("pdf-attachment-pencil");pencil.setAttribute("aria-expanded",String(renameId===a.id));
      actions.append(pencil,button("↑",a.name+" nach oben",()=>void reorder(a.id,index-1),index===0),
        button("↓",a.name+" nach unten",()=>void reorder(a.id,index+1),index===attachments.length-1),
        button("×",a.name+" aus Sammlung entfernen",()=>{renameId=null;renameValue="";deleteId=a.id;render();}));
      li.append(detail,actions);
      if(renameId===a.id){
        const panel=document.createElement("div");panel.className="pdf-attachment-rename";
        const label=document.createElement("label");label.textContent="Name der Beilage";
        const box=document.createElement("span");box.className="pdf-attachment-name-input";
        const field=document.createElement("input");field.type="text";field.value=renameValue;field.required=true;field.maxLength=250;field.disabled=busy||loading;field.setAttribute("aria-label","Name der Beilage");
        field.addEventListener("input",()=>{renameValue=field.value;field.setCustomValidity("");});
        field.addEventListener("keydown",event=>{
          if(event.key==="Enter"){event.preventDefault();void saveRename(a.id,field);}
          if(event.key==="Escape"){event.preventDefault();event.stopPropagation();cancelRename(a.id);}
        });
        box.append(field);label.append(box);
        panel.append(label,button("Abbrechen","Umbenennen abbrechen",()=>cancelRename(a.id)),button("Speichern","Beilage umbenennen speichern",()=>void saveRename(a.id,field)));
        li.append(panel);
      }
      if(deleteId===a.id){const confirm=document.createElement("div");confirm.className="pdf-attachment-confirm";const note=document.createElement("span");note.textContent="Aus der Sammlung entfernen? Die Originaldatei bleibt erhalten.";confirm.append(note,button("Entfernen",a.name+" endgültig aus Sammlung entfernen",()=>void remove(a.id)),button("Abbrechen","Entfernen abbrechen",()=>{deleteId=null;render();}));li.append(confirm);}
      li.addEventListener("dragstart",event=>{if(busy||loading||renameId===a.id){event.preventDefault();return;}dragId=a.id;event.dataTransfer?.setData("text/plain",a.id);});
      li.addEventListener("dragover",event=>{if(dragId&&!busy&&!loading){event.preventDefault();li.classList.add("pdf-attachment-drop");}});
      li.addEventListener("dragleave",()=>li.classList.remove("pdf-attachment-drop"));
      li.addEventListener("drop",event=>{if(dragId){event.preventDefault();event.stopPropagation();void reorder(dragId,index);dragId=null;}});
      li.addEventListener("dragend",()=>{dragId=null;li.classList.remove("pdf-attachment-drop");});
      list.append(li);
    });
    if(focus)[...list.querySelectorAll("input,button")].find(x=>x.getAttribute("aria-label")===focus&&!x.disabled)?.focus({preventScroll:true});
    report.hidden=!loading&&!errors.length;
    report.replaceChildren();
    if(loading)report.append(document.createTextNode("Beilagen werden vorbereitet …"));
    if(errors.length){
      const messages=document.createElement("div");messages.className="pdf-attachment-messages";
      for(const error of errors){const line=document.createElement("p");line.textContent=error;messages.append(line);}
      report.append(messages);
      if(!loading){const close=button("×","Beilagenhinweise schliessen",()=>{errors=[];render();notify();add.focus({preventScroll:true});});close.classList.add("pdf-attachment-status-dismiss");report.append(close);}
    }
  }
  async function load(files){
    if(loading||busy||!enabled||!files.length)return;
    const token=generation;loading=true;errors=[];root.open=true;render();notify();
    try{
      const module=await url(),store=await getLibrary();
      for(const file of files){
        if(token!==generation)return;
        try{
          const a=await module.inspectAttachment(file);
          if(token!==generation)return;
          if(globalThis.crypto?.subtle)try{const digest=await crypto.subtle.digest("SHA-256",a.bytes);a.fingerprint=[...new Uint8Array(digest)].map(v=>v.toString(16).padStart(2,"0")).join("");}catch{}
          if(token!==generation)return;
          let meta;
          try{meta=await store.add(a);}
          catch{errors.push("«"+file.name+"» konnte nicht im Browser gespeichert werden. Prüfe den verfügbaren Speicher und versuche es erneut.");continue;}
          if(token!==generation)return;
          if(!attachments.some(x=>x.id===meta.id))attachments.push(meta);
          selected.add(meta.id);
        }catch(error){if(token===generation)errors.push(error.message);}
      }
      if(token===generation){const rows=await store.list();if(token===generation)attachments=rows;}
    }catch{if(token===generation)errors.push("PDF-Beilagen konnten nicht vorbereitet werden. Lade die Seite neu und versuche es nochmals.");}
    finally{if(token===generation){loading=false;render();notify();}}
  }
  add.addEventListener("click",()=>input.click());
  input.addEventListener("change",()=>{const files=[...input.files];input.value="";void load(files);});
  root.addEventListener("dragover",event=>{if(enabled&&!busy&&!loading&&event.dataTransfer?.types.includes("Files"))event.preventDefault();});
  root.addEventListener("drop",event=>{if(enabled&&event.dataTransfer?.files.length){event.preventDefault();void load([...event.dataTransfer.files]);}});
  function reset(){generation++;attachments=[];selected=new Set();errors=[];input.value="";loading=false;dragId=null;deleteId=null;renameId=null;renameValue="";root.open=false;render();}
  function sync({available:nextAvailable,include,busy:locked}){
    const changed=available!==nextAvailable||enabled!==include||busy!==locked;
    available=nextAvailable;enabled=include;busy=locked;
    if(changed)render();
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
  return {state,begin,reset,sync,selection,append};
}
