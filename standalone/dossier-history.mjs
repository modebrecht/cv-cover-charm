/* Bounded, local, per-document version history. Portraits and attached
 * pictures stay current; project JSON and exported files never contain this. */
import {CV_LISTS} from "./project.mjs";
const PARTS=["cover","cv","letter"],LIMIT=30,MAX_BYTES=1024*1024,BURST_MS=4500;
const own=(o,k)=>Object.hasOwn(o??{},k);
function stateFor(model,part){
  if(!model?.[part])return null;
  const document=structuredClone(model[part]);
  if(part==="cover"&&document.data)delete document.data.foto;
  if(part==="cv"&&document.data?.person)delete document.data.person.foto;
  if(part==="letter"&&document.data)delete document.data.images;
  const effectiveChrome=part!=="cover" && model.chrome
    ? model.chrome.sync!==false ? model.chrome.shared : model.chrome[part] : undefined;
  return {document,...(part!=="cover"?{fieldTypography:structuredClone(model.fieldTypography?.[part]??{})}:{}),...(own(model.pageMargins,part)?{margins:structuredClone(model.pageMargins[part])}:{}),
    ...(effectiveChrome?{chrome:{version:1,scope:part,options:structuredClone(effectiveChrome)}}:
       own(model.chrome,part)?{chrome:structuredClone(model.chrome[part])}:{})};
}
function changedPaths(a,b,path="",out=[]){
  if(out.length>=4||JSON.stringify(a)===JSON.stringify(b))return out;
  if(!a||!b||typeof a!=="object"||typeof b!=="object"||Array.isArray(a)!==Array.isArray(b)||
    (Array.isArray(a)&&a.length!==b.length)){out.push(path);return out;}
  for(const key of new Set([...Object.keys(a),...Object.keys(b)])){
    changedPaths(a[key],b[key],path?path+"."+key:key,out);
    if(out.length>=4)break;
  }
  return out;
}
// CV versions should say which rubric changed instead of repeating
// "Lebenslaufangaben". Compare actual saved rows, not arbitrary field values.
const cvLabel=(data,key)=>{
  if(key==="person")return "Persönliche Angaben";
  if(key.startsWith("custom:"))return String(data.customSections?.find(s=>"custom:"+s.id===key)?.title||"Eigene Rubrik").slice(0,80);
  return String(data.labels?.[key]||CV_LISTS[key]?.[0]||key).slice(0,80);
};
const rowName={zeit:"Zeitraum",titel:"Titel",ort:"Ort / Name",beschreibung:"Ergänzung",name:"Name",niveau:"Niveau",funktion:"Funktion",kontakt:"Kontakt",email:"E-Mail",zusatz:"Zusatz"};
function rowHistory(name,a,b){
  if(!Array.isArray(a)||!Array.isArray(b)||JSON.stringify(a)===JSON.stringify(b))return null;
  if(b.length>a.length)return name+": "+(b.length-a.length===1?"Eintrag":(b.length-a.length)+" Einträge")+" hinzugefügt";
  if(b.length<a.length)return name+": "+(a.length-b.length===1?"Eintrag":(a.length-b.length)+" Einträge")+" entfernt";
  if(JSON.stringify(a.map(v=>JSON.stringify(v)).sort())===JSON.stringify(b.map(v=>JSON.stringify(v)).sort()))return name+": Einträge neu angeordnet";
  const indexes=a.map((v,i)=>JSON.stringify(v)!==JSON.stringify(b[i])?i:-1).filter(i=>i>=0);
  if(indexes.length!==1)return name+": Einträge geändert";
  const i=indexes[0],old=a[i],next=b[i];
  const fields=old&&next&&typeof old==="object"&&typeof next==="object"?changedKeys(old,next):[];
  return name+": Eintrag "+(i+1)+(fields.length===1&&rowName[fields[0]]?" – "+rowName[fields[0]]+" geändert":" geändert");
}
function cvHistoryLabel(beforeDoc,afterDoc){
  if(!beforeDoc?.data||!afterDoc?.data)return null;
  const withoutPhoto=d=>{const copy={...d,person:{...d.person}};delete copy.person.foto;return copy;};
  const a=withoutPhoto(beforeDoc.data),b=withoutPhoto(afterDoc.data);
  const changed=changedKeys(a,b);
  if(!changed.length)return null;
  const rowKeys=Object.keys(CV_LISTS).filter(k=>changed.includes(k));
  if(rowKeys.length===1&&changed.length===1)return rowHistory(cvLabel(b,rowKeys[0]),a[rowKeys[0]],b[rowKeys[0]]);
  if(changed.includes("customSections")){
    const old=Array.isArray(a.customSections)?a.customSections:[],next=Array.isArray(b.customSections)?b.customSections:[];
    const added=next.filter(x=>!old.some(y=>y.id===x.id)&&x.id!=="familie"),removed=old.filter(x=>!next.some(y=>y.id===x.id)&&x.id!=="familie");
    if(added.length===1&&removed.length===0)return cvLabel(b,"custom:"+added[0].id)+" hinzugefügt";
    if(removed.length===1&&added.length===0)return cvLabel(a,"custom:"+removed[0].id)+" gelöscht";
    const changedSections=next.filter(x=>old.some(y=>y.id===x.id&&JSON.stringify(y)!==JSON.stringify(x)));
    if(changedSections.length===1){const n=changedSections[0],o=old.find(x=>x.id===n.id),name=cvLabel(b,"custom:"+n.id);
      if(o.title!==n.title)return name+": Rubriktitel geändert";
      const rows=rowHistory(name,o.entries,n.entries);if(rows)return rows;
      if(JSON.stringify(o.rowLayout)!==JSON.stringify(n.rowLayout))return name+": Darstellung geändert";
    }
  }
  for(const field of ["hidden","labels","sectionLayouts"]){
    if(!changed.includes(field))continue;
    const keys=changedKeys(a[field],b[field]);if(keys.length!==1)continue;
    const k=keys[0],name=cvLabel(b,k);
    if(field==="hidden")return name+(b.hidden?.[k]===true?" ausgeblendet":" eingeblendet");
    if(field==="labels")return name+": Rubriktitel geändert";
    const old=a.sectionLayouts?.[k]??{},next=b.sectionLayouts?.[k]??{};
    if(old.page!==next.page&&next.page)return name+" auf Seite "+next.page+" verschoben";
    if(old.x!==next.x||old.y!==next.y)return name+": Position geändert";
    return name+": Anordnung geändert";
  }
  if(changed.includes("sectionOrder"))return "Rubriken neu angeordnet";
  return null;
}
function category(part,paths,before,after){
  const first=paths[0]??"";
  if(paths.length===1){
    const field=first.split(".").at(-1);
    const names={vorname:"Vorname",nachname:"Nachname",adresse:"Adresse",plzOrt:"PLZ und Ort",telefon:"Telefonnummer",email:"E-Mail",geburtsdatum:"Geburtsdatum",geburtsort:"Geburtsort",heimatort:"Heimatort",nationalitaet:"Nationalität",untertitel:"Untertitel",beruf:"Berufsbezeichnung",lehrbetrieb:"Lehrbetrieb",empfaengerFirma:"Lehrbetrieb",betreff:"Betreff",template:"Vorlage",font:"Schriftart",fontOverride:"Schriftart",fontScale:"Schriftgrösse",titleScale:"Schriftgrösse",bodyFontSizePt:"Schriftgrösse"};
    if(names[field])return "Vor Änderung: "+names[field];
  }
  if(part==="cv"){const cv=cvHistoryLabel(before?.document,after?.document);if(cv)return cv;}
  if(paths.some(p=>/^(?:document\.(?:design|template|layout|colors|font)|chrome|margins|fieldTypography)/.test(p)))return "Gestaltung";
  if(part==="letter"&&paths.some(p=>/document\.data\.(?:text|richTextHtml|importedBody|bodyMode|anrede|gruss|unterschrift)/.test(p)))return "Brieftext";
  if(paths.some(p=>/\.(?:beruf|betreff)(?:\.|$)/.test(p)))return "Berufsbezeichnung / Betreff";
  if(paths.some(p=>/\.(?:lehrbetrieb|empfaengerFirma|ansprechperson|empfaengerName|betriebAdresse|empfaengerAdresse)/.test(p)))return "Lehrbetrieb";
  if(paths.some(p=>/\.(?:person|vorname|nachname|adresse|plzOrt|telefon|email|geburtsdatum|absender)/i.test(p)))return "Persönliche Angaben";
  if(part==="cv"&&/document\.data\./.test(first))return "Lebenslaufangaben";
  return part==="cover"?"Titelblatt":part==="letter"?"Motivationsschreiben":"Lebenslauf";
}
// Labels describe the action that was taken, while the saved version is
// still the state immediately BEFORE that action. Use the actual resolved
// result, not the requested number (which can be clamped to the page).
const elementName=(field,block)=>{
  const names={text:"Textfeld",pill:"Pille",image:"Bild",photo:"Foto",rule:"Trennlinie",circle:"Kreis",rect:"Rechteck",line:"Linie",path:"Freihand"};
  const label=String(field?.label||block?.label||names[field?.shape||block?.shape||field?.kind||block?.kind]||"Element").trim();
  return label.length>80?label.slice(0,77)+"…":label||"Element";
};
const changedKeys=(a={},b={})=>[...new Set([...Object.keys(a??{}),...Object.keys(b??{})])].filter(k=>JSON.stringify(a?.[k])!==JSON.stringify(b?.[k]));
const byId=(values,id)=>values?.find(v=>v.id===id);
const direction=(before,after)=>Number.isFinite(before)&&Number.isFinite(after)?Math.abs(after-before)<.005?0:Math.sign(after-before):null;
function dimensions(style,kind,shape){
  const w=style?.w;
  const h=kind==="text"?(style?.h??0):shape==="line"?undefined:Number.isFinite(w)&&Number.isFinite(style?.ratio)?w*style.ratio:undefined;
  return {w,h};
}
function patchLabel(name,field,afterField,block,afterBlock){
  const oldStyle=block?.style??{},newStyle=afterBlock?.style??{},keys=changedKeys(oldStyle,newStyle);
  if(field&&afterField){
    if(field.label!==afterField.label)return name+" umbenannt in «"+elementName(afterField,afterBlock)+"»";
    if(field.page!==afterField.page&&Number.isInteger(afterField.page))return name+" auf Seite "+afterField.page+" verschoben";
    if(field.text!==afterField.text)return name+": Text "+(afterField.text?.trim()?field.text?.trim()?"geändert":"hinzugefügt":"gelöscht");
    if(field.src!==afterField.src)return name+": Bild "+(afterField.src?field.src?"ersetzt":"hinzugefügt":"entfernt");
  }
  if(oldStyle.hidden!==newStyle.hidden)return name+(newStyle.hidden?" ausgeblendet":" eingeblendet");
  const kind=afterBlock?.kind??block?.kind??field?.kind,shape=afterBlock?.shape??block?.shape??field?.shape;
  if(keys.some(k=>["w","h","ratio"].includes(k))){
    const before=dimensions(oldStyle,kind,shape),after=dimensions(newStyle,kind,shape);
    const widthMove=direction(before.w,after.w);
    // Shape height is stored as a ratio rounded to two decimals. A width
    // change that deliberately keeps height may introduce a tiny height
    // drift; do not mislabel an otherwise clear resize as a mixed change.
    const heightMove=widthMove&&Number.isFinite(before.h)&&Number.isFinite(after.h)&&
      Math.abs(after.h-before.h)<=Math.max(.05,Math.max(before.w,after.w)*.006)
      ? 0:direction(before.h,after.h);
    const moves=[widthMove,heightMove].filter(d=>d!==null);
    const resize=keys.includes("w")&&!Number.isFinite(before.w)||keys.includes("ratio")&&!Number.isFinite(before.h)||keys.includes("h")&&!Number.isFinite(before.h)
      ? "Grösse geändert":moves.some(d=>d>0)&&!moves.some(d=>d<0)?"vergrössert":moves.some(d=>d<0)&&!moves.some(d=>d>0)?"verkleinert":"Grösse geändert";
    return name+" "+resize;
  }
  if(keys.some(k=>["x","y"].includes(k))||direction(block?.resolvedY,afterBlock?.resolvedY))return name+" verschoben";
  if(keys.some(k=>["follows","above","anchorBottom"].includes(k)))return name+": Positionsbindung geändert";
  if(keys.includes("size")){
    const d=direction(oldStyle.size,newStyle.size);
    return name+": Schrift "+(d>0?"vergrössert":d<0?"verkleinert":"geändert");
  }
  if(keys.includes("lockRatio"))return name+": Proportionen "+(newStyle.lockRatio?"gesperrt":"freigegeben");
  if(keys.includes("layer"))return name+(newStyle.layer==="back"?" hinter den Text verschoben":" vor den Text verschoben");
  const groups=[
    ["Füllfarbe",["fill"]],["Linienfarbe",kind==="shape"?["color"]:[]],["Textfarbe",kind!=="shape"?["color"]:[]],
    ["Hervorhebung",["bg"]],["Farbverlauf",["gradFrom","gradTo","gradStart","gradEnd","gradAngle"]],
    ["Deckkraft",["opacity"]],["Rahmen",["borderColor","borderWidth"]],["Linienstärke",["strokeWidth"]],
    ["Eckenradius",["bgRadius","boxRadius","radius"]],["Bildausschnitt",["imgZoom","imgX","imgY"]],
    ["Schriftart",["font"]],["Schriftstil",["weight","italic","underline","uppercase"]],
    ["Ausrichtung",["align"]],["Aufzählung",["list"]],["Zeilenhöhe",["lineHeight"]],
    ["Laufweite",["tracking"]],["Innenabstand",["padX","padY"]],["Abstand",["gap"]]
  ];
  const styles=groups.filter(([,props])=>props.some(k=>keys.includes(k))).map(([label])=>label);
  if(styles.length===1)return name+": "+styles[0]+" geändert";
  return name+": Gestaltung geändert";
}
function copiedLabel(fields,blocks){
  if(fields.length===1)return elementName(fields[0],byId(blocks,fields[0].id))+" vom Titelblatt kopiert";
  if(fields.length===2)return fields.map(f=>elementName(f,byId(blocks,f.id))).join(", ")+" vom Titelblatt kopiert";
  return fields.length+" Elemente vom Titelblatt kopiert";
}
// Free-element settings are the same model read by the inspector: actual
// element names/geometry, not UI IDs, independent of the current document.
export function describeFreeElementHistory(before,after,action,resultId){
  const field=byId(before?.fields,action.id),block=byId(before?.blocks,action.id),
    nextField=byId(after?.fields,resultId??action.id),nextBlock=byId(after?.blocks,resultId??action.id);
  const name=elementName(field??nextField,block??nextBlock);
  switch(action.type){
    case "add":return elementName(nextField,nextBlock)+" hinzugefügt";
    case "remove":return name+(field?" gelöscht":" ausgeblendet");
    case "restore":return elementName(nextField??action.field,nextBlock)+" wiederhergestellt";
    case "restore-stock":return name+" wiederhergestellt";
    case "reset":return name+" zurückgesetzt";
    case "photo-shape":return name+": Fotoform geändert";
    case "cover-label":return name+": Beschriftung geändert";
    case "import-cover":return copiedLabel((after?.fields??[]).filter(f=>!byId(before?.fields,f.id)),after?.blocks);
    case "patch":return patchLabel(name,field,nextField,block,nextBlock);
    default:return name+" geändert";
  }
}
function legacyElementSettings(doc,part){
  const fields=(part==="cover"?doc?.customs:part==="cv"?doc?.elements:doc?.design?.freeElements?.items)??[];
  const raw=(part==="cover"?doc?.layout?.[doc.template]:part==="cv"?doc?.elementStyles:doc?.design?.freeElements?.styles)??{};
  const stockNames={foto:"Foto",name:"Name",beruf:"Berufsbezeichnung",lehrbeginn:"Lehrbeginn",kicker:"Einleitung",eyebrow:"Kopfzeile",kontakt:"Kontakt",kontaktTitel:"Kontakttitel",beilagen:"Beilagen",beilagenTitel:"Beilagentitel",empfaenger:"Empfänger",anTitel:"Empfängertitel",trenner:"Trennlinie",ortDatum:"Ort und Datum"};
  const blocks=[...new Set([...fields.map(f=>f.id),...Object.keys(raw)])].map(id=>{
    const field=byId(fields,id);
    return {id,label:field?.label??stockNames[id],kind:field?.kind,shape:field?.shape,style:raw[id]??{}};
  });
  return {fields,blocks,raw};
}
// Improve already stored generic labels on read, without changing, deleting
// or guessing missing history snapshots. A legacy resize with no stored
// previous width says "Grösse geändert", never invents a direction.
export function historyDisplayEntries(model,part,entries=[]){
  return entries.map((entry,index)=>{
    const basic={id:entry.id,at:entry.at,label:entry.label};
    if(part==="cv"&&entry.label==="Lebenslaufangaben"){
      const prev=entry.state?.document,next=index?entries[index-1]?.state?.document:model?.[part];
      const label=cvHistoryLabel(prev,next);return label?{...basic,label}:basic;
    }
    if(entry.label!=="Vor Elementänderung")return basic;
    const prev=entry.state?.document,next=index?entries[index-1]?.state?.document:model?.[part];
    if(!prev||!next||prev.template!==next.template||prev.design?.template!==next.design?.template)return basic;
    const before=legacyElementSettings(prev,part),after=legacyElementSettings(next,part);
    const added=after.fields.filter(f=>!byId(before.fields,f.id)),removed=before.fields.filter(f=>!byId(after.fields,f.id));
    const changed=before.fields.filter(f=>byId(after.fields,f.id)&&JSON.stringify(f)!==JSON.stringify(byId(after.fields,f.id))).map(f=>f.id);
    const ids=new Set([...changed,...changedKeys(before.raw,after.raw),...added.map(f=>f.id),...removed.map(f=>f.id)]);
    if(ids.size>1&&added.length===ids.size)return {...basic,label:copiedLabel(added,after.blocks)};
    if(ids.size!==1)return basic;
    const id=[...ids][0];
    const action=added.length?"add":removed.length?"remove":own(before.raw,id)&&!own(after.raw,id)?"reset":"patch";
    return {...basic,label:describeFreeElementHistory(before,after,{id,type:action},id)};
  });
}
const bytes=value=>new TextEncoder().encode(JSON.stringify(value)).length;
export function updateDocumentHistory(oldModel,newModel,previous={},previousBurst={},revision=1,now=Date.now(),reason){
  const history={...previous},burst={...previousBurst};
  for(const part of PARTS){
    const before=stateFor(oldModel,part),after=stateFor(newModel,part);
    if(!before||!after||JSON.stringify(before)===JSON.stringify(after))continue;
    const paths=changedPaths(before,after),label=reason||category(part,paths,before,after);
    const key=paths.length===1?paths[0]:label==="Brieftext"?"letter-body":"";
    const last=burst[part];
    const merge=!reason&&key&&last?.key===key&&now-last.at<=BURST_MS;
    burst[part]={key:reason?"":key,at:now};
    if(merge)continue;
    const snapshot={id:revision+"-"+part,at:now,label,state:before};
    const list=[snapshot,...(Array.isArray(history[part])?history[part]:[])].slice(0,LIMIT);
    // Drop oldest states to preserve bounded browser storage.
    let total=0;history[part]=list.filter(item=>{const size=bytes(item);if(total+size>MAX_BYTES)return false;total+=size;return true;});
  }
  return {history,burst};
}
export function restoreDocumentHistory(project,part,state){
  if(!PARTS.includes(part)||!state?.document||!project?.[part])throw new Error("Dieser frühere Stand ist nicht verfügbar.");
  const document=structuredClone(state.document),current=project[part];
  const transfer=(target,saved,key)=>{if(!target)return;if(own(saved,key))target[key]=structuredClone(saved[key]);else delete target[key];};
  if(part==="cover")transfer(document.data,current.data,"foto");
  if(part==="cv")transfer(document.data?.person,current.data?.person,"foto");
  if(part==="letter")transfer(document.data,current.data,"images");
  const next={...project,[part]:document};
  // Old history entries did not capture this sidecar; preserve it instead of
  // interpreting the absence as a request to clear all field formatting.
  // Newly recorded entries own exactly this document's bucket, even if empty.
  if(part!=="cover"&&own(state,"fieldTypography")){
    next.fieldTypography={version:1,cv:{},letter:{},...project.fieldTypography,[part]:structuredClone(state.fieldTypography??{})};
  }
  for(const [root,key] of [["pageMargins","margins"],["chrome","chrome"]]){
    if(root==="chrome" && part!=="cover" && state.chrome?.version===1 && state.chrome.scope===part &&
      state.chrome.options && project.chrome){
      // Restore the current topology exactly as Main: shared if sync is on,
      // otherwise only the owning document. Never revive another latent branch.
      const target=project.chrome.sync!==false?"shared":part;
      next.chrome={...project.chrome,[target]:structuredClone(state.chrome.options)};
      continue;
    }
    if(!own(project[root],part)&&!own(state,key))continue;
    next[root]={...project[root]};if(own(state,key))next[root][part]=structuredClone(state[key]);else delete next[root][part];
  }
  return next;
}
