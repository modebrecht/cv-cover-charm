// Shared by the cover editor and the actual browser PDF export.
export const PDF_META_FIELDS = Object.freeze([["title","Titel"],["author","Autor/in"],["subject","Betreff"],["keywords","Stichwörter"]]);
export function automaticCoverPdfMeta(data={},part="cover"){
  const name=[data.vorname,data.nachname].filter(Boolean).join(" ");
  const base=part==="cover"?"Titelblatt":"Bewerbungsdossier";
  const title=[base,name,data.beruf].filter(Boolean).join(" – ");
  return {title,author:name,subject:[data.kicker,data.beruf].filter(Boolean).join(" ").trim()||"Bewerbung",keywords:["Bewerbung","Lehrstelle",data.beruf,data.lehrbetrieb,data.ort].filter(Boolean).join(", ")};
}
export function dossierPdfMeta(project,part){
  if(part==="letter"||part==="cv"){
    const data=project?.[part]?.data??{};
    if(part==="letter")return {title:data.betreff?.trim()||"Motivationsschreiben",author:data.absenderName?.trim()||"",
      subject:"Motivationsschreiben",keywords:"Bewerbung, Motivationsschreiben, Lehrstelle",creator:"Bewerbungsdossier"};
    const p=data.person??{},name=[p.vorname,p.nachname].filter(Boolean).join(" ");
    return {title:["Lebenslauf",name].filter(Boolean).join(" – "),author:name,subject:"Lebenslauf",keywords:"Lebenslauf",creator:"Bewerbungsdossier"};
  }
  const data=project?.cover?.data??{};
  const auto=automaticCoverPdfMeta(data,part??"dossier");
  return {...Object.fromEntries(PDF_META_FIELDS.map(([k])=>[k,typeof data.meta?.[k]==="string"&&data.meta[k].trim()?data.meta[k]:auto[k]])),creator:"Bewerbungsdossier"};
}
