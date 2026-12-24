/* Reproducible synthetic fixtures for imported Modern/Executive Sidebar
 * placement. Requires the same canonical compact inputs as the 2 mm suite. */
import {readFile,mkdir,writeFile,readdir} from 'node:fs/promises';
import {join} from 'node:path';
import {templateSupported} from '../../standalone/template-support.mjs';
const [source,out]=process.argv.slice(2);
if(!source||!out)throw Error('Usage: generate-portable-sidebar-free-fixtures.mjs <canonical-dir> <output-dir>');
const variants=['ref','hobby','school','person-page1','person-page2','both-free','person-mirror','person-no-photo','person-half','page1-ref','page2-multi','half-school','custom'];
for(const template of await readdir(source)){
 if(!templateSupported('cv',template))continue;
 const base=JSON.parse(await readFile(join(source,template,'fixture.json'),'utf8'));
 for(const layout of ['modern','executive'])for(const variant of variants){
  const f=structuredClone(base),cv=f.cv,d=cv.data;cv.portableState={...cv.portableState,layout};d.sectionLayouts={};
  const free=(key,page,x,y,widthMm,heightMm,width='full')=>{d.sectionLayouts[key]={positioning:'free',page,width,packing:'rows',x,y,widthMm,heightMm};};
  if(variant==='ref')free('referenzen',2,75,75,100,40);
  if(variant==='hobby')free('hobbys',2,75,75,100,40);
  if(variant==='school')free('schule',2,75,80,100,75);
  if(variant==='person-page1')free('person',1,75,174,112,80);
  if(['person-page2','both-free','person-mirror','person-no-photo'].includes(variant))free('person',2,75,48,112,80);
  if(variant==='person-half')free('person',2,75,45,82,100,'half');
  if(variant==='person-mirror')Object.assign(cv.portableState,{infoPosition:'mirrored',mirrored:true});
  if(variant==='person-no-photo')d.person.foto='';
  if(variant==='both-free')free('referenzen',2,82,160,100,30);
  if(variant==='page1-ref')free('referenzen',1,82,225,100,30);
  if(variant==='page2-multi'){free('hobbys',2,82,65,90,40);free('referenzen',2,82,135,90,40);}
  if(variant==='half-school')free('schule',2,82,65,60,85,'half');
  if(variant==='custom')free('custom:familie',2,82,65,100,60);
  const dir=join(out,layout+'-'+variant,template);await mkdir(dir,{recursive:true});await writeFile(join(dir,'fixture.json'),JSON.stringify(f)+'\n');
 }
}
