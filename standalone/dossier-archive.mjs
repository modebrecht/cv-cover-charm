/* Portable ZIP of ordinary v1 JSON files. No filesystem writes, no network.
 * Central-directory offsets are checked before decompression. */
import {crc32,writeZipEntries,isDeviceBackupZip} from "./zip.mjs";
import {portableFileStem} from "./download-names.mjs";
import {parseProject,serializeProject} from "./project.mjs";
export const MAX_DOSSIERS=100;
const MAX_ENTRY=20*1024*1024,MAX_TOTAL=100*1024*1024;
const decoder=new TextDecoder("utf-8",{fatal:true}),encoder=new TextEncoder();
// Hidden metadata files are ignored by the importer, so a user-provided
// title beginning with a dot must never become a hidden dossier entry.
const cleanName=value=>{const stem=portableFileStem(value,"Dossier",220);return stem.startsWith(".")?"_"+stem:stem;};
function fail(){throw new Error("Das ZIP ist beschädigt oder verwendet ein nicht unterstütztes Format.");}
async function unzipJson(buffer,budget=MAX_TOTAL) {
  if(isDeviceBackupZip(buffer))throw Error("Das ist eine vollständige Gerätesicherung. Öffne sie unter «Gerätewechsel».");
  const bytes=new Uint8Array(buffer),v=new DataView(buffer);
  const u16=p=>{if(p<0||p+2>v.byteLength)fail();return v.getUint16(p,true)};
  const u32=p=>{if(p<0||p+4>v.byteLength)fail();return v.getUint32(p,true)};
  let end=-1;
  for(let p=bytes.length-22;p>=Math.max(0,bytes.length-65557);p--){
    if(u32(p)===0x06054b50 && p+22+u16(p+20)===bytes.length){end=p;break;}
  }
  if(end<0||u16(end+4)||u16(end+6)||u16(end+8)!==u16(end+10))fail();
  const count=u16(end+10),dir=u32(end+16),dirSize=u32(end+12);
  if(count>1000||dir+dirSize!==end)fail();
  let cursor=dir,total=0;
  const files=[];
  for(let i=0;i<count;i++){
    if(u32(cursor)!==0x02014b50||cursor+46>end)fail();
    const flags=u16(cursor+8),method=u16(cursor+10),crc=u32(cursor+16),packed=u32(cursor+20),size=u32(cursor+24);
    const nameLen=u16(cursor+28),extraLen=u16(cursor+30),commentLen=u16(cursor+32),local=u32(cursor+42);
    const next=cursor+46+nameLen+extraLen+commentLen;
    if(next>end)fail();
    const path=decoder.decode(bytes.slice(cursor+46,cursor+46+nameLen)).replaceAll("\\","/");
    cursor=next;
    if(!/\.json$/i.test(path)||path.startsWith("__MACOSX/")||path.split("/").at(-1).startsWith("."))continue;
    if(path.startsWith("/")||path.split("/").some(p=>p===".."||p==="."))fail();
    if(flags&1||![0,8].includes(method)||size>MAX_ENTRY||packed>MAX_TOTAL||++total>MAX_DOSSIERS)fail();
    if(u32(local)!==0x04034b50||u16(local+8)!==method)fail();
    const start=local+30+u16(local+26)+u16(local+28);
    if(start+packed>dir)fail();
    files.push({path,method,crc,size,packed:bytes.subarray(start,start+packed)});
  }
  if(cursor!==end||!files.length)throw new Error("Das ZIP enthält keine Dossier-JSON-Dateien.");
  if(files.reduce((n,f)=>n+f.size,0)>budget)throw new Error("Das entpackte ZIP ist zu gross (max. 100 MB).");
  const projects=[];
  for(const f of files){
    let plain=f.packed;
    if(f.method===8){
      if(!globalThis.DecompressionStream)throw new Error("Dieser Browser kann komprimierte ZIP-Dateien nicht entpacken.");
      let stream;
      try{stream=new Blob([f.packed]).stream().pipeThrough(new DecompressionStream("deflate-raw"));}
      catch{throw new Error("Dieser Browser unterstützt dieses ZIP-Kompressionsformat nicht.");}
      const reader=stream.getReader(),parts=[];let length=0;
      try{
        for(;;){const {done,value}=await reader.read();if(done)break;length+=value.byteLength;if(length>f.size||length>MAX_ENTRY){await reader.cancel();fail();}parts.push(value);}
      }finally{reader.releaseLock();}
      plain=new Uint8Array(length);let offset=0;for(const p of parts){plain.set(p,offset);offset+=p.length;}
    }
    if(plain.length!==f.size||crc32(plain)!==f.crc)fail();
    const name=f.path.split("/").at(-1);
    try{projects.push({title:name.replace(/\.json$/i,""),project:parseProject(decoder.decode(plain))});}
    catch(error){throw new Error("«"+name+"»: "+error.message);}
  }
  return projects;
}
export async function importDossierFiles(files) {
  if(!files.length)return [];
  for(const file of files)if(/\.zip$/i.test(file.name)&&isDeviceBackupZip(await file.slice(0,160).arrayBuffer()))throw Error("Das ist eine vollständige Gerätesicherung. Öffne sie unter «Gerätewechsel».");
  if(files.length>MAX_DOSSIERS||files.reduce((n,f)=>n+f.size,0)>MAX_TOTAL+1024*1024)throw new Error("Maximal 100 Dossiers bzw. 100 MB pro Import.");
  const items=[];let used=0;
  for(const file of files){
    let batch;
    try{
      if(/\.zip$/i.test(file.name))batch=await unzipJson(await file.arrayBuffer(),MAX_TOTAL-used);
      else if(/\.json$/i.test(file.name)){
        if(file.size>MAX_ENTRY||file.size>MAX_TOTAL-used)throw new Error("Die JSON-Dateien sind zu gross (max. 20 MB pro Datei, 100 MB insgesamt).");
        batch=[{title:file.name.replace(/\.json$/i,""),project:parseProject(await file.text())}];
      }else throw new Error("Bitte JSON- oder ZIP-Dateien auswählen.");
    }catch(error){throw new Error("«"+file.name+"»: "+error.message);}
    used+=batch.reduce((n,item)=>n+encoder.encode(serializeProject(item.project)).length,0);
    if(used>MAX_TOTAL)throw new Error("Die entpackten Dossiers sind zu gross (max. 100 MB).");
    items.push(...batch);
    if(items.length>MAX_DOSSIERS)throw new Error("Maximal 100 Dossiers pro Import.");
  }
  return items;
}
export async function exportDossierZip(items) {
  if(items.length>MAX_DOSSIERS)throw new Error("Maximal 100 Dossiers pro ZIP-Backup.");
  const used=new Set(),entries=[];
  for(const {title,project} of items){
    const base=cleanName(title);let name=base+".json",n=2;
    while(used.has(name.toLowerCase()))name=base+" ("+(n++)+").json";
    used.add(name.toLowerCase());
    const bytes=encoder.encode(serializeProject(project));
    if(bytes.length>MAX_ENTRY)throw new Error("Ein Dossier ist für das ZIP-Backup zu gross. Sichere es einzeln als JSON.");
    entries.push({name,bytes});
  }
  if(entries.reduce((n,e)=>n+e.bytes.length,0)>MAX_TOTAL)throw new Error("Das ZIP-Backup ist zu gross (max. 100 MB).");
  // Browser-native compression; use the existing stored ZIP representation
  // when raw DEFLATE is unavailable or would increase size.
  if(globalThis.CompressionStream){
    for(const entry of entries){
      try{
        const packed=new Uint8Array(await new Response(new Blob([entry.bytes]).stream().pipeThrough(new CompressionStream("deflate-raw"))).arrayBuffer());
        if(packed.length<entry.bytes.length)entry.deflated=packed;
      }catch{}
    }
  }
  return new Blob([writeZipEntries(entries)],{type:"application/zip"});
}
