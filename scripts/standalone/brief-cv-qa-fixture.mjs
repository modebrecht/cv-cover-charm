import {citrusQaFixture} from "./citrus-qa-fixture.mjs";

export function briefCvQaFixture(variant,template="brief") {
  const dossier=citrusQaFixture();
  dossier.cover.template=template;
  dossier.letter.design.template=template==="horizon" ? "citrus" : template;
  dossier.cv.design.template=template;
  dossier.cv.design.colors=template==="horizon"
    ? {bg:"#f6f9ff",primary:"#11233f",secondary:"#2f6dff",accent:"#6fc3ff",ink:"#152033"} : {};
  if (template==="edelDark" && process.env.CV_EDEL_DARK_EMPTY!=="1") dossier.cv.design.colors={bg:"#171716",sheet:"#171716",ink:"#f3eee5",accent:"#c7a35a"};
  if (template==="studio" && process.env.CV_STUDIO_COLORS==="1") dossier.cv.design.colors={primary:"#232b3a",accent:"#f5d547",bg:"#ffffff",ink:"#111111"};
  if (template==="verlauf" && process.env.CV_VERLAUF_COLORS==="1")
    dossier.cv.design.colors={primary:"#7f5af0",secondary:"#2cb67d",ink:"#ffffff",bg:"#ffffff"};
  dossier.cv.data.titel=template==="serioes" ? "Seriös Lebenslauf Test" : template==="human" ? "Human Lebenslauf Test" : template==="warm2" ? "Warm 2 Lebenslauf Test" : template==="horizon" ? "Horizon Lebenslauf Test" : template==="orbit" ? "Orbit Lebenslauf Test" : template==="diagonal" ? "Diagonal Lebenslauf Test" : template==="violetPulse" ? "Violet Pulse Lebenslauf Test" : template==="ribbon" ? "Ribbon Lebenslauf Test" : template==="cove" ? "Cove Lebenslauf Test" : template==="sunrise" ? "Sunrise Lebenslauf Test" : template==="ledger" ? "Ledger Lebenslauf Test" : template==="prism" ? "Prism Lebenslauf Test" : template==="gallery" ? "Gallery Lebenslauf Test" : template==="edge" ? "Edge Lebenslauf Test" : template==="colorful" ? "Petrol Lebenslauf Test" : template==="studio2" ? "Studio 2 Lebenslauf Test" : template==="studio3" ? "Studio 3 Lebenslauf Test" : template==="forestFlow" ? "Forest Flow Lebenslauf Test" : template==="aurora" ? "Aurora Lebenslauf Test" : template==="monoLuxe" ? "Mono Luxe Lebenslauf Test" : template==="glow" ? "Glow Lebenslauf Test" : template==="terracotta" ? "Kolumne Lebenslauf Test" : template==="neon" ? "Neon Lebenslauf Test" : template==="blockig" ? "Blockig Lebenslauf Test" : template==="studio" ? "Studio Lebenslauf Test" : template==="sonne" ? "Sonne Lebenslauf Test" : template==="pastell" ? "Rahmen Lebenslauf Test" : template==="welle" ? "Horizont Lebenslauf Test" : template==="edelDark" ? "Edel Dark Lebenslauf Test" : template==="edel" ? "Edel Lebenslauf Test" : template==="freundlich" ? "Warm Lebenslauf Test" : template==="klassisch" ? "Editorial Lebenslauf Test" : template==="verlauf3" ? "Verlauf 3 Lebenslauf Test" : template==="verlauf2" ? "Verlauf 2 Lebenslauf Test" : template==="verlauf" ? "Verlauf Lebenslauf Test" : "Brief Lebenslauf Test";
  if (template==="freundlich" && process.env.CV_WARM_CABIN==="1") dossier.cv.design.font="freundlich";
  if (template==="pastell" && process.env.CV_PASTELL_TIMES==="1") dossier.cv.design.font="times";
  if (template==="welle" && process.env.CV_WELLE_TIMES==="1") dossier.cv.design.font="times";
  if (["edel","edelDark"].includes(template) && process.env.CV_EDEL_TIMES==="1") dossier.cv.design.font="times";
  if (template==="klassisch" && process.env.CV_EDITORIAL_TIMES==="1") dossier.cv.design.font="times";
  if (variant==="long") {
    const sample=dossier.cv.data.erfahrung[0];
    dossier.cv.data.erfahrung=Array.from({length:14},(_,i)=>({
      ...sample,id:"brief-practice-"+(i+1),titel:"Praxisstation "+String(i+1).padStart(2,"0"),
    }));
  }
  return dossier;
}
