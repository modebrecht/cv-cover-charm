import {clickSaveDraft} from "./editor-action-paths.mjs";
import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve,join} from "node:path";
import {mkdir,writeFile} from "node:fs/promises";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
import {citrusQaFixture} from "./citrus-qa-fixture.mjs";
import {savedDossier,waitForPersisted} from "./persisted-dossier.mjs";
const [url,out]=process.argv.slice(2),{chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href),browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
const save=async(page,format,path)=>{
  await page.locator("#editor-download").click();await page.locator("#export-part").click();await page.locator('[data-export-format="'+format+'"]').click();
  const dl=page.waitForEvent("download",{timeout:30000});await page.locator("#export-submit").click();
  const file=await Promise.race([dl,page.locator("#export-dialog [role=alert]").waitFor({state:"visible",timeout:30000}).then(async()=>{throw Error(await page.locator("#export-dialog [role=alert]").innerText());})]);await file.saveAs(path);await page.locator("#export-dialog").waitFor({state:"hidden"});
};
const fixture=(template,mode,sign,long,details=false)=>{
  const f=template==="citrus"?citrusQaFixture():modernQaFixture();f.letter.design.template=template;
  f.chrome.sync=false;Object.assign(f.chrome.letter,{headerMode:mode,headerHeightMm:mode==="contact"?32:4,headerGapMm:4,letterRecipientOffsetYMm:0,headerFontSizePt:mode==="contact"?11:null});
  if(details)Object.assign(f.chrome.letter,{footerMode:"details",footerHeightMm:28,footerFontSizePt:10});
  const d=f.letter.data;d.text=[d.anrede,"",d.text,"",d.gruss,d.unterschrift].join("\n");d.bodyMode="unified-v1";d.anrede=d.gruss=d.unterschrift="";if(long)d.text=Array.from({length:4},(_,i)=>"Abschnitt "+(i+1)+"\n"+d.text).join("\n\n");
  return f;
};
try{await mkdir(out,{recursive:true});
 for(const [width,template,mode,sign,long,details] of [[390,"modern","compact",4,false],[768,"citrus","contact",6,false],[1280,"human","compact",-4,true],[768,"modern","contact",0,false,true]]){
  const name=template+"-"+mode+(details?"-footer":"");if(process.argv[4]&&process.argv[4]!==name)continue;const p=await browser.newPage({viewport:{width,height:900},hasTouch:width===390});
  const errors=[];p.on("pageerror",e=>errors.push(e.message));const f=fixture(template,mode,sign,long,details);
  await p.goto(url);await p.locator("#load").setInputFiles({name:"qa.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))});
  await p.waitForFunction(()=>!document.querySelector("#native-docx").disabled);const initial=await savedDossier(p);
  await p.locator('[data-open-part="letter"]').click();const panel=p.locator('#editor-panel [data-editor-part="letter"]');
  const fill=panel.getByRole("tab",{name:"Ausfüllen"}),design=panel.getByRole("tab",{name:"Gestalten"});
  for(const group of ["person","employer","attachments"]){const details=panel.locator('[data-letter-form-group="'+group+'"]').locator("..");if(!await details.evaluate(el=>el.open))await details.locator("summary").click();}
  await panel.locator(".letter-context-details summary").click();
  const roles=[["sender",details?"times":"sans","11"],["recipient","times","12"],["subject","sans","15"],["date","times","11.5"],["body","sans","11.5"],["attachments","times","11.5"]];
  for(const [role,font,size] of roles){await panel.locator("#letter-font-"+role).selectOption(font);await panel.locator("#letter-size-"+role).fill(size);}
  await waitForPersisted(p,j=>details?j?.chrome.letter.footerFontSizePt===11.5:j?.letter.design.attachmentsFontSizePt===11.5);
  await design.click();const layout=panel.locator("#letter-layout");await layout.waitFor({state:"attached"});await layout.locator("..").locator("summary").click();
  await panel.locator("#letter-recipient-offset").fill(String(sign));
  for(const key of ["senderAlign","recipientAlign","dateAlign"])await panel.locator('[data-letter-alignment="'+key+':right"]').click();
  for(const [role,label] of [["senderTypography","Eigene Anschrift"],["recipientTypography","Empfängeranschrift"],["subjectTypography","Betreff"]]){
    const box=layout.locator('[data-letter-role-typography="'+role+'"]');await box.locator('input[type=color]').fill("#173b58");for(const txt of ["Fett","Kursiv","Unterstrichen"]){const b=box.getByRole("button",{name:label+" "+txt,exact:true});if(await b.getAttribute("aria-pressed")!=="true")await b.click();}
  }
  for(const key of ["ruleAfterSender","ruleAfterRecipient","ruleAfterSubject"])await panel.locator("#letter-layout-"+key).check();
  const d=await waitForPersisted(p,j=>j?.letter.design.ruleAfterSubject===true);
  assert.equal(d.chrome.letter.letterRecipientOffsetYMm,sign);assert.deepEqual(d.chrome.cv,initial.chrome.cv);assert.deepEqual(d.cover,initial.cover);assert.deepEqual(d.cv,initial.cv);assert.deepEqual(d.letter.data,initial.letter.data);
  assert.equal(d.letter.design.recipientTypography.font,"times");assert.equal(d.letter.design.recipientTypography.fontSizePt,12);assert.equal(d.letter.design.subjectTypography.fontSizePt,15);
  await p.waitForTimeout(250);
  const read=()=>p.evaluate(()=>{
    const page=document.querySelector('#preview [data-document="letter"]'),r=page.getBoundingClientRect();const scale=210/r.width;
    const props=id=>{const el=page.querySelector('[data-letter-block="'+id+'"]');if(!el)return null;const style=getComputedStyle(el),b=el.getBoundingClientRect();return {family:style.fontFamily,size:parseFloat(style.fontSize)*scale*72/25.4,align:style.textAlign,color:style.color,bold:style.fontWeight,italic:style.fontStyle,underline:el.firstElementChild?getComputedStyle(el.firstElementChild).textDecorationLine:style.textDecorationLine,top:(b.y-r.y)*scale,bottom:(b.bottom-r.y)*scale};};
    const labels=["Lea Müller","Beispiel AG","Herr Thomas Weber","Industriestrasse 8","15.11.2026","Bewerbung um eine Lehrstelle","Die Informatik","In der Schule","Gerne möchte ich","Freundliche Grüsse","Beilagen","Zeugnis"];
    const found={};for(const [i,sheet] of [...document.querySelectorAll('#preview [data-document="letter"]')].entries()){const pr=sheet.getBoundingClientRect(),walk=document.createTreeWalker(sheet,NodeFilter.SHOW_TEXT);for(let n=walk.nextNode();n;n=walk.nextNode()){for(const key of labels){if(found[key])continue;const at=n.data.indexOf(key);if(at<0)continue;const range=document.createRange();range.setStart(n,at);range.setEnd(n,at+key.length);const rect=range.getBoundingClientRect();if(rect.width>0&&rect.height>0)found[key]=[i,(rect.x-pr.x)*210/pr.width,(rect.y-pr.y)*297/pr.height,rect.width*210/pr.width,rect.height*297/pr.height];}}}
    return {roles:Object.fromEntries(["sender","header","recipient","date","subject","body","attachments"].map(k=>[k,props(k)])),rules:page.querySelectorAll(".letter-authored-divider").length,pages:document.querySelectorAll('#preview [data-document="letter"]').length,anchors:found};
  });
  const web=await read();console.log(name,JSON.stringify(web.roles),web.pages);assert.equal(web.roles.recipient.align,"right");assert.equal(web.roles.date.align,"right");assert.match(web.roles.recipient.family,/Times/);assert.equal(web.roles.recipient.italic,"italic");assert.equal(web.roles.recipient.underline,"underline");assert.equal(web.rules,mode==="contact"?2:3);if(details){assert.match(web.roles.header.family,/Times/);assert.match(web.roles.attachments.family,/Times/);assert.ok(Math.abs(web.roles.attachments.size-11.5)<.02);}
  await writeFile(join(out,name+".json"),JSON.stringify(d));await writeFile(join(out,name+"-web.json"),JSON.stringify(web,null,2));
  for(const fmt of ["pdf","docx"])await save(p,fmt,join(out,name+"."+fmt));
  // Actual JSON download and independent browser import, not just local reload.
  await p.locator("#editor-menu").click();
  const jsonDownload=p.waitForEvent("download",{timeout:30000});await clickSaveDraft(p);
  const savedFile=await jsonDownload,bytes=[];for await(const chunk of await savedFile.createReadStream())bytes.push(chunk);
  const savedJson=Buffer.concat(bytes);const fresh=await browser.newPage({viewport:{width,height:900}});
  await fresh.goto(url);await fresh.locator("#load").setInputFiles({name:"role-roundtrip.json",mimeType:"application/json",buffer:savedJson});
  const imported=await waitForPersisted(fresh,j=>j?.letter.design.ruleAfterSubject===true);
  assert.deepEqual(imported.letter,d.letter);assert.deepEqual(imported.chrome,d.chrome);await fresh.close();
  await p.reload();await p.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");await fill.click();
  assert.equal(await panel.locator("#letter-size-recipient").inputValue(),"12");
  await design.click();await layout.waitFor({state:"attached"});await layout.locator("..").locator("summary").click();
  assert.equal(await panel.locator("#letter-recipient-offset").inputValue(),String(sign));
  if(await layout.getByRole("button",{name:"Zentrierte Standardposition"}).isEnabled())await layout.getByRole("button",{name:"Zentrierte Standardposition"}).click();
  await layout.locator('[data-letter-role-typography="recipientTypography"]').getByRole("button",{name:"Vorlage",exact:true}).click();
  await fill.click();assert.equal(await panel.locator("#letter-size-recipient").inputValue(),"10");
  const r=await savedDossier(p);assert.equal(r.chrome.letter.letterRecipientOffsetYMm,0);assert.equal(r.letter.design.recipientTypography,undefined);assert.deepEqual(errors,[]);
  console.log("PASS",name);await p.close();
 }
}finally{await browser.close();}
