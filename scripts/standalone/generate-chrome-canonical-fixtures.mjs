import {pathToFileURL} from "node:url";
import {resolve,join} from "node:path";
import {mkdir,writeFile} from "node:fs/promises";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
const [refUrl,out]=process.argv.slice(2);
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
const templates=["edelDark","modern","citrus","brief","serioes","human","warm2","horizon","orbit","diagonal","violetPulse","ribbon","cove","sunrise","ledger","prism","gallery","edge","colorful","studio3","studio2","forestFlow","aurora","monoLuxe","glow","terracotta","neon","verlauf","verlauf2","verlauf3","klassisch","freundlich","edel","blockig","welle","pastell","sonne","studio"];
try{
 const p=await browser.newPage();await p.goto(refUrl);await p.waitForFunction(()=>window.referenceFonts);
 const photo=await p.evaluate(()=>{const canvas=document.createElement("canvas");canvas.width=120;canvas.height=180;const c=canvas.getContext("2d");c.fillStyle="#dd6758";c.fillRect(0,0,120,180);c.fillStyle="#4a87b4";c.fillRect(60,0,60,180);c.fillStyle="#e6c062";c.fillRect(0,125,120,55);return canvas.toDataURL();});
 for(const id of templates){
  const font=await p.evaluate(id=>window.referenceFonts(id),id);
  const f=modernQaFixture();f.cover.template=f.cv.design.template=f.letter.design.template=id;
  f.cover.font=font.cover;Object.assign(f.cover,{colors:{},layout:{}});f.cover.data.foto=photo;f.cover.data.ort=f.cover.data.datum="";
  f.letter.design.font=f.letter.design.fontOverride=font.letter;f.letter.design.colors={};f.cv.design.font=font.cv;f.cv.design.colors={};f.cv.data.sectionLayouts={};f.cv.data.person.foto=photo;f.cv.portableState.layout="classic";
  for(const mode of ["compact","contact","details"]){
    const f2=structuredClone(f);for(const s of [f2.chrome.shared,f2.chrome.cv,f2.chrome.letter]){
      Object.assign(s,mode==="compact"?{headerMode:"compact",headerHeightMm:4,headerGapMm:4}:{headerMode:"contact",headerHeightMm:32,headerGapMm:12,headerFontSizePt:14});
      if(mode==="details")Object.assign(s,{headerHeightMm:42,headerFontSizePt:10,headerBackgroundColor:"#16455d",headerTextColor:"#ffffff",footerMode:"compact",footerHeightMm:10,footerBackgroundColor:"#244a5f",footerFontSizePt:9,footerTextColor:"#ffffff",textFont:"times",borderEnabled:true,borderColor:"#a04317",borderWidthMm:1.6});
    }
    if(mode==="details")for(const part of ["letter","cv"])f2[part].design.chromeContent={headerTitleEnabled:true,headerTitle:part==="letter"?"Briefkopf":"CV Kopf",headerTextEnabled:true,headerText:part==="letter"?"Eigener Briefkopf":"Eigener CV Kopf",footerTitleEnabled:true,footerTitle:part==="letter"?"Briefende":"CV Ende",footerTextEnabled:true,footerText:part==="letter"?"Eigener Fusstext":"Eigener CV Fuss"};
    const d=join(out,mode,id);await mkdir(d,{recursive:true});await writeFile(join(d,"fixture.json"),JSON.stringify(f2));
  }
 }
}finally{await browser.close()}
