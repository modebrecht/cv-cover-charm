// The organizer has its own ephemeral working copy. No Dossier/Beilagen store
// is referenced, and original PDFs are never changed. Snapshots share original
// byte arrays; undo only records structural edits.
export const emptyOrganizer=()=>({files:[],pages:[]});
export function addOrganizerFiles(state,files){
  return {files:[...state.files,...files],pages:[...state.pages,...files.flatMap(file=>Array.from({length:file.pages},(_,index)=>({id:file.id+":"+index,fileId:file.id,index})))]};
}
function move(list,from,to){
  if(!Number.isInteger(to)||from<0||to<0||to>=list.length||from===to)return list;
  const result=list.slice(),[item]=result.splice(from,1);result.splice(to,0,item);return result;
}
export function moveOrganizerFile(state,id,to){
  const files=move(state.files,state.files.findIndex(file=>file.id===id),to);
  if(files===state.files)return state;
  // File ordering explicitly groups the remaining pages of each file; custom
  // order *within* each file is retained, even after individual page moves.
  const groups=new Map(files.map(file=>[file.id,[]]));
  for(const page of state.pages)groups.get(page.fileId)?.push(page);
  return {...state,files,pages:files.flatMap(file=>groups.get(file.id))};
}
export function moveOrganizerPage(state,id,to){
  const pages=move(state.pages,state.pages.findIndex(page=>page.id===id),to);
  return pages===state.pages?state:{...state,pages};
}
export function removeOrganizerFile(state,id){
  if(!state.files.some(file=>file.id===id))return state;
  return {files:state.files.filter(file=>file.id!==id),pages:state.pages.filter(page=>page.fileId!==id)};
}
export function removeOrganizerPages(state,ids){
  const pages=state.pages.filter(page=>!ids.has(page.id));
  return pages.length===state.pages.length?state:{...state,pages};
}
export function organizerFileIds(state){return new Map(state.files.map(file=>[file.id,file]));}
export function organizerPlan(state){
  const files=organizerFileIds(state);
  return state.pages.map(page=>({file:files.get(page.fileId),index:page.index}));
}
