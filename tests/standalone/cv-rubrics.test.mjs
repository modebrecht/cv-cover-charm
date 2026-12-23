import test from "node:test";
import assert from "node:assert/strict";
import {createBlankModernProject,parseProject,serializeProject} from "../../standalone/project.mjs";
import {cvRubrics,editCvRubric,rubricOrder} from "../../standalone/cv-rubrics.mjs";
test("virtual fixed Familie is first without mutating legacy draft",()=>{
 const p=createBlankModernProject();assert.equal(p.cv.data.customSections,undefined);
 const r=cvRubrics(p);assert.equal(r[0].key,"custom:familie");
 assert.equal(p.cv.data.customSections,undefined);
 const n=editCvRubric(p,r[0].key,{type:"edit",index:0,field:"titel",value:"Mutter"});
 assert.equal(n.cv.data.customSections[0].entries[0].titel,"Mutter");
 assert.equal(n.cv.data.sectionOrder[1],"custom:familie");
 assert.deepEqual(n.cover,p.cover);assert.deepEqual(n.letter,p.letter);
});
test("family settings, extra sections, hide, title, reorder, delete and serialise without losing data",()=>{
 let p=createBlankModernProject();
 for(const [key,a] of [["custom:familie",{type:"edit",index:0,field:"ort",value:"Anna Muster"}],["custom:familie",{type:"layout",value:{showColons:false,columnGapMm:5,rowGapMm:4}}],["custom:familie",{type:"add"}],["",{type:"create",value:"digitale-kenntnisse"}]])p=editCvRubric(p,key,a);
 const custom=cvRubrics(p).at(-1).key;
 p=editCvRubric(p,custom,{type:"edit",index:0,field:"titel",value:"HTML"});
 p=editCvRubric(p,custom,{type:"title",value:"IT"});
 p=editCvRubric(p,custom,{type:"visibility",value:false});
 p=editCvRubric(p,custom,{type:"reorder",target:"schule"});
 const before=structuredClone(p);
 const loaded=parseProject(serializeProject(p));
 assert.equal(cvRubrics(loaded).find(r=>r.key===custom).hidden,true);
 assert.equal(cvRubrics(loaded).find(r=>r.key===custom).title,"IT");
 assert.equal(cvRubrics(loaded).find(r=>r.key==="custom:familie").rowLayout.columnGapMm,5);
 assert.ok(rubricOrder(loaded.cv.data).indexOf(custom)<rubricOrder(loaded.cv.data).indexOf("schule"));
 assert.throws(()=>editCvRubric(p,"custom:familie",{type:"delete"}));
 p=editCvRubric(p,custom,{type:"delete"});
 assert.ok(!cvRubrics(p).some(r=>r.key===custom));assert.equal(before.cv.data.customSections.at(-1).entries[0].titel,"HTML");
});
test("drag reorder retains semantic line IDs and all imported data",()=>{
 let p=createBlankModernProject();p.cv.data.hobbys=["a","b","c"];p.cv.data.lineIds={hobbys:["x","y","z"]};
 p=editCvRubric(p,"hobbys",{type:"moveTo",index:0,target:2});
 assert.deepEqual(p.cv.data.hobbys,["b","c","a"]);assert.deepEqual(p.cv.data.lineIds.hobbys,["y","z","x"]);
});
