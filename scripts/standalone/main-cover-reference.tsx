// Compare against the untouched Main React painter. This is a QA entry only.
import React from "react";
import {createRoot} from "react-dom/client";
import {CoverCanvas} from "../../src/components/cover/CoverCanvas";
import {coverPdfDocumentFromSaved} from "../../src/lib/dossier-pdf-document";
import "../../src/styles.css";

const root=createRoot(document.getElementById("root")!);
Object.assign(window,{renderReferenceCover(raw:unknown){
  const cover=coverPdfDocumentFromSaved(raw);
  if (!cover) throw new Error("Invalid reference cover.");
  root.render(<CoverCanvas {...cover} selected={null} onSelect={()=>{}} onMove={()=>{}}
    editable={false} manageGlobalTemplateScope={false}/>);
}});

import {DossierPdfCanvas} from "../../src/components/dossier/DossierPdfCanvas";
import {cvPdfDocumentFromSaved,letterPdfDocumentFromSaved} from "../../src/lib/dossier-pdf-document";
import {storeDossierProject,type DossierProject} from "../../src/lib/dossier-project";
import {normalizeDossierChromeState} from "../../src/lib/dossier-chrome";

Object.assign(window,{renderReferenceCv(project:DossierProject){
  storeDossierProject(project);
  const cv=cvPdfDocumentFromSaved(project.cv);
  if (!cv) throw new Error("Invalid reference CV.");
  root.render(<DossierPdfCanvas cover={null} letter={letterPdfDocumentFromSaved(project.letter)} cv={cv}
    chromeState={normalizeDossierChromeState(project.chrome)}/>);
}});

Object.assign(window,{renderReferenceLetter(project:DossierProject){
  storeDossierProject(project);
  const letter=letterPdfDocumentFromSaved(project.letter);
  if (!letter) throw new Error("Invalid reference letter.");
  const cover=coverPdfDocumentFromSaved(project.cover);
  const cv=cvPdfDocumentFromSaved(project.cv);
  root.render(<DossierPdfCanvas cover={cover} letter={letter} cv={cv}
    chromeState={normalizeDossierChromeState(project.chrome)}/>);
}});

import {downloadCombinedDossierPdf} from "../../src/lib/dossier-pdf";
import {downloadSavedDossierDocxNext} from "../../src/lib/dossier-docx-next-export";
Object.assign(window,{
 async exportReferencePdf(){return downloadCombinedDossierPdf(document.querySelector("[data-dossier-pdf-canvas]")! as HTMLElement,"dossier.pdf",{title:"Dossier QA",author:"Lea Müller"});},
 async exportReferenceDocx(){return downloadSavedDossierDocxNext();}
});
import {registeredAppCoverProfile,registeredAppCvProfile,registeredAppLetterProfile} from "../../src/lib/docx-next/templates";
Object.assign(window,{referenceFonts(id:string){return {cover:registeredAppCoverProfile(id)?.font??"sans",cv:registeredAppCvProfile(id)?.font??"sans",letter:registeredAppLetterProfile(id)?.font??"sans"};}});
