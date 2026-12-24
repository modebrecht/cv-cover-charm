import {test} from "node:test";
import assert from "node:assert/strict";
import {standaloneClassicCv} from "../../standalone/template-support.mjs";
test("Gallery, Forest Flow, Warm 2 and the second and third gradients retain all supported imported Sidebar layouts",()=>{
  for(const template of ["gallery","forestFlow","warm2","verlauf2","verlauf3"]){
    for(const layout of [undefined,"classic","minimal","timeline","editorial"])assert.equal(standaloneClassicCv(template,layout),true);
    for(const layout of ["modern","executive"])assert.equal(standaloneClassicCv(template,layout),false);
  }
});
