import {test} from "node:test";
import assert from "node:assert/strict";
import {standaloneClassicCv} from "../../standalone/template-support.mjs";
test("Cove and Prism keep Classic defaults and honor imported Sidebar IDs",()=>{
  for(const template of ["cove","prism"]){
    for(const layout of [undefined,"classic","minimal","timeline","editorial"])assert.equal(standaloneClassicCv(template,layout),true);
    for(const layout of ["modern","executive"])assert.equal(standaloneClassicCv(template,layout),false);
  }
});
