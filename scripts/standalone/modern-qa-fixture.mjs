import {readFileSync} from "node:fs";

export function modernQaFixture(variant="standard") {
  const fixture=JSON.parse(readFileSync(new URL(
    "../../tests/fixtures/import/modern-sidebar-from-23okt.json",import.meta.url),"utf8"));
  fixture.cover.data.beruf="Informatikerin EFZ";
  if(variant==="cabin") {
    fixture.cv.design.font="freundlich";
    fixture.cover.font="freundlich";
    fixture.letter.design.font="freundlich";
    fixture.letter.design.fontOverride="freundlich";
    return fixture;
  }
  if(variant==="local-contact") {
    fixture.cv.data.person.adresse="Neu: Rosenweg 15";
    return fixture;
  }
  if(variant==="cover-hidden") {
    fixture.cover.data.showBeilagenOnCover=false;
    fixture.cover.data.showBetriebOnCover=false;
    return fixture;
  }
  if(variant==="no-header") {
    fixture.chrome.shared.headerMode="none";
    return fixture;
  }
  if(variant==="standard") return fixture;
  if(variant==="margins") {
    fixture.pageMargins={...fixture.pageMargins,cv:{top:63,right:26,bottom:18,left:28}};
    return fixture;
  }
  if(variant!=="long") throw new Error("Unknown Modern QA variant: "+variant);
  const sample=fixture.cv.data.erfahrung[0];
  fixture.cv.data.erfahrung=Array.from({length:12},(_,i)=>({
    ...sample,id:"qa-practice-"+(i+1),titel:"Praxisstation "+(i+1),
  }));
  return fixture;
}
