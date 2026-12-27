// Safe, readable names across Windows, macOS, and mobile file managers.
export function portableFileStem(value,fallback="Dossier",maxBytes=220){
  let stem=String(value??"").replace(/[\\/:*?"<>|\u0000-\u001f\u007f]/g," ").trim().replace(/[. ]+$/g,"");
  if(/^(?:CON|PRN|AUX|NUL|COM[1-9¹²³]|LPT[1-9¹²³])(?:\.|$)/i.test(stem))stem="_"+stem;
  let result="",bytes=0;const encoder=new TextEncoder();
  for(const char of stem){const n=encoder.encode(char).length;if(bytes+n>maxBytes)break;result+=char;bytes+=n;}
  return result.trim().replace(/[. ]+$/g,"")||fallback;
}
export const safePdfName=value=>portableFileStem(String(value??"Beilage").replace(/\.pdf$/i,""),"Beilage",240)+".pdf";
export function dossierDownloadName(project,format){
  // Never expose a private custom library label on a file intended for an employer.
  const cover=project?.cover?.data,person=project?.cv?.data?.person,letter=project?.letter?.data;
  const name=[cover?.vorname||person?.vorname,cover?.nachname||person?.nachname].filter(Boolean).join(" ")||letter?.absenderName||"";
  const employer=cover?.lehrbetrieb||letter?.empfaengerFirma||"";
  return portableFileStem(["Bewerbungsdossier",name,employer].filter(Boolean).join(" – "),"Bewerbungsdossier")+"."+format;
}
