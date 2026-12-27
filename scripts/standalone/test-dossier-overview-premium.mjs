import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve,join} from "node:path";
import {mkdir} from "node:fs/promises";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
const [url,out]=process.argv.slice(2),baseline=process.env.BASELINE==="1";
await mkdir(out,{recursive:true});
const {chromium}=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN});
const data=(company,title,code)=>{const f=modernQaFixture();f.cover.data.lehrbetrieb=company;if(title)f.dossierTitle=title;if(code)f.applicationStatus={code};return {name:company+".json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(f))};};
const fixtures=[data("Muster Informatik AG","Meine Bewerbung","sent"),data("Bäckerei Sonnenschein",null,"waiting"),data("Eine Firma mit einem aussergewöhnlich langen Namen und mehreren Niederlassungen",null,"invited"),data("Werkstatt Muster",null,"accepted"),data("Dorfgarage",null,"declined")];
try{
 for(const [width,height] of [[320,640],[390,844],[768,1024],[1280,850]]){
  const p=await browser.newPage({viewport:{width,height},hasTouch:width<800});p.setDefaultTimeout(15000);
  await p.goto(url);await p.waitForFunction(()=>!document.querySelector("#home-library").disabled);
  const d=p.locator("#dossier-library-dialog");
  await p.locator("#home-library").click();await d.waitFor();
  await p.screenshot({path:join(out,"initial-"+width+".png")});
  if(!baseline){assert.equal(await d.locator("#library-count").innerText(),"0 Dossiers");assert.ok(await d.locator("#library-backup").isDisabled());assert.ok(await d.locator("#library-new").isEnabled());assert.ok(await d.locator("#library-import").isEnabled());}
  await d.locator("#library-close").click();
  await p.locator("#load").setInputFiles(fixtures);
  await d.waitFor();await d.locator(".library-row").nth(4).waitFor();
  await d.locator("#library-message-close").click();
  // Deterministic timestamps/order for like-for-like visual comparisons. Only
  // synthetic imported fixtures in this fresh isolated browser are touched.
  await d.locator("#library-close").click();
  await p.evaluate(async companies=>{
    const req=indexedDB.open("cvcc-standalone:v1:"+new URL("./",location.href).pathname+":dossiers");
    const db=await new Promise((res,rej)=>{req.onsuccess=()=>res(req.result);req.onerror=()=>rej(req.error);});
    try{
      const tx=db.transaction("dossiers","readwrite"),store=tx.objectStore("dossiers");
      const all=store.getAll();
      all.onsuccess=()=>{for(const r of all.result){const rank=companies.indexOf(r.model.cover?.data?.lehrbetrieb);if(rank>=0){const time=Date.UTC(2026,11,27,10,0)-rank*60000;store.put({...r,updated:time,created:time});}}};
      await new Promise((res,rej)=>{tx.oncomplete=res;tx.onerror=()=>rej(tx.error);tx.onabort=()=>rej(tx.error);});
    }finally{db.close();}
  },["Muster Informatik AG","Bäckerei Sonnenschein","Eine Firma mit einem aussergewöhnlich langen Namen und mehreren Niederlassungen","Werkstatt Muster","Dorfgarage"]);
  await p.locator("#home-library").click();await d.waitFor();
  await d.locator(".library-row").nth(4).waitFor();
  const row=d.locator(".library-row").filter({hasText:"Meine Bewerbung"}).first();
  const search=d.locator("#library-search");
  const bounds=await d.boundingBox();
  await search.fill("Meine Bewerbung");await row.waitFor();
  if(!baseline)assert.deepEqual(await d.boundingBox(),bounds);
  await p.screenshot({path:join(out,"custom-"+width+".png")});
  if(!baseline){await search.fill("nichtvorhandenXYZ");assert.ok(await d.locator("#library-no-matches").isVisible());assert.equal(await d.locator(".library-row:visible").count(),0);assert.deepEqual(await d.boundingBox(),bounds);}
  await d.locator("#library-search-clear").click();
  if(!baseline)assert.deepEqual(await d.boundingBox(),bounds);
  const layout=async()=>d.evaluate(e=>({overflow:[e,...e.querySelectorAll(".library-row,.library-open,.library-edit-panel,.dossier-library-footer")].filter(x=>x.getClientRects().length&&x.scrollWidth>x.clientWidth+2).map(x=>x.className||x.id),pencils:[...e.querySelectorAll(".library-pencil")].map(x=>x.getBoundingClientRect().height)}));
  assert.deepEqual((await layout()).overflow,[]);
  await p.screenshot({path:join(out,"list-"+width+".png")});
  await row.locator(".library-pencil").click();
  await p.screenshot({path:join(out,"edit-"+width+".png")});
  assert.deepEqual((await layout()).overflow,[]);
  if(!baseline){
    assert.ok(await row.getByText("Informatikerin EFZ · Muster Informatik AG",{exact:true}).isVisible());
    assert.equal(await row.locator(".library-pencil").getAttribute("aria-expanded"),"true");
    assert.ok(await row.locator(".library-status-readonly").isHidden());
    assert.ok(await row.getByRole("button",{name:"Kopie"}).isVisible());
    assert.ok(await row.getByRole("button",{name:"Löschen"}).isVisible());
    await search.fill("muster informatik");assert.ok(await row.isVisible());
    await d.locator("#library-search-clear").click();
    await row.locator(".library-pencil").click();
  }else await row.locator(".library-pencil").click();
  await d.locator("#library-close").click();
  await p.locator("#home-theme").click();await p.locator("#home-theme").click();
  await p.locator("#home-library").click();await d.waitFor();
  await p.screenshot({path:join(out,"dark-"+width+".png")});
  assert.deepEqual((await layout()).overflow,[]);
  await p.close();
  console.log("PASS "+width);
 }
}finally{await browser.close();}
