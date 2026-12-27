// Cross-tab fencing for a complete browser restore. Existing views may read,
// but edits/metadata writes from views opened before a restore are stale.
export const transferMarkerKey=storageKey=>storageKey+":device-import";
export const transferGenerationKey=storageKey=>storageKey+":device-generation";
export function readDeviceGeneration(storageKey){
  try{return localStorage.getItem(transferGenerationKey(storageKey));}catch{return null;}
}
export function assertDeviceWritable(storageKey,expectedGeneration){
  let marker,generation;try{marker=localStorage.getItem(transferMarkerKey(storageKey));generation=localStorage.getItem(transferGenerationKey(storageKey));}catch{return;}
  if(marker)throw Error("Auf diesem Gerät läuft eine Wiederherstellung. Öffne die App danach neu.");
  if(expectedGeneration!==undefined&&generation!==expectedGeneration)throw Error("Die Browserdaten wurden in einem anderen Tab wiederhergestellt. Öffne die App neu, bevor du sie weiter bearbeitest.");
}
export function withDeviceWriteLock(storageKey,generation,action){
  const run=()=>{assertDeviceWritable(storageKey,generation);return action();};
  const locks=globalThis.navigator?.locks;
  return locks?locks.request(transferMarkerKey(storageKey),{mode:"shared",ifAvailable:true},lock=>{
    if(!lock)throw Error("Auf diesem Gerät läuft eine Wiederherstellung. Öffne die App danach neu.");
    return run();
  }):run();
}
export function withDeviceTransferLock(storageKey,action){
  const locks=globalThis.navigator?.locks;
  return locks?locks.request(transferMarkerKey(storageKey),{ifAvailable:true},lock=>{
    if(!lock)throw Error("Ein anderer Tab bearbeitet gerade Daten. Versuche es erneut.");
    return action(true);
  }):action(false);
}
