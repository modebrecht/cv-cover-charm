import {clampShapeAxis} from "../../standalone/free-element-geometry.mjs";
import {coverCopyChoices,copyCoverElements} from "../../src/components/dossier/cover-element-copy";
import {lineText} from "../../src/components/cover/types";
import {newDrawnElement,newImageElement,newRuleElement,newShapeElement,newTextElement} from "../../src/components/cover/new-element";
import {buildCustomBlocks} from "../../src/components/cover/layouts-base";
import {coverTemplateSlots} from "../../src/components/cover/template-slots";
import {customKind,FONT_LABELS,type BlockStyle,type CustomField,type TemplateId} from "../../src/components/cover/types";
import {resolveColor} from "../../src/components/cover/layouts-base";
import {resolveLayout} from "../../src/components/cover/resolve";
import {FONT_STACKS} from "../../src/components/cover/types";
import {dossierInteriorColors} from "../../src/components/cover/fresh-template-registry";
import {defaultLetterColors} from "../../src/components/letter/types";
import {onColorRoles} from "../../src/components/cv/palette";
import {DOSSIER_PHOTO_SHAPES,dossierPhotoStyleFromBlockStyle,dossierPhotoPatchToBlockStyle,type DossierPhotoShape} from "../../src/lib/dossier-photo";
import {coverPdfDocumentFromSaved,cvPdfDocumentFromSaved,letterPdfDocumentFromSaved} from "../../src/lib/dossier-pdf-document";

type Scope="cover"|"cv"|"letter";
type Element = Omit<CustomField,"page"> & {page?:number};
type Overrides=Record<string,Partial<BlockStyle>&{layer?:"back"|"front"}>;
function state(project:any,scope:Scope){
 const document=project?.[scope];
 if(!document)return null;
 const template:TemplateId=scope==="cover"?document.template:document.design?.template;
 const fields:Element[]=scope==="cover"?document.customs??[]:scope==="cv"?document.elements??[]:document.design?.freeElements?.items??[];
 const styles:Overrides=scope==="cover"?document.layout?.[template]??{}:scope==="cv"?document.elementStyles??{}:document.design?.freeElements?.styles??{};
 const slots=coverTemplateSlots(template);
 return {document,template,fields,styles,slots};
}
function write(project:any,scope:Scope,v:NonNullable<ReturnType<typeof state>>,fields:Element[],styles:Overrides){
 const d=v.document;
 if(scope==="cover")return {...project,cover:{...d,customs:fields,layout:{...d.layout,[v.template]:styles}}};
 if(scope==="cv")return {...project,cv:{...d,elements:fields,elementStyles:styles,design:{...d.design,useElements:fields.length>0}}};
 return {...project,letter:{...d,design:{...d.design,freeElements:fields.length?{items:fields,styles}:undefined}}};
}
export function standaloneElementSettings(project:any,scope:Scope){
 const v=state(project,scope);if(!v)return null;
 const parsed=scope==="cover"?coverPdfDocumentFromSaved(v.document):scope==="cv"?cvPdfDocumentFromSaved(v.document):letterPdfDocumentFromSaved(v.document);
 if(!parsed)return null;
 const defaults=Object.fromEntries(v.slots.map(s=>[s.key,s.default]));
 const colors=scope==="cover"?(parsed as any).colors:scope==="cv"?dossierInteriorColors(v.template,{...defaults,...(parsed as any).design?.colors??{}}):{...defaults,...defaultLetterColors(v.template),...(parsed as any).design?.colors??{}};

 const blocks=scope==="cover"?(parsed as any).blocks:buildCustomBlocks(v.template,v.fields.map(({page:_page,...field})=>field),v.styles,v.slots);
 const font=scope==="cv"?(parsed as any).design?.font:null;
 const metrics=resolveLayout(blocks,scope==="cover"?(parsed as any).fontScale??1:1);
 return {scope,template:v.template,fields:v.fields,photoShapes:DOSSIER_PHOTO_SHAPES,coverLabels:scope==="cover"?{kontaktTitel:v.document.data?.labelKontakt??"",anTitel:v.document.data?.labelEmpfaenger??""}:undefined,enabled:scope!=="cv"||v.document.design?.useElements===true,slots:v.slots,colors,blocks:blocks.map((b:any)=>({...b,...(["photo","image"].includes(b.kind)?{photoShape:dossierPhotoStyleFromBlockStyle(b.style).shape}:{}),...(scope==="cover"&&b.kind==="text"?{standardTextSize:resolveLayout([b],1.2)[b.id]?.size??b.style.size}:{}),resolvedY:metrics[b.id]?.y??b.style.y,page:v.fields.find(f=>f.id===b.id)?.page??1,custom:v.fields.some(f=>f.id===b.id),style:font&&!v.styles[b.id]?.font?{...b.style,font}:b.style}))};
}
function stylePatch(raw:any,base:BlockStyle,kind:string,shape?:string,slots:string[]=[],scope:Scope="cv"){
 const target:any={};
 const number=(key:string,min:number,max:number)=>{
  if(typeof raw[key]==="number"&&Number.isFinite(raw[key]))target[key]=Math.round(Math.max(min,Math.min(max,raw[key]))*100)/100;
 };
 for(const k of ["italic","underline","uppercase","hidden","lockRatio","anchorBottom"])if(typeof raw[k]==="boolean")target[k]=raw[k];
 for(const k of ["color","fill","bg","borderColor","gradFrom","gradTo"]){
  const value=raw[k];
  if(value===null&&["fill","bg","gradFrom"].includes(k))target[k]=null;
  else if(typeof value==="string"&&(/^#[0-9a-f]{6}$/i.test(value)||slots.includes(value)))target[k]=value;
 }
 if(["left","center","right","justify"].includes(raw.align))target.align=raw.align;
 if(["none","bullet","dash","number"].includes(raw.list))target.list=raw.list;
 if(typeof raw.font==="string"&&Object.hasOwn(FONT_LABELS,raw.font))target.font=raw.font;
 if(["front","back"].includes(raw.layer))target.layer=raw.layer;
 for(const k of ["follows","above"])if(raw[k]===null)target[k]=null;
 number("size",5,72);number("weight",300,800);number("tracking",-.08,.6);number("lineHeight",.8,2.5);number("opacity",0,1);
 number("padX",0,15);number("padY",0,12);number("bgRadius",0,999);number("boxRadius",0,40);
 number("borderWidth",0,6);number("strokeWidth",0,6);number("radius",0,999);
 number("gradStart",0,100);number("gradEnd",0,100);number("gradAngle",0,360);
 number("gap",0,60);number("imgZoom",1,3);number("imgX",0,100);number("imgY",0,100);
 number("w",kind==="text"?(5):1,210);
 if(kind==="text"){number("h",0,297);number("ratio",.1,2);}else if(shape!=="line")number("ratio",.05,10);
 if(kind!=="text"&&shape!=="line"){
   const ratio=target.ratio??base.ratio??1;
   if((target.w!==undefined||target.ratio!==undefined)&&(target.w??base.w)*ratio>297)target.w=Math.max(1,Math.floor(297/ratio*100)/100);
 }
 const w=target.w??base.w, height=kind==="text"?(target.h??base.h??Math.max(5,base.size*base.lineHeight*.45)):shape==="line"?Math.max(.2,target.strokeWidth??base.strokeWidth??.8):w*(target.ratio??base.ratio??1);
 // Decorative geometry is deliberately allowed to bleed on every paper.
 // Preserve a visible piece and never normalise a stock overhang during resize.
 const roundPosition=(n:number)=>Math.round(n*10)/10;
 if(kind==="shape"){
   const changed=target.w!==undefined||target.ratio!==undefined||target.strokeWidth!==undefined;
   if(typeof raw.x==="number"&&Number.isFinite(raw.x))target.x=roundPosition(clampShapeAxis(raw.x,w,210,shape));
   else if(changed){const x=roundPosition(clampShapeAxis(base.x,w,210,shape));if(x!==base.x)target.x=x;}
   if(typeof raw.y==="number"&&Number.isFinite(raw.y))target.y=roundPosition(clampShapeAxis(raw.y,height,297,shape));
   else if(changed){const y=roundPosition(clampShapeAxis(base.y,height,297,shape));if(y!==base.y)target.y=y;}
 }else{
   if(typeof raw.x==="number"&&Number.isFinite(raw.x))target.x=roundPosition(Math.max(0,Math.min(210-w,raw.x)));
   if(typeof raw.y==="number"&&Number.isFinite(raw.y))target.y=roundPosition(Math.max(0,Math.min(297-height,raw.y)));
   if(target.w!==undefined&&target.x===undefined&&base.x+w>210)target.x=Math.max(0,210-w);
   if((target.w!==undefined||target.h!==undefined||target.ratio!==undefined)&&target.y===undefined&&base.y+height>297)target.y=Math.max(0,297-height);
 }
 return target;
}

export function standaloneCoverCopyChoices(project:any){
 const cover=coverPdfDocumentFromSaved(project?.cover);
 return coverCopyChoices(cover).map(b=>({id:b.id,label:b.label,description:b.kind==="image"?"Bild":b.kind==="shape"?(b.shape==="line"?"Linie":"Form"):b.lines.map(lineText).join(" ").trim()||"Textfeld"}));
}
export function editStandaloneElement(project:any,scope:Scope,action:any){
 const v=state(project,scope);if(!v)throw Error("Dieser Dossierteil fehlt.");
 const safeImage=(src:any)=>src===null||typeof src==="string"&&/^data:image\/(?:png|jpe?g|webp);base64,[a-z0-9+/]+=*$/i.test(src);
 let fields=v.fields,styles={...v.styles};
 const field=fields.find(f=>f.id===action.id);
 const coverLabel=scope==="cover"?({kontaktTitel:"labelKontakt",anTitel:"labelEmpfaenger"} as Record<string,string>)[action.id]:undefined;
 const block=standaloneElementSettings(project,scope)?.blocks.find(b=>b.id===action.id);
 let id=action.id;
 if(action.type==="import-cover"){
   if(scope==="cover"||!Array.isArray(action.ids))throw Error("Wähle einen anderen Dossierteil.");
   const cover=coverPdfDocumentFromSaved(project.cover);
   if(!cover)throw Error("Das Titelblatt fehlt.");
   const copies=copyCoverElements(cover,new Set(action.ids),fields);
   if(!copies.length)throw Error("Wähle mindestens ein Element.");
   fields=[...fields,...copies.map(({field})=>({...field,page:1}))];
   for(const copy of copies)styles[copy.field.id]=copy.style;
   id=copies[0].field.id;
 }else if(action.type==="photo-shape"&&block&&["photo","image"].includes(block.kind)&&DOSSIER_PHOTO_SHAPES.some(item=>item.id===action.shape)){
   const p=dossierPhotoPatchToBlockStyle({shape:action.shape as DossierPhotoShape},dossierPhotoStyleFromBlockStyle(block.style));
   styles[id]={...styles[id],...stylePatch(p,block.style,block.kind,block.shape,v.slots.map(s=>s.key),scope)};
 }else if(action.type==="cover-label"&&coverLabel&&block&&!field&&typeof action.value==="string"){
   return {project:{...project,cover:{...project.cover,data:{...project.cover.data,[coverLabel]:action.value.slice(0,120)}}},id};
 }else if(action.type==="restore-stock"&&scope==="cover"&&block&&!field){
   if(action.template!==v.template)throw Error("Die Vorlage wurde gewechselt.");
   if(action.style)styles[id]={...action.style};else delete styles[id];
 }else if(action.type==="add"){
  const existing=fields.map(({page:_page,...f})=>f);
  let next;
  if(action.kind==="image")next=newImageElement(existing);
  else if(action.kind==="rule")next=newRuleElement(existing);
  else if(action.kind==="path"){
   const points=action.points;
   if(!Array.isArray(points)||points.length<2||points.length>500||points.some(p=>!Number.isFinite(p.x)||!Number.isFinite(p.y)||p.x<0||p.x>210||p.y<0||p.y>297))throw Error("Zeichne eine Linie innerhalb des Blatts.");
   next=newDrawnElement(existing,points,2);
  }else if(["circle","rect","line"].includes(action.kind))next=newShapeElement(existing,action.kind);
  else if(action.kind==="pill"){
   // Keep Main's pill style, but never make a new pill white on white when
   // the last palette slot is paper. Choose a defined accent and readable ink.
   const slot=v.slots.find(s=>s.key==="primary")??v.slots.find(s=>s.key==="accent")??v.slots.find(s=>s.key!=="bg")??v.slots[0];
   next=newTextElement(existing,slot?.key??"accent");
   const palette=standaloneElementSettings(project,scope)?.colors??{};
   next.style={...next.style,color:onColorRoles(palette[slot?.key??"accent"]??slot?.default??"#334155").ink};
  }else next=newTextElement(existing);
  id=next.field.id;
  let fresh:Element={...next.field};
  if(scope!=="cover")fresh.page=Number.isInteger(action.page)&&action.page>=1?action.page:1;
  if(action.kind==="image"&&safeImage(action.src))fresh.src=action.src;
  fields=[...fields,fresh];
  if(next.style)styles[id]=next.style;
 }else if(action.type==="remove"&&field){
  fields=fields.filter(f=>f.id!==id);delete styles[id];
  // Cover overrides are kept per template. Remove only the deleted identity,
  // not other templates or fields; Undo can restore the recorded values.
  if(scope==="cover"){
   const result=write(project,scope,v,fields,styles);
   const layout=Object.fromEntries(Object.entries(result.cover.layout??{}).map(([template,overrides]:[string,any])=>{
    const next={...overrides};delete next[id];return [template,next];
   }));
   return {project:{...result,cover:{...result.cover,layout}},id:null};
  }
  id=null;
 }else if(action.type==="restore"){
  if(!action.field?.id||fields.some(f=>f.id===action.field.id))throw Error("Dieses Element ist bereits vorhanden.");
  id=action.field.id;fields=[...fields];fields.splice(Math.max(0,Math.min(fields.length,action.index??fields.length)),0,action.field);
  if(action.style)styles[id]=action.style;
  const result=write(project,scope,v,fields,styles);
  if(scope==="cover"&&action.allStyles){
   const layout={...result.cover.layout};
   for(const [template,style] of Object.entries(action.allStyles))layout[template]={...layout[template],[id]:style};
   return {project:{...result,cover:{...result.cover,layout}},id};
  }
  return {project:result,id};
 }else if(action.type==="reset"&&block){delete styles[id];}
 else if(action.type==="patch"&&block){
  if(field){
   const p=action.field??{},next:any={...field};
   if(typeof p.label==="string")next.label=p.label.slice(0,120);
   if(typeof p.text==="string"&&customKind(field as CustomField)==="text")next.text=p.text;
   if(Object.hasOwn(p,"src")&&(customKind(field as CustomField)==="image"||customKind(field as CustomField)==="text")){
    if(!safeImage(p.src))throw Error("Dieses Bild konnte nicht gelesen werden.");next.src=p.src;
   }
   if(scope!=="cover"&&Number.isInteger(p.page)&&p.page>=1&&p.page<=(scope==="cv"?2:100))next.page=p.page;
   fields=fields.map(f=>f.id===id?next:f);
  }
  const p=stylePatch(action.style??{},block.style,block.kind,block.shape,v.slots.map(s=>s.key),scope);
  styles[id]={...styles[id],...p};
 }else if(action.type==="remove"&&block){styles[id]={...styles[id],hidden:true};id=null;}
 else throw Error("Dieses Element ist nicht mehr vorhanden.");
 return {project:write(project,scope,v,fields,styles),id};
}

/** Resolve free elements against the same paper coordinate/font contract as Main. */
export function standaloneInteriorFreeElements(project:any,scope:"cv"|"letter"){
 const state=standaloneElementSettings(project,scope);if(!state)return null;
 const active=scope==="letter"||project.cv?.design?.useElements;
 const blocks=active?state.blocks.filter(b=>b.custom):[];
 // Anchors in the interior refer only to its independent element layer.
 const metrics=resolveLayout(blocks,1);
 const colors=state.colors;
 const resolve=(input:string|null|undefined)=>input?resolveColor(input,colors):null;
 return {scope,template:state.template,colors:{...colors,bg:scope==="cv"?project.cv?.design?.paperColor??colors.bg??"#ffffff":project.letter?.design?.paperColor??colors.bg??"#ffffff"},fontScale:1,
 blocks:blocks.map(b=>{const m=metrics[b.id],s=b.style;return {...b,y:m.y,size:m.size,
  style:{...s,fontFamily:FONT_STACKS[s.font as keyof typeof FONT_STACKS]??FONT_STACKS.sans,color:resolve(s.color),bg:resolve(s.bg),fill:resolve(s.fill),borderColor:resolve(s.borderColor??s.color),gradFrom:resolve(s.gradFrom),gradTo:resolve(s.gradTo??s.gradFrom)},
  lines:b.lines.map((l:any)=>typeof l==="string"?[{t:l}]:l.map((seg:any)=>({...seg,color:seg.color?resolve(seg.color):undefined})))};
 })};
}
