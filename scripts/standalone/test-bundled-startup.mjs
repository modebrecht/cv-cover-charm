// Regression test for the deployed asset graph (not raw source modules).
import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve} from "node:path";

const [url]=process.argv.slice(2);
if(!url?.endsWith("/"))throw Error("Pass a packaged static URL ending in slash.");
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE?pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href:"playwright");
const browser=await chromium.launch(process.env.CHROMIUM_BIN?{executablePath:process.env.CHROMIUM_BIN}:{});
try{
 for(const width of [390,1280]){
  const context=await browser.newContext({viewport:{width,height:844},hasTouch:width===390});
  const page=await context.newPage(),requests=[],errors=[],external=[];
  page.on("request",request=>{
    if(request.url().startsWith(url))requests.push(new URL(request.url()).pathname);
    else if(!/^(blob|data|about):/.test(request.url()))external.push(request.url());
  });
  page.on("pageerror",error=>errors.push(error.message));
  await page.goto(url);
  await page.waitForFunction(()=>!document.querySelector("#home-library").disabled);
  await page.waitForLoadState("networkidle");
  assert.ok(requests.length<=15,"Empty startup unexpectedly requested "+requests.length+" files.");
  const optional=/native-docx|browser-pdf|pdf-merge|pdf-preview-assets/;
  assert.ok(!requests.some(file=>optional.test(file)));
  assert.equal(await page.locator('link[rel="stylesheet"]').count(),1);
  assert.equal(await page.evaluate(async()=>{
    const icon=document.querySelector('link[rel="icon"]');
    if(!icon?.href.startsWith("data:image/svg+xml,"))return false;
    const test=new Image();test.src=icon.href;await test.decode();return test.naturalWidth>0;
  }),true);
  // The first click fetches the organizer UI, but no PDF libraries until a
  // document is chosen. The second click reuses exactly the same module.
  const startupRequests=requests.length;
  await page.locator("#home-pdf-organizer").click();
  await page.locator("#pdf-organizer-dialog").waitFor();
  await page.waitForLoadState("networkidle");
  assert.ok(requests.slice(startupRequests).some(file=>file.endsWith(".mjs")));
  assert.ok(!requests.some(file=>optional.test(file)));
  await page.locator("#po-close").click();
  const firstOpen=requests.length;
  await page.locator("#home-pdf-organizer").click();
  await page.locator("#pdf-organizer-dialog").waitFor();
  await page.waitForLoadState("networkidle");
  assert.equal(requests.length,firstOpen);
  await page.locator("#po-close").click();
  // The historical module URLs still expose the same implementation, not
  // copies of the validator or storage state.
  const {names,singleton}=await page.evaluate(async()=>{
    const validator=await import(new URL("./dossier-validation.mjs",location.href));
    const project=await import(new URL("./project.mjs",location.href));
    return {names:Object.keys(validator).sort(),singleton:Object.keys(validator).every(name=>validator[name]===project[name])};
  });
  assert.deepEqual(names,["isFlatCoverLayout","validDossierProjectPart","validDossierProjectSettings"]);
  assert.ok(singleton);
  await page.locator("#home-device-backup").click();
  await page.locator("#device-backup-dialog").waitFor();
  await page.waitForLoadState("networkidle");
  assert.ok(!requests.some(file=>optional.test(file)));
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  console.log(width+"px: "+startupRequests+" startup requests; local inline favicon; optional UI/engines lazy; shared validator API.");
  await context.close();
 }
}finally{await browser.close();}
