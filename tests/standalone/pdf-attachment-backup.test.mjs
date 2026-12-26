import test from "node:test";
import assert from "node:assert/strict";
import {deflateRawSync} from "node:zlib";
import {writeZipEntries} from "../../standalone/zip.mjs";
import {createAttachmentBackup,readAttachmentBackup,assertAttachmentBackupSize,safePdfName} from "../../standalone/pdf-attachment-backup.mjs";

const a=new Uint8Array([37,80,68,70,1]),b=new Uint8Array([37,80,68,70,2]);
const asFile=(blob,name="Beilagen.zip")=>new File([blob],name,{type:"application/zip"});
test("backup preserves order, Unicode labels, duplicate names, and exact bytes",async()=>{
 const files=await readAttachmentBackup(asFile(createAttachmentBackup([{name:"Prüfung.pdf",bytes:a},{name:"Prüfung.pdf",bytes:b},{name:".Zeugnis.pdf",bytes:a}])));
 assert.deepEqual(files.map(f=>f.name),["Prüfung.pdf","Prüfung.pdf",".Zeugnis.pdf"]);
 assert.deepEqual(new Uint8Array(await files[0].arrayBuffer()),a);
 assert.deepEqual(new Uint8Array(await files[1].arrayBuffer()),b);
});
test("standard compressed archives restore PDFs without interpreting other entries",async()=>{
 const zip=writeZipEntries([{name:"Beilagen/Zeugnis.pdf",bytes:a,deflated:deflateRawSync(a)},{name:"notes.txt",bytes:b}]);
 const files=await readAttachmentBackup(asFile(zip));
 assert.equal(files.length,1);assert.equal(files[0].name,"Zeugnis.pdf");
 assert.deepEqual(new Uint8Array(await files[0].arrayBuffer()),a);
});
test("corrupt checksum, truncated, unrelated, traversal and oversized archives are rejected",async()=>{
 const zip=writeZipEntries([{name:"A.pdf",bytes:a}]);const broken=zip.slice();broken[30+"A.pdf".length]^=1;
 await assert.rejects(readAttachmentBackup(asFile(broken)),/beschädigt/);
 await assert.rejects(readAttachmentBackup(asFile(zip.slice(0,-3))),/beschädigt/);
 await assert.rejects(readAttachmentBackup(asFile(writeZipEntries([{name:"Dossier.json",bytes:a}]))),/keine PDF-Beilagen/);
 await assert.rejects(readAttachmentBackup(asFile(writeZipEntries([{name:"../A.pdf",bytes:a}]))),/beschädigt/);
 assert.throws(()=>assertAttachmentBackupSize([{size:201*1024*1024}]),/zu gross/);
});

test("portable filenames avoid Windows devices, separators, trailing dots and overlong UTF-8 names",()=>{
 assert.equal(safePdfName("CON.pdf"),"_CON.pdf");
 assert.equal(safePdfName("LPT1.test.pdf"),"_LPT1.test.pdf");
 assert.equal(safePdfName("Prüfung.pdf"),"Prüfung.pdf");
 assert.equal(safePdfName("Schule/Zeugnis..pdf"),"Schule Zeugnis.pdf");
 const name=safePdfName("😀".repeat(200)+".pdf");
 assert.ok(new TextEncoder().encode(name).length<=244);
 assert.equal(name,"😀".repeat(60)+".pdf");
});

test("ambiguous duplicate archive paths and inconsistent local PDF headers are rejected",async()=>{
 const dup=writeZipEntries([{name:"A.pdf",bytes:a},{name:"A.pdf",bytes:b}]);
 await assert.rejects(readAttachmentBackup(asFile(dup)),/beschädigt/);
 const cases=writeZipEntries([{name:"A.pdf",bytes:a},{name:"a.pdf",bytes:b}]);
 assert.deepEqual((await readAttachmentBackup(asFile(cases))).map(f=>f.name),["A.pdf","a.pdf"]);
 const zip=writeZipEntries([{name:"A.pdf",bytes:a}]);
 const badName=zip.slice();badName[30]=66;
 await assert.rejects(readAttachmentBackup(asFile(badName)),/beschädigt/);
 const badSize=zip.slice();new DataView(badSize.buffer).setUint32(18,2,true);
 await assert.rejects(readAttachmentBackup(asFile(badSize)),/beschädigt/);
});
