import {expect,test} from "bun:test";
import {captureCvRasterWithRetry,rasterSampleHasInk,rasterLostModernCompactChrome} from "../../src/lib/cv-pdf-raster-ink";
test("distinguishes an unpainted text box on a grey panel from actual edges",()=>{
 const w=27,h=12,raw=new Uint8ClampedArray(w*h*4).fill(240);
 expect(rasterSampleHasInk(raw,w,h)).toBe(false);
 for (let i=3;i<22;i++) {
  const at=(6*w+i)*4;
  raw.fill(30,at,at+3);
 }
 expect(rasterSampleHasInk(raw,w,h)).toBe(false);
 // A glyph-like cluster has repeated edges along both axes, unlike a rule.
 for(let j=3;j<=9;j++)for(const i of [5,6,12,13]){
  const at=(j*w+i)*4;
  raw.fill(30,at,at+3);
 }
 expect(rasterSampleHasInk(raw,w,h)).toBe(true);
});
test("retries once then fails closed rather than accepting a second empty PDF raster",async()=>{
 let tries=0,awaited=0;
 const settle=async()=>{awaited++};
 const good=await captureCvRasterWithRetry(async()=>++tries,x=>x===1,settle);
 expect([good,tries,awaited]).toEqual([2,2,1]);
 tries=0;awaited=0;
 await expect(captureCvRasterWithRetry(async()=>++tries,()=>true,settle)).rejects.toThrow("fehlt sichtbarer Text");
 expect([tries,awaited]).toEqual([2,1]);
});

test("detects the observed missing compact chrome without treating one changed mark as loss",()=>{
 const bands = [{top:0,height:.01345,edge:"top"},{top:.98655,height:.01345,edge:"bottom"}] as const;
 const dark=[51,65,85,255], paper=[243,243,243,255];
 expect(rasterLostModernCompactChrome(bands,()=>dark)).toBe(false);
 expect(rasterLostModernCompactChrome(bands,()=>paper)).toBe(true);
 expect(rasterLostModernCompactChrome(bands,(x,y)=>y>.5?dark:paper)).toBe(false);
 expect(rasterLostModernCompactChrome(bands,(x,y)=>x<.2 && (y<.004 || (y>.989 && y<.992))?[215,72,83,255]:paper)).toBe(true);
 expect(rasterLostModernCompactChrome(bands,(x,y)=>x<.2?dark:paper)).toBe(false);
 expect(rasterLostModernCompactChrome(bands.slice(0,1),()=>paper)).toBe(false);
 expect(rasterLostModernCompactChrome(bands,()=>[243,243,243,0])).toBe(false);
});
test("returns the second raster if compact header and footer come back on retry",async()=>{
 const bands = [{top:0,height:.01345,edge:"top"},{top:.98655,height:.01345,edge:"bottom"}] as const;
 let attempts=0, waits=0;
 const fixed=await captureCvRasterWithRetry(async()=>++attempts,n=>
   rasterLostModernCompactChrome(bands,()=>n===1?[243,243,243,255]:[51,65,85,255]),
   async()=>{waits++});
 expect([fixed,attempts,waits]).toEqual([2,2,1]);
});
