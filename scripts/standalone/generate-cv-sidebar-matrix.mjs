/** Synthetic regression matrix for independently customized Modern sidebar.
 * Use the unchanged measure-internal-triads.mjs and score-internal-triads.py.
 * Each output directory is a CV_FIXTURE_DIR (CV_ONLY=modern). */
import {readFile,mkdir,writeFile} from "node:fs/promises";
import {join} from "node:path";
const [out]=process.argv.slice(2);
if(!out)throw Error("Specify fixture output directory.");
const source=JSON.parse(await readFile(new URL("../../tests/fixtures/standalone/modern-sidebar-custom-36-justify.json",import.meta.url)));
const stock=JSON.parse(await readFile(new URL("../../tests/fixtures/import/modern-sidebar-from-23okt.json",import.meta.url)));
const defaults={kontakt:"side",schule:"main",erfahrung:"main",sprachen:"side",hobbys:"side",staerken:"side",referenzen:"main"};
const moved={...defaults,sprachen:"main",referenzen:"side"};
for(const [name,changes] of Object.entries({
  custom36:null,left22:{pct:.22,mirror:false,alignment:"left",placements:defaults},
  right50:{pct:.5,mirror:true,alignment:"justify",placements:moved},
  right30:{pct:.3,mirror:true,alignment:"left",placements:defaults},
  default30:{pct:.3,mirror:false,alignment:"left",placements:defaults},
  long36:null,"page2-36":null
})){
  const f=structuredClone(source);
  if(changes){
    f.cv.design.sidebarPct=changes.pct;
    Object.assign(f.cv.portableState,{mirrored:changes.mirror,infoPosition:changes.mirror?"mirrored":"standard",textAlign:changes.alignment,placements:changes.placements});
    f.cv.data.erfahrung=stock.cv.data.erfahrung;
  }
  if(name==="long36"){
    const sample=f.cv.data.erfahrung[0];
    f.cv.data.erfahrung=Array.from({length:11},(_,i)=>({...sample,id:"qa-practice-"+i,titel:"Praxisstation "+(i+1)}));
  }
  if(name==="page2-36")f.cv.data.sectionLayouts=Object.fromEntries(["sprachen","referenzen"].map(k=>[k,{page:2,width:"full",positioning:"flow",packing:"rows"}]));
  const dir=join(out,name,"modern");await mkdir(dir,{recursive:true});await writeFile(join(dir,"fixture.json"),JSON.stringify(f));
}
