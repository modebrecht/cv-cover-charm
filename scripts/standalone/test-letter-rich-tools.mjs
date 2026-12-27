import assert from "node:assert/strict";
import {resolve,join} from "node:path";
import {mkdir} from "node:fs/promises";
import {pathToFileURL} from "node:url";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
import {savedDossier,waitForPersisted} from "./persisted-dossier.mjs";
const [url,out]=process.argv.slice(2);
const engines=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const engine=process.env.CV_BROWSER_ENGINE??"chromium",binary=engine==="webkit"?process.env.WEBKIT_BIN:process.env.CHROMIUM_BIN;
const browser=await engines[engine].launch(binary?{executablePath:binary}:{});
const fixture=modernQaFixture();
if(process.env.CV_CUSTOM_LETTER_ROLES==="1"){
  fixture.letter.design.bodyFontSizePt=11.5;
  fixture.letter.design.bodyFont="sans";
  fixture.letter.design.recipientTypography={font:"times",fontSizePt:12,italic:true};
  fixture.letter.design.ruleAfterRecipient=true;
}
const lines=["Lernfreude und Informatik","Zwei Spalten sind für kurze Texte geeignet, wenn beide Inhalte gut lesbar bleiben und die Zeilen ordentlich umbrechen.","Erste Zeile der Liste","Zweite Zeile der Liste","Schlusssatz bleibt unverändert."];
Object.assign(fixture.letter.data,{bodyMode:"unified-v1",text:lines.join("\n"),richTextHtml:"",anrede:"",gruss:"",unterschrift:""});
try {
 await mkdir(out,{recursive:true});
 for(const width of [390,1280]){
  const p=await browser.newPage({viewport:{width,height:900},hasTouch:width===390});
  const errors=[];p.on("pageerror",e=>errors.push(e.message));
  await p.goto(url);await p.locator("#load").setInputFiles({name:"qa.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(fixture))});
  await waitForPersisted(p,j=>j?.letter.data.text===lines.join("\n"));await p.locator('[data-open-part="letter"]').click();
  const e=p.locator("#letter-text"),btn=name=>p.getByRole("button",{name,exact:true}),html=async()=>(await savedDossier(p)).letter.data.richTextHtml;
  await e.waitFor();const before=await savedDossier(p);
  const select=async(index,from=0,to=null)=>e.evaluate((el,{index,from,to})=>{el.focus({preventScroll:true});const b=el.children[index];const n=b.firstChild;const r=document.createRange();if(to===null)r.selectNodeContents(b);else {r.setStart(n,from);r.setEnd(n,to);}const s=getSelection();s.removeAllRanges();s.addRange(r);el.dispatchEvent(new KeyboardEvent("keyup",{bubbles:true}));},{index,from,to});
  await select(0,0,10);await btn("Fett").click();await waitForPersisted(p,j=>j?.letter.data.richTextHtml.includes("<strong>Lernfreude</strong>"));
  await btn("Rückgängig").click();await waitForPersisted(p,j=>!j?.letter.data.richTextHtml.includes("<strong>"));
  await btn("Wiederholen").click();await waitForPersisted(p,j=>j?.letter.data.richTextHtml.includes("<strong>Lernfreude</strong>"));
  await select(0);await p.locator('input[aria-label="Schriftfarbe"]').evaluate(el=>{el.value="#224466";el.dispatchEvent(new Event("input",{bubbles:true}));});
  await waitForPersisted(p,j=>j?.letter.data.richTextHtml.includes('data-letter-text-color="#224466"'));
  await select(0);await btn("Formatierung entfernen").click();await waitForPersisted(p,j=>!j?.letter.data.richTextHtml.includes("<strong>")&&!j?.letter.data.richTextHtml.includes("data-letter-text-color"));
  const more=btn("Weitere Werkzeuge");assert.equal(await more.getAttribute("aria-expanded"),"false");await more.click();assert.equal(await more.getAttribute("aria-expanded"),"true");
  await btn("Linksbündig").click();await waitForPersisted(p,j=>j?.letter.data.richTextHtml.includes('data-align="left"'));
  await btn("Blocksatz").click();await waitForPersisted(p,j=>!j?.letter.data.richTextHtml.includes('data-align="left"'));
  await select(1);await btn("3 Spalten").click();await waitForPersisted(p,j=>j?.letter.data.richTextHtml.includes('data-columns="3"'));
  await btn("1 Spalte").click();await waitForPersisted(p,j=>!j?.letter.data.richTextHtml.includes('data-columns='));
  await select(1);const cols=width===390?2:3;await btn(cols+" Spalten").click();await waitForPersisted(p,j=>j?.letter.data.richTextHtml.includes('data-columns="'+cols+'"'));
  for(const [label,value] of [["Bullet","bullet"],["Strich","dash"],["Plus","plus"],["Punkt zentriert","dot"],["Kein Zeichen","none"],["Bullet","bullet"]]){
    await select(2);await btn("Liste").click();await btn(label).click();await waitForPersisted(p,j=>value==="none"?!j?.letter.data.richTextHtml.includes("data-list="):j?.letter.data.richTextHtml.includes('data-list="'+value+'"'));
  }
  await select(3);await btn("Tabelle").click();assert.equal(await p.getByRole("gridcell").count(),64);
  await p.keyboard.press("ArrowDown");await p.keyboard.press("ArrowRight");
  assert.equal(await p.getByRole("gridcell",{name:"Tabelle 2 × 2 einfügen"}).evaluate(el=>el===document.activeElement),true);
  await p.keyboard.press("Enter");await waitForPersisted(p,j=>j?.letter.data.richTextHtml.includes("<table data-letter-table>"));
  assert.equal(await e.locator("td").count(),4);
  for(const [i,word] of ["Alpha","Beta","Gamma","Delta"].entries()){
    await e.locator("td").nth(i).evaluate(el=>{const r=document.createRange();r.selectNodeContents(el);r.collapse(true);const s=getSelection();s.removeAllRanges();s.addRange(r);});
    await p.keyboard.insertText(word);
    await waitForPersisted(p,j=>j?.letter.data.richTextHtml.includes(word));
  }
  await select(5);await p.locator('input[aria-label="Schriftfarbe"]').evaluate(el=>{el.value="#224466";el.dispatchEvent(new Event("input",{bubbles:true}));});await waitForPersisted(p,j=>j?.letter.data.richTextHtml.includes('data-letter-text-color="#224466"'));await select(5);await btn("Trennlinie einfügen").click();await waitForPersisted(p,j=>j?.letter.data.richTextHtml.includes("<hr>"));
  const saved=await savedDossier(p);for(const line of lines)assert.ok(saved.letter.data.text.includes(line),line);
  assert.deepEqual(saved.cover,before.cover);assert.deepEqual(saved.cv,before.cv);
  await p.screenshot({path:join(out,width+"-editor.png"),animations:"disabled"});
  for(const format of ["pdf","docx"]){await p.locator("#editor-download").click();await p.locator("#export-part").click();await p.locator('[data-export-format="'+format+'"]').click();const dl=p.waitForEvent("download",{timeout:30000});await p.locator("#export-submit").click();const downloaded=await Promise.race([dl,p.locator("#export-dialog [role=alert]").waitFor({state:"visible",timeout:30000}).then(async()=>{throw Error(await p.locator("#export-dialog [role=alert]").innerText());})]);await downloaded.saveAs(join(out,width+"."+format));await p.locator("#export-dialog").waitFor({state:"hidden"});}
  await p.reload();await p.waitForFunction(()=>document.querySelector("#letter-text"));assert.equal(await html(),saved.letter.data.richTextHtml);
  assert.deepEqual(errors,[]);console.log("PASS",width);await p.close();
 }
}finally{await browser.close();}
