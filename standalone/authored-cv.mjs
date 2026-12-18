const mm = value => `${value*100/210}cqw`;
const pt = value => mm(value*25.4/72);
function node(tag,klass,text) {
  const el = document.createElement(tag);
  el.className = klass;
  if (text) el.textContent = text;
  return el;
}
function cvGroup(title,lines,key) {
  const block = node("div","paper-rubric");
  block.dataset.cvSection = key;
  if (title) block.append(node("h3","paper-label",title));
  for (const row of lines) {
    const group = node("div","paper-row");
    for (const text of row) group.append(node("p","paper-line",text));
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
  const contact = [...data.contactAddress,...cv.personalInfo];
  const owner = key => cv.placements[key] === "side" ? side : main;
  if (contact.length) owner("kontakt").append(cvGroup(data.contactLabel,[contact],"kontakt"));
  for (const section of data.sections) owner(section.key).append(cvGroup(section.label,section.rows,section.key));
  page.append(railPaint,side,main);
}
