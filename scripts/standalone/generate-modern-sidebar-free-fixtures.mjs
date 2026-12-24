/* Synthetic free-position fixtures, including a negative overlap case. */
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
const [out]=process.argv.slice(2);if(!out)throw Error('Usage: generate-modern-sidebar-free-fixtures.mjs <output>');
const base=JSON.parse(await readFile(new URL('../../tests/fixtures/standalone-modern-sidebar-masonry.json',import.meta.url),'utf8'));
const box=(page,x,y,widthMm,heightMm,width='full')=>({positioning:'free',page,width,packing:'rows',x,y,widthMm,heightMm});
const fixtures={
 ref:['referenzen',1,75,212,100,38],hobby:['hobbys',1,75,210,100,40],
 strength:['staerken',1,75,210,100,40],family:['custom:familie',1,75,214,100,40],
 page2:['referenzen',2,75,75,100,40],school:['schule',1,75,200,110,60],
 practice:['erfahrung',1,75,175,111,75],language:['sprachen',1,75,205,100,55],
 'lang-half':['sprachen',1,75,205,60,65,'half'],'school-half':['schule',2,75,80,60,75,'half'],
 'hobby-half':['hobbys',2,75,75,60,40,'half'],overlap:['referenzen',1,75,75,100,40]
};
for(const name of [...Object.keys(fixtures),'two','two-refs','mirror','masonry','executive','hidden','empty']){
 const f=structuredClone(base),l=f.cv.data.sectionLayouts;
 if(fixtures[name]){const [key,...args]=fixtures[name];l[key]=box(...args);}
 if(name==='two'){l.referenzen=box(1,74,207,100,28);l.hobbys=box(1,75,242,100,40);}
 if(name==='two-refs'){const ref=f.cv.data.referenzen[0];f.cv.data.referenzen.push({...ref,id:'qa-ref2',name:'Frau Anna Muster',funktion:'Ausbildungsleitung',telefon:'079 222 33 44'});f.cv.data.referencesSideBySide=true;l.referenzen=box(1,72,210,115,42);}
 if(name==='mirror'){f.cv.design.sidebarPct=.36;Object.assign(f.cv.portableState,{mirrored:true,infoPosition:'mirrored',textAlign:'justify'});l.erfahrung=box(1,22,175,100,70);}
 if(name==='masonry'){l.referenzen=box(2,73,90,100,40);for(const key of ['schule','erfahrung'])l[key]={positioning:'flow',page:1,width:'half',packing:'masonry'};}
 if(name==='executive'){f.cv.portableState.layout='executive';l.referenzen=box(2,75,75,100,40);}
 if(name==='hidden'||name==='empty'){l.hobbys=box(1,75,210,100,40);if(name==='hidden')f.cv.data.hidden.hobbys=true;else f.cv.data.hobbys=[];}
 const dir=join(out,name,'modern');await mkdir(dir,{recursive:true});await writeFile(join(dir,'fixture.json'),JSON.stringify(f,null,2)+'\n');
}
