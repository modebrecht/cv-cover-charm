import test from "node:test";
import assert from "node:assert/strict";
import {createBlankModernProject,coverAttachments,editCoverDetails,parseProject,serializeProject} from "../../standalone/project.mjs";

test("cover details preserve Main's defaults, explicit empty and unrelated data",()=>{
  const original=createBlankModernProject();
  assert.deepEqual(coverAttachments(original),["Motivationsschreiben","Lebenslauf","Zeugnis"]);
  let next=original;
  for (let i=0;i<3;i++) next=editCoverDetails(next,{type:"remove",index:0});
  assert.deepEqual(coverAttachments(parseProject(serializeProject(next))),[]);
  const apply=action=>next=editCoverDetails(next,action);
  apply({type:"add"}); apply({type:"edit",index:0,value:"Portfolio"});
  apply({type:"add"}); apply({type:"edit",index:1,value:"Zeugnis"});
  apply({type:"move",index:1,direction:-1});
  apply({type:"visibility",key:"showBeilagenOnCover",value:false});
  apply({type:"visibility",key:"showBetriebOnCover",value:true});
  assert.deepEqual(coverAttachments(next),["Zeugnis","Portfolio"]);
  assert.equal(next.cover.data.showBeilagenOnCover,false);
  assert.equal(next.cover.data.showBetriebOnCover,true);
  assert.deepEqual(next.cv,original.cv);
  assert.deepEqual(next.letter,original.letter);
  assert.ok(!Object.hasOwn(original.cover.data,"beilagen"));
  assert.throws(()=>apply({type:"visibility",key:"foto",value:false}));
  assert.throws(()=>apply({type:"move",index:0,direction:-1}));
});
