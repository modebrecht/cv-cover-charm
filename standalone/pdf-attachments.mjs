// Optional, temporary attachments belong only to the open export dialog.
// No attachment bytes or filenames are retained in browser storage or sent
// to a server. Resetting the dialog always releases the current selection.
export function connectPdfAttachments(root,onChange){
  const input=root.querySelector("#pdf-attachments-input");
  const add=root.querySelector("#pdf-attachments-add");
  const list=root.querySelector("#pdf-attachments-list");
  const summary=root.querySelector("#pdf-attachments-summary");
  const report=root.querySelector("#pdf-attachments-status");
  const unsupported=root.querySelector("#pdf-attachments-other-format");
  let attachments=[],errors=[],loading=false,enabled=false,busy=false,generation=0,dragId=0,sequence=0;
  let modeEnabled=false;
  const url=()=>import("./pdf-merge.mjs");
  function state(){return {loading,count:attachments.length,pages:attachments.reduce((n,a)=>n+a.pages,0)};}
  function notify(){onChange(state());}
  function button(label,aria,fn,disabled=false){
    const b=document.createElement("button");b.type="button";b.textContent=label;b.setAttribute("aria-label",aria);b.title=aria;b.disabled=disabled||busy||loading;b.addEventListener("click",fn);return b;
  }
  function reorder(id,index){
    if(busy||loading||!enabled)return;
    const previous=attachments.findIndex(a=>a.id===id);
    if(previous<0||index<0||index>=attachments.length||previous===index)return;
    const focused=document.activeElement?.getAttribute("aria-label");
    const [item]=attachments.splice(previous,1);attachments.splice(index,0,item);render();notify();
    if(focused)[...list.querySelectorAll("button")].find(el=>el.getAttribute("aria-label")===focused&&!el.disabled)?.focus({preventScroll:true});
  }
  function render(){
    const {count,pages}=state();
    summary.textContent=count?count+(count===1?" Beilage":" Beilagen")+" · "+pages+(pages===1?" Seite":" Seiten"):"PDF-Dateien anhängen (optional)";
    add.disabled=busy||loading||!enabled;input.disabled=add.disabled;
    root.querySelector("#pdf-attachments-controls").hidden=!enabled;
    unsupported.hidden=enabled||count===0;
    root.hidden=!modeEnabled&&count===0;
    list.replaceChildren();
    if(enabled)attachments.forEach((a,index)=>{
      const li=document.createElement("li");li.dataset.attachmentId=String(a.id);li.draggable=!busy&&!loading;
      const detail=document.createElement("div");detail.className="pdf-attachment-detail";
      const name=document.createElement("strong");name.textContent=a.name;
      const pageCount=document.createElement("small");pageCount.textContent=a.pages+(a.pages===1?" Seite":" Seiten");detail.append(name,pageCount);
      if(a.signed){const warning=document.createElement("small");warning.textContent="Digitale Signatur: Original behalten, die Signatur bleibt in der zusammengefügten Datei nicht gültig.";detail.append(warning);}
      const actions=document.createElement("div");actions.className="pdf-attachment-actions";
      actions.append(button("↑",a.name+" nach oben",()=>reorder(a.id,index-1),index===0),
        button("↓",a.name+" nach unten",()=>reorder(a.id,index+1),index===attachments.length-1),
        button("×",a.name+" entfernen",()=>{attachments=attachments.filter(x=>x.id!==a.id);render();notify();}));
      li.append(detail,actions);
      li.addEventListener("dragstart",event=>{if(busy||loading){event.preventDefault();return;}dragId=a.id;event.dataTransfer?.setData("text/plain",String(a.id));});
      li.addEventListener("dragover",event=>{if(dragId&&!busy&&!loading){event.preventDefault();li.classList.add("pdf-attachment-drop");}});
      li.addEventListener("dragleave",()=>li.classList.remove("pdf-attachment-drop"));
      li.addEventListener("drop",event=>{if(dragId){event.preventDefault();event.stopPropagation();reorder(dragId,index);dragId=0;}});
      li.addEventListener("dragend",()=>{dragId=0;li.classList.remove("pdf-attachment-drop");});
      list.append(li);
    });
    report.hidden=!loading&&!errors.length;
    report.replaceChildren();
    if(loading)report.append(document.createTextNode("PDF-Dateien werden geprüft …"));
    for(const error of errors){const line=document.createElement("p");line.textContent=error;report.append(line);}
  }
  async function load(files){
    if(loading||busy||!enabled||!files.length)return;
    const token=generation;loading=true;errors=[];root.open=true;render();notify();
    try{
      const module=await url();
      for(const file of files){
        if(token!==generation)return;
        try{
          const a=await module.inspectAttachment(file);
          if(token!==generation)return;
          attachments.push({...a,id:++sequence});
        }catch(error){if(token===generation)errors.push(error.message);}
      }
    }catch{if(token===generation)errors.push("PDF-Beilagen konnten nicht vorbereitet werden. Lade die Seite neu und versuche es nochmals.");}
    finally{if(token===generation){loading=false;render();notify();}}
  }
  add.addEventListener("click",()=>input.click());
  input.addEventListener("change",()=>{const files=[...input.files];input.value="";void load(files);});
  root.addEventListener("dragover",event=>{if(enabled&&!busy&&!loading&&event.dataTransfer?.types.includes("Files"))event.preventDefault();});
  root.addEventListener("drop",event=>{if(enabled&&event.dataTransfer?.files.length){event.preventDefault();void load([...event.dataTransfer.files]);}});
  function reset(){generation++;attachments=[];errors=[];input.value="";loading=false;dragId=0;root.open=false;render();}
  function sync({available,include,busy:locked}){
    const changed=modeEnabled!==available||enabled!==include||busy!==locked;
    modeEnabled=available;enabled=include;busy=locked;
    if(changed)render();
  }
  async function append(blob,selected){
    if(!selected.length)return blob;
    let module;
    try{module=await url();}catch{throw Error("PDF-Beilagen konnten nicht vorbereitet werden. Lade die Seite neu und versuche es nochmals.");}
    return module.appendPdfAttachments(blob,selected);
  }
  return {state,reset,sync,selection:()=>attachments.slice(),append};
}
