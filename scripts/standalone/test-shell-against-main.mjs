import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {resolve} from "node:path";
import {modernQaFixture} from "./modern-qa-fixture.mjs";
import {briefCvQaFixture} from "./brief-cv-qa-fixture.mjs";
import {citrusQaFixture} from "./citrus-qa-fixture.mjs";

const [mainUrl,staticUrl,prefix,variant,cvHeaderMode]=process.argv.slice(2);
if (![mainUrl,staticUrl].every(url=>url?.endsWith("/")) || !prefix)
  throw Error("Pass both local application root URLs and a screenshot path prefix.");
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE
  ? pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href : "playwright");
const browser=await chromium.launch(process.env.CHROMIUM_BIN ? {executablePath:process.env.CHROMIUM_BIN} : {});
const fixture=["brief-cv","serioes-cv","human-cv","warm2-cv","horizon-cv","orbit-cv","diagonal-cv","violetPulse-cv","ribbon-cv","cove-cv","sunrise-cv","ledger-cv","prism-cv","gallery-cv","edge-cv","colorful-cv","studio3-cv","studio2-cv","forestFlow-cv","aurora-cv","monoLuxe-cv","glow-cv","terracotta-cv","neon-cv","verlauf-cv"].includes(variant) ? briefCvQaFixture("standard",variant.split("-")[0]) : citrusQaFixture();
if (["horizon-cv","orbit-cv","diagonal-cv","violetPulse-cv","ribbon-cv","cove-cv","sunrise-cv","ledger-cv","prism-cv","gallery-cv","edge-cv","colorful-cv","studio3-cv","studio2-cv","forestFlow-cv","aurora-cv","monoLuxe-cv","glow-cv","terracotta-cv","neon-cv","verlauf-cv"].includes(variant) && cvHeaderMode==="compact") fixture.chrome.shared.headerMode="compact";
if (variant==="legacy") fixture.cover.layout=modernQaFixture().cover.layout;
if (variant==="brief") {fixture.cover.template="brief";fixture.cover.data.beruf="Brief Titelblatt Test";}
if (variant==="warm2") {fixture.cover.template="warm2";fixture.cover.data.beruf="Warm 2 Titelblatt Test";}
if (["horizon","orbit","diagonal","violetPulse","ribbon","cove","sunrise","ledger","prism","gallery","edge","colorful","studio3","studio2","forestFlow","aurora","monoLuxe","glow","terracotta","neon","verlauf"].includes(variant)) {fixture.cover.template=variant;fixture.cover.data.beruf=({orbit:"Orbit",horizon:"Horizon",diagonal:"Diagonal",violetPulse:"Violet Pulse",ribbon:"Ribbon",cove:"Cove",sunrise:"Sunrise",ledger:"Ledger",prism:"Prism",gallery:"Gallery",edge:"Edge",colorful:"Petrol",studio3:"Studio 3",studio2:"Studio 2",forestFlow:"Forest Flow",aurora:"Aurora",monoLuxe:"Mono Luxe",glow:"Glow",terracotta:"Kolumne",neon:"Neon",verlauf:"Verlauf"})[variant]+" Titelblatt Test";fixture.cover.data.foto=fixture.cv.data.person.foto;}
if (["edge","colorful","studio3","studio2","forestFlow","aurora","monoLuxe","glow","terracotta","neon","verlauf"].includes(variant) && cvHeaderMode==="none") fixture.cover.data.foto="";
if (variant==="human") {fixture.cover.template="human";fixture.cover.data.beruf="Human Titelblatt Test";}
if (variant==="serioes") {fixture.cover.template="serioes";fixture.cover.data.beruf="Seriös Titelblatt Test";}
if (variant==="brief-letter") {fixture.letter.design.template="brief";fixture.letter.data.betreff="Brief Motivationsschreiben Test";}
if (variant==="serioes-letter") {fixture.letter.design.template="serioes";fixture.letter.design.colors={};fixture.letter.data.betreff="Seriös Motivationsschreiben Test";}
if (variant==="human-letter") {
  fixture.cover.template="human";
  fixture.letter.design.template="human";
  fixture.letter.design.colors={};
  fixture.letter.data.betreff="Human Motivationsschreiben Test";
}
if (["warm2-letter","warm2-letter-compact"].includes(variant)) {
  fixture.cover.template="warm2";
  fixture.letter.design.template="warm2";
  fixture.letter.design.colors={};
  fixture.letter.data.betreff="Warm 2 Motivationsschreiben Test";
  if (variant==="warm2-letter-compact") fixture.chrome.shared.headerMode="compact";
}
if (["horizon-letter","horizon-letter-compact"].includes(variant)) {
  fixture.cover.template=fixture.letter.design.template=fixture.cv.design.template="horizon";
  fixture.letter.design.colors={primary:"#0b1f4d",secondary:"#1844a0",bg:"#f6f9ff",ink:"#172554"};
  fixture.cv.design.colors={...fixture.letter.design.colors};
  fixture.letter.data.betreff="Horizon Motivationsschreiben Test";
  if (variant.endsWith("-compact")) fixture.chrome={...fixture.chrome,sync:false,
    cv:{...fixture.chrome.shared,headerMode:"contact"},
    letter:{...fixture.chrome.shared,headerMode:"compact"}};
}
if (["orbit-letter","orbit-letter-compact"].includes(variant)) {
  fixture.cover.template=fixture.letter.design.template="orbit";
  fixture.letter.design.colors={};
  fixture.letter.data.betreff="Orbit Motivationsschreiben Test";
  if (variant.endsWith("-compact")) fixture.chrome.shared.headerMode="compact";
}
if (["diagonal-letter","diagonal-letter-compact"].includes(variant)) {
  fixture.cover.template=fixture.letter.design.template="diagonal";
  fixture.letter.design.colors={};
  fixture.letter.data.betreff="Diagonal Motivationsschreiben Test";
  if (variant.endsWith("-compact")) fixture.chrome.shared.headerMode="compact";
}
if (["violet-letter","violet-letter-compact"].includes(variant)) {
  fixture.cover.template=fixture.letter.design.template="violetPulse";
  fixture.letter.design.colors={};
  fixture.letter.data.betreff="Violet Pulse Motivationsschreiben Test";
  if (variant.endsWith("-compact")) fixture.chrome.shared.headerMode="compact";
}
if (["ribbon-letter","ribbon-letter-compact"].includes(variant)) {
  fixture.cover.template=fixture.letter.design.template="ribbon";
  fixture.letter.design.colors={};
  fixture.letter.data.betreff="Ribbon Motivationsschreiben Test";
  if (variant.endsWith("-compact")) fixture.chrome.shared.headerMode="compact";
}
if (["cove-letter","cove-letter-compact"].includes(variant)) {
  fixture.cover.template=fixture.letter.design.template="cove";
  fixture.letter.design.colors={};
  fixture.letter.data.betreff="Cove Motivationsschreiben Test";
  if (variant.endsWith("-compact")) fixture.chrome.shared.headerMode="compact";
}
if (["sunrise-letter","sunrise-letter-compact"].includes(variant)) {
  fixture.cover.template=fixture.letter.design.template="sunrise";
  fixture.letter.design.colors={};
  fixture.letter.data.betreff="Sunrise Motivationsschreiben Test";
  if (variant.endsWith("-compact")) fixture.chrome.shared.headerMode="compact";
}
if (["ledger-letter","ledger-letter-compact"].includes(variant)) {
  fixture.cover.template=fixture.letter.design.template="ledger";
  fixture.letter.design.colors={};
  fixture.letter.data.betreff="Ledger Motivationsschreiben Test";
  if (variant.endsWith("-compact")) fixture.chrome.shared.headerMode="compact";
}
if (["prism-letter","prism-letter-compact"].includes(variant)) {
  fixture.cover.template=fixture.letter.design.template="prism";
  fixture.letter.design.colors={};
  fixture.letter.data.betreff="Prism Motivationsschreiben Test";
  if (variant.endsWith("-compact")) fixture.chrome.shared.headerMode="compact";
}
if (["gallery-letter","gallery-letter-compact"].includes(variant)) {
  fixture.cover.template=fixture.letter.design.template="gallery";
  fixture.letter.design.colors={};
  fixture.letter.data.betreff="Gallery Motivationsschreiben Test";
  if (variant.endsWith("-compact")) fixture.chrome.shared.headerMode="compact";
}
if (["edge-letter","edge-letter-compact"].includes(variant)) {
  fixture.cover.template=fixture.letter.design.template="edge";
  fixture.letter.design.colors={};
  fixture.letter.data.betreff="Edge Motivationsschreiben Test";
  if (variant.endsWith("-compact")) fixture.chrome.shared.headerMode="compact";
}
if (["colorful-letter","colorful-letter-compact"].includes(variant)) {
  fixture.cover.template=fixture.letter.design.template="colorful";
  fixture.letter.design.colors={};
  fixture.letter.data.betreff="Petrol Motivationsschreiben Test";
  if (variant.endsWith("-compact")) fixture.chrome.shared.headerMode="compact";
}
if (["studio3-letter","studio3-letter-compact","studio2-letter","studio2-letter-compact","forestFlow-letter","forestFlow-letter-compact","aurora-letter","aurora-letter-compact","monoLuxe-letter","monoLuxe-letter-compact","glow-letter","glow-letter-compact","terracotta-letter","terracotta-letter-compact","neon-letter","neon-letter-compact","verlauf-letter","verlauf-letter-compact"].includes(variant)) {
  fixture.cover.template=fixture.letter.design.template=variant.split("-")[0];
  fixture.letter.design.colors={};
  fixture.letter.data.betreff=(variant.startsWith("studio2") ? "Studio 2" : variant.startsWith("forestFlow") ? "Forest Flow" : variant.startsWith("aurora") ? "Aurora" : variant.startsWith("monoLuxe") ? "Mono Luxe" : variant.startsWith("glow") ? "Glow" : variant.startsWith("terracotta") ? "Kolumne" : variant.startsWith("neon") ? "Neon" : variant.startsWith("verlauf") ? "Verlauf" : "Studio 3")+" Motivationsschreiben Test";
  if (variant.endsWith("-compact")) fixture.chrome.shared.headerMode="compact";
}
const letterVariant=["serioes-letter","human-letter","warm2-letter","warm2-letter-compact","horizon-letter","horizon-letter-compact","orbit-letter","orbit-letter-compact","diagonal-letter","diagonal-letter-compact","violet-letter","violet-letter-compact","ribbon-letter","ribbon-letter-compact","cove-letter","cove-letter-compact","sunrise-letter","sunrise-letter-compact","ledger-letter","ledger-letter-compact","prism-letter","prism-letter-compact","gallery-letter","gallery-letter-compact","edge-letter","edge-letter-compact","colorful-letter","colorful-letter-compact","studio3-letter","studio3-letter-compact","studio2-letter","studio2-letter-compact","forestFlow-letter","forestFlow-letter-compact","aurora-letter","aurora-letter-compact","monoLuxe-letter","monoLuxe-letter-compact","glow-letter","glow-letter-compact","terracotta-letter","terracotta-letter-compact","neon-letter","neon-letter-compact","verlauf-letter","verlauf-letter-compact"].includes(variant);
const scene="[data-dossier-sheet-stack]";
try {
  for (const width of [390,1280]) {
    const measurements={};
    for (const [label,url] of [["main",mainUrl],["standalone",staticUrl]]) {
      const isMain=label==="main";
      const page=await browser.newPage({viewport:{width,height:920},hasTouch:width===390});
      const errors=[];
      page.on("pageerror",error=>errors.push(error.message));
      // Use the product import on both sides, including saved portable
      // CV geometry and shared chrome, not just the three content records.
      if (isMain) page.on("dialog",dialog=>dialog.accept());
      await page.goto(url);
      const [chooser]=await Promise.all([page.waitForEvent("filechooser"),
        page.getByRole("button",{name:"Dossier öffnen",exact:true}).click()]);
      await chooser.setFiles({name:"citrus.json",mimeType:"application/json",
        buffer:Buffer.from(JSON.stringify(fixture))});
      const stack=page.locator(scene);
      await stack.locator('[data-stack-source="saved"]').first().waitFor();
      await page.waitForFunction(scene=>document.querySelectorAll(scene+' [data-stack-source="saved"]').length===3,scene);
      await page.evaluate(async scene=>{
        await document.fonts.ready;
        await Promise.all([...document.querySelectorAll(scene+" img")].map(img=>img.decode()));
      },scene);
      assert.match(await stack.textContent(),variant==="serioes-cv" ? /Seriös Lebenslauf Test/i : variant==="human-cv" ? /Human Lebenslauf Test/i : variant==="brief-cv" ? /Brief Lebenslauf Test/i : variant==="warm2-cv" ? /Warm 2 Lebenslauf Test/i : variant==="horizon-cv" ? /Horizon Lebenslauf Test/i : variant==="orbit-cv" ? /Orbit Lebenslauf Test/i : variant==="diagonal-cv" ? /Diagonal Lebenslauf Test/i : variant==="violetPulse-cv" ? /Violet Pulse Lebenslauf Test/i : variant==="ribbon-cv" ? /Ribbon Lebenslauf Test/i : variant==="cove-cv" ? /Cove Lebenslauf Test/i : variant==="sunrise-cv" ? /Sunrise Lebenslauf Test/i : variant==="ledger-cv" ? /Ledger Lebenslauf Test/i : variant==="prism-cv" ? /Prism Lebenslauf Test/i : variant==="gallery-cv" ? /Gallery Lebenslauf Test/i : variant==="edge-cv" ? /Edge Lebenslauf Test/i : variant==="colorful-cv" ? /Petrol Lebenslauf Test/i : variant==="forestFlow-cv" ? /Forest Flow Lebenslauf Test/i : variant==="studio2-cv" ? /Studio 2 Lebenslauf Test/i : variant==="studio3-cv" ? /Studio 3 Lebenslauf Test/i : variant==="aurora-cv" ? /Aurora Lebenslauf Test/i : variant==="monoLuxe-cv" ? /Mono Luxe Lebenslauf Test/i : variant==="glow-cv" ? /Glow Lebenslauf Test/i : variant==="terracotta-cv" ? /Kolumne Lebenslauf Test/i : variant==="neon-cv" ? /Neon Lebenslauf Test/i : variant==="verlauf-cv" ? /Verlauf Lebenslauf Test/i : /Citrus Lebenslauf Test/i);
      if (!isMain) {
        assert.equal(await page.locator("#standalone-actions").isVisible(),false);
        assert.equal(await page.locator("#editor-panel").isVisible(),false);
      }
      await page.screenshot({path:`${prefix}-${label}-${width}-home.png`,animations:"disabled"});
      measurements[label]={stack:await stack.boundingBox(),nav:await page.getByRole("navigation",{name:"Dossierteile"}).boundingBox()};
      const cover=stack.locator(isMain?"[data-cover-template][data-cover-text-contract]":".paper-cover-authored");
      if (["serioes","human","warm2","horizon","orbit","diagonal","violetPulse","ribbon","cove","sunrise","ledger","prism","gallery","edge","colorful","studio3","studio2","forestFlow","aurora","monoLuxe","glow","terracotta","neon","verlauf"].includes(variant)) await cover.screenshot({path:`${prefix}-${label}-${width}-sheet.png`,animations:"disabled"});
      measurements[label].cover=await cover.evaluate((root,isMain)=>{
        const key=isMain?"data-block-id":"data-cover-block";
        const scale=210/root.offsetWidth;
        return Object.fromEntries(["foto","beruf","kicker","name","kontakt","beilagen","eyebrow","lehrbeginn"].map(id=>{
          const el=root.querySelector(`[${key}="${id}"]`);
          return [id,el ? [el.offsetLeft*scale,el.offsetTop*scale,el.offsetWidth*scale] : null];
        }));
      },isMain);
      if (variant==="legacy" && !isMain) {
        const draft=await page.evaluate(()=>JSON.parse(localStorage.getItem("cvcc-standalone:v1:"+
          new URL("./",location.href).pathname)));
        assert.equal(draft.cover.layout.citrus.foto.x,fixture.cover.layout.foto.x);
        assert.deepEqual(draft.cover.data,fixture.cover.data);
        assert.deepEqual(draft.cv,fixture.cv);
        assert.deepEqual(draft.letter,fixture.letter);
      }
      await page.getByRole("button",{name:"Gesamtdossier herunterladen"}).click();
      const dialog=page.getByRole("dialog");
      await dialog.waitFor();
      if (!isMain) assert.equal(await stack.locator('[data-stack-part="cover"]').isVisible(),false);
      await page.screenshot({path:`${prefix}-${label}-${width}-download.png`,animations:"disabled"});
      measurements[label].dialog=await dialog.boundingBox();
      await page.keyboard.press("Escape");
      await dialog.waitFor({state:"hidden"});
      const navigation=page.getByRole("navigation",{name:"Dossierteile"});
      await navigation.getByRole(isMain ? "link" : "button",{name:["warm2","horizon","orbit","diagonal","violetPulse","ribbon","cove","sunrise","ledger","prism","gallery","edge","colorful","studio3","studio2","forestFlow","aurora","monoLuxe","glow","terracotta","neon","verlauf"].includes(variant) ? "Titelblatt" : (variant==="brief-letter" || letterVariant) ? "Motivationsschreiben" : "Lebenslauf",exact:true}).click();
      await page.locator(isMain ? "[data-editor-preview-viewport]" : ".editor-preview").first().waitFor();
      await page.evaluate(()=>document.fonts.ready.then(()=>true));
      if ((letterVariant || ["brief-cv","serioes-cv","human-cv","warm2-cv","horizon-cv","orbit-cv","diagonal-cv","violetPulse-cv","ribbon-cv","cove-cv","sunrise-cv","ledger-cv","prism-cv","gallery-cv","edge-cv","colorful-cv","studio3-cv","studio2-cv","forestFlow-cv","aurora-cv","monoLuxe-cv","glow-cv","terracotta-cv","neon-cv","verlauf-cv"].includes(variant))) {
        if (width===390) await page.getByRole("button",{name:"Formular",exact:true}).click();
        const viewport=page.locator(isMain ? "[data-editor-preview-viewport]" : ".editor-preview").first();
        const cvSheet=viewport.locator(letterVariant
          ? (isMain ? '[data-letter-page]' : '[data-document="letter"]')
          : (isMain ? "[data-cv-page]" : "[data-document=cv]")).first();
        if (letterVariant) await cvSheet.getByText(/begeistert mich/).first().waitFor();
        else if (variant==="verlauf-cv") await cvSheet.getByText(/Schulbildung/i).first().waitFor();
        if (letterVariant || ["human-cv","warm2-cv","horizon-cv","orbit-cv","diagonal-cv","violetPulse-cv","ribbon-cv","cove-cv","sunrise-cv","ledger-cv","prism-cv","gallery-cv","edge-cv","colorful-cv","studio3-cv","studio2-cv","forestFlow-cv","aurora-cv","monoLuxe-cv","glow-cv","terracotta-cv","neon-cv","verlauf-cv"].includes(variant)) {
          const anchors=letterVariant
            ? ["Industriestrasse 8","15.11.2026",fixture.letter.data.betreff,
              "Guten Tag Herr Weber","Die Informatik","Freundliche Grüsse","Beilagen",
              ...(["edge-letter","colorful-letter","aurora-letter","monoLuxe-letter","glow-letter","terracotta-letter","neon-letter","verlauf-letter"].includes(variant) ? ["Lea Müller","Dorfstrasse 12"] : [])]
            : ["14.03.2010","Schulbildung","Praktika & Schnuppertage","Sprachen","Hobbys & Interessen","Referenzen"];
          measurements[label].body=await cvSheet.evaluate((el,labels)=>{
            const page=el.getBoundingClientRect();
            const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
            const found={};
            for(let n=walker.nextNode();n;n=walker.nextNode()){
              if (!n.parentElement.getClientRects().length) continue;
              for (const label of labels) {
                // Main can split justified words into separate text nodes.
                const needle=label==="Die Informatik" ? "Die" : label;
                const i=n.data.indexOf(needle);
                if (i<0 || found[label]) continue;
                const range=document.createRange();
                range.setStart(n,i);
                range.setEnd(n,i+needle.length);
                const {x,y}=range.getBoundingClientRect();
                found[label]=[(x-page.x)*210/page.width,(y-page.y)*297/page.height];
              }
            }
            return found;
          },anchors);
          assert.deepEqual(Object.keys(measurements[label].body).sort(),anchors.sort());
        }
        await cvSheet.evaluate(el=>Promise.all([...el.querySelectorAll("img[src]")].map(img=>img.decode())));
        await cvSheet.screenshot({path:`${prefix}-${label}-${width}-sheet.png`,animations:"disabled"});
      }
      await page.screenshot({path:`${prefix}-${label}-${width}-cv.png`,animations:"disabled"});
      if (["warm2","horizon","orbit","diagonal","violetPulse","ribbon","cove","sunrise","ledger","prism","gallery","edge","colorful","studio3","studio2","forestFlow","aurora","monoLuxe","glow","terracotta","neon","verlauf"].includes(variant)) {
        const viewport=page.locator(isMain?"[data-editor-preview-viewport]":".editor-preview").first();
        if (width===390) await page.getByRole("button",{name:"Formular",exact:true}).click();
        const sheet=viewport.locator(isMain?"[data-cover-template][data-cover-text-contract]":".paper-cover-authored").first();
        if (["horizon","orbit","diagonal","violetPulse","ribbon","cove","sunrise","ledger","prism","gallery","edge","colorful","studio3","studio2","forestFlow","aurora","monoLuxe","glow","terracotta","neon","verlauf"].includes(variant)) {
          await sheet.evaluate(el=>Promise.all([...el.querySelectorAll("img")].map(img=>img.decode())));
          measurements[label].cover=await sheet.evaluate((root,isMain)=>{
            const key=isMain?"data-block-id":"data-cover-block";
            const R=root.getBoundingClientRect();
            return Object.fromEntries(["foto","beruf","eyebrow","name","lehrbeginn","kontakt","beilagen","ortDatum","decor-diagonal-top","decor-diagonal-bottom"].map(id=>{
              const r=root.querySelector(`[${key}="${id}"]`)?.getBoundingClientRect();
              return [id,r ? [(r.x-R.x)*210/R.width,(r.y-R.y)*297/R.height,r.width*210/R.width] : null];
            }));
          },isMain);
        }
        await sheet.screenshot({path:`${prefix}-${label}-${width}-sheet.png`,animations:"disabled"});
      }
      assert.deepEqual(errors,[]);
      await page.close();
    }
    for (const key of ["stack","nav"]) {
      assert.deepEqual(measurements.standalone[key],measurements.main[key],width+"px "+key);
    }
    assert.equal(measurements.standalone.dialog.width,measurements.main.dialog.width);
    if (["legacy","brief","serioes","human","warm2","horizon","orbit","diagonal","violetPulse","ribbon","cove","sunrise","ledger","prism","gallery","edge","colorful","studio3","studio2","forestFlow","aurora","monoLuxe","glow","terracotta","neon","verlauf"].includes(variant)) for (const id of (["warm2","horizon","orbit","diagonal","violetPulse","ribbon","cove","sunrise","ledger","prism","gallery","edge","colorful","studio3","studio2","forestFlow","aurora","monoLuxe","glow","terracotta","neon","verlauf"].includes(variant)
      ? (["gallery","edge","colorful","studio3","studio2","forestFlow","aurora","monoLuxe","glow","terracotta","neon","verlauf"].includes(variant) ? ["foto","beruf","eyebrow","name","lehrbeginn","kontakt","beilagen","ortDatum"] : variant==="diagonal" ? ["foto","beruf","name","lehrbeginn","kontakt","beilagen","decor-diagonal-top","decor-diagonal-bottom"] : ["foto","beruf","eyebrow","name","lehrbeginn","kontakt","beilagen"]) : ["serioes","human"].includes(variant)
      ? ["foto","beruf","kicker","name","kontakt","beilagen"] : ["foto","beruf","kicker","name","kontakt"])) {
      const expected=measurements.main.cover[id];
      const actual=measurements.standalone.cover[id];
      assert.ok(expected && actual,`${width}px ${variant} cover frame missing: ${id}`);
      assert.ok(actual.every((x,i)=>Math.abs(x-expected[i])<=2),
        `${width}px ${variant} ${id} geometry: Main ${expected}, Standalone ${actual}`);
    }
    if (letterVariant || ["human-cv","warm2-cv","horizon-cv","orbit-cv","diagonal-cv","violetPulse-cv","ribbon-cv","cove-cv","sunrise-cv","ledger-cv","prism-cv","gallery-cv","edge-cv","colorful-cv","studio3-cv","studio2-cv","forestFlow-cv","aurora-cv","monoLuxe-cv","glow-cv","terracotta-cv","neon-cv","verlauf-cv"].includes(variant)) {
      const deltas=Object.entries(measurements.main.body).map(([label,[x,y]])=>{
        const [nx,ny]=measurements.standalone.body[label];
        return [label,Number(Math.hypot(x-nx,y-ny).toFixed(2))];
      });
      if (process.env.CV_DIAGNOSTIC==="1") console.log(JSON.stringify({main:measurements.main.body,static:measurements.standalone.body}));
      assert.ok(deltas.every(([,delta])=>delta<=2), `${width}px ${variant} anchor deltas: ${JSON.stringify(deltas)}`);
      console.log(JSON.stringify({variant,width,within2mm:deltas.filter(([,v])=>v<=2).length,deltas}));
    }
    console.log(JSON.stringify({width,...measurements}));
  }
} finally {await browser.close();}
