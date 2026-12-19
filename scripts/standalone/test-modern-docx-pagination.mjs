import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {mkdtempSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {basename,join,resolve} from "node:path";
import {pathToFileURL} from "node:url";

// Run on the synthetic dossier from test-package-docx; only local QA tools.
const [input]=process.argv.slice(2);
if(!input || !input.endsWith(".docx")) throw new Error("Pass the Modern fixture export (.docx).");
const work=mkdtempSync(join(tmpdir(),"cvcc-lo-"));
try{
  execFileSync("soffice",[
    "-env:UserInstallation="+pathToFileURL(join(work,"profile")).href,
    "--headless","--convert-to","pdf","--outdir",work,resolve(input),
  ],{stdio:"pipe",timeout:60_000});
  const pdf=join(work,basename(input,".docx")+".pdf");
  const readPage=i=>execFileSync("pdftotext",["-f",String(i),"-l",String(i),pdf,"-"],{encoding:"utf8"});
  assert.match(execFileSync("pdfinfo",[pdf],{encoding:"utf8"}),/^Pages:\s+3\s*$/m);
  assert.match(readPage(1),/BEWERBUNG/);
  assert.match(readPage(2),/Informatik/);
  const cv=readPage(3);
  assert.match(cv,/Stärken/);
  assert.match(cv,/Arbeitet gern im Team/);
  assert.match(cv,/Referenzen/);
  assert.match(cv,/Herr Thomas Weber/);
  console.log("PASS: one editable page per document in LibreOffice; CV strengths and references retained.");
}finally{
  rmSync(work,{recursive:true,force:true});
}
