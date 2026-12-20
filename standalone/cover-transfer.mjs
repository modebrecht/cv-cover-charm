// Same field priority as Main's dossier transfer, scoped to the opened local JSON.
const value = (data,key) => typeof data?.[key] === "string" ? data[key].trim() : "";

export function coverTransferSource(project) {
  const cv=project?.cv?.data?.person, letter=project?.letter?.data;
  const names=value(letter,"absenderName").split(/\s+/).filter(Boolean);
  const last=names.length>1 ? names.pop() : "";
  const fallback={
    vorname:names.join(" "),nachname:last,adresse:value(letter,"absenderAdresse"),
    plzOrt:value(letter,"absenderPlzOrt"),telefon:value(letter,"absenderTelefon"),email:value(letter,"absenderEmail"),
  };
  const personal={},application={};
  let fromCv=false,fromLetter=false;
  for (const key of [...Object.keys(fallback),"geburtsdatum"]) {
    const primary=value(cv,key);
    if (primary) { personal[key]=primary; fromCv=true; }
    else if (fallback[key]) { personal[key]=fallback[key]; fromLetter=true; }
  }
  const photo=value(cv,"foto");
  if (/^data:image\/(?:png|jpeg|webp);base64,[a-z0-9+/]+=*$/i.test(photo)) {
    personal.foto=photo;
    fromCv=true;
  }
  const recipient={
    lehrbetrieb:value(letter,"empfaengerFirma"),ansprechperson:value(letter,"empfaengerName"),
    betriebAdresse:[value(letter,"empfaengerAdresse"),value(letter,"empfaengerPlzOrt")].filter(Boolean).join(", "),
  };
  for (const [key,item] of Object.entries(recipient)) if (item) application[key]=item;
  if (Object.keys(application).length) application.showBetriebOnCover=true;
  const subject=value(letter,"betreff");
  const match=subject.match(/^Bewerbung\s+um\s+(?:eine\s+)?Lehrstelle\s+als\s+(.+)$/i) ??
    subject.match(/^Bewerbung\s+als\s+(.+)$/i);
  const profession=match?.[1]?.trim();
  if (profession) application.beruf=profession;
  return {
    patch:{...personal,...application},
    personalSource:fromCv && fromLetter ? "Lebenslauf + Motivationsschreiben"
      : fromCv ? "Lebenslauf" : fromLetter ? "Motivationsschreiben" : null,
    applicationSource:Object.keys(application).length ? "Motivationsschreiben" : null,
  };
}

export function transferToCover(project) {
  if (!project?.cover?.data) throw new Error("Das Titelblatt fehlt.");
  const {patch}=coverTransferSource(project);
  return {...project,cover:{...project.cover,data:{...project.cover.data,...patch}}};
}
