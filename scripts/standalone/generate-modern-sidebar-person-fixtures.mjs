import {mkdir,readFile,writeFile} from "node:fs/promises";
import {join,resolve} from "node:path";
const out=resolve(process.argv[2]??"person-free-fixtures");
const source=JSON.parse(await readFile(new URL("../../tests/fixtures/standalone-modern-sidebar-masonry.json",import.meta.url)));
for(const scenario of ["page1","page2","none","half","mirror","photo-free","contact","extra","unaligned","style"]){
 const d=structuredClone(source);
 const l={positioning:"free",page:1,width:"full",packing:"rows",x:75,y:174,widthMm:112,heightMm:80};
 d.cv.data.sectionLayouts.person=l;
 if(scenario==="page2")Object.assign(l,{page:2,y:48});
 if(scenario==="none"){d.cv.data.person.foto="";l.heightMm=60;}
 if(scenario==="half"){d.cv.data.person.foto="";Object.assign(l,{page:2,width:"half",y:48,widthMm:58,heightMm:95});}
 if(scenario==="mirror"){Object.assign(l,{x:22,y:175,widthMm:102});Object.assign(d.cv.portableState,{mirrored:true,infoPosition:"mirrored"});d.cv.design.sidebarPct=.36;}
 if(scenario==="photo-free")Object.assign(d.cv.portableState.photoPlacement,{mode:"frei",xMm:12,yMm:204,widthMm:28});
 if(scenario==="contact")for(const h of [d.chrome.shared,d.chrome.cv,d.chrome.letter])Object.assign(h,{headerMode:"contact",headerGapMm:12,headerHeightMm:32,headerFontSizePt:14});
 if(scenario==="extra")Object.assign(d.cv.data.person,{geburtsort:"Solothurn",nationalitaet:"Schweiz",untertitel:"3. Sekundarschule"});
 if(scenario==="unaligned")d.cv.design.personalInfoAligned=false;
 if(scenario==="style")d.cv.data.person.nameStyle={fontSizePt:22,bold:false,italic:true,color:"#1f4f6b"};
 const folder=join(out,scenario,"modern");await mkdir(folder,{recursive:true});await writeFile(join(folder,"fixture.json"),JSON.stringify(d));
}
