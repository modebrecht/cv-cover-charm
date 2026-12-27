import {assertDeviceWritable,readDeviceGeneration,withDeviceWriteLock} from "./device-transfer-lock.mjs";
// Independent, browser-only collection shared by dossiers at this app path.
// Metadata and file bytes are separated so opening a list never loads every PDF.
const request=req=>new Promise((resolve,reject)=>{
  req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
});
const finished=tx=>{const result=new Promise((resolve,reject)=>{
  tx.oncomplete=()=>resolve();tx.onabort=()=>reject(tx.error??Error("Speichern abgebrochen."));tx.onerror=()=>{};
});result.catch(()=>{});return result;};
const sorted=rows=>rows.sort((a,b)=>a.position-b.position||a.id.localeCompare(b.id));
const makeId=()=>globalThis.crypto?.randomUUID?.()??Date.now().toString(36)+"-"+Math.random().toString(36).slice(2);
export async function openPdfAttachmentLibrary(storageKey){
  const db=await new Promise((resolve,reject)=>{
    const req=indexedDB.open(storageKey+":pdf-attachments",1);
    req.onupgradeneeded=()=>{req.result.createObjectStore("entries",{keyPath:"id"});req.result.createObjectStore("files",{keyPath:"id"});};
    req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
    req.onblocked=()=>reject(Error("Ein anderer Tab blockiert den Zugriff auf die Beilagen."));
  });
  db.onversionchange=()=>db.close();
  const generation=readDeviceGeneration(storageKey),write=fn=>(...args)=>withDeviceWriteLock(storageKey,generation,()=>fn(...args));
  async function list(){
    const tx=db.transaction("entries","readonly");return sorted(await request(tx.objectStore("entries").getAll()));
  }
  let blobSupport;
  // Some WebKit storage engines persist ArrayBuffers but reject Blob
  // records. Probe real IDB support (temporary add/delete in one
  // transaction), exactly as the portrait library does.
  function canStoreBlob(){
    if(!blobSupport)blobSupport=(async()=>{
      const tx=db.transaction("files","readwrite"),done=finished(tx),store=tx.objectStore("files"),id="cvcc-probe:"+makeId();
      try{await request(store.add({id,blob:new Blob([new Uint8Array([0])],{type:"application/pdf"})}));
        await request(store.delete(id));await done;return true;}
      catch{try{tx.abort();}catch{}await done.catch(()=>{});return false;}
    })();
    return blobSupport;
  }
  async function add(a){
    const useBlob=await canStoreBlob();
    assertDeviceWritable(storageKey,generation);
    const tx=db.transaction(["entries","files"],"readwrite"),done=finished(tx),entries=tx.objectStore("entries"),files=tx.objectStore("files");
    try{
      const existing=await request(entries.getAll());
      if(a.fingerprint){const same=existing.find(x=>x.fingerprint===a.fingerprint);if(same){await done;return same;}}
      const meta={name:a.name,size:a.size,pages:a.pages,signed:!!a.signed,fingerprint:a.fingerprint??null,id:makeId(),position:Math.max(-1,...existing.map(x=>x.position))+1};
      entries.put(meta);files.put(useBlob?{id:meta.id,blob:new Blob([a.bytes],{type:"application/pdf"})}:{id:meta.id,bytes:new Uint8Array(a.bytes).slice().buffer});
      await done;return meta;
    }catch(error){try{tx.abort();}catch{}await done.catch(()=>{});throw error;}
  }
  async function remove(id){
    assertDeviceWritable(storageKey,generation);
    const tx=db.transaction(["entries","files"],"readwrite"),done=finished(tx);
    tx.objectStore("entries").delete(id);tx.objectStore("files").delete(id);await done;
  }
  async function reorder(ids){
    assertDeviceWritable(storageKey,generation);
    const tx=db.transaction("entries","readwrite"),done=finished(tx),store=tx.objectStore("entries");
    try{
      const existing=sorted(await request(store.getAll())),byId=new Map(existing.map(x=>[x.id,x])),order=[];
      for(const id of ids)if(byId.has(id)){order.push(byId.get(id));byId.delete(id);}
      order.push(...byId.values());
      order.forEach((a,position)=>store.put({...a,position}));await done;
      return order.map((a,position)=>({...a,position}));
    }catch(error){try{tx.abort();}catch{}await done.catch(()=>{});throw error;}
  }
  async function rename(id,name){
    assertDeviceWritable(storageKey,generation);
    const tx=db.transaction("entries","readwrite"),done=finished(tx),store=tx.objectStore("entries");
    try{
      const entry=await request(store.get(id));if(!entry)throw Error("Diese Beilage ist nicht mehr in der Sammlung.");
      const updated={...entry,name};store.put(updated);await done;return updated;
    }catch(error){try{tx.abort();}catch{}await done.catch(()=>{});throw error;}
  }
  async function setFingerprint(id,fingerprint){
    assertDeviceWritable(storageKey,generation);
    const tx=db.transaction("entries","readwrite"),done=finished(tx),store=tx.objectStore("entries");
    try{
      const entry=await request(store.get(id));if(!entry)throw Error("Diese Beilage ist nicht mehr in der Sammlung.");
      const updated=entry.fingerprint?entry:{...entry,fingerprint};
      if(!entry.fingerprint)store.put(updated);await done;return updated;
    }catch(error){try{tx.abort();}catch{}await done.catch(()=>{});throw error;}
  }
  async function read(id){
    const tx=db.transaction("files","readonly"),r=await request(tx.objectStore("files").get(id));
    if(r?.bytes instanceof ArrayBuffer)return new Uint8Array(r.bytes);
    if(!(r?.blob instanceof Blob))throw Error("Diese Beilage ist nicht mehr in der Sammlung.");
    return new Uint8Array(await r.blob.arrayBuffer());
  }
  return {list,add:write(add),remove:write(remove),reorder:write(reorder),rename:write(rename),read,setFingerprint:write(setFingerprint)};
}
// Private browsing/storage errors do not stop a normal PDF export. This
// explicit fallback keeps valid files for this tab only, until it reloads.
export function createTemporaryPdfAttachmentLibrary(){
  let rows=[],files=new Map();
  return {
    list:async()=>rows.slice(),
    add:async a=>{
      if(a.fingerprint){const same=rows.find(x=>x.fingerprint===a.fingerprint);if(same)return same;}
      const {bytes,...info}=a,meta={...info,id:makeId(),position:rows.length};rows.push(meta);files.set(meta.id,bytes);return meta;
    },
    remove:async id=>{rows=rows.filter(a=>a.id!==id);files.delete(id);},
    rename:async (id,name)=>{const i=rows.findIndex(a=>a.id===id);if(i<0)throw Error("Diese Beilage ist nicht mehr in der Sammlung.");rows[i]={...rows[i],name};return rows[i];},
    reorder:async ids=>{const rest=new Map(rows.map(a=>[a.id,a])),order=[];for(const id of ids)if(rest.has(id)){order.push(rest.get(id));rest.delete(id);}rows=[...order,...rest.values()].map((a,position)=>({...a,position}));return rows.slice();},
    setFingerprint:async (id,fingerprint)=>{const i=rows.findIndex(a=>a.id===id);if(i<0)throw Error("Diese Beilage ist nicht mehr in der Sammlung.");if(!rows[i].fingerprint)rows[i]={...rows[i],fingerprint};return rows[i];},
    read:async id=>{if(!files.has(id))throw Error("Diese Beilage ist nicht mehr in der Sammlung.");return files.get(id);},
  };
}
