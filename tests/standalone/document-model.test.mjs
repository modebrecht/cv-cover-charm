import {test} from "node:test";
import assert from "node:assert/strict";
import {standaloneClassicCv} from "../../standalone/template-support.mjs";
import {modernDocuments,modernCv,modernCover,modernLetter} from "../../standalone/document-model.mjs";

test("only selected Modern parts enter the print model",()=>{
  const cover = {template:"modern",data:{}};
  const cv = {design:{template:"citrus"},data:{}};
  const letter = {design:{template:"modern"},data:{}};
  assert.deepEqual(modernDocuments({cover,cv,letter}).map(d=>d.kind),["cover","letter"]);
  assert.equal(cv.design.template,"citrus");
});
test("CV follows saved order, deduplicates sections, skips hidden and empty rows",()=>{
  const cv=modernCv({data:{person:{vorname:"Lea",geburtsdatum:"01.01.2010"},
    labels:{schule:"Schulen"},hidden:{sprachen:true},sectionOrder:["erfahrung","custom:projects","erfahrung"],
    schule:[{titel:"Sek A"},{}],erfahrung:[{titel:"Praktikum"}],sprachen:[{name:"Deutsch"}],
    customSections:[{id:"projects",title:"Projekte",entries:[{titel:"Website"}]}]}});
  assert.deepEqual(cv.sections.map(s=>s.label),["Praktika & Schnuppertage","Projekte","Schulen"]);
  assert.deepEqual(cv.sections.at(-1).rows,[["Sek A"]]);
  assert.deepEqual(cv.sections.at(-1).datedRows,[{date:"",title:"Sek A",place:"",description:""}]);
  assert.deepEqual(cv.contact,["01.01.2010"]);
});
test("old and unified letter modes show each paragraph once",()=>{
  const plain={anrede:"Guten Tag",text:"Grüezi\n\nDanke!",gruss:"Freundliche Grüsse"};
  assert.deepEqual(modernLetter({data:plain}).body,["Guten Tag","Grüezi\n\nDanke!","Freundliche Grüsse"]);
  assert.deepEqual(modernLetter({data:{...plain,importedBody:{text:"Neuer Brief"}}}).body,["Neuer Brief"]);
});
test("cover honours hidden employer and empty attachments, rejects remote photos",()=>{
  const cover=modernCover({colors:{modern:{primary:"red;"}},data:{lehrbetrieb:"Nicht zeigen",beilagen:[],
    foto:"https://invalid.test/image"}});
  assert.deepEqual(cover.recipient,[]);
  assert.deepEqual(cover.attachments,[]);
  assert.equal(cover.photo,"");
  assert.equal(cover.theme.primary,"#111827");
});

test("Modern preserves an explicitly saved Classic layout without changing its Sidebar default",()=>{
  assert.equal(standaloneClassicCv("modern","classic"),true);
  for (const layout of [undefined,"modern","executive"]) assert.equal(standaloneClassicCv("modern",layout),false);
  assert.equal(standaloneClassicCv("brief"),true);
});
