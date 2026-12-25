// Bundled only for the experimental browser-only PDF attachment workflow.
// Importing a PDF does not execute its scripts or fetch external resources.
import {PDFDocument,PDFDict,PDFName,PDFSignature} from "pdf-lib";

function attachmentError(file){
  return new Error("«"+file+"» konnte nicht gelesen werden. Prüfe, ob es eine unbeschädigte, nicht passwortgeschützte PDF-Datei ist.");
}
async function readPdf(bytes,name) {
  try{
    const doc=await PDFDocument.load(bytes,{updateMetadata:false,throwOnInvalidObject:true});
    if(doc.isEncrypted||!doc.getPageCount())throw Error("Invalid PDF");
    return doc;
  }catch{throw attachmentError(name);}
}
export async function inspectAttachment(file){
  if(!file.size)throw attachmentError(file.name);
  const bytes=new Uint8Array(await file.arrayBuffer());
  const doc=await readPdf(bytes,file.name);
  const acro=doc.catalog.lookupMaybe(PDFName.of("AcroForm"),PDFDict);
  if(acro?.has(PDFName.of("XFA")))throw Error("«"+file.name+"» enthält ein dynamisches Formular. Speichere es über den Druckdialog als normales PDF und füge es erneut hinzu.");
  const signed=!!acro&&doc.getForm().getFields().some(field=>field instanceof PDFSignature);
  return {name:file.name,size:file.size,pages:doc.getPageCount(),signed,bytes};
}
export async function appendPdfAttachments(dossierBlob,attachments){
  if(!attachments.length)return dossierBlob;
  let result;
  try{result=await PDFDocument.load(new Uint8Array(await dossierBlob.arrayBuffer()),{updateMetadata:false,throwOnInvalidObject:true});}
  catch{throw Error("Das Dossier-PDF konnte nicht mit den Beilagen verbunden werden. Versuche den Download nochmals.");}
  const initial=result.getPageCount();
  let expected=initial;
  for(const attachment of attachments){
    const doc=await readPdf(attachment.bytes,attachment.name);
    // PDF pages may contain form fields. Flatten any filled appearances in
    // this temporary copy so their values cannot be silently lost on append.
    try{
      const acro=doc.catalog.lookupMaybe(PDFName.of("AcroForm"),PDFDict);
      if(acro?.has(PDFName.of("XFA")))throw Error("Dynamic form");
      if(acro){
        const form=doc.getForm();
        if(form.getFields().length){
          form.flatten({updateFieldAppearances:false});
          // pdf-lib may leave dangling widget references after flatten().
          // Only remove references that no longer exist; keep real links
          // and other document annotations intact.
          for(const page of doc.getPages()){
            const annotations=page.node.Annots();
            if(!annotations)continue;
            for(let i=annotations.size()-1;i>=0;i--)if(!doc.context.lookup(annotations.get(i)))annotations.remove(i);
          }
        }
      }
      const pages=await result.copyPages(doc,doc.getPageIndices());
      for(const page of pages)result.addPage(page);
      expected+=attachment.pages;
      if(result.getPageCount()!==expected)throw Error("Page count changed");
    }catch{throw new Error("«"+attachment.name+"» konnte nicht angehängt werden. Speichere die Datei zuerst erneut als PDF und versuche es nochmals.");}
  }
  try{const bytes=await result.save();return new Blob([bytes],{type:"application/pdf"});}
  catch{throw Error("Das PDF mit Beilagen konnte nicht gespeichert werden. Versuche den Download nochmals.");}
}
