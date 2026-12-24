/* Synthetic imported Modern/Executive width cases: 22%, 36% mirrored, 50%. */
import {readFile,mkdir,writeFile,readdir} from 'node:fs/promises';
import {join} from 'node:path';
import {templateSupported} from '../../standalone/template-support.mjs';
const [source,out]=process.argv.slice(2);
if(!source||!out)throw Error('Usage: generate-portable-sidebar-width-fixtures.mjs <canonical-dir> <output-dir>');
for(const template of await readdir(source)){
 if(!templateSupported('cv',template))continue;
 const base=JSON.parse(await readFile(join(source,template,'fixture.json'),'utf8'));
 for(const [name,sidebarPct] of [['narrow',.22],['wide',.5],['mirror',.36]])for(const layout of ['modern','executive']){
  const f=structuredClone(base),cv=f.cv;cv.design.sidebarPct=sidebarPct;cv.data.sectionLayouts={};cv.portableState={...cv.portableState,layout};
  if(name==='mirror')Object.assign(cv.portableState,{infoPosition:'mirrored',mirrored:true,textAlign:'justify'});
  const dir=join(out,layout+'-'+name,template);await mkdir(dir,{recursive:true});await writeFile(join(dir,'fixture.json'),JSON.stringify(f)+'\n');
 }
}
