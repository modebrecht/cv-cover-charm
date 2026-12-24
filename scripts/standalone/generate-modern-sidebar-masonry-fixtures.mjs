/* Synthetic raw Modern Sidebar fixtures for exact repeatable export checks. */
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
const [out,layout="modern"]=process.argv.slice(2);
if(!out||!["modern","executive"].includes(layout))throw Error('Usage: generate-modern-sidebar-masonry-fixtures.mjs <output> [modern|executive]');
const base=JSON.parse(await readFile(new URL('../../tests/fixtures/standalone-modern-sidebar-masonry.json',import.meta.url),'utf8'));
const main=['schule','erfahrung','referenzen'],side=['sprachen','hobbys','staerken'];
for(const name of ['main','side','both','contact','mirror','wide','narrow','page2-main','page2-side','long-main','long-side','no-photo','mix']){
 const f=structuredClone(base),d=f.cv.data;f.cv.portableState.layout=layout;
 const keys=name.endsWith('-main')||name==='main'?main:name.endsWith('-side')||['side','narrow'].includes(name)?side:[...main,...side];
 for(const key of keys)d.sectionLayouts[key]={width:'half',page:name.startsWith('page2')?2:1,positioning:'flow',packing:name==='mix'&&['erfahrung','staerken'].includes(key)?'rows':'masonry'};
 if(name==='contact')for(const k of ['shared','cv','letter'])Object.assign(f.chrome[k],{headerMode:'contact',headerFontSizePt:14,headerGapMm:12,headerHeightMm:32});
 if(name==='mirror'){f.cv.design.sidebarPct=.36;Object.assign(f.cv.portableState,{infoPosition:'mirrored',mirrored:true,textAlign:'justify'});}
 if(name==='wide')f.cv.design.sidebarPct=.5;
 if(name==='narrow')f.cv.design.sidebarPct=.22;
 if(name==='no-photo')d.person.foto='';
 if(name==='long-main')for(let i=1;i<=9;i++)d.erfahrung.push({id:'extra-'+i,zeit:'Sept. 2026',titel:'Zusätzliche Schnupperlehre '+i,ort:'Beispiel AG, Hubersdorf',beschreibung:'Unterstützung bei täglichen Aufgaben und Dokumentation von Arbeitsabläufen.'});
 if(name==='long-side'){for(let i=1;i<=15;i++)d.hobbys.push('Interesse '+i+' – Programmieren kleiner Spiele');for(let i=1;i<=8;i++)d.staerken.push('Stärke '+i+' – Zuverlässig im Team');}
 const dir=join(out,name,'modern');await mkdir(dir,{recursive:true});await writeFile(join(dir,'fixture.json'),JSON.stringify(f,null,2)+'\n');
}
