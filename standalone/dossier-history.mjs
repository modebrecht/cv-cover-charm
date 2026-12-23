/* Bounded, local, per-document version history. Portraits and attached
 * pictures stay current; project JSON and exported files never contain this. */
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
function category(part,paths){
  const first=paths[0]??"";
  if(paths.length===1){
    const field=first.split(".").at(-1);
    const names={vorname:"Vorname",nachname:"Nachname",adresse:"Adresse",plzOrt:"PLZ und Ort",telefon:"Telefonnummer",email:"E-Mail",geburtsdatum:"Geburtsdatum",geburtsort:"Geburtsort",heimatort:"Heimatort",nationalitaet:"Nationalität",untertitel:"Untertitel",beruf:"Berufsbezeichnung",lehrbetrieb:"Lehrbetrieb",empfaengerFirma:"Lehrbetrieb",betreff:"Betreff",template:"Vorlage",font:"Schriftart",fontOverride:"Schriftart",fontScale:"Schriftgrösse",titleScale:"Schriftgrösse",bodyFontSizePt:"Schriftgrösse"};
    if(names[field])return "Vor Änderung: "+names[field];
  }
  if(paths.some(p=>/^(?:document\.(?:design|template|layout|colors|font)|chrome|margins|fieldTypography)/.test(p)))return "Gestaltung";
  if(part==="letter"&&paths.some(p=>/document\.data\.(?:text|richTextHtml|importedBody|bodyMode|anrede|gruss|unterschrift)/.test(p)))return "Brieftext";
  if(paths.some(p=>/\.(?:beruf|betreff)(?:\.|$)/.test(p)))return "Berufsbezeichnung / Betreff";
  if(paths.some(p=>/\.(?:lehrbetrieb|empfaengerFirma|ansprechperson|empfaengerName|betriebAdresse|empfaengerAdresse)/.test(p)))return "Lehrbetrieb";
  if(paths.some(p=>/\.(?:person|vorname|nachname|adresse|plzOrt|telefon|email|geburtsdatum|absender)/i.test(p)))return "Persönliche Angaben";
  if(part==="cv"&&/document\.data\./.test(first))return "Lebenslaufangaben";
  return part==="cover"?"Titelblatt":part==="letter"?"Motivationsschreiben":"Lebenslauf";
}
const bytes=value=>new TextEncoder().encode(JSON.stringify(value)).length;
export function updateDocumentHistory(oldModel,newModel,previous={},previousBurst={},revision=1,now=Date.now(),reason){
  const history={...previous},burst={...previousBurst};
  for(const part of PARTS){
    const before=stateFor(oldModel,part),after=stateFor(newModel,part);
    if(!before||!after||JSON.stringify(before)===JSON.stringify(after))continue;
    const paths=changedPaths(before,after),label=reason||category(part,paths);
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
