import test from "node:test";
import assert from "node:assert/strict";
import {cvRowFieldId,editFieldTypography,fieldStyles,semanticListIds} from "../../standalone/field-typography.mjs";
test("field formatting preserves the other scope and anonymous legacy metadata",()=>{
 const p={fieldTypography:{version:1,cv:{legacy:{section:"Test",value:"Same",style:{italic:true}}},letter:{"field:letter:letter.subject":{fieldId:"letter.subject",style:{bold:true}}}}};
 const next=editFieldTypography(p,"cv",{fieldId:"cv.entry.schule:one.title",section:"Schulbildung",label:"Titel",value:"Same"},{bold:false,underline:true});
 assert.deepEqual(next.fieldTypography.letter,p.fieldTypography.letter);
 assert.deepEqual(next.fieldTypography.cv.legacy,p.fieldTypography.cv.legacy);
 assert.deepEqual(fieldStyles(next,"cv"),{"cv.entry.schule:one.title":{bold:false,underline:true}});
 assert.deepEqual(editFieldTypography(next,"cv",{fieldId:"cv.entry.schule:one.title"},null),p);
});
test("semantic list and entry identities are independent of displayed duplicates",()=>{
 const d={hobbys:["Gleich","Gleich"],lineIds:{hobbys:["one","two"]}};
 assert.deepEqual(semanticListIds(3,["one","one","two"]),["one","1","two"]);
 assert.equal(cvRowFieldId("hobbys",d.hobbys[1],1,"line",d),"cv.entry.hobbys:two");
 assert.equal(cvRowFieldId("schule",{id:"abc",titel:"Gleich"},0,"titel",d),"cv.entry.schule:abc.title");
 assert.equal(cvRowFieldId("schule",{id:"xyz",titel:"Gleich"},0,"titel",d),"cv.entry.schule:xyz.title");
});
import {updateDocumentHistory,restoreDocumentHistory} from "../../standalone/dossier-history.mjs";
test("field-only change is tracked and restores only the owning scope",()=>{
 const old={cover:{data:{}},cv:{data:{}},letter:{data:{}},fieldTypography:{version:1,cv:{},letter:{subject:{fieldId:"letter.subject",style:{bold:true}}}}};
 const edited=editFieldTypography(old,"cv",{fieldId:"cv.person.firstName",value:"Lea"},{italic:true});
 const h=updateDocumentHistory(old,edited,{}, {}, 2,1,"Vor Feldformatierung");
 assert.equal(h.history.cv.length,1);assert.equal(h.history.letter,undefined);
 assert.deepEqual(restoreDocumentHistory(edited,"cv",h.history.cv[0].state).fieldTypography,old.fieldTypography);
 assert.deepEqual(restoreDocumentHistory(edited,"cv",{document:old.cv}).fieldTypography,edited.fieldTypography);
});
