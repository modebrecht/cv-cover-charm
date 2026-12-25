import {styleField,styleFieldRuns} from "./field-typography.mjs";
import {standaloneClassicCv,standaloneSidebarMasonry,standaloneSidebarFree} from "./template-support.mjs";
import {paintChrome,paintDiagonalArt,paintGalleryArt} from "./authored-letter.mjs";

import {citrusDateRailMm,citrusLanguageRailMm} from "./citrus-cv-rails.mjs";

const mm = value => `${value*100/210}cqw`;
const pt = value => mm(value*25.4/72);
const px = value => mm(value*25.4/96);
// Main's Modern main-column rows use 90% zoom (verlauf-pill-fix.css).
// Scale only row internals, not the paper, story columns or saved page margins.
const mainDensity = .9;
function node(tag,klass,text) {
  const el = document.createElement(tag);
  el.className = klass;
  if (text) el.textContent = text;
  return el;
}
// Explicit typography must win over template rules, including their
// !important declarations. Defaults retain the calibrated visual geometry.
function applyExplicitTypography(el,{font,sizePt,sizePx,color,bold,italic,underline,gapPx,topPx}={},fonts) {
  const set=(name,value)=>{if(value!==undefined)el.style.setProperty(name,value,"important");};
  if(font&&fonts?.[font])set("font-family",fonts[font]);
  if(Number.isFinite(sizePt))set("font-size",pt(sizePt));
  if(Number.isFinite(sizePx))set("font-size",px(sizePx));
  if(color)set("color",color),set("opacity","1");
  if(bold!==undefined)set("font-weight",bold?"700":"400");
  if(italic!==undefined)set("font-style",italic?"italic":"normal");
  if(underline!==undefined)set("text-decoration",underline?"underline":"none");
  if(Number.isFinite(gapPx))set("margin-bottom",px(gapPx));
  if(Number.isFinite(topPx))set("margin-top",px(Math.max(0,Math.min(100,topPx))));
}
function applyCitrusRail(group,rail) {
  group.style.gridTemplateColumns=`${mm(rail.label)} minmax(0,1fr)`;
  group.style.columnGap=mm(rail.gap);
}
// Use a shared, growable label track for personal detail rows, not for
// the street/phone lines. Keep the existing one-field stock composition
// because a single value has no other value to align with.
function alignSharedPersonal(container,cv,sidebar=false){
  if(!cv.sharedPersonalTrack&&!cv.explicitPersonalInlineTrack)return;
  const parts=cv.personalInfoParts??[];
  const rows=parts.map(info=>({info,row:[...container.querySelectorAll(".paper-line")].find(el=>el.dataset.dossierFieldId===info.id||el.querySelector('[data-dossier-field-id="'+info.id+'"]'))})).filter(r=>r.row);
  if(!rows.length)return;
  const width=sidebar?cv.geometry?.sideText?.widthMm:undefined;
  const context=document.createElement("canvas").getContext("2d");
  if(context)context.font=String(cv.sideBody??10.44)+"pt "+(cv.font??"Arial");
  const measure=text=>context?context.measureText(text).width*25.4/96:text.length*1.85;
  const required=Math.max(...parts.map(r=>measure(r.prefix.trim())))+Math.max(...parts.flatMap(r=>r.value.split(/\s+/).map(measure)))+2.7;
  // A narrow rail cannot fit a readable label and date side by side. Keep
  // a common indent on the value line instead of breaking words into
  // meaningless fragments. The source and physical rail stay unchanged.
  const stacked=cv.sharedPersonalTrack&&Number.isFinite(width)&&width+.1<required;
  const grid=node("div","cv-shared-personal-grid");grid.dataset.cvSharedPersonalGrid="";
  Object.assign(grid.style,{display:"grid",gridTemplateColumns:stacked?"minmax(0,1fr)":"fit-content(55%) minmax(0,1fr)",columnGap:stacked?"0":mm(2.5),minWidth:"0"});
  if(cv.sharedPersonalTrack)rows[0].row.before(grid);
  for(const {info,row} of rows){
    const label=node("span","",info.prefix),value=node("span","",info.value);
    label.dataset.cvSharedPersonalLabel="";value.dataset.cvSharedPersonalValue="";
    styleField(value,info.id,cv.fieldStyles);delete value.dataset.dossierFieldId;
    Object.assign(label.style,{minWidth:0,overflowWrap:"anywhere"});
    Object.assign(value.style,{minWidth:0,overflowWrap:"anywhere"});
    row.replaceChildren(label,value);row.dataset.dossierFieldId=info.id;row.dataset.cvPersonalTrackRow=info.id;
    row.dataset.cvPersonalTrackMode=stacked?"stacked":cv.sharedPersonalTrack?"shared":"inline";
    if(cv.sharedPersonalTrack){
      row.dataset.cvSharedPersonalRow=info.id;
      Object.assign(row.style,{display:"grid",gridTemplateColumns:"subgrid",gridColumn:"1 / -1",minWidth:"0",alignItems:"start"});
      if(stacked)value.style.paddingLeft=mm(2.5);
      grid.append(row);
    }
  }
}
function cvGroup(title,lines,key,dated,cv,sidebar=false,sideBySide=false,fieldIds=[],sidebarHalf=false) {
  const gallery=["gallery","edge","colorful"].includes(cv.template);
  const legacy=cv.variant&&cv.variant!=="classic";
  const density=cv.mainDensity??(cv.template==="edelDark" || legacy&&["studio3","diagonal"].includes(cv.template) ? 1 : legacy&&["forestFlow","monoLuxe","horizon","violetPulse","brief","glow"].includes(cv.template) ? .995 : gallery || cv.template==="blockig" || ["verlauf2","verlauf3"].includes(cv.template) ? .995 : mainDensity);
  const block = node("div","paper-rubric");
  block.dataset.cvSection = key;
  if (title) {
    const heading=node("h3","paper-label",title);
    if(cv.explicitHeadingRule!=null)heading.dataset.cvExplicitHeading="true";
    const d=sidebar ? 1 : density;
    const custom=cv.sectionTitle;
    const style=cv.headingStyle;
    const citrus=cv.template==="citrus"&&!cv.portableCard;
    Object.assign(heading.style,{
      fontSize:Number.isFinite(custom.sizePx)
        ? px(Math.max(10,Math.min(32,custom.sizePx))*d)
        : sidebar ? pt(cv.sideHeadingPt) : gallery ? px(14*.995*cv.headingScale) : pt((style.uppercase?10.2:11.4)*(cv.template==="prism" ? 1.15 : 1.2)*cv.headingScale*d),
      fontWeight:custom.bold===undefined ? style.weight : custom.bold ? 700 : 400,
      fontStyle:custom.italic ? "italic" : "normal",
      textDecoration:custom.underline ? "underline" : "none",
      lineHeight:citrus && !Number.isFinite(custom.sizePx) ? mm(3.56*cv.headingScale) : style.lineHeight,letterSpacing:`${cv.template==="edge" ? .08 : gallery ? .035 : cv.template==="violetPulse" ? .055 : ["orbit","ribbon","cove","prism"].includes(cv.template) ? .045 : style.trackingEm}em`,
      color:custom.color ?? ((cv.template==="prism" || gallery) ? cv.palette.ink : ""),textTransform:style.uppercase && cv.template!=="gallery" ? "uppercase" : "none",
      marginTop:mm(cv.sectionGap == null && citrus ? .73 : (cv.sectionGap ?? (gallery ? 1.2 : 1.4))*d),
      marginBottom:Number.isFinite(custom.gapPx)
        ? px(Math.max(0,Math.min(100,custom.gapPx))*d) : mm(citrus ? .27 : (gallery ? .5 : .6)*d),
    });
    if(cv.portableOriginalTemplate==="ribbon"&&!Number.isFinite(custom.sizePx))heading.style.fontSize=pt((sidebar?cv.sideHeadingPt:(style.uppercase?10.2:11.4)*1.2*cv.headingScale*d)*.92);
    if(cv.portableOriginalTemplate==="gallery"&&!Number.isFinite(custom.sizePx))Object.assign(heading.style,{fontSize:px((sidebar?14.4:16.6)*.995*cv.headingScale),textTransform:"none",letterSpacing:".035em",marginBottom:mm(.5)});
    if(cv.portableOriginalTemplate==="forestFlow"&&sidebar&&!Number.isFinite(custom.sizePx))heading.style.fontSize=pt(cv.sideHeadingPt*1.055);
    if(cv.sideHobbyGapMm&&sidebar&&key==="hobbys")heading.style.marginBottom=mm(.6+cv.sideHobbyGapMm);
    if (["studio3","studio2"].includes(cv.template)) Object.assign(heading.style,{
      ...(Number.isFinite(custom.sizePx) ? {} : {fontSize:pt(10.5*cv.headingScale)}),
      color:custom.color ?? (cv.template==="studio2" ? "#202a3b" : "#1f625c"),fontWeight:custom.bold===undefined ? 760 : custom.bold ? 700 : 400,
      letterSpacing:".065em",lineHeight:1.07,paddingLeft:"0",
      marginTop:mm(cv.sectionGap ?? (cv.template==="studio2" ? 1.86 : 1.3)),
    });
    if (cv.template==="edelDark") Object.assign(heading.style,{fontSize:Number.isFinite(custom.sizePx)?heading.style.fontSize:px(14*cv.headingScale),color:custom.color??cv.palette.accent,letterSpacing:".055em",marginTop:mm(cv.sectionGap??1.2),marginBottom:mm(.5)});
    if (cv.template==="modern" && cv.layout==="classic") Object.assign(heading.style,{fontSize:Number.isFinite(custom.sizePx) ? heading.style.fontSize : px(14*.9*cv.headingScale),marginTop:mm((cv.sectionGap??1.2)*.9),marginBottom:mm(.44)});
    if (cv.template==="blockig") Object.assign(heading.style,{fontSize:Number.isFinite(custom.sizePx)?heading.style.fontSize:px(14*.995*cv.headingScale),letterSpacing:".12em",marginTop:mm((cv.sectionGap ?? 1.25)*.995),color:custom.color ?? "#1f2937"});
    if (["sonne","studio"].includes(cv.template)) Object.assign(heading.style,{fontSize:Number.isFinite(custom.sizePx)?heading.style.fontSize:px(14*.9*cv.headingScale),letterSpacing:".12em",marginTop:mm((cv.sectionGap ?? 1.25)*.9),color:custom.color ?? (cv.template==="studio" ? cv.palette.accent : "#1f2937")});
    if (cv.template==="freundlich") Object.assign(heading.style,{fontSize:Number.isFinite(custom.sizePx) ? heading.style.fontSize : px(14*.9*cv.headingScale),marginTop:mm((cv.sectionGap ?? 1.2)*.9),marginBottom:mm(.44),letterSpacing:"0",color:custom.color ?? "#1f2937"});
    if (["klassisch","edel","welle","pastell"].includes(cv.template)) Object.assign(heading.style,{fontSize:Number.isFinite(custom.sizePx) ? heading.style.fontSize : px(14*.9*cv.headingScale),marginTop:mm((cv.sectionGap ?? 1.2)*.9),marginBottom:mm(.44),letterSpacing:".04em"});
    if (cv.template==="monoLuxe") Object.assign(heading.style,{
      ...(Number.isFinite(custom.sizePx) ? {} : {fontSize:px(14*cv.headingScale)}),
      color:custom.color ?? cv.palette.ink,fontFamily:'Georgia,"Times New Roman",serif',
      letterSpacing:"0",lineHeight:1.075,
    });
    if (cv.verlaufInk) Object.assign(heading.style,{
      letterSpacing:".08em",fontSize:Number.isFinite(custom.sizePx) ? heading.style.fontSize : px(14*.9*cv.headingScale),padding:mm(1.08)+" "+mm(3.06),
      borderRadius:mm(3.6)+" 0 0 "+mm(3.6),width:mm(94.5),boxSizing:"border-box",
      backgroundImage:`linear-gradient(90deg,#${cv.verlaufInk.rubricStart},#${cv.verlaufInk.rubricMid} 62%,#${cv.verlaufInk.rubricPaper})`,
    });
    if (["verlauf2","verlauf3"].includes(cv.template)) Object.assign(heading.style,{padding:"0 "+mm(2.4),borderRadius:mm(9),backgroundColor:"rgba(31,41,55,.09)",letterSpacing:".12em",fontSize:Number.isFinite(custom.sizePx) ? heading.style.fontSize : px(14*.9*cv.headingScale)});
    if (cv.neonInk) Object.assign(heading.style,{
      color:custom.color ?? "#364152",textTransform:"uppercase",letterSpacing:".12em",
      ...(Number.isFinite(custom.sizePx) ? {} : {fontSize:px(14*.9*cv.headingScale)}),
    });
    if (cv.template==="terracotta") Object.assign(heading.style,{
      ...(Number.isFinite(custom.sizePx) ? {} : {fontSize:px(14*cv.headingScale)}),
      fontFamily:'"Helvetica Neue",Helvetica,Arial,ui-sans-serif,system-ui,sans-serif',
      fontWeight:custom.bold===undefined ? 780 : custom.bold ? 700 : 400,
      letterSpacing:".035em",textTransform:"none",color:custom.color ?? cv.forestRubricInk,
    });
    if (cv.template==="forestFlow") Object.assign(heading.style,{
      ...(Number.isFinite(custom.sizePx) ? {} : {fontSize:pt(10.33*cv.headingScale)}),
      color:custom.color ?? cv.forestRubricInk,fontWeight:custom.bold===undefined ? 800 : custom.bold ? 700 : 400,
      fontFamily:"Helvetica Neue, Helvetica, Arial, ui-sans-serif, system-ui, sans-serif",
      letterSpacing:".025em",textTransform:"none",paddingLeft:"0",
    });
    if(legacy&&["diagonal","horizon","violetPulse","brief","glow"].includes(cv.template)&&!Number.isFinite(custom.sizePx)){
      // The Main 100% / 99.5% templates use this rubric font, independently
      // of their larger body text. The user override still wins.
      heading.style.fontSize=pt(10.5*cv.headingScale*(cv.template==="diagonal"?1:.995));heading.style.lineHeight=cv.template==="brief"?"1.12":"1.07";
    }
    if(cv.sectionGap!=null)heading.style.marginTop=mm(cv.sectionGap);
    applyExplicitTypography(heading,{sizePx:custom.sizePx,color:custom.color??(cv.documentColors?.heading||cv.explicitPaper?cv.palette.accent:undefined),bold:custom.bold,italic:custom.italic,underline:custom.underline,gapPx:custom.gapPx},cv.fonts);
    if ((standaloneClassicCv(cv.template,cv.layout) || cv.explicitHeadingRule!=null) && (cv.headingRule==="full"||cv.explicitHeadingRule==="short")) {
      const headingRow=node("div","citrus-cv-rubric-row");
      headingRow.dataset.cvRubricRow="";
      if(cv.explicitHeadingRule!=null)headingRow.dataset.cvExplicitRule="";
      heading.dataset.cvSectionTitle="";
      const rule=node("span","citrus-cv-rubric-rule");
      rule.dataset.cvAccent="section";
      rule.setAttribute("aria-hidden","true");
      rule.style.backgroundColor=custom.color ?? (["freundlich","sonne"].includes(cv.template) ? "#1f2937" : cv.neonInk ? "#a995c4" : ["forestFlow","terracotta"].includes(cv.template) ? cv.forestRubricInk : cv.palette.accent);
      // The wrapper owns the existing vertical rhythm; the rule must not
      // reserve extra page height or split away from the heading.
      headingRow.style.marginTop=heading.style.marginTop;
      headingRow.style.marginBottom=heading.style.marginBottom;
      heading.style.marginTop="0";
      heading.style.removeProperty("margin-bottom");heading.style.marginBottom="0";
      headingRow.append(heading,rule);
      block.append(headingRow);
    } else block.append(heading);
  }
  for (const [i,row] of lines.entries()) {
    const group = node("div","paper-row");
    group.dataset.cvRowIndex=String(i);
    const fields=dated?.[i];
    const family=cv.familyLayouts[key];
    if(sidebar&&sidebarHalf&&fields&&["schule","erfahrung"].includes(key)){
      group.style.marginBottom=mm(cv.sideCompact?1.7:2.2);
      for(const [role,value,top,lh] of [["date",fields.date,0,1.25],["title",fields.title,.25,1.28],["place",fields.place,.2,1.28],["description",fields.description,.35,1.3]]){
        if(!value)continue;
        const line=node("p","paper-line",value);line.dataset.cvEntry=role;
        Object.assign(line.style,{fontSize:pt(role==="title"?cv.sideBody:cv.sideSmall),fontWeight:role==="title"?"700":"400",
          color:role==="date"||role==="place"?cv.railColors.muted:cv.railColors.ink,lineHeight:lh,marginTop:mm(top)});
        group.append(line);
      }
    } else if(!sidebar&&sidebarHalf&&key==="sprachen"){
      const language=cv.languages?.[i];
      group.classList.add("citrus-cv-language");
      Object.assign(group.style,{gridTemplateColumns:mm(18)+" minmax(0,1fr)",columnGap:mm(4.5),marginBottom:mm(1.35)});
      const label=node("p","paper-line",language?.name),level=node("p","paper-line",language?.level);
      Object.assign(label.style,{fontSize:pt(10.2*1.2*mainDensity*cv.bodyScale),fontWeight:"650",lineHeight:1.3});
      Object.assign(level.style,{fontSize:pt(9.8*1.2*mainDensity*cv.bodyScale),color:cv.palette.muted,lineHeight:1.3});level.dataset.cvQuiet="true";
      group.append(label,level);
    } else if(!sidebar&&sidebarHalf&&["hobbys","staerken"].includes(key)){
      group.classList.add("cv-authored-bullet");
      Object.assign(group.style,{columnGap:mm(2.6*mainDensity),marginBottom:mm(1.35*mainDensity),lineHeight:1.35,fontSize:pt(9.9*1.2*mainDensity*cv.bodyScale)});
      const bullet=node("span","","•");bullet.setAttribute("aria-hidden","true");bullet.style.color=cv.palette.accent;group.append(bullet,node("p","paper-line",row[0]));
    } else if (fields && family && !fields.date) {
      // The Familie preset keeps the relation and its value together,
      // without inserting an empty date rail when the relation is blank.
      group.classList.add("cv-authored-family");
      Object.assign(group.style,{
        gridTemplateColumns:family.aligned ? `${mm(20*density)} minmax(0,1fr)` : "max-content minmax(0,1fr)",
        columnGap:mm(family.columnGapMm*density),fontSize:pt(cv.portableStudio?11.3*cv.bodyScale/.91:9.9*1.2*cv.bodyScale*density),
        lineHeight:1.35,marginBottom:mm(cv.template==="citrus" ? .315 :
          cv.template==="aurora" && cv.sectionGap==null ? .05 : .8*density),
      });
      if(fields.title||family.rowGapMm!==2)group.style.marginBottom=mm(family.rowGapMm*density);
      if (fields.title) {
        const label=node("p","paper-line",fields.title+(family.showColons && fields.place ? ":" : ""));
        label.style.fontWeight="700";
        group.append(label);
      }
      if (fields.place) {
        const name=node("p","paper-line",fields.place);
        if (!fields.title) name.style.gridColumn="1 / -1";
        group.append(name);
      }
      if (fields.description) {
        const note=node("p","paper-line",fields.description);note.dataset.cvQuiet="true";
        Object.assign(note.style,{gridColumn:"1 / -1",color:cv.palette.muted,
          marginTop:mm(.3*density),fontSize:pt(cv.portableStudio?9.36*cv.bodyScale/.91:9.4*1.2*cv.bodyScale*density),lineHeight:1.19});
        group.append(note);
      }
    } else if (fields) {
      group.classList.add("cv-authored-dated");
      if(cv.mainDensity!=null&&!standaloneClassicCv(cv.template,cv.layout)){applyCitrusRail(group,{label:23*density,gap:4*density});group.style.marginBottom=mm(.8*density);}
      if (standaloneClassicCv(cv.template,cv.layout)) applyCitrusRail(group,["edelDark","blockig","diagonal","studio3","studio2","forestFlow","glow","verlauf2","verlauf3"].includes(cv.template) ? {label:27,gap:5} : citrusDateRailMm);
      const body=node("div","cv-authored-entry-body");
      const date=node("p","paper-line",fields.date);
      date.dataset.cvEntry="date";
      Object.assign(date.style,{fontSize:pt(9.3*1.2*cv.bodyScale*density),color:cv.palette.muted});
      for (const [role,size] of [["title",11.4],["place",9.7],["description",9.9]]) {
        if (!fields[role]) continue;
        const field=node("p","paper-line",fields[role]);
        field.dataset.cvEntry=role;
        field.style.fontSize=pt(size*1.2*cv.bodyScale*density);
        if (role==="place") field.style.color=cv.palette.muted;
        body.append(field);
      }
      if(cv.mainDensity!=null&&!standaloneClassicCv(cv.template,cv.layout)){date.style.paddingTop=mm(.45*density);for(const e of body.children){if(e.dataset.cvEntry==="place")e.style.marginTop=mm(.35*density);if(e.dataset.cvEntry==="description")e.style.marginTop=mm(.75*density);}}
      group.append(date,body);
    } else if (standaloneClassicCv(cv.template,cv.layout) && key==="sprachen") {
      group.classList.add("citrus-cv-language");
      applyCitrusRail(group,["edelDark","blockig","diagonal","studio3","studio2","forestFlow","glow","verlauf2","verlauf3"].includes(cv.template) ? {label:27,gap:5} : citrusLanguageRailMm);
      const language=cv.languages?.[i];
      const level=node("p","paper-line",language?.level);level.dataset.cvQuiet="true";group.append(node("p","paper-line",language?.name),level);
    } else if (standaloneClassicCv(cv.template,cv.layout) && ["staerken","hobbys"].includes(key)) {
      group.classList.add("cv-authored-bullet","citrus-cv-bullet");
      const bullet=node("span","","•");
      bullet.setAttribute("aria-hidden","true");
      bullet.style.color=cv.palette.accent;
      group.append(bullet,node("p","paper-line",row[0]));
    } else if (!sidebar && key==="referenzen") {
      for (const [index,text] of row.entries()) {
        const field=node("p","paper-line",text);
        Object.assign(field.style,{fontSize:pt((index===0?10.8:9.7)*1.2*cv.bodyScale*density),
          fontWeight:index===0?"700":"400",lineHeight:index===0?1.13:index===1?1.19:1.23,
          marginTop:mm((index===0?0:index===1?.3:.35)*density)});
        if(index===1){field.style.color=cv.palette.muted;field.dataset.cvQuiet="true";}
        group.append(field);
      }
      group.style.marginBottom=mm(2.1*density);
    } else if (sidebar && ["hobbys","staerken"].includes(key)) {
      group.style.marginBottom=mm(.8);
      if (key==="staerken") {
        group.classList.add("cv-authored-bullet");
        const bullet=node("span","","•");
        bullet.setAttribute("aria-hidden","true");
        bullet.style.color=cv.railColors.accent;
        group.append(bullet);
      }
      for (const text of row) {
        const line=node("p","paper-line",text);
        Object.assign(line.style,{fontSize:pt(cv.sideBody-.2),lineHeight:key==="staerken"?1.34:1.23});
        group.append(line);
      }
    } else if (sidebar && key==="sprachen" && cv.languages?.[i]) {
      const language=cv.languages[i];
      group.style.marginBottom=mm(.8);
      group.style.lineHeight="1.32";
      if (language.name) {
        const field=node("p","paper-line",language.name);
        Object.assign(field.style,{fontSize:pt(cv.sideBody+.1),fontWeight:"700",lineHeight:1.13});
        group.append(field);
      }
      if (language.level) {
        const field=node("p","paper-line",language.level);field.dataset.cvQuiet="true";
        Object.assign(field.style,{fontSize:pt(cv.sideSmall),color:cv.railColors.muted,marginTop:mm(.2),lineHeight:1.19});
        group.append(field);
      }
    } else {
      if(sidebar && key==="kontakt") group.style.marginBottom=mm(.8);
      for (const text of row) group.append(node("p","paper-line",text));
    }
    if(cv.portableCard)group.style.marginBottom=mm(2.9*(sidebar?1:density));
    const ids=fieldIds[i]??[];
    // Only actual text-bearing fields, not separators, bullets or decorative nodes.
    const textNodes=[...group.querySelectorAll(".paper-line")].filter(el=>el.textContent.trim());
    if(ids.length===textNodes.length)textNodes.forEach((el,j)=>{
      const id=ids[j],info=key==="kontakt"?cv.personalInfoParts?.find(row=>row.id===id):null;
      if(info&&cv.fieldStyles?.[id]){
        styleFieldRuns(el,[{text:info.prefix},{id,text:info.value}],cv.fieldStyles,"");
      }else styleField(el,id,cv.fieldStyles);
    });
    if(key==="referenzen" && !sidebar && sideBySide && lines.length>1) {
      let pair=block.querySelector(".cv-reference-pair:last-child");
      if(i%2===0||!pair){
        pair=node("div","paper-row cv-reference-pair");pair.dataset.cvReferenceGrid="";
        Object.assign(pair.style,{display:"grid",gridTemplateColumns:i===lines.length-1?"minmax(0,1fr)":"repeat(2,minmax(0,1fr))",columnGap:mm(6),rowGap:mm(2.1),alignItems:"start"});
        block.append(pair);
      }
      group.style.minWidth="0";group.classList.remove("paper-row");group.classList.add("cv-reference-card");pair.append(group);
    } else block.append(group);
  }
  if(key==="kontakt")alignSharedPersonal(block,cv,sidebar);
  styleField(block.querySelector(".paper-label"),"cv.section."+key+".heading",cv.fieldStyles);
  if(cv.documentColors?.ink||cv.documentColors?.muted||cv.explicitPaper){
    for(const field of block.querySelectorAll(".paper-line")){
      const role=field.dataset.cvEntry;
      const isMuted=role==="date"||role==="place"||field.dataset.cvQuiet==="true";
      const chosen=isMuted?(cv.documentColors.muted||cv.explicitPaper?cv.palette.muted:undefined):(cv.documentColors.ink||cv.explicitPaper?cv.palette.ink:undefined);
      if(chosen)field.style.setProperty("color",chosen,"important");
    }
  }
  if(cv.rubric?.horizontalOverride){
    const label=block.querySelector(".paper-label");if(label)(label.closest("[data-cv-rubric-row]")??label).style.marginLeft=mm(cv.rubric.horizontalMm);
  }
  if(cv.rubric?.contentIndentOverride)for(const row of block.querySelectorAll(":scope>.paper-row"))row.style.marginLeft=mm(cv.rubric.contentIndentMm);
  return block;
}
function photoElement(photo) {
  if (!/^data:image\/(?:png|jpe?g|webp);base64,[a-z0-9+/]+=*$/i.test(photo.src ?? "")) return null;
  const frame = node("div","cv-authored-photo");
  if(photo.frameExplicit)frame.dataset.explicitPhotoFrame="true";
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
  if(cv.layout)page.dataset.cvLayout=cv.layout;
  const density=cv.mainDensity??mainDensity;
  const groupCv=cv.portableStudio?{...cv,bodyScale:cv.bodyScale*.91,sideSmall:cv.sideSmall*.96}:cv.portableStudio2?{...cv,bodyScale:cv.bodyScale*.88,sideSmall:cv.sideSmall*.96}:cv.portableGeneric?{...cv,template:"modern",portableOriginalTemplate:cv.template}:cv;
  if(cv.portableCard){
    const {start,end,opacity,paper}=cv.portableCard;
    const ground=node("div","");ground.setAttribute("aria-hidden","true");
    Object.assign(ground.style,{position:"absolute",inset:"0",backgroundImage:`linear-gradient(160deg,${start},${end})`,opacity,pointerEvents:"none"});
    ground.dataset.cvPortableGround="";page.append(ground);
    const plane=node("div","");plane.setAttribute("aria-hidden","true");
    Object.assign(plane.style,{position:"absolute",inset:`${mm(46)} 0 0`,borderTopLeftRadius:mm(16),backgroundColor:paper,pointerEvents:"none",
      backgroundImage:`radial-gradient(circle at 94% 8%,rgba(251,113,133,${.16*opacity}),transparent ${mm(31)}),radial-gradient(circle at 9% 98%,rgba(251,191,36,${.13*opacity}),transparent ${mm(38)})`});
    plane.dataset.cvPortableReading="";page.append(plane);
  }
  page.dataset.cvSide = cv.geometry.side;
  page.dataset.cvContinuation = JSON.stringify(cv.continuationGeometry);
  // Keep the alternate chrome in inert markup until a PDF page actually needs it.
  const continuationChrome=document.createElement("template");
  continuationChrome.dataset.cvContinuationChrome="";
  if(cv.template==="monoLuxe")paintGalleryArt(continuationChrome.content,cv.chromePages[1].monoLuxeArt);
  if(cv.template==="gallery")paintGalleryArt(continuationChrome.content,cv.chromePages[1].galleryArt);
  if(cv.template==="forestFlow")paintGalleryArt(continuationChrome.content,cv.chromePages[1].forestArt);
  if(cv.portablePetrol)paintGalleryArt(continuationChrome.content,cv.chromePages[1].petrolChrome?.art);
  if(cv.portableStudio||cv.portableStudio2)paintGalleryArt(continuationChrome.content,cv.chromePages[1].studioArt);
  if(["neon","verlauf","blockig","studio"].includes(cv.template))paintGalleryArt(continuationChrome.content,cv.chromePages[1].neonCvArt??cv.chromePages[1].verlaufCvArt);
  const sidebarChrome=(target,model)=>{
    if(model.portableWarmHead){paintChrome(target,{...model,warmCvHead:undefined});paintGalleryArt(target,model.warmCvHead);if(target.lastElementChild)target.lastElementChild.style.zIndex="2";}
    else paintChrome(target,model);
  };
  sidebarChrome(continuationChrome.content,cv.chromePages[1]);
  page.append(continuationChrome);
  if(cv.template==="monoLuxe")paintGalleryArt(page,cv.chromePages[0].monoLuxeArt);
  if(cv.template==="gallery")paintGalleryArt(page,cv.chromePages[0].galleryArt);
  if(cv.template==="forestFlow")paintGalleryArt(page,cv.chromePages[0].forestArt);
  if(cv.portablePetrol)paintGalleryArt(page,cv.chromePages[0].petrolChrome?.art);
  if(cv.portableStudio||cv.portableStudio2)paintGalleryArt(page,cv.chromePages[0].studioArt);
  if(["neon","verlauf","blockig","studio"].includes(cv.template))paintGalleryArt(page,cv.chromePages[0].neonCvArt??cv.chromePages[0].verlaufCvArt);
  sidebarChrome(page,cv.chromePages[0]);
  page.style.backgroundColor = cv.palette.paper;
  page.style.color = cv.palette.ink;
  page.style.fontFamily = cv.font;
  const {rail,sideText,mainText} = cv.geometry;
  const railPaint = node("div","cv-authored-rail");
  railPaint.setAttribute("aria-hidden","true");
  Object.assign(railPaint.style,{
    left:mm(rail.leftMm),top:mm(rail.topMm),width:mm(rail.widthMm),bottom:mm(rail.bottomMm),
    backgroundColor:cv.portableRailPaint??(cv.fullRail ? cv.railColors.bg : cv.palette.accent),
    opacity:cv.fullRail || cv.portableRailPaint ? 1 : cv.tint,
  });
  const side = node("div","cv-authored-story");
  const main = node("div","cv-authored-story");
  side.dataset.cvStory = "side";
  main.dataset.cvStory = "main";
  for (const [story,box] of [[side,sideText],[main,mainText]]) {
    Object.assign(story.style,{marginLeft:mm(box.leftMm),width:mm(box.widthMm),paddingTop:mm(box.topMm),
      paddingBottom:mm(story === side ? rail.padding.bottom : mainText.bottom),textAlign:cv.alignment});
    story.style.setProperty("--cv-heading",story === side ? cv.railColors.accent : cv.palette.accent);
    story.style.setProperty("--cv-heading-size",pt((story === side ? 11 : 13)*cv.headingScale));
  }
  Object.assign(side.style,{fontSize:pt(cv.sideBody),lineHeight:cv.sideLine,color:cv.railColors.ink});
  Object.assign(main.style,{fontSize:pt(11.4*cv.bodyScale),lineHeight:1.35});
  const customPersonal=cv.personFree||cv.personFlow;let personGroup=null;
  const photo = photoElement(cv.photo);
  if(customPersonal&&photo&&cv.photo.position!=="free"){/* moved into the personal overlay below */}
  else if (photo && cv.photo.position === "sidebar") {
    photo.style.marginBottom = mm(cv.photo.sideGap);
    side.append(photo);
  } else if (photo && cv.photo.position === "main") {
    Object.assign(photo.style,{float:cv.geometry.side === "left" ? "right" : "left",margin:mm(2)});
    main.append(photo);
  } else if (photo) {
    Object.assign(photo.style,{position:"absolute",left:mm(cv.photo.x),top:mm(cv.photo.y),zIndex:6});photo.dataset.cvPhotoFree="true";photo.dataset.cvPhotoPage=String(cv.photo.page??1);
    page.append(photo);
  }
  let identity=main;
  if(cv.portableStudio&&!customPersonal){identity=node("header","");Object.assign(identity.style,{display:"flow-root",minHeight:mm(47),marginBottom:mm(4)});main.append(identity);}
  if(cv.portableStudio2&&!customPersonal){identity=node("header","");Object.assign(identity.style,{display:"flow-root",minHeight:mm(33),marginBottom:mm(2)});main.append(identity);}
  if(cv.portableCardIdentity&&!customPersonal){identity=node("header","");Object.assign(identity.style,{display:"flow-root",marginBottom:0});main.append(identity);}
  if(cv.portablePetrol&&!customPersonal){
    identity=node("header","");const {base,rail,middle}=cv.portablePetrol;
    const tint=(hex,f)=>"#"+hex.slice(1).match(/../g).map(c=>Math.round(parseInt(c,16)*f+255*(1-f)).toString(16).padStart(2,"0")).join("");
    Object.assign(identity.style,{display:"flow-root",position:"relative",marginBottom:mm(2),padding:[2,6,2,7].map(mm).join(" "),borderLeft:mm(2.2)+" solid "+rail,backgroundImage:"linear-gradient(100deg,"+tint(base,.1)+","+tint(middle,.07)+" 72%,transparent)",fontFamily:'"Helvetica Neue",Helvetica,Arial,ui-sans-serif,system-ui,sans-serif'});
    main.append(identity);
  }
  if (!customPersonal&&data.title && cv.docTitle.visible) {
    const title = node("h2","paper-title",data.title);
    Object.assign(title.style,{fontSize:px(cv.docTitle.sizePx*density*(cv.portableCard?1.22:cv.portableCardIdentity?1.16:1)),lineHeight:1.5,
      letterSpacing:cv.portableCard?".12em":".16em",textTransform:"uppercase",fontWeight:cv.docTitle.bold?"700":"400",
      fontStyle:cv.docTitle.italic?"italic":"normal",textDecoration:cv.docTitle.underline?"underline":"none",
      color:cv.docTitle.color ?? cv.palette.muted,marginBottom:cv.portableCard?mm(2.8*1.22*density):cv.portableCardIdentity?mm(2.8*1.16*density):px(cv.docTitle.gapPx*density)});
    if(!cv.explicitDocTitle?.color&&(cv.documentColors?.muted||cv.explicitPaper))title.style.setProperty("color",cv.palette.muted,"important");
    if(cv.portableStudio)Object.assign(title.style,{fontSize:pt(11.6),letterSpacing:".10em"});
    if(cv.portableStudio2)Object.assign(title.style,{fontSize:pt(9),letterSpacing:".10em"});
    if(cv.portablePetrol)Object.assign(title.style,{fontWeight:"800",letterSpacing:".14em",color:cv.portablePetrol.base});
    applyExplicitTypography(title,cv.explicitDocTitle,cv.fonts);
    styleField(title,"cv.documentTitle",cv.fieldStyles);identity.append(title);
  }
  if (!customPersonal&&data.name) {
    const name = node("p","paper-name",data.name);
    Object.assign(name.style,{fontSize:pt(cv.namePt*density),lineHeight:cv.typography?.nameLineHeight??1,letterSpacing:cv.typography?`${cv.typography.nameTrackingEm}em`:"-.025em",color:cv.portableNameInk??"",
      fontWeight:cv.nameStyle?.bold===undefined?String(cv.typography?.nameWeight??760):cv.nameStyle.bold?"700":"400",
      fontStyle:cv.nameStyle?.italic?"italic":"normal",
      textDecoration:cv.nameStyle?.underline?"underline":"none",marginBottom:mm(data.subtitle?0:(cv.portableCard||cv.portableCardIdentity?8:3.3)*density)});
    if(!cv.nameStyle?.color&&(cv.documentColors?.ink||cv.explicitPaper))name.style.setProperty("color",cv.palette.ink,"important");
    if(cv.portableStudio||cv.portableStudio2)Object.assign(name.style,{fontSize:pt(cv.namePt*.72)});
    if(cv.portablePetrol)Object.assign(name.style,{fontWeight:"820",letterSpacing:"-.03em",marginBottom:0});
    applyExplicitTypography(name,{...cv.nameStyle,sizePt:cv.nameStyle?.fontSizePt},cv.fonts);
    styleField(name,"cv.person.name",cv.fieldStyles);styleFieldRuns(name,data.nameFields??[],cv.fieldStyles);identity.append(name);
  }
  if (!customPersonal&&data.subtitle) identity.append(styleField(node("p","paper-line",data.subtitle),"cv.person.subtitle",cv.fieldStyles));
  const contact = [...cv.bodyContact,...cv.personalInfo];
  const owner = key => cv.placements[key] === "side" ? side : main;
  if (!customPersonal&&contact.length) owner("kontakt").append(cvGroup(data.contactLabel,[contact],"kontakt",undefined,groupCv,owner("kontakt")===side,false,[[...(cv.bodyContactIds??[]),...(cv.personalInfoIds??[])]]));
  if(customPersonal){
    const model=customPersonal,overlay=node("div","cv-authored-free-rubric cv-authored-story"),group=node("div","");
    if(cv.personFree){overlay.dataset.cvFreeSection="person";overlay.dataset.cvSectionLabel="Persönliche Angaben";
      overlay.dataset.cvFreePage=String(model.page);overlay.dataset.cvFreeRequested=JSON.stringify(model);}
    else group.dataset.cvPersonFlow="true";
    group.dataset.cvSection="person";group.dataset.cvSectionLabel="Persönliche Angaben";
    const row=node("div","paper-row");
    row.dataset.cvRowIndex="0";
    const stackedPortrait=!!cv.personFlow&&model.width==="half"&&(mainText.widthMm-5.4)/2<92;
    Object.assign(row.style,{display:"flex",flexDirection:stackedPortrait?"column":model.photoSide==="right"?"row-reverse":"row",gap:mm(stackedPortrait?3:cv.personFlow?7:4),alignItems:"flex-start",marginBottom:mm(3.2)});
    if(photo&&cv.photo.position!=="free"){
      Object.assign(photo.style,{width:mm(30),height:mm(30*cv.photo.ratio),flexShrink:"0",margin:0,...(stackedPortrait&&model.photoSide==="right"?{alignSelf:"flex-end"}:{})});
      row.append(photo);
    }
    const identity=node("div","");
    Object.assign(identity.style,{flex:"1",minWidth:0,textAlign:"left",...(stackedPortrait?{width:"100%"}:{})});
    if(data.title&&cv.docTitle.visible){
      const title=node("h2","paper-title",data.title);
      Object.assign(title.style,{fontSize:px(cv.docTitle.sizePx),lineHeight:1.5,letterSpacing:".16em",textTransform:"uppercase",
        color:cv.docTitle.color??cv.palette.muted,fontWeight:cv.docTitle.bold?"700":"400",marginBottom:px(cv.docTitle.gapPx)});
      applyExplicitTypography(title,cv.explicitDocTitle,cv.fonts);styleField(title,"cv.documentTitle",cv.fieldStyles);identity.append(title);
    }
    if(data.name){
      const name=node("p","paper-name",data.name);
      Object.assign(name.style,{fontSize:pt(cv.namePt),fontWeight:"750",color:cv.palette.ink,lineHeight:1.02,letterSpacing:"-.02em",overflowWrap:"anywhere",margin:0});
      applyExplicitTypography(name,{...cv.nameStyle,sizePt:cv.nameStyle?.fontSizePt},cv.fonts);
      styleField(name,"cv.person.name",cv.fieldStyles);styleFieldRuns(name,data.nameFields??[],cv.fieldStyles);identity.append(name);
    }
    if(data.subtitle){
      const subtitle=styleField(node("p","paper-line",data.subtitle),"cv.person.subtitle",cv.fieldStyles);
      Object.assign(subtitle.style,{fontSize:pt(11.2*1.2*cv.headingScale),fontWeight:"600",color:cv.palette.accent,marginTop:mm(1.15),lineHeight:1.25});identity.append(subtitle);
    }
    const contacts=node("div","");
    Object.assign(contacts.style,{marginTop:mm(2.5),fontSize:pt(9.7*1.2*cv.bodyScale),lineHeight:1.38,color:cv.palette.ink});
    if(model.personalInfoAligned)Object.assign(contacts.style,{display:"grid",gridTemplateColumns:stackedPortrait?"minmax(0,1fr) minmax(0,1fr)":"max-content minmax(0,1fr)",columnGap:mm(2.5)});
    const ids=[["cv.person.address","cv.person.place"],["cv.person.phone","cv.person.email"]];
    for(const [i,pair] of model.contactPairs.entries()){
      const vals=pair.map((v,k)=>({text:v?.trim(),id:ids[i][k]})).filter(v=>v.text);
      if(!vals.length)continue;
      const host=model.personalInfoAligned?contacts:node("div","");
      if(!model.personalInfoAligned)Object.assign(host.style,{display:"flex",flexWrap:"wrap",columnGap:mm(2.5)});
      for(const v of vals){
        const child=styleField(node("span","",v.text),v.id,cv.fieldStyles);
        Object.assign(child.style,{minWidth:0,overflowWrap:"anywhere"});
        if(model.personalInfoAligned&&vals.length===1)child.style.gridColumn="1 / -1";
        host.append(child);
      }
      if(host!==contacts)contacts.append(host);
    }
    for(const v of cv.personalInfoParts??[]){
      const detail=v.id==="cv.person.geburtsdatum"?{}:{fontSize:pt(9.2*1.2*cv.bodyScale),lineHeight:1.35,color:cv.palette.muted};
      if(model.personalInfoAligned){
        const label=node("span","",v.prefix.trim());label.dataset.cvPersonalLabel=v.id;Object.assign(label.style,detail);
        const value=styleField(node("span","",v.value),v.id,cv.fieldStyles);Object.assign(value.style,{...detail,minWidth:0,overflowWrap:"anywhere"});
        contacts.append(label,value);
      }else{const value=styleField(node("div","",v.prefix+v.value),v.id,cv.fieldStyles);Object.assign(value.style,detail);contacts.append(value);}
    }
    if(contacts.children.length)identity.append(contacts);
    row.append(identity);group.append(row);
    if(cv.personFree){overlay.append(group);Object.assign(overlay.style,{position:"absolute",left:mm(mainText.leftMm),top:mm(mainText.topMm),width:mm(mainText.widthMm),zIndex:8,fontSize:main.style.fontSize,lineHeight:main.style.lineHeight});page.append(overlay);}
    else personGroup=group;
  }
  const halves=new Map();let masonrySequence=0,personInserted=false;
  const appendPersonFlow=()=>{
    if(!personGroup||personInserted)return;personInserted=true;
    const v=cv.personFlow;
    if(v.width==="half"){
      const pair=node("div","cv-authored-half-row");pair.dataset.cvHalfRow="true";pair.style.columnGap=mm(5.4);
      if(v.page===2)pair.dataset.cvStartPage="2";personGroup.dataset.cvSectionWidth="half";personGroup.style.gridColumn="1";pair.append(personGroup);main.append(pair);halves.set(main,pair);
    }else{halves.delete(main);if(v.page===2)personGroup.dataset.cvStartPage="2";main.append(personGroup);}
  };
  for (const section of data.sections) {
    const story=section.free&&standaloneSidebarFree(cv.template??"modern",section.key)?main:owner(section.key);
    if(personGroup&&!personInserted&&story===main&&!section.free&&section.startPage>=cv.personFlow.page&&!(cv.personFlow.precedingKeys??[]).includes(section.key))appendPersonFlow();
    const group=cvGroup(section.label,section.rows,section.key,
      story===main||section.width==="half" ? section.datedRows : undefined,groupCv,story===side,section.width!=="half"&&section.sideBySide,section.fieldIds,section.width==="half");
    if(section.startPage===2)group.dataset.cvStartPage="2";
    if(section.free&&standaloneSidebarFree(cv.template??"modern",section.key)){
      halves.delete(story);
      const overlay=node("div","cv-authored-free-rubric cv-authored-story");
      overlay.dataset.cvFreeSection=section.key;overlay.dataset.cvSectionLabel=section.label;
      overlay.dataset.cvFreePage=String(section.startPage);
      overlay.dataset.cvFreeRequested=JSON.stringify({...section.free,width:section.width??"full"});
      delete group.dataset.cvStartPage;
      const heading=group.querySelector(".paper-label"),lineRow=heading?.closest("[data-cv-rubric-row]");
      if(heading)heading.dataset.cvExplicitHeading="true";if(lineRow)lineRow.dataset.cvExplicitRule="";
      if(section.width==="half")for(const row of group.querySelectorAll(".cv-authored-dated,.citrus-cv-language"))
        row.style.gridTemplateColumns=mm(20*density)+" minmax(0,1fr)";
      Object.assign(overlay.style,{position:"absolute",left:mm(mainText.leftMm),top:mm(mainText.topMm),width:mm(mainText.widthMm),zIndex:8,
        fontSize:main.style.fontSize,lineHeight:main.style.lineHeight,textAlign:main.style.textAlign});
      for(const key of ["--cv-heading","--cv-heading-size"])overlay.style.setProperty(key,main.style.getPropertyValue(key));
      overlay.append(group);page.append(overlay);continue;
    }
    if(section.width==="half"&&(section.packing!=="masonry"||standaloneSidebarMasonry(cv.template??"modern"))){
      const masonry=section.packing==="masonry";
      let pair=halves.get(story);
      if(!pair||!!pair.dataset.cvMasonry!==masonry||(!masonry&&pair.children.length===2)||Number(pair.dataset.cvStartPage??1)!==section.startPage){
        pair=node("div","cv-authored-half-row");pair.dataset.cvHalfRow="true";
        pair.style.columnGap=mm(story===side?2.2:5.4);
        if(masonry){
          pair.dataset.cvMasonry="true";
          for(const i of [1,2]){const lane=node("div","cv-authored-masonry-lane");lane.dataset.cvMasonryLane=String(i);pair.append(lane);}
        }
        if(section.startPage===2)pair.dataset.cvStartPage="2";story.append(pair);halves.set(story,pair);
      }
      delete group.dataset.cvStartPage;group.dataset.cvSectionWidth="half";
      if(!masonry)group.style.gridColumn=String(pair.children.length+1);
      if(story===main)for(const row of group.querySelectorAll(".cv-authored-dated,.citrus-cv-language"))row.style.gridTemplateColumns=mm(20*density)+" minmax(0,1fr)";
      // Main allows a one-glyph optical overhang into the empty side-lane gap.
      // Preserve readable language names/levels rather than break a nearly
      // fitting word into two lines; the adjoining lane still has 1.3 mm gap.
      if(story===side&&section.key==="sprachen")for(const line of group.querySelectorAll(".paper-line"))line.style.width=`calc(100% + ${mm(.9)})`;
      if(masonry){
        group.dataset.cvMasonryOrder=String(masonrySequence++);
        const lanes=[...pair.children],weight=lane=>lane.querySelectorAll(".paper-row").length+lane.children.length;
        (weight(lanes[0])<=weight(lanes[1])?lanes[0]:lanes[1]).append(group);
      }else pair.append(group);
    }else{halves.delete(story);story.append(group);}
  }
  if(personGroup&&!personInserted)appendPersonFlow();
  page.append(railPaint,side,main);
}

export function paintClassicCv(page,data,cv) {
  page.dataset.cvLayout="classic";
  if(cv.variant&&cv.variant!=="classic")page.dataset.cvVariant=cv.variant;
  const citrus=cv.template==="citrus";
  page.classList.add("paper-cv-authored",citrus ? "paper-citrus-cv" : "paper-brief-cv");
  const serioes=["modern","sonne","studio"].includes(cv.template) || cv.template==="pastell" || cv.template==="welle" || cv.template==="edel" || cv.template==="freundlich" || cv.template==="klassisch" || cv.template==="serioes" || cv.template==="human" || cv.template==="warm2" || cv.template==="ledger" || cv.template==="prism";
  if (["klassisch","freundlich","edel","welle","pastell","sonne","studio"].includes(cv.template)) {page.classList.add("paper-"+cv.template+"-cv");page.dataset.classicHeader=cv.chromePages[0].geometry.effectiveHeaderMode;}
  if (cv.template==="edelDark") {page.classList.add("paper-edel-dark-cv");page.style.setProperty("--edel-dark-muted",cv.palette.muted);page.dataset.classicHeader=cv.chromePages[0].geometry.effectiveHeaderMode;}
  if (cv.template==="blockig") {page.classList.add("paper-blockig-cv");page.dataset.classicHeader=cv.chromePages[0].geometry.effectiveHeaderMode;}
  if (cv.template==="violetPulse") {
    page.classList.add("paper-violet-cv");
    page.style.setProperty("--violet-cv-frame",cv.palette.accent);
    if (cv.chromePages[0].geometry.effectiveHeaderMode==="compact") page.dataset.violetCompact="";
    if (cv.sectionGap==null && cv.bodyScale===1 && cv.headingScale===1)
      page.classList.add("paper-violet-stock-rhythm");
  }
  if (["ribbon","cove"].includes(cv.template) && cv.sectionGap==null && cv.bodyScale===1 && cv.headingScale===1 &&
      !Number.isFinite(cv.sectionTitle.sizePx) && !Number.isFinite(cv.sectionTitle.gapPx)) {
    page.classList.add("paper-classic-stationery-rhythm");
    page.dataset.classicHeader=cv.chromePages[0].geometry.effectiveHeaderMode;
  }
  if (cv.template==="colorful") {
    page.classList.add("paper-petrol-cv");
    const mix=(hex,f)=>"#"+(/^#[\da-f]{6}$/i.test(hex ?? "") ? hex : "#111111").slice(1).match(/../g).map(c=>
      Math.round(parseInt(c,16)*f+255*(1-f)).toString(16).padStart(2,"0")).join("");
    const palette=cv.chromePages[0].petrolChrome;
    const primary=cv.colors.primary ?? palette?.primary ?? cv.colors.accent ?? cv.colors.ink ?? "#152d49";
    const secondary=cv.colors.secondary ?? palette?.secondary ?? cv.colors.accent ?? primary;
    const start=mix(primary,.10),mid=mix(cv.colors.tertiary ?? palette?.tertiary ?? cv.colors.accent ?? secondary,.07);
    page.style.setProperty("--petrol-cv-rail",secondary);
    page.style.setProperty("--petrol-cv-primary",primary);
    page.style.setProperty("--petrol-cv-card",`linear-gradient(100deg,${start},${mid} 72%,${mid}00)`);
  }
  if (["studio3","studio2"].includes(cv.template)) page.classList.add("paper-studio3-cv");
  if (cv.template==="aurora" && cv.sectionGap==null && cv.bodyScale===1 && cv.headingScale===1 &&
      !Number.isFinite(cv.sectionTitle.sizePx) && !Number.isFinite(cv.sectionTitle.gapPx)) {
    page.classList.add("paper-aurora-stock");
    page.dataset.classicHeader=cv.chromePages[0].geometry.effectiveHeaderMode;
  }
  if (["verlauf2","verlauf3"].includes(cv.template)) {
    page.classList.add("paper-"+cv.template+"-cv");
    page.dataset.classicHeader=cv.chromePages[0].geometry.effectiveHeaderMode;
  }
  if (cv.verlaufInk) {
    page.classList.add("paper-verlauf-cv");
    page.dataset.classicHeader=cv.chromePages[0].geometry.effectiveHeaderMode;
  }
  if (cv.neonInk) {
    page.classList.add("paper-neon-cv");
    page.dataset.classicHeader=cv.chromePages[0].geometry.effectiveHeaderMode;
    if (cv.sectionGap==null && cv.bodyScale===1 && cv.headingScale===1 &&
        !Number.isFinite(cv.sectionTitle.sizePx) && !Number.isFinite(cv.sectionTitle.gapPx))
      page.classList.add("paper-neon-stock");
  }
  if (cv.template==="terracotta") {
    page.classList.add("paper-kolumne-cv");
    page.dataset.classicHeader=cv.chromePages[0].geometry.effectiveHeaderMode;
    if (cv.sectionGap==null && cv.bodyScale===1 && cv.headingScale===1 &&
        !Number.isFinite(cv.sectionTitle.sizePx) && !Number.isFinite(cv.sectionTitle.gapPx))
      page.classList.add("paper-kolumne-stock");
  }
  if (cv.template==="glow") {
    page.classList.add("paper-glow-cv");
    page.dataset.classicHeader=cv.chromePages[0].geometry.effectiveHeaderMode;
    if (cv.sectionGap==null && cv.bodyScale===1 && cv.headingScale===1 &&
        !Number.isFinite(cv.sectionTitle.sizePx) && !Number.isFinite(cv.sectionTitle.gapPx))
      page.classList.add("paper-glow-stock");
  }
  if (cv.template==="monoLuxe") {
    page.classList.add("paper-mono-luxe-cv");
    page.dataset.classicHeader=cv.chromePages[0].geometry.effectiveHeaderMode;
    if (cv.sectionGap==null && cv.bodyScale===1 && cv.headingScale===1 &&
        !Number.isFinite(cv.sectionTitle.sizePx) && !Number.isFinite(cv.sectionTitle.gapPx))
      page.classList.add("paper-mono-luxe-stock");
  }
  if (cv.template==="forestFlow") {
    page.classList.add("paper-forest-cv");
    page.dataset.classicHeader=cv.chromePages[0].geometry.effectiveHeaderMode;
    if (cv.sectionGap==null && cv.bodyScale===1 && cv.headingScale===1) page.classList.add("paper-forest-stock");
  }
  if (cv.template==="studio2" && cv.sectionGap==null) page.classList.add("paper-studio2-stock");
  if (cv.template==="prism") page.classList.add("paper-prism-cv");
  if (["gallery","edge","colorful"].includes(cv.template)) page.classList.add("paper-gallery-cv");
  if (["ledger","prism"].includes(cv.template) && cv.sectionGap==null && cv.bodyScale===1 && cv.headingScale===1 &&
      !Number.isFinite(cv.sectionTitle.sizePx) && !Number.isFinite(cv.sectionTitle.gapPx)) {
    page.classList.add("paper-ledger-stock");
    page.dataset.classicHeader=cv.chromePages[0].geometry.effectiveHeaderMode;
  }
  if (cv.template==="sunrise") {
    page.classList.add("paper-sunrise-cv");
    if (cv.sectionGap==null && cv.bodyScale===1 && cv.headingScale===1 &&
        !Number.isFinite(cv.sectionTitle.sizePx) && !Number.isFinite(cv.sectionTitle.gapPx))
      page.classList.add("paper-sunrise-stock");
    page.dataset.classicHeader=cv.chromePages[0].geometry.effectiveHeaderMode;
    page.style.setProperty("--sunrise-cv-opacity",cv.sunriseOpacity);
    const artColors=cv.sunriseColors ?? cv.colors;
    page.style.setProperty("--sunrise-cv-primary",artColors.primary || "#ff7a59");
    page.style.setProperty("--sunrise-cv-secondary",artColors.secondary || artColors.accent || artColors.primary || "#ffb27a");
    page.style.setProperty("--sunrise-cv-accent",artColors.accent || artColors.secondary || artColors.primary || "#f4c76a");
  }
  if (cv.template==="diagonal") page.classList.add("paper-diagonal-cv");
  if (cv.template==="orbit") {
    page.classList.add("paper-orbit-cv");
    if (cv.sectionGap==null && cv.bodyScale===1 && cv.headingScale===1)
      page.classList.add("paper-orbit-stock-rhythm");
  }
  if (cv.template==="horizon") {
    page.classList.add("paper-horizon-cv");
    if (cv.sectionGap==null && cv.bodyScale===1 && cv.headingScale===1)
      page.classList.add("paper-horizon-stock-rhythm");
  }
  if (cv.template==="warm2") {
    page.classList.add("paper-warm2-cv");
    if (cv.sectionGap==null && cv.bodyScale===1 && cv.headingScale===1)
      page.classList.add("paper-warm2-stock-rhythm");
  }
  if (cv.template==="human") {
    page.classList.add("paper-human-cv");
    // Keep explicit typography and spacing controls in charge of custom layouts.
    if (cv.sectionGap==null && cv.bodyScale===1 && cv.headingScale===1 &&
        !Number.isFinite(cv.sectionTitle.sizePx) && !Number.isFinite(cv.sectionTitle.gapPx))
      page.classList.add("paper-human-stock-rhythm");
  }
  if (serioes) page.classList.add("paper-serioes-cv");
  if (citrus) {
    const art=node("div","citrus-cv-surface");
    art.setAttribute("aria-hidden","true");
    if(cv.explicitPaper){page.style.setProperty("--citrus-paper",cv.palette.paper);page.style.backgroundColor=cv.palette.paper;}
    page.style.setProperty("--citrus-rose-strength",String(.64*cv.motifOpacity));page.style.setProperty("--citrus-gold-strength",String(.52*cv.motifOpacity));
    page.append(art);
  } else page.style.backgroundColor=cv.edelOuterPaper ?? cv.palette.paper;
  page.dataset.cvContinuation=JSON.stringify(cv.continuationGeometry);
  function paintHumanPaper(target) {
    if (!cv.humanMotifs?.length) return;
    const layer=node("div","human-cv-paper");
    layer.setAttribute("aria-hidden","true");
    Object.assign(layer.style,{position:"absolute",inset:"0",overflow:"hidden",pointerEvents:"none"});
    for (const motif of cv.humanMotifs) {
      const mark=node("div","");
      Object.assign(mark.style,{position:"absolute",borderRadius:"50%",
        left:mm(motif.xMm),top:mm(motif.yMm),width:mm(motif.widthMm),height:mm(motif.heightMm),
        backgroundColor:motif.color,opacity:motif.opacity});
      layer.append(mark);
    }
    target.append(layer);
  }
  function paintHorizonPaper(target,frame) {
    if (!frame) return;
    const layer=node("div","horizon-cv-paper");
    layer.setAttribute("aria-hidden","true");
    Object.assign(layer.style,{left:mm(frame.left),right:mm(frame.right),top:mm(frame.top),
      bottom:mm(frame.bottom),backgroundColor:cv.palette.paper,opacity:frame.opacity});
    target.append(layer);
  }
  function paintSunrisePaper(target) {
    if (cv.template!=="sunrise") return;
    const layer=node("div","sunrise-cv-ground");
    layer.setAttribute("aria-hidden","true");
    for (const type of ["canopy","sun","edge"]) layer.append(node("div","sunrise-cv-"+type));
    target.append(layer);
  }
  const continuation=document.createElement("template");
  continuation.dataset.cvContinuationChrome="";
  paintDiagonalArt(continuation.content,cv.diagonalMotifs);
  paintHumanPaper(continuation.content);
  paintSunrisePaper(continuation.content);
  paintHorizonPaper(continuation.content,cv.horizonContinuationPaper);
  if (cv.chromePages[1].glowCvArt) {
    const ground=node("div","glow-cv-ground");
    paintGalleryArt(ground,cv.chromePages[1].glowCvArt);
    continuation.content.append(ground);
  }
  paintGalleryArt(continuation.content,cv.chromePages[1].verlaufCvArt);
  paintGalleryArt(continuation.content,cv.chromePages[1].kolumneCvArt ?? cv.chromePages[1].studioArt ?? cv.chromePages[1].forestArt ?? cv.chromePages[1].monoLuxeArt ?? cv.chromePages[1].galleryArt ?? cv.chromePages[1].edgeArt ?? cv.chromePages[1].petrolChrome?.art);
  paintChrome(continuation.content,cv.chromePages[1]);
  page.append(continuation);
  paintDiagonalArt(page,cv.diagonalMotifs);
  paintHumanPaper(page);
  paintSunrisePaper(page);
  paintHorizonPaper(page,cv.horizonPaper);
  if (cv.chromePages[0].glowCvArt) {
    const ground=node("div","glow-cv-ground");
    paintGalleryArt(ground,cv.chromePages[0].glowCvArt);
    page.append(ground);
  }
  paintGalleryArt(page,cv.chromePages[0].verlaufCvArt);
  paintGalleryArt(page,cv.chromePages[0].neonCvArt ?? cv.chromePages[0].kolumneCvArt ?? cv.chromePages[0].studioArt ?? cv.chromePages[0].forestArt ?? cv.chromePages[0].monoLuxeArt ?? cv.chromePages[0].galleryArt ?? cv.chromePages[0].edgeArt ?? cv.chromePages[0].petrolChrome?.art);
  paintChrome(page,cv.chromePages[0]);
  page.style.fontFamily=cv.font;
  page.style.color=cv.palette.ink;
  page.style.setProperty("--citrus-primary",cv.colors.primary);
  page.style.setProperty("--citrus-secondary",cv.colors.secondary);
  if (cv.softHead)
    page.style.setProperty("--citrus-soft-head",`linear-gradient(105deg,#${cv.softHead.start},#${cv.softHead.end})`);
  const story=node("div","cv-authored-story");
  story.dataset.cvStory="main";
  const box=cv.mainText;
  Object.assign(story.style,{marginLeft:mm(box.leftMm),width:mm(box.widthMm),paddingTop:mm(box.topMm+(cv.template==="diagonal" && cv.chromePages[0].geometry.effectiveHeaderMode==="compact" ? 1.1 : 0)),
    paddingBottom:mm(box.bottom),fontSize:pt(11.4*cv.bodyScale),lineHeight:1.35,textAlign:cv.alignment});
  story.style.setProperty("--cv-heading",cv.palette.accent);
  story.style.setProperty("--citrus-body-scale",cv.bodyScale);
  const customPersonal=!!(cv.personFree||cv.personFlow);
  const header=node("header",customPersonal?"":citrus?"citrus-cv-header":"brief-cv-header");
  header.style.gap=mm(customPersonal?7:cv.photo.gapMm);
  if(customPersonal)Object.assign(header.style,{display:"flex",alignItems:"flex-start",marginBottom:mm(3.2),textAlign:"left"});
  const stackedClassicPortrait=!!cv.personFlow&&cv.personFlow.width==="half"&&((cv.personFlow.page===2?cv.continuationGeometry.mainText.widthMm:box.widthMm)-6)/2<92;
  if(stackedClassicPortrait)Object.assign(header.style,{flexDirection:"column",gap:mm(3)});
  if (citrus && cv.tighterHeader&&!customPersonal) header.classList.add("citrus-cv-compact-contact");
  const photo=photoElement(customPersonal&&cv.photo.position!=="free"?{...cv.photo,width:30}:cv.photo);
  if (photo) {
    if(cv.photo.position==="free"){
      Object.assign(photo.style,{position:"absolute",left:mm(cv.photo.x),top:mm(cv.photo.y),zIndex:6});
      photo.dataset.cvPhotoFree="true";photo.dataset.cvPhotoPage=String(cv.photo.page??1);page.append(photo);
    }else{
      if (cv.photo.position==="right"){if(stackedClassicPortrait)photo.style.alignSelf="flex-end";else header.style.flexDirection="row-reverse";}
      header.append(photo);
    }
  }
  const identity=node("div",customPersonal?"":"citrus-cv-identity");
  if(customPersonal)Object.assign(identity.style,{flex:1,minWidth:0,...(stackedClassicPortrait?{width:"100%"}:{}),...(cv.template==="neon"?{position:"relative",top:mm(-1.2)}:{})});
  if (data.title && cv.titleVisible) {
    const title=node("h2","citrus-cv-label",data.title);
    Object.assign(title.style,citrus
      ? {fontSize:px(cv.titleSizePx*.9*1.22),marginBottom:mm(2.8*.9*1.22)}
      : {
        fontSize:px(cv.titleSizePx*(serioes ? .9 : .995)),marginBottom:px(cv.titleGapPx*(serioes ? .9 : .995)),
        color:cv.docTitleStyle.color ?? cv.palette.muted,opacity:cv.docTitleStyle.color ? 1 : .85,
        fontWeight:cv.docTitleStyle.bold===false ? "400" : "700",
        fontStyle:cv.docTitleStyle.italic ? "italic" : "normal",
        textDecoration:cv.docTitleStyle.underline ? "underline" : "none",letterSpacing:".16em",
      });
    if (cv.verlaufInk) Object.assign(title.style,{
      color:cv.docTitleStyle.color ?? cv.verlaufInk.title,fontSize:px(cv.titleSizePx*1.10),
      marginBottom:px(cv.titleGapPx*.81),letterSpacing:".12em",opacity:cv.docTitleStyle.color ? 1 : .94,
    });
    if (cv.neonInk) Object.assign(title.style,{
      color:cv.docTitleStyle.color ?? cv.neonInk,fontSize:px(cv.titleSizePx*1.10),
      marginBottom:px(cv.titleGapPx*.81),letterSpacing:".12em",opacity:cv.docTitleStyle.color ? 1 : .94,
    });
    if (cv.template==="terracotta") Object.assign(title.style,{
      fontFamily:'"Helvetica Neue",Helvetica,Arial,ui-sans-serif,system-ui,sans-serif',
      fontSize:px(cv.titleSizePx*.90),letterSpacing:".13em",marginBottom:px(cv.titleGapPx*.85),
    });
    if (["studio3","studio2"].includes(cv.template)) Object.assign(title.style,{fontSize:pt(9),lineHeight:1.5,letterSpacing:".115em",opacity:1});
    if (cv.template==="colorful") Object.assign(title.style,{
      color:cv.docTitleStyle.color ?? "var(--petrol-cv-primary)",opacity:1,
      fontWeight:cv.docTitleStyle.bold===undefined ? "800" : cv.docTitleStyle.bold ? "700" : "400",
      letterSpacing:".14em",
    });
    if(!cv.explicitDocTitle?.color&&(cv.documentColors?.muted||cv.explicitPaper))title.style.setProperty("color",cv.palette.muted,"important");
    if(customPersonal&&!["studio2","studio3","verlauf","neon","colorful"].includes(cv.template))Object.assign(title.style,{fontSize:px(cv.titleSizePx),lineHeight:1.5,letterSpacing:".16em",textTransform:"uppercase",margin:0,marginBottom:cv.template==="citrus"&&cv.explicitDocTitle?.gapPx===undefined?`calc(${px(cv.titleGapPx)} + 2mm)`:px(cv.titleGapPx),color:cv.docTitleStyle.color??cv.palette.muted,opacity:cv.docTitleStyle.color?1:.85,fontWeight:cv.docTitleStyle.bold===false?"400":"700"});
    applyExplicitTypography(title,cv.explicitDocTitle,cv.fonts);
    styleField(title,"cv.documentTitle",cv.fieldStyles);identity.append(title);
  }
  if (data.name) {
    const name=node("p",customPersonal?"":"citrus-cv-name",data.name);
    const namePt=!citrus && photo && !cv.nameStyle?.fontSizePt &&
      Array.from(data.name).length>27 ? Math.min(cv.template==="colorful" ? 18.5 : 19.5,cv.namePt) : cv.namePt;
    Object.assign(name.style,{fontSize:pt(namePt*((citrus || serioes) ? .9 : .995)),...(citrus ? {} : {color:cv.palette.ink,letterSpacing:"-.02em"}),
      fontWeight:cv.nameStyle?.bold===undefined?"750":cv.nameStyle.bold?"700":"400",
      fontStyle:cv.nameStyle?.italic?"italic":"normal",textDecoration:cv.nameStyle?.underline?"underline":"none"});
    if (cv.verlaufInk) Object.assign(name.style,{color:cv.verlaufInk.name,fontWeight:cv.nameStyle?.bold===undefined?"720":cv.nameStyle.bold?"700":"400",letterSpacing:"-.03em"});
    if (["studio3","studio2"].includes(cv.template)) Object.assign(name.style,{fontSize:pt(cv.nameStyle?.fontSizePt ?? 25),lineHeight:.98,letterSpacing:"-.025em"});
    if(!cv.nameStyle?.color&&(cv.documentColors?.ink||cv.explicitPaper))name.style.setProperty("color",cv.palette.ink,"important");
    if(customPersonal)Object.assign(name.style,{margin:0,fontSize:pt(["studio2","studio3"].includes(cv.template)?(cv.nameStyle?.fontSizePt??25):cv.namePt),lineHeight:["studio2","studio3"].includes(cv.template)?.98:1.02,letterSpacing:"-.02em",color:cv.palette.ink,overflowWrap:"anywhere"});
    applyExplicitTypography(name,{...cv.nameStyle,sizePt:cv.nameStyle?.fontSizePt},cv.fonts);
    styleField(name,"cv.person.name",cv.fieldStyles);styleFieldRuns(name,data.nameFields??[],cv.fieldStyles);identity.append(name);
  }
  if (data.subtitle) {
    const subtitle=node("p",customPersonal?"":"citrus-cv-subtitle",data.subtitle);
    if (!citrus) Object.assign(subtitle.style,{color:cv.verlaufInk?.subtitle ?? cv.palette.accent,fontSize:pt(11.2*1.2*mainDensity),lineHeight:1.25});
    if(customPersonal)Object.assign(subtitle.style,{margin:0,marginTop:mm(1.15),fontSize:pt(11.2*1.2*cv.headingScale),fontWeight:600,lineHeight:1.25,color:cv.palette.accent});
    styleField(subtitle,"cv.person.subtitle",cv.fieldStyles);identity.append(subtitle);
  }
  if(customPersonal&&cv.contactVisible&&(cv.bodyContact.length||cv.personalInfo.length)){
    const contacts=node("div","");
    Object.assign(contacts.style,{marginTop:mm(2.5),fontSize:pt(9.7*1.2*cv.bodyScale),lineHeight:1.38,color:cv.palette.ink});
    if(cv.personalInfoAligned)Object.assign(contacts.style,{display:"grid",gridTemplateColumns:stackedClassicPortrait?"minmax(0,1fr) minmax(0,1fr)":["serioes","human","terracotta","studio"].includes(cv.template)&&cv.briefPersonalRows.length===1?"minmax(30.5mm,max-content) minmax(0,1fr)":"max-content minmax(0,1fr)",columnGap:mm(2.5)});
    for(const [i,pair] of cv.briefContactRows.entries()){
      const ids=cv.contactPairIds?.[i]??[],vals=pair.map((text,k)=>({text:text.trim(),id:ids[k]})).filter(v=>v.text);
      const host=cv.personalInfoAligned?contacts:node("div","");
      if(!cv.personalInfoAligned)Object.assign(host.style,{display:"flex",flexWrap:"wrap",columnGap:mm(2.5)});
      for(const v of vals){const child=styleField(node("span","",v.text),v.id,cv.fieldStyles);Object.assign(child.style,{minWidth:0,overflowWrap:"anywhere"});if(cv.personalInfoAligned&&vals.length===1)child.style.gridColumn="1 / -1";host.append(child);}
      if(host!==contacts)contacts.append(host);
    }
    for(const v of cv.personalInfoParts??[]){
      const detail=v.id==="cv.person.geburtsdatum"?{}:{fontSize:pt(9.2*1.2*cv.bodyScale),lineHeight:1.35,color:cv.palette.muted};
      if(cv.personalInfoAligned){const label=node("span","",v.prefix.trim());label.dataset.cvPersonalLabel=v.id;Object.assign(label.style,detail);const value=styleField(node("span","",v.value),v.id,cv.fieldStyles);Object.assign(value.style,{...detail,minWidth:0,overflowWrap:"anywhere"});contacts.append(label,value);}
      else{const value=styleField(node("div","",v.prefix+v.value),v.id,cv.fieldStyles);Object.assign(value.style,detail);contacts.append(value);}
    }
    if(contacts.children.length)identity.append(contacts);
  }else if (cv.contactVisible && (cv.bodyContact.length || cv.personalInfo.length)) {
    const contact=node("div","citrus-cv-contact");
    if (citrus && (!cv.variant||cv.variant==="classic")) {
      for (const [i,value] of [...cv.bodyContact,...cv.personalInfo].entries()){
        const id=[...(cv.bodyContactIds??[]),...(cv.personalInfoIds??[])][i],line=node("p","paper-line",value),info=cv.personalInfoParts?.find(row=>row.id===id);
        if(info&&cv.fieldStyles?.[id])styleFieldRuns(line,[{text:info.prefix},{id,text:info.value}],cv.fieldStyles,"");else styleField(line,id,cv.fieldStyles);contact.append(line);
      }
      alignSharedPersonal(contact,cv);
    } else {
      contact.className="brief-cv-contact";
      const fields=[...cv.briefContactRows,...cv.briefPersonalRows];
      if (cv.personalInfoAligned) contact.classList.add("brief-cv-contact-grid");
      for (const [i,[left,right]] of fields.entries()) {
        const fieldClass="paper-line"+(cv.template==="freundlich" && i>=cv.briefContactRows.length ? " warm-cv-personal" : "");
        if (cv.personalInfoAligned && left && right) {
          const ids=cv.contactPairIds?.[i]??[],l=styleField(node("span",fieldClass,left),ids[0],cv.fieldStyles),r=styleField(node("span",fieldClass,right),ids[1],cv.fieldStyles);if(customPersonal&&!ids[0]&&ids[1]&&left.trim().endsWith(":"))l.dataset.cvPersonalLabel=ids[1];contact.append(l,r);
        } else {
          const line=node("div",fieldClass+" brief-cv-contact-line",[left,right].filter(Boolean).join("   "));
          const ids=cv.contactPairIds?.[i]??[];styleFieldRuns(line,[{id:ids[0],text:left},{id:ids[1],text:right}],cv.fieldStyles,"   ");
          if(cv.explicitPersonalInlineTrack&&cv.personalInfoParts?.some(v=>v.id===ids[1]))line.dataset.dossierFieldId=ids[1];
          contact.append(line);
        }
      }
      if(cv.explicitPersonalInlineTrack)alignSharedPersonal(contact,cv);
    }
    if(cv.documentColors?.ink||cv.explicitPaper)for(const field of contact.querySelectorAll(".paper-line"))field.style.setProperty("color",cv.palette.ink,"important");
    identity.append(contact);
  }
  header.append(identity);
  if(cv.personFree){
    const overlay=node("div","cv-authored-free-rubric cv-authored-story"),group=node("div","");
    overlay.dataset.cvFreeSection="person";overlay.dataset.cvSectionLabel="Persönliche Angaben";
    overlay.dataset.cvFreePage=String(cv.personFree.page);overlay.dataset.cvFreeRequested=JSON.stringify(cv.personFree);
    if(cv.personFreeBounds)overlay.dataset.cvFreeBounds=JSON.stringify(cv.personFreeBounds[Math.max(0,Math.min(1,cv.personFree.page-1))]);
    group.dataset.cvSection="person";group.dataset.cvSectionLabel="Persönliche Angaben";
    header.dataset.cvRowIndex="0";header.classList.add("paper-row");
    Object.assign(overlay.style,{position:"absolute",left:mm(box.leftMm),top:mm(box.topMm),width:mm(box.widthMm),zIndex:8,fontSize:story.style.fontSize,lineHeight:story.style.lineHeight,textAlign:story.style.textAlign});
    group.append(header);overlay.append(group);page.append(overlay);
  }else if(!cv.personFlow)story.append(header);
  let pair=null,pairPage=1,pairMode="rows",sequence=0,personInserted=false;
  const personFlow=cv.personFlow;
  const insertPerson=()=>{
    if(!personFlow||personInserted)return;
    personInserted=true;const group=node("div","");
    group.dataset.cvSection="person";group.dataset.cvSectionLabel="Persönliche Angaben";
    group.dataset.cvPersonFlow="true";
    header.dataset.cvRowIndex="0";header.classList.add("paper-row");group.append(header);
    if(personFlow.width==="half"){
      if(!pair||pairPage!==personFlow.page||pairMode!=="rows"||pair.children.length===2){
        pair=node("div","cv-authored-half-row");pair.dataset.cvHalfRow="true";pairPage=personFlow.page;pairMode="rows";
        if(pairPage===2)pair.dataset.cvStartPage="2";story.append(pair);
      }
      group.dataset.cvSectionWidth="half";group.style.gridColumn=String(pair.children.length+1);pair.append(group);
    }else{pair=null;if(personFlow.page===2)group.dataset.cvStartPage="2";story.append(group);}
  };
  for (const section of data.sections) {
    if(personFlow&&!personInserted&&!section.free&&section.startPage>=personFlow.page&&!(personFlow.precedingKeys??[]).includes(section.key))insertPerson();
    const group=cvGroup(section.label,section.rows,section.key,section.datedRows,cv,false,section.width!=="half"&&section.sideBySide,section.fieldIds);
    if(section.startPage===2)group.dataset.cvStartPage="2";
    const label=group.querySelector(".paper-label");
    if (label) {
      if (cv.rubric.pill) label.classList.add("citrus-cv-pill");
      (label.closest("[data-cv-rubric-row]") ?? label).style.marginLeft=mm(cv.rubric.horizontalMm);
    }
    for (const row of group.querySelectorAll(".paper-row")) row.style.marginLeft=mm(cv.rubric.contentIndentMm);
    if(section.free){
      pair=null;
      const overlay=node("div","cv-authored-free-rubric cv-authored-story");
      overlay.dataset.cvFreeSection=section.key;overlay.dataset.cvSectionLabel=section.label;
      overlay.dataset.cvFreePage=String(section.startPage);
      overlay.dataset.cvFreeRequested=JSON.stringify({...section.free,width:section.width??"full"});
      delete group.dataset.cvStartPage;
      const heading=group.querySelector(".paper-label"),lineRow=heading?.closest("[data-cv-rubric-row]");
      if(heading)heading.dataset.cvExplicitHeading="true";if(lineRow)lineRow.dataset.cvExplicitRule="";
      if(section.width==="half")for(const row of group.querySelectorAll(".cv-authored-dated,.citrus-cv-language"))
        row.style.gridTemplateColumns=mm(20)+" minmax(0,1fr)";
      Object.assign(overlay.style,{position:"absolute",left:mm(box.leftMm),top:mm(box.topMm),width:mm(box.widthMm),zIndex:8,
        fontSize:story.style.fontSize,lineHeight:story.style.lineHeight,textAlign:story.style.textAlign});
      for(const key of ["--cv-heading","--citrus-body-scale"])overlay.style.setProperty(key,story.style.getPropertyValue(key));
      overlay.append(group);page.append(overlay);continue;
    }
    if(section.width==="half"){
      const mode=section.packing==="masonry"?"masonry":"rows";
      if(!pair||pairMode!==mode||(mode==="rows"&&pair.children.length===2)||pairPage!==section.startPage){
        pair=node("div","cv-authored-half-row");pair.dataset.cvHalfRow="true";pairPage=section.startPage;pairMode=mode;
        if(mode==="masonry"){
          pair.dataset.cvMasonry="true";
          for(const i of [1,2]){const lane=node("div","cv-authored-masonry-lane");lane.dataset.cvMasonryLane=String(i);pair.append(lane);}
        }
        if(pairPage===2)pair.dataset.cvStartPage="2";story.append(pair);
      }
      delete group.dataset.cvStartPage;group.dataset.cvSectionWidth="half";
      const heading=group.querySelector(".paper-label"),lineRow=heading?.closest("[data-cv-rubric-row]");
      if(heading)heading.dataset.cvExplicitHeading="true";if(lineRow)lineRow.dataset.cvExplicitRule="";
      // Main uses a 20 mm date/language rail for half-width rubrics.
      for(const row of group.querySelectorAll(".cv-authored-dated,.citrus-cv-language"))
        row.style.gridTemplateColumns=mm(20)+" minmax(0,1fr)";
      if(mode==="masonry"){
        group.dataset.cvMasonryOrder=String(sequence++);
        const lanes=[...pair.children],weight=lane=>lane.querySelectorAll(".paper-row").length+lane.children.length;
        (weight(lanes[0])<=weight(lanes[1])?lanes[0]:lanes[1]).append(group);
      }else{group.style.gridColumn=String(pair.children.length+1);pair.append(group);}
    }else{pair=null;story.append(group);}
  }
  if(personFlow&&!personInserted)insertPerson();
  page.append(story);
}
