import {paintEdelArt} from "./authored-letter.mjs";
// Paper coordinates and text styles are resolved by the original module.
// CSS container units preserve A4 proportions as the available width changes.
const mm = value => `${value*100/210}cqw`;
const pt = value => mm(value*25.4/72);
const radius = n => n >= 999 ? "9999px" : mm(n ?? 0);
const validPhoto = url => typeof url === "string" &&
  /^data:image\/(?:png|jpe?g|webp);base64,[a-z0-9+/]+=*$/i.test(url);

function picture(frame, source, style, alt) {
  const size = Math.max(1,style.imgZoom ?? 1);
  frame.style.overflow = "hidden";
  const image = document.createElement("img");
  image.alt = alt;
  image.src = source;
  Object.assign(image.style,{
    position:"absolute",width:`${100*size}%`,height:`${100*size}%`,
    left:`${-(size-1)*(style.imgX ?? 50)}%`,top:`${-(size-1)*(style.imgY ?? 50)}%`,
    objectFit:"cover",
  });
  frame.append(image);
}
function marker(list,index) {
  return list === "bullet" ? "• " : list === "dash" ? "– " : list === "number" ? `${index+1}. ` : "";
}

export function paintAuthoredCover(page, model) {
  page.classList.add("paper-cover-authored");
  page.style.backgroundColor = model.colors.bg;
  if (model.template==="klassisch") {
    const frame=document.createElement("div");
    frame.dataset.coverSurface="klassisch";
    frame.setAttribute("aria-hidden","true");
    Object.assign(frame.style,{position:"absolute",inset:mm(10),border:mm(25.4/96)+" solid "+model.colors.ink,opacity:".15",pointerEvents:"none"});
    page.append(frame);
  }
  if (["edel","edelDark"].includes(model.template)) {
    const frame=document.createElement("div");
    frame.dataset.coverSurface=model.template;
    frame.setAttribute("aria-hidden","true");
    Object.assign(frame.style,{position:"absolute",inset:"0",pointerEvents:"none"});
    for (const [inset,width,opacity] of (model.template==="edelDark" ? [[12,.6,.52],[15,.4,.28]] : [[12,.6,.5],[15,.4,.25]])) {
      const rail=document.createElement("div");
      Object.assign(rail.style,{position:"absolute",inset:mm(inset),border:mm(width*25.4/96)+" solid "+model.colors.accent,opacity:String(opacity)});
      frame.append(rail);
    }
    page.append(frame);
    paintEdelArt(page,model.edelSignatureArt);
  }
  if (model.verlaufGradient!==undefined) {
    const field=document.createElement("div");
    field.dataset.coverSurface="verlauf";
    field.setAttribute("aria-hidden","true");
    Object.assign(field.style,{position:"absolute",inset:"0",pointerEvents:"none",
      backgroundImage:`linear-gradient(${model.verlaufGradient}deg, ${model.colors.primary}, ${model.colors.secondary})`});
    page.append(field);
  }
  if (model.verlauf2Motifs) {
    // Main's registered CSS gradient and two soft white lights.
    // Use a self-contained SVG so the browser PDF captures the same blur.
    const [base,...lights]=model.verlauf2Motifs;
    const hex=(value,fallback)=>/^#[0-9a-f]{6}$/i.test(value ?? "") ? value : fallback;
    const warm=model.template==="verlauf3";
    const primary=hex(model.colors.primary,warm ? "#7b315d" : "#2447b8"),secondary=hex(model.colors.secondary,warm ? "#e77b52" : "#35b7c8"),accent=hex(model.colors.accent,warm ? "#f4bb8a" : "#9be7e5");
    const blend=warm ? .4717 : .36;
    const mixed="#"+[1,3,5].map(i=>Math.round(blend*parseInt(secondary.slice(i,i+2),16)+(1-blend)*parseInt(accent.slice(i,i+2),16)).toString(16).padStart(2,"0")).join("");
    const angle=base.angleDeg*Math.PI/180,dx=Math.sin(angle),dy=-Math.cos(angle),span=(Math.abs(dx)*210+Math.abs(dy)*297)/2;
    const filters=lights.map((m,i)=>'<filter id="light'+i+'" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="'+m.blurMm+'"/></filter>').join("");
    const blobs=lights.map((m,i)=>'<ellipse cx="'+(m.xFraction*210+m.widthFraction*105)+'" cy="'+(m.topMm+m.heightMm/2)+'" rx="'+m.widthFraction*105+'" ry="'+m.heightMm/2+'" fill="#fff" opacity="'+m.opacity+'" filter="url(#light'+i+')"/>').join("");
    const svg='<svg xmlns="http://www.w3.org/2000/svg" width="210" height="297" viewBox="0 0 210 297" color-interpolation-filters="sRGB"><defs><linearGradient id="g" gradientUnits="userSpaceOnUse" x1="'+(105-dx*span)+'" y1="'+(148.5-dy*span)+'" x2="'+(105+dx*span)+'" y2="'+(148.5+dy*span)+'"><stop offset="'+(warm ? 0 : 2)+'%" stop-color="'+primary+'"/><stop offset="'+(warm ? 72 : 68)+'%" stop-color="'+secondary+'"/><stop offset="100%" stop-color="'+mixed+'"/></linearGradient>'+filters+'</defs><rect width="210" height="297" fill="url(#g)"/>'+blobs+'</svg>';
    const field=document.createElement("img");
    field.dataset.coverSurface=model.template;
    field.alt="";
    field.setAttribute("aria-hidden","true");
    field.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(svg);
    Object.assign(field.style,{position:"absolute",inset:"0",width:"100%",height:"100%",pointerEvents:"none"});
    page.append(field);
  }
  if (model.petrolFade) {
    const field=document.createElement("div");
    field.dataset.coverSurface="colorful";
    field.setAttribute("aria-hidden","true");
    Object.assign(field.style,{position:"absolute",inset:"0 0 auto",height:mm(model.petrolFade.heightMm),
      background:model.petrolFade.background,pointerEvents:"none"});
    page.append(field);
  }
  if (["warm2","warm3"].includes(model.template)) {
    // The two visible Main fields share a clipped canopy.
    const layer=document.createElement("div");
    layer.dataset.coverSurface=model.template;
    layer.setAttribute("aria-hidden","true");
    const canopy=document.createElement("div");
    canopy.dataset.freshCoverField="primary";
    const corner=document.createElement("div");
    corner.dataset.freshCoverField="secondary";
    layer.style.setProperty("--cover-primary",model.colors.primary);
    layer.style.setProperty("--cover-secondary",model.colors.secondary);
    canopy.append(corner);
    layer.append(canopy);
    page.append(layer);
  }
  if (model.template==="orbit") {
    // Main's cover uses a single clipped 330 mm disc. Keep it separate from
    // the editable photo and text so no portrait placeholder is introduced.
    const disc=document.createElement("div");
    disc.dataset.coverSurface="orbit";
    disc.setAttribute("aria-hidden","true");
    Object.assign(disc.style,{position:"absolute",left:mm(-76),top:mm(-170),
      width:mm(330),height:mm(330),borderRadius:"50%",
      backgroundColor:model.colors.primary,pointerEvents:"none"});
    page.append(disc);
  }
  if (model.template==="horizon") {
    // Main's clipped navy canopy and two blurred color fields. A self-contained
    // image preserves the blur in both browser print and the direct PDF capture.
    const color=(value,fallback)=>typeof value==="string" && CSS.supports("color",value)
      ? value.replaceAll("&","&amp;").replaceAll('"',"&quot;").replaceAll("<","&lt;") : fallback;
    const navy=color(model.colors.primary,"#11233f");
    const blue=color(model.colors.secondary,"#2f6dff");
    const sky=color(model.colors.accent,"#6fc3ff");
    const art=document.createElement("img");
    art.dataset.coverSurface="horizon";
    art.alt="";
    art.setAttribute("aria-hidden","true");
    const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 210 108" color-interpolation-filters="sRGB">
      <defs>
        <clipPath id="cap"><path d="M0 0H210V36A72 72 0 0 1 138 108H0Z"/></clipPath>
        <linearGradient id="veil" gradientUnits="userSpaceOnUse" x1="11.4" y1="0" x2="215.7" y2="118">
          <stop stop-color="white" stop-opacity=".02"/><stop offset=".5" stop-color="white" stop-opacity=".16"/>
          <stop offset="1" stop-color="white" stop-opacity="0"/>
        </linearGradient>
        <filter id="blue" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="9"/></filter>
        <filter id="sky" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="8"/></filter>
      </defs><g clip-path="url(#cap)">
        <path d="M0 0H210V108H0Z" fill="${navy}"/>
        <path d="M0 0H210V108H0Z" fill="url(#veil)"/>
        <circle cx="166" cy="42" r="66" fill="${blue}" opacity=".82" filter="url(#blue)"/>
        <circle cx="117" cy="99" r="43" fill="${sky}" opacity=".38" filter="url(#sky)"/>
      </g></svg>`;
    art.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(svg);
    Object.assign(art.style,{position:"absolute",top:"0",left:"0",width:"100%",height:mm(108),pointerEvents:"none"});
    page.append(art);
  }
  if (model.template==="sunrise") {
    // Main's warm fields, kept in an SVG so browser capture includes the blur.
    const color=(value,fallback)=>typeof value==="string" && CSS.supports("color",value)
      ? value.replaceAll("&","&amp;").replaceAll('"',"&quot;").replaceAll("<","&lt;") : fallback;
    const primary=color(model.colors.primary,"#ff7a59");
    const secondary=color(model.colors.secondary,"#ffb27a");
    const accent=color(model.colors.accent,"#f4c76a");
    const art=document.createElement("img");
    art.alt="";
    art.dataset.coverSurface="sunrise";
    art.setAttribute("aria-hidden","true");
    const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 210 297" color-interpolation-filters="sRGB">
      <defs><linearGradient id="top" gradientUnits="userSpaceOnUse" x1="-10.5" y1="-17.4" x2="220.5" y2="90.4">
        <stop stop-color="white" stop-opacity=".03"/><stop offset="1" stop-color="white" stop-opacity=".24"/>
      </linearGradient><linearGradient id="bottom" gradientUnits="userSpaceOnUse" x1="-29.4" y1="223.2" x2="215.4" y2="302.8">
        <stop stop-color="white" stop-opacity=".08"/><stop offset=".48" stop-color="white" stop-opacity="0"/>
        <stop offset="1" stop-color="white" stop-opacity=".2"/>
      </linearGradient><filter id="peach" x="-50%" y="-50%" width="200%" height="200%">
        <feGaussianBlur stdDeviation="11"/>
      </filter></defs>
      <path d="M-12 -14H222V32.46A126.36 54.54 0 0 1 95.64 87H76.92A88.92 38.38 0 0 1 -12 48.62Z" fill="${primary}"/>
      <path d="M-12 -14H222V32.46A126.36 54.54 0 0 1 95.64 87H76.92A88.92 38.38 0 0 1 -12 48.62Z" fill="url(#top)"/>
      <rect x="97" y="-32" width="145" height="112" rx="56" fill="${secondary}" opacity=".7" filter="url(#peach)"/>
      <g opacity=".92" transform="rotate(-1.2 93 222)">
        <path d="M-29 240A122 18 0 0 1 93 222A122 24 0 0 1 215 246V304H-29Z" fill="${accent}"/>
        <path d="M-29 240A122 18 0 0 1 93 222A122 24 0 0 1 215 246V304H-29Z" fill="url(#bottom)"/>
      </g>
    </svg>`;
    art.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(svg);
    Object.assign(art.style,{position:"absolute",inset:"0 0 auto",width:"100%",height:"100%",pointerEvents:"none"});
    page.append(art);
  }
  if (model.template==="prism") {
    // Main clips the blue plane within the navy plane; reuse that
    // intersection from the native profile rather than a separate overlay.
    const art=document.createElement("img");
    art.dataset.coverSurface="prism";
    art.alt="";
    const shapes=(model.prismMotifs ?? []).map(({xMm,yMm,wMm,hMm,path,color})=>
      `<path d="${path}" fill="${/^#[0-9a-f]{6}$/i.test(color) ? color : "#172554"}" transform="translate(${xMm} ${yMm}) scale(${wMm/100} ${hMm/100})"/>`).join("");
    art.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="210" height="297" viewBox="0 0 210 297">${shapes}</svg>`);
    Object.assign(art.style,{position:"absolute",inset:"0",width:"100%",height:"100%",pointerEvents:"none"});
    page.append(art);
  }
  if (model.studio2Motifs) {
    const art=document.createElement("img");
    art.dataset.coverSurface="studio2";
    art.alt="";
    const shapes=model.studio2Motifs.map(({x,y,w,h,radius,angle,base,stops},i)=>{
      const fill=/^#[0-9a-f]{6}$/i.test(base) ? base : "#16243a";
      const a=angle*Math.PI/180,dx=Math.sin(a),dy=-Math.cos(a);
      const half=(Math.abs(dx)*w+Math.abs(dy)*h)/2;
      const gradient=stops.length ? `<defs><linearGradient id="studio2-g-${i}" gradientUnits="userSpaceOnUse"
        x1="${x+w/2-half*dx}" y1="${y+h/2-half*dy}" x2="${x+w/2+half*dx}" y2="${y+h/2+half*dy}">
        ${stops.map(s=>`<stop offset="${s.offsetPct}%" stop-color="#${s.color}"/>`).join("")}
        </linearGradient></defs>` : "";
      return gradient+`<path d="M${x},${y} h${w} v${h} h${radius-w} q-${radius},0 -${radius},-${radius} Z"
        fill="${stops.length ? `url(#studio2-g-${i})` : fill}"/>`;
    }).join("");
    art.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="210" height="297" viewBox="0 0 210 297">${shapes}</svg>`);
    Object.assign(art.style,{position:"absolute",inset:"0",width:"100%",height:"100%",pointerEvents:"none"});
    page.append(art);
  }
  if (model.studio3Motifs) {
    // The gold/teal field is clipped by the original sloped canopy.
    // SVG retains both gradient geometry and clipping in the PDF capture.
    const art=document.createElement("img");
    art.dataset.coverSurface="studio3";
    art.alt="";
    const color=(v)=>/^#[0-9a-f]{6}$/i.test(v) ? v : "#173d3a";
    const shapes=model.studio3Motifs.map(({x,y,w,h,radius=0,path,angle,tint,opacity,color:fill},i)=>{
      const clip=path ? `<path d="${path}" transform="translate(${x} ${y}) scale(${w/100} ${h/100})"/>`
        : `<path d="M${x},${y} h${w} v${h} h${radius-w} q-${radius},0 -${radius},-${radius} Z"/>`;
      const a=angle*Math.PI/180,dx=Math.sin(a),dy=-Math.cos(a);
      const half=(Math.abs(dx)*w+Math.abs(dy)*h)/2;
      return `<defs><clipPath id="studio3-${i}">${clip}</clipPath>
        <linearGradient id="studio3-g-${i}" gradientUnits="userSpaceOnUse"
         x1="${x+w/2-half*dx}" y1="${y+h/2-half*dy}" x2="${x+w/2+half*dx}" y2="${y+h/2+half*dy}">
          <stop stop-color="#fff" stop-opacity="${tint.opacity}"/>
          <stop offset="${tint.fadeAtPct}%" stop-color="#fff" stop-opacity="0"/>
        </linearGradient></defs>
        <g opacity="${opacity}" clip-path="url(#studio3-0)"><g clip-path="url(#studio3-${i})">
          <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${color(fill)}"/>
          <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#studio3-g-${i})"/>
        </g></g>`;
    }).join("");
    art.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="210" height="297" viewBox="0 0 210 297">${shapes}</svg>`);
    Object.assign(art.style,{position:"absolute",inset:"0",width:"100%",height:"100%",pointerEvents:"none"});
    page.append(art);
  }
  if (model.template==="edge") {
    // Use the native cover's cut-out corner path. The physical SVG gradient
    // shares Main's 135° direction without relying on capture of clip-path.
    const art=document.createElement("img");
    art.dataset.coverSurface="edge";
    art.alt="";
    const color=(v)=>/^#[0-9a-f]{6}$/i.test(v) ? v : "#182433";
    const shapes=(model.edgeMotifs ?? []).map(({xMm,yMm,wMm,hMm,path,color:fill,end})=>{
      if (!path) return `<rect x="${xMm}" y="${yMm}" width="${wMm}" height="${hMm}" fill="${color(fill)}"/>`;
      const half=(wMm+hMm)/4;
      return `<defs><linearGradient id="edge-signal" gradientUnits="userSpaceOnUse"
        x1="${xMm+wMm/2-half}" y1="${yMm+hMm/2-half}" x2="${xMm+wMm/2+half}" y2="${yMm+hMm/2+half}">
        <stop stop-color="${color(fill)}"/><stop offset="1" stop-color="${color(end)}"/>
        </linearGradient></defs><path d="${path}" transform="translate(${xMm} ${yMm}) scale(${wMm/100} ${hMm/100})" fill="none" id="edge-corner"/>
        <clipPath id="edge-clip"><use href="#edge-corner"/></clipPath>
        <rect x="${xMm}" y="${yMm}" width="${wMm}" height="${hMm}" fill="url(#edge-signal)" clip-path="url(#edge-clip)"/>`;
    }).join("");
    art.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="210" height="297" viewBox="0 0 210 297">${shapes}</svg>`);
    Object.assign(art.style,{position:"absolute",inset:"0",width:"100%",height:"100%",pointerEvents:"none"});
    page.append(art);
  }
  if (model.paperMotifs) {
    // Use the same rounded first-page fields as the native export.
    const field=document.createElement("div");
    field.dataset.coverSurface=model.template;
    field.setAttribute("aria-hidden","true");
    Object.assign(field.style,{position:"absolute",inset:"0",pointerEvents:"none"});
    for (const motif of model.paperMotifs) {
      const plane=document.createElement("div");
      Object.assign(plane.style,{position:"absolute",left:mm(motif.xMm),top:mm(motif.yMm),
        width:mm(motif.wMm),height:mm(motif.hMm),opacity:motif.opacity,backgroundColor:motif.color,
        ...(motif.end ? {backgroundImage:`linear-gradient(${motif.angle ?? 115}deg, ${motif.color}, ${motif.end})`} : {}),
        borderRadius:motif.radii?.map(mm).join(" ") ?? "0"});
      field.append(plane);
    }
    page.append(field);
  }
  if (model.template==="ledger") {
    // Ledger's original narrow warm index starts directly below the masthead.
    const field=document.createElement("div");
    field.dataset.coverSurface="ledger";
    field.setAttribute("aria-hidden","true");
    Object.assign(field.style,{position:"absolute",inset:"0",pointerEvents:"none"});
    for (const motif of model.ledgerMotifs ?? []) {
      const plane=document.createElement("div");
      Object.assign(plane.style,{position:"absolute",left:mm(motif.xMm),top:mm(motif.yMm),
        width:mm(motif.wMm),height:mm(motif.hMm),opacity:motif.opacity,backgroundColor:motif.color});
      field.append(plane);
    }
    page.append(field);
  }
  if (model.template==="cove") {
    // Same masthead and rounded end cap as Main's Cove cover.
    const masthead=document.createElement("div");
    masthead.dataset.coverSurface="cove";
    masthead.setAttribute("aria-hidden","true");
    const cap=document.createElement("div");
    Object.assign(masthead.style,{position:"absolute",inset:"0 0 auto",height:mm(54),
      backgroundColor:model.colors.primary,pointerEvents:"none"});
    Object.assign(cap.style,{position:"absolute",inset:"0 0 0 auto",width:mm(60),
      backgroundColor:model.colors.secondary,borderRadius:`0 0 0 ${mm(18)}`,opacity:.92});
    masthead.append(cap);
    page.append(masthead);
  }
  if (model.template==="ribbon") {
    const structural=document.createElement("div");
    structural.dataset.coverSurface="ribbon";
    structural.setAttribute("aria-hidden","true");
    const gold=document.createElement("div");
    Object.assign(structural.style,{position:"absolute",inset:"0 auto 0 0",width:mm(48),
      backgroundColor:model.colors.primary,pointerEvents:"none"});
    Object.assign(gold.style,{position:"absolute",left:mm(48),top:mm(28),width:mm(146),height:mm(58),
      backgroundColor:model.colors.secondary,borderRadius:`0 ${mm(29)} ${mm(29)} 0`});
    structural.append(gold);
    page.append(structural);
  }
  if (model.template==="violetPulse") {
    // Port Main's 250 × 118 mm rotated field with the original elliptical
    // lower corners and clipped 10 mm blur. Text and photo remain separate.
    const color=(key,fallback)=>typeof model.colors[key]==="string" && CSS.supports("color",model.colors[key])
      ? model.colors[key].replaceAll("&","&amp;").replaceAll('"',"&quot;").replaceAll("<","&lt;") : fallback;
    const primary=color("primary","#4338ca"), secondary=color("secondary","#7c3aed");
    const accent=color("accent","#d946ef");
    const art=document.createElement("img");
    art.dataset.coverSurface="violetPulse";
    art.alt="";
    const cap="M0 0H250V42.48A160 75.52 0 0 1 90 118H40A40 18.88 0 0 1 0 99.12Z";
    const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 210 125" color-interpolation-filters="sRGB">
      <defs><clipPath id="cap"><path d="${cap}"/></clipPath>
        <linearGradient id="veil" gradientUnits="userSpaceOnUse" x1="33" y1="-33" x2="217" y2="151">
          <stop stop-color="white" stop-opacity=".02"/><stop offset=".5" stop-color="white" stop-opacity=".18"/>
          <stop offset="1" stop-color="white" stop-opacity="0"/>
        </linearGradient>
        <filter id="blur" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="10"/></filter>
      </defs>
      <g transform="translate(105 -8) rotate(-3) translate(-125 0)" clip-path="url(#cap)">
        <path d="${cap}" fill="${primary}"/><path d="${cap}" fill="url(#veil)"/>
        <circle cx="193" cy="45" r="69" fill="${secondary}" opacity=".8" filter="url(#blur)"/>
        <circle cx="96" cy="108" r="46" fill="${accent}" opacity=".38" filter="url(#blur)"/>
      </g>
    </svg>`;
    art.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(svg);
    Object.assign(art.style,{position:"absolute",inset:"0 0 auto",width:"100%",height:mm(125),pointerEvents:"none"});
    page.append(art);
  }
  if (model.citrusCard) {
    // Match Main's permanent Citrus surface, independent of editable blocks.
    page.style.backgroundImage = `linear-gradient(155deg, ${model.colors.primary}, ${model.colors.secondary})`;
    const card = document.createElement("div");
    card.dataset.coverSurface = "citrus-card";
    card.setAttribute("aria-hidden","true");
    Object.assign(card.style,{
      position:"absolute",left:mm(14),width:mm(182),top:mm(model.citrusCard.topMm),
      height:mm(model.citrusCard.heightMm),borderRadius:mm(10),backgroundColor:model.colors.bg,
      pointerEvents:"none",
    });
    page.append(card);
  }
  for (const block of model.blocks) paintAuthoredBlock(page,model,block);
}

/** Same element painter used for all three authored paper surfaces. */
export function paintAuthoredBlock(page,model,block){
    const st = block.style;
    if (st.hidden) return;
    const el = document.createElement("div");
    if(!model.scope||model.scope==="cover"){
      el.dataset.coverBlock=block.id;el.dataset.coverKind=block.kind;el.dataset.coverShape=block.shape??"";el.dataset.coverRatioLocked=String(st.lockRatio??(["photo","image"].includes(block.kind)||block.shape==="circle"));
    }
    if(block.custom){el.dataset.freeElement=block.id;el.dataset.freeLabel=block.label??"Element";el.dataset.freeKind=block.kind;el.dataset.freeShape=block.shape??"";el.dataset.freeRatioLocked=String(st.lockRatio??(block.kind==="image"||block.shape==="circle"));}
    const layer = block.custom ? (st.layer === "back" ? 1 : 7) : 5;
    Object.assign(el.style,{
      position:"absolute",top:mm(block.y),left:mm(st.x),width:mm(st.w),
      zIndex:layer,opacity:st.opacity,boxSizing:"border-box",
      ...(model.template==="ribbon" && block.id==="eyebrow" ? {backgroundColor:model.colors.ink} : {}),
    });
    if (block.kind === "shape") {
      const stroke = st.strokeWidth ?? 0.8;
      const gradient = st.gradFrom && CSS.supports("color",st.gradFrom) && CSS.supports("color",st.gradTo)
        ? `linear-gradient(${st.gradAngle ?? 135}deg,${st.gradFrom} ${st.gradStart ?? 0}%,${st.gradTo} ${st.gradEnd ?? 100}%)` : null;
      const height = block.shape === "line" ? Math.max(stroke,0.2) : st.w*(st.ratio ?? 1);
      el.style.height = mm(height);
      if (block.shape === "path") {
        const ns = "http://www.w3.org/2000/svg";
        const svg = document.createElementNS(ns,"svg");
        svg.setAttribute("viewBox","0 0 100 100");
        svg.setAttribute("preserveAspectRatio","none");
        Object.assign(svg.style,{display:"block",width:"100%",height:"100%"});
        const path = document.createElementNS(ns,"path");
        path.setAttribute("d",block.path ?? "");
        path.style.fill = st.fill ?? "none";
        path.style.stroke = st.color;
        path.setAttribute("stroke-width",String(stroke/Math.max(st.w,1)*100));
        svg.append(path);
        el.append(svg);
      } else if (model.template==="neon" && /^decor-blob-(one|two|three)$/.test(block.id) &&
          block.shape==="circle" && stroke===0 && gradient &&
          /^#[0-9a-f]{6}$/i.test(st.gradFrom) && /^#[0-9a-f]{6}$/i.test(st.gradTo)) {
        // html2canvas can drop opacity on a translucent CSS gradient layer.
        // Use its own transparent SVG paint, with the same CSS angle,
        // rounded rectangle and stop positions, for web, print and direct PDF.
        const w=st.w,h=height,angle=(st.gradAngle ?? 135)*Math.PI/180;
        const dx=Math.sin(angle),dy=-Math.cos(angle);
        const span=(Math.abs(dx)*w+Math.abs(dy)*h)/2;
        const alpha=Math.max(0,Math.min(1,st.opacity ?? 1));
        const clamp=n=>Math.max(0,Math.min(100,n));
        const from=clamp(st.gradStart ?? 0),to=Math.max(from,clamp(st.gradEnd ?? 100));
        const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
          <defs><linearGradient id="fade" gradientUnits="userSpaceOnUse"
            x1="${w/2-dx*span}" y1="${h/2-dy*span}" x2="${w/2+dx*span}" y2="${h/2+dy*span}">
            <stop offset="${from}%" stop-color="${st.gradFrom}" stop-opacity="${alpha}"/>
            <stop offset="${to}%" stop-color="${st.gradTo}" stop-opacity="${alpha}"/>
          </linearGradient></defs>
          <rect width="${w}" height="${h}" rx="${Math.min(w,h)/2}" fill="url(#fade)"/>
        </svg>`;
        const art=document.createElement("img");
        art.alt="";
        art.dataset.coverPaint="neon-gradient";
        art.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(svg);
        Object.assign(art.style,{display:"block",width:"100%",height:"100%"});
        el.style.opacity="1";
        el.append(art);
      } else {
        if (gradient) el.style.backgroundImage = gradient;
        el.style.backgroundColor = block.shape === "line" ? st.color : (st.fill ?? "transparent");
        if (block.shape !== "line" && stroke > 0) el.style.border = `${mm(stroke)} solid ${st.color}`;
        el.style.borderRadius = block.shape === "circle" ? "9999px" : mm(st.bgRadius >= 999 ? 0 : st.bgRadius);
      }
    } else if (block.kind === "photo" || block.kind === "image") {
      const photo = block.kind === "photo";
      const src = photo ? model.photo : block.src;
      el.style.height = mm(st.w*(st.ratio ?? 1));
      el.style.borderRadius = radius(st.radius);
      if (validPhoto(src)) {
        picture(el,src,st,photo ? "Bewerbungsfoto" : "");
        if(photo&&model.photoFrameExplicit||block.custom&&st.borderWidth>0)el.dataset.explicitPhotoFrame="true";
        if (photo && model.photoFrame) {
          const width=st.borderWidth ?? model.photoFrame.widthMm;
          const gap=model.photoFrame.gapMm;
          if (width>0 && ["warm3","studio","neon","verlauf","verlauf2","verlauf3","klassisch","freundlich","edel","edelDark","blockig","welle","pastell"].includes(model.template)) {
            // The direct PDF renderer drops outer box shadows. Draw the
            // accent ring as an actual border behind the clipped photo.
            const ring=document.createElement("div");
            ring.dataset.coverPaint=`${model.template}-photo-ring`;
            ring.setAttribute("aria-hidden","true");
            const outset=gap+width;
            Object.assign(ring.style,{position:"absolute",left:mm(st.x-outset),top:mm(block.y-outset),
              width:mm(st.w+2*outset),height:mm(st.w*(st.ratio ?? 1)+2*outset),
              border:`${mm(width)} solid ${st.borderColor}`,borderRadius:radius(st.radius),
              boxSizing:"border-box",backgroundColor:model.colors.bg,opacity:st.opacity,zIndex:layer,
              pointerEvents:"none"});
            page.append(ring);
          } else if (width>0) el.style.boxShadow=
            `0 0 0 ${mm(gap)} ${model.colors.bg}, 0 0 0 ${mm(gap+width)} ${st.borderColor}`;
        } else if (st.borderWidth > 0) el.style.boxShadow = `0 0 0 ${mm(st.borderWidth)} ${st.borderColor}`;
      } else if (photo && model.initials && !src) {
        el.textContent = model.initials;
        if (["studio","brief","serioes","human","warm2","warm3","horizon","diagonal","violetPulse","ribbon","cove","sunrise","ledger","prism","gallery","edge","colorful","studio3","studio2","forestFlow","aurora","monoLuxe","glow","terracotta","neon","verlauf","verlauf2","verlauf3","klassisch","freundlich","edel","edelDark","blockig","welle","pastell"].includes(model.template) && st.borderWidth!==0)
          el.style.border=`${mm(25.4/96)} solid ${st.color}`;
        Object.assign(el.style,{
          display:"grid",placeItems:"center",color:st.color,backgroundColor:st.fill ?? "transparent",
          fontFamily:st.fontFamily,fontSize:pt(Math.max(14,st.w*0.42)*model.fontScale),
          fontWeight:Math.max(400,st.weight),
        });
      } else return;
    } else if (block.kind === "text") {
      if (!block.lines.length && !validPhoto(block.src)) return;
      Object.assign(el.style,{
        fontSize:pt(block.size),lineHeight:st.lineHeight,color:st.color,textAlign:st.align,
        fontWeight:st.weight,fontStyle:st.italic ? "italic" : "normal",
        textDecoration:st.underline ? "underline" : "none",textTransform:st.uppercase ? "uppercase" : "none",
        letterSpacing:`${st.tracking}em`,fontFamily:st.fontFamily,whiteSpace:st.whiteSpace ?? "pre-wrap",
        ...(st.textWrap ? {textWrap:st.textWrap} : {}),
        minHeight:mm(Math.max(st.h ?? 0,validPhoto(block.src) ? st.w*(st.ratio ?? 0.6) : 0)),
      });
      if (st.borderWidth > 0 || validPhoto(block.src)) {
        el.style.padding = `${mm(st.padY)} ${mm(st.padX)}`;
        el.style.borderRadius = mm(st.boxRadius ?? 0);
        if (st.borderWidth > 0) el.style.border = `${mm(st.borderWidth)} solid ${st.borderColor}`;
        if (validPhoto(block.src)) picture(el,block.src,st,"");
      }
      block.lines.forEach((line,i)=>{
        const row = document.createElement("div");
        if (block.inlinePrefix && i===0) {
          const {scale,lineHeight,trackingEm,afterMm}=block.inlinePrefix;
          Object.assign(row.style,{fontSize:`${scale}em`,lineHeight,letterSpacing:`${trackingEm}em`,
            textTransform:"uppercase",marginBottom:mm(afterMm)});
        }
        if (st.overflowWrap) row.style.overflowWrap=st.overflowWrap;
        if (validPhoto(block.src)) row.style.position = "relative";
        const text = st.bg ? document.createElement("span") : row;
        if (text !== row) {
          if(block.custom)text.dataset.freeBadge="true";
          Object.assign(text.style,{display:"inline-block",backgroundColor:st.bg,padding:`${mm(st.padY)} ${mm(st.padX)}`,borderRadius:radius(st.bgRadius)});
          row.append(text);
        }
        text.append(marker(st.list,i));
        for (const segment of line) {
          const span = document.createElement("span");
          span.textContent = segment.t;
          if(block.custom&&st.underline)span.style.textDecoration="underline";
          if (segment.color) span.style.color = segment.color;
          if (segment.weight) span.style.fontWeight = segment.weight;
          text.append(span);
        }
        el.append(row);
      });
    } else return;
    page.append(el);
}
