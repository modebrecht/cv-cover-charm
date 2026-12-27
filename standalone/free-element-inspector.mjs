import {shapeAxisBounds} from "./free-element-geometry.mjs";
// Framework-free editor for Main's portable custom fields and element overrides.
// All writes go through the shared model; controls never manufacture a second
// element schema or a screenshot-only document.
const labels={text:"Textfeld",pill:"Pille (Text)",image:"Bild",rule:"Trennlinie",circle:"Kreis",rect:"Rechteck",line:"Linie",path:"Freihand"};
const icons={text:"T",pill:"⬭",image:"▣",rule:"═",circle:"○",rect:"▭",line:"—",path:"✎"};
const node=(tag,cls,text)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(text!=null)el.textContent=text;return el;};
export function openCoverCopyDialog(scope,copyButton,choices,action,willReveal=false){
if(!choices.length)return;
  const box=node("dialog","dossier-confirm-dialog");box.id=scope+"-copy-dialog";
  const head=node("header"),heading=node("h2","","Freie Elemente vom Titelblatt"),close=node("button","dossier-close");
  heading.id=box.id+"-title";box.setAttribute("aria-labelledby",heading.id);close.type="button";close.setAttribute("aria-label","Schliessen");close.title="Schliessen";
  const ns="http://www.w3.org/2000/svg",icon=document.createElementNS(ns,"svg"),path=document.createElementNS(ns,"path");
  icon.setAttribute("viewBox","0 0 24 24");icon.setAttribute("fill","none");icon.setAttribute("stroke","currentColor");icon.setAttribute("stroke-width","2");icon.setAttribute("stroke-linecap","round");icon.setAttribute("aria-hidden","true");path.setAttribute("d","m18 6-12 12M6 6l12 12");icon.append(path);close.append(icon);
  close.addEventListener("click",()=>box.close());head.append(heading,close);
  const body=node("div","dossier-dialog-body");body.append(node("p","",`Wähle Elemente für das Dokument «${scope==="cv"?"Lebenslauf":"Motivationsschreiben"}». Das Titelblatt bleibt unverändert. Kopien sind unabhängig.`));
  const fieldset=node("fieldset","free-copy-choices"),legend=node("legend","","Elemente auswählen");fieldset.append(legend);
  const selectedIds=new Set();const footer=node("footer","dossier-dialog-actions"),cancel=node("button","","Abbrechen"),submit=node("button","","Kopieren");cancel.type=submit.type="button";submit.dataset.primary="";submit.disabled=true;
  for(const item of choices){const label=node("label","free-copy-choice"),check=node("input");check.type="checkbox";check.setAttribute("aria-label",item.label);check.value=item.id;
    const caption=node("span"),name=node("strong","",item.label),description=node("small","muted",item.description);caption.append(name,description);label.append(check,caption);fieldset.append(label);
    check.addEventListener("change",()=>{check.checked?selectedIds.add(item.id):selectedIds.delete(item.id);submit.disabled=!selectedIds.size;submit.textContent=selectedIds.size?selectedIds.size+" kopieren":"Kopieren";});
  }
  body.append(fieldset);if(willReveal)body.append(node("p","muted","Ausgeblendete Elemente im Lebenslauf werden beim Kopieren wieder sichtbar."));
  cancel.addEventListener("click",()=>box.close());submit.addEventListener("click",()=>{if(selectedIds.size){action({type:"import-cover",ids:[...selectedIds]});box.close();}});
  footer.append(cancel,submit);box.append(head,body,footer);document.body.append(box);
  box.addEventListener("close",()=>{box.remove();copyButton.focus({preventScroll:true});},{once:true});box.showModal();

}
export function mountFreeElementInspector(root,{scope,getState,getSelected,choose,action,draw,readImage,fontChoices,getUndo,announce,getCopyChoices}){
 const menuButton=node("button","free-add-button","+ Element ▾");menuButton.type="button";menuButton.id=scope+"-element-add";menuButton.setAttribute("aria-expanded","false");
 const menu=node("div","free-add-menu");menu.hidden=true;menu.setAttribute("aria-label","Elementtyp");
 for(const key of Object.keys(labels)){
  const b=node("button","",icons[key]+"  "+labels[key]);b.type="button";b.dataset.freeAdd=key;
  b.addEventListener("click",()=>{closeMenu();menuButton.focus({preventScroll:true});key==="path"?draw():action({type:"add",kind:key,...(scope==="letter"?{page:Math.min(getState()?.pageCount??1,getState()?.blocks.find(b=>b.id===getSelected())?.page??1)}:{})});});menu.append(b);
 }
 const closeMenu=()=>{menu.hidden=true;menuButton.setAttribute("aria-expanded","false");};
 menuButton.addEventListener("click",()=>{if(menu.hidden){menu.hidden=false;menuButton.setAttribute("aria-expanded","true");}else closeMenu();});
 const outside=e=>{if(!root.isConnected){document.removeEventListener("pointerdown",outside);return;}if(!root.contains(e.target))closeMenu();};document.addEventListener("pointerdown",outside);
 root.addEventListener("keydown",e=>{if(e.key==="Escape"&&!menu.hidden){e.stopPropagation();closeMenu();menuButton.focus({preventScroll:true});}});
 const list=node("div","free-element-list"),inspector=node("div","free-element-inspector"),undo=node("button","design-reset","Entfernen rückgängig machen");undo.type="button";undo.id=scope+"-element-undo";undo.addEventListener("click",()=>action({type:"undo"}));
 const copyButton=node("button","design-reset","Freie Elemente vom Titelblatt");copyButton.type="button";copyButton.id=scope+"-copy-cover";copyButton.hidden=true;
 if(scope!=="cover"&&getCopyChoices)copyButton.addEventListener("click",()=>openCoverCopyDialog(scope,copyButton,getCopyChoices(),action,scope==="cv"&&getState()?.fields.length&&!getState()?.enabled));
 root.replaceChildren(menuButton,menu,copyButton,list,undo,inspector);
 let focusId=null,lastSelected=null;
 function refresh(){
  const state=getState();if(!state)return;
  const scroll=root.closest("[data-editor-form-scroll]"),top=scroll?.scrollTop??0;
  focusId=root.contains(document.activeElement)?document.activeElement.id:null;
  const selected=getSelected(),block=state.blocks.find(b=>b.id===selected);
  const same=selected===lastSelected,stockWasOpen=list.querySelector(".free-stock-list")?.open;
  const groupStates=same?new Map([...inspector.querySelectorAll(".free-inspector-group")].map(d=>[d.querySelector(":scope > summary")?.textContent,d.open])):new Map();
  lastSelected=selected;
  const fields=state.fields??[];
  const makeChoice=(id,label,icon)=>{
    const b=node("button","free-element-choice");b.type="button";b.dataset.freeChoice=id;b.id=scope+"-free-choice-"+id;
    const glyph=node("span","free-choice-icon",icon);glyph.setAttribute("aria-hidden","true");
    b.append(glyph,node("span","free-choice-label",label));b.setAttribute("aria-pressed",String(selected===id));b.addEventListener("click",()=>choose(id));return b;
  };
  list.replaceChildren();undo.hidden=!getUndo();copyButton.hidden=scope==="cover"||!getCopyChoices?.().length;
  if(!fields.length)list.append(node("small","muted","Noch keine eigenen Elemente. Füge Text, Bilder oder Formen hinzu."));
  for(const field of fields)list.append(makeChoice(field.id,field.label||"Eigenes Element",icons[field.kind]??icons[field.shape]??"•"));
  if(scope==="cover"){
   const stock=node("details","free-stock-list"),caption=node("summary","","Vorlagenelemente"),grid=node("div","free-stock-grid");
   const isStock=state.blocks.some(b=>!b.custom&&b.id===selected);
   stock.open=same?(stockWasOpen??isStock):isStock||!!stockWasOpen;stock.append(caption,grid);
   for(const item of state.blocks.filter(b=>!b.custom)){
    grid.append(makeChoice(item.id,item.label+(item.style.hidden?" (ausgeblendet)":""),item.kind==="photo"?"▣":icons[item.shape]??icons[item.kind]??"•"));
   }
   list.append(stock);
  }
  inspector.replaceChildren();
  if(!block){if(fields.length)inspector.append(node("small","muted","Wähle ein Element in der Liste oder direkt auf dem Blatt."));if(scroll)scroll.scrollTop=top;if(focusId)document.getElementById(focusId)?.focus({preventScroll:true});return;}
  const field=fields.find(f=>f.id===block.id),s=block.style,part=scope+"-element-";
  const patch=(style,field)=>action({type:"patch",id:block.id,style,field});
  const header=node("div","free-inspector-heading"),title=node("strong","",block.label),close=node("button","free-close","×");
  close.type="button";close.setAttribute("aria-label","Element abwählen");close.addEventListener("click",()=>{choose(null);(document.getElementById(scope+"-free-choice-"+block.id)??menuButton).focus({preventScroll:true});});header.append(title,close);inspector.append(header);
  function group(text){
   const details=node("details","free-inspector-group"),summary=node("summary","",text),box=node("div","free-inspector-controls");
   details.open=groupStates.get(text)??true;details.append(summary,box);inspector.append(details);return box;
  }
  function label(parent,key,text,el){const l=node("label","free-control"),caption=node("span","",text);el.id=part+key;l.htmlFor=el.id;l.append(caption,el);parent.append(l);return el;}
  function number(parent,key,text,value,min,max,step=1,commit=(v)=>patch({[key]:v})){
   const i=node("input");i.type="number";i.min=min;i.max=max;i.step=step;i.value=Number.isFinite(value)?Math.round(value*100)/100:min;
   label(parent,key,text,i);i.addEventListener("change",()=>{if(i.value.trim()&&Number.isFinite(Number(i.value)))commit(Number(i.value));else i.value=value;});
   i.addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();i.blur();}if(e.key==="Escape"){e.preventDefault();i.value=value;i.blur();}});return i;
  }
  function select(parent,key,text,value,options,commit=(v)=>patch({[key]:v})){
   const i=node("select");for(const [v,t] of options){const o=node("option","",t);o.value=v;i.append(o);}i.value=value??"";label(parent,key,text,i);i.addEventListener("change",()=>commit(i.value));return i;
  }
  function toggle(parent,key,text,value,commit=(v)=>patch({[key]:v})){
   const b=node("button","free-toggle",text);b.type="button";b.id=part+key;b.setAttribute("aria-pressed",String(!!value));b.addEventListener("click",()=>commit(!value));parent.append(b);
  }
  function color(parent,key,text,value,nullable=false){
   const allowed=state.slots.map(slot=>[slot.key,slot.label??slot.name??slot.key]);
   const choices=[...(nullable?[["","Ohne"]]:[]),...allowed,["custom","Eigene Farbe"]];
   const raw=value??(nullable?"":"#111111"),custom=typeof raw==="string"&&raw.startsWith("#");
   const row=node("div","free-color-control");parent.append(row);
   const selectEl=select(row,key+"-slot",text,custom?"custom":raw,choices,v=>patch({[key]:v==="custom"?(state.colors[raw]||raw||"#111111"):v||null}));
   const i=node("input");i.type="color";i.value=/^#[0-9a-f]{6}$/i.test(raw)?raw:/^#[0-9a-f]{6}$/i.test(state.colors[raw])?state.colors[raw]:"#111111";i.id=part+key;i.setAttribute("aria-label",text+" frei wählen");i.addEventListener("change",()=>patch({[key]:i.value}));row.append(i);
   if(!raw)i.disabled=true;
  }
  if(field){
   const content=group("Inhalt");
   const name=node("input");name.value=field.label;label(content,"label","Bezeichnung",name);name.addEventListener("change",()=>patch({}, {label:name.value}));
   if(block.kind==="text"){
    const text=node("textarea");text.rows=3;text.value=field.text;label(content,"text","Text",text);text.addEventListener("change",()=>patch({}, {text:text.value}));
   }
   if(block.kind==="image"||block.kind==="text"){
    if(field.src){const img=node("img","free-image-thumb");img.src=field.src;img.alt="Bildvorschau";content.append(img);}
    const b=node("button","",field.src?"Bild ersetzen":"Bild auswählen");b.type="button";const picker=node("input");picker.type="file";picker.id=part+"image-file";picker.accept="image/jpeg,image/png,image/webp";picker.hidden=true;
    b.addEventListener("click",()=>picker.click());picker.addEventListener("change",async()=>{const f=picker.files?.[0];picker.value="";if(!f)return;try{const src=await readImage(f,block.id);if(src&&getState()?.fields.some(x=>x.id===block.id))action({type:"patch",id:block.id,field:{src}});}catch(e){announce(e.message+" Das bisherige Bild bleibt erhalten.");}});
    content.append(b,picker);if(block.kind==="text"){
     content.append(node("small","muted","Das Bild liegt hinter dem Text. Ohne Text bleibt nur das Bild sichtbar."));
     if(field.src){number(content,"ratio","Bildhöhe (Verhältnis zur Breite)",s.ratio??.6,.1,2,.05);
     number(content,"imgZoom","Bildzoom",s.imgZoom??1,1,3,.05);number(content,"imgX","Ausschnitt horizontal (%)",s.imgX??50,0,100,1);number(content,"imgY","Ausschnitt vertikal (%)",s.imgY??50,0,100,1);}
    }
    if(field.src){const clear=node("button","design-reset","Bild leeren");clear.type="button";clear.addEventListener("click",()=>patch({}, {src:null}));content.append(clear);}
   }
  }
  if(scope==="cover"&&!field&&Object.hasOwn(state.coverLabels??{},block.id)){
   const content=group("Inhalt"),input=node("input");input.type="text";input.maxLength=120;input.value=state.coverLabels[block.id];
   const firstLine=block.lines?.[0];input.placeholder=(typeof firstLine==="string"?firstLine:Array.isArray(firstLine)?firstLine.map(x=>x.t??x).join(""):"")||block.label;
   label(content,"stock-label","Beschriftung",input);
   input.addEventListener("change",()=>action({type:"cover-label",id:block.id,value:input.value}));
   const reset=node("button","design-reset","Standard");reset.type="button";reset.disabled=!input.value;
   reset.addEventListener("click",()=>action({type:"cover-label",id:block.id,value:""}));content.append(reset);
  }
  const geometry=group("Position und Grösse");
  const shape=block.shape,hasTextImage=block.kind==="text"&&!!field?.src,ratio=s.ratio??(hasTextImage?.6:1),locked=s.lockRatio??(block.kind==="image"||shape==="circle");
  const shapeHeight=shape==="line"?Math.max(.2,s.strokeWidth??.8):s.w*ratio;
  const xBounds=block.kind==="shape"?shapeAxisBounds(s.w,210,shape):{min:0,max:210};
  const yBounds=block.kind==="shape"?shapeAxisBounds(shapeHeight,297,shape):{min:0,max:297};
  number(geometry,"x","Von links (mm)",s.x,xBounds.min,xBounds.max,.1);
  number(geometry,"y","Von oben (mm)",block.resolvedY??s.y,yBounds.min,yBounds.max,.1,v=>patch({y:v,follows:null,above:null,anchorBottom:false}));
  if(block.kind==="shape"){const hint=node("small","muted","Formen können über den Rand ragen. Der überstehende Teil wird abgeschnitten.");hint.style.gridColumn="1/-1";geometry.append(hint);}
  number(geometry,"w","Breite (mm)",s.w,block.kind==="text"?(5):1,210,.5,v=>patch({w:v,...((block.kind!=="text"||hasTextImage)&&!locked&&shape!=="line"?{ratio:s.w*ratio/v}:{})}));
  if(shape!=="line"&&(block.kind!=="text"||hasTextImage))number(geometry,"height","Höhe (mm)",s.w*ratio,1,297,.5,v=>patch(locked?{w:v/ratio}:{ratio:v/s.w}));
  if(block.kind==="text")number(geometry,"h","Mindesthöhe (mm)",s.h??0,0,297,.5);
  if((block.kind!=="text"||hasTextImage)&&shape!=="line")toggle(geometry,"lockRatio","Proportionen sperren",locked);
  if(scope!=="cover")number(geometry,"page","Seite",block.page,1,Math.max(block.page,state.pageCount??1),1,v=>patch({}, {page:Math.round(v)}));
  if(block.kind==="text"){
   const text=group("Schrift und Text");
   select(text,"font","Schriftart",s.font,fontChoices);
   if(scope==="cover"){
    const actual=state.renderedTextSizes?.[block.id],standard=block.standardTextSize;
    const factor=Number.isFinite(actual)&&Number.isFinite(standard)&&standard>0?actual/standard:1;
    const effective=s.size*factor,change=v=>patch({size:v/factor});
    const control=number(text,"size","Schriftgrösse (pt)",effective,5*factor,72*factor,.5,change);
    control.dataset.baseSize=String(s.size);control.dataset.sizeFactor=String(factor);
    const buttons=node("div","free-gradient-presets");buttons.setAttribute("role","group");buttons.setAttribute("aria-label","Schriftgrösse anpassen");
    for(const [delta,caption,aria] of [[-1,"A−","Kleiner"],[1,"A+","Grösser"]]){
     const b=node("button","free-toggle",caption);b.type="button";b.setAttribute("aria-label",aria);b.addEventListener("click",()=>change(Math.max(5*factor,Math.min(72*factor,Math.round((effective+delta)*2)/2))));buttons.append(b);
    }
    text.append(buttons);
    if(Number.isFinite(actual)){const hint=node("small","muted","Auf dem Blatt: "+(Math.round(actual*10)/10)+" pt");hint.id=part+"actual-size";text.append(hint);}
   }else {
    const max=72;
    number(text,"size","Schriftgrösse (pt)",s.size,5,max,.5);
    {
     const buttons=node("div","free-gradient-presets");buttons.setAttribute("role","group");buttons.setAttribute("aria-label","Schriftgrösse anpassen");
     for(const [delta,caption,aria] of [[-1,"A−","Kleiner"],[1,"A+","Grösser"]]){
      const b=node("button","free-toggle",caption);b.type="button";b.setAttribute("aria-label",aria);b.addEventListener("click",()=>patch({size:Math.max(5,Math.min(max,Math.round((s.size+delta)*2)/2))}));buttons.append(b);
     }text.append(buttons);
    }
   }
   toggle(text,"bold","Fett",s.weight>=600,v=>patch({weight:v?700:400}));toggle(text,"italic","Kursiv",s.italic);toggle(text,"underline","Unterstrichen",s.underline);toggle(text,"uppercase","Grossbuchstaben",s.uppercase);
   select(text,"align","Ausrichtung",s.align,[["left","Linksbündig"],["center","Zentriert"],["right","Rechtsbündig"],["justify","Blocksatz"]]);
   select(text,"list","Aufzählung",s.list,[["none","Ohne"],["bullet","•"],["dash","–"],["number","1."]]);
   number(text,"lineHeight","Zeilenhöhe",s.lineHeight,.8,2.5,.05);number(text,"tracking","Laufweite",s.tracking,-.08,.6,.01);
   color(text,"color","Textfarbe",s.color);color(text,"bg","Hervorhebung",s.bg,true);
   if(s.bg){number(text,"padX","Innenabstand horizontal",s.padX,0,15,.5);number(text,"padY","Innenabstand vertikal",s.padY,0,12,.5);number(text,"bgRadius","Eckenradius (999 = Pille)",s.bgRadius,0,999,1);}
  }
  if(block.kind==="shape"){
   const style=group("Form und Farbe");if(shape!=="line")color(style,"fill","Füllung",s.fill,true);
   color(style,"color","Linienfarbe",s.color);number(style,"strokeWidth","Linienstärke (mm)",s.strokeWidth??.8,0,6,.1);
   if(shape==="rect")number(style,"bgRadius","Eckenradius",s.bgRadius??0,0,40,.5);
   if(shape!=="line"){color(style,"gradFrom","Verlauf Startfarbe",s.gradFrom,true);if(s.gradFrom){color(style,"gradTo","Endfarbe",s.gradTo??s.gradFrom);number(style,"gradStart","Startpunkt (%)",s.gradStart??0,0,100);number(style,"gradEnd","Endpunkt (%)",s.gradEnd??100,0,100);number(style,"gradAngle","Richtung (°)",s.gradAngle??135,0,360,5);const presets=node("div","free-gradient-presets");presets.setAttribute("role","group");presets.setAttribute("aria-label","Voreingestellte Verlaufsrichtung");for(const [angle,icon] of [[0,"↑"],[90,"→"],[135,"↘"],[180,"↓"],[225,"↙"]]){const b=node("button","free-toggle",icon);b.type="button";b.setAttribute("aria-label",angle+"°");b.setAttribute("aria-pressed",String((s.gradAngle??135)===angle));b.addEventListener("click",()=>patch({gradAngle:angle}));presets.append(b);}style.append(presets);}}
  }
  if(block.kind==="image"||block.kind==="photo"||block.kind==="text"){
   const frame=group("Rahmen");
   if(["photo","image"].includes(block.kind)){
    const form=node("div","photo-style-options");form.setAttribute("role","group");form.setAttribute("aria-label","Fotoform");
    for(const {id,label} of state.photoShapes??[]){const b=node("button","free-toggle",label);b.type="button";b.id=part+"photo-shape-"+id;b.setAttribute("aria-pressed",String(block.photoShape===id));b.addEventListener("click",()=>action({type:"photo-shape",id:block.id,shape:id}));form.append(b);}frame.append(form);
    const borderOptions=node("div","photo-style-options");borderOptions.setAttribute("role","group");borderOptions.setAttribute("aria-label","Fotorahmen");
    for(const [value,label] of [[0,"Ohne"],[.3,"Mit"]]){const b=node("button","free-toggle",label);b.type="button";b.setAttribute("aria-pressed",String(value===0?!(s.borderWidth??0):!!s.borderWidth));b.addEventListener("click",()=>patch({borderWidth:value===0?0:s.borderWidth||.3}));borderOptions.append(b);}frame.append(borderOptions);
   }
   number(frame,"borderWidth","Rahmenstärke (mm)",s.borderWidth??0,0,6,.1);color(frame,"borderColor","Rahmenfarbe",s.borderColor??s.color);
   number(frame,["image","photo"].includes(block.kind)?"radius":"boxRadius","Eckenradius",["image","photo"].includes(block.kind)?s.radius??0:s.boxRadius??0,0,["image","photo"].includes(block.kind)?999:40,.5);
   if(["image","photo"].includes(block.kind)){number(frame,"imgZoom","Zoom",s.imgZoom??1,1,3,.05);number(frame,"imgX","Ausschnitt horizontal (%)",s.imgX??50,0,100,1);number(frame,"imgY","Ausschnitt vertikal (%)",s.imgY??50,0,100,1);{
     const reset=node("button","design-reset","Ausschnitt zurücksetzen");reset.type="button";reset.addEventListener("click",()=>patch({imgZoom:1,imgX:50,imgY:50}));frame.append(reset);
    }}
  }
  const layer=group("Ebene");if(block.custom)select(layer,"layer","Position zur Schrift",s.layer??"front",[["front","Vor Text"],["back","Hinter Text"]]);
  number(layer,"opacity","Deckkraft (%)",100*(s.opacity??1),0,100,1,v=>patch({opacity:v/100}));
  if(s.follows||s.above||s.anchorBottom){const b=node("button","design-reset","Bindung lösen");b.type="button";b.addEventListener("click",()=>patch({y:block.resolvedY??s.y,follows:null,above:null,anchorBottom:false}));layer.append(b);}
  const end=node("div","free-element-actions");
  const reset=node("button","design-reset","Element zurücksetzen");reset.type="button";reset.id=part+"reset";reset.addEventListener("click",()=>action({type:"reset",id:block.id}));
  const remove=node("button","design-reset",block.custom?"Entfernen":s.hidden?"Einblenden":"Ausblenden");remove.type="button";remove.id=part+"remove";remove.addEventListener("click",()=>!block.custom&&s.hidden?patch({hidden:false}):action({type:"remove",id:block.id}));
  end.append(reset,remove);inspector.append(end);
  if(scroll)scroll.scrollTop=top;
  if(focusId)document.getElementById(focusId)?.focus({preventScroll:true});
 }
 root.refresh=refresh;refresh();
}
