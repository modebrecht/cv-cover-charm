// Saved shape, defaults and ordering follow src/components/cv/types.ts.
// Merely opening the editor does not rewrite an imported dossier.
import {CV_LISTS,editCvList} from "./project.mjs";
const own=(o,k)=>Object.hasOwn(o,k);
const fixed=Object.keys(CV_LISTS);
const familyKey="custom:familie";
const dated={zeit:"Zeitraum",titel:"Titel",ort:"Schule, Betrieb oder Ort",beschreibung:"Ergänzung (optional)"};
const familyFields={titel:"Bezug",ort:"Name / Beruf",beschreibung:"Ergänzung (optional)"};
export const DEFAULT_ROW_LAYOUT=Object.freeze({direction:"inline",showColons:true,aligned:true,columnGapMm:2,rowGapMm:2});
export function familyRowLayout(v){
  const gap=x=>typeof x==="number"&&Number.isFinite(x)?Math.max(0,Math.min(8,x)):2;
  return {direction:"inline",showColons:v?.showColons!==false,aligned:v?.aligned!==false,columnGapMm:gap(v?.columnGapMm),rowGapMm:gap(v?.rowGapMm)};
}
const makeFamily=()=>({id:"familie",title:"Familie",preset:"familie",entries:[{id:"familie-eintrag",zeit:"",titel:"",ort:"",beschreibung:""}]});
const customKey=s=>"custom:"+s.id;
const validId=s=>typeof s?.id==="string"&&s.id.trim()!=="";
const family=s=>s.id==="familie"||s.preset==="familie";
const normalizedSections=data=>{
 const sections=Array.isArray(data.customSections)?data.customSections:[];
 return sections.some(s=>s.id==="familie")?sections.map(s=>s.id==="familie"&&s.preset!=="familie"?{...s,preset:"familie"}:s):[...sections,makeFamily()];
};
function fallback(sections){const keys=sections.filter(validId).map(customKey);return ["person",...(keys.includes(familyKey)?[familyKey]:[]),...fixed,...keys.filter(k=>k!==familyKey)];}
export function rubricOrder(data,{virtualFamily=false}={}){
 const sections=virtualFamily?normalizedSections(data):(data.customSections??[]);
 const defaults=fallback(sections),available=new Set(defaults);
 if(!virtualFamily)return [...new Set([...(data.sectionOrder??[]).filter(k=>available.has(k)),...defaults])];
 const oldDefault=["person",...fixed,...(data.customSections??[]).filter(validId).map(customKey)];
 const saved=data.sectionOrder??oldDefault;
 const legacy=saved.length===oldDefault.length&&saved.every((k,i)=>k===oldDefault[i]);
 const order=legacy?defaults:[...new Set([...saved.filter(k=>available.has(k)),...defaults])];
 if(virtualFamily&&!saved.includes(familyKey)&&order.includes(familyKey)){
  const without=order.filter(k=>k!==familyKey);const i=without.indexOf("person")+1;
  without.splice(i,0,familyKey);return without;
 }
 return order;
}
export function cvRubrics(project){
 const data=project?.cv?.data??{},sections=normalizedSections(data),order=rubricOrder(data,{virtualFamily:true});
 return order.filter(k=>k!=="person").map(key=>{
   const s=sections.find(s=>customKey(s)===key);
   if(s)return {key,title:s.title||"Weitere Angaben",fields:family(s)?familyFields:dated,rows:s.entries??[],family:family(s),fixed:s.id==="familie",custom:true,hidden:data.hidden?.[key]===true,rowLayout:familyRowLayout(s.rowLayout)};
   const [label,fields]=CV_LISTS[key];
   return {key,title:data.labels?.[key]||label,fields,rows:data[key]??[],custom:false,hidden:data.hidden?.[key]===true};
 });
}
let sequence=0;
const id=prefix=>prefix+"-"+Date.now().toString(36)+"-"+(++sequence).toString(36);
const emptyEntry=()=>({id:id("e"),zeit:"",titel:"",ort:"",beschreibung:""});
export function editCvRubric(project,key,action){
 const data=project?.cv?.data;if(!data)throw Error("Der Lebenslauf fehlt.");
 const {type,value,direction,index,field}=action;
 const current=cvRubrics(project),r=current.find(r=>r.key===key);
 let next={...data};
 if(key==="person"){
  const prior={width:"full",page:1,positioning:"flow",packing:"rows",...data.sectionLayouts?.person};
  if(type==="positioning"&&["free","flow"].includes(value)){
    if(value==="flow")next.sectionLayouts={...data.sectionLayouts,person:{...prior,positioning:"flow",packing:"rows"}};
    else next.sectionLayouts={...data.sectionLayouts,person:{...prior,positioning:"free",...Object.fromEntries(["x","y","widthMm","heightMm"].filter(k=>prior[k]==null&&Number.isFinite(action.box?.[k])).map(k=>[k,action.box[k]]))}};
  }else if(type==="page"&&(value===1||value===2))next.sectionLayouts={...data.sectionLayouts,person:{...prior,page:value}};
  else if(type==="width"&&["full","half"].includes(value))next.sectionLayouts={...data.sectionLayouts,person:{...prior,width:value}};
  else if((type==="freeBox"||type==="resetFreeBox")&&prior.positioning==="free"){
    const patch=type==="resetFreeBox"?{x:null,y:null,widthMm:null,heightMm:null}:value;
    for(const [k,v] of Object.entries(patch??{}))if(!["x","y","widthMm","heightMm"].includes(k)||v!==null&&(!Number.isFinite(v)||v<0||v>297))throw Error("Ungültige Rubrikposition.");
    next.sectionLayouts={...data.sectionLayouts,person:{...prior,...patch}};
  }else throw Error("Diese Anordnung der persönlichen Angaben ist nicht verfügbar.");
  return {...project,cv:{...project.cv,data:next}};
 }
 const updateSections=fn=>{next.customSections=fn(normalizedSections(data));next.sectionOrder=rubricOrder(data,{virtualFamily:true});};
 if(type==="create"){
  if(!["digitale-kenntnisse","eigene-rubrik"].includes(value))throw Error("Unbekannte Rubrik.");
  const s={id:id("rubrik"),title:value==="digitale-kenntnisse"?"Digitale Kenntnisse":"Eigene Rubrik",preset:value,entries:[emptyEntry()]};
  updateSections(rows=>[...rows,s]);next.sectionOrder=[...next.sectionOrder,customKey(s)];
 }else if(!r)throw Error("Diese Rubrik ist nicht verfügbar.");
 else if(type==="title"&&typeof value==="string"){
  if(r.custom)updateSections(rows=>rows.map(s=>customKey(s)===key?{...s,title:value}:s));
  else next.labels={...data.labels,[key]:value};
 }else if(type==="resetTitle"){
  if(r.custom)updateSections(rows=>rows.map(s=>customKey(s)===key?{...s,title:s.preset==="familie"?"Familie":s.preset==="digitale-kenntnisse"?"Digitale Kenntnisse":"Eigene Rubrik"}:s));
  else {next.labels={...data.labels};delete next.labels[key];}
 }else if(type==="visibility"&&typeof value==="boolean"){
  if(r.custom)updateSections(rows=>rows);
  next.hidden={...data.hidden,[key]:!value};
 }else if(type==="reorder"){
  const order=rubricOrder(data,{virtualFamily:true}),i=order.indexOf(key);
  const to=direction===-1||direction===1?i+direction:order.indexOf(action.target);
  if(i<1||to<1||to>=order.length||i===to)throw Error("Die Rubrik ist bereits an dieser Position.");
  if(r.custom)updateSections(rows=>rows);
  order.splice(i,1);order.splice(to,0,key);next.sectionOrder=order;
 }else if(type==="page"&&(value===1||value===2)){
  const prior=data.sectionLayouts?.[key]??{};
  if(r.custom)updateSections(rows=>rows);
  const order=rubricOrder(data,{virtualFamily:true}).filter(k=>k!==key);
  const last=order.findLastIndex(k=>(data.sectionLayouts?.[k]?.page??1)===value);
  order.splice(last>=0?last+1:order.length,0,key);next.sectionOrder=order;
  next.sectionLayouts={...data.sectionLayouts,[key]:{...prior,page:value,width:prior.width==="half"?"half":"full",positioning:prior.positioning==="free"?"free":"flow",packing:prior.packing==="masonry"?"masonry":"rows"}};
 }else if(type==="width"&&["half","full"].includes(value)){
  const prior=data.sectionLayouts?.[key]??{};
  if(r.custom)updateSections(rows=>rows);
  next.sectionLayouts={...data.sectionLayouts,[key]:{...prior,page:prior.page===2?2:1,width:value,positioning:prior.positioning==="free"?"free":"flow",packing:value==="half"&&prior.packing==="masonry"?"masonry":"rows"}};
 }else if(type==="positioning"&&["flow","free","masonry"].includes(value)){
  const prior=data.sectionLayouts?.[key]??{},initial=action.box??{};
  const coords=value==="free"?Object.fromEntries(["x","y","widthMm","heightMm"].filter(k=>prior[k]==null&&typeof initial[k]==="number"&&Number.isFinite(initial[k])).map(k=>[k,initial[k]])):{};
  // Main treats these modes atomically: selecting compact columns sets
  // half width and clears stale free geometry; automatic/free clear packing.
  const patch=value==="masonry"?{positioning:"flow",packing:"masonry",width:"half",x:null,y:null,widthMm:null,heightMm:null}:{...coords,positioning:value,packing:"rows"};
  next.sectionLayouts={...data.sectionLayouts,[key]:{...prior,...patch}};
 }else if(type==="freeBox"||type==="resetFreeBox"){
  const prior=data.sectionLayouts?.[key]??{};
  if(prior.positioning!=="free")throw Error("Diese Rubrik ist nicht frei positioniert.");
  const patch=type==="resetFreeBox"?{x:null,y:null,widthMm:null,heightMm:null}:value;
  for(const [k,v] of Object.entries(patch??{})){
    if(!["x","y","widthMm","heightMm"].includes(k)||v!==null&&(!Number.isFinite(v)||v<0||v>297))throw Error("Ungültige Rubrikposition.");
  }
  next.sectionLayouts={...data.sectionLayouts,[key]:{...prior,...patch}};
 }else if(type==="packing"&&["rows","masonry"].includes(value)){
  const prior=data.sectionLayouts?.[key]??{};
  if(prior.positioning==="free"||prior.width!=="half")throw Error("Die Packung gilt nur für halbbreite fliessende Rubriken.");
  next.sectionLayouts={...data.sectionLayouts,[key]:{...prior,packing:value}};
 }else if(type==="delete"&&r.custom&&!r.fixed){
  updateSections(rows=>rows.filter(s=>customKey(s)!==key));next.sectionOrder=next.sectionOrder.filter(k=>k!==key);
  // Other design sidecars are preserved, in case the prior state is restored.
  next.hidden={...data.hidden};delete next.hidden[key];
 }else if(type==="layout"&&r.family){
  updateSections(rows=>rows.map(s=>customKey(s)===key?{...s,rowLayout:familyRowLayout({...s.rowLayout,...value})}:s));
 }else if(type==="resetLayout"&&r.family){
  updateSections(rows=>rows.map(s=>{if(customKey(s)!==key)return s;const {rowLayout,...rest}=s;return rest;}));
 }else if(type==="references"&&key==="referenzen"&&typeof value==="boolean")next.referencesSideBySide=value;
 else if(["add","edit","remove","move","moveTo"].includes(type)){
  if(!r.custom)return editCvList(project,key,action);
  updateSections(rows=>rows.map(s=>{
    if(customKey(s)!==key)return s;
    const entries=[...(s.entries??[])];
    if(type==="add")entries.push(emptyEntry());
    else {
      if(!Number.isInteger(index)||index<0||index>=entries.length)throw Error("Dieser Eintrag fehlt.");
      if(type==="edit"){
        if(!own(r.fields,field)||typeof value!=="string")throw Error("Dieses Feld kann nicht geändert werden.");
        entries[index]={...entries[index],[field]:value};
      }else if(type==="remove")entries.splice(index,1);
      else {const to=type==="moveTo"?action.target:index+direction;if(!Number.isInteger(to)||to<0||to>=entries.length)throw Error("Der Eintrag ist bereits am Rand.");const [item]=entries.splice(index,1);entries.splice(to,0,item);}
    }
    return {...s,entries};
  }));
 }else throw Error("Diese Änderung ist nicht verfügbar.");
 return {...project,cv:{...project.cv,data:next}};
}

// Same robust date key as Main; recognised dates newest first, unknown stable.
export function experienceDateKey(text){
 const value=String(text??"").trim().toLowerCase();
 if(!value)return null;
 if(/\b(heute|aktuell|gegenwart)\b/.test(value))return Number.MAX_SAFE_INTEGER;
 const years=Array.from(value.matchAll(/\b(?:19|20)\d{2}\b/g),m=>Number(m[0]));if(!years.length)return null;
 const months=[[/jan/,1],[/feb/,2],[/mär|mae|mar/,3],[/apr/,4],[/mai|may/,5],[/jun/,6],[/jul/,7],[/aug/,8],[/sep/,9],[/okt|oct/,10],[/nov/,11],[/dez|dec/,12]];
 let month=0;for(const [pattern,number] of months)if(pattern.test(value))month=Math.max(month,number);
 return Math.max(...years)*12+month;
}
export function sortExperienceNewestFirst(project){
 const data=project?.cv?.data,rows=data?.erfahrung;
 if(!Array.isArray(rows))return project;
 const next=rows.map((entry,index)=>({entry,index,key:experienceDateKey(entry?.zeit)})).sort((a,b)=>{
  if(a.key==null&&b.key==null)return a.index-b.index;
  if(a.key==null)return 1;
  if(b.key==null)return -1;
  return b.key-a.key||a.index-b.index;
 }).map(({entry})=>entry);
 if(next.every((entry,index)=>entry===rows[index]))return project;
 return {...project,cv:{...project.cv,data:{...data,erfahrung:next}}};
}

/** Main compact arrangement: move whole semantic rubrics, including person,
 * without touching entry IDs or individual position/size overrides. */
export function arrangeCvRubric(project,key,{page,before=null,direction=null}={}){
 const data=project?.cv?.data;if(!data)throw Error("Der Lebenslauf fehlt.");
 const order=rubricOrder(data,{virtualFamily:true});
 if(!order.includes(key))throw Error("Diese Rubrik fehlt.");
 const oldPage=data.sectionLayouts?.[key]?.page===2?2:1;
 const pageOf=k=>data.sectionLayouts?.[k]?.page===2?2:1;
 if(direction===-1||direction===1){
  const peers=order.filter(k=>pageOf(k)===oldPage),i=peers.indexOf(key),swap=peers[i+direction];
  if(!swap)return project;
  const a=order.indexOf(key),b=order.indexOf(swap);[order[a],order[b]]=[order[b],order[a]];
 }else{
  if(page!==1&&page!==2)throw Error("Ungültige Seite.");
  if(before===key)return project;
  if(before&&(!order.includes(before)||pageOf(before)!==page))throw Error("Ungültige Zielrubrik.");
  order.splice(order.indexOf(key),1);
  const index=before?order.indexOf(before):order.findLastIndex(k=>pageOf(k)===page)+1;
  order.splice(before?index:index===0?order.length:index,0,key);
 }
 const next={...data,sectionOrder:order};
 if(key===familyKey)next.customSections=normalizedSections(data);
 if(page===1||page===2){const prev=data.sectionLayouts?.[key]??{};next.sectionLayouts={...data.sectionLayouts,[key]:{...prev,page,width:prev.width??"full",positioning:prev.positioning??"flow",packing:prev.packing??"rows"}};}
 // Moved personal details must be a measured in-flow group rather than a
 // hardwired masthead; preserve an explicit free placement as-is.
 if(order[0]!=="person"){const prior=next.sectionLayouts?.person??{};next.sectionLayouts={...next.sectionLayouts,person:{...prior,page:prior.page??1,width:prior.width??"full",positioning:prior.positioning??"flow",packing:prior.packing??"rows"}};}
 return {...project,cv:{...project.cv,data:next}};
}
