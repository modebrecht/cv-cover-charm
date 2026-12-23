import test from "node:test";import assert from "node:assert/strict";
import {letterAttachments,editLetterAttachments,attachmentDisplay,attachmentListStyle} from "../../standalone/letter-attachments.mjs";
test("letter attachments preserve identities and renumber on reorder; explicit empty list stays empty",()=>{
 let p={letter:{data:{text:"Brieftext",attachmentIds:["a","b"]}},cover:{data:{x:1}}};
 assert.deepEqual(letterAttachments(p),["Lebenslauf","Zeugnis"]);
 p=editLetterAttachments(p,{type:"style",value:"number"});assert.deepEqual(p.letter.data.beilagen,["1. Lebenslauf","2. Zeugnis"]);
 p=editLetterAttachments(p,{type:"move",index:1,direction:-1});assert.deepEqual(p.letter.data.attachmentIds,["b","a"]);assert.deepEqual(p.letter.data.beilagen,["1. Zeugnis","2. Lebenslauf"]);
 p=editLetterAttachments(p,{type:"remove",index:1});p=editLetterAttachments(p,{type:"remove",index:0});assert.deepEqual(letterAttachments(p),[]);
 assert.equal(p.letter.data.text,"Brieftext");assert.deepEqual(p.cover,{data:{x:1}});
});
test("literal numbered attachment titles survive style conversion and visibility",()=>{
 let p={letter:{data:{beilagen:[""]}}};p=editLetterAttachments(p,{type:"edit",index:0,value:"1. Lehrjahreszeugnis"});assert.equal(attachmentDisplay(p.letter.data.beilagen[0]),"1. Lehrjahreszeugnis");assert.equal(attachmentListStyle(p.letter.data.beilagen),"none");
 p=editLetterAttachments(p,{type:"style",value:"bullet"});assert.equal(attachmentDisplay(p.letter.data.beilagen[0]),"1. Lehrjahreszeugnis");
 const before=p.letter.data.beilagen;p=editLetterAttachments(p,{type:"visibility",value:false});assert.deepEqual(p.letter.data.beilagen,before);
});
