import test from "node:test";
import assert from "node:assert/strict";
import {KIND,createBlankModernProject,parseProject,parseStoredProject,serializeProject,setText} from "../../standalone/project.mjs";

const fixture = {kind:KIND,version:1,savedAt:"2026-12-18T19:00:00.000Z",
  cover:{data:{vorname:"Lea",foto:"data:image/png;base64,AA=="},template:"modern"},
  cv:{data:{person:{vorname:"Lea"},education:[{label:"Schule"}]},portableState:{chronology:"asc"}},
  letter:{data:{text:"Text",richTextHtml:"<b>Text</b>"}},
  chrome:{future:true},pageMargins:{cv:{top:12,right:12,bottom:12,left:12}},futureField:{a:[null,1]}};

test("Dossier v1 preserves source data and settings outside the edited field",()=>{
  const source=parseProject(JSON.stringify(fixture));
  const edited=setText(source,"cv",["person","vorname"],"Zoë");
  assert.deepEqual(source,fixture);
  assert.deepEqual(parseProject(serializeProject(edited,new Date(0))),{
    ...fixture,savedAt:"1970-01-01T00:00:00.000Z",
    cv:{...fixture.cv,data:{...fixture.cv.data,person:{vorname:"Zoë"}}}});
});

test("Old partial dossiers are readable without silently completing the document set",()=>{
  const partial={kind:KIND,version:1,cover:fixture.cover};
  assert.deepEqual(parseProject(JSON.stringify(partial)),partial);
});

test("Malformed and incompatible project envelopes are rejected",()=>{
  for (const input of ["{","null",'[]',JSON.stringify({...fixture,version:2}),
    JSON.stringify({...fixture,letter:{data:[]}}),JSON.stringify({kind:KIND,version:1})]) {
    assert.throws(()=>parseProject(input));
  }
});

test("Editing cannot modify inherited objects or overwrite non-text data",()=>{
  for(const path of [["__proto__","mark"],["person","constructor","mark"],["education"]]) {
    assert.throws(()=>setText(fixture,"cv",path,"invalid"));
  }
  assert.equal(Object.prototype.mark,undefined);
});

test("New Modern draft is version-1, blank and independently editable",()=>{
  const stamp=new Date(0);
  const original=createBlankModernProject(stamp);
  assert.deepEqual(parseProject(serializeProject(original,stamp)),original);
  assert.equal(original.cover.template,"modern");
  assert.equal(original.cv.design.template,"modern");
  assert.equal(original.letter.design.template,"modern");
  original.cover.data.vorname="Privater Entwurf";
  original.cv.data.erfahrung.push({id:"local"});
  const next=createBlankModernProject(stamp);
  assert.equal(next.cover.data.vorname,"");
  assert.equal(next.cv.data.person.vorname,"");
  assert.deepEqual(next.cv.data.erfahrung,[]);
  assert.equal(next.letter.data.text,"");
});
