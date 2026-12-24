import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve} from "node:path";
import {citrusQaFixture} from "./citrus-qa-fixture.mjs";

const [url,output]=process.argv.slice(2);
if (!url?.endsWith("/")) throw new Error("Pass the static package URL.");
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE
  ? pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href : "playwright");
const browser=await chromium.launch(process.env.CHROMIUM_BIN?{executablePath:process.env.CHROMIUM_BIN}:{});
try {
  for (const width of [390,1280]) {
    const page=await browser.newPage({viewport:{width,height:width===390 ? 410 : 920},hasTouch:width===390});
    const errors=[],outbound=[];
    page.on("pageerror",error=>errors.push(error.message));
    page.on("request",req=>{ if (!req.url().startsWith(url) && !/^(blob|data):/.test(req.url())) outbound.push(req.url()) });
    await page.goto(url);
    const scene=page.locator("[data-dossier-sheet-stack]");
    await scene.locator('[data-stack-source="example"]').first().waitFor();
    assert.equal(await scene.locator('[data-stack-source="example"]').count(),3);
    await page.waitForFunction(()=>[...document.querySelectorAll(".home-paper img")].every(img=>img.complete&&img.naturalWidth>0));
    await page.evaluate(()=>document.fonts.ready);
    assert.equal(await page.locator("#work-area").isVisible(),false);
    assert.equal(await page.locator("#home-download").isDisabled(),true);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
    if (output) await page.screenshot({path:`${output}-${width}.png`,animations:"disabled"});
    const [chooser]=await Promise.all([page.waitForEvent("filechooser"),page.locator("#home-open").click()]);
    await chooser.setFiles({name:"citrus.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(citrusQaFixture()))});
    const cover=scene.locator('[data-stack-part="cover"]');
    const cv=scene.locator('[data-stack-part="cv"]');
    await cover.locator(".paper-cover-authored").waitFor({state:"attached"});
    await cv.locator(".paper-cv-authored").waitFor({state:"attached"});
    assert.match(await cover.textContent(),/Citrus Titelblatt Test/);
    assert.match(await cv.textContent(),/Citrus Lebenslauf Test/);
    assert.equal(await scene.locator('[data-stack-source="saved"]').count(),3);
    const point=await cover.boundingBox();
    const x=point.x+point.width*.5,y=point.y+point.height*.45;
    if (width===390) {
      const cdp=await page.context().newCDPSession(page);
      const touch=async(type,points=[])=>cdp.send("Input.dispatchTouchEvent",{type,touchPoints:points,timestamp:Date.now()/1000});
      await touch("touchStart",[{x,y}]);
      await page.waitForFunction(()=>document.querySelector("[data-dossier-sheet-stack]").dataset.activeSheet==="cover");
      await page.waitForTimeout(750);
      await touch("touchEnd");
      assert.equal(await page.evaluate(()=>location.hash),"");
      assert.equal(await page.evaluate(()=>getSelection().toString()),"");
      assert.equal(await scene.getAttribute("data-active-sheet"),null);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollHeight>innerHeight),true);
      await touch("touchStart",[{x,y}]);
      for (let i=1;i<=8;i++) {
        await touch("touchMove",[{x,y:y-i*10}]);
        await page.waitForTimeout(17);
      }
      await touch("touchEnd");
      await page.waitForFunction(()=>scrollY>0);
      assert.equal(await page.evaluate(()=>location.hash),"");
      assert.equal(await scene.getAttribute("data-active-sheet"),null);
      await page.evaluate(()=>scrollTo(0,0));
      // Force capture loss while the gesture is active; dispatching only a
      // release would miss the bug (pointerup also clears the tilt).
      await scene.evaluate(el=>el.addEventListener("pointerdown",e=>el.testPointer=e.pointerId,{once:true}));
      await touch("touchStart",[{x,y}]);
      await scene.evaluate(el=>el.dispatchEvent(new PointerEvent("lostpointercapture",{
        bubbles:true,pointerId:el.testPointer,pointerType:"touch",isPrimary:true,
      })));
      assert.equal(await scene.getAttribute("data-active-sheet"),null);
      await touch("touchCancel");
      assert.equal(await page.evaluate(()=>location.hash),"");
      await page.touchscreen.tap(x,y);
    }
    else {
      await page.mouse.move(x,y);
      assert.equal(await scene.getAttribute("data-active-sheet"),"cover");
      await page.mouse.click(x,y);
    }
    assert.equal(await page.locator("#work-area").getAttribute("data-editor-part"),"cover");
    await page.locator("#cover-beruf").fill("Eigenes Dossier");
    await cover.getByText("Eigenes Dossier",{exact:true}).waitFor({state:"attached"});
    await page.locator("#editor-home").click();
    await page.locator('[data-open-part="letter"]').click();
    assert.equal(await page.locator("#work-area").getAttribute("data-editor-part"),"letter");
    if(await page.locator("#home-theme").isVisible()) await page.locator("#home-theme").click();
    else {await page.locator("#editor-menu").click();await page.locator("#editor-theme-menu").click();}
    assert.equal(await page.locator("html").getAttribute("data-home-theme"),"grey");
    await page.reload();
    assert.equal(await page.locator("html").getAttribute("data-home-theme"),"grey");
    await cover.getByText("Eigenes Dossier",{exact:true}).waitFor({state:"attached"});
    assert.deepEqual(errors,[]);
    assert.deepEqual(outbound,[]);
    await page.close();
  }
  console.log("PASS: Main-style first-page stack, original examples, hold/scroll/capture loss, desktop click/mobile tap, live saved content, keyboard alternatives, local theme and no outbound requests.");
} finally { await browser.close(); }
