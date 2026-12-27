import test from "node:test";
import assert from "node:assert/strict";
import {createBlankModernProject} from "../../standalone/project.mjs";
import {updateDocumentHistory,restoreDocumentHistory,describeFreeElementHistory,historyDisplayEntries} from "../../standalone/dossier-history.mjs";
test("history groups typing, but records other edits and document parts independently",()=>{
 const a=createBlankModernProject(),b=structuredClone(a),c=structuredClone(a);
 b.cover.data.vorname="L";c.cover.data.vorname="Le";
 let h=updateDocumentHistory(a,b,{}, {},2,1000);
 assert.equal(h.history.cover.length,1);
 h=updateDocumentHistory(b,c,h.history,h.burst,3,2000);
 assert.equal(h.history.cover.length,1);
 assert.equal(h.history.cover[0].state.document.data.vorname,"");
 const d=structuredClone(c);d.cover.data.beruf="Informatik";d.cv.data.person.nachname="Muster";
 h=updateDocumentHistory(c,d,h.history,h.burst,4,3000);
 assert.equal(h.history.cover.length,2);assert.equal(h.history.cv.length,1);assert.equal(h.history.letter,undefined);
});
test("restoring a document keeps current photo, sibling content, shared configuration and records an undo",()=>{
 const a=createBlankModernProject(),b=structuredClone(a);
 a.cover.data.foto="old-picture";a.cover.data.vorname="Lea";a.chrome={sync:true,shared:{headerMode:"compact"},cv:{mode:"x"}};
 a.pageMargins={cover:{top:12},cv:{top:20}};
 Object.assign(b,structuredClone(a));
 b.cover.data.foto="new-picture";b.cover.data.vorname="Mira";b.cv.data.person.vorname="Other";
 b.chrome.shared.headerMode="contact";b.pageMargins.cover.top=18;
 const h=updateDocumentHistory(a,b,{}, {},2,1000);
 assert.equal(h.history.cover[0].state.document.data.foto,undefined);
 const restored=restoreDocumentHistory(b,"cover",h.history.cover[0].state);
 assert.equal(restored.cover.data.vorname,"Lea");assert.equal(restored.cover.data.foto,"new-picture");
 assert.deepEqual(restored.cv,b.cv);assert.deepEqual(restored.chrome.shared,b.chrome.shared);
 assert.equal(restored.pageMargins.cover.top,12);assert.deepEqual(restored.pageMargins.cv,b.pageMargins.cv);
 const undo=updateDocumentHistory(b,restored,h.history,h.burst,3,1100,"Vor Wiederherstellung");
 assert.equal(undo.history.cover[0].label,"Vor Wiederherstellung");assert.equal(undo.history.cover[0].state.document.data.vorname,"Mira");
});
test("photo-only changes do not consume history and versions are bounded",()=>{
 let a=createBlankModernProject(),b=structuredClone(a);
 b.cover.data.foto="picture";let h=updateDocumentHistory(a,b,{}, {},2,1000);
 assert.equal(h.history.cover,undefined);
 for(let i=0;i<35;i++){
  a=b;b=structuredClone(a);b.cover.data.vorname=String(i);
  h=updateDocumentHistory(a,b,h.history,h.burst,i+3,10000+i*10000);
 }
 assert.equal(h.history.cover.length,30);
 assert.equal(h.history.cover[0].state.document.data.vorname,"33");
 assert.equal(h.history.cover.at(-1).state.document.data.vorname,"4");
});

test("history captures effective shared chrome and retains isolated dormant document branches",()=>{
 const a=createBlankModernProject(),b=structuredClone(a);
 a.chrome={version:1,sync:true,shared:{headerMode:"compact",headerGapMm:12},cv:{headerMode:"none"},letter:{headerMode:"contact"}};
 Object.assign(b,structuredClone(a));b.chrome.shared.headerMode="contact";
 const h=updateDocumentHistory(a,b,{}, {},2,1000,"Vor Header-Wechsel");
 assert.equal(h.history.cv.length,1);assert.equal(h.history.letter.length,1);assert.equal(h.history.cover,undefined);
 assert.deepEqual(h.history.cv[0].state.chrome,{version:1,scope:"cv",options:a.chrome.shared});
 const syncOn=restoreDocumentHistory(b,"cv",h.history.cv[0].state);
 assert.deepEqual(syncOn.chrome.shared,a.chrome.shared);assert.deepEqual(syncOn.chrome.letter,b.chrome.letter);
 b.chrome.sync=false;b.chrome.cv={headerMode:"none"};b.chrome.letter={headerMode:"contact",headerGapMm:9};
 const syncOff=restoreDocumentHistory(b,"cv",h.history.cv[0].state);
 assert.deepEqual(syncOff.chrome.cv,a.chrome.shared);assert.deepEqual(syncOff.chrome.letter,b.chrome.letter);assert.deepEqual(syncOff.chrome.shared,b.chrome.shared);
});

test("CV and letter page-margin history restores only the owning document and continuation",()=>{
 const a=createBlankModernProject();
 a.pageMargins={cv:{left:24,right:20,top:30,bottom:1},letter:{left:25,right:22,top:32,bottom:12}};
 a.cv.portableState={...a.cv.portableState,continuationTopMarginMm:57};
 a.letter.design.continuationTopMarginMm=61;
 const b=structuredClone(a);b.pageMargins.cv.left=29;b.cv.portableState.continuationTopMarginMm=70;
 let h=updateDocumentHistory(a,b,{}, {},2,1000,"Vor Seitenrandänderung");
 assert.equal(h.history.cv.length,1);assert.equal(h.history.letter,undefined);
 b.pageMargins.letter.top=40;b.letter.design.continuationTopMarginMm=67;
 const restored=restoreDocumentHistory(b,"cv",h.history.cv[0].state);
 assert.deepEqual(restored.pageMargins.cv,a.pageMargins.cv);assert.equal(restored.cv.portableState.continuationTopMarginMm,57);
 assert.deepEqual(restored.pageMargins.letter,b.pageMargins.letter);assert.deepEqual(restored.letter,b.letter);
 const c=structuredClone(restored);delete c.pageMargins.letter;c.letter.design.continuationTopMarginMm=null;
 h=updateDocumentHistory(restored,c,h.history,h.burst,3,2000,"Vor Seitenrand-Reset");
 const letter=restoreDocumentHistory(c,"letter",h.history.letter[0].state);
 assert.deepEqual(letter.pageMargins.letter,restored.pageMargins.letter);assert.equal(letter.letter.design.continuationTopMarginMm,67);
 assert.deepEqual(letter.cv,restored.cv);
});

test("free element labels use actual resolved size, direction, identity and content changes",()=>{
 const rect={id:"r",label:"Rechteck 1",kind:"shape",shape:"rect"};
 const state=(field=rect,style={x:30,y:50,w:20,ratio:.5})=>({fields:field?[field]:[],blocks:field?[{...field,style,custom:true}]:[]});
 const start=state(),empty=state(null),reason=(next,action={type:"patch",id:"r"})=>describeFreeElementHistory(start,next,action,action.type==="remove"?null:"r");
 assert.equal(describeFreeElementHistory(empty,start,{type:"add",kind:"rect"},"r"),"Rechteck 1 hinzugefügt");
 assert.equal(reason(state(rect,{x:31,y:51,w:20,ratio:.5})),"Rechteck 1 verschoben");
 // The requested size need not match the actual (clamped) page geometry.
 assert.equal(reason(state(rect,{x:29,y:50,w:25,ratio:.5}),{type:"patch",id:"r",style:{w:100}}),"Rechteck 1 vergrössert");
 assert.equal(reason(state(rect,{x:30,y:50,w:20,ratio:.4})),"Rechteck 1 verkleinert");
 assert.equal(reason(state(rect,{x:30,y:50,w:30,ratio:.2})),"Rechteck 1 Grösse geändert");
 assert.equal(reason(state(rect,{x:30,y:50,w:20,ratio:.5,fill:"#123456"})),"Rechteck 1: Füllfarbe geändert");
 assert.equal(reason(state({...rect,label:"Dekoration"})),"Rechteck 1 umbenannt in «Dekoration»");
 assert.equal(reason(state({...rect,page:2})),"Rechteck 1 auf Seite 2 verschoben");
 assert.equal(reason(empty,{type:"remove",id:"r"}),"Rechteck 1 gelöscht");
 assert.equal(describeFreeElementHistory(empty,start,{type:"restore",field:rect},"r"),"Rechteck 1 wiederhergestellt");
 assert.equal(reason(state(rect),{type:"reset",id:"r"}),"Rechteck 1 zurückgesetzt");
 const text={id:"t",label:"Eigenes Feld 1",kind:"text",text:"Alt"};
 assert.equal(describeFreeElementHistory(state(text),state({...text,text:"Neu"}),{type:"patch",id:"t"},"t"),"Eigenes Feld 1: Text geändert");
 const photo={id:"foto",label:"Foto",kind:"photo",style:{hidden:false}};
 assert.equal(describeFreeElementHistory({fields:[],blocks:[photo]},{fields:[],blocks:[{...photo,style:{hidden:true}}]},{id:"foto",type:"remove"},null),"Foto ausgeblendet");
});
test("legacy per-document history labels are derived conservatively and stored snapshots stay unchanged",()=>{
 for(const part of ["cover","cv","letter"]){
  const project=createBlankModernProject();
  const place=(p,fields,styles)=>{const d=p[part];if(part==="cover"){d.customs=fields;d.layout.modern=styles;}
   else if(part==="cv"){d.elements=fields;d.elementStyles=styles;}
   else d.design.freeElements={items:fields,styles};};
  const field={id:"r",kind:"shape",shape:"rect",label:"Rechteck 1"};
  let a=project,b=structuredClone(a),history={},burst={};place(b,[field],{});
  const save=(after,rev)=>{const next=updateDocumentHistory(a,after,history,burst,rev,rev*1000,"Vor Elementänderung");history=next.history;burst=next.burst;a=after;};
  save(b,2);b=structuredClone(a);place(b,[field],{r:{x:35,w:40,ratio:.5}});save(b,3);
  b=structuredClone(a);place(b,[field],{r:{x:35,w:50,ratio:.5}});save(b,4);
  b=structuredClone(a);place(b,[],{});save(b,5);
  const stored=structuredClone(history[part]);const entries=historyDisplayEntries(a,part,history[part]);
  assert.deepEqual(entries.map(e=>e.label),["Rechteck 1 gelöscht","Rechteck 1 vergrössert","Rechteck 1 Grösse geändert","Rechteck 1 hinzugefügt"]);
  assert.deepEqual(history[part],stored);
  assert.deepEqual(entries.map(e=>e.id),stored.map(e=>e.id));
  const restore=restoreDocumentHistory(a,part,stored[0].state);
  const restoredElements=part==="cover"?restore.cover.customs:part==="cv"?restore.cv.elements:restore.letter.design.freeElements.items;
  assert.deepEqual(restoredElements,[field]);
 }
});

test("CV history identifies the rubric, entry, operation and existing versions",()=>{
 const a=createBlankModernProject(),b=structuredClone(a);
 a.cv.data.schule=[{id:"s",zeit:"2020",titel:"Schule",ort:"Bern",beschreibung:""}];
 b.cv.data.schule=structuredClone(a.cv.data.schule);b.cv.data.schule[0].zeit="2021";
 const one=updateDocumentHistory(a,b,{}, {},2,1000);
 assert.equal(one.history.cv[0].label,"Schulbildung: Eintrag 1 – Zeitraum geändert");
 const c=structuredClone(b);c.cv.data.schule.push({id:"t",zeit:"2022",titel:"Schule 2",ort:"Bern",beschreibung:""});
 const two=updateDocumentHistory(b,c,one.history,one.burst,3,2000);
 assert.equal(two.history.cv[0].label,"Schulbildung: Eintrag hinzugefügt");
 const d=structuredClone(c);d.cv.data.schule.reverse();
 const three=updateDocumentHistory(c,d,two.history,two.burst,4,10000);
 assert.equal(three.history.cv[0].label,"Schulbildung: Einträge neu angeordnet");
 const e=structuredClone(d);e.cv.data.schule.pop();
 const four=updateDocumentHistory(d,e,three.history,three.burst,5,20000);
 assert.equal(four.history.cv[0].label,"Schulbildung: Eintrag entfernt");
 const old=four.history.cv.map(x=>({...x,label:"Lebenslaufangaben"}));
 const shown=historyDisplayEntries(e,"cv",old);
 assert.deepEqual(shown.map(x=>x.label),four.history.cv.map(x=>x.label));
 assert.ok(old.every(x=>x.label==="Lebenslaufangaben"));
});
