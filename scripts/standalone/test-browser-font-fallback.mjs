import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve} from "node:path";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
const [url]=process.argv.slice(2);
const engines=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href);
const engine=process.env.CV_BROWSER_ENGINE??"chromium";
const binary=engine==="webkit"?process.env.WEBKIT_BIN:process.env.CHROMIUM_BIN;
const browser=await engines[engine].launch(binary?{executablePath:binary}:{});
try {
 const p=await browser.newPage({viewport:{width:820,height:1180}});
 const requests=[],errors=[];
 p.on("request",r=>requests.push(r.url()));p.on("pageerror",e=>errors.push(e.message));
 await p.goto(url);
 await p.locator("#load").setInputFiles({name:"font-check.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(modernQaFixture()))});
 await p.waitForFunction(()=>!document.querySelector("#native-docx").disabled);
 const profiles=await p.evaluate(async()=>{const m=await import("./native-docx.mjs");return m.standaloneBrowserFontProfiles()});
 if(process.env.CV_EXPECT_FALLBACK==="1") {
  assert.deepEqual(profiles,{sans:"CVCC Compatible Sans",times:"CVCC Compatible Serif"});
  assert.equal(requests.filter(u=>u.includes("CVCCCompatible")).length,8);
 } else if(process.env.CV_EXPECT_FALLBACK==="0") {
  assert.deepEqual(profiles,{});
  assert.equal(requests.filter(u=>u.includes("CVCCCompatible")).length,0);
 }
 assert.deepEqual(errors,[]);
 console.log({engine,profiles,compatibleRequests:requests.filter(u=>u.includes("CVCCCompatible")).length});
} finally {await browser.close();}
