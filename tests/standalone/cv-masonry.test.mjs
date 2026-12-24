import test from "node:test";
import assert from "node:assert/strict";
import {measuredCvColumns} from "../../standalone/paginate-modern-cv.mjs";
test("measured masonry splits use the Main greedy and beneficial contiguous ordering",()=>{
 const sizes=[10,10,10,30],rows=sizes.map((h,i)=>({h,i}));
 const c=measuredCvColumns(rows,r=>r.h);
 assert.deepEqual(c.map(a=>a.map(v=>v.i)),[[0,1,2],[3]]);
 assert.deepEqual(measuredCvColumns([{h:3,i:0}],r=>r.h).map(a=>a.map(v=>v.i)),[[0],[]]);
 const a=[1,2,7].map((h,i)=>({h,i}));
 assert.deepEqual(measuredCvColumns(a,v=>v.h).map(c=>c.map(v=>v.i)),[[0,1],[2]]);
});

import {standaloneSidebarMasonry,standaloneClassicCv,templateSupported} from "../../standalone/template-support.mjs";
test("all 38 visible imported sidebars can use measured masonry, not retired templates",()=>{
 const templates=["edelDark","modern","citrus","brief","serioes","human","warm2","horizon","orbit","diagonal","violetPulse","ribbon","cove","sunrise","ledger","prism","gallery","edge","colorful","studio3","studio2","forestFlow","aurora","monoLuxe","glow","terracotta","neon","verlauf","verlauf2","verlauf3","klassisch","freundlich","edel","blockig","welle","pastell","sonne","studio"];
 assert.equal(new Set(templates).size,38);
 for(const id of templates){
  assert.equal(templateSupported("cv",id),true,id);
  assert.equal(standaloneSidebarMasonry(id),true,id);
  for(const layout of ["modern","executive"])assert.equal(standaloneClassicCv(id,layout),false,id+" "+layout);
 }
 for(const id of ["warm3","warm4","warm5","frame","sonnig","edelBlockig","unknown"])assert.equal(standaloneSidebarMasonry(id),false,id);
});
