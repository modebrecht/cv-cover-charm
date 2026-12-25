// Only display errors written for the student. Browser/runtime errors and
// internal Word validation diagnostics must never appear as raw technical text.
const known = /^(?:Das |Die |Der |Ein |Eine |Dieses |Dieser |Diese |Zwei |Vorzeile |Auf dem |Word unterstützt |Word kann |Motivationsschreiben: |Lebenslauf: |Titelblatt: |Frei platzierte |Ungültige Rubrikenhöhe)/;
export function exportFailureMessage(error,format,{trusted=false,otherReady=false,otherBlocked=false}={}){
  const raw=String(error?.message??"").trim();
  const named=format==="docx"?"Word-Datei":"PDF";
  const useful=trusted||error?.code==="physical-overflow"||known.test(raw);
  let message=useful&&raw?raw:
    `${named} konnte nicht erstellt werden. Schliesse das Download-Fenster und öffne es erneut.`;
  if(format==="docx"&&otherBlocked){
    // A suggested PDF fallback is only truthful when that route passed its
    // own preflight. Keep the corrective action when both formats fail.
    message=message.replace(/PDF bleibt verfügbar\.\s*/g,"")
      .replace(/Nutze PDF oder ([a-zäöü])/g,(_,c)=>c.toUpperCase())
      .replace(/ oder (?:verwende |nutze )?PDF(?=[.,])/gi,"")
      .replace(/Nutze PDF\./g,"Prüfe die Gestaltung.")
      .replace(/PDF ist weiterhin verfügbar\.\s*/g,"").trim();
  }
  // Some older native errors describe the failure without any remedy.
  if(useful&&/konnte|konnten|nicht sicher|nicht verfügbar|nicht unterstützt|nicht vermessen|stimmt nicht|entspricht nicht|zu schmal/i.test(message)&&!/(?:Nutze|Wähle|Verschiebe|Verkleinere|Korrigiere|Prüfe|Kürze|Teile|Setze|Löse|PDF bleibt|Versuche|Verwende)/i.test(message)){
    message+=" Prüfe die betroffene Gestaltung oder versuche es erneut.";
  }
  if(otherReady&&!(format==="docx"?/PDF/i:/Word/i).test(message))message+=format==="docx"?" PDF ist weiterhin verfügbar.":" Word ist weiterhin verfügbar.";
  if(!/Eingaben bleiben|Daten bleiben|Inhalte bleiben/i.test(message))message+=" Deine Eingaben bleiben im Editor erhalten.";
  return message;
}
