import test from "node:test";
import assert from "node:assert/strict";
import {shapeAxisBounds,clampShapeAxis,shapeSizeBounds} from "../../standalone/free-element-geometry.mjs";
test("all default decorative circles can reach their original overhanging positions",()=>{
  for(const [x,y,w,h] of [[-40,-70,190,150],[135,222,120,120],[-45,-40,150,130],[126,138,112,108],[-30,168,150,150],[128,-24,110,110],[90,-40,160,160],[-25,60,80,80]]){
    assert.equal(clampShapeAxis(x,w,210,"circle"),x);
    assert.equal(clampShapeAxis(y,h,297,"circle"),y);
  }
});
test("decoration can bleed, but a recoverable portion remains inside all edges",()=>{
  for(const shape of ["circle","rect","line","path"])for(const size of [.2,1,10,120,210,297]){
    const {min,max}=shapeAxisBounds(size,210,shape);
    assert.equal(clampShapeAxis(-1000,size,210,shape),min);
    assert.equal(clampShapeAxis(1000,size,210,shape),max);
    assert.ok(min+size>0&&max<210,JSON.stringify({shape,size,min,max}));
    if(shape==="circle")assert.ok((min+size)/size>=.249999);
  }
  assert.equal(shapeSizeBounds(2,true,"circle").maxWidth,148.5);
  assert.equal(shapeSizeBounds(2,false,"rect").maxWidth,210);
});
