/* Synthetic acceptance cases based on the existing canonical matrix.
 * No personal or user data. Generate all visible templates; the caller may
 * restrict measurement with CV_ONLY. */
import {readFile,mkdir,writeFile,readdir} from "node:fs/promises";
import {join} from "node:path";
import {templateSupported} from "../../standalone/template-support.mjs";
const [source,out]=process.argv.slice(2);
if(!source||!out)throw Error("Usage: generate-person-flow-and-legacy-fixtures.mjs <canonical-dir> <output-dir>");
const write=async(project,group,scenario,id)=>{
  const dir=join(out,group,scenario,id);await mkdir(dir,{recursive:true});
  await writeFile(join(dir,"fixture.json"),JSON.stringify(project)+"\n");
};
for(const id of await readdir(source)){
  if(!templateSupported("cv",id))continue;
  const base=JSON.parse(await readFile(join(source,id,"fixture.json"),"utf8"));
  for(const mode of ["classic","modern","executive","minimal","timeline","editorial"]){
    for(const scenario of ["page2","half1","half2","no-photo"]){
      const x=structuredClone(base);x.cv.portableState.layout=mode;
      x.cv.data.sectionLayouts={person:{positioning:"flow",page:scenario==="half1"||scenario==="no-photo"?1:2,width:scenario==="page2"?"full":"half",packing:"rows"}};
      if(scenario==="no-photo")x.cv.data.person.foto="";
      await write(x,"auto-"+mode,scenario,id);
    }
    if(!["minimal","timeline","editorial"].includes(mode))continue;
    for(const scenario of ["person","half","free"]){
      const x=structuredClone(base);x.cv.portableState.layout=mode;
      if(scenario==="person"){
        x.cv.data.sectionLayouts={person:{positioning:"free",page:2,width:"full",packing:"rows",x:22,y:mode==="editorial"&&id==="gallery"?100:48,widthMm:166,heightMm:62}};
      }else if(scenario==="half"){
        x.cv.data.sectionLayouts=Object.fromEntries(["hobbys","staerken"].map(key=>[key,{positioning:"flow",page:1,width:"half",packing:"masonry"}]));
      }else{
        // Use a genuinely empty location on the second sheet, not an
        // accidental overlap with normal Magazin continuation content.
        x.cv.data.sectionLayouts={referenzen:{positioning:"free",page:2,width:"full",packing:"rows",x:22,y:mode==="minimal"?48:150,widthMm:166,heightMm:35}};
      }
      await write(x,"legacy-"+mode,scenario,id);
    }
  }
}
