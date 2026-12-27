import test from "node:test";
import assert from "node:assert/strict";
import {createBlankModernProject} from "../../standalone/project.mjs";
import {createDeviceBackup,readDeviceBackup,planDeviceRestore,snapshotSummary} from "../../standalone/device-backup.mjs";
import {fingerprintPdf} from "../../standalone/attachment-fingerprint.mjs";
import {isAttachmentExcluded} from "../../standalone/attachment-selection.mjs";
import {isDeviceBackupZip,writeZipEntries} from "../../standalone/zip.mjs";
const dossier=(id,company)=>{const model=createBlankModernProject();model.cover.data.lehrbetrieb=company;return {id,title:company,revision:1,created:10,updated:10,model,photoRefs:{},history:{}};};
const pdf=async(id,name,bytes)=>({id,name:name+".pdf",position:0,size:bytes.length,pages:1,signed:false,bytes,sha256:await fingerprintPdf(bytes),fingerprint:await fingerprintPdf(bytes)});
const snapshot=(dossiers,attachments,selections,active=dossiers[0]?.id??null)=>({dossiers,photos:[],attachments,selections,active,settings:{theme:null,autoSortExperience:null,panelWidth:null},legacy:null});
const inspectPdf=async()=>({pages:1,signed:false});
test("Complete stored ZIP round-trips exact portable data and is distinguished by prefix",async()=>{
 const d=dossier("dossierA","Firma A"),a=await pdf("pdfA","Zeugnis",new Uint8Array([1,2,3])),s=snapshot([d],[a],[{id:d.id,excluded:["sha256:"+a.sha256]}]);
 const blob=await createDeviceBackup(s);assert.equal(isDeviceBackupZip(await blob.slice(0,160).arrayBuffer()),true);
 const imported=await readDeviceBackup(new File([blob],"complete.zip"),{inspectPdf});
 assert.deepEqual(imported,s);assert.deepEqual(snapshotSummary(imported),{dossiers:1,attachments:1,photos:0,versions:0,active:d.id,bytes:3});
});
test("Complete ZIP rejects foreign files, duplicate archive paths, and declared file hash mismatches",async()=>{
 const foreign=new File([writeZipEntries([{name:"different.json",bytes:new TextEncoder().encode("{}")}])],"other.zip");
 await assert.rejects(readDeviceBackup(foreign,{inspectPdf}),/Sicherung/);
 const d=dossier("dossierA","Firma A"),a=await pdf("pdfA","Zeugnis",new Uint8Array([1,2,3])),s=snapshot([d],[a],[{id:d.id,excluded:[]}]);
 const raw=new Uint8Array(await (await createDeviceBackup(s)).arrayBuffer()),v=new DataView(raw.buffer);
 const start=30+v.getUint16(26,true),length=v.getUint32(18,true),m=JSON.parse(new TextDecoder().decode(raw.subarray(start,start+length)));
 const manifest={name:"manifest.json",bytes:new TextEncoder().encode(JSON.stringify(m))};
 const entry={name:"pdf/0.pdf",bytes:new Uint8Array([1,2,3])};
 for(const entries of [[manifest,entry,entry],[manifest,{...entry,bytes:new Uint8Array([1,2,4])}],[manifest,entry,{name:"../unsafe",bytes:new Uint8Array([1])}]]){
   await assert.rejects(readDeviceBackup(new File([writeZipEntries(entries)],"bad.zip"),{inspectPdf}),/beschädigt/);
 }
});
test("Merge retains both conflicting dossier copies, deduplicates bytes, and isolates attachment choices",async()=>{
 const localPdf=await pdf("pdf-local","Local",new Uint8Array([1])),incomingPdf=await pdf("pdf-import","Import",new Uint8Array([2])),duplicate=await pdf("pdf-duplicate","Other name",new Uint8Array([1]));duplicate.position=1;
 const local=snapshot([dossier("same","Local company")],[localPdf],[{id:"same",excluded:[]}]);
 const incoming=snapshot([dossier("same","Imported company")],[incomingPdf,duplicate],[{id:"same",excluded:["sha256:"+duplicate.sha256]}]);
 local.settings.theme="dark";incoming.settings.theme="light";
 const merged=planDeviceRestore(local,incoming,"merge");
 assert.equal(merged.conflicts,1);assert.equal(merged.attachmentDuplicates,1);assert.equal(merged.snapshot.dossiers.length,2);
 assert.equal(merged.snapshot.active,"same");assert.equal(merged.snapshot.settings.theme,"dark");
 const selected=d=>merged.snapshot.attachments.filter(a=>!isAttachmentExcluded(a,new Set(merged.snapshot.selections.find(s=>s.id===d.id).excluded))).map(a=>a.name);
 assert.deepEqual(selected(merged.snapshot.dossiers[0]),["Local.pdf"]);assert.deepEqual(selected(merged.snapshot.dossiers[1]),["Import.pdf"]);
 assert.equal(merged.snapshot.attachments.length,2);assert.equal(local.dossiers.length,1);assert.equal(incoming.dossiers.length,1);
});
test("Explicit replace advances conflicting dossier revisions to fence stale editors",()=>{
 const local=snapshot([dossier("same","Local company")],[],[{id:"same",excluded:[]}]);local.dossiers[0].revision=7;
 const incoming=snapshot([dossier("same","Imported company")],[],[{id:"same",excluded:[]}]);
 const restored=planDeviceRestore(local,incoming,"replace").snapshot;
 assert.equal(restored.dossiers[0].revision,8);assert.equal(restored.dossiers[0].model.cover.data.lehrbetrieb,"Imported company");assert.equal(incoming.dossiers[0].revision,1);
});
