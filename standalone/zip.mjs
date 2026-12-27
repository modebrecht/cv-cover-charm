// Framework-free adaptation of src/lib/docx-next/zip.ts (writer only).
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i += 1) {
    let c = i;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[i] = c >>> 0;
  }
  return table;
})();

export function crc32(bytes            ) {
  let crc = 0xffffffff;
  for (const byte of bytes) crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function writeU16(target            , offset        , value        ) {
  target[offset] = value & 0xff;
  target[offset + 1] = (value >>> 8) & 0xff;
}

function writeU32(target            , offset        , value        ) {
  target[offset] = value & 0xff;
  target[offset + 1] = (value >>> 8) & 0xff;
  target[offset + 2] = (value >>> 16) & 0xff;
  target[offset + 3] = (value >>> 24) & 0xff;
}

function concat(parts              ) {
  const out = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
}

export function writeZipEntries(entries            ) {
  const encoder = new TextEncoder();
  const localParts               = [];
  const centralParts               = [];
  let localOffset = 0;

  for (const entry of entries) {
    const name = encoder.encode(entry.name);
    const checksum = crc32(entry.bytes);
    const packed = entry.deflated ?? entry.bytes;
    const method = entry.deflated ? 8 : 0;
    const local = new Uint8Array(30 + name.length);
    writeU32(local, 0, 0x04034b50);
    writeU16(local, 4, 20);
    writeU16(local, 6, 0x0800);
    writeU16(local, 8, method);
    writeU32(local, 14, checksum);
    writeU32(local, 18, packed.length);
    writeU32(local, 22, entry.bytes.length);
    writeU16(local, 26, name.length);
    local.set(name, 30);
    localParts.push(local, packed);

    const central = new Uint8Array(46 + name.length);
    writeU32(central, 0, 0x02014b50);
    writeU16(central, 4, 20);
    writeU16(central, 6, 20);
    writeU16(central, 8, 0x0800);
    writeU16(central, 10, method);
    writeU32(central, 16, checksum);
    writeU32(central, 20, packed.length);
    writeU32(central, 24, entry.bytes.length);
    writeU16(central, 28, name.length);
    writeU32(central, 42, localOffset);
    central.set(name, 46);
    centralParts.push(central);
    localOffset += local.length + packed.length;
  }

  const directory = concat(centralParts);
  const end = new Uint8Array(22);
  writeU32(end, 0, 0x06054b50);
  writeU16(end, 8, entries.length);
  writeU16(end, 10, entries.length);
  writeU32(end, 12, directory.length);
  writeU32(end, 16, localOffset);
  return concat([...localParts, directory, end]);
}

// Complete browser backups start with a stored manifest. This lightweight
// detection helps the existing single-purpose import dialogs route users
// correctly without parsing or mutating unrelated archive contents.
export function isDeviceBackupZip(buffer){
  try{
    const bytes=buffer instanceof Uint8Array?buffer:new Uint8Array(buffer),view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
    if(bytes.length<30||view.getUint32(0,true)!==0x04034b50||view.getUint16(8,true)!==0)return false;
    const nameLen=view.getUint16(26,true),extraLen=view.getUint16(28,true),size=view.getUint32(18,true),start=30+nameLen+extraLen;
    if(start>bytes.length||nameLen!==13||new TextDecoder().decode(bytes.subarray(30,30+nameLen))!=="manifest.json")return false;
    // Check only a short prefix; the other import tools can now direct even
    // very large complete backups to the right screen without loading them.
    return new TextDecoder().decode(bytes.subarray(start,Math.min(start+size,start+80))).startsWith('{"kind":"cvcc-browser-backup",');
  }catch{return false;}
}
