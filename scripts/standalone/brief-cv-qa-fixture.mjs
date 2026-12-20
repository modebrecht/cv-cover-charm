import {citrusQaFixture} from "./citrus-qa-fixture.mjs";

export function briefCvQaFixture(variant) {
  const dossier=citrusQaFixture();
  dossier.cover.template="brief";
  dossier.letter.design.template="brief";
  dossier.cv.design.template="brief";
  dossier.cv.design.colors={};
  dossier.cv.data.titel="Brief Lebenslauf Test";
  if (variant==="long") {
    const sample=dossier.cv.data.erfahrung[0];
    dossier.cv.data.erfahrung=Array.from({length:14},(_,i)=>({
      ...sample,id:"brief-practice-"+(i+1),titel:"Praxisstation "+String(i+1).padStart(2,"0"),
    }));
  }
  return dossier;
}
