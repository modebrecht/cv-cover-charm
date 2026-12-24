/* Build repeatable imported Modern/Executive fixture matrices for every supported CV.
 * The input consists only of synthetic canonical compact dossiers. */
import {readFile,mkdir,writeFile,readdir} from 'node:fs/promises';
import {join} from 'node:path';
import {templateSupported} from '../../standalone/template-support.mjs';
const [source,out]=process.argv.slice(2);
if(!source||!out)throw Error('Usage: generate-portable-sidebar-masonry-fixtures.mjs <canonical-dir> <output-dir>');
const main=['schule','erfahrung','referenzen'],side=['sprachen','hobbys','staerken'];
for(const template of await readdir(source)){
 if(!templateSupported('cv',template))continue;
 const base=JSON.parse(await readFile(join(source,template,'fixture.json'),'utf8'));
 for(const layout of ['modern','executive'])for(const variant of ['both','main','side','mirror','no-photo','page2-main','page2-side','mix','long-main','long-side']){
  const f=structuredClone(base),d=f.cv.data;f.cv.portableState={...f.cv.portableState,layout};d.sectionLayouts={};
  const keys=variant.endsWith('-main')||variant==='main'?main:variant.endsWith('-side')||variant==='side'?side:[...main,...side];
  for(const key of keys)d.sectionLayouts[key]={width:'half',page:variant.startsWith('page2')?2:1,positioning:'flow',packing:variant==='mix'&&['erfahrung','staerken'].includes(key)?'rows':'masonry'};
  if(variant==='mirror'){f.cv.design.sidebarPct=.36;Object.assign(f.cv.portableState,{infoPosition:'mirrored',mirrored:true,textAlign:'justify'});}
  if(variant==='no-photo')d.person.foto='';
  if(variant==='long-main')for(let i=1;i<=9;i++)d.erfahrung.push({id:'extra-'+i,zeit:'Sept. 2026',titel:'Zusätzliche Schnupperlehre '+i,ort:'Beispiel AG, Hubersdorf',beschreibung:'Unterstützung bei täglichen Aufgaben und Dokumentation von Arbeitsabläufen.'});
  if(variant==='long-side'){for(let i=1;i<=15;i++)d.hobbys.push('Interesse '+i+' – Programmieren kleiner Spiele');for(let i=1;i<=8;i++)d.staerken.push('Stärke '+i+' – Zuverlässig im Team');}
  const dir=join(out,layout+'-'+variant,template);await mkdir(dir,{recursive:true});await writeFile(join(dir,'fixture.json'),JSON.stringify(f)+'\n');
 }
}
