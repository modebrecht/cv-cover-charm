// A complete CVCC browser backup. This format is deliberately distinct from
// portable Dossier JSON and the attachments-only ZIP. No file is uploaded.
import {crc32,writeZipEntries} from "./zip.mjs";
import {parseProject} from "./project.mjs";
import {restoreDocumentHistory} from "./dossier-history.mjs";
import {fingerprintPdf} from "./attachment-fingerprint.mjs";
import {isAttachmentExcluded} from "./attachment-selection.mjs";
import {assertDeviceWritable,transferMarkerKey,transferGenerationKey,readDeviceGeneration,withDeviceTransferLock} from "./device-transfer-lock.mjs";

export const DEVICE_BACKUP_KIND="cvcc-browser-backup";
const decoder=new TextDecoder("utf-8",{fatal:true}),encoder=new TextEncoder();
const req=r=>new Promise((resolve,reject)=>{r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
const done=tx=>{const p=new Promise((resolve,reject)=>{tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error??Error("Speichern abgebrochen."));tx.onerror=()=>{};});p.catch(()=>{});return p;};
const plain=value=>value!==null&&typeof value==="object"&&Object.getPrototypeOf(value)===Object.prototype;
const hash=v=>typeof v==="string"&&/^[0-9a-f]{64}$/.test(v);
const id=v=>typeof v==="string"&&/^[a-zA-Z0-9_:-]{1,160}$/.test(v);
const photoId=v=>typeof v==="string"&&/^[a-zA-Z0-9_:/-]{1,160}$/.test(v);
const stamp=v=>typeof v==="number"&&Number.isFinite(v)&&v>=0&&v<=8.64e15;
const mime=v=>["image/jpeg","image/png","image/webp"].includes(v);
const copy=v=>structuredClone(v);
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const parts=["cover","cv","letter"];
const randomId=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,"0")).join("");
const invalid=()=>Error("Diese Sicherung ist beschädigt oder keine vollständige CVCC-Sicherung. Es wurde nichts verändert.");
const unsupported=()=>Error("Dieses ZIP ist keine Gerätesicherung von CVCC. Öffne Dossiers oder Beilagen wie gewohnt.");
const ensure=v=>{if(!v)throw invalid();};
const dbSchemas={dossiers:{dossiers:{keyPath:"id"},photos:{keyPath:"id"},meta:undefined},"pdf-attachments":{entries:{keyPath:"id"},files:{keyPath:"id"}},"device-transfer-journal":{journal:undefined}};
async function open(storageKey,kind){
  const opening=indexedDB.open(storageKey+":"+kind,1);
  opening.onupgradeneeded=()=>{for(const [store,options] of Object.entries(dbSchemas[kind]))opening.result.createObjectStore(store,options);};
  return new Promise((resolve,reject)=>{
    opening.onblocked=()=>reject(Error("Ein anderer Tab blockiert den Zugriff auf die Daten. Schliesse ihn und versuche es erneut."));
    opening.onerror=()=>reject(opening.error);
    opening.onsuccess=()=>{const db=opening.result;db.onversionchange=()=>db.close();resolve(db);};
  });
}
async function reading(storageKey,kind,stores,callback){
  const db=await open(storageKey,kind),tx=db.transaction(stores,"readonly"),finished=done(tx);
  try{const result=await callback(tx);await finished;return result;}finally{db.close();}
}
async function writing(storageKey,kind,stores,callback){
  const db=await open(storageKey,kind),tx=db.transaction(stores,"readwrite"),finished=done(tx);
  try{await callback(tx);await finished;}catch(error){try{tx.abort();}catch{}await finished.catch(()=>{});throw error;}
  finally{db.close();}
}
const stringKeys={theme:":theme",autoSortExperience:":auto-sort-experience",panelWidth:":editor-panel-width"};
const selectionPrefix=key=>key+":attachment-exclusions:";
function settingsOf(key){
  const theme=localStorage.getItem(key+":theme"),sort=localStorage.getItem(key+":auto-sort-experience"),
    width=localStorage.getItem(key+":editor-panel-width")??localStorage.getItem("bewerbungsdossier:editor-panel-width");
  return {theme:["light","grey","dark"].includes(theme)?theme:null,autoSortExperience:["true","false"].includes(sort)?sort:null,
    panelWidth:width!==null&&Number.isFinite(Number(width))&&Number(width)>=220?String(Math.min(1100,Number(width))):null};
}
function rawLocalOf(key){
  const keys=[key,key+":indexeddb",transferGenerationKey(key),...Object.values(stringKeys).map(s=>key+s)];
  for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k?.startsWith(selectionPrefix(key)))keys.push(k);}
  return [...new Set(keys)].map(k=>[k,localStorage.getItem(k)]);
}
const setOrRemove=(key,value)=>value===null?localStorage.removeItem(key):localStorage.setItem(key,value);

async function readPhotos(items){
  const out=[];
  for(const item of items){
    const blob=item.blob instanceof Blob?item.blob:null;
    if(!blob&&!(item.bytes instanceof ArrayBuffer))throw Error("Ein gespeichertes Foto konnte nicht gelesen werden.");
    const type=blob?.type??item.type,bytes=new Uint8Array(blob?await blob.arrayBuffer():item.bytes);
    if(!mime(type))throw Error("Ein gespeichertes Foto hat ein nicht unterstütztes Format.");
    out.push({id:item.id,type,bytes,sha256:await fingerprintPdf(bytes)});
  }
  return out;
}
async function readAttachments(entries,files){
  const map=new Map(files.map(v=>[v.id,v])),out=[];
  if(map.size!==entries.length)throw Error("Eine gespeicherte Beilage oder ihre Datei fehlt.");
  for(const row of entries.sort((a,b)=>a.position-b.position||a.id.localeCompare(b.id))){
    const file=map.get(row.id);
    if(!(file?.blob instanceof Blob)&&!(file?.bytes instanceof ArrayBuffer))throw Error("Die Beilage «"+row.name+"» konnte nicht gelesen werden.");
    const bytes=new Uint8Array(file.bytes instanceof ArrayBuffer?file.bytes:await file.blob.arrayBuffer()),sha256=await fingerprintPdf(bytes);
    if(bytes.length!==row.size||row.fingerprint&&row.fingerprint!==sha256)throw Error("Die Beilage «"+row.name+"» ist beschädigt.");
    out.push({...row,bytes,sha256});
  }
  return out;
}
export async function captureDeviceSnapshot(storageKey,{duringRestore=false}={}){
  if(!duringRestore)return withDeviceTransferLock(storageKey,async lockAvailable=>{
    assertDeviceWritable(storageKey);
    if(lockAvailable){
      // A read-only backup needs no extra storage quota. IDB writers use the
      // shared lock; check the synchronous localStorage settings at both ends.
      const signature=raw=>JSON.stringify(raw.slice().sort(([a],[b])=>a.localeCompare(b)));
      const before=signature(rawLocalOf(storageKey)),snapshot=await captureDeviceSnapshot(storageKey,{duringRestore:true});
      if(before!==signature(rawLocalOf(storageKey)))throw Error("Die Browserdaten wurden während der Sicherung geändert. Versuche es erneut.");
      return snapshot;
    }
    const token=randomId();await journalClaim(storageKey,token);let marked=false,heartbeat;
    try{
      mark(storageKey,token);marked=true;
      heartbeat=setInterval(()=>{try{if(marker(storageKey)?.token===token)mark(storageKey,token);}catch{}},2000);
      const snapshot=await captureDeviceSnapshot(storageKey,{duringRestore:true});
      await assertTransferOwner(storageKey,token);return snapshot;
    }finally{
      if(heartbeat)clearInterval(heartbeat);
      if(!marked||marker(storageKey)?.token===token){
        const claim=await journalRead(storageKey);
        if(claim?.token===token){await journalWrite(storageKey,null,token);if(marked)clearMarker(storageKey,token);}
      }
    }
  });
  const [d,attachments]=await Promise.all([
    reading(storageKey,"dossiers",["dossiers","photos","meta"],async tx=>{
      const meta=tx.objectStore("meta");
      const [dossiers,photos,active]=await Promise.all([
        req(tx.objectStore("dossiers").getAll()),req(tx.objectStore("photos").getAll()),req(meta.get("active"))]);
      return {dossiers,photos,active:active??null};
    }),
    reading(storageKey,"pdf-attachments",["entries","files"],async tx=>{
      const [entries,files]=await Promise.all([req(tx.objectStore("entries").getAll()),req(tx.objectStore("files").getAll())]);
      return {entries,files};
    })
  ]);
  const selections=d.dossiers.map(({id})=>{
    const raw=localStorage.getItem(selectionPrefix(storageKey)+id);
    // Old portable exclusions may live in the project even before selecting
    // that dossier in this browser. Preserve their intended behaviour.
    const project=d.dossiers.find(v=>v.id===id).model,portable=project?.pdfAttachmentSelection;
    const excluded=raw===null?(portable?.version===1&&Array.isArray(portable.excludedSha256)?portable.excludedSha256.filter(hash).map(h=>"sha256:"+h):[]):JSON.parse(raw);
    if(!Array.isArray(excluded)||!excluded.every(id=>typeof id==="string"))throw Error("Die gespeicherte Beilagenauswahl ist beschädigt.");
    return {id,excluded:[...new Set(excluded)]};
  });
  return {dossiers:d.dossiers,active:d.active,photos:await readPhotos(d.photos),attachments:await readAttachments(attachments.entries,attachments.files),
    selections,settings:settingsOf(storageKey),legacy:localStorage.getItem(storageKey),rawLocal:rawLocalOf(storageKey),epoch:readDeviceGeneration(storageKey)};
}
const withoutBytes=({bytes,...meta})=>meta;
const snapshotKey=snapshot=>JSON.stringify({...snapshot,rawLocal:snapshot.rawLocal?.slice().sort(([a],[b])=>a.localeCompare(b)),photos:snapshot.photos.map(withoutBytes),attachments:snapshot.attachments.map(withoutBytes)});
export const snapshotSignature=snapshotKey;
export const snapshotSummary=snapshot=>({dossiers:snapshot.dossiers.length,attachments:snapshot.attachments.length,photos:snapshot.photos.length,
  versions:snapshot.dossiers.reduce((n,r)=>n+Object.values(r.history??{}).reduce((m,v)=>m+v.length,0),0),active:snapshot.active,
  bytes:snapshot.photos.reduce((n,r)=>n+r.bytes.length,0)+snapshot.attachments.reduce((n,r)=>n+r.bytes.length,0)});
export const hasDeviceData=s=>s.dossiers.length>0||s.attachments.length>0||!!s.legacy;

export async function createDeviceBackup(snapshot){
  const files=[],photos=[],attachments=[];
  for(const [n,p] of snapshot.photos.entries()){
    const path="photos/"+n+".bin";photos.push({...withoutBytes(p),path,size:p.bytes.length});files.push({name:path,bytes:p.bytes});
  }
  for(const [n,p] of snapshot.attachments.entries()){
    const path="pdf/"+n+".pdf";attachments.push({...withoutBytes(p),fingerprint:p.sha256,path});files.push({name:path,bytes:p.bytes});
  }
  const manifest={kind:DEVICE_BACKUP_KIND,version:1,createdAt:new Date().toISOString(),dossiers:snapshot.dossiers,active:snapshot.active,photos,attachments,
    selections:snapshot.selections,settings:snapshot.settings,legacy:snapshot.legacy};
  const entries=[{name:"manifest.json",bytes:encoder.encode(JSON.stringify(manifest))},...files];
  // Classical ZIP's own format limits, not a product quota.
  if(entries.length>=65535||entries.reduce((n,f)=>n+f.bytes.length+76+2*f.name.length,22)>=0xffffffff)throw Error("Die Sicherung überschreitet die vom ZIP-Format unterstützte Grösse. Sichere Dossiers und Beilagen getrennt.");
  try{return new Blob([writeZipEntries(entries)],{type:"application/zip"});}
  catch{throw Error("Die Sicherung passt nicht in den verfügbaren Browserspeicher. Sichere Dossiers und Beilagen getrennt.");}
}

// Strict reader for backups created by this app. The archive uses stored
// entries only: this excludes zip bombs, executable content, path traversal,
// overlaps, duplicate names and ambiguous central-directory metadata.
function readStoredZip(buffer){
  const bytes=new Uint8Array(buffer),v=new DataView(buffer);
  const u16=p=>{if(p<0||p+2>bytes.length)throw invalid();return v.getUint16(p,true);};
  const u32=p=>{if(p<0||p+4>bytes.length)throw invalid();return v.getUint32(p,true);};
  const end=bytes.length-22;
  if(end<0||u32(end)!==0x06054b50||u16(end+20)!==0)throw unsupported();
  const count=u16(end+10),dir=u32(end+16);
  ensure(count>0&&u16(end+4)===0&&u16(end+6)===0&&u16(end+8)===count&&dir+u32(end+12)===end);
  let cursor=dir,localCursor=0;const entries=new Map();
  for(let i=0;i<count;i++){
    ensure(cursor+46<=end&&u32(cursor)===0x02014b50);
    const flags=u16(cursor+8),method=u16(cursor+10),crc=u32(cursor+16),size=u32(cursor+24),packed=u32(cursor+20),
      len=u16(cursor+28),extra=u16(cursor+30),comment=u16(cursor+32),offset=u32(cursor+42);
    ensure(flags===0x0800&&method===0&&size===packed&&!extra&&!comment&&!u16(cursor+34)&&offset===localCursor&&cursor+46+len<=end);
    let path;try{path=decoder.decode(bytes.subarray(cursor+46,cursor+46+len));}catch{throw invalid();}
    ensure(/^(manifest\.json|photos\/\d+\.bin|pdf\/\d+\.pdf)$/.test(path)&&!entries.has(path));
    ensure(localCursor+30<=dir&&u32(localCursor)===0x04034b50&&u16(localCursor+6)===flags&&u16(localCursor+8)===method&&u32(localCursor+14)===crc&&u32(localCursor+18)===size&&u32(localCursor+22)===size&&u16(localCursor+26)===len&&!u16(localCursor+28));
    const start=localCursor+30+len,finish=start+size;
    ensure(finish<=dir&&decoder.decode(bytes.subarray(localCursor+30,start))===path);
    const data=bytes.subarray(start,finish);ensure(crc32(data)===crc);entries.set(path,data);
    localCursor=finish;cursor+=46+len;
  }
  ensure(cursor===end&&localCursor===dir);
  return entries;
}
function unique(items,validate){
  ensure(Array.isArray(items));const seen=new Set();
  for(const item of items){ensure(validate(item)&&!seen.has(item.id));seen.add(item.id);}
  return seen;
}
function validDossier(r){
  if(!plain(r)||!id(r.id)||!Number.isSafeInteger(r.revision)||r.revision<1||!stamp(r.updated)||
      (r.created!==undefined&&!stamp(r.created))||["title","sourceName","label"].some(k=>r[k]!==undefined&&typeof r[k]!=="string")||
      (r.photoRefs!==undefined&&(!plain(r.photoRefs)||Object.entries(r.photoRefs).some(([k,v])=>!["cover","cv"].includes(k)||!photoId(v)))))return false;
  try{parseProject(JSON.stringify(r.model));}catch{return false;}
  if(r.history!==undefined){
    if(!plain(r.history)||Object.keys(r.history).some(k=>!parts.includes(k)))return false;
    for(const [part,entries] of Object.entries(r.history)){
      if(!Array.isArray(entries)||entries.length>30||new Set(entries.map(e=>e?.id)).size!==entries.length)return false;
      for(const e of entries){
        if(!plain(e)||!id(e.id)||!stamp(e.at)||typeof e.label!=="string"||!plain(e.state)||!plain(e.state.document))return false;
        try{parseProject(JSON.stringify(restoreDocumentHistory(r.model,part,e.state)));}catch{return false;}
      }
    }
  }
  return r.historyBurst===undefined||plain(r.historyBurst)&&Object.entries(r.historyBurst).every(([k,v])=>parts.includes(k)&&plain(v)&&typeof v.key==="string"&&stamp(v.at));
}
function validSettings(s){
  return plain(s)&&Object.keys(s).sort().join(",")==="autoSortExperience,panelWidth,theme"&&
    [null,"light","grey","dark"].includes(s.theme)&&[null,"true","false"].includes(s.autoSortExperience)&&
    (s.panelWidth===null||typeof s.panelWidth==="string"&&(s.panelWidth===""||Number.isFinite(Number(s.panelWidth))&&Number(s.panelWidth)>=220&&Number(s.panelWidth)<=1100));
}
export async function readDeviceBackup(file,{inspectPdf=async file=>(await import("./pdf-merge.mjs")).inspectAttachment(file)}={}){
  let entries;
  try{entries=readStoredZip(await file.arrayBuffer());}catch(error){if(error.message===unsupported().message)throw error;throw invalid();}
  if(!entries.has("manifest.json"))throw unsupported();
  let m;
  try{m=JSON.parse(decoder.decode(entries.get("manifest.json")));}catch{throw invalid();}
  if(!plain(m)||m.kind!==DEVICE_BACKUP_KIND)throw unsupported();
  ensure(m.version===1&&typeof m.createdAt==="string"&&Number.isFinite(Date.parse(m.createdAt)));
  const dossiers=unique(m.dossiers,validDossier);
  ensure(m.active===null||dossiers.has(m.active));
  const photoIds=unique(m.photos,p=>plain(p)&&photoId(p.id)&&mime(p.type)&&hash(p.sha256)&&Number.isSafeInteger(p.size)&&p.size>0&&typeof p.path==="string"&&/^photos\/\d+\.bin$/.test(p.path));
  const attachmentIds=unique(m.attachments,p=>plain(p)&&id(p.id)&&typeof p.name==="string"&&p.name.length>0&&/\.pdf$/i.test(p.name)&&!/[\/\\\u0000-\u001f]/.test(p.name)&&
    Number.isSafeInteger(p.size)&&p.size>0&&Number.isSafeInteger(p.pages)&&p.pages>0&&typeof p.signed==="boolean"&&Number.isSafeInteger(p.position)&&p.position>=0&&hash(p.sha256)&&p.fingerprint===p.sha256&&typeof p.path==="string"&&/^pdf\/\d+\.pdf$/.test(p.path));
  ensure(new Set(m.attachments.map(a=>a.position)).size===m.attachments.length);
  ensure(m.dossiers.every(r=>Object.entries(r.photoRefs??{}).every(([slot,ref])=>photoIds.has(ref)&&(slot==="cover"?!!r.model.cover?.data:!!r.model.cv?.data?.person))));
  ensure(m.photos.every(p=>m.dossiers.some(r=>Object.values(r.photoRefs??{}).includes(p.id))));
  ensure(unique(m.selections,s=>plain(s)&&dossiers.has(s.id)&&Array.isArray(s.excluded)&&s.excluded.every(v=>id(v)||typeof v==="string"&&v.startsWith("sha256:")&&hash(v.slice(7)))&&new Set(s.excluded).size===s.excluded.length).size===dossiers.size);
  ensure(validSettings(m.settings)&&(m.legacy===null||typeof m.legacy==="string"));
  // An old safety copy may be damaged and is not active. Never evaluate it.
  const paths=new Set(["manifest.json"]),photos=[],attachments=[];
  for(const [collection,target] of [[m.photos,photos],[m.attachments,attachments]])for(const entry of collection){
    const bytes=entries.get(entry.path);
    ensure(bytes&&bytes.length===entry.size&&!paths.has(entry.path)&&await fingerprintPdf(bytes)===entry.sha256);
    paths.add(entry.path);const {path,...data}=entry;
    if(collection===m.photos){const {size,...photo}=data;target.push({...photo,bytes});}
    else {
      // Verify actual PDF structure, not just declared metadata.
      const actual=await inspectPdf(new File([bytes],entry.name,{type:"application/pdf"}));ensure(actual.pages===entry.pages&&actual.signed===entry.signed);
      target.push({...data,bytes});
    }
  }
  ensure(paths.size===entries.size);
  return {dossiers:m.dossiers,active:m.active,photos,attachments:attachments.sort((a,b)=>a.position-b.position),selections:m.selections,settings:m.settings,legacy:m.legacy};
}

const exclusionsFor=(snapshot,id)=>snapshot.selections.find(s=>s.id===id)?.excluded??[];
const selectedHashes=(snapshot,id)=>new Set(snapshot.attachments.filter(row=>!isAttachmentExcluded({...row,fingerprint:row.sha256},new Set(exclusionsFor(snapshot,id)))).map(r=>r.sha256));
const effectiveExclusions=(source,id,rows)=>{
  // Preserve dormant SHA references and old local IDs, replacing meaningful
  // local IDs with portable fingerprints. New attachments from the other
  // browser stay unchecked in this dossier.
  const previous=exclusionsFor(source,id),selected=selectedHashes(source,id);
  const known=new Map(source.attachments.map(a=>[a.id,a.sha256]));
  const excluded=new Set(previous.map(v=>known.has(v)?"sha256:"+known.get(v):v));
  for(const row of rows){const key="sha256:"+row.sha256;if(!selected.has(row.sha256))excluded.add(key);else excluded.delete(key);}
  return [...excluded];
};
function mergeSnapshots(local,incoming){
  const photos=local.photos.slice(),attachments=local.attachments.slice(),dossiers=copy(local.dossiers),selections=[];
  const photoMap=new Map(),dossierMap=new Map();
  let dossierConflicts=0,duplicates=0,attachmentDuplicates=0;
  for(const p of incoming.photos){
    const same=photos.find(q=>q.type===p.type&&q.sha256===p.sha256);
    const dest=same?.id??(photos.some(q=>q.id===p.id)?randomId():p.id);
    if(!same)photos.push({...p,id:dest});photoMap.set(p.id,dest);
  }
  for(const a of incoming.attachments){
    const same=attachments.find(q=>q.sha256===a.sha256);
    const dest=same?.id??(attachments.some(q=>q.id===a.id)?randomId():a.id);
    if(!same)attachments.push({...a,id:dest,position:Math.max(-1,...attachments.map(q=>q.position))+1});
    else attachmentDuplicates++;
  }
  for(const r of local.dossiers)selections.push({id:r.id,excluded:effectiveExclusions(local,r.id,attachments)});
  for(const input of incoming.dossiers){
    const r=copy(input);if(r.photoRefs)for(const [k,v] of Object.entries(r.photoRefs))r.photoRefs[k]=photoMap.get(v);
    const existing=dossiers.find(d=>d.id===r.id),excluded=effectiveExclusions(incoming,input.id,attachments);
    if(existing&&same(r,existing)&&same([...excluded].sort(),[...selections.find(s=>s.id===r.id).excluded].sort())){
      duplicates++;dossierMap.set(input.id,existing.id);continue;
    }
    if(existing){r.id=randomId();dossierConflicts++;}
    dossiers.push(r);dossierMap.set(input.id,r.id);selections.push({id:r.id,excluded});
  }
  // If no active dossier was present locally, make the transferred active
  // dossier active. Keep a deliberately chosen local active dossier on merge.
  const active=local.active??dossierMap.get(incoming.active)??null,haveLocal=hasDeviceData(local);
  return {snapshot:{dossiers,photos,attachments,selections,active,settings:haveLocal?local.settings:incoming.settings,legacy:local.legacy??incoming.legacy},
    conflicts:dossierConflicts,duplicates,attachmentDuplicates};
}
function replacementSnapshot(local,incoming){
  const snapshot=copy(incoming);
  // A tab opened before the restore must not be able to save a stale active
  // record because the incoming record happened to have its old revision.
  for(const r of snapshot.dossiers){
    const old=local.dossiers.find(d=>d.id===r.id);
    if(old)r.revision=Math.max(r.revision,old.revision)+1;
  }
  return snapshot;
}
export function planDeviceRestore(local,incoming,mode){
  if(mode==="replace")return {snapshot:replacementSnapshot(local,incoming),conflicts:0,duplicates:0,attachmentDuplicates:0};
  if(mode==="merge")return mergeSnapshots(local,incoming);
  throw Error("Wähle aus, wie die Sicherung geöffnet werden soll.");
}

async function writeDossiers(key,snapshot,token){
  await assertTransferOwner(key,token);
  await writing(key,"dossiers",["dossiers","photos","meta"],async tx=>{
    assertMarkerOwner(key,token);
    const dossiers=tx.objectStore("dossiers"),photos=tx.objectStore("photos"),meta=tx.objectStore("meta");
    dossiers.clear();photos.clear();meta.delete("active");
    for(const p of snapshot.photos)photos.put({id:p.id,type:p.type,bytes:p.bytes.slice().buffer});
    for(const d of snapshot.dossiers)dossiers.put(d);
    if(snapshot.active)meta.put(snapshot.active,"active");meta.put(true,"migrated");
  });
}
async function writeAttachments(key,snapshot,token){
  await assertTransferOwner(key,token);
  await writing(key,"pdf-attachments",["entries","files"],async tx=>{
    assertMarkerOwner(key,token);
    const entries=tx.objectStore("entries"),files=tx.objectStore("files");
    entries.clear();files.clear();
    for(const {bytes,sha256,...row} of snapshot.attachments){
      entries.put(row);files.put({id:row.id,bytes:bytes.slice().buffer});
    }
  });
}
function writeSettings(key,snapshot,token,{rollback=false}={}){
  assertMarkerOwner(key,token);
  const prefix=selectionPrefix(key),old=[];
  for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k?.startsWith(prefix))old.push(k);}
  for(const k of [key,key+":indexeddb",...Object.values(stringKeys).map(s=>key+s),...old])localStorage.removeItem(k);
  if(rollback&&snapshot.rawLocal){
    for(const [k,value] of snapshot.rawLocal)setOrRemove(k,value);return;
  }
  for(const s of snapshot.selections)localStorage.setItem(prefix+s.id,JSON.stringify(s.excluded));
  for(const [name,suffix] of Object.entries(stringKeys))setOrRemove(key+suffix,name==="panelWidth"?(snapshot.settings[name]??""):snapshot.settings[name]);
  setOrRemove(key,snapshot.legacy);
  localStorage.setItem(key+":indexeddb","1");
}
async function apply(key,snapshot,token){
  await writeDossiers(key,snapshot,token);await writeAttachments(key,snapshot,token);
  await assertTransferOwner(key,token);writeSettings(key,snapshot,token,{rollback:true});
}
async function journalRead(key){
  return reading(key,"device-transfer-journal",["journal"],tx=>req(tx.objectStore("journal").get("pending")));
}
async function journalClaim(key,token){
  return writing(key,"device-transfer-journal",["journal"],async tx=>{
    const store=tx.objectStore("journal"),old=await req(store.get("pending"));
    // A reservation with no snapshot has never changed user data. It can be
    // reclaimed after a crash before the marker was created.
    if(old&&(old.snapshot||Date.now()-old.at<15000))throw Error("Ein anderer Tab sichert oder überträgt gerade Daten. Versuche es erneut.");
    store.put({token,at:Date.now(),snapshot:null},"pending");
  });
}
async function journalWrite(key,value,token){
  return writing(key,"device-transfer-journal",["journal"],async tx=>{
    const store=tx.objectStore("journal"),old=await req(store.get("pending"));
    if(!old&&value)throw Error("Der Wiederherstellungsspeicher ist nicht verfügbar.");
    if(old&&old.token!==token)throw Error("Ein anderer Tab verwaltet bereits die Wiederherstellung.");
    if(value)store.put(value,"pending");else if(old)store.delete("pending");
  });
}
function marker(key){
  return JSON.parse(localStorage.getItem(transferMarkerKey(key))??"null");
}
function mark(key,token){
  localStorage.setItem(transferMarkerKey(key),JSON.stringify({token,at:Date.now()}));
}
function clearMarker(key,token){
  if(marker(key)?.token===token)localStorage.removeItem(transferMarkerKey(key));
}
function assertMarkerOwner(key,token){
  if(marker(key)?.token!==token)throw Error("Ein anderer Tab hat die Wiederherstellung übernommen.");
}
async function assertTransferOwner(key,token){
  assertMarkerOwner(key,token);
  if((await journalRead(key))?.token!==token)throw Error("Ein anderer Tab hat die Wiederherstellung übernommen.");
  assertMarkerOwner(key,token);
}

// Separate databases cannot share one IndexedDB transaction. Save a durable
// rollback journal before touching either database or localStorage. If the
// tab is closed mid-restore, the next startup rolls the operation back before
// making any dossier available. On quota failure no half import is exposed.
export async function recoverDeviceRestore(key){
  if(!localStorage.getItem(transferMarkerKey(key)))return;
  return withDeviceTransferLock(key,async lockAvailable=>{
    const owner=marker(key);
    if(!owner)return;
    // On HTTP hosts Web Locks may not exist. A fresh heartbeat indicates an
    // active transfer; don't start competing recovery until it expires.
    if(!lockAvailable&&Date.now()-owner.at<15000)throw Error("Eine Wiederherstellung läuft noch. Warte kurz und öffne die App erneut.");
    const pending=await journalRead(key);
    if(!pending){clearMarker(key,owner.token);return;}
    // Claim recovery atomically before writing. A background tab that resumes
    // after a lease expired cannot continue its import or perform rollback:
    // the journal token changes, including when Web Locks are unavailable.
    const token=randomId();await journalWrite(key,{...pending,token,at:Date.now()},pending.token);
    mark(key,token);
    const heartbeat=setInterval(()=>{try{if(marker(key)?.token===token)mark(key,token);}catch{}},2000);
    try{
      if(pending.snapshot)await apply(key,pending.snapshot,token);
      await assertTransferOwner(key,token);await journalWrite(key,null,token);clearMarker(key,token);
    }finally{clearInterval(heartbeat);}
  });
}
function storageError(error){
  if(error?.name==="QuotaExceededError")return Error("Nicht genügend freier Browserspeicher. Die bisherigen Daten bleiben erhalten. Schaffe Platz und versuche es erneut.");
  return Error("Die Sicherung konnte nicht wiederhergestellt werden. Die bisherigen Daten bleiben erhalten. "+(error?.message??""));
}
export async function restoreDeviceBackup(key,incoming,mode,expectedSignature,{failureHook}={}){
  return withDeviceTransferLock(key,async ()=>{
    assertDeviceWritable(key);
    const token=randomId();
    await journalClaim(key,token);let heartbeat,marked=false,journaled=false,committed=false,old=null;
    try{
      mark(key,token);marked=true;
      heartbeat=setInterval(()=>{try{if(marker(key)?.token===token)mark(key,token);}catch{}},2000);
      old=await captureDeviceSnapshot(key,{duringRestore:true});
      if(expectedSignature!==undefined&&snapshotSignature(old)!==expectedSignature)
        throw Error("Die Browserdaten haben sich inzwischen geändert. Schliesse andere Tabs und öffne die Sicherung erneut.");
      const plan=planDeviceRestore(old,incoming,mode);
      if(marker(key)?.token!==token)throw Error("Ein anderer Tab hat die Wiederherstellung unterbrochen.");
      await journalWrite(key,{token,at:Date.now(),snapshot:old},token);journaled=true;
      await writeDossiers(key,plan.snapshot,token);
      if(failureHook)await failureHook("dossiers");
      await writeAttachments(key,plan.snapshot,token);
      if(failureHook)await failureHook("attachments");
      await assertTransferOwner(key,token);writeSettings(key,plan.snapshot,token);localStorage.setItem(transferGenerationKey(key),token);
      if(failureHook)await failureHook("settings");
      await assertTransferOwner(key,token);await journalWrite(key,null,token);journaled=false;committed=true;clearMarker(key,token);marked=false;
      return snapshotSummary(plan.snapshot);
    }catch(error){
      if(committed)throw Error("Die Sicherung wurde wiederhergestellt. Lade die App neu, um die übertragenen Daten zu öffnen.");
      // Once recovery has a different token, only that owner may write or
      // rollback; the stale tab must never clear its marker or journal.
      if(marked&&(marker(key)?.token!==token||(await journalRead(key))?.token!==token))
        throw Error("Ein anderer Tab hat die Wiederherstellung übernommen. Öffne die App erneut.");
      if(journaled){
        try{await apply(key,old,token);await assertTransferOwner(key,token);await journalWrite(key,null,token);journaled=false;}
        catch{throw Error("Die Wiederherstellung wurde unterbrochen. Deine bisherigen Daten sind als lokale Sicherheitskopie erhalten. Lade die App erneut, um sie wiederherzustellen.");}
      }
      await journalWrite(key,null,token);if(marked)clearMarker(key,token);
      throw storageError(error);
    }finally{if(heartbeat)clearInterval(heartbeat);}
  });
}
