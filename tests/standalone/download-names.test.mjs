import test from "node:test";
import assert from "node:assert/strict";
import {portableFileStem,dossierDownloadName} from "../../standalone/download-names.mjs";
import {createBlankModernProject,parseProject,serializeProject,readDossierTitle,withDossierTitle} from "../../standalone/project.mjs";
import {exportDossierZip,importDossierFiles} from "../../standalone/dossier-archive.mjs";
test("professional names contain applicant and employer but never private library labels",()=>{
 const p=createBlankModernProject();p.cover.data.vorname="Mira";p.cover.data.nachname="Müller";p.cover.data.lehrbetrieb="Firma A/B";
 const named=withDossierTitle(p,"Private Notiz");
 assert.equal(dossierDownloadName(named,"pdf"),"Bewerbungsdossier – Mira Müller – Firma A B.pdf");
 assert.equal(dossierDownloadName(named,"docx"),"Bewerbungsdossier – Mira Müller – Firma A B.docx");
 assert.equal(dossierDownloadName(createBlankModernProject(),"pdf"),"Bewerbungsdossier.pdf");
 assert.equal(portableFileStem("CON"),"_CON");
 assert.ok(new TextEncoder().encode(portableFileStem("😀".repeat(200))).length<=220);
});
test("custom library title is optional portable metadata, not document content",async()=>{
 const p=createBlankModernProject(),named=withDossierTitle(p,"  Übung / Firma: A  ");
 const imported=parseProject(serializeProject(named));
 assert.equal(readDossierTitle(imported),"Übung / Firma: A");
 assert.deepEqual(imported.cover,p.cover);assert.deepEqual(imported.cv,p.cv);assert.deepEqual(imported.letter,p.letter);
 const archive=await exportDossierZip([{title:readDossierTitle(named),project:named}]);
 const restored=await importDossierFiles([new File([archive],"backup.zip")]);
 assert.equal(readDossierTitle(restored[0].project),"Übung / Firma: A");
 assert.equal(readDossierTitle(withDossierTitle(imported,"")),"");
});

test("a dot-prefixed custom title cannot hide a dossier from its own backup",async()=>{
 const project=withDossierTitle(createBlankModernProject(),".Meine Bewerbung");
 const zip=await exportDossierZip([{title:readDossierTitle(project),project}]);
 const items=await importDossierFiles([new File([zip],"backup.zip")]);
 assert.equal(items.length,1);assert.equal(readDossierTitle(items[0].project),".Meine Bewerbung");
});
