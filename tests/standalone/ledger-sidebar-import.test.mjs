import {test} from "node:test";
import assert from "node:assert/strict";
import {standaloneClassicCv} from "../../standalone/template-support.mjs";
test("Ledger preserves Classic defaults and supports the imported Modern and Executive reading grid",()=>{
  for(const layout of [undefined,"classic","minimal","timeline","editorial"])assert.equal(standaloneClassicCv("ledger",layout),true);
  for(const layout of ["modern","executive"])assert.equal(standaloneClassicCv("ledger",layout),false);
});
