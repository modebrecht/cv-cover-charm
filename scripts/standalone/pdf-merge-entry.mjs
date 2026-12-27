// Bundled only for the experimental browser-only PDF attachment workflow.
// Importing a PDF does not execute its scripts or fetch external resources.
import {PDFDocument,PDFDict,PDFName,PDFSignature,PDFBool,EncryptedPDFError,PDFTextField} from "pdf-lib";

function attachmentError(file){
  return new Error("«"+file+"» konnte nicht gelesen werden. Prüfe, ob es eine unbeschädigte, nicht passwortgeschützte PDF-Datei ist.");
}
async function readPdf(bytes,name) {
  try{
    const doc=await PDFDocument.load(bytes,{updateMetadata:false,throwOnInvalidObject:true});
    if(doc.isEncrypted)throw Error("Encrypted PDF");
    if(!doc.getPageCount())throw Error("Invalid PDF");
    return doc;
  }catch(error){
    if(error instanceof EncryptedPDFError||error.message==="Encrypted PDF"||/^Input document to .* is encrypted\./.test(error.message))
      throw Error("«"+name+"» ist passwortgeschützt. Speichere eine entsperrte Kopie als PDF und füge sie erneut hinzu.");
    throw attachmentError(name);
  }
}
// Preserve existing appearances; rebuild missing ones, or those a PDF reader
// was explicitly asked to refresh. Work only on the temporary parsed copy.
function prepareForm(doc,acro){
  if(!acro)return false;
  const form=doc.getForm(),fields=form.getFields();
  const signed=fields.some(field=>field instanceof PDFSignature);
  if(!fields.length)return signed;
  const refresh=acro.lookupMaybe(PDFName.of("NeedAppearances"),PDFBool)?.asBoolean()===true;
  if(refresh)for(const field of fields)if(!(field instanceof PDFSignature))form.markFieldAsDirty(field.ref);
  if(refresh||fields.some(field=>field.needsAppearancesUpdate())){
    // The built-in appearance generator otherwise retains stale fixed font
    // sizes from empty fields, which can clip the newly restored text.
    for(const field of fields)if(field instanceof PDFTextField&&field.needsAppearancesUpdate()){
      for(const target of [field.acroField,...field.acroField.getWidgets()]){
        const da=target.getDefaultAppearance();
        if(da)target.setDefaultAppearance(da.replace(/(\/[^\s]+\s+)[+-]?(?:\d+\.?\d*|\.\d+)(\s+Tf\b)/g,(_,prefix,suffix)=>prefix+"0"+suffix));
      }
    }
    form.updateFieldAppearances();
  }
  form.flatten({updateFieldAppearances:false});
  // Remove only widget references that were invalidated by flattening.
  for(const page of doc.getPages()){
    const annotations=page.node.Annots();
    if(!annotations)continue;
    for(let i=annotations.size()-1;i>=0;i--)if(!doc.context.lookup(annotations.get(i)))annotations.remove(i);
  }
  return signed;
}
function formError(name){
  return Error("«"+name+"» enthält ein PDF-Formular, dessen Darstellung nicht zuverlässig übernommen werden kann. Speichere es über den Druckdialog als normales PDF und füge es erneut hinzu.");
}
export async function inspectAttachment(file){
  if(!file.size)throw attachmentError(file.name);
  const bytes=new Uint8Array(await file.arrayBuffer());
  const doc=await readPdf(bytes,file.name);
  const acro=doc.catalog.lookupMaybe(PDFName.of("AcroForm"),PDFDict);
  if(acro?.has(PDFName.of("XFA")))throw Error("«"+file.name+"» enthält ein dynamisches Formular. Speichere es über den Druckdialog als normales PDF und füge es erneut hinzu.");
  let signed;
  try{signed=prepareForm(doc,acro);}catch{throw formError(file.name);}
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
      prepareForm(doc,acro);
      const pages=await result.copyPages(doc,doc.getPageIndices());
      for(const page of pages)result.addPage(page);
      expected+=attachment.pages;
      if(result.getPageCount()!==expected)throw Error("Page count changed");
    }catch{throw new Error("«"+attachment.name+"» konnte nicht angehängt werden. Speichere die Datei zuerst erneut als PDF und versuche es nochmals.");}
  }
  try{const bytes=await result.save();return new Blob([bytes],{type:"application/pdf"});}
  catch{throw Error("Das PDF mit Beilagen konnte nicht gespeichert werden. Versuche den Download nochmals.");}
}

// Organizer: read only the referenced source files, flatten their visual form
// appearances once, copy each source's selected pages, then assemble the copy
// in the exact user-specified order. Text streams and page boxes are preserved.
export async function assemblePdfPages(plan){
  if(!plan.length)throw Error("Wähle mindestens eine Seite für dein PDF aus.");
  const groups=new Map();
  plan.forEach(({file,index},position)=>{
    if(!file?.id||!Number.isInteger(index)||index<0)throw Error("Eine Seite konnte nicht zugeordnet werden.");
    if(!groups.has(file.id))groups.set(file.id,{file,entries:[]});
    groups.get(file.id).entries.push({index,position});
  });
  const result=await PDFDocument.create(),copied=new Array(plan.length);
  for(const {file,entries} of groups.values()){
    const source=await readPdf(file.bytes,file.name);
    try{
      const acro=source.catalog.lookupMaybe(PDFName.of("AcroForm"),PDFDict);
      if(acro?.has(PDFName.of("XFA")))throw Error("Dynamic form");
      prepareForm(source,acro);
      if(entries.some(({index})=>index>=source.getPageCount()))throw Error("Invalid page");
      const pages=await result.copyPages(source,entries.map(({index})=>index));
      entries.forEach(({position},i)=>{copied[position]=pages[i];});
    }catch{
      throw Error("«"+file.name+"» konnte nicht übernommen werden. Speichere die Datei zuerst als normales PDF und füge sie erneut hinzu.");
    }
  }
  try{
    for(const page of copied)result.addPage(page);
    if(result.getPageCount()!==plan.length)throw Error("Page count changed");
    return new Blob([await result.save()],{type:"application/pdf"});
  }catch{throw Error("Das PDF konnte nicht gespeichert werden. Versuche es nochmals.");}
}
