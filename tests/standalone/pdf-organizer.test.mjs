import test from "node:test";
import assert from "node:assert/strict";
import {emptyOrganizer,addOrganizerFiles,moveOrganizerFile,moveOrganizerPage,removeOrganizerPages,removeOrganizerFile,organizerPlan} from "../../standalone/pdf-organizer-model.mjs";
const files=[{id:"a",name:"A.pdf",pages:3,bytes:Uint8Array.of(1,2)},{id:"b",name:"B.pdf",pages:2,bytes:Uint8Array.of(3,4)}];
const ids=state=>state.pages.map(page=>page.id);
test("organizer works independently and does not mutate snapshots or original bytes",()=>{
 const empty=emptyOrganizer(),source=addOrganizerFiles(empty,files);
 assert.deepEqual(ids(source),["a:0","a:1","a:2","b:0","b:1"]);
 assert.deepEqual(empty,emptyOrganizer());
 const reordered=moveOrganizerPage(source,"a:1",3);
 assert.deepEqual(ids(reordered),["a:0","a:2","b:0","a:1","b:1"]);
 const reduced=removeOrganizerPages(reordered,new Set(["b:0","a:0"]));
 assert.deepEqual(ids(reduced),["a:2","a:1","b:1"]);
 const grouped=moveOrganizerFile(reduced,"b",0);
 assert.deepEqual(ids(grouped),["b:1","a:2","a:1"]);
 assert.deepEqual(organizerPlan(grouped).map(item=>[item.file.id,item.index]),[["b",1],["a",2],["a",1]]);
 assert.deepEqual(ids(removeOrganizerFile(grouped,"a")),["b:1"]);
 assert.deepEqual(ids(source),["a:0","a:1","a:2","b:0","b:1"]);
 assert.deepEqual([...files[0].bytes],[1,2]);
});
test("no hidden page limit; illegal positions cannot mutate the working copy",()=>{
 const state=addOrganizerFiles(emptyOrganizer(),[{id:"many",pages:431}]);
 assert.equal(state.pages.length,431);
 for(const to of [-1,431,1.2,NaN])assert.equal(moveOrganizerPage(state,"many:0",to),state);
 assert.equal(moveOrganizerPage(state,"missing",3),state);
 assert.equal(moveOrganizerFile(state,"many",0),state);
 assert.equal(removeOrganizerPages(state,new Set()),state);
});
