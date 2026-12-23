/** Exercise both split legacy rich text and a combined imported body through
 * the real form, JSON persistence and direct PDF/native editable downloads. */
import assert from "node:assert/strict";
import {mkdir,readFile} from "node:fs/promises";
import {resolve,join} from "node:path";
import {pathToFileURL} from "node:url";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
const [url,out]=process.argv.slice(2);
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
const storage=()=>JSON.parse(localStorage.getItem("cvcc-standalone:v1:"+new URL("./",location.href).pathname));
const synthetic="<div data-align=\"left\">Ich lerne <strong>Informatik</strong> und <em>gestalte Webseiten</em>.</div><div data-align=\"right\"><span data-letter-text-color=\"#224466\">Farbiger Absatz</span></div>";
try {
  for(const [width,combined] of [[390,true],[1280,false]]) {
    const fixture=modernQaFixture();
    Object.assign(fixture.letter.data,{anrede:"Guten Tag Frau Muster",text:"Ich lerne Informatik und gestalte Webseiten.\nFarbiger Absatz",
      richTextHtml:synthetic,gruss:"Freundliche Grüsse",unterschrift:"Lea Müller"});
    if(combined) {
      fixture.letter.data.bodyMode="imported-unified-v1";
      fixture.letter.data.importedBody={text:"Guten Tag Frau Muster\n\n"+fixture.letter.data.text+"\n\nFreundliche Grüsse\nLea Müller",
        richTextHtml:'<div data-align="justify">Guten Tag Frau Muster</div><div data-align="justify"><br></div>'+synthetic+
          '<div data-align="justify"><br></div><div data-align="justify">Freundliche Grüsse</div><div data-align="justify">Lea Müller</div>'};
    }
    const p=await browser.newPage({viewport:{width,height:900},hasTouch:width===390});
    const errors=[],outside=[];
    p.on("pageerror",e=>errors.push(e.message));p.on("console",m=>{if(m.type()==="error")errors.push(m.text())});
    p.on("request",r=>{if(!r.url().startsWith(url)&&!/^(blob|data):/.test(r.url()))outside.push(r.url())});
    await p.goto(url);await p.locator("#load").setInputFiles({name:"rich.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(fixture))});
    await p.waitForFunction(()=>JSON.parse(localStorage.getItem("cvcc-standalone:v1:"+new URL("./",location.href).pathname))?.letter.data.richTextHtml?.includes("Informatik"));
    await p.locator('[data-open-part="letter"]').click();
    const editor=p.locator('#letter-text[contenteditable="true"]');
    await editor.waitFor();
    assert.ok(await editor.evaluate(e=>e.getBoundingClientRect().height>=350));
    const before=await p.evaluate(storage);
    assert.deepEqual(before.letter.data,fixture.letter.data,"Opening the editor must not migrate or modify imported data");
    assert.equal(await editor.locator("strong").innerText(),"Informatik");
    assert.equal(await editor.locator("em").innerText(),"gestalte Webseiten");
    assert.equal(await p.locator("#letter-anrede").count(),0);
    // Real typing in a formatted span (preserve formatting of untouched text).
    await editor.evaluate(e=>{e.focus();const n=e.querySelector("strong").firstChild;const r=document.createRange();
      r.setStart(n,n.length);r.collapse(true);const s=getSelection();s.removeAllRanges();s.addRange(r);});
    await p.keyboard.insertText(" und IT");
    await p.waitForFunction(()=>JSON.parse(localStorage.getItem("cvcc-standalone:v1:"+new URL("./",location.href).pathname)).letter.data.text.includes("Informatik und IT"));
    // Actual toolbar formatting, no text selection lost by clicking the button.
    await editor.evaluate(e=>{e.focus();const n=e.querySelector("em").firstChild;const r=document.createRange();r.selectNodeContents(n);const s=getSelection();s.removeAllRanges();s.addRange(r);e.dispatchEvent(new KeyboardEvent("keyup",{bubbles:true}));});
    await p.getByRole("button",{name:"Unterstrichen",exact:true}).click();
    await p.waitForFunction(()=>JSON.parse(localStorage.getItem("cvcc-standalone:v1:"+new URL("./",location.href).pathname)).letter.data.richTextHtml.includes("<u>"));
    // Clipboard includes an active image/event handler; only safe formatting
    // may enter the edit surface, with no external fetch.
    await editor.evaluate(e=>{e.focus();const r=document.createRange();r.selectNodeContents(e);r.collapse(false);const s=getSelection();s.removeAllRanges();s.addRange(r);
      const d=new DataTransfer();d.setData("text/html",'<div><strong>Zusatznotiz</strong><img src="https://example.invalid/tracker.png" onerror="alert(1)"></div>');d.setData("text/plain","Zusatznotiz");
      e.dispatchEvent(new ClipboardEvent("paste",{clipboardData:d,bubbles:true,cancelable:true}));});
    await p.waitForFunction(()=>JSON.parse(localStorage.getItem("cvcc-standalone:v1:"+new URL("./",location.href).pathname)).letter.data.text.includes("Zusatznotiz"));
    const saved=await p.evaluate(storage);
    assert.match(saved.letter.data.richTextHtml,/<strong>Informatik und IT<\/strong>/);
    assert.match(saved.letter.data.richTextHtml,/<(?:em|u)>/);
    assert.match(saved.letter.data.richTextHtml,/data-letter-text-color="#224466"/);
    assert.doesNotMatch(saved.letter.data.richTextHtml,/<img|onerror|example.invalid/);
    assert.deepEqual(saved.cover,before.cover);assert.deepEqual(saved.cv,before.cv);
    assert.equal(saved.letter.data.bodyMode,"unified-v1");assert.equal(saved.letter.data.importedBody,undefined);
    for(const k of ["anrede","gruss","unterschrift"])assert.equal(saved.letter.data[k],"");
    assert.equal(saved.letter.data.text.match(/Guten Tag Frau Muster/g)?.length,1);
    // Snapshot visual result and export the actual package files.
    await p.waitForFunction(()=>document.querySelector("#preview").textContent.includes("Informatik und IT"));
    const dir=join(out,combined?"combined":"split");await mkdir(dir,{recursive:true});
    await p.screenshot({path:join(dir,"editor.png"),animations:"disabled"});
    for(const [button,ext] of [["#download","json"],["#browser-pdf","pdf"],["#native-docx","docx"]]){
      const pending=p.waitForEvent("download",{timeout:90000});await p.locator(button).evaluate(e=>e.click());
      await (await pending).saveAs(join(dir,"dossier."+ext));
    }
    assert.deepEqual(JSON.parse(await readFile(join(dir,"dossier.json"),"utf8")).letter.data,saved.letter.data);
    // Reload and reimport verifies the stored rich markup and role content.
    await p.reload();
    await p.waitForFunction(()=>document.querySelector("#letter-text[contenteditable]") || document.querySelector('[data-open-part="letter"]')?.getClientRects().length);
    if(!await p.locator('#letter-text[contenteditable="true"]').isVisible())await p.locator('[data-open-part="letter"]').click();
    await p.locator('#letter-text[contenteditable="true"]').waitFor();
    assert.ok((await p.locator("#letter-text").innerText()).includes("Informatik und IT"));
    assert.deepEqual((await p.evaluate(storage)).letter.data,saved.letter.data);
    // The intentionally hostile clipboard handler can produce a CSP block
    // during inert parsing; it must never execute or make a network request.
    const blocked=errors.filter(e=>e.includes("Executing inline event handler violates"));
    assert.ok(blocked.length<=1);
    assert.deepEqual(errors.filter(e=>!blocked.includes(e)),[]);assert.deepEqual(outside,[]);
    console.log(JSON.stringify({width,mode:combined?"combined":"split",errors,outside}));
    await p.close();
  }
}finally{await browser.close()}
