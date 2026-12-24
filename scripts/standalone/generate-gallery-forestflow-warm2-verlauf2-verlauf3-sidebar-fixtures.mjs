import {readFile,mkdir,writeFile} from "node:fs/promises";
import {join} from "node:path";
const [out]=process.argv.slice(2);
if(!out)throw Error("Usage: node generate-gallery-forestflow-warm2-verlauf2-verlauf3-sidebar-fixtures.mjs <out>");
for(const template of ["gallery","forestFlow","warm2","verlauf2","verlauf3"]){
const base=JSON.parse(await readFile(new URL("../../tests/fixtures/standalone/"+template+"-sidebar-compact.json",import.meta.url),"utf8"));
for(const scenario of ["compact","contact","long","no-photo","mirror","half"])for(const variant of ["modern","executive"]){
  const f=structuredClone(base);f.cv.portableState.layout=variant;
  if(scenario==="contact")for(const chrome of [f.chrome.shared,f.chrome.cv,f.chrome.letter])
    Object.assign(chrome,{headerMode:"contact",headerHeightMm:32,headerGapMm:12,headerFontSizePt:14});
  if(scenario==="no-photo")f.cv.data.person.foto="";
  if(scenario==="long"){
    const src=f.cv.data.erfahrung[0];
    f.cv.data.erfahrung.push(...Array.from({length:9},(_,i)=>({...src,id:"extra-"+(i+1),titel:"Zusätzliche Schnupperlehre "+(i+1),beschreibung:"Unterstützung bei täglichen Aufgaben und Dokumentation von Arbeitsabläufen."})));
  }
  if(scenario==="mirror"){f.cv.design.sidebarPct=.36;Object.assign(f.cv.portableState,{mirrored:true,infoPosition:"mirrored",textAlign:"justify"});}
  if(scenario==="half")f.cv.data.sectionLayouts=Object.fromEntries(["schule","erfahrung","hobbys","staerken"].map(k=>[k,{width:"half",page:1,positioning:"flow",packing:"rows"}]));
  const dir=join(out,scenario,variant,template);await mkdir(dir,{recursive:true});await writeFile(join(dir,"fixture.json"),JSON.stringify(f));
}

}
