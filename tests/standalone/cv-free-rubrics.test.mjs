import {test} from "node:test";
import assert from "node:assert/strict";
import {freeRubricBox,hasExplicitCvPageBreak} from "../../standalone/paginate-modern-cv.mjs";
const bounds={left:20,right:20,top:16,bottom:5};
test("free rubric clamping follows the Main physical content box",()=>{
 const box=freeRubricBox({x:180,y:280,widthMm:74,heightMm:40},bounds,0,30);
 assert.deepEqual(box,{x:116,y:252,widthMm:74,heightMm:40,minX:20,maxX:116,minY:16,maxY:252,pageRight:190,pageBottom:292});
 const half=freeRubricBox({width:"half"},bounds,2,26);
 assert.equal(half.widthMm,82);assert.equal(half.y,52);assert.equal(half.heightMm,26);
});
test("free page-two owner forces a real continuation even without flow",()=>{
 let selector;
 assert.ok(hasExplicitCvPageBreak({querySelector(s){selector=s;return {};}}));
 assert.ok(selector.includes('[data-cv-free-page="2"]'));
});

import {standaloneClassicCv,standaloneSidebarFree,templateSupported} from "../../standalone/template-support.mjs";
test("all visible templates retain their own Classic mode and support known free Sidebar roles",()=>{
 const templates=["edelDark","modern","citrus","brief","serioes","human","warm2","horizon","orbit","diagonal","violetPulse","ribbon","cove","sunrise","ledger","prism","gallery","edge","colorful","studio3","studio2","forestFlow","aurora","monoLuxe","glow","terracotta","neon","verlauf","verlauf2","verlauf3","klassisch","freundlich","edel","blockig","welle","pastell","sonne","studio"];
 for(const id of templates){
  assert.ok(templateSupported("cv",id));
  assert.equal(standaloneClassicCv(id,"classic"),true);
  for(const mode of ["modern","executive"]){
   assert.equal(standaloneClassicCv(id,mode),false);
   for(const key of ["person","schule","erfahrung","sprachen","hobbys","staerken","referenzen","custom:familie"])assert.ok(standaloneSidebarFree(id,key),id+"/"+key);
   assert.equal(standaloneSidebarFree(id,"unknown"),false);
  }
 }
 assert.equal(standaloneSidebarFree("unknown","person"),false);
});
