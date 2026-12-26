import test from "node:test";
import assert from "node:assert/strict";
import {isAttachmentExcluded,reviseOneAttachmentExclusion,reviseAttachmentExclusions,portableAttachmentExclusions,readPortableAttachmentExclusions,withPortableAttachmentExclusions} from "../../standalone/attachment-selection.mjs";
const a="a".repeat(64),b="b".repeat(64),c="c".repeat(64);
const r1={id:"local-a",name:"Zeugnis.pdf",fingerprint:a},r2={id:"local-b",name:"Zeugnis.pdf",fingerprint:b},r3={id:"local-c",fingerprint:c};
test("legacy local IDs migrate to content fingerprints, not filenames",()=>{
  const legacy=new Set([r1.id]);
  assert.equal(isAttachmentExcluded(r1,legacy),true);
  assert.equal(isAttachmentExcluded(r2,legacy),false);
  assert.deepEqual(portableAttachmentExclusions(legacy,[r1,r2]),[a]);
  const refs=reviseAttachmentExclusions(legacy,[r1,r2],new Set([r2.id]));
  assert.deepEqual(refs,["sha256:"+a]);
  assert.equal(isAttachmentExcluded({...r1,id:"fresh-device"},new Set(refs)),true);
  assert.equal(isAttachmentExcluded(r2,new Set(refs)),false);
});
test("unrestored references survive changes until that exact file is selected",()=>{
  let refs=new Set(["sha256:"+a]);
  refs=new Set(reviseAttachmentExclusions(refs,[r2],new Set()));
  assert.deepEqual(portableAttachmentExclusions(refs),[a,b]);
  refs=new Set(reviseAttachmentExclusions(refs,[r1,r2,r3],new Set([r1.id,r3.id])));
  assert.deepEqual(portableAttachmentExclusions(refs),[b]);
});
test("portable v1 metadata contains only validated content fingerprints",()=>{
  const raw={cover:{data:{vorname:"Mira"}},pdfAttachmentSelection:{version:1,excludedSha256:[a,a,b,"malformed",null,{bytes:"not a fingerprint"}]}};
  assert.deepEqual(readPortableAttachmentExclusions(raw),["sha256:"+a,"sha256:"+b]);
  const repaired=withPortableAttachmentExclusions(raw,[b,a,b,"bad"]);
  assert.deepEqual(repaired.pdfAttachmentSelection,{version:1,excludedSha256:[a,b]});
  assert.deepEqual(repaired.cover,raw.cover);
  assert.equal(withPortableAttachmentExclusions(repaired,[]).pdfAttachmentSelection,undefined);
  assert.deepEqual(readPortableAttachmentExclusions({pdfAttachmentSelection:{version:2,excludedSha256:[a]}}),[]);
});
test("old local-only exclusions remain functional when hashing is unavailable",()=>{
  const row={id:"local-only",fingerprint:null};
  const refs=reviseAttachmentExclusions(new Set(),[row],new Set());
  assert.deepEqual(refs,[row.id]);assert.equal(isAttachmentExcluded(row,new Set(refs)),true);
  assert.deepEqual(portableAttachmentExclusions(new Set(refs),[row]),[]);
});
import {createHash} from "node:crypto";
import {sha256Fallback,fingerprintPdf} from "../../standalone/attachment-fingerprint.mjs";
test("HTTP fallback hashes match standard SHA-256 including block boundaries and large PDFs",async()=>{
 for(const n of [0,1,55,56,63,64,65,127,128,129,1024*1024+3]){
  const bytes=Uint8Array.from({length:n},(_,i)=>(i*37+11)&255),expected=createHash("sha256").update(bytes).digest("hex");
  assert.equal(sha256Fallback(bytes),expected,"length "+n);
  assert.equal(await fingerprintPdf(bytes),expected);
 }
 // Subarray offsets are deliberately not zero.
 const bytes=new Uint8Array([1,2,3,4,5]).subarray(1,4);
 assert.equal(sha256Fallback(bytes),createHash("sha256").update(bytes).digest("hex"));
});

test("single checkbox preserves concurrent choices and legacy as well as absent references",()=>{
 const previous=new Set([r1.id,"sha256:"+c]);
 const refs=reviseOneAttachmentExclusion(previous,r2,false);
 assert.deepEqual(refs,[r1.id,"sha256:"+c,"sha256:"+b]);
 assert.deepEqual(reviseOneAttachmentExclusion(new Set(refs),r1,true),["sha256:"+c,"sha256:"+b]);
 assert.equal(isAttachmentExcluded(r2,new Set(refs)),true);
});
