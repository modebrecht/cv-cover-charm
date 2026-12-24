import {cvRowFieldId,cvPersonFieldIds} from "./field-typography.mjs";
import {rubricOrder} from "./cv-rubrics.mjs";
const list = value => Array.isArray(value) ? value : [];
const record = value => value && typeof value === "object" && !Array.isArray(value) ? value : {};
const text = value => typeof value === "string" ? value.trim() : "";
const lines = values => values.map(text).filter(Boolean);
const name = data => lines([data.vorname, data.nachname]).join(" ");
const contact = data => lines([data.adresse, data.plzOrt, data.telefon, data.email, data.geburtsdatum]);
const entry = row => lines([row?.zeit, row?.titel, row?.ort, row?.beschreibung]);
const hex = (value, fallback) => /^#[0-9a-f]{6}$/i.test(text(value)) ? text(value) : fallback;
const photo = value => /^data:image\/(?:png|jpeg|webp);base64,[a-z0-9+/]+=*$/i.test(text(value))
  ? text(value) : "";

function theme(part, cover = false) {
  const colors = record(cover ? part.colors?.modern : part.design?.colors);
  return { primary: hex(colors.primary, "#111827"), accent: hex(colors.accent, "#f43f5e"),
    background: hex(colors.bg, "#fafafa") };
}

export function modernCover(part) {
  const d = record(part.data);
  return { kind:"cover", theme:theme(part,true), title:text(d.beruf), name:name(d),
    label:text(d.kicker), eyebrow:d.hideDefaultEyebrow ? "" : text(d.eyebrow),
    start:text(d.lehrbeginn), contactLabel:text(d.labelKontakt) || "Kontakt",
    contact:contact(d), photo:photo(d.foto), recipientLabel:text(d.labelEmpfaenger) || "An",
    recipient:d.showBetriebOnCover ? lines([d.lehrbetrieb,d.ansprechperson,d.betriebAdresse]) : [],
    attachments:d.showBeilagenOnCover === false ? []
      : lines(Array.isArray(d.beilagen) ? d.beilagen : ["Motivationsschreiben","Lebenslauf","Zeugnis"]) };
}

export function modernCv(part) {
  const d = record(part.data), p = record(d.person);
  const sections = new Map();
  const add = (key, label, rows, ids=[]) => {
    const keep=rows.map((row,i)=>row.length?i:-1).filter(i=>i>=0),visible=keep.map(i=>rows[i]);
    if (visible.length && !d.hidden?.[key]) sections.set(key,{key,label:text(d.labels?.[key]) || label,rows:visible,fieldIds:keep.map(i=>ids[i]??[])});
  };
  const idsFor=(key,rows,fields)=>rows.map((row,i)=>fields.filter(k=>typeof row?.[k]==="string"&&row[k].trim()).map(k=>cvRowFieldId(key,row,i,k,d)));
  for (const [key,label] of [["schule","Schulbildung"],["erfahrung","Praktika & Schnuppertage"]]) {
    const entries=list(d[key]).filter(row=>entry(row).length);
    add(key,label,entries.map(entry),idsFor(key,entries,["zeit","titel","ort","beschreibung"]));
    if (sections.has(key)) sections.get(key).datedRows=entries.map(row=>({
      date:text(row.zeit),title:text(row.titel),place:text(row.ort),description:text(row.beschreibung),
    }));
  }
  add("sprachen","Sprachen",list(d.sprachen).map(row=>lines([row?.name,row?.niveau])),idsFor("sprachen",list(d.sprachen),["name","niveau"]));
  add("hobbys","Hobbys & Interessen",list(d.hobbys).map(value=>lines([value])),list(d.hobbys).map((row,i)=>[cvRowFieldId("hobbys",row,i,"line",d)]));
  add("staerken","Stärken",list(d.staerken).map(value=>lines([value])),list(d.staerken).map((row,i)=>[cvRowFieldId("staerken",row,i,"line",d)]));
  const referenceIds=[];const references=list(d.referenzen).map((row,i)=>{
    const email=text(row?.email),extra=text(row?.zusatz),values=(row?.kontakt??"").split("\n");
    if(extra&&values.at(-1)?.trim()===extra)values.pop();
    if(email&&values.at(-1)?.trim()===email)values.pop();
    const parts=[["name",row?.name],["funktion",row?.funktion],["kontakt",values.join("\n")],["email",email],["zusatz",extra]];referenceIds.push(parts.filter(([k,v])=>text(v)).map(([k])=>cvRowFieldId("referenzen",row,i,k,d)));return lines(parts.map(([k,v])=>v));
  });
  add("referenzen","Referenzen",references,referenceIds);
  if(sections.has("referenzen"))sections.get("referenzen").sideBySide=d.referencesSideBySide!==false;
  for(const section of list(d.customSections)) {
    const id = text(section?.id);
    if(id) {
      const key="custom:"+id;
      const entries=list(section?.entries).filter(row=>entry(row).length);
      add(key,text(section?.title)||"Weitere Angaben",entries.map(entry),idsFor(key,entries,["zeit","titel","ort","beschreibung"]));
      if (sections.has(key)) sections.get(key).label=text(section.title)||"Weitere Angaben";
      if (sections.has(key)) sections.get(key).datedRows=entries.map(row=>({
        date:text(row.zeit),title:text(row.titel),place:text(row.ort),description:text(row.beschreibung),
      }));
    }
  }
  const order = new Set([...rubricOrder(d),...sections.keys()]);
  return {kind:"cv",theme:theme(part),title:d.titel === undefined ? "Lebenslauf" : text(d.titel),
    name:name(p),nameFields:[{id:cvPersonFieldIds.vorname,text:text(p.vorname)},{id:cvPersonFieldIds.nachname,text:text(p.nachname)}],subtitle:text(p.untertitel),photo:photo(p.foto),
    contactAddress:lines([p.adresse,p.plzOrt,p.telefon,p.email]),contactLabel:text(d.labels?.kontakt)||"Kontakt",
    contact:[...contact(p),...lines([p.geburtsort,p.heimatort,p.nationalitaet])],
    sections:[...order].flatMap(key=>sections.has(key) ? [{...sections.get(key),startPage:d.sectionLayouts?.[key]?.page===2?2:1,...(d.sectionLayouts?.[key]?.positioning==="free"?{free:Object.fromEntries(["x","y","widthMm","heightMm"].map(k=>[k,d.sectionLayouts[key][k]??null]))}:{}),...(d.sectionLayouts?.[key]?.width==="half"?{width:"half",packing:d.sectionLayouts?.[key]?.packing==="masonry"?"masonry":"rows"}:{})}] : []).sort((a,b)=>a.startPage-b.startPage)};
}

export function modernLetter(part) {
  const d = record(part.data);
  const imported = typeof d.importedBody?.text === "string";
  const unified = d.bodyMode === "unified-v1" || imported;
  return {kind:"letter",theme:theme(part),title:text(d.betreff),name:text(d.absenderName),
    contact:lines([d.absenderAdresse,d.absenderPlzOrt,d.absenderTelefon,d.absenderEmail]),
    recipient:lines([d.empfaengerFirma,d.empfaengerName,d.empfaengerAdresse,d.empfaengerPlzOrt]),
    date:lines([d.ort,d.datum]).join(", "),
    body:unified ? lines([imported ? d.importedBody.text : d.text])
      : lines([d.anrede,d.text,d.gruss,d.unterschrift])};
}

// Never represent an unported design as Modern. Saved selections stay untouched.
export function modernDocuments(project) {
  if (!project) return [];
  return [["cover",modernCover],["cv",modernCv],["letter",modernLetter]].flatMap(([key,build])=>{
    const part = project[key];
    const variant = (key === "cover" ? part?.template : part?.design?.template)
      ?? project.cover?.template;
    return part && variant === "modern" ? [build(part)] : [];
  });
}

// Only include additional designs when their authored renderer is ready. The
// legacy text-only DOCX still deliberately uses modernDocuments by default.
export function previewDocuments(project, authoredLetter, authoredCover, authoredCv) {
  const modern = modernDocuments(project);
  const cover = project?.cover;
  if (cover?.template && cover.template!=="modern" && authoredCover?.template===cover.template)
    modern.unshift({...modernCover(cover),template:cover.template});
  const cvTemplate=project?.cv?.design?.template;
  if (cvTemplate && cvTemplate!=="modern" && authoredCv?.template===cvTemplate)
    modern.push({...modernCv(project.cv),template:cvTemplate});
  const letter = project?.letter;
  const letterTemplate = letter?.design?.template;
  if (letterTemplate && letterTemplate !== "modern" && authoredLetter?.design?.template === letterTemplate)
    modern.push({...modernLetter(letter),template:letterTemplate});
  return modern.sort((a,b)=>["cover","cv","letter"].indexOf(a.kind)-["cover","cv","letter"].indexOf(b.kind));
}
