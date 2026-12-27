import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve,join} from "node:path";
import {mkdir,writeFile} from "node:fs/promises";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
import {savedDossier} from "./persisted-dossier.mjs";
const [url,out]=process.argv.slice(2);
const baseline=process.env.BASELINE==="1";
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const b=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
const records=[];await mkdir(out,{recursive:true});
try{for(const width of [320,390,768,1280]){
 const p=await b.newPage({viewport:{width,height:850},hasTouch:width<768,reducedMotion:"reduce"});
 const errors=[];p.on("pageerror",e=>errors.push(e.message));const f=modernQaFixture();
 await p.goto(url);await p.locator("#load").setInputFiles({name:"fixture.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});await p.waitForFunction(()=>!document.querySelector("#native-docx").disabled);
 const before=await savedDossier(p);
 const contrasts=[];
 for(const theme of ["light","grey","dark"]){
  assert.equal(await p.locator("html").getAttribute("data-home-theme"),theme);
  const ratios=await p.evaluate(()=>{
   const css=getComputedStyle(document.documentElement),ctx=document.createElement("canvas").getContext("2d",{willReadFrequently:true});
   const l=name=>{ctx.clearRect(0,0,1,1);ctx.fillStyle=css.getPropertyValue(name).trim();ctx.fillRect(0,0,1,1);const rgb=[...ctx.getImageData(0,0,1,1).data].slice(0,3).map(v=>{const c=v/255;return c<=.04045?c/12.92:((c+.055)/1.055)**2.4;});return rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722;};
   const ratio=(a,b)=>{const x=l(a),y=l(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
   return {text:ratio("--home-fg","--color-background"),muted:ratio("--home-muted-fg","--color-background"),mutedAccent:ratio("--home-muted-fg","--color-accent"),primary:ratio("--home-primary-ink","--home-primary")};
  });
  if(!baseline)for(const [key,r] of Object.entries(ratios))assert.ok(r>=4.5,theme+" "+key+" contrast "+r);
  contrasts.push({theme,...ratios});await p.locator("#home-theme").click();
 }
 await writeFile(join(out,width+"-contrast.json"),JSON.stringify(contrasts,null,2));
 const audit=async(name,root=p.locator("body"))=>{
  const s=await root.ariaSnapshot();await writeFile(join(out,width+"-"+name+".txt"),s);
  // Accessible-name audit: empty names in controls that can be reached in the current state.
  const unnamed=s.split("\n").filter(l=>/^\s*- (button|link|combobox|textbox|slider|checkbox|radio|switch)(?::|\s*\[|\s*$)/.test(l));
  if(!baseline)assert.deepEqual(unnamed,[],width+" "+name+" unnamed controls");records.push({width,name,unnamed});
 };
 await audit("home");
 await p.locator("#home-download").click();await p.locator("#export-dialog").waitFor();await audit("export",p.locator("#export-dialog"));await p.locator("#export-close").click();
 for(const part of ["cover","cv","letter"]){
  if(await p.locator("#editor-home").isVisible())await p.locator("#editor-home").click();
  await p.locator('[data-open-part="'+part+'"]').click();
  const panel=p.locator('#documents [data-editor-part="'+part+'"]');
  await audit(part+"-form",panel);await panel.getByRole("tab",{name:"Gestalten"}).click();await audit(part+"-design",panel);
  if(part!=="cover"){
   const card=panel.locator("#"+part+"-dossier-chrome"),details=card.locator("..");
   if(!await details.evaluate(e=>e.open))await details.locator("summary").click();
   const text=await card.innerText();if(!baseline){assert.match(text,/Kopfzeile/);assert.match(text,/Fusszeile/);assert.doesNotMatch(text,/\b(?:Header|Footer|Kontaktheader|Kontakt-Header)\b/);}
   const header=card.locator("#"+part+"-chrome-header-mode"),footer=card.locator("#"+part+"-chrome-footer-mode");
   assert.equal(await header.getAttribute("aria-label"),baseline?"Header":"Kopfzeile");assert.equal(await footer.getAttribute("aria-label"),baseline?"Footer":"Fusszeile");
   await card.locator("#"+part+"-chrome-header-mode").scrollIntoViewIfNeeded();await p.screenshot({path:join(out,part+"-chrome-"+width+".png")});
   await audit(part+"-chrome",card);
  }
  const chevron=p.locator("#editor-history .history-chevron");if(!baseline)assert.equal(await chevron.evaluate(e=>getComputedStyle(e).transitionDuration),"0s");
  if(part==="letter"){
   await panel.getByRole("tab",{name:"Ausfüllen"}).click();await p.locator(".letter-rich-input").focus();
   assert.match(await p.locator(".letter-rich-input").evaluate(e=>getComputedStyle(e).boxShadow),/inset/);
   assert.ok(await p.locator(".letter-rich-input").evaluate(e=>document.activeElement===e));
  }
  await p.locator("#editor-menu").click();await audit(part+"-menu",p.locator("#standalone-actions"));await p.keyboard.press("Escape");
 }
 assert.deepEqual(await savedDossier(p),before);assert.deepEqual(errors,[]);console.log("PASS",width);await p.close();
}await writeFile(join(out,"inventory.json"),JSON.stringify(records,null,2));}finally{await b.close();}
