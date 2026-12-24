import {test} from "node:test";
import assert from "node:assert/strict";
import {standaloneClassicCv} from "../../standalone/template-support.mjs";
test("Remaining six templates preserve Classic defaults and explicit Modern/Executive Sidebar layouts",()=>{
  for(const template of ["ribbon","studio2","neon","verlauf","blockig","studio"]){
    for(const layout of [undefined,"classic","minimal","timeline","editorial"])assert.equal(standaloneClassicCv(template,layout),true);
    for(const layout of ["modern","executive"])assert.equal(standaloneClassicCv(template,layout),false);
  }
});
