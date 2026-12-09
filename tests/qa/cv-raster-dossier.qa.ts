import {expect,test} from "@playwright/test";
import {writeFile} from "node:fs/promises";
import {BASE_URL,seedCanonicalDossier} from "../e2e/support/dossier-gallery-shared";

for(const mode of ["healthy","once","repeat"] as const) test(`combined dossier CV raster ${mode}`,async({page},info)=>{
  await seedCanonicalDossier(page);
  await page.goto(BASE_URL,{waitUntil:"networkidle"});
  await page.getByRole("button",{name:"Gesamtdossier herunterladen",exact:true}).click();
  const dialog=page.getByRole("dialog",{name:"Dossier herunterladen"});
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("radio",{name:"Fertiges Dossier (PDF)"})).toHaveAttribute("aria-checked","true");
  const pdfButton=dialog.getByRole("button",{name:"PDF herunterladen",exact:true});
  await expect(pdfButton).toBeEnabled({timeout:15000});
  await page.evaluate(mode=>{
    const out={started:0,mutedCalls:0,visibleCvRasters:0};
    Object.assign(window,{r362Raster:out});
    document.documentElement.dataset.pdfRasterDiagnostics="true";
    window.addEventListener("cv-cover-charm:pdf-raster-canvas",()=>out.visibleCvRasters++);
    const canvases=new WeakMap<HTMLCanvasElement,number>();
    const proto=CanvasRenderingContext2D.prototype;
    const skip=(ctx:CanvasRenderingContext2D)=>{
      const c=ctx.canvas;
      if(c.width!==2382||c.height!==3369)return false;
      let id=canvases.get(c);
      if(id===undefined){id=++out.started;canvases.set(c,id);}
      const mute=mode==="once"?id===3:mode==="repeat"?id>=3:false;
      if(mute)out.mutedCalls++;
      return mute;
    };
    const fill=proto.fillText,stroke=proto.strokeText;
    proto.fillText=function(...args){if(!skip(this))fill.apply(this,args);};
    proto.strokeText=function(...args){if(!skip(this))stroke.apply(this,args);};
  },mode);
  let downloaded=false;
  page.on("download",()=>{downloaded=true;});
  if(mode==="repeat") {
    await pdfButton.click();
    await expect(dialog.getByRole("alert").filter({hasText:/fehlt sichtbarer Text/i})).toBeVisible({timeout:55000});
    expect(downloaded).toBe(false);
  } else {
    const [file]=await Promise.all([page.waitForEvent("download",{timeout:55000}),pdfButton.click()]);
    await file.saveAs(info.outputPath("dossier.pdf"));
  }
  const proof=await page.evaluate(()=>(window as Window&{r362Raster?:{started:number;mutedCalls:number;visibleCvRasters:number}}).r362Raster);
  expect(proof?.started).toBe(mode==="healthy"?3:4);
  if(mode==="healthy")expect(proof?.mutedCalls).toBe(0);
  else expect(proof?.mutedCalls).toBeGreaterThan(5);
  expect(proof?.visibleCvRasters).toBe(mode==="repeat"?0:1);
  await writeFile(info.outputPath("observation.json"),JSON.stringify({mode,downloaded,...proof}));
});
