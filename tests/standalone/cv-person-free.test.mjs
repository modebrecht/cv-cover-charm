import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {editCvRubric} from "../../standalone/cv-rubrics.mjs";
const source=()=>JSON.parse(readFileSync(new URL("../fixtures/standalone-modern-sidebar-masonry.json",import.meta.url)));
test("personal composite placement retains record data, sibling documents and ordinary sections",()=>{
 const original=source();
 let d=editCvRubric(original,"person",{type:"positioning",value:"free",box:{x:75,y:42,widthMm:112,heightMm:80}});
 d=editCvRubric(d,"person",{type:"page",value:2});
 d=editCvRubric(d,"person",{type:"width",value:"half"});
 d=editCvRubric(d,"person",{type:"freeBox",value:{widthMm:58}});
 assert.deepEqual(d.cv.data.sectionLayouts.person,{positioning:"free",page:2,width:"half",packing:"rows",x:75,y:42,widthMm:58,heightMm:80});
 assert.deepEqual(d.cv.data.person,original.cv.data.person);
 assert.deepEqual(d.cover,original.cover);assert.deepEqual(d.letter,original.letter);
 assert.deepEqual(original.cv.data.sectionLayouts,{});
 assert.throws(()=>editCvRubric(d,"person",{type:"freeBox",value:{x:-10}}));
 d=editCvRubric(d,"person",{type:"resetFreeBox"});
 assert.equal(d.cv.data.sectionLayouts.person.x,null);
 d=editCvRubric(d,"person",{type:"positioning",value:"flow"});
 assert.equal(d.cv.data.sectionLayouts.person.page,2);
 assert.equal(d.cv.data.sectionLayouts.person.width,"half");
 assert.equal(d.cv.data.sectionLayouts.person.positioning,"flow");
 assert.deepEqual(d.cv.data.person,original.cv.data.person);
});

test("automatic personal placement supports page and half width without altering other data",()=>{
 const original=source();
 let d=editCvRubric(original,"person",{type:"page",value:2});
 d=editCvRubric(d,"person",{type:"width",value:"half"});
 assert.deepEqual(d.cv.data.sectionLayouts.person,{positioning:"flow",page:2,width:"half",packing:"rows"});
 assert.deepEqual(d.cv.data.person,original.cv.data.person);
 assert.deepEqual(d.cover,original.cover);assert.deepEqual(d.letter,original.letter);
 assert.deepEqual(original.cv.data.sectionLayouts,{});
});
