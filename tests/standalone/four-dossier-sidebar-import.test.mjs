import {test} from "node:test";
import assert from "node:assert/strict";
import {standaloneClassicCv} from "../../standalone/template-support.mjs";
test("Horizon, Orbit, Diagonal and Sunrise keep Classic and honor imported Sidebar IDs",()=>{
  for(const template of ["horizon","orbit","diagonal","sunrise"]){
    for(const layout of [undefined,"classic","minimal","timeline","editorial"])assert.equal(standaloneClassicCv(template,layout),true);
    for(const layout of ["modern","executive"])assert.equal(standaloneClassicCv(template,layout),false);
  }
});
