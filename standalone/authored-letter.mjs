import {styleField,styleFieldRuns} from "./field-typography.mjs";
const mm = n => `${n*100/210}cqw`;
const pt = n => mm(n*25.4/72);
function element(tag,klass,text) {
  const node=document.createElement(tag);
  if (klass) node.className=klass;
  if (text) node.textContent=text;
  return node;
}
function block(parent,id,values,style={}) {
  const div=element("div");
  div.dataset.letterBlock=id;
  for (const text of values) if (text?.trim()) div.append(element("div",null,text));
  Object.assign(div.style,style);
  parent.append(div);
  return div;
}
function styleRows(el,values,ids,styles){
  let j=0;values.forEach((v,i)=>{if(v?.trim())styleField(el.children[j++],ids[i],styles);});
}
function surface(el,base,secondary) {
  el.style.backgroundColor=base;
  if (/^#[a-f0-9]{6}$/i.test(base) && /^#[a-f0-9]{6}$/i.test(secondary ?? ""))
    el.style.backgroundImage=`linear-gradient(90deg,${base},${secondary})`;
}
function typography(el,type,fonts,defaults={}) {
  const {fontSize,font,color,weight,align}=defaults;
  Object.assign(el.style,{
    ...(type?.fontSizePt || fontSize ? {fontSize:pt(type?.fontSizePt ?? fontSize)} : {}),
    ...(fonts[type?.font ?? font] ? {fontFamily:fonts[type?.font ?? font]} : {}),
    ...(type?.color || color ? {color:type?.color ?? color} : {}),
    fontWeight:type?.bold === undefined ? (weight ?? "normal") : type.bold ? "bold" : "normal",
    fontStyle:type?.italic ? "italic" : "normal",textDecoration:type?.underline && !el.childElementCount ? "underline" : "none",
    ...(align ? {textAlign:align} : {}),
  });
  // html2canvas needs the decoration on the element containing the text,
  // not on a wrapping block (browser CSS propagates it, the rasterizer doesn't).
  if(type?.underline)for(const child of el.children)child.style.textDecoration="underline";
}
function divider(parent,color) {
  const rule=element("hr","letter-authored-divider");
  rule.style.borderColor=color;
  parent.append(rule);
}
// Draw the shared Prism shapes using the same CSS-angle gradient geometry
// as the native artwork. Using an image keeps the diagonal clip in PDF.
function prismMastheadImage(shapes,height,width=210) {
  const art=element("img","prism-authored-masthead");
  art.alt="";
  const body=shapes.map(({widthMm:w,heightMm:h,xMm:x,path,fill},i)=>{
    const t=fill.angleDeg*Math.PI/180,dx=Math.sin(t),dy=-Math.cos(t);
    // Project in physical A4 units before converting to the normalized
    // path coordinates; a wide masthead must not rotate the colour ramp.
    const ax=w*dx,ay=h*dy;
    const mapping=(Math.abs(ax)+Math.abs(ay))/(ax*ax+ay*ay);
    const x1=50-50*ax*mapping,y1=50-50*ay*mapping;
    const stops=fill.stops.map(({color,offsetPct})=>`<stop offset="${offsetPct}%" stop-color="#${color}"/>`).join("");
    return `<svg x="${x}" width="${w}" height="${h}" viewBox="0 0 100 100" preserveAspectRatio="none">
      <defs><linearGradient id="g${i}" gradientUnits="userSpaceOnUse" x1="${x1}" y1="${y1}" x2="${100-x1}" y2="${100-y1}">${stops}</linearGradient></defs>
      <path d="${path ?? "M0 0H100V100H0Z"}" fill="url(#g${i})"/>
    </svg>`;
  }).join("");
  art.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${body}</svg>`);
  Object.assign(art.style,{position:"absolute",inset:"0",width:"100%",height:"100%",pointerEvents:"none"});
  return art;
}
function paintEdelArt(page,marks) {
    for (const mark of marks ?? []) {
      if (mark.shape==="path") {
        const art=element("img");art.alt="";
        art.setAttribute("aria-hidden","true");
        const stroke=mark.stroke.widthMm*100/mark.widthMm;
        const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path d="${mark.path}" fill="#${mark.fill.color}" stroke="#${mark.stroke.color}" stroke-width="${stroke}" stroke-linejoin="miter"/></svg>`;
        art.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(svg);
        Object.assign(art.style,{position:"absolute",left:mm(mark.xMm),top:mm(mark.yMm),width:mm(mark.widthMm),height:mm(mark.heightMm),pointerEvents:"none",zIndex:mark.paintLayer>=7?2:undefined});
        page.append(art);
      } else {paintGalleryArt(page,[mark]); if(mark.paintLayer>=7) page.lastElementChild.style.zIndex="2";}
    }
  }

export function paintChrome(page,letter) {
  paintEdelArt(page,letter.edelChromeArt?.filter(mark=>mark.paintLayer===3));
  const {geometry,chrome,contact,chromeContent,headerHeight,fonts,citrusChrome}=letter;
  const {content}=geometry;
  const plainStationery=["brief","serioes","human","warm2","horizon","orbit","diagonal","violetPulse","ribbon","cove","sunrise","ledger","prism","gallery","edge","colorful","studio3","studio2","forestFlow","aurora","monoLuxe","glow","terracotta","neon","verlauf","verlauf2","verlauf3","klassisch","freundlich","edel","edelDark","blockig","welle","pastell","sonne","studio"].includes(letter.design?.template) && !letter.citrusChrome;
  const inset=`0 ${mm(content.right)} 0 ${mm(content.left)}`;
  const headerCustom=!letter.reducedContact&&(chromeContent.headerTitle||chromeContent.headerText);
  const footerCustom=chromeContent.footerTitle||chromeContent.footerText;
  const occupied=new Set([letter.header,letter.footer,chrome.headerGradientColor,chrome.footerGradientColor].filter(Boolean).map(c=>c.toLowerCase()));
  const colors=chrome.resolvedPalette?.colors??letter.design?.colors??{};
  const customEdge=chrome.borderOverride||chrome.borderWidthMm!==.6||
    !(chrome.resolvedPalette?.template==="modern"&&chrome.headerMode==="compact"&&chrome.footerMode==="compact");
  const edgeColor=chrome.borderColor??[colors.cvHeading,colors.accent,colors.secondary,colors.primary,letter.palette.accent,letter.palette.ink,letter.palette.muted,"#94a3b8","#cbd5e1"].find(c=>/^#[a-f0-9]{6}$/i.test(c??"")&&!occupied.has(c.toLowerCase()))??"#94a3b8";
  if (geometry.effectiveHeaderMode !== "none" && (!letter.kolumneCvArt || geometry.effectiveHeaderMode!=="compact" || chrome.headerBackgroundColor||headerCustom||chrome.borderEnabled&&customEdge)) {
    const header=element("div","letter-authored-chrome letter-authored-header");
    if (!letter.studioArt && !letter.forestArt && !letter.monoLuxeArt && !letter.kolumneArt && !letter.galleryChrome?.quietHeader && !letter.edgeChrome?.quietHeader && !letter.edgeChrome?.contactPanel && (!letter.diagonalMotifs || chrome.headerBackgroundColor || chrome.headerGradientColor))
      surface(header,letter.header,chrome.headerGradientColor);
    if (letter.kolumneArt && geometry.effectiveHeaderMode==="contact") {
      const panel=element("div");
      panel.setAttribute("aria-hidden","true");
      Object.assign(panel.style,{position:"absolute",inset:`0 ${mm(23)} 0 ${mm(28)}`,pointerEvents:"none"});
      surface(panel,letter.header,chrome.headerGradientColor);
      header.append(panel);
    }
    if (letter.edgeChrome?.contactPanel) {
      const panel=element("div");
      panel.setAttribute("aria-hidden","true");
      Object.assign(panel.style,{position:"absolute",top:"0",bottom:"0",left:mm(32),right:mm(23),
        backgroundColor:letter.header});
      header.append(panel);
    }
    if (letter.diagonalMotifs && letter.scope!=="cv" && geometry.effectiveHeaderMode==="contact" &&
        !chrome.headerBackgroundColor && !chrome.headerGradientColor) {
      const panel=element("div");
      Object.assign(panel.style,{position:"absolute",top:"0",bottom:"0",
        left:mm(34),right:mm(24),backgroundColor:letter.header});
      header.append(panel);
    }
    if (letter.neonCvContact) {
      const {primary,secondary,paper}=letter.neonCvContact;
      const rgb=c=>c.slice(1).match(/../g).map(n=>parseInt(n,16));
      const mix=(a,b,t)=>rgb(a).map((v,i)=>Math.round(v*t+rgb(b)[i]*(1-t))).join(",");
      const shade=(c,a)=>`rgba(${rgb(c).join(",")},${a})`;
      header.style.backgroundImage=`radial-gradient(circle at 82% 18%,rgb(${mix(secondary,"#ffffff",.72)}) 0%,${shade(secondary,.54)} 16%,${shade(secondary,0)} 34%),linear-gradient(112deg,rgb(${mix(paper,primary,.84)}) 0%,rgb(${mix(primary,paper,.58)}) 42%,rgb(${mix(secondary,paper,.88)}) 100%)`;
      header.style.overflow="hidden";
      const bloom=element("span");
      bloom.setAttribute("aria-hidden","true");
      Object.assign(bloom.style,{position:"absolute",right:mm(-12),top:mm(-12),width:mm(62),height:mm(38),
        borderRadius:"50%",pointerEvents:"none",
        backgroundImage:`radial-gradient(circle,rgba(${mix(primary,"#ffffff",.38)},.56) 0%,${shade(secondary,.42*.56)} 38%,${shade(secondary,0)} 72%)`});
      header.append(bloom);
      const edge=element("span");
      edge.setAttribute("aria-hidden","true");
      Object.assign(edge.style,{position:"absolute",bottom:"0",left:"0",right:"0",height:mm(.35),
        backgroundColor:"rgba(255,255,255,.22)",pointerEvents:"none"});
      header.append(edge);
    }
    if (letter.glowChrome) {
      const {primary,secondary,paper,opacity}=letter.glowChrome;
      const mix=(start,end,t)=>"#"+start.slice(1).match(/../g).map((c,i)=>
        Math.round(parseInt(c,16)*(1-t)+parseInt(end.slice(1+i*2,3+i*2),16)*t).toString(16).padStart(2,"0")).join("");
      header.style.backgroundImage=`linear-gradient(104deg,${primary} 0%,${primary} 64%,${mix(primary,secondary,.28)} 100%)`;
      // DOM children, rather than pseudo-elements, preserve the trace in the
      // browser PDF snapshot as well as in the responsive paper preview.
      const halo=element("span");
      Object.assign(halo.style,{position:"absolute",right:mm(-12),top:"50%",width:mm(58),height:mm(42),
        borderRadius:"50%",pointerEvents:"none",opacity,transform:"translateY(-50%)",
        backgroundImage:`radial-gradient(ellipse at center,${secondary}85 0%,${secondary}38 48%,transparent 74%)`,
        filter:`blur(${mm(1.2)})`});
      const trace=element("span");
      Object.assign(trace.style,{position:"absolute",right:mm(15),bottom:mm(2.3),width:mm(34),height:mm(.7),
        borderRadius:"999px",pointerEvents:"none",opacity,
        backgroundImage:`linear-gradient(90deg,transparent,${paper}b8 44%,${secondary}b3 72%,transparent)`,
        boxShadow:`0 0 ${mm(2.6)} ${secondary}5c`});
      header.append(halo,trace);
    }
    if (letter.auroraChrome) {
      const {primary,secondary,accent}=letter.auroraChrome;
      header.style.backgroundImage=`linear-gradient(100deg,${primary} 0%,${secondary} 56%,${accent} 100%)`;
    }
    if (letter.petrolChrome?.gradient) {
      const {primary,secondary,tertiary}=letter.petrolChrome;
      header.style.backgroundImage=`linear-gradient(90deg,${primary},${secondary} 67%,${tertiary})`;
    }
    if (letter.horizonMasthead) {
      header.classList.add("horizon-authored-masthead");
      header.style.backgroundImage=`linear-gradient(90deg,${letter.header},${letter.horizonMasthead})`;
    }
    if (letter.orbitMasthead) {
      const {primary,secondary,accent,opacity}=letter.orbitMasthead;
      // Keep the original Orbit stops and ring geometry. Resolve the final
      // colour up front so direct PDF can read a plain RGB gradient.
      const channels=hex=>hex.slice(1).match(/../g).map(c=>parseInt(c,16));
      const end=channels(primary).map((c,i)=>Math.round(c*.78+channels(secondary)[i]*.22));
      header.classList.add("orbit-authored-masthead");
      header.style.backgroundImage=`linear-gradient(102deg,${primary} 0%,${primary} 68%,rgb(${end.join(",")}) 100%)`;
      header.style.setProperty("--orbit-secondary",secondary);
      header.style.setProperty("--orbit-accent",accent);
      header.style.setProperty("--orbit-opacity",opacity);
      for (const size of ["outer","inner"]) {
        const ring=element("span","orbit-authored-ring orbit-authored-ring-"+size);
        ring.setAttribute("aria-hidden","true");
        header.append(ring);
      }
    }
    const citrusHeader=citrusChrome && !chrome.headerBackgroundColor && !chrome.headerGradientColor;
    if (citrusHeader) {
      header.style.backgroundColor=citrusChrome.primary;
      if (citrusChrome.scope==="cv" || geometry.effectiveHeaderMode!=="contact") {
        const {primary,secondary,paper}=citrusChrome;
        header.classList.add("citrus-original-masthead");
        header.style.backgroundImage=`linear-gradient(112deg,${primary} 0%,${primary} 48%,${secondary} 100%)`;
        header.style.setProperty("--citrus-chrome-paper",paper);
        for (const shape of ["slice","segment"]) {
          const motif=element("span","citrus-chrome-"+shape);
          motif.setAttribute("aria-hidden","true");
          header.append(motif);
        }
      }
    }
    if (letter.humanMasthead && !chrome.headerBackgroundColor && !chrome.headerGradientColor) {
      const {secondary,paper,opacity}=letter.humanMasthead;
      header.classList.add("human-cv-masthead");
      header.style.setProperty("--human-primary",letter.header);
      header.style.setProperty("--human-secondary",secondary);
      header.style.setProperty("--human-paper",paper);
      header.style.setProperty("--human-opacity",opacity);
    }
    if (letter.coveChrome && (geometry.effectiveHeaderMode==="compact" || letter.scope==="cv") &&
        !chrome.headerBackgroundColor && !chrome.headerGradientColor) {
      const compact=geometry.effectiveHeaderMode==="compact";
      const cap=element("span","cove-authored-cap");
      cap.setAttribute("aria-hidden","true");
      Object.assign(cap.style,{position:"absolute",inset:"0 0 auto auto",pointerEvents:"none",
        width:mm(compact ? 48 : 54),height:compact ? mm(8) : "100%",
        borderRadius:`0 0 0 ${mm(compact ? 8 : 17)}`,
        backgroundColor:letter.coveChrome.secondary,opacity:.94});
      header.append(cap);
    }
    if (letter.prismMasthead) header.append(prismMastheadImage(letter.prismMasthead,headerHeight));
    if (letter.ledgerChrome && geometry.effectiveHeaderMode==="compact" &&
        !chrome.headerBackgroundColor && !chrome.headerGradientColor) {
      const index=element("span");
      index.setAttribute("aria-hidden","true");
      header.style.backgroundColor=letter.ledgerChrome.primary;
      Object.assign(index.style,{position:"absolute",inset:"0 auto 0 0",width:mm(9),
        backgroundColor:letter.ledgerChrome.secondary,pointerEvents:"none"});
      header.append(index);
    }
    // A deliberate custom colour replaces the template's header surface,
    // not the rest of its page decoration or any editable fields.
    if(chrome.headerBackgroundColor){
      header.replaceChildren();
      header.className="letter-authored-chrome letter-authored-header";
      header.style.backgroundImage="none";
      surface(header,chrome.headerBackgroundColor,chrome.headerGradientColor);
    }else if(letter.warmCvHead)paintGalleryArt(header,letter.warmCvHead);
    if (letter.warmCompactArt) {
      if(!chrome.headerBackgroundColor)paintGalleryArt(header,letter.warmCompactArt);
      const sender=block(header,"sender",[letter.data.absenderName,letter.data.absenderAdresse,letter.data.absenderPlzOrt,letter.data.absenderTelefon,letter.data.absenderEmail],{
        position:"relative",width:mm(82),fontSize:pt(9.3),lineHeight:1.42,color:letter.headerInk,
        transform:`translateY(${mm(chrome.headerContentOffsetYMm ?? 0)})`,textAlign:letter.design.senderAlign ?? "left",
      });
      if (letter.data.absenderName?.trim()) Object.assign(sender.firstElementChild.style,{fontSize:pt(11),fontWeight:600,lineHeight:1.25,marginBottom:mm(1)});
      if(letter.design.senderTypography){const role=letter.design.senderTypography;typography(sender,role,fonts,{fontSize:9.3,color:letter.headerInk,align:letter.design.senderAlign});if(letter.data.absenderName?.trim()){if(role.fontSizePt!=null)sender.firstElementChild.style.fontSize=pt(role.fontSizePt);if(role.bold!=null)sender.firstElementChild.style.fontWeight=role.bold?"bold":"normal";}}
      styleRows(sender,[letter.data.absenderName,letter.data.absenderAdresse,letter.data.absenderPlzOrt,letter.data.absenderTelefon,letter.data.absenderEmail],["name","address","place","phone","email"].map(k=>"letter.sender."+k),letter.fieldStyles);
    }
    header.style.height=mm(headerHeight);
    header.style.padding=inset;
    if(chrome.borderEnabled&&customEdge){
      const edge=element("span");edge.dataset.chromeEdge="header";edge.setAttribute("aria-hidden","true");
      Object.assign(edge.style,{position:"absolute",left:0,right:0,bottom:0,height:mm(chrome.borderWidthMm),backgroundColor:edgeColor,pointerEvents:"none",zIndex:3});header.append(edge);
    } else if(chrome.borderEnabled&&!["verlauf2","verlauf3"].includes(letter.design?.template))header.style.borderBottom=`${mm(chrome.borderWidthMm)} solid ${chrome.borderColor??letter.palette.accent}`;
    if(headerCustom||chrome.textFont)header.dataset.measuredHeader="true";
    if (geometry.effectiveHeaderMode === "contact") {
      const stacked=chrome.headerTextLayout === "stacked" && !letter.reducedContact;
      const modernStock=letter.design?.template==="modern" && headerHeight===32 &&
        chrome.headerFontSizePt===14 && !chrome.headerDifferentFirstPage && !chrome.headerFontOverride &&
        !chrome.headerContentOffsetYMm && !chrome.textFont && !headerCustom && chrome.headerShowName && chrome.headerShowAddress &&
        chrome.headerShowPhone && chrome.headerShowEmail &&
        [contact.name,contact.address,contact.place,contact.phone,contact.email].every(value=>value && value.length<52 && !/[\r\n\t]/.test(value));
      const customContact=chrome.headerHeightMm===null||chrome.headerTextLayout==="inline"||chrome.headerDifferentFirstPage||!!chrome.headerContentOffsetYMm||(chrome.headerGapMm??12)!==12||(chrome.headerHeightMm!=null&&chrome.headerHeightMm!==32)||
        !chrome.headerShowName||!chrome.headerShowAddress||!chrome.headerShowPhone||!chrome.headerShowEmail||
        !["dot","icons",undefined].includes(chrome.headerInlineSeparator)||!!chrome.textFont||!!headerCustom;
      const grouped=(citrusChrome || plainStationery || modernStock || customContact) && stacked && !letter.reducedContact;
      const fieldPairs=[
        ["name",chrome.headerShowName && contact.name],
        ["address",!letter.reducedContact && chrome.headerShowAddress && contact.address],
        ["place",!letter.reducedContact && chrome.headerShowAddress && contact.place],
        ["phone",chrome.headerShowPhone && contact.phone],["email",chrome.headerShowEmail && contact.email],
      ].filter(([,v])=>!!v);
      const fieldPrefix=letter.scope==="cv"?"cv.person.":"letter.sender.";
      const fields=fieldPairs.map(([,v])=>v);
      const separator={slash:" / ",pipe:" | ",space:"   ",dot:" · ",icons:" · "}[chrome.headerInlineSeparator] ?? " · ";
      const info=block(header,"header",stacked ? fields : [fields.join(separator)],{
        ...(letter.edgeChrome?.contactPanel || letter.kolumneArt || letter.neonCvContact ? {position:"relative"} : {}),
        ...(letter.monoLuxeArt ? {marginTop:mm(letter.scope==="cv" ? 5 : 4)} : {}),
        ...(letter.prismMasthead ? {position:"relative",textShadow:`0 ${mm(.25)} ${mm(.55)} rgba(3,10,28,.3)`} : {}),
        fontSize:pt(chrome.headerFontSizePt ?? (letter.reducedContact ? 7.6 : stacked ? 8 : 8.5)),
        fontFamily:fonts[chrome.headerFontOverride] ?? fonts[chrome.textFont] ?? (letter.design?.template==="aurora" ? '"Helvetica Neue", Helvetica, Arial, ui-sans-serif, system-ui, sans-serif' : letter.font),
        color:chrome.headerTextColor ?? (citrusHeader ? citrusChrome.ink : letter.headerInk),lineHeight:stacked ? 1.08 : letter.reducedContact ? 1.1 : 1.18,
        transform:`translateY(${mm((chrome.headerContentOffsetYMm ?? 0)+(letter.reducedContact&&letter.scope!=="cv"?3:0))})`,
      });
      if(!stacked) {
        // Match Main's centered, wrapping contact rail. Separators belong to
        // the following field and stay visible/markable in the direct PDF.
        info.style.width="100%";info.style.minWidth="0";info.style.textAlign="center";
        const row=info.firstElementChild;
        if(row){row.replaceChildren();Object.assign(row.style,{display:"flex",flexWrap:"wrap",justifyContent:"center",alignItems:"center",rowGap:mm(.8)});
          fields.forEach((value,i)=>{const group=element("span");Object.assign(group.style,{display:"inline-flex",alignItems:"center",minWidth:"0",overflowWrap:"anywhere"});
            if(i){const joiner=element("span",null,separator.trim());joiner.style.marginInline=mm(1.05);
              if(chrome.headerInlineSeparator==="space"){joiner.style.width="5ch";joiner.style.marginInline="0";}
              group.append(joiner);}
            const text=element("span",null,value);text.style.fontWeight=chrome.headerShowName&&i===0&&value===contact.name?"600":"400";styleField(text,fieldPrefix+fieldPairs[i][0],letter.fieldStyles);group.append(text);row.append(group);
          });
        }
      }
      if (stacked && chrome.headerShowName && contact.name && info.firstElementChild) info.firstElementChild.style.fontWeight="700";
      if(stacked)fieldPairs.forEach(([key],i)=>styleField(info.children[i],fieldPrefix+key,letter.fieldStyles));
      else if(info.firstElementChild&&!info.firstElementChild.childElementCount)styleFieldRuns(info.firstElementChild,fieldPairs.map(([key,text])=>({id:fieldPrefix+key,text})),letter.fieldStyles,separator);
      if (grouped) {
        header.style.paddingLeft=mm(letter.citrusContactLeft ?? content.left);
        header.style.paddingRight=mm(letter.citrusContactRight ?? content.right);
        info.replaceChildren();
        info.style.minWidth="0";
        info.style.overflowWrap="anywhere";
        if (chrome.headerShowName && contact.name) {
          const name=element("div",null,contact.name);
          name.style.fontWeight="600";
          name.style.marginBottom=mm(.2);
          styleField(name,fieldPrefix+"name",letter.fieldStyles);info.append(name);
        }
        const groups=[
          chrome.headerShowAddress ? [["address",contact.address],["place",contact.place]] : [],
          [["phone",chrome.headerShowPhone && contact.phone],["email",chrome.headerShowEmail && contact.email]],
        ];
        for (const values of groups) {
          const group=values.filter(([,v])=>!!v);
          if (!group.length) continue;
          const row=element("div");
          row.dataset.citrusContactRow="";
          Object.assign(row.style,{display:"flex",flexWrap:"wrap",opacity:.95});
          group.forEach(([key,value],i)=>{
            if (i) {
              const joiner=element("span",null,separator.trim());
              if(!customContact)joiner.setAttribute("aria-hidden","true");
              if (chrome.headerInlineSeparator==="space") joiner.style.width="3.5ch";
              else {
                joiner.style.marginInline=mm(1.05);
                joiner.style.opacity=chrome.headerInlineSeparator==="pipe" ? .45 : .58;
              }
              row.append(joiner);
            }
            row.append(styleField(element("span",null,value),fieldPrefix+key,letter.fieldStyles));
          });
          info.append(row);
        }
      }
    }
    if(headerCustom){
      const extra=(chromeContent.headerTitle?5:0)+(chromeContent.headerText?4:0);
      if(geometry.effectiveHeaderMode==="contact"){
        header.style.paddingTop=mm(extra);
      }
      const own=element("div");own.dataset.letterBlock="header-custom";
      Object.assign(own.style,{position:"absolute",left:mm(letter.footerInsetLeft??24),right:mm(letter.footerInsetRight??23),
        top:mm(1.1+(chrome.headerContentOffsetYMm??0)),minWidth:"0",color:chrome.headerTextColor??letter.headerInk,fontFamily:fonts[chrome.headerFontOverride]??fonts[chrome.textFont]??letter.font,lineHeight:1.05,overflow:"hidden"});
      for(const [value,title] of [[chromeContent.headerTitle,true],[chromeContent.headerText,false]])if(value){
        const line=element("div",null,value);line.dataset.headerField="";Object.assign(line.style,{fontSize:pt(chrome.headerFontSizePt??(title?7.6:6.6)),fontWeight:title?"600":"400",whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"});styleField(line,(letter.scope==="cv"?"cv":"letter")+".header."+(title?"title":"text"),letter.fieldStyles);own.append(line);
      }
      header.append(own);
    }
    page.append(header);
  }
  const details=geometry.effectiveFooterMode==="attachments"||geometry.effectiveFooterMode==="details";
  const explicitFooter=!!(chrome.footerBackgroundColor||chrome.footerGradientColor);
  const adjustedFooter=details||explicitFooter||footerCustom||chrome.borderEnabled&&customEdge||chrome.footerTextColor||chrome.footerFontSizePt!=null||!!chrome.footerContentOffsetYMm||(chrome.footerHeightMm!=null&&chrome.footerHeightMm!==4);
  if (geometry.effectiveFooterMode !== "none" &&
      (adjustedFooter||!((letter.kolumneCvArt || letter.design?.template==="horizon" || letter.forestArt || letter.kolumneArt || letter.glowQuietFooter) && geometry.effectiveFooterMode==="compact"))) {
    const footer=element("div","letter-authored-chrome letter-authored-footer");
    const quietLedgerFooter=letter.ledgerChrome && geometry.effectiveFooterMode==="compact" &&
      !chrome.footerBackgroundColor && !chrome.footerGradientColor &&
      !chromeContent.footerTitle?.trim() && !chromeContent.footerText?.trim();
    if (!letter.studioArt && !letter.forestArt && !letter.monoLuxeArt && !quietLedgerFooter && !letter.galleryChrome?.quietFooter && !letter.edgeChrome?.quietFooter && (!letter.diagonalMotifs || chrome.footerBackgroundColor || chrome.footerGradientColor))
      surface(footer,letter.footer,citrusChrome || letter.diagonalMotifs || letter.ledgerChrome || letter.galleryChrome || letter.edgeChrome ? chrome.footerGradientColor : null);
    if (citrusChrome && !chrome.footerBackgroundColor && !chrome.footerGradientColor) {
      footer.classList.add("citrus-original-footer");
      footer.style.backgroundImage=`linear-gradient(90deg,${citrusChrome.secondary},${citrusChrome.primary})`;
      footer.style.setProperty("--citrus-chrome-paper",citrusChrome.paper);
    }
    if (letter.coveChrome && !chrome.footerBackgroundColor && !chrome.footerGradientColor) {
      const {primary,secondary,paper}=letter.coveChrome;
      footer.style.backgroundImage=`linear-gradient(90deg,${primary} 0%,${primary} 76%,${secondary} 76%,${secondary} 100%)`;
      const rule=element("span","cove-authored-footer-rule");
      rule.setAttribute("aria-hidden","true");
      Object.assign(rule.style,{position:"absolute",inset:"0 0 auto",height:mm(.35),opacity:.4,
        backgroundColor:paper,pointerEvents:"none"});
      footer.append(rule);
    } else if (letter.coveChrome && chrome.footerGradientColor)
      surface(footer,letter.footer,chrome.footerGradientColor);
    // Explicit footer choices replace only the footer surface. Identity
    // and attachment text remain searchable and editable in the exports.
    if(explicitFooter){footer.replaceChildren();footer.className="letter-authored-chrome letter-authored-footer";footer.style.backgroundImage="none";surface(footer,chrome.footerBackgroundColor??letter.footer,chrome.footerGradientColor);}
    else if(details&&!citrusChrome&&!letter.coveChrome)surface(footer,letter.footer,chrome.footerGradientColor);
    footer.dataset.footerMode=geometry.effectiveFooterMode;
    footer.style.height=mm(geometry.footer.height);
    footer.style.padding=inset;
    footer.style.color=letter.footerInk;
    footer.style.fontSize=pt(chrome.footerFontSizePt ?? 8);
    if(chrome.borderEnabled&&customEdge){
      const edge=element("span");edge.dataset.chromeEdge="footer";edge.setAttribute("aria-hidden","true");
      Object.assign(edge.style,{position:"absolute",left:0,right:0,top:0,height:mm(chrome.borderWidthMm),backgroundColor:edgeColor,pointerEvents:"none",zIndex:3});footer.append(edge);
    } else if(chrome.borderEnabled&&!["verlauf2","verlauf3"].includes(letter.design?.template))footer.style.borderTop=`${mm(chrome.borderWidthMm)} solid ${chrome.borderColor??letter.palette.accent}`;
    if(details||explicitFooter||footerCustom||chrome.footerTextColor||chrome.footerFontSizePt!=null||!!chrome.footerContentOffsetYMm||(chrome.footerHeightMm!=null&&chrome.footerHeightMm!==4)||chrome.footerMode==="details"){
      const left=letter.footerInsetLeft??24,right=letter.footerInsetRight??23;
      const content=element("div");
      const title=chromeContent.footerTitle?.trim(),text=chromeContent.footerText?.trim();
      const stacked=chrome.footerTextLayout==="stacked";
      Object.assign(footer.style,{padding:details?`${mm(2.2)} ${mm(right)} ${mm(2.2)} ${mm(left)}`:`0 ${mm(right)} 0 ${mm(left)}`,
        fontSize:pt(chrome.footerFontSizePt??(details?8.5:6.6)),
        fontFamily:fonts[chrome.footerFontOverride]??fonts[chrome.textFont]??letter.font,lineHeight:1.3});
      Object.assign(content.style,{display:"flex",minWidth:"0",width:"100%",height:"100%",alignItems:"center",
        overflowWrap:"anywhere",transform:`translateY(${mm(chrome.footerContentOffsetYMm??0)})`});
      const line=(value,strong=false)=>{const e=element("span",null,value);e.dataset.footerField="";if(strong)e.style.fontWeight="600";if(!details){e.style.whiteSpace="nowrap";e.style.overflow="hidden";e.style.textOverflow="ellipsis";}return e;};
      if(title||text){
        content.dataset.letterBlock="footer";
        if(stacked&&details){
          Object.assign(content.style,{flexDirection:"column",justifyContent:"center",alignItems:"start"});
          if(title)content.append(styleField(line(title,true),(letter.scope==="cv"?"cv":"letter")+".footer.title",letter.fieldStyles));if(text)content.append(styleField(line(text),(letter.scope==="cv"?"cv":"letter")+".footer.text",letter.fieldStyles));
        }else{
          if(title)content.append(styleField(line(title,true),(letter.scope==="cv"?"cv":"letter")+".footer.title",letter.fieldStyles));if(title&&text){const sep=line("·");sep.style.marginInline=mm(details?2:1.2);content.append(sep);}
          if(text)content.append(styleField(line(text),(letter.scope==="cv"?"cv":"letter")+".footer.text",letter.fieldStyles));
        }
      }else if(details&&geometry.footer.showAttachments&&letter.attachments?.length){
        content.dataset.letterBlock="attachments";
        content.style.alignItems=stacked?"start":"center";content.style.columnGap=mm(stacked?8:3);
        content.append(line("Beilagen",true));
        const values=element("div");values.style.minWidth="0";values.style.flex="1";
        if(stacked){for(const [i,value] of letter.attachments.entries()){const row=element("div",null,value);row.dataset.footerField="";styleField(row,letter.attachmentIds?.[i],letter.fieldStyles);values.append(row);}}
        else{values.dataset.footerField="";values.textContent=letter.attachments.join(" · ");styleFieldRuns(values,letter.attachments.map((text,i)=>({id:letter.attachmentIds?.[i],text})),letter.fieldStyles," · ");}
        content.append(values);
      }else if(details&&letter.scope==="cv"){
        content.dataset.letterBlock="footer";
        content.append(line(contact.name||"Lebenslauf"));
      }
      if(content.childElementCount)footer.append(content);
    }else if ((citrusChrome || plainStationery || (letter.design?.template==="modern" && chrome.headerMode==="contact" && (chrome.headerHeightMm ?? 32)===32 && chrome.headerFontSizePt===14)) && geometry.effectiveFooterMode==="compact") {
      const caption=[chromeContent.footerTitle,chromeContent.footerText].filter(Boolean).join(" · ");
      if (caption) block(footer,"footer",[caption]);
    } else {
      const content=block(footer,"footer",[chromeContent.footerText || contact.name]);
      if(chrome.textFont){content.style.fontFamily=fonts[chrome.footerFontOverride]??fonts[chrome.textFont]??letter.font;for(const row of content.children)row.dataset.footerField="";}
    }
    page.append(footer);
  }
  paintEdelArt(page,letter.edelChromeArt?.filter(mark=>mark.paintLayer!==3));
}

export function paintAuthoredLetter(page,letter) {
  const {data,design,chrome,geometry,palette,font,fonts}=letter;
  page.classList.add("paper-letter-authored");
  if(chrome.letterRecipientOffsetYMm || design.senderTypography || design.recipientTypography ||
    design.subjectTypography || design.dateFontSizePt || design.dateFont)
    page.dataset.letterCustomOpening="true";
  page.style.backgroundColor=letter.paper;
  page.style.color=palette.ink;
  page.style.fontFamily=font;
  const {content}=geometry;
  const text=element("div","letter-authored-text");
  text.dataset.letterRegion="text";
  Object.assign(text.style,{marginLeft:mm(content.left),width:mm(content.width),
    marginTop:mm(content.top),marginBottom:mm(content.bottom),fontSize:pt(10.5),lineHeight:1.48});
  const integrated=geometry.effectiveHeaderMode === "contact";
  if (!integrated && !letter.warmCompactArt) {
    const sender=block(text,"sender",[data.absenderName,data.absenderAdresse,data.absenderPlzOrt,data.absenderTelefon,data.absenderEmail],{
      transform:`translateY(${mm(chrome.headerContentOffsetYMm ?? 0)})`,lineHeight:1.45,
    });
    typography(sender,design.senderTypography,fonts,{fontSize:9.5,align:design.senderAlign});
    styleRows(sender,[data.absenderName,data.absenderAdresse,data.absenderPlzOrt,data.absenderTelefon,data.absenderEmail],["name","address","place","phone","email"].map(k=>"letter.sender."+k),letter.fieldStyles);
    if (design.ruleAfterSender) divider(text,palette.accent);
  }
  const recipient=block(text,"recipient",[data.empfaengerFirma,data.empfaengerName,data.empfaengerAdresse,data.empfaengerPlzOrt],{
    minHeight:mm(24),marginTop:mm(integrated ? (design.template==="aurora" ? 16 : design.template==="freundlich" ? 12 : 1) : letter.warmCompactArt ? 0 : 6),lineHeight:1.45,
    transform:`translateY(${mm(chrome.letterRecipientOffsetYMm ?? 0)})`,
  });
  typography(recipient,design.recipientTypography,fonts,{fontSize:10,align:design.recipientAlign});
  styleRows(recipient,[data.empfaengerFirma,data.empfaengerName,data.empfaengerAdresse,data.empfaengerPlzOrt],["company","name","address","place"].map(k=>"letter.recipient."+k),letter.fieldStyles);
  if (design.ruleAfterRecipient) divider(text,palette.accent);
  const date=block(text,"date",[[data.ort,data.datum].filter(Boolean).join(", ")],{marginTop:mm(4),lineHeight:1.45});
  typography(date,null,fonts,{fontSize:design.dateFontSizePt ?? 9.5,font:design.dateFont,color:palette.muted,align:design.dateAlign});
  styleFieldRuns(date.firstElementChild,[{id:"letter.date.place",text:data.ort},{id:"letter.date.value",text:data.datum}],letter.fieldStyles,", ");
  const subject=block(text,"subject",[data.betreff],{marginTop:mm(7),lineHeight:1.25});
  typography(subject,design.subjectTypography,fonts,{fontSize:12,weight:600,...letter.neonSubject});
  styleField(subject.firstElementChild,"letter.subject",letter.fieldStyles);
  if (design.ruleAfterSubject) divider(text,palette.accent);
  else {
    const gap=element("div");
    gap.style.height=mm(8);
    text.append(gap);
  }
  if (!letter.complete) {
    const salutation=block(text,"salutation",[data.anrede],{marginBottom:mm(5)});
    typography(salutation,null,fonts,{fontSize:design.salutationFontSizePt,font:design.salutationFont});styleField(salutation.firstElementChild,"letter.salutation",letter.fieldStyles);
  }
  for (const item of letter.images) {
    if (!/^data:image\/(?:png|jpe?g|webp);base64,[a-z0-9+/]+=*$/i.test(item.src ?? "")) continue;
    const image=element("img");
    image.src=item.src;
    image.alt=item.alt ?? "";image.dataset.letterFlowImage=item.id;image.dataset.letterImagePlacement=item.box.placement;
    image.style.width=mm(item.box.widthMm);
    if (item.box.placement === "free") {
      Object.assign(image.style,{position:"absolute",left:mm(item.box.xMm),top:mm(item.box.topMm)});
    } else {
      image.style.float=item.box.placement;
      const explicit=["left","right","free"].includes(item.placement);
      const gap=explicit?item.box.gapMm:3;
      image.style.margin=`${mm(item.box.topMm)} ${mm(item.box.placement==="left"?gap:3)} ${mm(gap)} ${mm(item.box.placement==="right"?gap:3)}`;
    }
    text.append(image);
  }
  const body=element("div","letter-authored-body");
  body.dataset.letterBlock="body";
  if(letter.complete)body.dataset.letterUnified="true";
  typography(body,null,fonts,{fontSize:design.bodyFontSizePt ?? 10.5,font:design.bodyFont});
  // The original formatter allowlists elements and attributes. Reapply its
  // normalized inline colors through CSSOM so the strict CSP stays in place.
  const parsed=document.createElement("template");
  parsed.innerHTML=letter.richBody;
  for (const span of parsed.content.querySelectorAll("[style],[data-letter-text-color]")) {
    const color=span.dataset.letterTextColor;
    span.removeAttribute("style");
    if (color && CSS.supports("color",color) && !CSS.supports("color","attr(data-letter-text-color type(<color>), currentColor)")) span.style.color=color;
  }
  if (["freundlich","edel","edelDark","blockig","welle","pastell","sonne","studio"].includes(design.template) && !data.richTextHtml?.trim())
    for (const paragraph of parsed.content.querySelectorAll("[data-align]")) paragraph.dataset.align="left";
  // Paint list markers as real text so that PDF's searchable text layer
  // includes them, rather than only embedding a raster pseudo-element.
  const markers={bullet:"•",dash:"–",plus:"+",dot:"·"};
  for(const row of parsed.content.querySelectorAll("[data-list]")){
    const marker=markers[row.dataset.list];
    if(marker){const span=element("span","letter-list-marker",marker);span.dataset.letterListMarker="";row.prepend(span);}
  }
  body.append(parsed.content);
  if(letter.fieldStyles?.["letter.body"])for(const row of body.children)styleField(row,"letter.body",letter.fieldStyles);
  text.append(body);
  if (!letter.complete) {
    const closing=block(text,"closing",[data.gruss],{marginTop:mm(letter.closingGap)});
    typography(closing,null,fonts,{fontSize:design.closingFontSizePt,font:design.closingFont});styleField(closing.firstElementChild,"letter.closing",letter.fieldStyles);
    const signature=block(text,"signature",[data.unterschrift || data.absenderName],{marginTop:mm(letter.signatureGap)});
    typography(signature,null,fonts,{fontSize:design.signatureFontSizePt,font:design.signatureFont,weight:500});styleField(signature.firstElementChild,"letter.signature",letter.fieldStyles);
  }
  if (letter.attachments.length && geometry.requestedFooterMode !== "attachments") {
    const attachments=block(text,"attachments",["Beilagen",...letter.attachments],{marginTop:mm(9),lineHeight:1.45});
    typography(attachments,null,fonts,{fontSize:design.attachmentsFontSizePt ?? 10,font:design.attachmentsFont});
    attachments.firstElementChild.style.fontWeight="600";
    [...attachments.children].slice(1).forEach((el,i)=>styleField(el,letter.attachmentIds?.[i],letter.fieldStyles));
  }
  const softHead=letter.citrusChrome?.softHead;
  if (softHead) {
    const band=element("div");
    band.dataset.letterOpeningMotif="";
    band.setAttribute("aria-hidden","true");
    Object.assign(band.style,{position:"absolute",inset:"0 0 auto",height:mm(softHead.heightMm),
      pointerEvents:"none",background:`linear-gradient(${softHead.angleDeg}deg,#${softHead.start},#${softHead.end})`});
    page.append(band);
  }
  if (letter.humanMotifs?.length) {
    const layer=element("div");
    layer.dataset.humanLetterMotifs="";
    layer.setAttribute("aria-hidden","true");
    Object.assign(layer.style,{position:"absolute",inset:"0",overflow:"hidden",pointerEvents:"none"});
    for (const motif of letter.humanMotifs) {
      const mark=element("div");
      Object.assign(mark.style,{position:"absolute",borderRadius:"50%",
        left:mm(motif.xMm),top:mm(motif.yMm),width:mm(motif.widthMm),height:mm(motif.heightMm),
        backgroundColor:motif.color,opacity:motif.opacity});
      layer.append(mark);
    }
    page.append(layer);
  }
  paintGalleryArt(page,letter.studioArt ?? letter.forestArt ?? letter.monoLuxeArt ?? letter.kolumneArt);
  paintGalleryArt(page,letter.galleryArt ?? letter.edgeArt ?? letter.petrolChrome?.art);
  paintGalleryArt(page,letter.verlaufLetterArt, {cardShadow:true});
  paintDiagonalArt(page,letter.diagonalMotifs);
  if (letter.auroraFoot) {
    const band=element("div");
    band.setAttribute("aria-hidden","true");
    Object.assign(band.style,{position:"absolute",inset:"auto 0 0",height:mm(3),backgroundColor:letter.auroraFoot});
    page.append(band);
  }
  paintChrome(page,letter);
  page.append(text);
}

// Stock Diagonal corner artwork repeats on every interior page.
export function paintDiagonalArt(page,motifs) {
  if (motifs?.length) {
    const art=element("img");
    art.alt="";
    art.dataset.diagonalArt="";
    const paths=motifs.map(m=>`<path d="${m.path}" fill="${m.color}"
      transform="translate(${m.xMm} ${m.yMm}) scale(${m.widthMm/100} ${m.heightMm/100})"/>`).join("");
    art.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 210 297">${paths}</svg>`);
    Object.assign(art.style,{position:"absolute",inset:"0",width:"100%",height:mm(297),pointerEvents:"none"});
    page.append(art);
  }
}


export function paintGalleryArt(page,motifs,{cardShadow=false}={}) {
  for (const motif of motifs ?? []) {
    if (motif.shape==="path" && motif.path && motif.fill?.stops) {
      const art=prismMastheadImage([{...motif,xMm:0}],motif.heightMm,motif.widthMm);
      art.className="gallery-authored-path";
      art.setAttribute("aria-hidden","true");
      Object.assign(art.style,{inset:"auto",left:mm(motif.xMm),top:mm(motif.yMm),
        width:mm(motif.widthMm),height:mm(motif.heightMm),opacity:motif.opacity});
      page.append(art);
      continue;
    }
    const plane=element("div");
    plane.dataset.galleryInteriorMotif="";
    if (motif.id==="cv.studio.accent") plane.dataset.studioCvAccent="";
    plane.setAttribute("aria-hidden","true");
    Object.assign(plane.style,{position:"absolute",left:mm(motif.xMm),top:mm(motif.yMm),
      width:mm(motif.widthMm),height:mm(motif.heightMm),pointerEvents:"none",
      borderRadius:motif.shape==="circle" ? "50%" : motif.cornerRadiiMm?.map(mm).join(" ") ?? "0",
      backgroundColor:motif.fill ? "#"+motif.fill.color : "transparent",
      boxSizing:"border-box",border:motif.stroke?.widthMm ? `${mm(motif.stroke.widthMm)} solid #${motif.stroke.color}` : "",
      opacity:motif.opacity,
      ...(cardShadow && motif.cornerRadiiMm ? {boxShadow:"0 1px 2px 0 rgb(0 0 0 / 0.05)"} : {}),
      backgroundImage:motif.fill?.endColor ? `linear-gradient(${motif.fill.angleDeg}deg,#${motif.fill.color},#${motif.fill.endColor})` : motif.fill?.stops ? `linear-gradient(${motif.fill.angleDeg}deg,${motif.fill.stops.map(stop=>`#${stop.color} ${stop.offsetPct}%`).join(",")})` : "",
    });
    page.append(plane);
  }
}
