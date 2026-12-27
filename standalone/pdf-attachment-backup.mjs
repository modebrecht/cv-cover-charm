// Portable, browser-only backups of original PDF bytes. No dossier JSON or
// personal data other than the explicitly chosen PDF collection is included.
import {crc32,writeZipEntries,isDeviceBackupZip} from "./zip.mjs";
const MAX_BYTES=200*1024*1024,MAX_FILES=200;
export const safePdfName=value=>{
  let stem=String(value??"Beilage").replace(/\.pdf$/i,"").replace(/[\\/:*?"<>|\u0000-\u001f\u007f]/g," ").trim().replace(/[. ]+$/g,"");
  // Windows reserves these device names even with a file extension.
  if(/^(?:CON|PRN|AUX|NUL|COM[1-9¹²³]|LPT[1-9¹²³])(?:\.|$)/i.test(stem))stem="_"+stem;
  let bounded="",length=0;const encoder=new TextEncoder();
  for(const char of stem){const n=encoder.encode(char).length;if(length+n>240)break;bounded+=char;length+=n;}
  return (bounded.trim().replace(/[. ]+$/g,"")||"Beilage")+".pdf";
};
const oversized=()=>Error("Diese Beilagensicherung ist zu gross (maximal 200 MB oder 200 Dateien). Sichere oder öffne die PDFs einzeln.");
const invalid=()=>Error("Die Beilagensicherung ist beschädigt oder wird nicht unterstützt. Wähle eine gültige Sicherung oder einzelne PDF-Dateien.");
export function assertAttachmentBackupSize(entries){
  if(!entries.length)throw Error("Es sind noch keine Beilagen gespeichert.");
  if(entries.length>MAX_FILES||entries.reduce((sum,e)=>sum+(e.bytes?.length??e.size??0),0)>MAX_BYTES)throw oversized();
}
export function createAttachmentBackup(entries){
  assertAttachmentBackupSize(entries);
  const used=new Set(),files=[];
  for(const e of entries){
    const name=safePdfName(e.name);let path=name,index=1;
    while(used.has(path.toLowerCase()))path=(++index)+"/"+name;
    used.add(path.toLowerCase());files.push({name:path,bytes:e.bytes});
  }
  return new Blob([writeZipEntries(files)],{type:"application/zip"});
}
async function decompress(packed,size){
  if(!globalThis.DecompressionStream)throw Error("Dieser Browser kann diese Sicherung nicht entpacken. Öffne die einzelnen PDFs.");
  let reader;
  try{reader=new Blob([packed]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader();}
  catch{throw invalid();}
  const chunks=[];let length=0;
  try{
    for(;;){const {done,value}=await reader.read();if(done)break;length+=value.length;
      if(length>size||length>MAX_BYTES){await reader.cancel();throw invalid();}chunks.push(value);}
  }catch{throw invalid();}
  finally{reader.releaseLock();}
  const bytes=new Uint8Array(length);let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.length;}
  return bytes;
}
export async function readAttachmentBackup(file){
  if(isDeviceBackupZip(await file.slice(0,160).arrayBuffer()))throw Error("Das ist eine vollständige Gerätesicherung. Öffne sie unter «Gerätewechsel».");
  if(file.size>MAX_BYTES+1024*1024)throw oversized();
  const buffer=await file.arrayBuffer();
  if(isDeviceBackupZip(buffer))throw Error("Das ist eine vollständige Gerätesicherung. Öffne sie unter «Gerätewechsel».");
  const bytes=new Uint8Array(buffer),v=new DataView(buffer),decoder=new TextDecoder("utf-8",{fatal:true});
  const u16=p=>{if(p<0||p+2>bytes.length)throw invalid();return v.getUint16(p,true);};
  const u32=p=>{if(p<0||p+4>bytes.length)throw invalid();return v.getUint32(p,true);};
  let end=-1;
  for(let p=bytes.length-22;p>=Math.max(0,bytes.length-65557);p--)if(u32(p)===0x06054b50&&p+22+u16(p+20)===bytes.length){end=p;break;}
  if(end<0||u16(end+4)||u16(end+6)||u16(end+8)!==u16(end+10))throw invalid();
  const count=u16(end+10),dir=u32(end+16),dirSize=u32(end+12);
  if(count>1000||dir+dirSize!==end)throw invalid();
  let cursor=dir,total=0;const files=[],seenPaths=new Set(),ranges=[];
  for(let i=0;i<count;i++){
    if(cursor+46>end||u32(cursor)!==0x02014b50)throw invalid();
    const flags=u16(cursor+8),method=u16(cursor+10),crc=u32(cursor+16),packed=u32(cursor+20),size=u32(cursor+24);
    const nameLen=u16(cursor+28),extra=u16(cursor+30),comment=u16(cursor+32),disk=u16(cursor+34),local=u32(cursor+42),next=cursor+46+nameLen+extra+comment;
    if(next>end)throw invalid();
    let path;try{path=decoder.decode(bytes.subarray(cursor+46,cursor+46+nameLen)).replaceAll("\\","/");}catch{throw invalid();}
    cursor=next;
    const name=path.split("/").at(-1);
    if(!/\.pdf$/i.test(name)||path.startsWith("__MACOSX/"))continue;
    if(path.startsWith("/")||/^[A-Za-z]:/.test(path)||path.split("/").some(part=>part===".."||part==="."))throw invalid();
    const pathKey=path;
    if(seenPaths.has(pathKey))throw invalid();seenPaths.add(pathKey);
    if(disk||flags&1||![0,8].includes(method)||local+30>dir||u32(local)!==0x04034b50||u16(local+6)!==flags||u16(local+8)!==method)throw invalid();
    const localNameLength=u16(local+26),start=local+30+localNameLength+u16(local+28);
    if(start+packed>dir||ranges.some(([a,b])=>local<b&&start+packed>a))throw invalid();
    let localPath;try{localPath=decoder.decode(bytes.subarray(local+30,local+30+localNameLength)).replaceAll("\\","/");}catch{throw invalid();}
    if(localPath!==path)throw invalid();
    // With a data descriptor (bit 3), CRC and lengths are in the central directory.
    if(!(flags&8)&&(u32(local+14)!==crc||u32(local+18)!==packed||u32(local+22)!==size))throw invalid();
    ranges.push([local,start+packed]);
    total+=size;if(total>MAX_BYTES||files.length>=MAX_FILES)throw oversized();
    files.push({name:safePdfName(name),method,crc,size,packed:bytes.subarray(start,start+packed)});
  }
  if(cursor!==end)throw invalid();
  if(!files.length)throw Error("Diese Sicherung enthält keine PDF-Beilagen. Wähle gespeicherte PDFs oder eine Beilagensicherung.");
  const result=[];
  for(const f of files){
    const plain=f.method===0?f.packed:await decompress(f.packed,f.size);
    if(plain.length!==f.size||crc32(plain)!==f.crc)throw invalid();
    result.push(new File([plain],f.name,{type:"application/pdf"}));
  }
  return result;
}
