import test from "node:test";
import assert from "node:assert/strict";
import {automaticDossierTitle} from "../../standalone/local-dossiers.mjs";
import {createBlankModernProject} from "../../standalone/project.mjs";
test("dossier names prioritize apprenticeship and company instead of applicant",()=>{
 const p=createBlankModernProject();p.cover.data.vorname="Lea";p.cover.data.nachname="Müller";
 assert.equal(automaticDossierTitle(p),"");
 p.cover.data.lehrbetrieb="Muster AG";assert.equal(automaticDossierTitle(p),"Muster AG");
 p.cover.data.beruf="Informatikerin EFZ";assert.equal(automaticDossierTitle(p),"Informatikerin EFZ · Muster AG");
});
test("letter-only dossier derives company and actual occupation from subject",()=>{
 const p=createBlankModernProject();p.letter.data.empfaengerFirma="Lehrbetrieb AG";p.letter.data.betreff="Bewerbung um eine Lehrstelle als Informatiker EFZ";
 assert.equal(automaticDossierTitle(p),"Informatiker EFZ · Lehrbetrieb AG");
 p.letter.data.betreff="Bewerbung";assert.equal(automaticDossierTitle(p),"Lehrbetrieb AG");
});
