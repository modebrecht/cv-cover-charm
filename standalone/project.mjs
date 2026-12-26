/* CVCC static: lossless transport of existing dossier-v1 data. */
import {validDossierProjectPart,validDossierProjectSettings} from "./dossier-validation.mjs";
export const KIND = "cv-cover-charm-dossier";
export const PARTS = Object.freeze(["cover", "cv", "letter"]);
const record = value => value !== null && typeof value === "object" &&
  !Array.isArray(value) && Object.getPrototypeOf(value) === Object.prototype;
const own = (obj, key) => Object.hasOwn(obj, key);

// Optional display name travels with the editable dossier, never with the
// rendered document. Older v1 files remain valid and keep automatic names.
export function readDossierTitle(project){
  return typeof project?.dossierTitle==="string"?project.dossierTitle.trim().slice(0,150):"";
}
export function withDossierTitle(project,title){
  const next={...project},name=readDossierTitle({dossierTitle:title});
  if(name)next.dossierTitle=name;else delete next.dossierTitle;
  return next;
}
// Optional root-level metadata. It is never part of the exported documents;
// ordinary dossier-v1 JSON and ZIP backups carry it without a format change.
export const APPLICATION_STATUS_OPTIONS = Object.freeze([
  Object.freeze(["draft","Entwurf"]),
  Object.freeze(["sent","Versendet"]),
  Object.freeze(["waiting","Warte auf Antwort"]),
  Object.freeze(["invited","Einladung"]),
  Object.freeze(["accepted","Zusage"]),
  Object.freeze(["declined","Absage"]),
]);
export const APPLICATION_STATUS_LABEL_LIMIT=60;
const applicationStatusLabels=new Map(APPLICATION_STATUS_OPTIONS);
export function readApplicationStatus(project){
  const value=project?.applicationStatus;
  if(record(value)){
    if(applicationStatusLabels.has(value.code))return {code:value.code,label:applicationStatusLabels.get(value.code)};
    if(value.code==="custom"&&typeof value.label==="string"&&value.label.trim())return {code:"custom",label:value.label.trim().slice(0,APPLICATION_STATUS_LABEL_LIMIT)};
  }
  // A missing or unknown additive field does not invalidate older dossiers.
  return {code:"draft",label:"Entwurf"};
}
export function setApplicationStatus(project,code,customLabel=""){
  let status;
  if(applicationStatusLabels.has(code))status={code};
  else if(code==="custom"){
    const label=typeof customLabel==="string"?customLabel.trim():"";
    if(!label||label.length>APPLICATION_STATUS_LABEL_LIMIT)throw new Error("Gib einen eigenen Status mit maximal "+APPLICATION_STATUS_LABEL_LIMIT+" Zeichen ein.");
    status={code,label};
  }else throw new Error("Dieser Bewerbungsstatus ist nicht verfügbar.");
  if(JSON.stringify(project.applicationStatus)===JSON.stringify(status))return project;
  return {...project,applicationStatus:status};
}
export function resetApplicationStatus(project){
  const next={...project};delete next.applicationStatus;return next;
}


/** Forward-compatible v1 draft. Unset styling is resolved by Main's normalizers. */
export function createBlankModernProject(stamp = new Date()) {
  const person = () => ({
    vorname:"",nachname:"",adresse:"",plzOrt:"",telefon:"",email:"",geburtsdatum:"",foto:null,
  });
  return {
    kind:KIND,version:1,savedAt:stamp.toISOString(),
    cover:{version:9,template:"modern",font:"sans",layout:{},colors:{},customs:[],
      data:{...person(),beruf:"",lehrbeginn:"",lehrbetrieb:"",ansprechperson:"",betriebAdresse:"",
        showBetriebOnCover:false,showBeilagenOnCover:true,hideDefaultEyebrow:true}},
    cv:{version:6,design:{template:"modern",font:"sans"},portableState:{layout:"modern"},
      elements:[],elementStyles:{},data:{person:{...person(),untertitel:""},titel:"Lebenslauf",
        schule:[],erfahrung:[],sprachen:[],hobbys:[],staerken:[],referenzen:[],labels:{},hidden:{},sectionLayouts:{}}},
    letter:{version:1,design:{template:"modern",font:"sans",fontOverride:"sans"},
      data:{absenderName:"",absenderAdresse:"",absenderPlzOrt:"",absenderTelefon:"",absenderEmail:"",
        empfaengerFirma:"",empfaengerName:"",empfaengerAdresse:"",empfaengerPlzOrt:"",
        ort:"",datum:"",betreff:"",anrede:"",text:"",gruss:"",unterschrift:"",bodyMode:"unified-v1",images:[]}},
  };
}

// Internal storage stays readable even if an old pre-validation import
// contains legacy values. Explicit imports below must pass the Main contract.
export function parseStoredProject(text,{mainFontPlaceholder=false}={}) {
  let value;
  try { value = JSON.parse(text); }
  catch { throw new Error("Die Datei enthält kein gültiges JSON."); }
  if (!record(value) || value.kind !== KIND || value.version !== 1) {
    throw new Error("Die Datei ist kein CVCC-Dossier im Format 1.");
  }
  // Main's dossier-font-sync.ts can write a font-only record for an
  // unopened CV/letter, then include it in a partial JSON export. It is
  // not a document and must not create an empty extra page. Accept only
  // the exact shape and a concrete matching font in the real sibling.
  if(mainFontPlaceholder)for(const [part,sibling,version] of [["cv","letter",6],["letter","cv",1]]){
    const stub=value[part],other=value[sibling];
    if(record(stub)&&Object.keys(stub).length===2&&stub.version===version&&
      record(stub.design)&&Object.keys(stub.design).length===1&&own(stub.design,"font")&&
      typeof stub.design.font==="string"&&
      record(other?.data)&&other.design?.font===stub.design.font&&
      validDossierProjectSettings({letter:{design:{bodyFont:stub.design.font}}})){
      delete value[part];
    }
  }
  if (!PARTS.some(key => own(value, key))) {
    throw new Error("Die Datei enthält keine Dossierteile.");
  }
  for (const key of PARTS) {
    if (own(value, key) && (!record(value[key]) || !record(value[key].data))) {
      throw new Error("Mindestens ein Dokument ist beschädigt.");
    }
  }
  return value;
}

/** Validate before importing into any local store. Unknown additive fields and
 * missing legacy extensions remain intact, as in Main; never coerce bad data. */
export function parseProject(text) {
  const value=parseStoredProject(text,{mainFontPlaceholder:true});
  const labels={cover:"Titelblatt",cv:"Lebenslauf",letter:"Motivationsschreiben"};
  for(const part of PARTS){
    if(own(value,part)&&!validDossierProjectPart(part,value[part]))
      throw new Error(labels[part]+" enthält ungültige oder beschädigte Daten. Das bisherige Dossier bleibt erhalten.");
  }
  if(!validDossierProjectSettings(value))
    throw new Error("Die gespeicherten Gestaltungseinstellungen sind ungültig oder beschädigt. Das bisherige Dossier bleibt erhalten.");
  return value;
}

export function setText(project, part, path, text) {
  if (!PARTS.includes(part) || !Array.isArray(path) || path.length < 1 ||
      path.some(key => typeof key !== "string" || !key ||
        ["__proto__", "constructor", "prototype"].includes(key)) ||
      typeof text !== "string" || !own(project, part)) {
    throw new Error("Dieses Feld kann nicht geändert werden.");
  }
  const next = structuredClone(project);
  let target = next[part].data;
  for (const key of path.slice(0, -1)) {
    if (!own(target, key) || !record(target[key])) {
      throw new Error("Dieses Feld fehlt im Dokument.");
    }
    target = target[key];
  }
  const field = path.at(-1);
  if (own(target, field) && typeof target[field] !== "string") {
    throw new Error("Dieses Feld ist kein Textfeld.");
  }
  target[field] = text;
  return next;
}

export function serializeProject(project, stamp = new Date()) {
  const next = {...project, savedAt: stamp.toISOString()};
  return JSON.stringify(next, null, 2) + "\n";
}

const datedFields = {zeit:"Zeitraum",titel:"Titel",ort:"Schule, Betrieb oder Ort",beschreibung:"Beschreibung"};
export const CV_LISTS = Object.freeze({
  schule:["Schulbildung",datedFields],
  erfahrung:["Praktika & Schnuppertage",datedFields],
  sprachen:["Sprachen",{name:"Sprache",niveau:"Niveau"}],
  hobbys:["Hobbys & Interessen",null],
  staerken:["Stärken",null],
  referenzen:["Referenzen",{name:"Name",funktion:"Funktion",kontakt:"Kontakt",email:"E-Mail",zusatz:"Zusatz"}],
});

let listSequence = 0;
export function editCvList(project, key, action) {
  const data = project?.cv?.data;
  if (!record(data) || !own(CV_LISTS,key)) throw new Error("Diese Rubrik ist nicht verfügbar.");
  const rows = own(data,key) ? data[key] : [];
  if (!Array.isArray(rows)) throw new Error("Die Rubrik ist nicht als Liste gespeichert.");
  const fields = CV_LISTS[key][1];
  const {type,index,field,value,direction} = action;
  if (type !== "add" && (!Number.isInteger(index) || index < 0 || index >= rows.length))
    throw new Error("Dieser Eintrag fehlt.");
  const next = [...rows];
  let ids;
  if (!fields && type !== "edit") {
    if (own(data,"lineIds") && !record(data.lineIds)) throw new Error("Die Zeilen-IDs konnten nicht übernommen werden.");
    const saved = data.lineIds?.[key];
    if (saved !== undefined && !Array.isArray(saved)) throw new Error("Die Zeilen-IDs konnten nicht übernommen werden.");
    const used = new Set();
    // Match Main's positional fallback before changing the order.
    ids = rows.map((_,i) => {
      const prior = typeof saved?.[i] === "string" ? saved[i].trim() : "";
      let id = prior && !used.has(prior) ? prior : String(i);
      while (used.has(id)) id = "line:" + id;
      used.add(id);
      return id;
    });
  }
  if (type === "add") {
    let id;
    do { id = "static-" + Date.now().toString(36) + "-" + (++listSequence).toString(36); }
    while (ids?.includes(id) || rows.some(row => row?.id === id));
    next.push(fields ? {id,...Object.fromEntries(Object.keys(fields).map(k => [k,""]))} : "");
    ids?.push(id);
  } else if (type === "edit") {
    const row = rows[index];
    if (typeof value !== "string" || (fields
      ? !record(row) || !own(fields,field) || (own(row,field) && typeof row[field] !== "string")
      : typeof row !== "string")) throw new Error("Dieses Feld kann nicht geändert werden.");
    next[index] = fields ? {...row,[field]:value} : value;
  } else if (type === "remove") {
    next.splice(index,1);
    ids?.splice(index,1);
  } else if ((type === "move" && (direction === 1 || direction === -1)) || type === "moveTo") {
    const to = type === "moveTo" ? action.target : index + direction;
    if (!Number.isInteger(to) || to < 0 || to >= rows.length) throw new Error("Der Eintrag ist bereits am Rand der Liste.");
    const [item]=next.splice(index,1);next.splice(to,0,item);
    if (ids) {const [line]=ids.splice(index,1);ids.splice(to,0,line);}
  } else throw new Error("Diese Änderung ist nicht verfügbar.");
  return {...project,cv:{...project.cv,data:{...data,[key]:next,
    ...(ids ? {lineIds:{...data.lineIds,[key]:ids}} : {})}}};
}

// Undefined/legacy values show Main's defaults; an explicit [] stays empty.
export function coverAttachments(project) {
  const saved = project.cover.data.beilagen;
  return Array.isArray(saved) ? [...saved] : ["Motivationsschreiben","Lebenslauf","Zeugnis"];
}

export function editCoverDetails(project, action) {
  const data = project?.cover?.data;
  if (!record(data)) throw new Error("Das Titelblatt fehlt.");
  const {type,key,index,direction,value} = action;
  let patch;
  if (type === "visibility" && ["showBetriebOnCover","showBeilagenOnCover"].includes(key) && typeof value === "boolean") {
    patch = {[key]:value};
  } else {
    const rows = coverAttachments(project);
    if (rows.some(row => typeof row !== "string")) throw new Error("Importierte Beilagen bleiben unverändert.");
    if (type !== "add" && (!Number.isInteger(index) || index < 0 || index >= rows.length))
      throw new Error("Diese Beilage fehlt.");
    if (type === "add") rows.push("");
    else if (type === "edit" && typeof value === "string") rows[index] = value;
    else if (type === "remove") rows.splice(index,1);
    else if (type === "move" && [1,-1].includes(direction) && index+direction >= 0 && index+direction < rows.length)
      [rows[index],rows[index+direction]] = [rows[index+direction],rows[index]];
    else throw new Error("Diese Änderung ist nicht verfügbar.");
    patch = {beilagen:rows};
  }
  return {...project,cover:{...project.cover,data:{...data,...patch}}};
}
