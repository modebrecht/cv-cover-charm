import test from "node:test";
import assert from "node:assert/strict";
import {createBlankModernProject} from "../../standalone/project.mjs";
import {updateDocumentHistory,restoreDocumentHistory} from "../../standalone/dossier-history.mjs";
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
