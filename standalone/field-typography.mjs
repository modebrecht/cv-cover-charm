// Main field identities are semantic, never chosen by matching visible values.
// Stored entries use the existing dossier fieldTypography v1 sidecar.
export const cvPersonFieldIds={vorname:"cv.person.firstName",nachname:"cv.person.lastName",untertitel:"cv.person.subtitle",adresse:"cv.person.address",plzOrt:"cv.person.place",telefon:"cv.person.phone",email:"cv.person.email",geburtsdatum:"cv.person.geburtsdatum",geburtsort:"cv.person.geburtsort",heimatort:"cv.person.heimatort",nationalitaet:"cv.person.nationalitaet"};
export const letterFieldIds={absenderName:"letter.sender.name",absenderAdresse:"letter.sender.address",absenderPlzOrt:"letter.sender.place",absenderTelefon:"letter.sender.phone",absenderEmail:"letter.sender.email",empfaengerFirma:"letter.recipient.company",empfaengerName:"letter.recipient.name",empfaengerAdresse:"letter.recipient.address",empfaengerPlzOrt:"letter.recipient.place",ort:"letter.date.place",datum:"letter.date.value",betreff:"letter.subject",anrede:"letter.salutation",text:"letter.body",gruss:"letter.closing",unterschrift:"letter.signature"};
const entryRole={zeit:"date",titel:"title",ort:"place",beschreibung:"description",name:"name",niveau:"level",funktion:"role",kontakt:"contact",email:"email",zusatz:"extra"};
const keys=["bold","italic","underline"],norm=v=>String(v??"").replace(/\s+/g," ").trim();
export function semanticListIds(length,saved){
 const used=new Set();return Array.from({length},(_,i)=>{const raw=typeof saved?.[i]==="string"?saved[i].trim():"";let id=raw&&!used.has(raw)?raw:String(i);while(used.has(id))id="line:"+id;used.add(id);return id;});
}
export function cvRowFieldId(section,row,index,key,data){
 if(["hobbys","staerken"].includes(section))return "cv.entry."+section+":"+semanticListIds(data[section]?.length??index+1,data.lineIds?.[section])[index];
 return typeof row?.id==="string"&&row.id.trim()&&entryRole[key]?"cv.entry."+section+":"+row.id+"."+entryRole[key]:null;
}
export function fieldStyles(project,scope){
 const styles={};for(const entry of Object.values(project?.fieldTypography?.[scope]??{})){
  const id=entry?.fieldId;if(typeof id!=="string"||!id.startsWith(scope+"."))continue;
  const valid={};for(const k of keys)if(typeof entry.style?.[k]==="boolean")valid[k]=entry.style[k];
  if(keys.some(k=>Object.hasOwn(valid,k)))styles[id]={...styles[id],...valid};
 }
 return styles;
}
export function editFieldTypography(project,scope,meta,next){
 const id=meta.fieldId;if(!["cv","letter"].includes(scope)||typeof id!=="string"||!id.startsWith(scope+"."))return project;
 const prior=project.fieldTypography??{version:1,cv:{},letter:{}},bucket={...prior[scope]};
 // Remove only the matching stable field; never overwrite anonymous or other entries.
 for(const [key,entry] of Object.entries(bucket))if(entry.fieldId===id)delete bucket[key];
 const style=Object.fromEntries(keys.filter(k=>typeof next?.[k]==="boolean").map(k=>[k,next[k]]));
 if(Object.keys(style).length)bucket["field:"+scope+":"+id]={section:norm(meta.section),label:norm(meta.label),value:norm(meta.value),fieldId:id,style};
 const result={...project,fieldTypography:{...prior,version:1,[scope]:bucket}};
 return result;
}
export function styleField(el,id,styles){
 if(!el||!id)return el;
 el.dataset.dossierFieldId=id;
 const s=styles?.[id];
 if(!s)return el;
 if(typeof s.bold==="boolean")el.style.setProperty("font-weight",s.bold?"700":"400","important");
 if(typeof s.italic==="boolean")el.style.setProperty("font-style",s.italic?"italic":"normal","important");
 if(typeof s.underline==="boolean")el.style.setProperty("text-decoration",s.underline?"underline":"none","important");
 return el;
}
/** Keep the stock DOM text node unchanged unless an individual run is styled.
 * Styled fields are separate inline runs, preserving their actual separators. */
export function styleFieldRuns(el,runs,styles,separator=" "){
 if(!el||!runs.some(r=>styles?.[r.id]))return;
 el.replaceChildren();runs.filter(r=>r.text?.trim()).forEach((r,i)=>{
    if(i)el.append(document.createTextNode(separator));
    const span=document.createElement("span");span.textContent=r.text;styleField(span,r.id,styles);el.append(span);
 });
}
export function mountFieldTypography({getProject,save,refresh,root}){
 const toolbar=document.createElement("div");toolbar.className="standalone-field-toolbar";toolbar.dataset.dossierFieldSelectionToolbar="";toolbar.setAttribute("role","toolbar");toolbar.setAttribute("aria-label","Textfeld formatieren");toolbar.hidden=true;document.body.append(toolbar);
 let active=null,selection=null,frame=0,suppressed=null;
 const buttons=[];
 for(const [key,label,text] of [["clear","Feldformatierung entfernen","Text"],["bold","Fett","B"],["italic","Kursiv","I"],["underline","Unterstrichen","U"]]){
  const b=document.createElement("button");b.type="button";b.textContent=text;b.dataset.fieldStyle=key;b.setAttribute("aria-label",label);if(key!=="clear")b.setAttribute("aria-pressed","false");toolbar.append(b);buttons.push(b);
  b.addEventListener("pointerdown",e=>e.preventDefault());
  b.addEventListener("click",()=>{
    const el=active;if(!el?.isConnected||!selection)return;
    const scope=el.closest("[data-editor-part]")?.dataset.editorPart,id=el.dataset.dossierFieldId;
    if(!scope||!id)return;
    const state=getProject(),styles=fieldStyles(state,scope),prior=styles[id]??{};
    const label=(el.labels?.[0]?.textContent??el.getAttribute("aria-label")??"Textfeld");
    const summary=el.closest("[data-editor-section]")?.querySelector("summary");const section=summary?.querySelector(".cover-form-caption")?.textContent??summary?.textContent?.replace(/\s*\(\d+\)$/,"")??scope;
    const next=key==="clear"?null:{...prior,[key]:prior[key]!==true};
    const updated=editFieldTypography(state,scope,{fieldId:id,section,label,value:el.value},next);
    save(updated,"Feldformatierung im Browser gespeichert.",{historyReason:"Vor Feldformatierung"});refresh();syncInputs();
    if(el.isConnected){el.focus({preventScroll:true});try{el.setSelectionRange(selection.start,selection.end);}catch{}}
    schedule();
  });
 }
 function control(el){return el?.matches?.("input[data-dossier-field-id],textarea[data-dossier-field-id]")&&root.contains(el)&&!el.readOnly&&typeof el.selectionStart==="number";}
 function syncInputs(){
   const project=getProject();
   for(const el of root.querySelectorAll("input[data-dossier-field-id],textarea[data-dossier-field-id]")){
    const scope=el.closest("[data-editor-part]")?.dataset.editorPart;
    for(const prop of ["font-weight","font-style","text-decoration"])el.style.removeProperty(prop);
    styleField(el,el.dataset.dossierFieldId,fieldStyles(project,scope));
   }
 }
 function read(){
  frame=0;const el=document.activeElement;
  if(!control(el)){if(!toolbar.contains(el)){toolbar.hidden=true;active=null;}return;}
  const start=el.selectionStart,end=el.selectionEnd;
  if(start===end||!el.value.slice(start,end).trim()){toolbar.hidden=true;active=null;suppressed=null;return;}
  if(suppressed?.el===el&&suppressed.start===start&&suppressed.end===end){toolbar.hidden=true;return;}suppressed=null;
  const visible=el.getBoundingClientRect(),scrollBox=el.closest("[data-editor-form-scroll]")?.getBoundingClientRect();
  if(scrollBox&&(visible.bottom<=scrollBox.top||visible.top>=scrollBox.bottom)){toolbar.hidden=true;return;}
  const scope=el.closest("[data-editor-part]")?.dataset.editorPart;
  if(!["cv","letter"].includes(scope)){toolbar.hidden=true;return;}
  active=el;selection={start,end};
  const state=fieldStyles(getProject(),scope)[el.dataset.dossierFieldId]??{};
  toolbar.dataset.dossierFieldScope=scope;toolbar.dataset.dossierFieldKey=el.dataset.dossierFieldId;
  for(const b of buttons)if(b.dataset.fieldStyle!=="clear")b.setAttribute("aria-pressed",String(state[b.dataset.fieldStyle]===true));
  const r=el.getBoundingClientRect();toolbar.hidden=false;
  const width=toolbar.offsetWidth,height=toolbar.offsetHeight;
  toolbar.style.left=Math.max(8,Math.min(window.innerWidth-width-8,r.left+(r.width-width)/2))+"px";
  toolbar.style.top=Math.max(8,Math.min(window.innerHeight-height-8,r.top>=height+10?r.top-height-6:r.bottom+6))+"px";
 }
 function schedule(){if(!frame)frame=requestAnimationFrame(read);}
 for(const ev of ["focusin","select","keyup","pointerup","selectionchange"])document.addEventListener(ev,schedule,true);
 document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!toolbar.hidden){suppressed=active&&selection?{el:active,...selection}:null;toolbar.hidden=true;active=null;}},true);
 window.addEventListener("resize",schedule);window.addEventListener("scroll",schedule,true);
 const observer=new MutationObserver(()=>{syncInputs();schedule();});observer.observe(root,{childList:true,subtree:true});
 syncInputs();return {syncInputs,schedule};
}
