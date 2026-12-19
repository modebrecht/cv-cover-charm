import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {mkdtempSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {basename,join,resolve} from "node:path";
import {pathToFileURL} from "node:url";

// Run on the synthetic dossier from test-package-docx; only local QA tools.
const [input,variant="standard"]=process.argv.slice(2);
if(!input || !input.endsWith(".docx")) throw new Error("Pass the Modern fixture export (.docx).");
const work=mkdtempSync(join(tmpdir(),"cvcc-lo-"));
try{
  execFileSync("soffice",[
    "-env:UserInstallation="+pathToFileURL(join(work,"profile")).href,
    "--headless","--convert-to","pdf","--outdir",work,resolve(input),
  ],{stdio:"pipe",timeout:60_000});
  const pdf=join(work,basename(input,".docx")+".pdf");
  const readPage=i=>execFileSync("pdftotext",["-layout","-f",String(i),"-l",String(i),pdf,"-"],{encoding:"utf8"});
  assert(["standard","long","margins","cover-hidden","cabin","no-header"].includes(variant));
  const pages=variant === "long" ? 4 : 3;
  assert.match(execFileSync("pdfinfo",[pdf],{encoding:"utf8"}),new RegExp(`^Pages:\\s+${pages}\\s*$`,"m"));
  const cover=readPage(1);
  assert.match(cover,/BEWERBUNG/);
  if (variant === "cover-hidden") {
    assert.doesNotMatch(cover,/Beilagen|Zeugnis|Herr Thomas Weber/i);
    assert.match(cover,/Dorfstrasse 12/);
  }
  assert.match(readPage(2),/Informatik/);
  const allCvPages=Array.from({length:pages-2},(_,i)=>readPage(i+3));
  const text=allCvPages.join("\n");
  assert.match(text,/Stärken/);
  assert.match(text,/Arbeitet gern im Team/);
  assert.match(text,/Referenzen/);
  assert.match(text,/Herr Thomas Weber/);
  assert.match(text,/Klassenlehrer, Schulhaus Zentrum/);
  assert.match(text,/079 555 12 34/);
  assert.match(text,/Lernt schnell Neues/);
  if(variant==="long"){
    const titles=allCvPages.flatMap(p=>[...p.matchAll(/Praxisstation (\d+)/g)].map(match=>+match[1]));
    assert.deepEqual(titles,Array.from({length:12},(_,i)=>i+1));
    for (const page of allCvPages) {
      const count=re=>[...page.matchAll(re)].length;
      const entries=count(/Praxisstation \d+/g);
      assert.equal(count(/Sept\. 2026/g),entries);
      assert.equal(count(/Beispiel AG, Hubersdorf/g),entries);
      assert.equal(count(/Support, kleine Automatisierungen mit Python/g),entries);
    }
  }
  console.log(`PASS: ${variant}, ${pages} LibreOffice pages; CV text and dated entries retained.`);
}finally{
  rmSync(work,{recursive:true,force:true});
}
