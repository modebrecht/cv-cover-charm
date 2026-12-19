import {paintChrome} from "./authored-letter.mjs";

const mm = value => `${value*100/210}cqw`;
const pt = value => mm(value*25.4/72);
function node(tag,klass,text) {
  const el = document.createElement(tag);
  el.className = klass;
  if (text) el.textContent = text;
  return el;
}
function cvGroup(title,lines,key,dated,cv,sidebar=false) {
  const block = node("div","paper-rubric");
  block.dataset.cvSection = key;
  if (title) block.append(node("h3","paper-label",title));
  for (const [i,row] of lines.entries()) {
    const group = node("div","paper-row");
    const fields=dated?.[i];
    if (fields) {
      // Main's dated rows use a 23 mm date column and a 4 mm gutter.
      // Keep the slot even when the date is empty, so other fields never
      // shift left or masquerade as dates.
      group.classList.add("cv-authored-dated");
      const body=node("div","cv-authored-entry-body");
      const date=node("p","paper-line",fields.date);
      date.dataset.cvEntry="date";
      Object.assign(date.style,{fontSize:pt(9.3*1.2*cv.bodyScale),color:cv.palette.muted});
      for (const [role,size] of [["title",11.4],["place",9.7],["description",9.9]]) {
        if (!fields[role]) continue;
        const field=node("p","paper-line",fields[role]);
        field.dataset.cvEntry=role;
        field.style.fontSize=pt(size*1.2*cv.bodyScale);
        if (role==="place") field.style.color=cv.palette.muted;
        body.append(field);
      }
      group.append(date,body);
    } else if (sidebar && Object.hasOwn(cv.sideGaps,key) && key !== "sprachen") {
      group.style.marginBottom=mm(cv.sideGaps[key]);
      if (key==="staerken") {
        group.classList.add("cv-authored-bullet");
        const bullet=node("span","","•");
        bullet.setAttribute("aria-hidden","true");
        bullet.style.color=cv.railColors.accent;
        group.append(bullet);
      }
      for (const text of row) {
        const line=node("p","paper-line",text);
        Object.assign(line.style,{fontSize:pt(cv.sideBody-.2),lineHeight:key==="staerken"?1.34:1.36});
        group.append(line);
      }
    } else if (sidebar && key==="sprachen" && cv.languages?.[i]) {
      const language=cv.languages[i];
      group.style.marginBottom=mm(cv.sideGaps.sprachen);
      group.style.lineHeight="1.32";
      if (language.name) {
        const field=node("p","paper-line",language.name);
        Object.assign(field.style,{fontSize:pt(cv.sideBody+.1),fontWeight:"700"});
        group.append(field);
      }
      if (language.level) {
        const field=node("p","paper-line",language.level);
        Object.assign(field.style,{fontSize:pt(cv.sideSmall),color:cv.railColors.muted,marginTop:mm(.2)});
        group.append(field);
      }
    } else for (const text of row) group.append(node("p","paper-line",text));
    block.append(group);
  }
  return block;
}
function photoElement(photo) {
  if (!/^data:image\/(?:png|jpe?g|webp);base64,[a-z0-9+/]+=*$/i.test(photo.src ?? "")) return null;
  const frame = node("div","cv-authored-photo");
  Object.assign(frame.style,{width:mm(photo.width),height:mm(photo.width*photo.ratio),overflow:"hidden",
    borderRadius:photo.shape === "circle" ? "9999px" : mm(photo.shape === "portrait" ? 2 : 1)});
  if (photo.borderWidth > 0) frame.style.boxShadow = `0 0 0 ${mm(photo.borderWidth)} ${photo.borderColor ?? "#666"}`;
  const image = node("img","");
  image.alt = "Bewerbungsfoto";
  image.src = photo.src;
  Object.assign(image.style,photo.crop);
  frame.append(image);
  return frame;
}
export function paintAuthoredCv(page,data,cv) {
  page.classList.add("paper-cv-authored");
  page.dataset.cvSide = cv.geometry.side;
  page.dataset.cvContinuation = JSON.stringify(cv.continuationGeometry);
  // Keep the alternate chrome in inert markup until a PDF page actually needs it.
  const continuationChrome=document.createElement("template");
  continuationChrome.dataset.cvContinuationChrome="";
  paintChrome(continuationChrome.content,cv.chromePages[1]);
  page.append(continuationChrome);
  paintChrome(page,cv.chromePages[0]);
  page.style.backgroundColor = cv.palette.paper;
  page.style.color = cv.palette.ink;
  page.style.fontFamily = cv.font;
  const {rail,sideText,mainText} = cv.geometry;
  const railPaint = node("div","cv-authored-rail");
  railPaint.setAttribute("aria-hidden","true");
  Object.assign(railPaint.style,{
    left:mm(rail.leftMm),top:mm(rail.topMm),width:mm(rail.widthMm),bottom:mm(rail.bottomMm),
    backgroundColor:cv.fullRail ? cv.railColors.bg : cv.palette.accent,
    opacity:cv.fullRail ? 1 : cv.tint,
  });
  const side = node("div","cv-authored-story");
  const main = node("div","cv-authored-story");
  side.dataset.cvStory = "side";
  main.dataset.cvStory = "main";
  for (const [story,box] of [[side,sideText],[main,mainText]]) {
    Object.assign(story.style,{marginLeft:mm(box.leftMm),width:mm(box.widthMm),paddingTop:mm(box.topMm),
      paddingBottom:mm(story === side ? rail.padding.bottom : mainText.bottom),textAlign:cv.alignment});
    story.style.setProperty("--cv-section-gap",mm(cv.sectionGap ?? 4));
    story.style.setProperty("--cv-heading",story === side ? cv.railColors.accent : cv.palette.accent);
    story.style.setProperty("--cv-heading-size",pt((story === side ? 11 : 13)*cv.headingScale));
  }
  Object.assign(side.style,{fontSize:pt(cv.sideBody),lineHeight:cv.sideLine,color:cv.railColors.ink});
  Object.assign(main.style,{fontSize:pt(11.4*cv.bodyScale),lineHeight:1.35});
  const photo = photoElement(cv.photo);
  if (photo && cv.photo.position === "sidebar") {
    photo.style.marginBottom = mm(cv.photo.sideGap);
    side.append(photo);
  } else if (photo && cv.photo.position === "main") {
    Object.assign(photo.style,{float:cv.geometry.side === "left" ? "right" : "left",margin:mm(2)});
    main.append(photo);
  } else if (photo) {
    Object.assign(photo.style,{position:"absolute",left:mm(cv.photo.x),top:mm(cv.photo.y),zIndex:2});
    page.append(photo);
  }
  if (data.title) {
    const title = node("h2","paper-title",data.title);
    title.style.fontSize = pt(18*cv.titleScale);
    main.append(title);
  }
  if (data.name) {
    const name = node("p","paper-name",data.name);
    name.style.fontSize = pt(26*cv.titleScale);
    main.append(name);
  }
  if (data.subtitle) main.append(node("p","paper-line",data.subtitle));
  const contact = [...cv.bodyContact,...cv.personalInfo];
  const owner = key => cv.placements[key] === "side" ? side : main;
  if (contact.length) owner("kontakt").append(cvGroup(data.contactLabel,[contact],"kontakt"));
  for (const section of data.sections) {
    const story=owner(section.key);
    story.append(cvGroup(section.label,section.rows,section.key,
      story===main ? section.datedRows : undefined,cv,story===side));
  }
  page.append(railPaint,side,main);
}
