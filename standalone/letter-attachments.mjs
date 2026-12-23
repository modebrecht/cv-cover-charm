// Main's literal marker escape and stable attachment identities. No state
// changes merely from opening the form; only an explicit edit writes the list.
const ESC="\u2060", styles=["none","bullet","dash","number"];
export function letterAttachments(project){const list=project?.letter?.data?.beilagen;return Array.isArray(list)?[...list]:["Lebenslauf","Zeugnis"];}
export function attachmentMarker(value){
 if(value.startsWith(ESC))return {style:"none",text:value};
 for(const [style,re] of [["bullet",/^•\s+(.*)$/s],["dash",/^–\s+(.*)$/s],["number",/^\d+\.\s+(.*)$/s]]){const match=value.match(re);if(match)return {style,text:match[1]};}
 return {style:"none",text:value};
}
export const attachmentDisplay=value=>attachmentMarker(value).text.replace(/^\u2060/,"");
export function attachmentListStyle(values){const s=values.filter(v=>v.trim()).map(v=>attachmentMarker(v).style);return s.length&&s[0]!=="none"&&s.every(v=>v===s[0])?s[0]:"none";}
function literal(value){value=value.replace(/^\u2060/,"");return /^(?:•\s+|–\s+|\d+\.\s+)/.test(value)?ESC+value:value;}
function format(value,style,i){const t=attachmentMarker(value).text;if(!t.replace(/^\u2060/,"").trim()||style==="none")return t;return style==="bullet"?"• "+t:style==="dash"?"– "+t:(i+1)+". "+t;}
export function letterAttachmentIds(length,ids){const used=new Set();return Array.from({length},(_,i)=>{const saved=typeof ids?.[i]==="string"?ids[i].trim():"";let id=saved&&!used.has(saved)?saved:String(i);while(used.has(id))id="line:"+id;used.add(id);return id;});}
let sequence=0;
export function editLetterAttachments(project,action){
 const data=project?.letter?.data;if(!data)throw Error("Das Motivationsschreiben fehlt.");
 const {type,index,value,direction}=action;
 let patch;
 if(type==="visibility"&&typeof value==="boolean")patch={showBeilagen:value};
 else{
  let rows=letterAttachments(project);if(rows.some(v=>typeof v!=="string"))throw Error("Importierte Beilagen bleiben unverändert.");
  const ids=letterAttachmentIds(rows.length,data.attachmentIds),style=attachmentListStyle(rows);
  if(!["add","style"].includes(type)&&(!Number.isInteger(index)||index<0||index>=rows.length))throw Error("Diese Beilage fehlt.");
  if(type==="add"){rows.push("");let id;do{id=globalThis.crypto?.randomUUID?.()??"new-"+Date.now().toString(36)+"-"+(++sequence).toString(36);}while(ids.includes(id));ids.push(id);}
  else if(type==="edit"&&typeof value==="string")rows[index]=format(literal(value),style,index);
  else if(type==="remove"){rows.splice(index,1);ids.splice(index,1);rows=rows.map((v,i)=>format(v,style,i));}
  else if(type==="move"&&[1,-1].includes(direction)&&index+direction>=0&&index+direction<rows.length){[rows[index],rows[index+direction]]=[rows[index+direction],rows[index]];[ids[index],ids[index+direction]]=[ids[index+direction],ids[index]];rows=rows.map((v,i)=>format(v,style,i));}
  else if(type==="style"&&styles.includes(value))rows=rows.map((v,i)=>format(v,value,i));
  else throw Error("Diese Änderung ist nicht verfügbar.");
  patch={beilagen:rows,attachmentIds:ids};
 }
 return {...project,letter:{...project.letter,data:{...data,...patch}}};
}
