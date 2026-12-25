import test from "node:test";
import assert from "node:assert/strict";
import {createBlankModernProject,parseProject,serializeProject,readApplicationStatus,setApplicationStatus,resetApplicationStatus,APPLICATION_STATUS_OPTIONS} from "../../standalone/project.mjs";
import {exportDossierZip,importDossierFiles} from "../../standalone/dossier-archive.mjs";

test("application status is optional, validated and independent of document data",()=>{
  const project=createBlankModernProject(new Date("2026-01-01"));
  assert.deepEqual(readApplicationStatus(project),{code:"draft",label:"Entwurf"});
  for(const [code,label] of APPLICATION_STATUS_OPTIONS){
    const changed=setApplicationStatus(project,code);
    assert.deepEqual(readApplicationStatus(changed),{code,label});
    assert.equal(changed.cover,project.cover);
    assert.equal(changed.cv,project.cv);
    assert.equal(changed.letter,project.letter);
    assert.deepEqual(readApplicationStatus(parseProject(serializeProject(changed))),{code,label});
  }
  const custom=setApplicationStatus(project,"custom"," Schnuppertag vereinbart ");
  assert.equal(readApplicationStatus(custom).label,"Schnuppertag vereinbart");
  assert.equal(readApplicationStatus(resetApplicationStatus(custom)).code,"draft");
  assert.equal(readApplicationStatus({...project,applicationStatus:{code:"unknown"}}).code,"draft");
  assert.throws(()=>setApplicationStatus(project,"custom","  "));
  assert.throws(()=>setApplicationStatus(project,"custom","x".repeat(61)));
  assert.throws(()=>setApplicationStatus(project,"unknown"));
});

test("multiple individual application statuses survive portable ZIP backup and JSON import",async()=>{
  const project=createBlankModernProject(new Date("2026-01-01"));
  const sent=setApplicationStatus(project,"sent");
  const custom=setApplicationStatus(project,"custom","Schnuppertag vereinbart");
  const zip=await exportDossierZip([{title:"Firma A",project:sent},{title:"Firma B",project:custom}]);
  const restored=await importDossierFiles([new File([zip],"Dossiers.zip")]);
  assert.deepEqual(restored.map(x=>readApplicationStatus(x.project)),[
    {code:"sent",label:"Versendet"},{code:"custom",label:"Schnuppertag vereinbart"}]);
  const [single]=await importDossierFiles([new File([serializeProject(custom)],"B.json")]);
  assert.deepEqual(readApplicationStatus(single.project),readApplicationStatus(custom));
});
