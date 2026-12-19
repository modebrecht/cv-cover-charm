import test from "node:test";
import assert from "node:assert/strict";
import {createBlankModernProject,editCvList} from "../../standalone/project.mjs";

test("CV list operations preserve IDs, imported fields, and document settings", () => {
  const original = createBlankModernProject();
  original.cv.data.schule=[{id:"a",titel:"Old",unknown:{x:1}},{id:"b",titel:"Next"}];
  original.cv.data.hobbys=["One","Two"];
  original.cv.data.lineIds={staerken:["untouched"]};
  let edited=editCvList(original,"schule",{type:"edit",index:0,field:"titel",value:"New"});
  edited=editCvList(edited,"schule",{type:"move",index:0,direction:1});
  assert.deepEqual(edited.cv.data.schule,[{id:"b",titel:"Next"},{id:"a",titel:"New",unknown:{x:1}}]);
  edited=editCvList(edited,"hobbys",{type:"move",index:1,direction:-1});
  assert.deepEqual(edited.cv.data.lineIds,{hobbys:["1","0"],staerken:["untouched"]});
  edited=editCvList(edited,"hobbys",{type:"remove",index:0});
  assert.deepEqual(edited.cv.data.hobbys,["One"]);
  assert.deepEqual(edited.cv.data.lineIds.hobbys,["0"]);
  assert.deepEqual(original.cv.data.hobbys,["One","Two"]);
  assert.equal(original.cv.data.schule[0].titel,"Old");
  assert.deepEqual(edited.cv.design,original.cv.design);
  assert.deepEqual(edited.cover,original.cover);
  assert.throws(()=>editCvList(original,"schule",{type:"edit",index:0,field:"id",value:"spoof"}));
  assert.throws(()=>editCvList(original,"constructor",{type:"add"}));
});
