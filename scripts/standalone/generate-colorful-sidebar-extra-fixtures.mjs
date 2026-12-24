import {readFile,mkdir,writeFile} from "node:fs/promises";
import {join} from "node:path";
const out=process.argv[2];if(!out)throw Error("Usage: node generate-colorful-sidebar-extra-fixtures.mjs <out>");
const base=JSON.parse(await readFile(new URL("../../tests/fixtures/standalone/colorful-sidebar-compact.json",import.meta.url)));
base.cv.portableState.layout="modern";
for(const name of ["palette","long-name","free-photo"]){
 const d=structuredClone(base);
 if(name==="palette")d.cv.design.colors={primary:"#003e54",secondary:"#c45123",tertiary:"#8ca9c4",cvInk:"#202020"};
 if(name==="long-name")Object.assign(d.cv.data.person,{nachname:"Müller von der langen Lindenallee",untertitel:"3. Sekundarschule"});
 if(name==="free-photo")d.cv.portableState.photoPlacement={mode:"frei",xMm:12,yMm:204,widthMm:28,frameColor:null};
 const dir=join(out,name,"colorful");await mkdir(dir,{recursive:true});await writeFile(join(dir,"fixture.json"),JSON.stringify(d));
}
