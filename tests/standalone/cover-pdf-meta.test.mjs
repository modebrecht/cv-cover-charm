import test from "node:test";
import assert from "node:assert/strict";
import {automaticCoverPdfMeta,dossierPdfMeta} from "../../standalone/cover-pdf-meta.mjs";
test("empty PDF metadata derives from the current cover without modifying the project",()=>{
 const p={cover:{data:{vorname:"Lea",nachname:"Müller",beruf:"Informatikerin EFZ",lehrbetrieb:"Beispiel AG",meta:{title:"",author:"",subject:" ",keywords:""}}}};
 const before=structuredClone(p);
 assert.equal(automaticCoverPdfMeta(p.cover.data).title,"Titelblatt – Lea Müller – Informatikerin EFZ");
 assert.equal(dossierPdfMeta(p).title,"Bewerbungsdossier – Lea Müller – Informatikerin EFZ");
 assert.equal(dossierPdfMeta(p).subject,"Informatikerin EFZ");
 assert.match(dossierPdfMeta(p).keywords,/Beispiel AG/);
 assert.deepEqual(p,before);
});
test("custom PDF metadata overrides all automatic fields for the cover and dossier",()=>{
 const p={cover:{data:{meta:{title:"Eigener Titel",author:"Autor",subject:"Betreff",keywords:"Stichwort"}}}};
 for(const part of [undefined,"cover"])assert.deepEqual(dossierPdfMeta(p,part),{...p.cover.data.meta,creator:"Bewerbungsdossier"});
 assert.equal(dossierPdfMeta(p,"cv").title,"Lebenslauf");
});
