import {previewDocuments} from "./document-model.mjs";
import {paintAuthoredCover} from "./authored-cover.mjs";

import {paintAuthoredLetter} from "./authored-letter.mjs";
import {paintAuthoredCv,paintClassicCv} from "./authored-cv.mjs";

function node(tag, className, content) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (content) el.textContent = content;
  return el;
}
function line(parent,tag,css,content) {
  if (content) parent.append(node(tag,css,content));
}
function group(parent,css,label,rows) {
  if (!rows.length) return;
  const el = node("div",css);
  line(el,"h3","paper-label",label);
  for(const row of rows) line(el,"p","paper-line",row);
  parent.append(el);
}
export function renderDocuments(container, project, authoredCover, authoredCv, authoredLetter, continuationLetter, earlyOpening, earlyContinuation) {
  container.replaceChildren();
  const docs = previewDocuments(project,authoredLetter,authoredCover,authoredCv);
  container.hidden = docs.length === 0;
  for(const data of docs) {
    const page = node("article","paper paper-"+data.kind);
    page.dataset.document = data.kind;
    page.dataset.template = data.template ?? "modern";
    if (data.kind === "cover" && authoredCover) {
      paintAuthoredCover(page,authoredCover);
      container.append(page);
      continue;
    }
    if (data.kind === "cv" && authoredCv) {
      (authoredCv.layout==="classic" ? paintClassicCv : paintAuthoredCv)(page,data,authoredCv);
      container.append(page);
      continue;
    }
    if (data.kind === "letter" && authoredLetter) {
      paintAuthoredLetter(page,authoredLetter);
      for(const [key,model,later] of [["letterContinuation",continuationLetter,true],["letterEarlyOpening",earlyOpening,false],["letterEarlyContinuation",earlyContinuation,true]]){
        if(!model)continue;
        const alternate=page.cloneNode(false),template=document.createElement("template");
        paintAuthoredLetter(alternate,model);
        if(later)alternate.querySelectorAll("[data-letter-opening-motif]").forEach(el=>el.remove());
        const region=alternate.querySelector('[data-letter-region="text"]'),body=region.querySelector('[data-letter-block="body"]');
        body.replaceChildren();region.replaceChildren(body);
        template.dataset[key]="";
        template.content.append(alternate);page.append(template);
      }
      container.append(page);
      continue;
    }
    for(const [key,value] of Object.entries(data.theme)) page.style.setProperty("--"+key,value);
    line(page,"p","paper-eyebrow",data.eyebrow);
    if(data.photo) {
      const image = node("img","paper-photo");
      image.alt = "Bewerbungsfoto";
      image.src = data.photo;
      page.append(image);
    }
    if(data.kind === "cover") {
      const hero = node("header","paper-cover-hero");
      line(hero,"p","paper-label",data.label);
      line(hero,"h2","paper-title",data.title);
      line(hero,"p","paper-name",data.name);
      line(hero,"p","paper-start",data.start);
      page.append(hero);
      const footer = node("div","paper-cover-footer");
      group(footer,"paper-contact",data.contactLabel,data.contact);
      group(footer,"paper-attachments","Beilagen",data.attachments);
      group(footer,"paper-recipient",data.recipientLabel,data.recipient);
      page.append(footer);
    } else {
      line(page,"h2","paper-title",data.kind === "cv" ? data.title : "");
      line(page,"p","paper-name",data.name);
      line(page,"p","paper-line",data.subtitle);
      group(page,"paper-contact","",data.contact);
      if(data.kind === "cv") {
        for(const section of data.sections) {
          const block = node("div","paper-rubric");
          line(block,"h3","paper-label",section.label);
          for(const row of section.rows) group(block,"paper-row","",row);
          page.append(block);
        }
      } else {
        group(page,"paper-recipient","",data.recipient);
        line(page,"p","paper-date",data.date);
        line(page,"h2","paper-subject",data.title);
        for(const chunk of data.body) line(page,"p","paper-body",chunk);
      }
    }
    container.append(page);
  }
  return docs.length;
}
