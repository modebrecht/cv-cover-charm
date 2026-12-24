import {test} from "node:test";
import assert from "node:assert/strict";
import {standaloneClassicCv} from "../../standalone/template-support.mjs";
test("Studio 3 keeps the existing Classic default and honors explicit imported Sidebar IDs",()=>{
  for(const layout of [undefined,"classic","minimal","timeline","editorial"])assert.equal(standaloneClassicCv("studio3",layout),true);
  for(const layout of ["modern","executive"])assert.equal(standaloneClassicCv("studio3",layout),false);
});
