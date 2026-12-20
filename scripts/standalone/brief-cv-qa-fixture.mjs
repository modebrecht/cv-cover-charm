import {citrusQaFixture} from "./citrus-qa-fixture.mjs";

export function briefCvQaFixture(variant,template="brief") {
  const dossier=citrusQaFixture();
  dossier.cover.template=template;
  dossier.letter.design.template=template;
  dossier.cv.design.template=template;
  dossier.cv.design.colors={};
  dossier.cv.data.titel=template==="serioes" ? "Seriös Lebenslauf Test" : template==="human" ? "Human Lebenslauf Test" : template==="warm2" ? "Warm 2 Lebenslauf Test" : "Brief Lebenslauf Test";
  if (variant==="long") {
    const sample=dossier.cv.data.erfahrung[0];
    dossier.cv.data.erfahrung=Array.from({length:14},(_,i)=>({
      ...sample,id:"brief-practice-"+(i+1),titel:"Praxisstation "+String(i+1).padStart(2,"0"),
    }));
  }
  return dossier;
}
