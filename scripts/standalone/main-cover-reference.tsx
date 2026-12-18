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
