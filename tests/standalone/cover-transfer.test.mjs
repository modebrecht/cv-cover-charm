import test from "node:test";
import assert from "node:assert/strict";
import {createBlankModernProject} from "../../standalone/project.mjs";
import {coverTransferSource,transferToCover} from "../../standalone/cover-transfer.mjs";

test("cover transfer prefers CV, fills from letter, and preserves unrelated cover settings",()=>{
  const p=createBlankModernProject();
  Object.assign(p.cover.data,{lehrbeginn:"August 2027",email:"keep@example.ch",beilagen:[],foto:"keep"});
  Object.assign(p.cv.data.person,{vorname:"Lea",geburtsdatum:"13.09.2009",foto:"https://example.org/remote.png"});
  Object.assign(p.letter.data,{absenderName:"Anna Meier",absenderTelefon:"079 555 55 55",
    empfaengerFirma:"Technik AG",empfaengerAdresse:"Bergweg 6",empfaengerPlzOrt:"4500 Solothurn",
    betreff:"Bewerbung um eine Lehrstelle als Informatikerin EFZ"});
  assert.equal(coverTransferSource(p).personalSource,"Lebenslauf + Motivationsschreiben");
  const next=transferToCover(p);
  assert.equal(next.cover.data.vorname,"Lea");
  assert.equal(next.cover.data.nachname,"Meier");
  assert.equal(next.cover.data.telefon,"079 555 55 55");
  assert.equal(next.cover.data.geburtsdatum,"13.09.2009");
  assert.equal(next.cover.data.betriebAdresse,"Bergweg 6, 4500 Solothurn");
  assert.equal(next.cover.data.showBetriebOnCover,true);
  assert.equal(next.cover.data.beruf,"Informatikerin EFZ");
  assert.equal(next.cover.data.email,"keep@example.ch");
  assert.equal(next.cover.data.foto,"keep");
  assert.equal(next.cover.data.lehrbeginn,"August 2027");
  assert.deepEqual(next.cover.data.beilagen,[]);
  assert.equal(next.cv,p.cv);
  assert.equal(next.letter,p.letter);
  assert.equal(p.cover.data.vorname,"");
  assert.deepEqual(coverTransferSource(createBlankModernProject()).patch,{});
});
