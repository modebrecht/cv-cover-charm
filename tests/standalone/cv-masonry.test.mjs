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
