/** Measure actual editor-variant anchors with the same screenshot/native
 * matcher as measure-internal-triads. This intentionally uses variant labels,
 * not the 51-anchor canonical denominator. */
import {pathToFileURL} from "node:url";
import {resolve,join} from "node:path";
import {mkdir,writeFile} from "node:fs/promises";
const [url,input,out]=process.argv.slice(2);
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
const labels={
 cover:["Bewerbung um eine Lehrstelle als","Informatiker","Lea Müller","Lehrbeginn","Kontakt","Dorfstrasse 12","079 123 45 67","Beilagen","Motivationsschreiben"],
 letter:["Beispiel AG","Herr Thomas Weber","Industriestrasse 8","Hubersdorf, 15.11.2026","Bewerbung um eine Lehrstelle","Guten Tag Herr Weber","Während meiner Schnupperlehre","Auch in meiner Freizeit","Über eine Einladung","Freundliche Grüsse","Beilagen","Zeugnis"],
 cv:["Lebenslauf","Lea Müller","Geburtsdatum","Schulbildung","Sekundarschule","Primarschule","Praktika","Schnupperlehre Informatik","Schnupperlehre Mediamatik","Sprachen","Deutsch","Englisch","Französisch","Hobbys","Volleyball","Stärken","Zuverlässig","Referenzen","Frau Nina Keller"],
};
try {
 await mkdir(out,{recursive:true});
 const p=await browser.newPage({viewport:{width:1280,height:1200},deviceScaleFactor:1,bypassCSP:true});
 const errors=[];p.on("pageerror",e=>errors.push(e.message));
 await p.goto(url);await p.locator("#load").setInputFiles(input);
 await p.waitForFunction(()=>["#native-docx","#browser-pdf"].every(s=>!document.querySelector(s).disabled));
 await p.evaluate(()=>document.fonts.ready);
 const style=await p.addStyleTag({content:"#preview {position:relative!important;inset:auto!important;left:auto!important;top:auto!important;width:794px!important;visibility:visible!important;opacity:1!important;display:block!important;pointer-events:auto!important}"});
 const positions={};
 for(const part of ["cover","letter","cv"]) {
  const sheets=p.locator('#preview [data-document="'+part+'"]');
  const count=await sheets.count();
  if(!count)throw Error("No "+part);
  const anchors=await sheets.evaluateAll((pages,labels)=>{
    const found={};for(const [index,page] of pages.entries()){
      const pr=page.getBoundingClientRect();
      const tree=document.createTreeWalker(page,NodeFilter.SHOW_TEXT);
      for(let n=tree.nextNode();n;n=tree.nextNode()){
        if(!n.parentElement?.getClientRects().length||getComputedStyle(n.parentElement).visibility==="hidden")continue;
        for(const label of labels){if(found[label])continue;const i=n.data.toLowerCase().indexOf(label.toLowerCase());if(i<0)continue;
          const range=document.createRange();range.setStart(n,i);range.setEnd(n,i+label.length);
          const r=range.getClientRects()[0];if(!r||r.width<.1||r.height<.1||r.y<pr.y-1||r.bottom>pr.bottom+1)continue;
          found[label]=[index,(r.x-pr.x)*210/pr.width,(r.y-pr.y)*297/pr.height,r.width*210/pr.width,r.height*297/pr.height];
        }
      }
    }return found;
  },labels[part]);
  positions[part]={anchors,pages:count};for(let i=0;i<count;i++)await sheets.nth(i).screenshot({path:join(out,part+"-"+i+".png"),animations:"disabled"});
 }
 await writeFile(join(out,"web.json"),JSON.stringify(positions));
 await style.evaluate(s=>s.remove());
 for(const [ext,selector] of [["pdf","#browser-pdf"],["docx","#native-docx"]]){
   const pending=p.waitForEvent("download",{timeout:90000});await p.locator(selector).evaluate(e=>e.click());await (await pending).saveAs(join(out,"dossier."+ext));
 }
 await writeFile(join(out,"status.json"),JSON.stringify({id:out.split("/").at(-1),version:"standalone",pdf:"ok",docx:"ok",errors}));
 if(errors.length)throw Error(errors.join(";"));
}finally{await browser.close()}
