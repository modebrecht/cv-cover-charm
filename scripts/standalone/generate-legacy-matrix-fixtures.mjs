import {mkdir,readFile,writeFile,readdir} from "node:fs/promises";
import {join} from "node:path";
const [canonical,out]=process.argv.slice(2);
if(!canonical||!out)throw Error("Usage: node generate-legacy-matrix-fixtures.mjs <canonical> <out>");
for(const template of await readdir(join(canonical,"compact")))for(const variant of ["minimal","timeline","editorial"])for(const scenario of ["compact","contact","long","no-photo"]){
  const base=JSON.parse(await readFile(join(canonical,scenario==="contact"?"contact":"compact",template,"fixture.json"),"utf8"));
  base.cv.portableState.layout=variant;
  if(scenario==="no-photo")base.cv.data.person.foto="";
  if(scenario==="long"){
    const src=base.cv.data.erfahrung[0];
    base.cv.data.erfahrung.push(...Array.from({length:9},(_,i)=>({...src,id:"extra-"+(i+1),titel:"Zusätzliche Schnupperlehre "+(i+1),beschreibung:"Unterstützung bei täglichen Aufgaben und Dokumentation von Arbeitsabläufen."})));
  }
  const dir=join(out,scenario,variant,template);await mkdir(dir,{recursive:true});await writeFile(join(dir,"fixture.json"),JSON.stringify(base));
}
