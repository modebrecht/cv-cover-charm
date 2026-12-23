import {pathToFileURL} from "node:url";
import {resolve,join} from "node:path";
import {mkdir,readdir,readFile,writeFile} from "node:fs/promises";
const [appUrl,source,out]=process.argv.slice(2);
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
try{
 const p=await browser.newPage();await p.goto(appUrl);
 for(const id of await readdir(source)){
  const project=JSON.parse(await readFile(join(source,id,"fixture.json"),"utf8"));
  const result=await p.evaluate(async project=>{
    const m=await import("/native-docx.mjs");
    for(const part of ["cv","letter"]){
      const v=m.standalonePageMarginSettings(project,part).values;
      for(const key of ["left","right","top"])project=m.patchStandalonePageMargin(project,part,key,v[key]+4);
      if(part==="letter")project=m.patchStandalonePageMargin(project,part,"bottom",12);
    }
    return project;
  },project);
  const d=join(out,id);await mkdir(d,{recursive:true});await writeFile(join(d,"fixture.json"),JSON.stringify(result));
 }
}finally{await browser.close()}
