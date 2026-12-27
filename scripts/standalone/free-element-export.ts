import {textElement,shapeElement} from "../../src/lib/docx-next/elements";
import {wordFont} from "../../src/lib/docx-next/fonts";
import {color as hex} from "../../src/lib/docx-next/colors";
import type {Block} from "../../src/components/cover/types";
import type {DocBlock,DocumentPart,TextStyle} from "../../src/lib/docx-next/model";

type Rect={x:number;y:number;w:number;h:number};
export type FreeWitness=Rect & {id:string;part:"cover"|"cv"|"letter";page:number;badges:Rect[];overlappingText?:boolean;overlappingImage?:boolean};
export function captureStandaloneFreeElements(preview:HTMLElement):FreeWitness[]{
 const counts:Record<string,number>={};
 return [...preview.querySelectorAll<HTMLElement>(':scope > [data-document]')].flatMap(page=>{
  const part=page.dataset.document as FreeWitness["part"],index=(counts[part]??0)+1;counts[part]=index;
  const b=page.getBoundingClientRect(),scale=210/b.width;
  if(!Number.isFinite(scale))return [];
  const rect=(node:Element)=>{const r=node.getBoundingClientRect();return {x:(r.x-b.x)*scale,y:(r.y-b.y)*scale,w:r.width*scale,h:r.height*scale};};
  return [...page.querySelectorAll<HTMLElement>("[data-free-element]")].map(el=>{
   const box=rect(el);
   const overlappingText=el.dataset.freeKind==="text"&&(part==="cover"?[...page.querySelectorAll<HTMLElement>('[data-cover-kind="text"]')].filter(other=>other!==el).some(other=>{
     const range=document.createRange();range.selectNodeContents(other);return [...range.getClientRects()].some(r=>{const q={x:(r.x-b.x)*scale,y:(r.y-b.y)*scale,w:r.width*scale,h:r.height*scale};return q.w>0&&q.h>0&&Math.min(box.x+box.w,q.x+q.w)-Math.max(box.x,q.x)>.2&&Math.min(box.y+box.h,q.y+q.h)-Math.max(box.y,q.y)>.2;});
   }):(()=>{
     const intersects=(r:Rect)=>r.w>0&&r.h>0&&Math.min(box.x+box.w,r.x+r.w)-Math.max(box.x,r.x)>.2&&Math.min(box.y+box.h,r.y+r.h)-Math.max(box.y,r.y)>.2;
     const walker=document.createTreeWalker(page,NodeFilter.SHOW_TEXT);
     while(walker.nextNode()){
       const t=walker.currentNode,parent=t.parentElement;
       if(!parent||el.contains(parent)||!t.textContent?.trim())continue;
       const decorative=parent.closest("svg,script,style,[aria-hidden=true]");if(decorative&&decorative!==page&&page.contains(decorative))continue;
       const css=getComputedStyle(parent);if(css.visibility==="hidden"||css.display==="none")continue;
       const range=document.createRange();range.selectNodeContents(t);
       if([...range.getClientRects()].some(r=>intersects({x:(r.x-b.x)*scale,y:(r.y-b.y)*scale,w:r.width*scale,h:r.height*scale})))return true;
     }
     return false;
   })());
   const overlappingImage=el.dataset.freeKind==="text"&&[...page.querySelectorAll<HTMLImageElement>("img")].some(img=>{
     if(el.contains(img)||!/^data:image\/(png|jpe?g|webp|gif);base64,/i.test(img.src))return false;
     const owner=img.closest<HTMLElement>('[data-free-element],[data-cover-block],.cv-authored-photo')??img;
     const q=rect(owner);return q.w>0&&q.h>0&&Math.min(box.x+box.w,q.x+q.w)-Math.max(box.x,q.x)>.2&&Math.min(box.y+box.h,q.y+q.h)-Math.max(box.y,q.y)>.2;
   });
   return {id:el.dataset.freeElement!,part,page:index,...box,...(overlappingImage?{overlappingImage:true}:{}),badges:[...el.querySelectorAll("[data-free-badge]")].map(rect),...(overlappingText?{overlappingText:true}:{})};
  });
 });
}
type ResolvedBlock=Omit<Block,"lines"> & {size:number;y:number;lines:{t:string;color?:string;weight?:number}[][];style:Block["style"]&{layer?:"front"|"back"}};
const valid=(r:Rect,min=0)=>[r.x,r.y,r.w,r.h].every(Number.isFinite)&&r.x>=-.02&&r.y>=-.02&&r.w>min&&r.h>0&&r.x+r.w<=210.02&&r.y+r.h<=297.02;
const round=(v:number)=>Math.round(Math.max(0,v)*1000)/1000;
const bounded=(r:Rect)=>({x:round(r.x),y:round(r.y),w:Math.min(round(r.w),210-round(r.x)),h:Math.min(round(r.h),297-round(r.y))});
/** Use page-relative geometry actually painted by the browser. Text and
 * pictures remain independent Word objects, never a screenshot of a page.
 * Decorative shapes are rendered individually by the existing paint engine. */
export function standaloneFreeNativeBlocks(part:DocumentPart,blocks:ResolvedBlock[],witnesses:FreeWitness[],paper:string,targetPage=1,compatibilityWarnings?:string[]):DocBlock[]{
 const result:DocBlock[]=[];
 for(const b of blocks){
  const s=b.style;
  if(s.hidden||b.kind==="image"&&!b.src||b.kind==="text"&&!b.src&&!b.lines.some(line=>line.some(seg=>seg.t.trim())))continue;
  const id=part.id+".element:"+b.id;
  const raw=witnesses.find(w=>w.id===b.id&&w.part===part.id);
  const intersects=raw&&[raw.x,raw.y,raw.w,raw.h].every(Number.isFinite)&&raw.w>0&&raw.h>0&&raw.x<210&&raw.y<297&&raw.x+raw.w>0&&raw.y+raw.h>0;
  if(!raw||(!valid(raw)&&!(b.kind==="shape"&&intersects)))throw Error("Das Element «"+b.label+"» liegt ausserhalb des A4-Blatts. Verschiebe oder verkleinere es.");
  if(raw.page!==targetPage)throw Error("Das Element «"+b.label+"» liegt auf einer noch nicht geprüften Word-Folgeseite. PDF bleibt verfügbar.");
  // Existing decoration renderer already clips the original shape to A4,
  // preserving the ellipse/gradient instead of scaling into its intersection.
  const r=b.kind==="shape"&&!valid(raw)?Object.fromEntries(Object.entries({x:raw.x,y:raw.y,w:raw.w,h:raw.h}).map(([key,value])=>[key,Math.round(value*1000)/1000])) as Rect:bounded(raw);
  if(b.kind==="shape"){
   const native=shapeElement({...b,style:{...s,x:r.x,y:r.y,w:r.w,ratio:r.h/r.w}},id,{colors:{},color:hex,ink:"111111"});
   // For lines use the measured width and actual painted thickness.
   result.push({...native,xMm:r.x,yMm:r.y,widthMm:r.w,heightMm:r.h ,...(s.layer!=="back"?{standaloneForeground:true as const}:{})});
   continue;
  }
  if(b.kind==="image"&&b.src){
   if(s.opacity!==1&&!compatibilityWarnings)throw Error("Word unterstützt die Bilddeckkraft dieses Elements noch nicht. Wähle 100 % oder PDF.");
   if(s.opacity!==1)compatibilityWarnings?.push("Die Bildtransparenz wurde für Word übernommen.");
   result.push({kind:"image",id,source:b.src,alt:b.label,...(s.opacity!==1?{opacity:s.opacity}:{}),widthMm:r.w,maxHeightMm:r.h,placement:"free",coordinateOrigin:"page",wrapMode:"none",
    xMm:r.x,yMm:r.y,gapMm:0,...(s.layer==="back"?{standaloneBehindText:true as const}:{}),
    frame:{heightRatio:r.h/r.w,radiusMm:s.radius??0,zoom:s.imgZoom??1,xPct:s.imgX??50,yPct:s.imgY??50,borderWidthMm:s.borderWidth??0,borderColor:hex(s.borderColor??s.color,"111111")}});
   continue;
  }
  if(b.kind!=="text")continue;
  if(b.src){
   if(raw.overlappingText&&s.layer!=="back")throw Error("Das Hintergrundbild des Textfelds überdeckt anderen Text. Word kann diese Ebenen nicht sicher übernehmen. Verschiebe das Element oder verwende PDF.");
   if(s.opacity!==1&&!compatibilityWarnings)throw Error("Word unterstützt die Bilddeckkraft dieses Elements noch nicht. Wähle 100 % oder PDF.");
   if(s.opacity!==1)compatibilityWarnings?.push("Die Bildtransparenz wurde für Word übernommen.");
   // The native picture is separate from the text frame; do not flatten or
   // discard an uploaded background. The measured box owns both.
   const border=s.borderWidth??0,w=r.w-2*border,h=r.h-2*border;
   if(w<=0||h<=0)throw Error("Das Hintergrundbild des Textfelds ist für Word zu klein.");
   result.push({kind:"image",id:id+".background-image",source:b.src,alt:b.label,...(s.opacity!==1?{opacity:s.opacity}:{}),widthMm:w,maxHeightMm:h,placement:"free",coordinateOrigin:"page",wrapMode:"none",
    xMm:r.x+border,yMm:r.y+border,gapMm:0,standaloneBehindText:true,
    frame:{heightRatio:h/w,radiusMm:s.boxRadius??0,zoom:s.imgZoom??1,xPct:s.imgX??50,yPct:s.imgY??50,borderWidthMm:0,borderColor:hex(s.borderColor??s.color,"111111")}});
   if(!b.lines.some(line=>line.some(seg=>seg.t.trim())))continue;
  }
  if(s.layer==="back"){
   if(!compatibilityWarnings||raw.overlappingText||raw.overlappingImage)throw Error("Word unterstützt die Hintergrundebene für freien Text noch nicht. Wähle «Vor Text» oder PDF.");
   compatibilityWarnings.push("Freier Hintergrundtext wird in Word als normaler bearbeitbarer Text platziert.");
  }
  const context={fontScale:1,font:"Arial",colors:{},ink:"111111",paper:hex(paper,"FFFFFF"),color:hex,
   style:(_id:string,patch:Partial<TextStyle>={})=>({font:wordFont(s.font,"Arial"),sizePt:b.size,color:hex(s.color,"111111"),bold:false,italic:false,underline:false,...patch})};
  const native=textElement({...b,style:{...s,size:b.size}},id,context,{beforeMm:0,afterMm:0,keepNext:false,keepLines:true});
  if(!native.length)continue;
  const simpleBadge=raw.badges.length===1&&b.lines.length===1&&s.list==="none"&&native.length===1;
  const simplifyPills=!!s.bg&&!simpleBadge&&!!compatibilityWarnings;
  if(simplifyPills){
   compatibilityWarnings!.push("Mehrzeilige Textpillen werden in Word ohne den farbigen Hintergrund dargestellt.");
   // Preserve readability when the original pill used white text on dark fill.
   const rgb=hex(paper,"FFFFFF"),light=parseInt(rgb.slice(0,2),16)*.2126+parseInt(rgb.slice(2,4),16)*.7152+parseInt(rgb.slice(4,6),16)*.0722>145;
   for(const paragraph of native)for(const run of paragraph.runs)run.style.color=light?"111111":"FFFFFF";
  }
  if(s.bg&&!simplifyPills){
   // Main paints a separate shrink-to-text badge on each row. Use each
   // measured DOM badge, rather than painting the complete source field.
   if(raw.badges.length!==1||b.lines.length!==1||s.list!=="none"||native.length!==1)
    throw Error("Word unterstützt mehrzeilige freie Textpillen noch nicht. Wähle einen normalen Text oder PDF.");
   const badge=raw.badges[0];if(!valid(badge))throw Error("Die Textpille liegt ausserhalb des Blatts.");
   const q=bounded(badge);
   // Word's editable text frame is transparent, the background is
   // separately authored decoration at the actual badge size.
   result.push({kind:"decorative-shape",id:id+".badge",semanticText:false,shape:s.bgRadius>=999?"circle":"rect",xMm:q.x,yMm:q.y,widthMm:q.w,heightMm:q.h,radiusMm:s.bgRadius>=999?0:s.bgRadius,opacity:s.opacity,
    fill:{color:hex(s.bg,"FFFFFF")},stroke:{color:"000000",widthMm:0}});
   const available=Math.min(210-q.x-s.padX,Math.max(10,q.w-2*s.padX+2));
   result.push({kind:"paragraph-frame",id:id+".frame",xMm:q.x+s.padX,yMm:q.y+s.padY,widthMm:available,wrapMode:"none",paragraphs:native.map(p=>({...p,align:"left"}))});
  }else{
   const border=s.borderWidth??0,px=border>0||b.src?s.padX+border:0,py=border>0||b.src?s.padY+border:0;
   if(border>0)result.push({kind:"decorative-shape",id:id+".border",semanticText:false,shape:"rect",xMm:r.x,yMm:r.y,widthMm:r.w,heightMm:r.h,radiusMm:s.boxRadius??0,opacity:s.opacity,
    stroke:{color:hex(s.borderColor??s.color,"111111"),widthMm:border}});
   const width=r.w-2*px;
   if(width<10)throw Error("Das Textfeld «"+b.label+"» ist für Word zu schmal.");
   result.push({kind:"paragraph-frame",id:id+".frame",xMm:r.x+px,yMm:r.y+py,widthMm:width,wrapMode:"none",paragraphs:native});
  }
 }
 return result;
}


/** A measured, explicit Word break is the only safe owner for a later page.
 * Never manufacture an extra page to accommodate an otherwise free element. */
export function attachStandaloneInteriorFreeElements(part:DocumentPart,blocks:ResolvedBlock[],witnesses:FreeWitness[],paper:string,compatibilityWarnings?:string[]){
 const pages=new Map<number,ResolvedBlock[]>();
 for(const b of blocks){
   if(b.style.hidden||b.kind==="image"&&!b.src||b.kind==="text"&&!b.src&&!b.lines.some(l=>l.some(seg=>seg.t.trim())))continue;
   const w=witnesses.find(w=>w.id===b.id&&w.part===part.id);
   const page=w?.page??1;
   pages.set(page,[...(pages.get(page)??[]),b]);
 }
 for(const [page,items] of [...pages.entries()].sort((a,b)=>b[0]-a[0])){
   const native=standaloneFreeNativeBlocks(part,items,witnesses,paper,page,compatibilityWarnings);
   if(page===1){part.blocks.unshift(...native);continue;}
   const seams=part.blocks.flatMap((b,i)=>b.kind==="page-break"&&b.pageBreakBefore?[i]:[]);
   const seam=seams[page-2];
   if(seam===undefined||!native.length)throw Error("Das Element «"+items[0].label+"» liegt auf einer noch nicht geprüften Word-Folgeseite. PDF bleibt verfügbar.");
   part.blocks.splice(seam+1,0,...native);
 }
}
