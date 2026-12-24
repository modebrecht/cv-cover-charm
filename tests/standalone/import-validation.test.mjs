import test from "node:test";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFileSync} from "node:fs";
import {parseProject,parseStoredProject,createBlankModernProject,serializeProject,setText} from "../../standalone/project.mjs";
import {importDossierFiles,exportDossierZip} from "../../standalone/dossier-archive.mjs";
const catalog=JSON.parse(readFileSync(new URL("../fixtures/import/historical-projects-28okt.json",import.meta.url),"utf8"));
test("all 67 frozen Main historical projects remain losslessly readable",()=>{
 assert.equal(catalog.length,67);
 for(const f of catalog){
  const bytes=readFileSync(new URL("../../"+f.path,import.meta.url));
  assert.equal(createHash("sha256").update(bytes).digest("hex"),f.sha256,f.path);
  const parsed=parseProject(bytes.toString());
  assert.deepEqual(parsed,JSON.parse(bytes.toString()),f.path);
 }
});
const corrupt=[
 ["CV wrong list",d=>d.cv.data.schule="defekt"],
 ["CV wrong personal field",d=>d.cv.data.person.vorname=42],
 ["CV wrong entry",d=>d.cv.data.erfahrung=[{titel:[]}]],
 ["CV invalid family",d=>d.cv.data.customSections=[{entries:{}}]],
 ["CV invalid rubric",d=>d.cv.data.sectionLayouts={schule:{page:3}}],
 ["CV invalid portable mode",d=>d.cv.portableState.layout="unsupported"],
 ["CV invalid document title top spacing",d=>d.cv.portableState.documentTitleMarginTopPx="not-a-number"],
 ["CV invalid photo style",d=>d.cv.portableState.photoStyle={zoom:"bad",shape:"invalid"}],
 ["CV invalid element styles",d=>d.cv.elementStyles={test:{x:"25"}}],
 ["CV invalid typography",d=>d.cv.design.sectionTitlePill="false"],
 ["Cover bad title",d=>d.cover.data.beruf=[]],
 ["Cover bad attachment",d=>d.cover.data.beilagen=["ok",{}]],
 ["Cover bad layout",d=>d.cover.layout={modern:{foo:{x:"bad"}}}],
 ["Cover bad colors",d=>d.cover.colors={modern:{ink:42}}],
 ["Letter invalid images",d=>d.letter.data.images={kaputt:true}],
 ["Letter invalid image geometry",d=>d.letter.data.images=[{id:"x",src:"x",side:"right",widthMm:[]}]],
 ["Letter invalid alignment",d=>d.letter.design.senderAlign="bad"],
 ["Letter invalid body mode",d=>d.letter.data.bodyMode="invalid"],
 ["Chrome invalid sync",d=>d.chrome={sync:"falsch"}],
 ["Chrome invalid height",d=>d.chrome={shared:{headerHeightMm:"broken"}}],
 ["Chrome invalid mode",d=>d.chrome={shared:{headerMode:"bad"}}],
 ["Margins missing side",d=>d.pageMargins={cv:{top:12,right:12,bottom:12}}],
 ["Margins invalid numeric",d=>d.pageMargins={letter:{top:"broken",right:12,bottom:12,left:12}}],
 ["Field typography bad style",d=>d.fieldTypography={cv:{a:{value:"Text",style:{bold:"yes"}}}}],
 ["Hyphenation invalid",d=>d.hyphenation={enabled:"false"}]
];
test("rejects corrupt nested data and settings at the file-import boundary",()=>{
 for(const [name,change] of corrupt){
  const f=createBlankModernProject();change(f);
  const text=JSON.stringify(f);
  assert.throws(()=>parseProject(text),/ungültige|ungültig|beschädigt/,name);
  assert.deepEqual(parseStoredProject(text),JSON.parse(text),"pre-validation local copy should remain recoverable: "+name);
 }
});
test("Main-compatible legacy optional/numeric values and unknown sidecars are not lost",()=>{
 const f=createBlankModernProject(new Date(0));
 f.chrome={shared:{headerHeightMm:"20",headerInlineSeparator:"icons"},future:true};
 f.pageMargins={letter:{top:"12",right:14,bottom:16,left:18}};
 f.cv.portableState={layout:"executive",documentTitleMarginTopPx:12,continuationTopMarginMm:null,continuationGapMm:8,photoStyle:{zoom:1.6,x:30,y:70},photoPlacement:{mode:"auto",frameColor:null},futureAddition:{retained:true}};
 f.fieldTypography={version:1,cv:{field:{value:"Person",style:{bold:true}}}};
 f.hyphenation={enabled:true};
 f.futureField={keep:[null,1]};
 const parsed=parseProject(JSON.stringify(f)),edited=setText(parsed,"cv",["person","vorname"],"Neu");
 const roundtrip=parseProject(serializeProject(edited,new Date(0)));
 assert.deepEqual(roundtrip,{...f,cv:{...f.cv,data:{...f.cv.data,person:{...f.cv.data.person,vorname:"Neu"}}}});
});
test("mixed JSON and ZIP batches fail completely if a single nested record is invalid",async()=>{
 const f=createBlankModernProject(),bad=structuredClone(f);bad.cv.data.schule="defekt";
 const goodFile=new File([JSON.stringify(f)],"gut.json"),badFile=new File([JSON.stringify(bad)],"kaputt.json");
 await assert.rejects(importDossierFiles([goodFile,badFile]),/kaputt\.json.*Lebenslauf/);
 const zip=await exportDossierZip([{title:"Gut",project:f},{title:"Kaputt",project:bad}]);
 await assert.rejects(importDossierFiles([new File([zip],"gemischt.zip")]),/Kaputt\.json.*Lebenslauf/);
});

test("Main's font-sync-only placeholder is an absent document, never a corrupt supplied part",()=>{
 const d=createBlankModernProject();delete d.cover;delete d.letter;
 d.letter={version:1,design:{font:d.cv.design.font}};
 const result=parseProject(JSON.stringify(d));assert.equal(result.letter,undefined);assert.deepEqual(result.cv,d.cv);
 const reverse=createBlankModernProject();delete reverse.cover;delete reverse.cv;
 reverse.cv={version:6,design:{font:reverse.letter.design.font}};
 assert.equal(parseProject(JSON.stringify(reverse)).cv,undefined);
 for(const bad of [
   {version:1,design:{font:"times"}},
   {version:1,design:{font:"sans",paperColor:"#fff"}},
   {version:1,design:{font:"sans"},data:null},
   {version:1,design:{font:"sans"},unknownContent:"not safe"},
   {version:2,design:{font:"sans"}}
 ]){
   const f={...d,letter:bad};assert.throws(()=>parseProject(JSON.stringify(f)));
 }
});

test("explicit Modern frame intent and independent chrome text survive a round trip",()=>{
 const f=createBlankModernProject(new Date(0));
 f.chrome={version:1,sync:true,shared:{borderEnabled:false,borderOverride:true,borderWidthMm:.6,borderColor:null,textFont:"times"},cv:{borderEnabled:true,borderWidthMm:1.6},letter:{borderEnabled:false}};
 f.cv.design.chromeContent={headerTitleEnabled:true,headerTitle:"",footerTextEnabled:false,footerText:"Behalten"};
 f.letter.design.chromeContent={headerTitleEnabled:true,headerTitle:"Nur Brief",footerTextEnabled:true,footerText:"Eigener Text"};
 const parsed=parseProject(serializeProject(f,new Date(0)));
 assert.deepEqual(parsed.chrome,f.chrome);assert.deepEqual(parsed.cv.design.chromeContent,f.cv.design.chromeContent);assert.deepEqual(parsed.letter.design.chromeContent,f.letter.design.chromeContent);
 const corrupt=structuredClone(f);corrupt.chrome.shared.borderOverride="false";
 assert.throws(()=>parseProject(JSON.stringify(corrupt)),/ungültige|ungültig|beschädigt/);
});

test("letter free-element data survives JSON and ZIP, malformed nested records are rejected", async()=>{
 const f=createBlankModernProject(new Date(0));
 const id="custom-letter-test";
 f.letter.design.freeElements={items:[{id,kind:"text",label:"Bildtext",text:"Text",src:"data:image/png;base64,AAAA",page:2}],styles:{[id]:{x:30,y:60,w:50,ratio:.7,font:"times",size:14,tracking:.5,layer:"front",bold:true,italic:false,list:"bullet",borderWidth:6}}};
 const before=f.letter.design.freeElements;
 assert.deepEqual(parseProject(serializeProject(f,new Date(0))).letter.design.freeElements,before);
 const zip=await exportDossierZip([{title:"Brief",project:f}]);
 const imported=await importDossierFiles([new File([zip],"brief.zip")]);
 assert.deepEqual(imported[0].project.letter.design.freeElements,before);
 for(const change of [
  s=>s.items="invalid",s=>s.items.push({...s.items[0]}),s=>s.items[0].page=0,
  s=>s.items[0].kind="unknown",s=>s.items[0].src="https://example.org/image",
  s=>s.styles[id].size="invalid",s=>s.styles[id].x=[],s=>s.styles[id].font="invalid"
 ]){
  const bad=structuredClone(f);change(bad.letter.design.freeElements);
  assert.throws(()=>parseProject(JSON.stringify(bad)),/ungültig|beschädigt/);
  assert.deepEqual(parseStoredProject(JSON.stringify(bad)),bad);
 }
});
