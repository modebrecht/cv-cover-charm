// Only content fingerprints (SHA-256) travel with the editable dossier.
// PDF bytes and filenames remain in the separately saved attachment library.
const prefix="sha256:",validHash=value=>typeof value==="string"&&/^[0-9a-f]{64}$/.test(value);
const isHashKey=value=>typeof value==="string"&&value.startsWith(prefix)&&validHash(value.slice(prefix.length));
const fingerprintKey=row=>validHash(row?.fingerprint)?prefix+row.fingerprint:null;
export const isAttachmentExcluded=(row,excluded)=>excluded.has(row.id)||(fingerprintKey(row)!==null&&excluded.has(fingerprintKey(row)));
// A single checkbox is a single intent. Do not overwrite unrelated choices
// from another open tab whose list has not yet refreshed.
export function reviseOneAttachmentExclusion(previous,row,selected){
  const next=new Set(previous),hash=fingerprintKey(row);
  next.delete(row.id);
  if(hash)next.delete(hash);
  if(!selected)next.add(hash??row.id);
  return [...next];
}
export function reviseAttachmentExclusions(previous,rows,selected){
  // References to absent original bytes must survive restoring the dossier
  // before the attachment backup. Old unmatched local IDs cannot be portable.
  const next=new Set([...previous].filter(isHashKey));
  for(const row of rows){
    const hash=fingerprintKey(row);
    if(hash)next.delete(hash);
    next.delete(row.id);
    if(!selected.has(row.id))next.add(hash??row.id);
  }
  return [...next];
}
export function portableAttachmentExclusions(excluded,rows=[]){
  const hashes=new Set([...excluded].filter(isHashKey).map(key=>key.slice(prefix.length)));
  for(const row of rows)if(validHash(row.fingerprint)&&isAttachmentExcluded(row,excluded))hashes.add(row.fingerprint);
  return [...hashes].sort();
}
export function readPortableAttachmentExclusions(project){
  const portable=project?.pdfAttachmentSelection;
  if(portable?.version!==1||!Array.isArray(portable.excludedSha256))return [];
  return [...new Set(portable.excludedSha256.filter(validHash))].map(h=>prefix+h);
}
export function withPortableAttachmentExclusions(project,hashes){
  const next={...project},clean=[...new Set(hashes.filter(validHash))].sort();
  if(clean.length)next.pdfAttachmentSelection={version:1,excludedSha256:clean};
  else delete next.pdfAttachmentSelection;
  return next;
}
