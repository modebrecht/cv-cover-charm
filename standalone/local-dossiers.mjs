import {assertDeviceWritable,readDeviceGeneration,withDeviceWriteLock} from "./device-transfer-lock.mjs";
import {updateDocumentHistory,historyDisplayEntries} from "./dossier-history.mjs";
/* Browser-only dossier repository. The public v1 model is unchanged. Only
 * internal records omit embedded portraits; binary data lives in photos. */
import {parseProject,parseStoredProject,serializeProject,readApplicationStatus,setApplicationStatus,readDossierTitle} from "./project.mjs";
const request=req=>new Promise((resolve,reject)=>{
  req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
});
const finished=tx=>{const result=new Promise((resolve,reject)=>{
  tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error??new Error("Speichern abgebrochen."));
  tx.onerror=()=>{}; // abort is the definitive transaction result
});result.catch(()=>{});return result;};
export const databaseName=key=>key+":dossiers";
export const newDossierId=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,"0")).join("");
const photoSlots=[["cover",p=>p?.cover?.data],["cv",p=>p?.cv?.data?.person]];
const base64Blob=value=>{
  const m=/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);
  if(!m)return null;
  try{
    const raw=atob(m[2]);
    // Preserve non-canonical imported values exactly by leaving them in JSON.
    if(btoa(raw)!==m[2])return null;
    return new Blob([Uint8Array.from(raw,c=>c.charCodeAt(0))],{type:m[1]});
  }catch{return null}
};
const dataUrl=blob=>new Promise((resolve,reject)=>{
  const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.readAsDataURL(blob);
});
const cleanText=value=>typeof value==="string"?value.trim().replace(/\s+/g," "):"";
function dossierIdentity(project) {
  const cover=project?.cover?.data,letter=project?.letter?.data;
  let job=cleanText(cover?.beruf);
  if(!job){
    const subject=cleanText(letter?.betreff);
    // Only use the subject if it actually identifies an occupation.
    const match=subject.match(/(?:lehrstelle|ausbildungsplatz|bewerbung)(?:\s+\S+){0,5}\s+als\s+(.+)/i)
      ?? subject.match(/^bewerbung\s+als\s+(.+)/i);
    job=match?match[1].trim():"";
  }
  const company=cleanText(cover?.lehrbetrieb)||cleanText(letter?.empfaengerFirma);
  return {job,company};
}
export function automaticDossierTitle(project) {
  const {job,company}=dossierIdentity(project);
  return [...new Set([job,company].filter(Boolean))].join(" · ");
}
const titleFor=automaticDossierTitle;
export function photoForNewDossier(previous,blank) {
  // Choose the existing title portrait first; a CV-only portrait also works.
  // If both were deliberately different, preserve each one independently.
  const cover=previous?.cover?.data?.foto,cv=previous?.cv?.data?.person?.foto;
  blank.cover.data.foto=cover||cv||null;
  blank.cv.data.person.foto=cv||cover||null;
  return blank;
}
export async function openDossierStore(storageKey) {
  if(!globalThis.indexedDB)throw new Error("IndexedDB ist nicht verfügbar.");
  const opening=indexedDB.open(databaseName(storageKey),1);
  opening.onupgradeneeded=()=>{
    const db=opening.result;
    db.createObjectStore("dossiers",{keyPath:"id"});
    db.createObjectStore("photos",{keyPath:"id"});
    db.createObjectStore("meta");
  };
  const db=await new Promise((resolve,reject)=>{
    opening.onsuccess=()=>resolve(opening.result);
    opening.onerror=()=>reject(opening.error);
    opening.onblocked=()=>reject(new Error("Lokaler Speicher ist durch einen anderen Tab blockiert."));
  });
  db.onversionchange=()=>db.close();
  const cache=new Map(),generation=readDeviceGeneration(storageKey);
  const write=fn=>(...args)=>withDeviceWriteLock(storageKey,generation,()=>fn(...args));
  let photoBlobSupport;
  // Some WebKit engines can clone Blobs in memory yet abort an IndexedDB
  // transaction when persisting one. Test the actual storage capability
  // once, not the user agent. The probe is added and removed in the same
  // atomic transaction and never references or changes a user's dossier.
  async function canStorePhotoBlob(){
    if(!photoBlobSupport)photoBlobSupport=(async()=>{
      const tx=db.transaction("photos","readwrite"),done=finished(tx);
      try{
        const store=tx.objectStore("photos"),id="cvcc-probe:"+newDossierId();
        await request(store.add({id,blob:new Blob([new Uint8Array([0])],{type:"application/octet-stream"})}));
        await request(store.delete(id));await done;return true;
      }catch{try{tx.abort();}catch{}await done.catch(()=>{});return false;}
    })();
    return photoBlobSupport;
  }
  async function encode(project) {
    const model=parseStoredProject(serializeProject(project)),photoRefs={},photos=[];
    for(const [slot,get] of photoSlots){
      const obj=get(model),value=obj?.foto;
      if(typeof value!=="string")continue;
      let item=cache.get(value);
      if(!item){
        const blob=base64Blob(value);
        // Same content ID and binary size in either representation. Keep
        // the old Blob form when supported; otherwise store an ArrayBuffer
        // plus MIME type, compatible with the same v1 JSON and references.
        if(!blob)continue;
        const bytes=await blob.arrayBuffer();
        const id=crypto.subtle?blob.type+":"+Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),b=>b.toString(16).padStart(2,"0")).join(""):newDossierId();
        item=await canStorePhotoBlob()?{id,blob}:{id,bytes,type:blob.type};cache.set(value,item);
        if(cache.size>8)cache.delete(cache.keys().next().value);
      }
      photoRefs[slot]=item.id;photos.push(item);obj.foto=null;
    }
    return {model,photoRefs,photos};
  }
  async function hydrate(record,tx) {
    if(!record)return null;
    const model=structuredClone(record.model);
    const refs=Object.entries(record.photoRefs??{});
    if(refs.length){
      const all=await Promise.all(refs.map(async ([slot,id])=>[slot,await request(tx.objectStore("photos").get(id))]));
      for(const [slot,item] of all){
        const backup=item?.bytes instanceof ArrayBuffer&&/^image\/(jpeg|png|webp)$/.test(item.type??"")?new Blob([item.bytes],{type:item.type}):null;
        const photo=item?.blob instanceof Blob?item.blob:backup;
        if(!photo)throw new Error("Ein gespeichertes Foto fehlt. Das Dossier wurde nicht verändert.");
        const dest=photoSlots.find(([key])=>key===slot)?.[1](model);
        if(dest)dest.foto=await dataUrl(photo);
      }
    }
    return {id:record.id,revision:record.revision,title:record.title,project:parseStoredProject(JSON.stringify(model))};
  }
  async function collectUnreferenced(tx) {
    const records=await request(tx.objectStore("dossiers").getAll());
    const used=new Set(records.flatMap(r=>Object.values(r.photoRefs??{})));
    const photos=tx.objectStore("photos");
    for(const id of await request(photos.getAllKeys()))if(!used.has(id))photos.delete(id);
  }
  async function migrate(legacy) {
    const encoded=legacy?await encode(legacy):null;
    assertDeviceWritable(storageKey,generation);
    const tx=db.transaction(["meta","photos","dossiers"],"readwrite"),done=finished(tx);
    try{
      const meta=tx.objectStore("meta");
      if(!await request(meta.get("migrated"))){
        if(encoded){
          const id=newDossierId();
          for(const photo of encoded.photos)tx.objectStore("photos").put(photo);
          tx.objectStore("dossiers").add({id,revision:1,title:readDossierTitle(legacy),label:titleFor(legacy),created:Date.now(),updated:Date.now(),model:encoded.model,photoRefs:encoded.photoRefs});
          meta.put(id,"active");
        }
        meta.put(true,"migrated");
      }
      await done;
    }catch(error){try{tx.abort();}catch{}await done.catch(()=>{});throw error;}
  }
  async function readActive(){
    const tx=db.transaction(["meta","dossiers","photos"],"readonly");
    const id=await request(tx.objectStore("meta").get("active"));
    const record=id?await request(tx.objectStore("dossiers").get(id)):null;
    return hydrate(record,tx);
  }
  async function list(){
    const tx=db.transaction("dossiers","readonly");
    const records=await request(tx.objectStore("dossiers").getAll());
    const ranks=new Map([...records].sort((a,b)=>(a.created??a.updated)-(b.created??b.updated)||a.id.localeCompare(b.id)).map((r,i)=>[r.id,i+1]));
    return records.sort((a,b)=>b.updated-a.updated||a.id.localeCompare(b.id))
      .map(({id,revision,title,sourceName,model,updated})=>{
        const automatic=titleFor(model);
        const custom=title==="Unbenanntes Dossier"?"":title||"";
        const fallback=sourceName&&!/^(?:cvcc[-_ ]?dossier(?:[-_ ].*)?|unbenanntes dossier)$/i.test(sourceName)?sourceName:"Dossier "+ranks.get(id);
        return {id,revision,title:custom||automatic||fallback,customTitle:custom,automaticTitle:automatic||fallback,...dossierIdentity(model),updated,applicationStatus:readApplicationStatus(model)};
      });
  }
  async function read(id){
    const tx=db.transaction(["dossiers","photos"],"readonly");
    return hydrate(await request(tx.objectStore("dossiers").get(id)),tx);
  }
  async function save(id,project,expectedRevision,{select=false,historyReason,recordHistory=true,requireHistoryPart,title}={}){
    const encoded=await encode(project);
    assertDeviceWritable(storageKey,generation);
    const tx=db.transaction(["meta","photos","dossiers"],"readwrite"),done=finished(tx);
    try{
      const dossiers=tx.objectStore("dossiers");
      const old=await request(dossiers.get(id));
      if((old?.revision??0)!==expectedRevision){
        tx.abort();await done.catch(()=>{});
        throw new Error("Dieses Dossier wurde in einem anderen Tab geändert. Sichere deinen aktuellen Zwischenstand.");
      }
      const revision=expectedRevision+1;
      const photoStore=tx.objectStore("photos");
      for(const pic of encoded.photos){
        if(!await request(photoStore.getKey(pic.id)))photoStore.add(pic);
      }
      const versions=old&&recordHistory?updateDocumentHistory(old.model,encoded.model,old.history,old.historyBurst,revision,Date.now(),historyReason)
        :{history:old?.history??{},burst:old?.historyBurst??{}};
      if(requireHistoryPart&&!versions.history[requireHistoryPart]?.some(entry=>entry.id===revision+"-"+requireHistoryPart))throw new Error("Dieser Stand konnte nicht im Verlauf gesichert werden. Der bisherige Inhalt bleibt erhalten.");
      dossiers.put({id,revision,title:title===undefined?(old?.title??readDossierTitle(project)):readDossierTitle({dossierTitle:title}),sourceName:old?.sourceName??"",label:titleFor(project),created:old?.created??old?.updated??Date.now(),updated:Date.now(),model:encoded.model,photoRefs:encoded.photoRefs,history:versions.history,historyBurst:versions.burst});
      if(select)tx.objectStore("meta").put(id,"active");
      // Only scan/collect when portrait references actually changed.
      if(old&&JSON.stringify(old.photoRefs)!==JSON.stringify(encoded.photoRefs))await collectUnreferenced(tx);
      await done;
      return revision;
    }catch(error){try{tx.abort();}catch{}await done.catch(()=>{});throw error;}
  }
  async function saveBatch(items) {
    if(!items.length)return [];
    const entries=[];
    for(const item of items)entries.push({id:newDossierId(),title:item.title?.trim().slice(0,150)??"",project:item.project,encoded:await encode(item.project)});
    assertDeviceWritable(storageKey,generation);
    const tx=db.transaction(["dossiers","photos","meta"],"readwrite"),done=finished(tx);
    try{
      const photos=tx.objectStore("photos"),dossiers=tx.objectStore("dossiers");
      for(const item of entries){
        for(const pic of item.encoded.photos)if(!await request(photos.getKey(pic.id)))photos.add(pic);
        dossiers.add({id:item.id,revision:1,title:readDossierTitle(item.project),sourceName:item.title,label:titleFor(item.project),created:Date.now(),updated:Date.now(),model:item.encoded.model,photoRefs:item.encoded.photoRefs});
      }
      tx.objectStore("meta").put(entries[0].id,"active");
      await done;
    }catch(error){try{tx.abort();}catch{}await done.catch(()=>{});throw error;}
    return entries.map(({id,project})=>({id,title:readDossierTitle(project),revision:1,project}));
  }
  async function select(id,{validateEditor=false}={}){
    const selected=await read(id);
    if(!selected)return null;
    if(validateEditor)parseProject(JSON.stringify(selected.project));
    assertDeviceWritable(storageKey,generation);
    const tx=db.transaction(["dossiers","meta"],"readwrite"),done=finished(tx);
    const record=await request(tx.objectStore("dossiers").get(id));
    if(!record||record.revision!==selected.revision){
      tx.abort();await done.catch(()=>{});
      throw new Error("Das Dossier wurde geändert. Bitte erneut öffnen.");
    }
    tx.objectStore("meta").put(id,"active");
    await done;
    return selected;
  }
  async function changeApplicationStatus(id,code,label,expectedRevision){
    assertDeviceWritable(storageKey,generation);
    const tx=db.transaction("dossiers","readwrite"),done=finished(tx),store=tx.objectStore("dossiers");
    try{
      const old=await request(store.get(id));
      if(!old)throw new Error("Dieses Dossier wurde bereits gelöscht.");
      // Use the same revision guard as document editing. A stale tab cannot
      // silently undo the status or any document changes in another tab.
      if(old.revision!==expectedRevision)throw new Error("Das Dossier wurde geändert. Öffne die Übersicht erneut.");
      const model=setApplicationStatus(old.model,code,label);
      if(model===old.model){await done;return {revision:old.revision,applicationStatus:readApplicationStatus(old.model),stored:old.model.applicationStatus};}
      const revision=old.revision+1;
      // Status edits leave document history, photos and list order unchanged.
      store.put({...old,revision,model});
      await done;return {revision,applicationStatus:readApplicationStatus(model),stored:model.applicationStatus};
    }catch(error){try{tx.abort();}catch{}await done.catch(()=>{});throw error;}
  }
  async function rename(id,title){
    assertDeviceWritable(storageKey,generation);
    const tx=db.transaction("dossiers","readwrite"),done=finished(tx),store=tx.objectStore("dossiers");
    const old=await request(store.get(id));
    if(!old){await done;throw Error("Dieses Dossier wurde bereits gelöscht.");}
    store.put({...old,title:readDossierTitle({dossierTitle:title})});
    await done;
  }
  async function remove(id){
    assertDeviceWritable(storageKey,generation);
    const tx=db.transaction(["dossiers","photos","meta"],"readwrite"),done=finished(tx);
    const meta=tx.objectStore("meta"),dossiers=tx.objectStore("dossiers");
    dossiers.delete(id);
    const active=await request(meta.get("active"));
    if(active===id)meta.delete("active");
    await collectUnreferenced(tx);await done;
  }
  async function listHistory(id,part){
    const record=await request(db.transaction("dossiers","readonly").objectStore("dossiers").get(id));
    return historyDisplayEntries(record?.model,part,record?.history?.[part]??[]);
  }
  async function readHistory(id,part,version){
    const record=await request(db.transaction("dossiers","readonly").objectStore("dossiers").get(id));
    return record?.history?.[part]?.find(entry=>entry.id===version)?.state??null;
  }
  const isMigrated=()=>request(db.transaction("meta","readonly").objectStore("meta").get("migrated"));
  return {migrate:write(migrate),isMigrated,readActive,list,read,save:write(save),saveBatch:write(saveBatch),select:write(select),rename:write(rename),changeApplicationStatus:write(changeApplicationStatus),remove:write(remove),listHistory,readHistory,close:()=>db.close()};
}
