import test from "node:test";
import assert from "node:assert/strict";
import {deflateRawSync} from "node:zlib";
import {createBlankModernProject} from "../../standalone/project.mjs";
import {exportDossierZip,importDossierFiles} from "../../standalone/dossier-archive.mjs";
import {crc32} from "../../standalone/zip.mjs";
const p=createBlankModernProject(new Date("2026-01-01"));
p.cover.data.vorname="Mira";
const file=(name,text)=>new File([text],name);
test("ZIP backup uses portable unique JSON filenames and retains public fields",async()=>{
 const zip=await exportDossierZip([{title:"Mira",project:p},{title:"Mira",project:p}]);
 const imported=await importDossierFiles([file("backup.zip",zip)]);
 assert.deepEqual(imported.map(x=>x.title),["Mira","Mira (2)"]);
 assert.deepEqual(imported[0].project.cover,p.cover);
 assert.deepEqual(imported[0].project.cv,p.cv);
 assert.deepEqual(imported[0].project.letter,p.letter);
});
test("multi JSON validates all input",async()=>{
 const valid=file("one.json",JSON.stringify(p));
 assert.equal((await importDossierFiles([valid,valid])).length,2);
 await assert.rejects(()=>importDossierFiles([valid,file("broken.json","{}")]),/kein CVCC/);
});
test("reads standard deflate ZIP and rejects bad CRC",async()=>{
 const data=Buffer.from(JSON.stringify(p)),packed=deflateRawSync(data),name=Buffer.from("Dossier.json");
 const local=Buffer.alloc(30+name.length),central=Buffer.alloc(46+name.length),end=Buffer.alloc(22);
 local.writeUInt32LE(0x04034b50,0);local.writeUInt16LE(20,4);local.writeUInt16LE(8,8);
 local.writeUInt32LE(crc32(data),14);local.writeUInt32LE(packed.length,18);local.writeUInt32LE(data.length,22);local.writeUInt16LE(name.length,26);name.copy(local,30);
 central.writeUInt32LE(0x02014b50,0);central.writeUInt16LE(20,4);central.writeUInt16LE(20,6);central.writeUInt16LE(8,10);
 central.writeUInt32LE(crc32(data),16);central.writeUInt32LE(packed.length,20);central.writeUInt32LE(data.length,24);central.writeUInt16LE(name.length,28);name.copy(central,46);
 end.writeUInt32LE(0x06054b50,0);end.writeUInt16LE(1,8);end.writeUInt16LE(1,10);end.writeUInt32LE(central.length,12);end.writeUInt32LE(local.length+packed.length,16);
 const good=Buffer.concat([local,packed,central,end]);
 assert.equal((await importDossierFiles([file("deflated.zip",good)]))[0].project.cover.data.vorname,"Mira");
 central.writeUInt32LE(0,16);
 await assert.rejects(()=>importDossierFiles([file("bad.zip",Buffer.concat([local,packed,central,end]))]),/beschädigt/);
});
