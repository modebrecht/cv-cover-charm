/** Synthetic, reproducible Modern Sidebar half-width regressions.
 * Use the unchanged internal three-format scorer on each case. */
import {readFile,mkdir,writeFile} from "node:fs/promises";
import {join} from "node:path";
const [out]=process.argv.slice(2);if(!out)throw Error("Specify fixture output directory");
const base=JSON.parse(await readFile(new URL("../../tests/fixtures/standalone/modern-sidebar-half-rows-base.json",import.meta.url)));
const half={width:"half",page:1,positioning:"flow",packing:"rows"};
const cases={
 main:{keys:["schule","erfahrung"]},
 side:{keys:["hobbys","staerken"]},
 both:{keys:["schule","erfahrung","hobbys","staerken"]},
 "main-mirror":{keys:["schule","erfahrung"],mirror:true},
 "side-wide":{keys:["hobbys","staerken"],pct:.36},
 "both-wide-mirror":{keys:["schule","erfahrung","hobbys","staerken"],pct:.36,mirror:true},
 single:{keys:["erfahrung"]},
 "side-single":{keys:["staerken"]},
 "main-long":{keys:["schule","erfahrung"],long:true},
 "both-long":{keys:["schule","erfahrung","hobbys","staerken"],long:true},
 "main-no-photo":{keys:["schule","erfahrung"],noPhoto:true},
 "side-no-photo":{keys:["hobbys","staerken"],noPhoto:true},
 "half-family":{keys:["custom:familie","schule"]},
 "half-references":{keys:["erfahrung","referenzen"]},
 "side-languages":{keys:["sprachen","hobbys"]},
 "narrow-side":{keys:["hobbys","staerken"],pct:.22},
 "broad-side":{keys:["sprachen","hobbys","staerken"],pct:.5,mirror:true},
 "side-school":{keys:["schule","erfahrung"],placements:{schule:"side",erfahrung:"side"}},
 "main-languages":{keys:["sprachen","hobbys"],placements:{sprachen:"main",hobbys:"main"}},
 "side-reordered":{keys:["hobbys","sprachen"],order:["person","custom:familie","schule","erfahrung","hobbys","sprachen","staerken","referenzen"]},
 "half-contact-header":{keys:["schule","erfahrung","hobbys","staerken"],contact:true},
 "half-explicit-page2":{keys:["schule","erfahrung","hobbys","staerken"],page2:true},
 "half-heading-rule":{keys:["schule","erfahrung","hobbys","staerken"],rule:"full"},
};
for(const [name,o] of Object.entries(cases)){
 const f=structuredClone(base),cv=f.cv;cv.data.sectionLayouts=Object.fromEntries(o.keys.map(k=>[k,{...half}]));
 cv.design.sidebarPct=o.pct??.3;Object.assign(cv.portableState,{mirrored:!!o.mirror,infoPosition:o.mirror?"mirrored":"standard"});
 if(o.placements)Object.assign(cv.portableState.placements,o.placements);
 if(o.order)cv.data.sectionOrder=o.order;
 if(o.long){const sample=cv.data.erfahrung[0];cv.data.erfahrung=[...cv.data.erfahrung,...Array.from({length:7},(_,i)=>({...sample,id:"qa-practice-"+i,titel:"Praxisstation "+(i+1)}))];}
 if(o.noPhoto)cv.data.person.foto="";
 if(o.contact)for(const k of ["shared","cv","letter"])f.chrome[k].headerMode="contact";
 if(o.page2)for(const k of ["erfahrung","staerken"])cv.data.sectionLayouts[k].page=2;
 if(o.rule)cv.design.headingRule=o.rule;
 const dir=join(out,name,"modern");await mkdir(dir,{recursive:true});await writeFile(join(dir,"fixture.json"),JSON.stringify(f));
}
