import {assertDeviceWritable,readDeviceGeneration,transferMarkerKey,transferGenerationKey} from "./device-transfer-lock.mjs";
import {withPortableAttachmentExclusions,readPortableAttachmentExclusions,portableAttachmentExclusions} from "./attachment-selection.mjs";
import {dossierDownloadName,portableFileStem} from "./download-names.mjs";
import {exportFailureMessage} from "./export-messages.mjs";
import {cvPersonFieldIds,letterFieldIds,cvRowFieldId,editFieldTypography,mountFieldTypography} from "./field-typography.mjs";
import {paintAuthoredBlock} from "./authored-cover.mjs";
import {mountFreeElementInspector,openCoverCopyDialog} from "./free-element-inspector.mjs";
import {applyDossierFont,coverScalePercent,coverScaleFromPercent} from "./dossier-font.mjs";
import {PDF_META_FIELDS,automaticCoverPdfMeta,dossierPdfMeta} from "./cover-pdf-meta.mjs";
import {restoreDocumentHistory,describeFreeElementHistory} from "./dossier-history.mjs";
import {importDossierFiles,exportDossierZip} from "./dossier-archive.mjs";
import {openDossierStore,newDossierId,photoForNewDossier} from "./local-dossiers.mjs";
import {createLetterEditor} from "./letter-editor.mjs";
import {letterAttachments,editLetterAttachments,attachmentDisplay,attachmentListStyle,letterAttachmentIds} from "./letter-attachments.mjs";
import {coverTransferSource,transferToCover} from "./cover-transfer.mjs";
import {cvRubrics,editCvRubric,sortExperienceNewestFirst,rubricOrder,arrangeCvRubric} from "./cv-rubrics.mjs";
import {connectEditorView} from "./editor-view.mjs";
import {connectHomeStack} from "./home-stack.mjs";
import {templateSupported,standaloneClassicCv,standaloneSidebarMasonry,standaloneSidebarFree} from "./template-support.mjs";
import {paginateVisibleModernLetter,measureLetterColumns,measureLetterRoleFlow,measureContactHeaders,measureDossierFooters,measureCvPracticeRubric} from "./paginate-modern-letter.mjs";
import {createModernTextDocx,DOCX_MIME} from "./docx.mjs";
import {paginateVisibleModernCv,measureStudioCvRail,measureExplicitCvContinuation,createA4MeasureFrame,settleA4Frame,paginateModernCv,hasExplicitCvPageBreak} from "./paginate-modern-cv.mjs";
import {connectPdfAttachments} from "./pdf-attachments.mjs";
import {renderDocuments} from "./document-view.mjs";
import {CV_LISTS,coverAttachments,createBlankModernProject,editCoverDetails,editCvList,parseProject,parseStoredProject,setText,serializeProject,APPLICATION_STATUS_OPTIONS,APPLICATION_STATUS_LABEL_LIMIT,resetApplicationStatus,readDossierTitle,withDossierTitle} from "./project.mjs";

const storageKey = "cvcc-standalone:v1:" + new URL("./", location.href).pathname;
const deviceGeneration=readDeviceGeneration(storageKey);
const input = document.querySelector("#load");
document.querySelector("#home-open").addEventListener("click",()=>input.click());
const homeDownload = document.querySelector("#home-download");

const download = document.querySelector("#download");
const status = document.querySelector("#status");
const statusNotice = document.querySelector("#status-notice");
const workArea = document.querySelector("#work-area");
const theme = document.querySelector("#home-theme");
const themeNames={light:"Hell",grey:"Grau",dark:"Dunkel"};
const themeOrder=Object.keys(themeNames);
const themeStorageKey=storageKey+":theme";
const mobileTheme=document.querySelector("#editor-theme-menu");
mobileTheme.querySelector("svg").replaceWith(theme.querySelector("svg").cloneNode(true));
function applyHomeTheme(mode) {
  const current=themeOrder.includes(mode) ? mode : "light";
  const next=themeOrder[(themeOrder.indexOf(current)+1)%themeOrder.length];
  document.documentElement.dataset.homeTheme=current;
  theme.dataset.themeMode=current;
  theme.dataset.nextTheme=next;
  theme.setAttribute("aria-label",`Darstellung ${themeNames[current]}. Zu ${themeNames[next]} wechseln`);
  theme.title=theme.getAttribute("aria-label");
  mobileTheme.dataset.themeMode=current;
  mobileTheme.querySelector(".editor-menu-hint").textContent=themeNames[current];
  mobileTheme.setAttribute("aria-label",theme.getAttribute("aria-label"));
  mobileTheme.title=theme.title;
}
try { applyHomeTheme(localStorage.getItem(themeStorageKey)); }
catch { applyHomeTheme("light"); }
theme.addEventListener("click",()=>{
  const next=theme.dataset.nextTheme;
  applyHomeTheme(next);
  try { assertDeviceWritable(storageKey,deviceGeneration);localStorage.setItem(themeStorageKey,next); } catch {}
});
document.querySelector("#editor-theme-menu").addEventListener("click",()=>theme.click());
const documents = document.querySelector("#documents");
const basicContact=[
  ["Vorname","vorname"],["Nachname","nachname"],["Adresse","adresse"],["PLZ und Ort","plzOrt"],
  ["Telefon","telefon"],["E-Mail","email"],["Geburtsdatum","geburtsdatum"],
];
const schemas = [
  ["cover", "Titelblatt", [["Titelzeile","kicker"],["Lehrberuf","beruf"],["Kopfzeile","eyebrow"],["Lehrbeginn","lehrbeginn"],["Firma","lehrbetrieb"],["Ansprechperson","ansprechperson"],["Adresse","betriebAdresse"],...basicContact]],
  ["cv", "Lebenslauf", [
    ...basicContact.slice(0,2).map(([label,key])=>[label,"person",key]),
    ["Zeile unter dem Namen","person","untertitel"],
    ...basicContact.slice(2).map(([label,key])=>[label,"person",key]),
    ["Geburtsort","person","geburtsort"],["Heimatort (Schweizer Staatsbürger)","person","heimatort"],
    ["Nationalität","person","nationalitaet"],["Dokumenttitel","titel"]]],
  ["letter", "Motivationsschreiben", [["Titel / Betreff","betreff"],["Anrede","anrede"],["Brieftext","text"],
    ["Ort","ort"],["Datum","datum"],["Grussformel","gruss"],["Unterschrift","unterschrift"],
    ["Vorname und Nachname","absenderName"],["Adresse","absenderAdresse"],["PLZ und Ort","absenderPlzOrt"],
    ["Telefon","absenderTelefon"],["E-Mail","absenderEmail"],["Lehrbetrieb","empfaengerFirma"],
    ["Ansprechperson","empfaengerName"],["Adresse","empfaengerAdresse"],["PLZ und Ort","empfaengerPlzOrt"]]],
];
const preview = document.querySelector("#preview");
// Keep browser print's document order identical to the direct PDF and
// Word downloads. Restore the source DOM immediately after printing.
let prePrintPages,nextPrintPart;
function requestPrint(part){nextPrintPart=part;window.print();}
window.addEventListener("beforeprint",()=>{
  if(prePrintPages)return;
  prePrintPages=[...preview.children];
  const selected=nextPrintPart;nextPrintPart=undefined;
  const order=selected?[selected,...["cover","letter","cv"].filter(kind=>kind!==selected)]:["cover","letter","cv"];
  if(selected)document.body.dataset.printPart=selected;
  for(const kind of order)for(const page of prePrintPages)
    if(page.dataset.document===kind)preview.append(page);
});
window.addEventListener("afterprint",()=>{
  for(const page of prePrintPages??[])if(page.parentElement===preview)preview.append(page);
  prePrintPages=undefined;delete document.body.dataset.printPart;
});
const previewNote = document.querySelector("#preview-note");
const cvPagesNote = document.querySelector("#cv-pages-note");
const print = document.querySelector("#print");
const docx = document.querySelector("#docx");
const nativeDocx = document.querySelector("#native-docx");
const hasNativePackage = document.documentElement.dataset.nativeDocx === "enabled";
nativeDocx.hidden = !hasNativePackage;
let nativeBusy = false;
let engine;
const originalRenderer = () => engine ??= import("./native-docx.mjs").then(async module=>{await module.prepareStandaloneBrowserFonts();return module;});
let coverLayout, cvLayout, letterLayout, interiorElements, lastCoverModel;
let freePreviewReady=Promise.resolve();const missingFreeElements={cv:[],letter:[]};
let cvLayoutWarnings=[],cvStoryTextClips;
function syncCvLayoutWarnings(selected){
  if(selected!==project)return;
  const pages=[...preview.querySelectorAll(':scope > [data-document="cv"]')],warnings=[];
  if(pages.length>2)warnings.push(`Dein Lebenslauf belegt aktuell ${pages.length} Seiten. Inhalte nach Seite 2 bitte kürzen oder neu verteilen.`);
  for(const [index,page] of pages.entries()){
    const box=page.getBoundingClientRect(),tol=2*box.width/794;
    if(!box.width)continue;
    for(const story of page.querySelectorAll("[data-cv-story]")){
      const candidate=story.getBoundingClientRect();
      if(cvStoryTextClips&&(story.scrollHeight>story.clientHeight+3||story.scrollWidth>story.clientWidth+3)&&cvStoryTextClips(story))
        warnings.push(story.dataset.cvStory==="side"
          ?`Auf Seite ${index+1} wird Text in der seitlichen Spalte abgeschnitten. Kürze die betroffene Rubrik oder verschiebe sie in die Hauptspalte.`
          :`Auf Seite ${index+1} ragt Inhalt aus dem druckbaren Bereich und könnte im PDF abgeschnitten werden.`);
      // A clipped page cannot safely use a main story laid out beyond paper.
      if(candidate.width&&candidate.bottom>box.bottom+tol&&[...story.querySelectorAll("[data-cv-section]")].some(group=>group.getBoundingClientRect().bottom>box.bottom+tol))
        warnings.push(`Auf Seite ${index+1} ragt Inhalt aus dem druckbaren Bereich und könnte im PDF abgeschnitten werden.`);
    }
    const free=[...page.querySelectorAll("[data-cv-free-section]")].map(el=>({el,r:el.getBoundingClientRect(),label:el.dataset.cvSectionLabel||"Rubrik"}));
    for(const [i,a] of free.entries()){
      if(a.r.left<box.left-tol||a.r.top<box.top-tol||a.r.right>box.right+tol||a.r.bottom>box.bottom+tol)
        warnings.push(`„${a.label}“ ragt über den Seitenrand und könnte im PDF abgeschnitten werden.`);
      const flow=page.querySelectorAll('[data-cv-story] > header,[data-cv-story] [data-cv-section],.cv-authored-photo');
      for(const b of flow){
        if(b.closest("[data-cv-free-section]"))continue;
        const r=b.getBoundingClientRect(),w=Math.max(0,Math.min(a.r.right,r.right)-Math.max(a.r.left,r.left)),h=Math.max(0,Math.min(a.r.bottom,r.bottom)-Math.max(a.r.top,r.top));
        if(w*h>tol*tol)warnings.push(`„${a.label}“ überlappt den automatischen Dokumentinhalt. Verschiebe die Rubrik für den Word-Export.`);
      }
      for(const b of free.slice(i+1)){
        const w=Math.max(0,Math.min(a.r.right,b.r.right)-Math.max(a.r.left,b.r.left)),h=Math.max(0,Math.min(a.r.bottom,b.r.bottom)-Math.max(a.r.top,b.r.top));
        const area=Math.min(a.r.width*a.r.height,b.r.width*b.r.height);
        if(area>0&&w*h/area>=.25)warnings.push(`„${a.label}“ und „${b.label}“ überlappen sich deutlich.`);
      }
    }
    for(const element of page.querySelectorAll("[data-free-element]:not([data-free-kind=shape])")){
      const r=element.getBoundingClientRect();if(r.width>0&&r.height>0&&(r.left<box.left-tol||r.top<box.top-tol||r.right>box.right+tol||r.bottom>box.bottom+tol))
        warnings.push(`Das freie Element „${element.dataset.freeLabel||"Element"}“ ragt über den Seitenrand und könnte abgeschnitten werden.`);
    }
  }
  cvLayoutWarnings=[...new Set(warnings)];
  document.querySelector("#cv-page-fit-count").textContent=pages.length
    ?`Aktuell ${pages.length} ${pages.length===1?"Seite":"Seiten"}`:"Keine Seite";
  const target=document.querySelector("#cv-form-layout-warnings");
  if(target){target.hidden=!cvLayoutWarnings.length;target.textContent=cvLayoutWarnings.join(" ");}
  if(exportDialog.open)syncExportDialog();
}
let coverLoadPending = false;
const rawModernFreeSupported=(cv,key)=>!!cv?.design?.template&&(key==="person"&&templateSupported("cv",cv.design.template)&&standaloneClassicCv(cv.design.template,cv.portableState?.layout)||!standaloneClassicCv(cv.design.template,cv.portableState?.layout)&&standaloneSidebarFree(cv.design.template,key));
const browserPdf = document.querySelector("#browser-pdf");
const hasBrowserPdf = document.documentElement.dataset.browserPdf === "enabled";
browserPdf.hidden = !hasBrowserPdf;
let pdfBusy = false;
const exportAvailability={cover:{},cv:{},letter:{},dossier:{}};
let readinessProvider,dossierReadiness=null;
const partLabels={cover:"Titelblatt",cv:"Lebenslauf",letter:"Motivationsschreiben"};
const joinMissing=items=>new Intl.ListFormat("de-CH").format(items);
function syncDossierReadiness(selected){
  dossierReadiness=selected&&readinessProvider?readinessProvider(selected):null;
  const missing=document.querySelector("#home-letter-missing"),homeNote=document.querySelector("#home-dossier-readiness");
  const letterButton=document.querySelector('[data-open-part="letter"]');
  const letter=dossierReadiness?.letter;
  const missingFields=letter?.started&&!letter.readyToSend?letter.missing:[];
  missing.textContent=missingFields.length?"Motivationsschreiben: "+joinMissing(missingFields)+(missingFields.length===1?" fehlt noch.":" fehlen noch."):"";
  missing.hidden=!missingFields.length;
  if(missingFields.length)letterButton.setAttribute("aria-describedby",missing.id);else letterButton.removeAttribute("aria-describedby");
  const content=dossierReadiness?.content;
  const started=content&&Object.values(content).some(Boolean);
  const missingParts=content?Object.keys(partLabels).filter(k=>!content[k]).map(k=>partLabels[k]):[];
  homeNote.hidden=!started||!missingParts.length;
  homeNote.textContent=homeNote.hidden?"":"Noch nicht ausgefüllt: "+joinMissing(missingParts)+".";
  homeDownload.title=dossierReadiness?.complete?"Gesamtdossier als PDF oder Word herunterladen":"Dossier-Entwurf herunterladen";
}
// Readiness is advice about sending an application, not about downloading it.
function contentAllows(scope){
  if(!project)return false;
  return scope==="dossier"?Object.keys(partLabels).every(part=>!!project[part]):!!project[scope];
}
function updateEditorDownload(){
  const available=exportAvailability[workArea.dataset.editorPart]??{};
  const full=exportAvailability.dossier;
  editorView.setDownloadEnabled(!nativeBusy&&!pdfBusy&&(available.pdf||available.docx||full.pdf||full.docx||!!project));
}
function refreshPreview() {
  const selected = project;
  if (selected && hasNativePackage && !coverLayout && !coverLoadPending) {
    coverLoadPending = true;
    originalRenderer().then(module=>{ coverLayout = module.modernAuthoredCover; cvLayout = module.supportedAuthoredCv; letterLayout = module.modernAuthoredLetter; interiorElements=module.standaloneInteriorFreeElements; readinessProvider=module.standaloneDossierReadiness; cvStoryTextClips=module.standaloneCvStoryTextClips; refreshPreview(); })
      .catch(()=>{ announce("Das ursprüngliche Titelblattlayout konnte nicht geladen werden."); });
  }
  syncDossierReadiness(selected);
  invalidateExportChecks();
  let coverModel;
  try { coverModel = coverLayout?.(selected?.cover); }
  catch { announce("Das gespeicherte Titelblattlayout konnte nicht übernommen werden."); }
  lastCoverModel = coverModel;
  let cvModel;
  try { cvModel = cvLayout?.(selected); }
  catch { announce("Das gespeicherte Lebenslauflayout konnte nicht übernommen werden."); }
  let letterModel,continuation,earlyOpening,earlyContinuation;
  try {
    letterModel=letterLayout?.(selected);
    const details=letterModel?.chrome.footerMode==="details";
    continuation=(letterModel?.chrome.headerDifferentFirstPage||details||selected?.letter?.design?.continuationTopMarginMm!=null)?letterLayout?.(selected,1):null;
    if(details){earlyOpening=letterLayout?.(selected,0,false);earlyContinuation=letterLayout?.(selected,1,false);}
  }
  catch { announce("Das gespeicherte Brieflayout konnte nicht übernommen werden."); }
  const unsupportedFree=!!selected?.cv&&Object.entries(selected.cv.data?.sectionLayouts??{}).some(([key,v])=>v?.positioning==="free"&&(key==="person"?!rawModernFreeSupported(selected.cv,key):!standaloneClassicCv(selected.cv.design?.template,selected.cv.portableState?.layout)&&!rawModernFreeSupported(selected.cv,key)));
  const unsupportedSidebarMasonry=!!selected?.cv&&!standaloneSidebarMasonry(selected.cv.design?.template)&&!standaloneClassicCv(selected.cv.design?.template,selected.cv.portableState?.layout)&&
    Object.values(selected.cv.data?.sectionLayouts??{}).some(v=>v?.width==="half"&&v?.packing==="masonry");
  const unsupportedLayout=unsupportedFree||unsupportedSidebarMasonry;
  const allSupported = !unsupportedLayout && templateSupported("cover",selected?.cover?.template) &&
    templateSupported("cv",selected?.cv?.design?.template) &&
    (!standaloneClassicCv(selected?.cv?.design?.template,selected?.cv?.portableState?.layout) || !!cvModel) &&
    templateSupported("letter",selected?.letter?.design?.template);
  const count = renderDocuments(preview,selected,coverModel,cvModel,letterModel,continuation,earlyOpening,earlyContinuation) || 0;
  const paintElements=scope=>{
    if(selected!==project)return;
    missingFreeElements[scope]=[];
    if(scope==="cv"&&!selected?.cv?.design?.useElements||scope==="letter"&&!selected?.letter?.design?.freeElements?.items?.length)return;
    const model=interiorElements?.(selected,scope);
    if(!model?.blocks.length)return;
    const pages=[...preview.querySelectorAll(':scope > [data-document="'+scope+'"]')];
    for(const block of model.blocks){
      if(block.style.hidden||block.kind==="image"&&!block.src||block.kind==="text"&&!block.src&&!block.lines.some(line=>line.some(s=>s.t.trim())))continue;
      const page=pages[block.page-1];
      if(!page){missingFreeElements[scope].push(block.label);continue;}
      if(block.style.layer==="back")for(const story of page.querySelectorAll(":scope > .cv-authored-story, :scope > .letter-authored-text"))if((Number(getComputedStyle(story).zIndex)||0)<2)story.style.zIndex="2";
      if(!page.querySelector('[data-free-element="'+CSS.escape(block.id)+'"]'))paintAuthoredBlock(page,model,block);
    }
    if(missingFreeElements[scope].length)announce("Ein eigenes Element liegt auf einer nicht vorhandenen Seite. Weise es einer bestehenden Seite zu.");
  };
  const pendingFree=[];

  for(const card of document.querySelectorAll("[data-standalone-page-margins]"))card.syncMarginValues?.();
  for(const card of document.querySelectorAll("[data-photo-picker]"))card.syncPhotoStyle?.();
  cvPagesNote.hidden=true;
  const cvWarning=document.querySelector("#cv-form-page-error");if(cvWarning){cvWarning.hidden=true;cvWarning.textContent="";}
  const cvAdvice=document.querySelector("#cv-form-layout-warnings");if(cvAdvice){cvAdvice.hidden=true;cvAdvice.textContent="";}cvLayoutWarnings=[];
  if(unsupportedLayout){
    cvPagesNote.textContent=unsupportedFree?"Dieses importierte freie Rubriklayout wird in dieser Vorlage noch nicht vollständig unterstützt. Die Daten bleiben erhalten; wähle vor dem Export automatische Positionierung oder ein unterstütztes Layout.":"Die importierte kompakte Spaltenanordnung wird in diesem Sidebar-Aufbau noch nicht vollständig unterstützt. Die Daten bleiben erhalten; wähle «Nebeneinander in Zeilen» für den Export.";
    cvPagesNote.hidden=false;if(cvWarning){cvWarning.textContent=cvPagesNote.textContent;cvWarning.hidden=false;}
  }
  const cvSheet=preview.querySelector('[data-document="cv"][data-cv-continuation]');
  if (cvSheet) pendingFree.push(paginateVisibleModernCv(cvSheet).catch(error => {
    if (cvSheet.parentElement!==preview) return;
    cvPagesNote.textContent=error?.message||"Der Lebenslauf passt nicht in die automatische A4-Einteilung. Alle Einträge bleiben gespeichert.";
    cvPagesNote.hidden=false;
    const warning=document.querySelector("#cv-form-page-error");if(warning){warning.textContent=cvPagesNote.textContent;warning.hidden=false;}
  }).then(()=>paintElements("cv")));else paintElements("cv");
  const letterPagesNote = document.querySelector("#letter-pages-note");
  letterPagesNote.hidden = true;
  const formLetterError=document.querySelector("#letter-form-page-error");
  if(formLetterError){formLetterError.hidden=true;formLetterError.textContent="";}
  const letterSheet = preview.querySelector('.paper-letter-authored[data-document="letter"]');
  if (letterSheet) pendingFree.push(paginateVisibleModernLetter(letterSheet).catch(error => {
    if (letterSheet.parentElement !== preview) return;
    letterPagesNote.textContent = error.message + " Der Text bleibt unten vollständig sichtbar.";
    letterPagesNote.hidden = false;
    const warning=document.querySelector("#letter-form-page-error");
    if(warning){warning.textContent=letterPagesNote.textContent;warning.hidden=false;}
  }).then(()=>paintElements("letter")));else paintElements("letter");
  freePreviewReady=Promise.all(pendingFree).then(()=>syncCvLayoutWarnings(selected));
  print.disabled = count===0||!(contentAllows("dossier")||contentAllows(workArea.dataset.editorPart));
  docx.disabled = count === 0;
  const availableParts={
    cover:templateSupported("cover",selected?.cover?.template)&&!!coverModel,
    cv:!unsupportedLayout&&templateSupported("cv",selected?.cv?.design?.template)&&(!standaloneClassicCv(selected?.cv?.design?.template,selected?.cv?.portableState?.layout)||!!cvModel),
    letter:templateSupported("letter",selected?.letter?.design?.template),
  };
  for(const [part,supported] of Object.entries(availableParts)){
    const exists=!!coverLayout&&supported&&!!preview.querySelector(`[data-document="${part}"]`);
    exportAvailability[part]={pdf:!!(hasBrowserPdf&&exists),docx:!!(hasNativePackage&&exists)};
  }
  exportAvailability.dossier={pdf:!!(hasBrowserPdf&&allSupported&&count===3&&coverModel),
    docx:!!(hasNativePackage&&allSupported&&count===3)};
  const full=exportAvailability.dossier;
  nativeDocx.disabled=!full.docx||!contentAllows("dossier")||nativeBusy||pdfBusy;
  browserPdf.disabled=!full.pdf||!contentAllows("dossier")||nativeBusy||pdfBusy;
  previewNote.hidden=count===0;
  homeDownload.disabled=nativeBusy||pdfBusy||!selected;
  updateEditorDownload();
  syncExportDialog();
  if(exportDialog.open)queueMicrotask(()=>{if(exportDialog.open)prepareExportChecks();});
}
print.addEventListener("click",()=>{if(!print.disabled){const scope=dossierReadiness?.complete&&contentAllows("dossier")?"dossier":workArea.dataset.editorPart||"dossier";
  void printChecked(scope);}});
let project = null;
let loadRevision = 0;
let dossierStore=null,activeId=null,activeSession=null,activeTitle="",legacyMode=false;
let storeTail=Promise.resolve(),saveSequence=0,unsaved=false,transitioning=false;
const pendingPhotoReads=new Set();
let announcementVersion=0;
let ready,recoveryProject=null;
const recoveryPanel=document.querySelector("#dossier-storage-recovery");
const recoverySave=document.querySelector("#recovery-save");
const recoveryNote=document.querySelector("#dossier-storage-note");
function showRecovery(message,saved=null){
  recoveryProject=saved;recoverySave.hidden=!saved;
  recoveryNote.hidden=false;recoveryNote.textContent=message;
  recoveryPanel.hidden=false;
  announce(message);
}
function dismissRecovery(){
  if(recoveryPanel.hidden)return;
  recoveryProject=null;recoveryPanel.hidden=true;recoveryNote.hidden=true;
}
recoverySave.addEventListener("click",()=>{
  if(recoveryProject)saveDownload(new Blob([typeof recoveryProject==="string"?recoveryProject:JSON.stringify(recoveryProject,null,2)+"\n"],{type:"application/json"}),"cvcc-dossier-wiederherstellung.json");
});
document.querySelector("#recovery-retry").addEventListener("click",()=>{if(!project)location.reload();});
const libraryDialog=document.querySelector("#dossier-library-dialog");
const libraryStatus=document.querySelector("#library-status"),libraryMessage=document.querySelector("#library-message");
const syncLibraryMessage=()=>{libraryMessage.hidden=!libraryStatus.textContent.trim();libraryMessage.toggleAttribute("data-error",libraryStatus.hasAttribute("data-error"));};
new MutationObserver(syncLibraryMessage).observe(libraryStatus,{childList:true,characterData:true,subtree:true,attributes:true,attributeFilter:["data-error"]});
document.querySelector("#library-message-close").addEventListener("click",()=>{libraryStatus.textContent="";delete libraryStatus.dataset.error;document.querySelector("#library-import").focus({preventScroll:true});});
const warnUnsaved=event=>{event.preventDefault();event.returnValue="";};
function setSaveState(state){
  document.body.dataset.dossierSaveState=state;
  const indicator=document.querySelector("#editor-save-status"),label=document.querySelector("#editor-save-text");
  const copy={saving:"Speichert…",saved:"Automatisch gespeichert",error:"Nicht automatisch gespeichert",unavailable:"Browser-Speicher nicht verfügbar"}[state];
  const short={saving:"Speichert…",saved:"Gespeichert",error:"Nicht gespeichert",unavailable:"Nicht gespeichert"}[state];
  if(indicator&&label){indicator.hidden=!copy;indicator.dataset.state=state;indicator.title=copy??"";label.textContent=short??"";}
  window.removeEventListener("beforeunload",warnUnsaved);
  if(state==="saving"||state==="error")window.addEventListener("beforeunload",warnUnsaved);
}
async function flushDossier() {
  if(pendingPhotoReads.size)await Promise.allSettled([...pendingPhotoReads]);
  let pending;
  do {pending=storeTail;await pending;}while(pending!==storeTail);
  if(unsaved)throw new Error("Der aktuelle Stand ist noch nicht gespeichert. Sichere den Zwischenstand oder versuche erneut zu speichern.");
}
async function updateLibraryCount() {
  if(!dossierStore)return;
  try{const list=await dossierStore.list();document.querySelector("#dossier-count").textContent=list.length||"";}catch{}
}
async function transition(action) {
  await ready;
  if(transitioning)return false;
  transitioning=true;documents.inert=true;
  try{await flushDossier();await action();return true;}
  catch(error){
    if(error.importFailure){announce("");showImportError(error.message);}
    else if(libraryDialog.open){announce("");libraryStatus.textContent=error.message;libraryStatus.dataset.error="true";}
    else announce(error.message);
    return false;
  }
  finally{transitioning=false;documents.inert=false;}
}
function activateStored(record) {
  if(record)parseProject(JSON.stringify(record.project));
  dismissRecovery();
  ++loadRevision;++saveSequence;activeId=record?.id??null;activeSession=record?{id:record.id,revision:record.revision}:null;
  project=record?.project??null;activeTitle=record?.title??readDossierTitle(project);pdfAttachments.ensureSelection(activeId,project);unsaved=false;setSaveState("saved");
  lastCoverModel=null;clearFreeSelections();render();editorView.resetPosition();
  const part=editorView.matchHash();
  if(part&&!Object.hasOwn(project??{},part))editorView.show(null);
  else if(part&&!workArea.dataset.editorPart)focusPart(part);
  updateLibraryCount();
}
async function createStored(next,message,part,{importName,title,copySelectionFrom}={}) {
  parseProject(JSON.stringify(next));
  const customTitle=title===undefined?readDossierTitle(next):readDossierTitle({dossierTitle:title});
  if(!dossierStore){
    activeTitle=customTitle;
    ++loadRevision;
    saveLocal(next,message);clearFreeSelections();render();editorView.resetPosition();
    if(part)focusPart(part);
    return;
  }
  const id=newDossierId();
  let revision;
  try{revision=await dossierStore.save(id,next,0,{select:true,title:customTitle});}catch(error){if(importName)throw importFailure(error,false,importName);throw error;}
  // Switch the in-memory document only after the durable write succeeds.
  if(copySelectionFrom)pdfAttachments.copySelection(copySelectionFrom,id);
  else pdfAttachments.restoreSelection(id,next);
  activateStored({id,revision,project:next,title:customTitle});announce(message);
  if(part)focusPart(part);
}
const announce = message => {
  ++announcementVersion;
  if (message) workArea.hidden=false;
  status.textContent=message;
  const quiet=/^(Änderung im Browser gespeichert|Foto im Browser gespeichert|Element im Browser gespeichert|Gespeichertes Dossier geladen|Dossier geöffnet|Leeres Modern-Dossier angelegt)/.test(message);
  status.classList.toggle("editor-status-quiet",quiet);
  statusNotice.hidden=!message||quiet;
};
document.querySelector("#status-dismiss").addEventListener("click",()=>announce(""));
// The organizer UI and its PDF engines are requested only when needed.
const organizerTrigger=document.querySelector("#home-pdf-organizer");
let organizerModule;
organizerTrigger.addEventListener("click",async()=>{
  if(organizerTrigger.disabled)return;
  organizerTrigger.disabled=true;
  try{
    organizerModule??=import("./pdf-organizer.mjs");
    (await organizerModule).openPdfOrganizer();
  }catch{
    organizerModule=null;
    announce("PDF zusammenstellen konnte nicht geöffnet werden. Versuche es erneut.");
    organizerTrigger.focus({preventScroll:true});
  }finally{organizerTrigger.disabled=false;}
});

function syncLetterFormHints() {
  const d=project?.letter?.data;if(!d)return;
  const notice=document.querySelector("#letter-form-readiness"),selected=project;
  if(notice)originalRenderer().then(module=>{
    if(!notice.isConnected||selected!==project)return;
    const readiness=module.standaloneLetterReadiness(project);
    notice.hidden=!readiness.started||readiness.readyToSend;
    notice.textContent=notice.hidden?"":"Noch nicht versandbereit: "+readiness.missing.join(", ")+". Du kannst den Entwurf weiterhin bearbeiten und speichern.";
  }).catch(()=>{});
  const filled=keys=>keys.filter(key=>typeof d[key]==="string"&&d[key].trim()).length;
  const hints={brief:`${filled(["betreff","datum","text"])} / 3`,person:`${filled(["absenderName","absenderAdresse","absenderPlzOrt","absenderTelefon","absenderEmail"])} / 5`,employer:`${filled(["empfaengerFirma","empfaengerName","empfaengerAdresse","empfaengerPlzOrt"])} / 4`,images:(d.images?.length??0)+" Bilder",attachments:d.showBeilagen!==false?"angezeigt":"ausgeblendet"};
  for(const [key,value] of Object.entries(hints)){
    const hint=documents.querySelector('[data-letter-form-hint="'+key+'"]');
    if(hint)setFormHint(hint,value);
  }
}
function setFormHint(hint,text){
  hint.textContent=text;
  hint.dataset.hintKind=/(?:^| · )gesetzt$/.test(text)?"set":text==="leer"||text.endsWith(" · leer")?"empty":"neutral";
}
function syncCoverFormHints() {
  const d=project?.cover?.data;if(!d)return;
  const filled=keys=>keys.filter(key=>typeof d[key]==="string"&&d[key].trim()).length;
  const hints={application:`${filled(["beruf","lehrbeginn"])} / 2`,employer:d.showBetriebOnCover===true?`${filled(["lehrbetrieb","ansprechperson","betriebAdresse"])} / 3 · angezeigt`:"ausgeblendet",person:`${filled(["vorname","nachname","adresse","plzOrt","telefon","geburtsdatum","email"])} / 7`,photo:d.foto?"gesetzt":"optional",attachments:d.showBeilagenOnCover!==false?"angezeigt":"ausgeblendet"};
  for(const [key,text] of Object.entries(hints)){
    const hint=documents.querySelector('[data-cover-form-hint="'+key+'"]');
    if(hint)setFormHint(hint,text);
  }
}
function syncCvFormHints(){
  const d=project?.cv?.data?.person;if(!d)return;
  const keys=["vorname","nachname","adresse","plzOrt","telefon","email","geburtsdatum","geburtsort","heimatort","nationalitaet"];
  const filled=keys.filter(k=>typeof d[k]==="string"&&d[k].trim()).length;
  const hints={person:`${filled} / ${keys.length} · ${d.vorname?.trim()||d.nachname?.trim()?"gesetzt":"leer"}`,photo:d.foto?"gesetzt":"optional"};
  for(const [key,value] of Object.entries(hints)){const hint=documents.querySelector('[data-cv-form-hint="'+key+'"]');if(hint)setFormHint(hint,value);}
}
const cvSideDefault=new Set(["kontakt","sprachen","hobbys","staerken"]);
function cvColumnPlacement(key){return project.cv?.portableState?.placements?.[key]??(cvSideDefault.has(key)?"side":"main");}
function cvColumnToggleSupported(cv){
  return !!cv?.design&&["modern","executive","sidebar"].includes(cv.portableState?.layout)&&!standaloneClassicCv(cv.design.template,cv.portableState?.layout);
}
function syncCvColumnToggles(){
  if(!project.cv)return;
  const active=cvColumnToggleSupported(project.cv);
  for(const group of documents.querySelectorAll("[data-cv-column-toggle]")){
    group.hidden=!active;
    const key=group.dataset.cvColumnToggle;
    for(const b of group.querySelectorAll("button"))b.setAttribute("aria-pressed",String(b.dataset.cvColumnValue===cvColumnPlacement(key)));
  }
  for(const sel of documents.querySelectorAll("[data-cv-column-select]"))sel.value=cvColumnPlacement(sel.dataset.cvColumnSelect);
}
function applyCvColumnPlacement(key,value){
  const cv=project.cv;if(!cv||!["main","side"].includes(value)||cvColumnPlacement(key)===value)return;
  saveLocal({...project,cv:{...cv,portableState:{...cv.portableState,placements:{...cv.portableState?.placements,[key]:value}}}},"Änderung im Browser gespeichert.");
  refreshPreview();
}
function renderCvColumnToggle(key,title){
  const row=document.createElement("div");row.className="cv-column-toggle";row.dataset.cvColumnToggle=key;row.hidden=!cvColumnToggleSupported(project.cv);
  const label=document.createElement("span");label.textContent="Bereich";
  const toggle=document.createElement("div");toggle.className="cv-column-toggle-buttons";toggle.setAttribute("role","group");toggle.setAttribute("aria-label",title+" Bereich");
  for(const [value,text] of [["side","Seitenspalte"],["main","Hauptspalte"]]){
    const b=document.createElement("button");b.type="button";b.textContent=text;b.dataset.cvColumnValue=value;b.setAttribute("aria-pressed",String(cvColumnPlacement(key)===value));
    b.addEventListener("click",()=>applyCvColumnPlacement(key,value));toggle.append(b);
  }
  row.append(label,toggle);return row;
}
function cvPersonalAlignmentSupported(cv){return !!cv?.design;}
function saveLocal(next, message, historyOptions={}) {
  project = next;
  const aligned=documents.querySelector("#cv-person-personalInfoAligned");
  if(aligned)aligned.parentElement.hidden=!cvPersonalAlignmentSupported(project.cv);
  for(const button of documents.querySelectorAll("[data-cover-copy-fill]"))button.hidden=!project.cover?.customs?.length;
  syncCoverFormHints();syncLetterFormHints();syncCvFormHints();syncCvColumnToggles();
  const sequence=++saveSequence,notice=announcementVersion;
  if(!dossierStore) {
    try {
      if(!legacyMode)throw new Error("Speicher nicht verfügbar");
      assertDeviceWritable(storageKey,deviceGeneration);localStorage.setItem(storageKey,serializeProject(next));
      unsaved=false;setSaveState("saved");announce(message);
    } catch {unsaved=true;setSaveState("error");announce("Browser-Speicher nicht verfügbar oder voll. Sichere deinen Zwischenstand.");}
    return;
  }
  const session=activeSession;
  if(!session){unsaved=true;setSaveState("error");announce("Dossier nicht gespeichert. Sichere deinen Zwischenstand.");return;}
  setSaveState("saving");
  storeTail=storeTail.then(async()=>{
    const historyReason=message.startsWith("Gestaltung zurückgesetzt")?"Vor Gestaltungsreset":undefined;
    session.revision=await dossierStore.save(session.id,next,session.revision,{historyReason,...historyOptions});
    if(sequence===saveSequence&&session===activeSession){unsaved=false;setSaveState("saved");if(notice===announcementVersion)announce(message);}
  }).catch(error=>{
    if(sequence===saveSequence&&session===activeSession){unsaved=true;setSaveState("error");announce(error.message+" Sichere deinen Zwischenstand.");}
  });
}
// Only adding an entry intentionally reveals and focuses a text input.
// Moving/deleting must not activate the mobile keyboard or scroll the form.
function restoreListAction(list, action, input, row, top) {
  const scroll=list.closest("[data-editor-form-scroll]");
  if(scroll)scroll.scrollTop=top;
  if(action.type==="add" && input) {
    input.focus({preventScroll:true});
    input.scrollIntoView({block:"nearest",inline:"nearest"});
  } else {
    const exact=row?.querySelector(`[data-list-action="${action.type}:${action.direction??0}"]:not(:disabled)`);
    (exact??row?.querySelector("button:not(:disabled)")??list.querySelector("[data-add]"))?.focus({preventScroll:true});
  }
}
// Touch users get the same explicit grab handles as desktop users. Only
// the handle intercepts touch; typing and scrolling elsewhere stay natural.
function touchReorder(handle,targetSelector,commit) {
  let pointer=null,marked=null,start=null;
  function clear(){marked?.classList.remove("cv-drag-target");marked=null;pointer=null;start=null;handle.removeAttribute("aria-grabbed");}
  handle.classList.add("cv-drag-handle");
  handle.addEventListener("pointerdown",ev=>{
    if(ev.pointerType==="mouse"||!ev.isPrimary)return;
    ev.preventDefault();pointer=ev.pointerId;start={x:ev.clientX,y:ev.clientY};handle.setPointerCapture(pointer);handle.setAttribute("aria-grabbed","true");
  });
  const find=ev=>document.elementFromPoint(ev.clientX,ev.clientY)?.closest(targetSelector);
  handle.addEventListener("pointermove",ev=>{
    if(pointer!==ev.pointerId)return;
    marked?.classList.remove("cv-drag-target");marked=find(ev);marked?.classList.add("cv-drag-target");
  });
  handle.addEventListener("pointerup",ev=>{
    if(pointer!==ev.pointerId)return;
    const target=find(ev),moved=Math.hypot(ev.clientX-start.x,ev.clientY-start.y)>12;clear();if(moved&&target)commit(target);
  });
  handle.addEventListener("pointercancel",clear);
}
const experienceSortKey=storageKey+":auto-sort-experience";
let experienceAutoSort=true;
try{experienceAutoSort=localStorage.getItem(experienceSortKey)!=="false";}catch{}
function renderCvList(key, label, fields, refreshRubrics) {
  const details = document.createElement("details");
  details.className = "cv-edit-list editor-form-card";
  details.dataset.editorSection="";
  details.dataset.cvRubric=key;
  const summary = document.createElement("summary");
  const list = document.createElement("div");
  list.id = "cv-list-" + encodeURIComponent(key);
  const options=document.createElement("div");
  options.className="cv-rubric-options";
  const settings=document.createElement("details");
  settings.className="cv-rubric-settings";
  settings.dataset.rubricSettings=key;
  const settingsTitle=document.createElement("summary");settingsTitle.textContent="Rubrik einstellen";
  settings.append(settingsTitle,options);
  details.append(summary,settings,list);
  const rubric=()=>cvRubrics(project).find(r=>r.key===key);
  function syncSummary(){
    const r=rubric();if(!r)return;
    const caption=document.createElement("span"),hint=document.createElement("small");
    caption.className="cover-form-caption";caption.textContent=r.title;
    hint.className="cover-form-hint";hint.textContent=Array.isArray(r.rows)?String(r.rows.length)+(r.hidden?" · ausgeblendet":""):(r.hidden?"ausgeblendet":"");
    summary.replaceChildren(caption,hint);
  }
  const apply=(action,el)=>{try{const next=editCvRubric(project,key,action);saveLocal(el?updateTypographyValue(next,"cv",el):next,"Änderung im Browser gespeichert.");refreshPreview();return true;}catch(error){announce(error.message);return false;}};
  const btn=(caption,action,rerender=false)=>{
    const b=document.createElement("button");b.type="button";b.textContent=caption;
    b.dataset.rubricAction=action.type+":"+(action.direction??0);
    b.addEventListener("click",()=>{if(apply(action)){if(rerender){refreshRubrics(key);const card=[...documents.querySelectorAll("[data-cv-rubric]")].find(n=>n.dataset.cvRubric===key);
      (card?.querySelector(`[data-rubric-action="${b.dataset.rubricAction}"]:not(:disabled)`)??card?.querySelector("summary"))?.focus({preventScroll:true});}
      else{drawOptions();draw();}}});return b;
  };
  function check(label,checked,change){
    const l=document.createElement("label");l.className="cv-rubric-check";const c=document.createElement("input");c.type="checkbox";c.checked=checked;c.addEventListener("change",()=>change(c.checked));l.append(c,label);return l;
  }
  function sortExperience(){
    if(key!=="erfahrung"||!experienceAutoSort||!details.isConnected)return;
    const next=sortExperienceNewestFirst(project);if(next===project)return;
    const scroll=list.closest("[data-editor-form-scroll]"),top=scroll?.scrollTop??0;
    const focused=document.activeElement,fieldId=list.contains(focused)?focused?.dataset.dossierFieldId:null;
    const cursor=fieldId&&typeof focused.selectionStart==="number"?[focused.selectionStart,focused.selectionEnd]:null;
    saveLocal(next,"Praktika nach Datum sortiert.",{historyReason:"Vor automatischer Datumssortierung"});
    refreshPreview();draw();
    if(scroll)scroll.scrollTop=top;
    if(fieldId){const replacement=[...list.querySelectorAll("[data-dossier-field-id]")].find(el=>el.dataset.dossierFieldId===fieldId);replacement?.focus({preventScroll:true});if(cursor)replacement?.setSelectionRange(...cursor);}
  }
  if(key==="erfahrung"){
    details.sortExperienceIfNeeded=sortExperience;
    details.addEventListener("toggle",()=>{if(details.open&&location.hash==="#lebenslauf")sortExperience();});
  }
  function drawOptions(){
    const r=rubric();if(!r)return;
    const familyDisplayOpen=options.querySelector("details")?.open??false;
    options.replaceChildren();
    if(key==="erfahrung"){
      const auto=check("Automatisch nach Datum sortieren",experienceAutoSort,v=>{
        experienceAutoSort=v;try{assertDeviceWritable(storageKey,deviceGeneration);localStorage.setItem(experienceSortKey,String(v));}catch{}
        const hint=auto.querySelector("small");hint.textContent=v?" (neueste zuerst)":" (manuell per Drag & Drop)";
        sortExperience();draw();
      });
      auto.querySelector("input").id="cv-experience-auto-sort";
      const hint=document.createElement("small");hint.textContent=experienceAutoSort?" (neueste zuerst)":" (manuell per Drag & Drop)";auto.append(hint);options.append(auto);
    }
    const title=document.createElement("input"),label=document.createElement("label");title.value=r.title;title.dataset.dossierFieldId="cv.section."+key+".heading";title.setAttribute("aria-label","Rubriktitel "+r.title);label.textContent="Rubriktitel";label.append(title);options.append(label);
    title.addEventListener("input",()=>{if(apply({type:"title",value:title.value},title))syncSummary();});
    options.append(btn("Standardtitel",{type:"resetTitle"}),check("Im Lebenslauf anzeigen",!r.hidden,v=>{if(apply({type:"visibility",value:v})){details.dataset.cvHidden=String(!v);syncSummary();}}));
    details.dataset.cvHidden=String(r.hidden);
    if(!r.custom)options.append(renderCvColumnToggle(key,r.title));
    const pageLayout=project.cv.data.sectionLayouts?.[key]??{};
    const freeCapable=standaloneClassicCv(project.cv.design.template,project.cv.portableState?.layout)||rawModernFreeSupported(project.cv,key);
    if((pageLayout.positioning!=="free"&&(pageLayout.packing!=="masonry"||standaloneSidebarMasonry(project.cv.design.template)))||freeCapable){
      const l=document.createElement("label"),select=document.createElement("select");l.textContent="Rubrik beginnt auf";select.dataset.rubricPage="true";select.setAttribute("aria-label",r.title+" Seite");
      for(const [v,t] of [[1,"Seite 1 (fortlaufend)"],[2,"Seite 2"]]){const o=document.createElement("option");o.value=String(v);o.textContent=t;select.append(o);}
      select.value=String(pageLayout.page??1);select.addEventListener("change",()=>{if(apply({type:"page",value:Number(select.value)})){refreshRubrics(key);const card=[...documents.querySelectorAll("[data-cv-rubric]")].find(n=>n.dataset.cvRubric===key);card?.querySelector("[data-rubric-page]")?.focus({preventScroll:true});}});
      l.append(select);options.append(l);
      if(freeCapable){
        const label=document.createElement("label"),width=document.createElement("select");
        label.textContent="Rubrikbreite";width.dataset.rubricWidth="true";width.setAttribute("aria-label",r.title+" Breite");
        for(const [v,t] of [["full","Ganze Breite"],["half","Halbe Breite"]]){const o=document.createElement("option");o.value=v;o.textContent=t;width.append(o);}
        width.value=pageLayout.width??"full";width.addEventListener("change",()=>{if(apply({type:"width",value:width.value}))drawOptions();});
        label.append(width);options.append(label);
        const posLabel=document.createElement("label"),position=document.createElement("select");
        posLabel.textContent="Positionierung";position.dataset.rubricPosition="true";position.setAttribute("aria-label",r.title+" Positionierung");
        const masonryCapable=standaloneClassicCv(project.cv.design.template,project.cv.portableState?.layout);
        for(const [v,t] of [["flow","Automatisch"],["masonry","Kompakte Spalten"],["free","Frei platzieren"]]){const o=document.createElement("option");o.value=v;o.textContent=t;o.disabled=v==="masonry"&&!masonryCapable;position.append(o);}
        position.value=pageLayout.positioning==="free"?"free":masonryCapable&&pageLayout.width==="half"&&pageLayout.packing==="masonry"?"masonry":"flow";
        position.addEventListener("change",()=>{
          const group=[...preview.querySelectorAll("[data-cv-section]")].find(n=>n.dataset.cvSection===key),page=group?.closest('[data-document="cv"]');
          let box;
          if(group&&page){const a=group.getBoundingClientRect(),b=page.getBoundingClientRect(),k=210/b.width;if(b.width)box={x:(a.x-b.x)*k,y:(a.y-b.y)*k,widthMm:a.width*k,heightMm:a.height*k};}
          if(apply({type:"positioning",value:position.value,box}))drawOptions();
        });posLabel.append(position);options.append(posLabel);
        if(pageLayout.positioning==="free"){
          const grid=document.createElement("div");grid.className="cv-rubric-free-fields";
          for(const [k,caption,max,min] of [["x","Links (mm)",210,0],["y","Oben (mm)",297,0],["widthMm","Breite (mm)",190,20],["heightMm","Mindesthöhe (mm)",277,10]]){
            const l=document.createElement("label"),n=document.createElement("input");n.type="number";n.min=String(min);n.max=String(max);n.step="any";
            n.value=pageLayout[k]??"";n.placeholder="Automatisch";n.dataset.rubricFreeField=k;n.setAttribute("aria-label",r.title+" "+caption);l.textContent=caption;l.append(n);grid.append(l);
            n.addEventListener("change",()=>{if(n.reportValidity())apply({type:"freeBox",value:{[k]:n.value===""?null:Number(n.value)}});});
          }
          const hint=document.createElement("small");hint.textContent="Die Rubrik lässt sich direkt auf der Seite verschieben oder am Rahmen vergrössern.";
          options.append(hint,grid,btn("Position & Grösse zurücksetzen",{type:"resetFreeBox"}));
        }
        if(!masonryCapable&&pageLayout.width==="half"&&pageLayout.positioning!=="free"){
          const label=document.createElement("label"),packing=document.createElement("select");
          label.textContent="Anordnung";packing.dataset.rubricPacking="true";packing.setAttribute("aria-label",r.title+" Anordnung");
          for(const [v,t] of [["rows","Nebeneinander in Zeilen"],["masonry","Kompakte Spalten"]]){const o=document.createElement("option");o.value=v;o.textContent=t;packing.append(o);}
          packing.value=pageLayout.packing??"rows";packing.addEventListener("change",()=>{if(apply({type:"packing",value:packing.value}))drawOptions();});
          label.append(packing);options.append(label);
        }
      }
    }

    if(!freeCapable&&["modern","brief","aurora","citrus","human","serioes","edge","glow","violetPulse","sonne","freundlich","edelDark","edel","welle","pastell","klassisch","monoLuxe","terracotta","colorful","studio3","cove","prism","ledger","horizon","orbit","diagonal","sunrise","gallery","forestFlow","warm2","verlauf2","verlauf3","ribbon","studio2","neon","verlauf","blockig","studio"].includes(project.cv.design.template)&&!standaloneClassicCv(project.cv.design.template,project.cv.portableState?.layout)&&pageLayout.positioning!=="free"&&(pageLayout.packing!=="masonry"||standaloneSidebarMasonry(project.cv.design.template))){
      const label=document.createElement("label"),width=document.createElement("select");
      label.textContent="Rubrikbreite";width.dataset.rubricWidth="true";width.setAttribute("aria-label",r.title+" Breite");
      for(const [v,t] of [["full","Ganze Breite"],["half","Halbe Breite"]]){const o=document.createElement("option");o.value=v;o.textContent=t;width.append(o);}
      width.value=pageLayout.width??"full";width.addEventListener("change",()=>{if(apply({type:"width",value:width.value}))drawOptions();});
      label.append(width);options.append(label);
      if(standaloneSidebarMasonry(project.cv.design.template)&&pageLayout.width==="half"){
        const grouping=document.createElement("label"),packing=document.createElement("select");
        grouping.textContent="Anordnung";packing.dataset.rubricPacking="true";packing.setAttribute("aria-label",r.title+" Anordnung");
        for(const [v,t] of [["rows","Nebeneinander in Zeilen"],["masonry","Kompakte Spalten"]]){const o=document.createElement("option");o.value=v;o.textContent=t;packing.append(o);}
        packing.value=pageLayout.packing??"rows";packing.addEventListener("change",()=>{if(apply({type:"packing",value:packing.value}))drawOptions();});grouping.append(packing);options.append(grouping);
      }
    }
    if(pageLayout.width==="half"&&pageLayout.packing==="masonry"&&!standaloneSidebarMasonry(project.cv.design.template)&&!standaloneClassicCv(project.cv.design.template,project.cv.portableState?.layout)){
      const msg=document.createElement("small");msg.textContent="Die kompakte Anordnung bleibt gespeichert. Wähle für diese Vorlage die Zeilenanordnung.";
      options.append(msg,btn("Nebeneinander in Zeilen",{type:"packing",value:"rows"}));
    }
    if(pageLayout.positioning==="free"&&!freeCapable){
      const msg=document.createElement("small");msg.textContent="Die freie Position bleibt gespeichert. Wähle für diese Vorlage die automatische Positionierung.";
      options.append(msg,btn("Automatische Positionierung",{type:"positioning",value:"flow"}));
    }
    const order=cvRubrics(project),i=order.findIndex(x=>x.key===key);
    const actions=document.createElement("div");actions.className="cv-row-actions";
    const up=btn("Rubrik nach oben",{type:"reorder",direction:-1},true),down=btn("Rubrik nach unten",{type:"reorder",direction:1},true);
    up.disabled=i===0;down.disabled=i===order.length-1;actions.append(up,down);
    const drag=document.createElement("button");drag.type="button";drag.textContent="↕ Rubrik ziehen";drag.draggable=true;drag.setAttribute("aria-label",r.title+" ziehen");
    drag.addEventListener("dragstart",ev=>{ev.dataTransfer.setData("application/x-cv-rubric",key);ev.dataTransfer.effectAllowed="move";});
    touchReorder(drag,"[data-cv-rubric]",target=>{const to=target.dataset.cvRubric;if(to!==key&&apply({type:"reorder",target:to}))refreshRubrics(key);});actions.append(drag);
    if(r.custom&&!r.fixed){
      const remove=document.createElement("button");remove.type="button";remove.textContent="Rubrik löschen";const confirm=document.createElement("div");confirm.hidden=true;confirm.className="cv-rubric-delete";
      const message=document.createElement("p");message.textContent="Rubrik mit allen Einträgen löschen? Der bisherige Stand wird im Verlauf gesichert.";
      const yes=document.createElement("button");yes.type="button";yes.textContent="Löschen";const cancel=document.createElement("button");cancel.type="button";cancel.textContent="Abbrechen";
      remove.addEventListener("click",()=>{confirm.hidden=false;cancel.focus({preventScroll:true});});cancel.addEventListener("click",()=>{confirm.hidden=true;remove.focus({preventScroll:true});});
      yes.addEventListener("click",async()=>{yes.disabled=true;await commitRubricDeletion(key);yes.disabled=false;});
      confirm.append(message,yes,cancel);actions.append(remove,confirm);
    }
    options.append(actions);
    if(r.family){
      const layout=document.createElement("details");layout.open=familyDisplayOpen;const title=document.createElement("summary");title.textContent="Darstellung der Einträge";layout.append(title);
      const update=patch=>apply({type:"layout",value:patch});
      layout.append(check("Doppelpunkte anzeigen",r.rowLayout.showColons,v=>update({showColons:v})),check("Gemeinsamer Abstand",r.rowLayout.aligned,v=>update({aligned:v})));
      for(const [k,text] of [["columnGapMm","Abstand zwischen Bezug und Name"],["rowGapMm","Abstand zwischen Personen"]]){
        const l=document.createElement("label"),range=document.createElement("input"),out=document.createElement("span");range.type="range";range.min="0";range.max="8";range.step=".5";range.value=r.rowLayout[k];range.setAttribute("aria-label",text);
        out.textContent=range.value+" mm";l.append(text,out,range);range.addEventListener("input",()=>{out.textContent=range.value+" mm";update({[k]:Number(range.value)});});layout.append(l);
      }
      layout.append(btn("Standard wiederherstellen",{type:"resetLayout"}));options.append(layout);
    }
    if(key==="referenzen"&&pageLayout.width!=="half")options.append(check("Referenzen nebeneinander",project.cv.data.referencesSideBySide!==false,v=>apply({type:"references",value:v})));
  }
  details.addEventListener("dragover",ev=>{if(ev.dataTransfer?.types.includes("application/x-cv-rubric"))ev.preventDefault();});
  // Drop state is verified against the current list, never trusted from an external drag.
  details.addEventListener("drop",ev=>{
    const source=ev.dataTransfer?.getData("application/x-cv-rubric");if(!source||source===key||!cvRubrics(project).some(r=>r.key===source))return;
    ev.preventDefault();try{saveLocal(editCvRubric(project,source,{type:"reorder",target:key}),"Änderung im Browser gespeichert.");refreshPreview();refreshRubrics(source);}catch(error){announce(error.message);}
  });

  function button(text, action, disabled = false) {
    const control = document.createElement("button");
    control.type = "button";
    control.textContent = text;
    control.disabled = disabled;
    control.dataset.listAction=action.type+":"+(action.direction??0);
    control.addEventListener("click",() => {
      const top=list.closest("[data-editor-form-scroll]")?.scrollTop??0;
      try {
        saveLocal(editCvRubric(project,key,action),"Änderung im Browser gespeichert.");
        refreshPreview();
        draw();
        const index = action.type === "move" ? action.index + action.direction :
          action.type === "add" ? rubric().rows.length - 1 : action.index;
        const row=list.querySelector(`[data-row="${index}"]`)??list.querySelector("[data-row]:last-of-type");
        restoreListAction(list,action,row?.querySelector("input,textarea"),row,top);
      } catch (error) { announce(error.message); }
    });
    return control;
  }
  function draw() {
    const r=rubric();const rows=r.rows;
    list.replaceChildren();
    syncSummary();
    if (!Array.isArray(rows)) {
      list.textContent = "Diese Einträge können hier nicht bearbeitet werden. Sie bleiben erhalten.";
      return;
    }
    rows.forEach((row,index) => {
      const group = document.createElement("fieldset");
      group.dataset.row = index;
      const legend = document.createElement("legend");
      legend.textContent = "Eintrag " + (index + 1);
      group.append(legend);
      for (const [field,caption] of Object.entries(fields ?? {line:"Text"})) {
        const value = fields ? row?.[field] : row;
        if (fields && (!row || typeof row !== "object" || Array.isArray(row))) continue;
        if (value !== undefined && typeof value !== "string") continue;
        const title = document.createElement("label");
        const control = document.createElement(["beschreibung","kontakt","zusatz"].includes(field) ? "textarea" : "input");
        control.id = `cv-${key}-${index}-${field}`;
        const semantic=cvRowFieldId(key,row,index,field,project.cv.data);if(semantic)control.dataset.dossierFieldId=semantic;
        title.htmlFor = control.id;
        title.textContent = caption;
        control.value = value ?? "";
        control.addEventListener("input",() => {
          try {
            saveLocal(updateTypographyValue(editCvRubric(project,key,{type:"edit",index,field,value:control.value}),"cv",control),"Änderung im Browser gespeichert.");
            refreshPreview();
          } catch (error) { announce(error.message); }
        });
        if(key==="erfahrung"&&field==="zeit")control.addEventListener("blur",()=>{
          // Wait for the next control's activation so date sorting cannot swallow its click.
          setTimeout(()=>{if(details.open&&location.hash==="#lebenslauf")sortExperience();},150);
        });
        group.append(title,control);
      }
      const actions = document.createElement("div");
      actions.className = "cv-row-actions";
      const manual=key!=="erfahrung"||!experienceAutoSort;
      if(manual&&rows.length>1)actions.append(button("Nach oben",{type:"move",index,direction:-1},index === 0),
        button("Nach unten",{type:"move",index,direction:1},index === rows.length - 1));
      actions.append(button("Entfernen",{type:"remove",index}));
      actions.classList.toggle("cv-single-row-actions",!manual||rows.length<2);
      const handle=document.createElement("button");handle.type="button";handle.textContent="↕ Ziehen";handle.draggable=true;handle.setAttribute("aria-label",`Eintrag ${index+1} ziehen`);
      handle.addEventListener("dragstart",ev=>{ev.stopPropagation();ev.dataTransfer.setData("application/x-cv-entry",JSON.stringify({key,index}));ev.dataTransfer.effectAllowed="move";});
      touchReorder(handle,"[data-row]",target=>{
        if(target.closest("[data-cv-rubric]")!==details||Number(target.dataset.row)===index)return;
        const to=Number(target.dataset.row),top=list.closest("[data-editor-form-scroll]")?.scrollTop??0;
        if(apply({type:"moveTo",index,target:to})){draw();restoreListAction(list,{type:"moveTo"},null,list.querySelector(`[data-row="${to}"]`),top);}
      });
      group.addEventListener("dragover",ev=>{if(ev.dataTransfer?.types.includes("application/x-cv-entry"))ev.preventDefault();});
      group.addEventListener("drop",ev=>{let payload;try{payload=JSON.parse(ev.dataTransfer?.getData("application/x-cv-entry")||"null");}catch{return;}if(!manual||payload?.key!==key||payload.index===index||!Number.isInteger(payload.index))return;ev.preventDefault();ev.stopPropagation();const top=list.closest("[data-editor-form-scroll]")?.scrollTop??0;
        if(apply({type:"moveTo",index:payload.index,target:index})){draw();restoreListAction(list,{type:"moveTo"},null,list.querySelector(`[data-row="${index}"]`),top);}
      });
      if(manual&&rows.length>1)actions.append(handle);group.append(actions);
      list.append(group);
    });
    const add = button(r.family?"Familienmitglied hinzufügen":"Eintrag hinzufügen",{type:"add"});
    add.dataset.add = "";
    list.append(add);
  }
  drawOptions();draw();
  return details;
}
async function commitRubricDeletion(key){
  await transition(async()=>{
    if(!activeSession||!dossierStore||!project.cv)throw Error("Der Verlauf ist nicht verfügbar. Die Rubrik bleibt erhalten.");
    const next=editCvRubric(project,key,{type:"delete"}),previous=currentFormState("cv"),session=activeSession;
    session.revision=await dossierStore.save(session.id,next,session.revision,{historyReason:"Vor Löschen einer Rubrik",requireHistoryPart:"cv"});
    ++loadRevision;++saveSequence;project=next;setSaveState("saved");await restoreFormAfterReplacement("cv",previous);announce("Rubrik gelöscht. Im Verlauf kannst du sie wiederherstellen.");
  });
}
function renderCvRubrics(){
 const host=document.createElement("div");host.className="cv-rubric-list";
 const refresh=(selected)=>{const scroll=host.closest("[data-editor-form-scroll]"),top=scroll?.scrollTop??0;const opened=new Map([...host.querySelectorAll("[data-cv-rubric]")].map(el=>[el.dataset.cvRubric,el.open]));const settingsOpened=new Map([...host.querySelectorAll("[data-rubric-settings]")].map(el=>[el.dataset.rubricSettings,el.open]));host.replaceChildren();
 for(const r of cvRubrics(project)){const card=renderCvList(r.key,r.title,r.fields,refresh);card.open=opened.get(r.key)??r.key===selected;card.querySelector("[data-rubric-settings]").open=settingsOpened.get(r.key)??r.key===selected;host.append(card);}
 const add=document.createElement("div");add.className="cv-row-actions";for(const [value,label] of [["digitale-kenntnisse","Digitale Kenntnisse hinzufügen"],["eigene-rubrik","Eigene Rubrik hinzufügen"]]){const b=document.createElement("button");b.type="button";b.textContent=label;b.addEventListener("click",()=>{try{const next=editCvRubric(project,"",{type:"create",value});const key="custom:"+next.cv.data.customSections.at(-1).id;saveLocal(next,"Änderung im Browser gespeichert.");refreshPreview();refresh(key);const card=[...host.querySelectorAll("[data-cv-rubric]")].find(n=>n.dataset.cvRubric===key);card?.querySelector("input")?.focus({preventScroll:true});card?.scrollIntoView({block:"nearest"});}catch(error){announce(error.message);}});add.append(b);}host.append(add);if(scroll)scroll.scrollTop=top;
 };refresh();return host;
}
const PHOTO_TYPES = "image/jpeg,image/png,image/webp";
async function readLocalPhoto(file) {
  if (!PHOTO_TYPES.split(",").includes(file.type) || !file.size || file.size > 20 * 1024 * 1024)
    throw new Error("Wähle ein JPG-, PNG- oder WebP-Foto bis 20 MB.");
  // Decode a local object URL, not an external URL. Canvas strips metadata.
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    try { await img.decode(); }
    catch { throw new Error("Dieses Foto konnte nicht gelesen werden."); }
    const longest = Math.max(img.naturalWidth,img.naturalHeight);
    if (!longest || img.naturalWidth * img.naturalHeight > 65_000_000)
      throw new Error("Dieses Foto ist zu gross. Wähle eine kleinere Bilddatei.");
    const scale = Math.min(1,1200 / longest);
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1,Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1,Math.round(img.naturalHeight * scale));
    const ctx = canvas.getContext("2d",{alpha:false});
    ctx.fillStyle = "#fff";
    ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.drawImage(img,0,0,canvas.width,canvas.height);
    return canvas.toDataURL("image/jpeg",.88);
  } finally { URL.revokeObjectURL(url); }
}
function renderPhotoPicker(part) {
  const group = document.createElement("div");group.dataset.photoPicker=part;
  const label = document.createElement("label");
  const picker = document.createElement("input");
  picker.type = "file";
  picker.id = part + "-photo";
  picker.accept = PHOTO_TYPES;
  label.htmlFor = picker.id;
  label.textContent = "Bewerbungsfoto";
  const note = document.createElement("small");
  note.id = part + "-photo-note";
  note.textContent = "JPG, PNG oder WebP. Das Bild bleibt in deinem Browser.";
  picker.setAttribute("aria-describedby",note.id);
  const remove = document.createElement("button");
  remove.type = "button";
  remove.textContent = "Foto entfernen";
  const target = () => part === "cv" ? project?.cv?.data?.person : project?.cover?.data;
  const update = () => {remove.disabled = !target()?.foto;group.syncPhotoStyle?.();};
  function changePhoto(foto) {
    const data = project[part].data;
    const next = part === "cv" ? {...data,person:{...data.person,foto}} : {...data,foto};
    let changed={...project[part],data:next};
    if(part==="cover"&&foto){
      const active=project.cover.template,layout=project.cover.layout??{},current=layout[active]??{};
      changed={...changed,layout:{...layout,[active]:{...current,foto:{...current.foto,hidden:false}}}};
    }
    saveLocal({...project,[part]:changed},
      foto ? "Foto im Browser gespeichert." : "Foto entfernt.");
    update();
    refreshPreview();
  }
  let photoRevision = 0;
  picker.addEventListener("change",async () => {
    const file = picker.files?.[0];
    if (!file) return;
    const revision = ++photoRevision;
    const currentDossier = loadRevision;
    const isCurrent = () => revision === photoRevision && currentDossier === loadRevision && group.isConnected;
    picker.value = "";
    remove.disabled = false; // Also allows cancelling a decode in progress.
    const pending=(async()=>{
      try {
        const foto = await readLocalPhoto(file);
        if (isCurrent()) changePhoto(foto);
      } catch(error) {
        if (isCurrent()) { update(); announce(error.message + " Das bisherige Foto bleibt erhalten."); }
      }
    })();
    pendingPhotoReads.add(pending);
    try{await pending;}finally{pendingPhotoReads.delete(pending);}
  });
  remove.addEventListener("click",() => {
    ++photoRevision;
    if (target()?.foto) changePhoto(null);
    else update();
  });
  update();
  group.append(label,picker,note,document.createElement("br"),remove);
  if(hasNativePackage)originalRenderer().then(module=>{if(group.isConnected)drawPhotoStyle(group,part,module);}).catch(()=>{});
  return group;
}
function renderLetterImages(){
  const group=document.createElement("div");group.id="letter-image-tools";
  const pending=document.createElement("p");pending.textContent="Bildwerkzeuge werden geladen …";group.append(pending);
  originalRenderer().then(module=>{
    if(!group.isConnected)return;
    const localReads=new Map();
    const add=document.createElement("button"),addPicker=document.createElement("input"),list=document.createElement("div"),note=document.createElement("small");
    add.type="button";add.id="letter-image-add";add.textContent="Bild hinzufügen";addPicker.type="file";addPicker.id="letter-image-file";addPicker.accept=PHOTO_TYPES;addPicker.hidden=true;
    add.addEventListener("click",()=>addPicker.click());note.textContent="JPG, PNG oder WebP. Bilder bleiben in deinem Browser.";
    const apply=(action,reason)=>{
      try{const next=module.editStandaloneLetterImage(project,action);if(next===project)return;saveLocal(next,"Bilder im Browser gespeichert.",{historyReason:reason});refreshPreview();draw();}
      catch(error){announce(error.message);}
    };
    function upload(picker,id=null){
      picker.addEventListener("change",async()=>{
        const file=picker.files?.[0];picker.value="";if(!file)return;
        const revision=loadRevision,key=id??"new",token=Symbol();localReads.set(key,token);
        const valid=()=>loadRevision===revision&&group.isConnected&&localReads.get(key)===token;
        const task=(async()=>{try{const src=await readLocalPhoto(file);if(valid())apply(id?{type:"replace",id,src}:{type:"add",id:"letter-image-"+newDossierId(),src},"Vor Bildänderung");}
          catch(error){if(valid())announce(error.message+" Die bisherigen Bilder bleiben erhalten.");}})();
        pendingPhotoReads.add(task);try{await task;}finally{pendingPhotoReads.delete(task);}
      });
    }
    upload(addPicker);
    function draw(){
      const scroller=group.closest("[data-editor-form-scroll]"),top=scroller?.scrollTop??0,active=document.activeElement?.id;
      list.replaceChildren();const model=module.standaloneLetterImageSettings(project);if(!model)return;
      if(!model.images.length){const empty=document.createElement("small");empty.textContent="Noch keine Bilder im Brief.";list.append(empty);}
      model.images.forEach((entry,index)=>{
        const id=entry.id,box=entry.box,card=document.createElement("div");card.className="letter-image-card";card.dataset.letterImageCard=id;
        const title=document.createElement("strong"),thumb=document.createElement("img"),actions=document.createElement("div");title.textContent="Bild "+(index+1);thumb.src=entry.src;thumb.alt="Vorschau Bild "+(index+1);thumb.draggable=false;actions.className="letter-image-actions";
        const replace=document.createElement("button"),remove=document.createElement("button"),picker=document.createElement("input");replace.type=remove.type="button";replace.id="letter-image-replace-"+index;remove.id="letter-image-remove-"+index;replace.textContent="Ersetzen";remove.textContent="Entfernen";picker.type="file";picker.accept=PHOTO_TYPES;picker.hidden=true;
        replace.addEventListener("click",()=>picker.click());remove.addEventListener("click",()=>{localReads.delete(id);apply({type:"remove",id},"Vor dem Entfernen des Bilds");});upload(picker,id);actions.append(replace,remove,picker);
        const placement=document.createElement("div");placement.className="photo-style-options";
        const patch=p=>apply({type:"geometry",id,patch:p},"Vor Bildgestaltung");
        for(const [value,label] of [["left","Links"],["right","Rechts"],["free","Frei"]]){
          const button=document.createElement("button");button.type="button";button.id="letter-image-"+index+"-"+value;button.textContent=label;button.setAttribute("aria-pressed",String(box.placement===value));button.addEventListener("click",()=>patch({placement:value}));placement.append(button);
        }
        const fields=document.createElement("div");fields.className="photo-position-grid";
        for(const [name,label,min,max] of [["widthMm","Breite",model.min,Math.min(model.max,model.width-12)],["topMm","Abstand oben",0,model.maxTop],["gapMm","Textabstand",0,12],["xMm","Von links",0,model.width-box.widthMm]]){
          if(name==="xMm"&&box.placement!=="free"||name==="gapMm"&&box.placement==="free")continue;
          const lab=document.createElement("label"),cap=document.createElement("span"),f=document.createElement("input");lab.className="margin-control-field";cap.textContent=label+" (mm)";f.type="number";f.min=min;f.max=Math.max(min,max);f.step=.5;f.value=box[name];f.id="letter-image-"+index+"-"+name;f.setAttribute("aria-label",label+" in Millimetern");lab.append(cap,f);fields.append(lab);
          f.addEventListener("change",()=>{const value=Number(f.value);if(f.value.trim()&&Number.isFinite(value))patch({[name]:value});else f.value=box[name];});
          f.addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();f.blur();}if(e.key==="Escape"){e.preventDefault();f.value=box[name];f.blur();}});
        }
        card.append(title,thumb,actions,placement,fields);list.append(card);
      });
      if(scroller)scroller.scrollTop=top;
      if(active?.startsWith("letter-image-"))document.getElementById(active)?.focus({preventScroll:true});
    }
    group.replaceChildren(add,addPicker,note,list);group.syncLetterImageTools=draw;draw();
  }).catch(()=>{pending.textContent="Bildwerkzeuge konnten nicht geladen werden.";});
  return group;
}
function drawPhotoStyle(group,part,module){
  const root=document.createElement("div");root.className="photo-style-controls";root.id=part+"-photo-style";group.append(root);
  const current=()=>module.standalonePhotoSettings(project,part);
  const save=(next,reason)=>{if(next===project)return;saveLocal(next,"Fotogestaltung im Browser gespeichert.",reason?{historyReason:reason}:{});sync();refreshPreview();};
  const patch=(value,reason)=>save(module.patchStandalonePhotoStyle(project,part,value),reason);
  const row=label=>{const box=document.createElement("div"),title=document.createElement("span");box.className="photo-style-row";title.className="photo-style-label";title.textContent=label;box.append(title);root.append(box);return {box,title}};
  const photoPreview=document.createElement("div"),frame=document.createElement("div"),img=document.createElement("img"),previewLabel=document.createElement("small");photoPreview.className="photo-style-preview";frame.className="photo-style-frame";img.alt="Fotoausschnitt";frame.append(img);previewLabel.textContent="Vorschau des Fotoausschnitts";photoPreview.append(frame,previewLabel);root.append(photoPreview);
  const shape=row("Form"),buttons=document.createElement("div"),shapeButtons={};buttons.className="photo-style-options";shape.box.append(buttons);
  for(const {id,label} of current()?.shapes??[]){const b=document.createElement("button");b.type="button";b.textContent=label;b.id=part+"-photo-shape-"+id;b.addEventListener("click",()=>patch({shape:id},"Vor Fotoformänderung"));buttons.append(b);shapeButtons[id]=b;}
  const border=row("Rahmen"),borderRow=document.createElement("div");borderRow.className="photo-style-options";border.box.append(borderRow);
  const toggle=(id,text,fn)=>{const b=document.createElement("button");b.type="button";b.id=part+"-photo-frame-"+id;b.textContent=text;b.addEventListener("click",fn);borderRow.append(b);return b};
  const none=toggle("off","Ohne",()=>patch({borderWidth:0},"Vor Rahmenänderung")),on=toggle("on","Mit",()=>{if(!current().style.borderWidth)patch({borderWidth:.3},"Vor Rahmenänderung")});
  const width=document.createElement("input");width.type="range";width.id=part+"-photo-frame-width";width.min=.1;width.max=2;width.step=.1;width.setAttribute("aria-label","Rahmenstärke");width.addEventListener("input",()=>patch({borderWidth:Number(width.value)}));border.box.append(width);
  const colorRow=document.createElement("div"),colorLabel=document.createElement("label"),color=document.createElement("input"),colorReset=document.createElement("button");colorRow.className="photo-style-color";colorLabel.textContent="Rahmenfarbe";colorLabel.htmlFor=part+"-photo-frame-color";color.id=colorLabel.htmlFor;color.type="color";colorReset.type="button";colorReset.textContent="Wie Vorlage";colorReset.id=part+"-photo-frame-color-reset";color.addEventListener("input",()=>save(module.patchStandalonePhotoFrameColor(project,part,color.value)));colorReset.addEventListener("click",()=>save(module.patchStandalonePhotoFrameColor(project,part,null),"Vor Rahmenfarben-Reset"));colorRow.append(colorLabel,color,colorReset);border.box.append(colorRow);
  const crop=row("Foto zuschneiden"),zoom=document.createElement("input"),cropReset=document.createElement("button");zoom.type="range";zoom.min=1;zoom.max=3;zoom.step=.05;zoom.id=part+"-photo-zoom";zoom.setAttribute("aria-label","Foto vergrössern");zoom.addEventListener("input",()=>patch({zoom:Number(zoom.value)}));
  cropReset.type="button";cropReset.id=part+"-photo-crop-reset";cropReset.textContent="Ausschnitt zurücksetzen";cropReset.addEventListener("click",()=>patch({zoom:1,x:50,y:50},"Vor Ausschnitt-Reset"));crop.box.append(zoom);
  const axes={};
  for(const [key,label,lo,hi] of [["x","Links / rechts","← Links","Rechts →"],["y","Oben / unten","↑ Oben","Unten ↓"]]){
    const box=document.createElement("div"),caption=document.createElement("span"),line=document.createElement("div"),r=document.createElement("input");
    caption.className="photo-style-label";line.className="photo-style-axis";r.id=part+"-photo-crop-"+key;r.type="range";r.min=0;r.max=100;r.step=1;r.setAttribute("aria-label","Ausschnitt "+label);r.addEventListener("input",()=>patch({[key]:Number(r.value)}));
    for(const [dir,title] of [[-5,lo],[5,hi]]){const button=document.createElement("button");button.type="button";button.id=part+"-photo-crop-"+key+(dir<0?"-minus":"-plus");button.textContent=title;button.addEventListener("click",()=>patch({[key]:current().style[key]+dir}));if(dir>0)line.append(r);line.append(button)}
    box.append(caption,line);crop.box.append(box);axes[key]={box,caption,r,label};
  }
  crop.box.append(cropReset);
  const reset=document.createElement("button");reset.type="button";reset.id=part+"-photo-style-reset";reset.className="design-reset";reset.textContent="Fotogestaltung zurücksetzen";reset.addEventListener("click",()=>save(module.resetStandalonePhotoStyle(project,part),"Vor Fotogestaltung-Reset"));root.append(reset);
  let syncPlacement=()=>{};
  if(part==="cv"){
    const place=row("Fotoposition");
    const control=(id,text,action,host=place.box)=>{const b=document.createElement("button");b.type="button";b.id="cv-photo-position-"+id;b.textContent=text;b.addEventListener("click",action);host.append(b);return b};
    const getPhysical=()=>{
      const frame=preview.querySelector('[data-document="cv"] .cv-authored-photo'),sheet=frame?.closest('[data-document="cv"]');
      if(!sheet||!frame)return null;
      const b=sheet.getBoundingClientRect(),r=frame.getBoundingClientRect(),k=210/b.width;
      return b.width>0?{x:(r.x-b.x)*k,y:(r.y-b.y)*k,width:r.width*k,page:Number(sheet.dataset.cvPage??1)}:null;
    };
    const change=(patch,reason)=>{const v=module.standaloneCvPhotoPlacementSettings(project),physical=getPhysical();if(!v||!physical)return;save(module.patchStandaloneCvPhotoPlacement(project,{mode:"frei",...physical,...patch}),reason);};
    const options=document.createElement("div");options.className="photo-position-grid";place.box.append(options);const fields={};
    for(const [key,label] of [["x","Von links"],["y","Von oben"],["width","Breite"]]){
      const lab=document.createElement("label"),cap=document.createElement("span"),input=document.createElement("input");lab.className="margin-control-field";cap.textContent=label+" (mm)";input.type="number";input.step=.5;input.id="cv-photo-position-"+key;input.setAttribute("aria-label",label+" in Millimetern");
      lab.append(cap,input);options.append(lab);fields[key]=input;
      const commit=()=>{const n=Number(input.value);const physical=getPhysical();if(input.value.trim()&&Number.isFinite(n)&&physical&&Math.abs(n-physical[key])>.25)change({[key]:n},"Vor Fotoposition");syncPlacement(true);};
      input.addEventListener("blur",commit);input.addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();input.blur();}if(e.key==="Escape"){e.preventDefault();syncPlacement(true);input.blur();}});
    }
    const hint=document.createElement("small");hint.className="muted";hint.textContent="Klicke das Foto im Seitenbild an. Ziehe es oder ändere die Grösse am Eckgriff. Pfeiltasten bewegen es; Shift = 0,5 mm.";place.box.append(hint);
    const resetPos=control("reset","Position zurücksetzen",()=>save(module.patchStandaloneCvPhotoPlacement(module.resetStandaloneCvPhotoPlacement(project),{mode:"auto"}),"Vor Fotopositions-Reset"),place.box);
    resetPos.className="design-reset";
    syncPlacement=(force=false)=>{
      const v=module.standaloneCvPhotoPlacementSettings(project);if(!v)return;
      const physical=getPhysical();options.hidden=!physical;hint.hidden=!physical;
      if(!physical)return;
      for(const [key,input] of Object.entries(fields)){
        input.min=key==="width"?v.min:Math.ceil(v.border*2)/2;
        input.max=key==="width"?v.max:key==="x"?Math.floor((210-physical.width-v.border)*2)/2:Math.floor((297-physical.width*v.ratio-v.border)*2)/2;
        if(force||document.activeElement!==input)input.value=Math.round(physical[key]*2)/2;
      }
    };
  }
  const sync=()=>{
    const v=current();if(!v){root.hidden=true;return}root.hidden=false;const s=v.style;
    for(const [id,b] of Object.entries(shapeButtons))b.setAttribute("aria-pressed",String(id===s.shape));
    none.setAttribute("aria-pressed",String(!s.borderWidth));on.setAttribute("aria-pressed",String(!!s.borderWidth));width.hidden=colorRow.hidden=!s.borderWidth;
    width.value=s.borderWidth;border.title.textContent=s.borderWidth?"Rahmen · "+Math.round(s.borderWidth*10)/10+" mm":"Rahmen";color.value=/^#[0-9a-f]{6}$/i.test(v.color)?v.color:"#000000";colorReset.disabled=!v.explicitColor;
    photoPreview.hidden=crop.box.hidden=!v.src;if(v.src&&img.getAttribute("src")!==v.src)img.src=v.src;
    frame.style.width=s.shape==="rect"?"80px":"64px";frame.style.height=(s.shape==="rect"?80:64)*v.ratio+"px";frame.style.borderRadius=s.shape==="circle"?"50%":"4px";frame.style.boxShadow=s.borderWidth?"0 0 0 "+Math.max(1,s.borderWidth*2)+"px "+v.color:"none";
    Object.assign(img.style,v.crop);zoom.value=s.zoom;crop.title.textContent="Foto zuschneiden · "+Math.round(s.zoom*100)+" %";cropReset.disabled=s.zoom===1&&s.x===50&&s.y===50;
    for(const [key,a] of Object.entries(axes)){a.box.hidden=s.zoom<=1;a.caption.textContent="Ausschnitt "+a.label+" · "+Math.round(s[key])+" %";a.r.value=s[key];}
    reset.disabled=!v.custom;syncPlacement();
  };
  group.syncPhotoStyle=sync;sync();
}
function changeCoverDetails(action) {
  try {
    saveLocal(editCoverDetails(project,action),"Änderung im Browser gespeichert.");
    refreshPreview();
    return true;
  } catch (error) { announce(error.message); return false; }
}
function coverVisibility(key, checked) {
  const label = document.createElement("label");
  label.className = "cover-visibility";
  const control = document.createElement("input");
  control.type = "checkbox";
  control.id = "cover-" + key;
  control.checked = checked;
  control.addEventListener("change",()=>{
    if (!changeCoverDetails({type:"visibility",key,value:control.checked})) control.checked = !control.checked;
  });
  label.append(control,"Auf Titelblatt anzeigen");
  return label;
}
function renderCoverAttachments(part="cover") {
  const letter=part==="letter";
  const rows=()=>letter?letterAttachments(project):coverAttachments(project);
  const change=(action,el)=>{
    if(!letter)return changeCoverDetails(action);
    try{const next=editLetterAttachments(project,action);saveLocal(el?updateTypographyValue(next,"letter",el):next,"Änderung im Browser gespeichert.");refreshPreview();return true;}
    catch(error){announce(error.message);return false;}
  };
  const list = document.createElement("div");
  list.id = part+"-attachments";
  function button(caption, action, disabled = false) {
    const control = document.createElement("button");
    control.type = "button";
    const icon = document.createElementNS("http://www.w3.org/2000/svg","svg");
    icon.setAttribute("viewBox","0 0 24 24");
    icon.setAttribute("aria-hidden","true");
    const path = document.createElementNS(icon.namespaceURI,"path");
    path.setAttribute("d",action.type==="add" ? "M12 5v14M5 12h14"
      : action.type==="remove" ? "M4 7h16m-2 0-1 13H7L6 7m3 0V4h6v3m-5 4v5m4-5v5"
      : action.direction===-1 ? "m6 15 6-6 6 6" : "m6 9 6 6 6-6");
    icon.append(path);
    control.append(icon);
    if (action.type==="add") control.append(caption);
    else {
      control.title=caption;
      control.setAttribute("aria-label",`Beilage ${action.index+1}: ${caption}`);
    }
    control.disabled = disabled;
    control.dataset.listAction=action.type+":"+(action.direction??0);
    control.addEventListener("click",()=>{
      const top=list.closest("[data-editor-form-scroll]")?.scrollTop??0;
      if (!change(action)) return;
      draw();
      const index = action.type === "add" ? rows().length-1
        : action.index + (action.direction ?? 0);
      const field=list.querySelector("#"+part+"-beilage-" + index);
      const row=field?.closest(".cover-attachment-row")??list.querySelector(".cover-attachment-row:last-of-type");
      restoreListAction(list,action,field,row,top);
    });
    return control;
  }
  function draw() {
    const values = rows();
    list.replaceChildren();
    if (values.some(row=>typeof row !== "string")) {
      list.textContent = "Importierte Beilagen bleiben unverändert.";
      return;
    }
    if(letter){
      const styles=document.createElement("fieldset");styles.className="letter-attachment-styles";
      const legend=document.createElement("legend");legend.textContent="Aufzählung";styles.append(legend);
      const style=attachmentListStyle(values);
      for(const [value,caption] of [["none","Ohne"],["bullet","•"],["dash","–"],["number","1."]]){
        const b=document.createElement("button");b.type="button";b.textContent=caption;b.dataset.attachmentStyle=value;b.setAttribute("aria-pressed",String(value===style));
        b.addEventListener("click",()=>{if(change({type:"style",value})){draw();list.querySelector('[data-attachment-style="'+value+'"]')?.focus({preventScroll:true});}});
        styles.append(b);
      }
      list.append(styles);
    }
    if (!values.length) {
      const empty=document.createElement("small");
      empty.textContent = "Keine Beilagen eingetragen.";
      list.append(empty);
    }
    const ids=letter?letterAttachmentIds(values.length,project.letter.data.attachmentIds):[];
    values.forEach((value,index)=>{
      const group = document.createElement("div");
      group.className="cover-attachment-row";
      const label = document.createElement("label");
      const field = document.createElement("input");
      field.id = part+"-beilage-" + index;
      field.value = letter?attachmentDisplay(value):value;
      if(letter)field.dataset.dossierFieldId="letter.attachment:"+ids[index];
      label.htmlFor = field.id;
      label.textContent = "Beilage " + (index+1);
      field.addEventListener("input",()=>change({type:"edit",index,value:field.value},field));
      const actions = document.createElement("div");
      actions.className = "cover-attachment-actions";
      actions.append(button("Nach oben",{type:"move",index,direction:-1},index===0),
        button("Nach unten",{type:"move",index,direction:1},index===values.length-1),
        button("Entfernen",{type:"remove",index}));
      label.append(field);
      group.append(label,actions);
      list.append(group);
    });
    const add = button("Beilage hinzufügen",{type:"add"});
    add.dataset.add = "";
    list.append(add);
  }
  draw();
  return list;
}
function refreshCoverTransfer() {
  const card=document.querySelector("#cover-transfer-card");
  if (!card) return;
  const {personalSource,applicationSource}=coverTransferSource(project);
  card.hidden=!personalSource && !applicationSource;
  card.querySelector("[data-personal-source]").textContent="Persönliche Angaben: " + (personalSource ?? "noch nicht verfügbar");
  card.querySelector("[data-application-source]").textContent="Betrieb und Bewerbung: " + (applicationSource ?? "noch nicht verfügbar");
}
function renderCoverTransfer() {
  const card=document.createElement("div");
  card.id="cover-transfer-card";
  // Constant static controls only; imported values go through textContent.
  card.innerHTML='<div class="cover-transfer-title"><strong>Vom Dossier übernehmen</strong><button type="button" id="cover-transfer">Alles übernehmen</button></div><div data-personal-source></div><div data-application-source></div><div role="status" data-transfer-note hidden></div>';
  card.querySelector("button").addEventListener("click",()=>{
    const {personalSource,applicationSource}=coverTransferSource(project);
    if (!personalSource && !applicationSource) return;
    const details=[...documents.querySelector('[data-editor-part="cover"]').querySelectorAll("details")].map(el=>el.open);
    const scroll=document.querySelector("[data-editor-form-scroll]");
    const top=scroll?.scrollTop ?? 0;
    saveLocal(transferToCover(project),"Änderung im Browser gespeichert.");
    render();
    documents.querySelector('[data-editor-part="cover"]').querySelectorAll("details").forEach((el,i)=>{el.open=details[i]});
    if (scroll) scroll.scrollTop=top;
    const note=document.querySelector("[data-transfer-note]");
    note.textContent="Aus dem Dossier übernommen: "+[personalSource&&"persönliche Angaben aus "+personalSource,applicationSource&&"Betrieb/Bewerbung aus "+applicationSource].filter(Boolean).join("; ")+".";

    note.hidden=false;
    document.querySelector("#cover-transfer").focus({preventScroll:true});
  });
  return card;
}
function renderCvTransfer() {
  const box=document.createElement("details");box.className="editor-form-card";box.dataset.editorSection="";
  const summary=document.createElement("summary");summary.textContent="Vom Dossier übernehmen";box.append(summary);
  const host=document.createElement("div");host.dataset.editorSectionBody="";host.textContent="Titelblatt wird geprüft …";box.append(host);
  const draw=()=>originalRenderer().then(module=>{
    if(!box.isConnected)return;
    const source=module.standaloneCvTransferSource(project);if(!source){host.textContent="Kein Titelblatt zum Übernehmen verfügbar.";return;}
    host.replaceChildren();
    const description=document.createElement("p");description.textContent="Übernimm Angaben und Gestaltung vom Titelblatt. Schulbildung, Praktika, eigene Rubriken und weitere Lebenslaufinhalte bleiben erhalten.";host.append(description);
    const list=document.createElement("div");list.className="cv-transfer-options";
    const labels={template:"Vorlage und Hintergrund",colors:"Farben",typography:"Schrift und Grösse",photo:"Foto und Ausschnitt",person:"Persönliche Angaben"};
    const detail={template:source.templateLabel,colors:Object.keys(source.draft.colors).length+" Vorlagenfarben",typography:(source.draft.font??"Vorgabe der Vorlage")+" · "+Math.round(source.draft.fontScale*100)+" %",photo:source.available.photo?"Foto vorhanden":"Kein Foto vorhanden",person:[source.source.vorname,source.source.nachname,source.source.adresse,source.source.plzOrt].filter(Boolean).join(" · ")||"Keine Angaben"};
    for(const k of Object.keys(labels)){
      const row=document.createElement("label"),check=document.createElement("input"),text=document.createElement("span"),strong=document.createElement("strong"),hint=document.createElement("small");
      check.type="checkbox";check.value=k;check.checked=source.available[k];check.disabled=!source.available[k];strong.textContent=labels[k];hint.textContent=detail[k];text.append(strong,hint);row.append(check,text);list.append(row);
    }
    const actions=document.createElement("div");actions.className="cv-row-actions";
    const all=document.createElement("button");all.type="button";all.textContent="Alles übernehmen";
    const selected=document.createElement("button");selected.type="button";selected.textContent="Auswahl übernehmen";actions.append(all,selected);host.append(list,actions);
    const confirm=document.createElement("div");confirm.className="cv-rubric-delete";confirm.hidden=true;
    const question=document.createElement("p"),yes=document.createElement("button"),cancel=document.createElement("button");
    yes.type=cancel.type="button";yes.textContent="Übernehmen";cancel.textContent="Abbrechen";confirm.append(question,yes,cancel);host.append(confirm);
    let keys=[];const choose=selection=>{keys=selection;if(!keys.length){announce("Nichts ausgewählt.");return;}question.textContent="Diese Bereiche aus dem Titelblatt übernehmen? "+keys.map(k=>labels[k]).join(", ")+". Bestehende Angaben in diesen Bereichen können ersetzt werden. Den bisherigen Stand findest du im Verlauf.";confirm.hidden=false;cancel.focus({preventScroll:true});};
    all.addEventListener("click",()=>choose(Object.keys(labels).filter(k=>source.available[k])));
    selected.addEventListener("click",()=>choose([...list.querySelectorAll("input:checked:not(:disabled)")].map(c=>c.value)));
    cancel.addEventListener("click",()=>{confirm.hidden=true;keys=[];selected.focus({preventScroll:true});});
    yes.addEventListener("click",async()=>{
      yes.disabled=true;await transition(async()=>{
        if(!dossierStore||!activeSession||!project.cv)throw Error("Der Verlauf ist nicht verfügbar. Der Lebenslauf bleibt erhalten.");
        const next=module.transferStandaloneCv(project,keys);const previous=currentFormState("cv"),session=activeSession;
        session.revision=await dossierStore.save(session.id,next,session.revision,{historyReason:"Vor Titelblatt-Übernahme",requireHistoryPart:"cv"});
        ++loadRevision;++saveSequence;project=next;setSaveState("saved");await restoreFormAfterReplacement("cv",previous);announce("Angaben vom Titelblatt übernommen.");
      });yes.disabled=false;confirm.hidden=true;
    });
  }).catch(()=>{host.textContent="Übernahme konnte nicht vorbereitet werden.";});
  box.addEventListener("toggle",()=>{if(box.open)draw();});
  draw();return box;
}
let refreshLetterTransfer=()=>{};
function renderLetterTransfer() {
  const box=document.createElement("details");box.className="editor-form-card";box.dataset.editorSection="";box.id="letter-transfer-card";
  box.hidden=true;box.open=true;
  const summary=document.createElement("summary");summary.textContent="Vom Dossier übernehmen";box.append(summary);
  const host=document.createElement("div");host.dataset.editorSectionBody="";box.append(host);
  let fingerprint="";
  const draw=()=>originalRenderer().then(module=>{
    if(!box.isConnected||!project?.letter)return;
    const source=module.standaloneLetterTransferSource(project);
    const nextFingerprint=JSON.stringify(source);
    if(fingerprint===nextFingerprint)return;
    fingerprint=nextFingerprint;
    const labels={personal:"Persönliche Angaben",application:"Betrieb und Bewerbung",design:"Design"};
    const available={personal:source.hasPersonal,application:source.hasApplication,design:source.hasDesign};
    box.hidden=!Object.values(available).some(Boolean);if(box.hidden)return;
    host.replaceChildren();
    const description=document.createElement("p");description.textContent="Persönliche Angaben vom Titelblatt, sonst vom Lebenslauf. Betrieb und Bewerbung vom Titelblatt. Dein Brieftext bleibt erhalten.";host.append(description);
    const list=document.createElement("div");list.className="cv-transfer-options";
    const details={personal:source.personalSource,application:source.applicationSource,design:source.designSource};
    for(const key of Object.keys(labels)){
      const row=document.createElement("label"),check=document.createElement("input"),text=document.createElement("span"),strong=document.createElement("strong"),hint=document.createElement("small");
      check.type="checkbox";check.value=key;check.checked=available[key];check.disabled=!available[key];strong.textContent=labels[key];hint.textContent=details[key]??"Noch nicht verfügbar";text.append(strong,hint);row.append(check,text);list.append(row);
    }
    const actions=document.createElement("div");actions.className="cv-row-actions";
    const all=document.createElement("button"),selected=document.createElement("button");all.type=selected.type="button";all.textContent="Alles übernehmen";selected.textContent="Auswahl übernehmen";actions.append(all,selected);host.append(list,actions);
    const confirmation=document.createElement("div");confirmation.className="cv-rubric-delete";confirmation.hidden=true;
    const question=document.createElement("p"),yes=document.createElement("button"),cancel=document.createElement("button");
    yes.type=cancel.type="button";yes.textContent="Übernehmen";cancel.textContent="Abbrechen";confirmation.append(question,yes,cancel);host.append(confirmation);
    let keys=[];
    const choose=selection=>{keys=selection;if(!keys.length){announce("Nichts ausgewählt.");return;}question.textContent="Übernehmen: "+keys.map(k=>labels[k]).join(", ")+". Bestehende Angaben in diesen Bereichen können ersetzt werden. Dein Brieftext bleibt erhalten; der bisherige Stand steht im Verlauf.";confirmation.hidden=false;cancel.focus({preventScroll:true});};
    all.addEventListener("click",()=>choose(Object.keys(labels).filter(k=>available[k])));
    selected.addEventListener("click",()=>choose([...list.querySelectorAll("input:checked:not(:disabled)")].map(c=>c.value)));
    cancel.addEventListener("click",()=>{confirmation.hidden=true;selected.focus({preventScroll:true});});
    yes.addEventListener("click",async()=>{
      yes.disabled=true;await transition(async()=>{
        if(!dossierStore||!activeSession||!project.letter)throw Error("Der Verlauf ist nicht verfügbar. Das Motivationsschreiben bleibt erhalten.");
        const previous=currentFormState("letter"),session=activeSession;
        const next=module.transferStandaloneLetter(project,keys);
        session.revision=await dossierStore.save(session.id,next,session.revision,{historyReason:"Vor Dossier-Übernahme",requireHistoryPart:"letter"});
        ++loadRevision;++saveSequence;project=next;setSaveState("saved");await restoreFormAfterReplacement("letter",previous);
        announce("Angaben aus dem Dossier übernommen. Dein Brieftext bleibt erhalten.");
      });
      yes.disabled=false;confirmation.hidden=true;
    });
  }).catch(()=>{if(box.isConnected){box.hidden=false;host.textContent="Übernahme konnte nicht vorbereitet werden.";}});
  refreshLetterTransfer=draw;box.addEventListener("toggle",()=>{if(box.open)draw();});draw();return box;
}
function wrapDesignEditor(section,heading,part,draw) {
  const template=part==="cover"?project.cover.template:project[part].design?.template;
  if (!hasNativePackage || !templateSupported(part,template)) return;
  const bar=document.createElement("div");
  bar.dataset.editorAreaTabs="";
  bar.setAttribute("role","tablist");
  bar.setAttribute("aria-label","Editorbereich");
  const panels={};
  const tabs={};
  for (const [key,label] of [["fill","Ausfüllen"],["design","Gestalten"]]) {
    const tab=document.createElement("button");
    tab.type="button";
    tab.id=part+"-tab-"+key;
    tab.dataset.editorAreaTab=key;
    tab.setAttribute("role","tab");
    tab.setAttribute("aria-controls",part+"-panel-"+key);
    tab.textContent=label;
    tab.addEventListener("click",()=>choose(key));
    tab.addEventListener("keydown",event=>{
      const next=event.key==="Home" ? "fill" : event.key==="End" ? "design"
        : ["ArrowLeft","ArrowRight"].includes(event.key) ? (key==="fill"?"design":"fill") : null;
      if (!next) return;
      event.preventDefault();
      choose(next);
      tabs[next].focus({preventScroll:true});
    });
    const panel=document.createElement("div");
    panel.id=part+"-panel-"+key;
    panel.dataset.editorAreaPanel=key;
    panel.setAttribute("role","tabpanel");
    panel.setAttribute("aria-labelledby",tab.id);
    panel.tabIndex=0;
    panels[key]=panel;
    tabs[key]=tab;
    bar.append(tab);
  }
  panels.fill.append(...[...section.children].filter(el=>el!==heading));
  section.append(bar,panels.fill,panels.design);
  let activeKey;
  const positions={fill:0,design:0};
  function choose(key) {
    if(activeKey===key)return;
    const scroll=section.closest("[data-editor-form-scroll]");
    if(activeKey && scroll)positions[activeKey]=scroll.scrollTop;
    activeKey=key;
    for (const name of Object.keys(tabs)) {
      const selected=key===name;
      tabs[name].setAttribute("aria-selected",String(selected));
      tabs[name].tabIndex=selected?0:-1;
      panels[name].hidden=!selected;
    }
    if (key==="design") {
      panels.design.dataset.restoreScrollTop=String(positions.design);
      draw(panels.design);
    } else {if(part==="letter")refreshLetterTypeControls();if(scroll)scroll.scrollTop=positions.fill;}
  }
  choose("fill");
}

function designCard(panel,title,key) {
  const box=document.createElement("details");
  box.className="editor-form-card";
  box.open=true;
  const summary=document.createElement("summary");
  const caption=document.createElement("span"),hint=document.createElement("small");
  caption.className="cover-form-caption";caption.textContent=title;hint.className="cover-form-hint";hint.hidden=true;
  summary.append(caption,hint);
  const body=document.createElement("div");
  body.id=key;body.setHint=value=>{hint.hidden=!value;hint.textContent=value??"";};
  box.append(summary,body);
  panel.append(box);
  return body;
}

function drawTemplateChoices(panel,part,templates,active,choose) {
  const choices=designCard(panel,"Vorlage",part+"-template-options");
  choices.setHint(templates.find(t=>t.id===active)?.name??active);
  const grid=document.createElement("div");
  grid.dataset.coverTemplateGrid="";
  choices.append(grid);
  const keepFocus=panel.dataset.restoreTemplateFocus==="true";
  delete panel.dataset.restoreTemplateFocus;
  for (const {id,name,description,swatch} of templates) {
    if (!templateSupported(part,id)) continue;
    const button=document.createElement("button");
    button.type="button";
    button.dataset.templateChoice=id;
    const sample=document.createElement("span");sample.className="template-color-preview";sample.setAttribute("aria-hidden","true");
    for(const {key,color} of swatch??[]){
      const chip=document.createElement("span");chip.dataset.colorRole=key;chip.style.backgroundColor=color;sample.append(chip);
    }
    const caption=document.createElement("span");caption.className="template-choice-name";caption.textContent=name;
    button.append(sample,caption);
    button.title=description;
    button.setAttribute("aria-pressed",String(active===id));
    button.addEventListener("click",()=>{
      if (id===active) return;
      panel.dataset.restoreTemplateFocus="true";
      choose(id);
    });
    grid.append(button);
    if (keepFocus && active===id) button.focus({preventScroll:true});
  }
  const scope=document.createElement("p");
  scope.textContent=part==="cover" ? "Diese Auswahl gilt für das Titelblatt."
    : `Die Vorlage gilt für ${part==="cv"?"den Lebenslauf":"das Motivationsschreiben"}. Gemeinsam gestaltete Kopf- und Fusszeilen bleiben verbunden.`;
  choices.append(scope);
}

// Show the same typography keys as the Main editors; all values are saved
// into the ordinary v1 dossier, not in a Standalone-only preference store.
function drawTypography(panel,part,module,redraw) {
  const card=designCard(panel,part==="cover"?"Schrift und Layout":part==="cv"?"Schrift":"Schrift und Grösse",part+"-typography");
  const obj=part==="cover"?project.cover:project[part].design;
  const patch=values=>{
    const current=project[part];
    saveLocal({...project,[part]:part==="cover"?{...current,...values}:{...current,design:{...current.design,...values}}},"Änderung im Browser gespeichert.");
    refreshPreview();syncHint();if(part==="cover"&&freeSelections.cover)document.querySelector("#cover-element-tools")?.refresh?.();
  };
  const select=document.createElement("select");select.id=part+"-design-font";
  const fontValue=part==="letter"?(obj.template==="brief"?obj.font:obj.fontOverride):obj.font;
  for (const [value,text] of [["","Passend zur Vorlage"],...module.standaloneFontChoices]) {
    const option=document.createElement("option");option.value=value;option.textContent=text;select.append(option);
  }
  select.value=fontValue??"";
  const syncHint=()=>{const value=part==="cover"?coverScalePercent(project.cover.fontScale):part==="cv"?Math.round((project.cv.design.bodyScale??1)*100):null;
    card.setHint(value===null?select.selectedOptions[0]?.textContent:value+" %");};syncHint();
  const label=document.createElement("label");label.htmlFor=select.id;label.textContent="Schriftart gesamtes Dossier";
  card.append(label,select);
  const fontHelp=document.createElement("p");fontHelp.className="muted";fontHelp.textContent=part==="cover"?"Wird beim Übernehmen auch im Lebenslauf verwendet. Einzelne Textfelder dürfen abweichen.":"Eine konkrete Schriftwahl gilt für Lebenslauf und Motivationsschreiben. Einzelne Textfelder dürfen abweichen.";card.append(fontHelp);
  select.addEventListener("change",()=>{
    saveLocal(applyDossierFont(project,part,select.value||null),"Änderung im Browser gespeichert.");refreshPreview();syncHint();
  });
  if(part==="cover"){
    const caption=document.createElement("label"),range=document.createElement("input"),resetScale=document.createElement("button"),row=document.createElement("div"),help=document.createElement("small");
    range.type="range";range.id="cover-design-fontScale";const initial=coverScalePercent(obj.fontScale);range.min=Math.min(80,initial);range.max=Math.max(300,initial);range.step=initial%5===0?5:1;range.value=initial;
    caption.htmlFor=range.id;const sync=()=>{caption.textContent="Schriftgrösse gesamt "+range.value+" %";range.setAttribute("aria-valuetext",range.value+" %");};sync();
    range.addEventListener("input",()=>{sync();patch({fontScale:coverScaleFromPercent(range.value)});});
    resetScale.type="button";resetScale.textContent="100 %";resetScale.className="typography-scale-reset";
    resetScale.addEventListener("click",()=>{range.value=100;sync();patch({fontScale:1.2});});
    row.className="typography-scale-caption";row.append(caption,resetScale);help.className="typography-scale-help";help.textContent="Skaliert alle Texte. Einzelne Elemente stellst du direkt in der Vorschau ein.";
    card.append(row,range,help);
  }
  const widths=part==="cv"?[["titleScale","Name","Der Name oben."],["headingScale","Untertitel / Rubriken-Basis","Untertitel sowie die Vorlagen-Grösse der Rubriken. Eine eigene Rubriktitel-Grösse überschreibt sie."],["bodyScale","Fliesstext","Alles Übrige. Mehr Text passt bei kleinerer Schrift auf eine Seite."]]:[];
  for (const [key,text,hint] of widths) {
    const input=document.createElement("input");input.type="range";input.id=part+"-design-"+key;
    const initial=Math.round((obj[key]??1)*100);input.min=Math.min(75,initial);input.max=Math.max(135,initial);input.step=initial%5===0?5:1;input.value=initial;
    const caption=document.createElement("label"),help=document.createElement("small");caption.htmlFor=input.id;help.className="typography-scale-help";help.textContent=hint;
    const sync=()=>{caption.textContent=text+" "+input.value+" %";input.setAttribute("aria-valuetext",input.value+" %");};sync();card.append(caption,input,help);
    input.addEventListener("input",()=>{sync();patch({[key]:Number(input.value)/100});});
  }
  const reset=document.createElement("button");reset.type="button";reset.className="design-reset";
  reset.textContent="Gestaltung zurücksetzen";
  reset.addEventListener("click",()=>{
    const next=module.resetStandaloneDesign(project,part);
    saveLocal(next,"Gestaltung zurückgesetzt. Eingaben bleiben erhalten.");
    lastCoverModel=null;refreshPreview();redraw(panel);
  });
  card.append(reset);
}
// Same colour presets as Main, with a responsive four-column swatch grid.
// A preset changes only the active template's palette, not document text,
// explicit semantic overrides, other template palettes or sibling documents.
function drawPalette(panel,part,module) {
  const current=project[part];
  const template=part==="cover"?current.template:current.design.template;
  const colors=designCard(panel,"Farben",part+"-palette");
  const {slots,colors:resolved,palettes,isActive}=module.standalonePaletteModel(project,part);
  colors.setHint(String(slots.length));
  const swatches=new Map(),presetButtons=[];
  const hex=value=>typeof value==="string"&&/^#[0-9a-f]{6}$/i.test(value);
  const liveSaved=()=>part==="cover"?(project.cover.colors?.[template]??{}):(project[part].design.colors??{});
  function apply(saved) {
    const doc=project[part];
    const next=part==="cover"?{...doc,colors:{...doc.colors,[template]:saved}}
      :{...doc,design:{...doc.design,colors:saved}};
    saveLocal({...project,[part]:next},"Änderung im Browser gespeichert.");
    refreshPreview();
    const model=module.standalonePaletteModel(project,part);
    for(const [key,{picker,output}] of swatches){
      const slot=slots.find(s=>s.key===key);
      picker.value=hex(model.colors[key])?model.colors[key]:slot.default;output.textContent=picker.value;
    }
    for(const [button,preset] of presetButtons)button.setAttribute("aria-pressed",String(isActive(model.colors,preset)));
    if(part==="cv")panel.querySelector("#cv-document-colors")?.dispatchEvent(new Event("cv-palette-change"));
    if(part==="cover")panel.querySelector("#cover-document-colors")?.dispatchEvent(new Event("cover-palette-change"));
    if(part==="letter")panel.querySelector("#letter-document-colors")?.dispatchEvent(new Event("letter-palette-change"));
  }
  if(palettes.length){
    const heading=document.createElement("h3");heading.className="palette-heading";heading.textContent="Farbsets";
    const grid=document.createElement("div");grid.className="palette-presets";grid.setAttribute("aria-label","Farbsets");
    const previewSlots=[...slots.filter(s=>s.key==="bg"),...slots.filter(s=>s.key!=="bg")];
    for(const preset of palettes){
      const button=document.createElement("button");button.type="button";button.className="palette-preset";
      button.title=preset.name;button.setAttribute("aria-label","Farbset "+preset.name);
      button.setAttribute("aria-pressed",String(isActive(resolved,preset)));
      const strip=document.createElement("span");strip.className="palette-preview";strip.setAttribute("aria-hidden","true");
      for(const slot of previewSlots){
        const swatch=document.createElement("span");swatch.style.backgroundColor=preset.colors[slot.key];
        if(slot.key==="bg")swatch.className="palette-paper";
        strip.append(swatch);
      }
      const caption=document.createElement("span");caption.className="palette-name";caption.textContent=preset.name;
      button.append(strip,caption);grid.append(button);presetButtons.push([button,preset]);
      button.addEventListener("click",()=>{
        if(isActive(module.standalonePaletteModel(project,part).colors,preset))return;
        apply({...liveSaved(),...preset.colors});
      });
    }
    colors.append(heading,grid);
  }
  const heading=document.createElement("h3");heading.className="palette-heading";heading.textContent="Einzelne Farben";colors.append(heading);
  for(const slot of slots){
    const label=document.createElement("label");label.className="cover-design-swatch";
    const picker=document.createElement("input");picker.type="color";picker.id=part+"-color-"+slot.key;
    picker.value=hex(resolved[slot.key])?resolved[slot.key]:slot.default;
    const output=document.createElement("span");output.textContent=picker.value;
    picker.addEventListener("input",()=>{if(hex(picker.value))apply({...liveSaved(),[slot.key]:picker.value});});
    label.append(slot.label,picker,output);colors.append(label);swatches.set(slot.key,{picker,output});
  }
  const restore=document.createElement("button");restore.type="button";restore.className="palette-reset";restore.textContent="Farben zurücksetzen";
  restore.addEventListener("click",()=>{
    const saved={...liveSaved()};
    for(const slot of slots){if(part==="cover")delete saved[slot.key];else saved[slot.key]=slot.default;}
    apply(saved);
  });
  colors.append(restore);
}
function drawCoverDocumentColors(panel,module) {
  const card=designCard(panel,"Dokumentfarben","cover-document-colors");card.parentElement.open=false;
  const controls=[],hex=value=>typeof value==="string"&&/^#[0-9a-f]{6}$/i.test(value);
  const saved=()=>project.cover.colors?.[project.cover.template]??{};
  const contrast=document.createElement("p");contrast.className="muted";contrast.setAttribute("role","status");contrast.textContent="Wenig Kontrast zum Seitenhintergrund – der Text könnte schwer lesbar sein.";
  function change(key,value){
    const cover=project.cover,colors={...saved()};
    if(value===undefined)delete colors[key];else colors[key]=value;
    saveLocal({...project,cover:{...cover,colors:{...cover.colors,[cover.template]:colors}}},"Änderung im Browser gespeichert.");refreshPreview();sync();
  }
  function sync(){
    const palette=module.standalonePaletteModel(project,"cover").colors,custom=saved();
    const paper=custom.coverPaper||palette.bg||"#ffffff",ink=custom.coverInk||palette.ink||palette.primary||palette.accent||"#111111";
    for(const {key,input,automatic,output,text} of controls){
      const value=key==="coverPaper"?paper:ink;input.value=hex(value)?value:"#111111";automatic.disabled=!custom[key];output.textContent=custom[key]?value:"Automatisch";
      if(text&&document.activeElement!==text)text.value=input.value.toUpperCase();
    }
    contrast.hidden=!custom.coverInk||module.standaloneReadable(ink,paper);
  }
  for(const [key,caption] of [["coverPaper","Seitenhintergrund"],["coverInk","Textfarbe"]]){
    const label=document.createElement("label"),row=document.createElement("div"),input=document.createElement("input"),automatic=document.createElement("button"),output=document.createElement("span");
    row.className="cv-typography-color";input.type="color";input.id="cover-document-color-"+key;label.htmlFor=input.id;label.textContent=caption;
    automatic.type="button";automatic.textContent="Automatisch";automatic.addEventListener("click",()=>change(key,undefined));input.addEventListener("input",()=>change(key,input.value));row.append(input,automatic);
    let text;
    if(key==="coverInk"){text=document.createElement("input");text.type="text";text.spellcheck=false;text.setAttribute("aria-label","Textfarbe des Titelblatts als Hex-Code");text.placeholder="#1A1A1A";text.addEventListener("input",()=>{const value=text.value.trim();const normalized=value.startsWith("#")?value:"#"+value;if(hex(normalized))change(key,normalized.toLowerCase());});text.addEventListener("blur",()=>{text.value=input.value.toUpperCase();});}
    output.className="muted";card.append(label,row);if(text)card.append(text);card.append(output);controls.push({key,input,automatic,output,text});
  }
  const reset=document.createElement("button");reset.type="button";reset.textContent="Dokumentfarben zurücksetzen";reset.className="design-reset";
  reset.addEventListener("click",()=>{const cover=project.cover,colors={...saved()};delete colors.coverPaper;delete colors.coverInk;saveLocal({...project,cover:{...cover,colors:{...cover.colors,[cover.template]:colors}}},"Dokumentfarben zurückgesetzt.");refreshPreview();sync();});
  if(["verlauf","verlauf2","verlauf3"].includes(project.cover.template)){
    const note=document.createElement("p");note.className="muted";note.textContent="Der vollflächige Vorlagenverlauf bleibt bestehen. Seine Farben kannst du bei den Vorlagenfarben ändern.";card.append(note);
  }
  card.append(contrast,reset);card.addEventListener("cover-palette-change",sync);sync();
}
function drawCvDocumentColors(panel,module,redraw) {
  const card=designCard(panel,"Dokumentfarben","cv-document-colors");card.parentElement.open=false;
  const roles=[["paperColor","Papier","paper"],["cvInk","Haupttext","ink"],["cvMuted","Sekundärtext","muted"],["cvHeading","Überschriften","accent"]];
  const controls=[],valid=v=>typeof v==="string"&&/^#[0-9a-f]{6}$/i.test(v);
  const contrast=document.createElement("p");contrast.className="muted";contrast.setAttribute("role","status");contrast.textContent="Wenig Kontrast zum Seitenhintergrund – der Text könnte schwer lesbar sein.";
  const read=key=>key==="paperColor"?project.cv.design.paperColor:project.cv.design.colors?.[key];
  const change=(key,v)=>{
    const cv=project.cv,design={...cv.design,colors:{...cv.design.colors}};
    if(key==="paperColor")design.paperColor=v??null;
    else if(v===undefined)delete design.colors[key];else design.colors[key]=v;
    saveLocal({...project,cv:{...cv,design}},"Änderung im Browser gespeichert.");refreshPreview();sync();
  };
  function sync(){
    const palette=module.supportedAuthoredCv(project)?.palette??{};
    for(const {key,role,input,auto,output,hex} of controls){
      const raw=read(key),fallback=palette[role];
      const v=valid(raw)?raw:valid(fallback)?fallback:"#111111";
      input.value=v;auto.disabled=!raw;output.textContent=raw?v:"Automatisch";
      if(hex&&document.activeElement!==hex)hex.value=input.value.toUpperCase();
    }
    const ink=read("cvInk"),paper=palette.paper;
    contrast.hidden=!valid(ink)||!paper||module.standaloneReadable(ink,paper);
  }
  for(const [key,caption,role] of roles){
    const label=document.createElement("label"),row=document.createElement("div"),input=document.createElement("input"),auto=document.createElement("button"),output=document.createElement("span");
    row.className="cv-typography-color";input.type="color";input.id="cv-document-color-"+key;label.htmlFor=input.id;label.textContent=caption;
    auto.type="button";auto.textContent="Automatisch";auto.addEventListener("click",()=>change(key,undefined));
    input.addEventListener("input",()=>change(key,input.value));output.className="muted";
    row.append(input,auto);card.append(label,row);
    let hex;
    if(key==="cvInk"){
      hex=document.createElement("input");hex.type="text";hex.spellcheck=false;hex.setAttribute("aria-label","Textfarbe des Lebenslaufs als Hex-Code");hex.placeholder="#1A1A1A";
      hex.addEventListener("input",()=>{const v=hex.value.trim();const c=v.startsWith("#")?v:"#"+v;if(valid(c))change(key,c.toLowerCase());});
      hex.addEventListener("blur",()=>{hex.value=input.value.toUpperCase();});
      card.append(hex);
    }
    card.append(output);controls.push({key,role,input,auto,output,hex});
  }
  const reset=document.createElement("button");reset.type="button";reset.className="design-reset";reset.textContent="Dokumentfarben zurücksetzen";
  reset.addEventListener("click",()=>{const cv=project.cv,colors={...cv.design.colors};for(const k of ["cvInk","cvMuted","cvHeading"])delete colors[k];saveLocal({...project,cv:{...cv,design:{...cv.design,colors,paperColor:null}}},"Dokumentfarben zurückgesetzt.");refreshPreview();sync();});
  card.append(contrast,reset);card.addEventListener("cv-palette-change",sync);sync();
}
// Main stores explicit typography independently from the general CV scales.
function drawCvDetailedTypography(panel,module,redraw) {
  const cv=project.cv,design=cv.design;
  const model=module.supportedAuthoredCv(project);
  const palette=model?.palette??{ink:"#111111",muted:"#777777",accent:"#333333"};
  const save=(scope,key,value)=>{
    const current=project.cv;
    const next=scope==="name"?{...current.data.person.nameStyle}:{...current.design};
    if(value===undefined)delete next[key];else next[key]=value;
    let edited;
    if(scope==="name"){
      const person={...current.data.person};
      if(Object.keys(next).length)person.nameStyle=next;else delete person.nameStyle;
      edited={...current,data:{...current.data,person}};
    }else edited={...current,design:next};
    saveLocal({...project,cv:edited},"Änderung im Browser gespeichert.");refreshPreview();
  };
  const value=(scope,key)=>scope==="name"?project.cv.data.person.nameStyle?.[key]:project.cv.design[key];
  const label=(card,id,text,control)=>{const l=document.createElement("label");l.htmlFor=id;l.textContent=text;control.id=id;card.append(l,control);};
  function select(card,scope,key,caption,entries) {
    const el=document.createElement("select");for(const [key,text] of entries){const o=document.createElement("option");o.value=key;o.textContent=text;el.append(o);}
    const current=value(scope,key);el.value=current===undefined?"":key==="headingRule"&&current==="short"?"full":String(current);
    label(card,"cv-"+scope+"-"+key,caption,el);
    el.addEventListener("change",()=>save(scope,key,el.value===""?undefined:el.value==="true"?true:el.value==="false"?false:el.value));
  }
  function number(card,scope,key,caption,{min,max,step=1,fallback,from=x=>x,to=x=>x}) {
    const el=document.createElement("input");el.type="number";el.min=min;el.max=max;el.step=step;
    const current=value(scope,key);el.value=Number.isFinite(current)?from(current):"";el.placeholder="Vorlage ("+fallback+")";
    label(card,"cv-"+scope+"-"+key,caption,el);
    el.addEventListener("change",()=>{if(!el.value){save(scope,key,undefined);return;}if(!el.checkValidity()){const v=value(scope,key);el.value=Number.isFinite(v)?from(v):"";return;}save(scope,key,to(Number(el.value)));});
  }
  function color(card,scope,key,caption,fallback) {
    const row=document.createElement("div");row.className="cv-typography-color";
    const el=document.createElement("input");el.type="color";el.id="cv-"+scope+"-"+key;
    const automatic=document.createElement("button");automatic.type="button";automatic.textContent="Automatisch";
    const sync=()=>{const v=value(scope,key);el.value=/^#[0-9a-f]{6}$/i.test(v??"")?v:(/^#[0-9a-f]{6}$/i.test(fallback??"")?fallback:"#111111");automatic.disabled=!v;};
    sync();el.addEventListener("input",()=>{save(scope,key,el.value);sync();});automatic.addEventListener("click",()=>{save(scope,key,undefined);sync();});
    row.append(el,automatic);const l=document.createElement("label");l.htmlFor=el.id;l.textContent=caption;card.append(l,row);
  }
  const bools=[["","Vorlage"],["true","Ja"],["false","Nein"]];
  const style=(card,scope,prefix)=>{for(const [suffix,caption] of [["bold","Fett"],["italic","Kursiv"],["underline","Unterstrichen"]])select(card,scope,prefix?prefix+suffix[0].toUpperCase()+suffix.slice(1):suffix,caption,bools);};
  function reset(card,scope,keys) {
    const b=document.createElement("button");b.type="button";b.textContent="Vorlagengestaltung wiederherstellen";b.className="design-reset";
    b.addEventListener("click",()=>{
      const cv=project.cv;let next;
      if(scope==="name"){const person={...cv.data.person};delete person.nameStyle;next={...cv,data:{...cv.data,person}};}
      else{const design={...cv.design};for(const k of keys)delete design[k];const portableState={...cv.portableState};if(scope==="title")delete portableState.documentTitleMarginTopPx;next={...cv,design,portableState};}
      saveLocal({...project,cv:next},"Gestaltung zurückgesetzt. Eingaben bleiben erhalten.");refreshPreview();redraw(panel);
    });card.append(b);
  }
  const name=designCard(panel,"Vorname & Nachname","cv-name-typography");name.parentElement.open=false;
  select(name,"name","font","Schriftart",[["","Vorlagenschrift"],...module.standaloneFontChoices]);
  number(name,"name","fontSizePt","Schriftgrösse (pt)",{min:10,max:48,step:.5,fallback:"24 pt"});
  color(name,"name","color","Schriftfarbe",palette.ink);style(name,"name","");reset(name,"name",[]);
  const title=designCard(panel,"Dokumenttitel","cv-doc-title-typography");title.parentElement.open=false;
  number(title,"title","docTitleFontSizePx","Schriftgrösse (pt)",{min:7.5,max:36,step:.5,fallback:"13.5 pt",from:x=>Number((x*.75).toFixed(2)),to:x=>x/.75});
  color(title,"title","docTitleColor","Schriftfarbe",palette.muted);
  const top=document.createElement("input");top.type="number";top.min=0;top.max=100;top.step=1;
  top.value=project.cv.portableState?.documentTitleMarginTopPx??0;
  label(title,"cv-title-documentTitleMarginTopPx","Abstand darüber (px)",top);
  top.addEventListener("change",()=>{
    const cv=project.cv,portableState={...cv.portableState};
    if(top.value===""){delete portableState.documentTitleMarginTopPx;top.value=0;}else if(top.checkValidity())portableState.documentTitleMarginTopPx=Number(top.value);else {top.value=portableState.documentTitleMarginTopPx??0;return;}
    saveLocal({...project,cv:{...cv,portableState}},"Änderung im Browser gespeichert.");refreshPreview();
  });
  number(title,"title","docTitleMarginBottomPx","Abstand darunter (px)",{min:0,max:100,fallback:"10 px"});
  style(title,"title","docTitle");reset(title,"title",["docTitleFontSizePx","docTitleColor","docTitleMarginBottomPx","docTitleBold","docTitleItalic","docTitleUnderline"]);
  const rubric=designCard(panel,"Rubriktitel","cv-rubric-typography");rubric.parentElement.open=false;
  number(rubric,"rubric","sectionTitleFontSizePx","Schriftgrösse (pt)",{min:7.5,max:24,step:.5,fallback:"12 pt",from:x=>Number((x*.75).toFixed(2)),to:x=>x/.75});
  color(rubric,"rubric","sectionTitleColor","Schriftfarbe",palette.accent);
  number(rubric,"rubric","sectionTitleMarginBottomPx","Abstand darunter (px)",{min:0,max:100,fallback:"7 px"});
  style(rubric,"rubric","sectionTitle");
  select(rubric,"rubric","headingRule","Trennlinie nach Rubriktitel",[["","Vorlage"],["none","Keine"],["full","Ganze Breite"]]);
  reset(rubric,"rubric",["sectionTitleFontSizePx","sectionTitleColor","sectionTitleMarginBottomPx","sectionTitleBold","sectionTitleItalic","sectionTitleUnderline","headingRule"]);
}
// Rebuilding the design controls must not lose the user's position in
// the template chooser, especially on narrow screens. Restore only after
// the complete replacement is mounted; focusing a button is scroll-free.
function captureDesignScroll(panel) {
  const scroll=panel.closest("[data-editor-form-scroll]");
  const top=panel.dataset.restoreScrollTop!==undefined?Number(panel.dataset.restoreScrollTop):scroll?.scrollTop??0,left=scroll?.scrollLeft??0;
  delete panel.dataset.restoreScrollTop;
  const expanded=new Map([...panel.querySelectorAll("details")].map(d=>[d.firstElementChild?.textContent,d.open]));
  return ()=>{
    if(!panel.isConnected || panel.hidden || !scroll)return;
    for(const d of panel.querySelectorAll("details")){
      const name=d.firstElementChild?.textContent;
      if(expanded.has(name))d.open=expanded.get(name);
    }
    scroll.scrollTop=top;scroll.scrollLeft=left;
  };
}
// Exact Main picker choices; left/right share the saved Modern layout ID.
const cvLayoutChoices=[
 ["classic","classic","Standard","Klares einspaltiges Grundraster"],
 ["sidebar-left","modern","Sidebar links","Seitenspalte links, Hauptspalte rechts, Breite einstellbar","standard"],
 ["sidebar-right","modern","Sidebar rechts","Seitenspalte rechts, Hauptspalte links, Breite einstellbar","mirrored"],
 ["minimal","minimal","Luftig","Einspaltig mit besonders viel Weissraum"],
 ["timeline","timeline","Timeline","Chronologie entlang einer vertikalen Achse"],
 ["editorial","editorial","Magazin","Asymmetrisches Print-Raster"],
];
function drawCvLayoutPicker(host,module){
  const root=document.createElement("div");root.className="cv-layout-picker";root.id="cv-layout-picker";
  const heading=document.createElement("strong");heading.textContent="CV-Aufbau";
  const hint=document.createElement("small");hint.textContent="Bestimmt nur die Anordnung des Inhalts. Der Dossier-Stil bleibt unverändert.";
  const grid=document.createElement("div");grid.className="cv-layout-choice-grid";
  const error=document.createElement("p");error.hidden=true;error.setAttribute("role","alert");error.textContent="Dieser Aufbau ist mit der aktuellen Anordnung nicht verfügbar. Dein Lebenslauf bleibt unverändert.";
  root.append(heading,hint,grid,error);host.append(root);
  const cv=project.cv,state=cv.portableState??{},layout=state.layout??(standaloneClassicCv(cv.design.template)?"classic":"modern");
  const position=state.infoPosition??(state.mirrored?"mirrored":"standard");
  for(const [key,id,name,description,side] of cvLayoutChoices){
    const b=document.createElement("button");b.type="button";b.dataset.cvLayoutChoice=key;
    b.className="cv-layout-choice";b.setAttribute("aria-pressed",String((layout===id||id==="modern"&&["executive","sidebar"].includes(layout))&&(!side||position===side)));
    const miniature=document.createElement("span");miniature.className="cv-layout-mini";miniature.dataset.layoutPreview=key;miniature.setAttribute("aria-hidden","true");
    const lines=document.createElement("span");lines.className="cv-layout-mini-lines";
    for(let i=0;i<3;i++)lines.append(document.createElement("i"));miniature.append(lines);
    const title=document.createElement("strong");title.textContent=name;const detail=document.createElement("small");detail.textContent=description;
    b.append(miniature,title,detail);grid.append(b);
    b.addEventListener("click",async()=>{
      const current=project.cv,portableState={...current.portableState,layout:id,...(side?{infoPosition:side,mirrored:side==="mirrored"}:{})};
      const next={...project,cv:{...current,portableState}};
      if(!module.supportedAuthoredCv(next)){error.hidden=false;return;}
      const previous=currentFormState("cv");
      saveLocal(next,"CV-Aufbau im Browser gespeichert.",{historyReason:"Vor Änderung des CV-Aufbaus"});
      await restoreFormAfterReplacement("cv",previous);
      document.querySelector('[data-cv-layout-choice="'+key+'"]')?.focus({preventScroll:true});
    });
  }
}
function drawCvRubricOverview(panel,module){
  const card=designCard(panel,"Rubriken anordnen","cv-rubric-overview");
  card.parentElement.open=false;
  const help=document.createElement("p");help.textContent="Ziehe Rubriken oder nutze die Pfeile. Wähle rechts die Seite.";card.append(help);
  const error=document.createElement("p");error.hidden=true;error.setAttribute("role","alert");card.append(error);
  const lists=document.createElement("div");lists.className="cv-rubric-overview-lists";card.append(lists);
  async function commit(key,action,focus){
    try{
      const next=key==="create"?editCvRubric(project,"",action):arrangeCvRubric(project,key,action);
      if(next===project)return;
      if(!module.supportedAuthoredCv(next))throw Error("Die gewählte Rubrikanordnung wird von diesem Aufbau noch nicht unterstützt. Dein Lebenslauf bleibt unverändert.");
      const old=currentFormState("cv");
      saveLocal(next,"Rubrikenanordnung im Browser gespeichert.",{historyReason:"Vor Rubrikenanordnung"});
      await restoreFormAfterReplacement("cv",old);
      const target=document.querySelector("[data-cv-overview-key="+CSS.escape(key)+"]");
      (target?.querySelector(focus??"button")??target?.querySelector("[data-overview-drag]")??document.querySelector("#cv-overview-add"))?.focus({preventScroll:true});
    }catch(e){error.hidden=false;error.textContent=e.message;}
  }
  const order=rubricOrder(project.cv.data,{virtualFamily:true});
  const names=Object.fromEntries(cvRubrics(project).map(r=>[r.key,r.title]));names.person="Persönliche Angaben";
  card.setHint(String(order.length));
  const pageOf=key=>project.cv.data.sectionLayouts?.[key]?.page===2?2:1;
  const drop=(key,target)=>{if(!order.includes(key))return;const page=Number(target.closest("[data-cv-overview-page]").dataset.cvOverviewPage),before=target.dataset.cvOverviewKey??null;void commit(key,{page,before},"[data-overview-drag]");};
  for(const page of [1,2]){
    const list=document.createElement("div");list.className="cv-overview-page";list.dataset.cvOverviewPage=String(page);
    const title=document.createElement("strong");title.textContent="Seite "+page;list.append(title);
    const keys=order.filter(k=>pageOf(k)===page);
    list.addEventListener("dragover",event=>{if(event.dataTransfer.types.includes("application/x-cv-overview"))event.preventDefault();});
    list.addEventListener("drop",event=>{const key=event.dataTransfer.getData("application/x-cv-overview");if(!order.includes(key))return;event.preventDefault();drop(key,list);});
    for(const [index,key] of keys.entries()){
      const row=document.createElement("div");row.className="cv-overview-row";row.dataset.cvOverviewKey=key;
      const grip=document.createElement("button");grip.type="button";grip.textContent="⋮⋮";grip.draggable=true;grip.dataset.overviewDrag="";grip.setAttribute("aria-label",names[key]+" ziehen");
      grip.addEventListener("dragstart",e=>{e.dataTransfer.effectAllowed="move";e.dataTransfer.setData("application/x-cv-overview",key);});
      touchReorder(grip,"[data-cv-overview-key],[data-cv-overview-page]",target=>drop(key,target));
      row.addEventListener("dragover",e=>{if(e.dataTransfer.types.includes("application/x-cv-overview"))e.preventDefault();});
      row.addEventListener("drop",e=>{const from=e.dataTransfer.getData("application/x-cv-overview");if(!order.includes(from))return;e.preventDefault();e.stopPropagation();drop(from,row);});
      const name=document.createElement("span");name.className="cv-overview-name";name.textContent=names[key]??key;name.title=name.textContent;
      row.append(grip,name);
      for(const [direction,caption,label,disabled] of [[-1,"↑","nach oben",index===0],[1,"↓","nach unten",index===keys.length-1]]){
        const b=document.createElement("button");b.type="button";b.textContent=caption;b.setAttribute("aria-label",names[key]+" "+label);b.disabled=disabled;b.dataset.overviewDirection=String(direction);
        b.addEventListener("click",()=>void commit(key,{direction},'[data-overview-direction="'+direction+'"]:not(:disabled)'));row.append(b);
      }
      const select=document.createElement("select");select.setAttribute("aria-label",names[key]+" Seite");select.dataset.overviewPageSelect="";
      for(const n of [1,2]){const opt=document.createElement("option");opt.value=String(n);opt.textContent=String(n);select.append(opt);}select.value=String(page);
      select.addEventListener("change",()=>void commit(key,{page:Number(select.value)},"[data-overview-page-select]"));row.append(select);list.append(row);
    }
    if(!keys.length){const empty=document.createElement("small");empty.className="cv-overview-empty";empty.textContent="Rubrik hier ablegen";list.append(empty);}
    lists.append(list);
  }
  const add=document.createElement("select");add.id="cv-overview-add";add.setAttribute("aria-label","Rubrik hinzufügen");
  for(const [key,label] of [["","+ Rubrik hinzufügen …"],["digitale-kenntnisse","Digitale Kenntnisse"],["eigene-rubrik","Eigene Rubrik"]]){const opt=document.createElement("option");opt.value=key;opt.textContent=label;if(!key)opt.disabled=true;add.append(opt);}add.value="";
  add.addEventListener("change",()=>void commit("create",{type:"create",value:add.value}));card.append(add);
}
function drawCvDesign(panel,restoreTemplateFocus=false) {
  const restoreScroll=captureDesignScroll(panel);
  panel.replaceChildren();
  const templates=document.createElement("div");
  panel.append(templates);
  if (restoreTemplateFocus) templates.dataset.restoreTemplateFocus="true";
  originalRenderer().then(module=>{
    if (!templates.isConnected || panel.hidden) return;
    drawTemplateChoices(templates,"cv",module.standaloneTemplateChoices,project.cv.design.template,id=>{
      const next=module.switchStandaloneCvTemplate(project,id);
      if (next===project || !module.supportedAuthoredCv(next)) {
        delete templates.dataset.restoreTemplateFocus;
        templates.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});
        error.hidden=false;
        return;
      }
      saveLocal(next,"Änderung im Browser gespeichert.");
      refreshPreview();
      drawCvDesign(panel,true);
    });
    const error=document.createElement("p");
    error.setAttribute("role","alert");
    error.hidden=true;
    error.textContent="Dieses gespeicherte Layout lässt sich noch nicht auf die gewählte Vorlage umstellen. Dein Lebenslauf bleibt unverändert.";
    templates.append(error);
    drawCvLayoutPicker(templates.querySelector("#cv-template-options")??templates,module);
    const motif=document.createElement("div");motif.className="cv-motif-control";
    const range=document.createElement("input");range.type="range";range.id="cv-motif-opacity";range.min=0;range.max=100;range.step=1;range.value=Math.round((project.cv.design.bgOpacity??.25)*100);
    const label=document.createElement("label");label.htmlFor=range.id;const reset=document.createElement("button");reset.type="button";reset.textContent="25 % (Standard)";
    const sync=()=>label.textContent="Hintergrundmotiv "+range.value+" % sichtbar";sync();
    const apply=()=>{const cv=project.cv;saveLocal({...project,cv:{...cv,design:{...cv.design,bgOpacity:Number(range.value)/100}}},"Änderung im Browser gespeichert.");refreshPreview();sync();};
    range.addEventListener("input",apply);reset.addEventListener("click",()=>{range.value=25;apply();});
    const hint=document.createElement("small");hint.textContent="Nur Zierformen; feste Farbflächen bleiben sichtbar.";
    motif.append(label,range,reset,hint);templates.querySelector("#cv-template-options")?.append(motif);
    drawPalette(panel,"cv",module);
    drawCvDocumentColors(panel,module,drawCvDesign);
    drawTypography(panel,"cv",module,drawCvDesign);
    drawFreeElementTools(panel,"cv",module);
    drawCvDetailedTypography(panel,module,drawCvDesign);
    drawDossierChrome(panel,"cv",module);
    drawPageMargins(panel,"cv",module);
    drawCvRubricOverview(panel,module);
    restoreScroll();
  }).catch(()=>{templates.textContent="Vorlagen konnten nicht geladen werden.";});
  const layout=designCard(panel,"Layout","cv-layout-options");
  function toggle(id,text,checked,key,convert) {
    const label=document.createElement("label");
    label.className="cv-design-toggle";
    const input=document.createElement("input");
    input.id=id;
    input.type="checkbox";
    input.checked=checked;
    label.append(input,document.createTextNode(text));
    layout.append(label);
    input.addEventListener("change",()=>{
      const cv=project.cv;
      saveLocal({...project,cv:{...cv,design:{...cv.design,[key]:convert(input.checked)}}},
        "Änderung im Browser gespeichert.");
      refreshPreview();
    });
  }
  const freeVisibility=document.createElement("label"),freeCheck=document.createElement("input");
  freeVisibility.className="cv-design-toggle";
  freeCheck.id="cv-free-visibility";freeCheck.type="checkbox";
  freeVisibility.append(freeCheck,"Freie Elemente anzeigen");layout.append(freeVisibility);
  syncCvFreeVisibility();
  freeCheck.addEventListener("change",()=>{
    const cv=project.cv;
    saveLocal({...project,cv:{...cv,design:{...cv.design,useElements:freeCheck.checked}}},"Änderung im Browser gespeichert.",{historyReason:"Vor Änderung der Elementsichtbarkeit"});
    if(!freeCheck.checked)chooseFreeElement("cv",null);
    refreshPreview();
  });
  const design=project.cv.design;
  const set=(bucket,key,value)=>{
    const cv=project.cv,next={...cv[bucket]};
    if(value===undefined)delete next[key];else next[key]=value;
    if(bucket==="design"){const legacy={sectionTitleOffsetMm:"citrusRubricOffsetMm",sectionContentIndentMm:"citrusContentIndentMm",sectionTitlePill:"citrusRubricPill"}[key];if(legacy)delete next[legacy];}
    saveLocal({...project,cv:{...cv,[bucket]:next}},"Änderung im Browser gespeichert.");refreshPreview();
  };
  const dim=(key,caption,bucket,min,max,step,fallback,legacy)=>{
    const box=document.createElement("div");box.className="cv-layout-range";
    const label=document.createElement("label");label.htmlFor="cv-layout-"+key;label.textContent=caption;
    const range=document.createElement("input");range.id=label.htmlFor;range.type="number";range.min=min;range.max=max;range.step=step;range.placeholder="Vorlage ("+fallback+")";
    const read=()=>project.cv[bucket]?.[key]??(legacy?project.cv[bucket]?.[legacy]:undefined);
    range.value=Number.isFinite(read())?read():"";
    range.addEventListener("change",()=>{if(!range.value){set(bucket,key,undefined);return;}if(range.checkValidity())set(bucket,key,Number(range.value));else range.value=Number.isFinite(read())?read():"";});
    box.append(label,range);layout.append(box);
  };
  const layoutSelect=(id,caption,current,opts,change)=>{
    const label=document.createElement("label");label.htmlFor=id;label.textContent=caption;
    const sel=document.createElement("select");sel.id=id;
    for(const [v,t] of opts){const o=document.createElement("option");o.value=v;o.textContent=t;sel.append(o);}
    sel.value=current;sel.addEventListener("change",()=>change(sel.value));layout.append(label,sel);return sel;
  };
  const state=project.cv.portableState??{};
  layoutSelect("cv-layout-mirror","Seitenaufbau",state.infoPosition??(state.mirrored?"mirrored":"standard"),[["standard","Standard"],["mirrored","Gespiegelt"]],infoPosition=>{
    const cv=project.cv;saveLocal({...project,cv:{...cv,portableState:{...cv.portableState,infoPosition,mirrored:infoPosition==="mirrored"}}},"Änderung im Browser gespeichert.");refreshPreview();for(const b of panel.querySelectorAll('[data-cv-layout-choice^="sidebar-"]'))if(["modern","executive","sidebar"].includes(project.cv.portableState?.layout))b.setAttribute("aria-pressed",String(b.dataset.cvLayoutChoice===(infoPosition==="mirrored"?"sidebar-right":"sidebar-left")));
  });
  layoutSelect("cv-layout-alignment","Fliesstext ausrichten",state.textAlign??"left",[["left","Linksbündig"],["justify","Blocksatz"]],v=>set("portableState","textAlign",v));
  if(!standaloneClassicCv(design.template,state.layout)){
    const label=document.createElement("label"),range=document.createElement("input");range.type="range";range.id="cv-layout-sidebar-width";range.min=22;range.max=50;range.step=1;range.value=Math.round((design.sidebarPct??.3)*100);
    const sync=()=>{
      const value=Number(range.value);let physical;
      if(value===30)try{physical=cvLayout?.(project)?.geometry?.rail?.widthMm;}catch{}
      const actual=Number.isFinite(physical)?Math.round(physical/210*100):value;
      label.textContent="Seitenspalte "+(value===30&&actual!==30?"Vorlage ("+actual+" / "+(100-actual)+")":value+" / "+(100-value));
    };sync();label.htmlFor=range.id;
    range.addEventListener("input",()=>{set("design","sidebarPct",Number(range.value)/100);sync();});
    layout.append(label,range);
    const placements=document.createElement("details");placements.className="cv-column-placements";
    const summary=document.createElement("summary");summary.textContent="Rubriken auf Spalten verteilen";placements.append(summary);
    for(const {key,title} of [{key:"kontakt",title:"Kontakt"},...cvRubrics(project)]){
      const id="cv-placement-"+key,l=document.createElement("label"),sel=document.createElement("select");l.htmlFor=id;l.textContent=title;sel.id=id;
      for(const [value,text] of [["main","Hauptspalte"],["side","Seitenspalte"]]){const o=document.createElement("option");o.value=value;o.textContent=text;sel.append(o);}
      sel.dataset.cvColumnSelect=key;sel.value=cvColumnPlacement(key);sel.addEventListener("change",()=>applyCvColumnPlacement(key,sel.value));
      placements.append(l,sel);
    }
    const reset=document.createElement("button");reset.type="button";reset.textContent="Spalten zurücksetzen";reset.className="design-reset";
    reset.addEventListener("click",()=>{const cv=project.cv,design={...cv.design},portableState={...cv.portableState};delete design.sidebarPct;delete portableState.placements;delete portableState.infoPosition;delete portableState.mirrored;saveLocal({...project,cv:{...cv,design,portableState}},"Spalten zurückgesetzt.");refreshPreview();drawCvDesign(panel);});
    placements.append(reset);layout.append(placements);
  }
  dim("sectionTitleOffsetMm","Rubriktitel horizontal (mm)","design",-6,6,1,"0 mm","citrusRubricOffsetMm");
  dim("sectionContentIndentMm","Inhaltseinzug unter Rubrik (mm)","design",0,12,1,"0 mm","citrusContentIndentMm");
  dim("sectionGapMm","Abstand zwischen Rubriken (mm)","portableState",0,12,.5,"automatisch");
  const resetLayout=document.createElement("button");resetLayout.type="button";resetLayout.className="design-reset";resetLayout.textContent="Rubrikabstände zurücksetzen";
  resetLayout.addEventListener("click",()=>{
    const cv=project.cv,design={...cv.design},portableState={...cv.portableState};
    for(const key of ["sectionTitleOffsetMm","sectionContentIndentMm","citrusRubricOffsetMm","citrusContentIndentMm"])delete design[key];
    delete portableState.sectionGapMm;saveLocal({...project,cv:{...cv,design,portableState}},"Rubrikabstände zurückgesetzt.");refreshPreview();drawCvDesign(panel);
  });
  layout.append(resetLayout);
  toggle("cv-design-title","Dokumenttitel anzeigen",design.showDocumentTitle!==false,
    "showDocumentTitle",value=>value);
}

function drawLetterDocumentColors(panel,module) {
  const card=designCard(panel,"Dokumentfarben","letter-document-colors");card.parentElement.open=false;
  const controls=[],valid=v=>typeof v==="string"&&/^#[0-9a-f]{6}$/i.test(v);
  const contrast=document.createElement("p");contrast.className="muted";contrast.setAttribute("role","status");contrast.textContent="Wenig Kontrast zum Seitenhintergrund – der Text könnte schwer lesbar sein.";
  const change=(key,value)=>{
    const letter=project.letter;saveLocal({...project,letter:{...letter,design:{...letter.design,[key]:value??null}}},"Änderung im Browser gespeichert.");
    refreshPreview();sync();
  };
  function sync(){
    const model=module.modernAuthoredLetter(project),d=project.letter.design;
    for(const {key,picker,auto,output,hex} of controls){
      const v=d[key]??(key==="paperColor"?model?.paper:model?.palette?.ink);
      picker.value=valid(v)?v:"#111111";auto.disabled=!d[key];output.textContent=d[key]?picker.value:"Automatisch";
      if(hex&&document.activeElement!==hex)hex.value=picker.value.toUpperCase();
    }
    contrast.hidden=!d.textColor||!model||module.standaloneReadable(model.palette.ink,model.paper);
  }
  for(const [key,labelText] of [["paperColor","Seitenhintergrund"],["textColor","Textfarbe"]]){
    const label=document.createElement("label"),row=document.createElement("div"),picker=document.createElement("input"),auto=document.createElement("button"),output=document.createElement("span");
    row.className="cv-typography-color";picker.type="color";picker.id="letter-document-color-"+key;label.htmlFor=picker.id;label.textContent=labelText;
    auto.type="button";auto.textContent="Automatisch";auto.addEventListener("click",()=>change(key,null));picker.addEventListener("input",()=>change(key,picker.value));
    row.append(picker,auto);card.append(label,row);
    let hex;
    if(key==="textColor"){hex=document.createElement("input");hex.type="text";hex.spellcheck=false;hex.setAttribute("aria-label","Textfarbe des Motivationsschreibens als Hex-Code");hex.addEventListener("input",()=>{const v=hex.value.trim();const c=v.startsWith("#")?v:"#"+v;if(valid(c))change(key,c.toLowerCase());});hex.addEventListener("blur",()=>hex.value=picker.value.toUpperCase());card.append(hex);}
    output.className="muted";card.append(output);controls.push({key,picker,auto,output,hex});
  }
  const help=document.createElement("p");help.className="muted";help.textContent="Papier und normaler Text sind unabhängig vom Farbset. Datum und Zierformen behalten ihre eigene Farbe.";card.append(help,contrast);
  card.addEventListener("letter-palette-change",sync);sync();
}
function drawLetterMotif(panel) {
  const container=panel.querySelector("#letter-template-options");if(!container)return;
  const div=document.createElement("div");div.className="cv-motif-control";
  const input=document.createElement("input"),label=document.createElement("label"),reset=document.createElement("button"),hint=document.createElement("small");
  input.type="range";input.id="letter-motif-opacity";input.min=0;input.max=100;input.step=1;input.value=Math.round((project.letter.design.bgOpacity??.25)*100);
  label.htmlFor=input.id;reset.type="button";reset.textContent="25 % (Standard)";hint.textContent="Nur Zierformen; feste Farbflächen bleiben sichtbar.";
  const sync=()=>label.textContent="Hintergrundmotiv "+input.value+" % sichtbar";sync();
  const change=()=>{const letter=project.letter;saveLocal({...project,letter:{...letter,design:{...letter.design,bgOpacity:Number(input.value)/100}}},"Änderung im Browser gespeichert.");refreshPreview();sync();};
  input.addEventListener("input",change);reset.addEventListener("click",()=>{input.value=25;change();});div.append(label,input,reset,hint);container.append(div);
}

// Portable letter settings use Main's exact contextual role keys. Controls
// reread fresh state when the editor tab is returned or a design is reset.
function patchLetterDesign(patch,role) {
  const letter=project.letter,design={...letter.design};
  if(role){
    const current={...design[role],...patch};
    for(const key of Object.keys(current))if(current[key]===undefined)delete current[key];
    if(Object.keys(current).length)design[role]=current;else delete design[role];
  }else for(const [key,value] of Object.entries(patch)){if(value===undefined)delete design[key];else design[key]=value;}
  saveLocal({...project,letter:{...letter,design}},"Änderung im Browser gespeichert.");
  refreshPreview();
}
function updateLetterChrome(module,patch){
  saveLocal(module.patchStandaloneLetterChrome(project,patch),"Änderung im Browser gespeichert.");
  refreshPreview();
}
function letterRoleContext(module,kind) {
  const model=module.modernAuthoredLetter(project);
  const design=project.letter.design;
  const options=project.chrome?.sync?project.chrome.shared:project.chrome?.letter;
  const contact=model?.geometry.requestedHeaderMode==="contact"||model?.geometry.effectiveHeaderMode==="contact";
  const details=model?.geometry.requestedFooterMode==="attachments";
  const role={sender:"senderTypography",recipient:"recipientTypography",subject:"subjectTypography"}[kind];
  const keys=role?{font:"font",size:"fontSizePt"}:{font:kind+"Font",size:kind+"FontSizePt"};
  const chromeKey=kind==="sender"&&contact?"headerFontSizePt":kind==="attachments"&&details?"footerFontSizePt":null;
  const fallback={sender:contact?14:9.5,recipient:10,subject:12,date:9.5,body:10.5,attachments:details?8.5:10}[kind];
  const source=role?design[role]??{}:design;
  return {role,keys,chromeKey,fallback,font:source[keys.font],size:chromeKey?(options?.[chromeKey]??undefined):source[keys.size],
    hint:chromeKey?(project.chrome?.sync?"Mit CV synchronisiert":"Kontakt-/Fusszeile"):""};
}
function letterContextTypography(kind,caption,module) {
  const div=document.createElement("div");div.className="letter-context-type";div.dataset.letterContextFontSize=caption;
  const heading=document.createElement("strong"),hint=document.createElement("small"),value=document.createElement("span"),select=document.createElement("select"),size=document.createElement("input"),reset=document.createElement("button");
  heading.textContent=caption;hint.className="muted";value.className="letter-context-size-value";
  select.id="letter-font-"+kind;select.setAttribute("aria-label",caption+" Schriftart");
  for(const [v,label] of [["","Wie Vorlage"],...module.standaloneFontChoices]){const opt=document.createElement("option");opt.value=v;opt.textContent=label;select.append(opt);}
  size.id="letter-size-"+kind;size.type="range";size.min=5;size.max=30;size.step=.5;size.setAttribute("aria-label",caption+" Schriftgrösse");
  reset.type="button";reset.textContent="Wie Vorlage";reset.className="design-reset";
  function sync(){const c=letterRoleContext(module,kind);select.value=c.font??"";size.value=c.size??c.fallback;value.textContent=size.value+" pt";hint.textContent=c.hint||(!c.font&&c.size==null?"Wie Vorlage":"Eigene Typografie");reset.disabled=!c.font&&c.size==null;}
  select.addEventListener("change",()=>{const c=letterRoleContext(module,kind);patchLetterDesign({[c.keys.font]:select.value||undefined},c.role);sync();});
  size.addEventListener("input",()=>{const c=letterRoleContext(module,kind);if(c.chromeKey)updateLetterChrome(module,{[c.chromeKey]:Number(size.value)});else patchLetterDesign({[c.keys.size]:Number(size.value)},c.role);sync();});
  reset.addEventListener("click",()=>{const c=letterRoleContext(module,kind);patchLetterDesign({[c.keys.font]:undefined,...(!c.chromeKey?{[c.keys.size]:undefined}:{})},c.role);if(c.chromeKey)updateLetterChrome(module,{[c.chromeKey]:null});sync();});
  div.addEventListener("letter-type-refresh",sync);div.append(heading,value,hint,select,size,reset);sync();return div;
}
function mountLetterContextTypography(groups,section) {
  originalRenderer().then(module=>{
    if(!section.isConnected||!project?.letter)return;
    const brief=document.createElement("details"),summary=document.createElement("summary");brief.className="letter-context-details";summary.textContent="Typografie";brief.append(summary);
    for(const [kind,label] of [["date","Ort & Datum"],["subject","Titel / Betreff"],["body","Fliesstext"]])brief.append(letterContextTypography(kind,label,module));
    groups.brief.append(brief);
    for(const [group,kind,label] of [["person","sender","Kontaktdaten"],["employer","recipient","Empfängeranschrift"],["attachments","attachments","Beilagen"]])groups[group].prepend(letterContextTypography(kind,label,module));
  }).catch(()=>{});
}
function refreshLetterTypeControls(){for(const el of document.querySelectorAll(".letter-context-type"))el.dispatchEvent(new Event("letter-type-refresh"));}
function drawLetterLayout(panel,module) {
  const card=designCard(panel,"Layout","letter-layout");card.parentElement.open=false;
  const hint=document.createElement("p");hint.className="muted";hint.textContent="Schriftart und Schriftgrösse stellst du beim jeweiligen Inhalt ein. Hier kannst du Position, Ausrichtung und zusätzliche Formatierung ändern.";card.append(hint);
  const offset=document.createElement("input"),value=document.createElement("label"),reset=document.createElement("button");
  offset.id="letter-recipient-offset";offset.type="range";offset.min=-12;offset.max=12;offset.step=1;value.htmlFor=offset.id;reset.type="button";reset.textContent="Zentrierte Standardposition";reset.className="design-reset";
  const syncOffset=()=>{const mm=module.modernAuthoredLetter(project)?.chrome.letterRecipientOffsetYMm??0;offset.value=mm;value.textContent="Firma / Lehrbetrieb – vertikale Position: "+(mm>0?"+":"")+mm+" mm";reset.disabled=mm===0;};
  offset.setAttribute("aria-label","Firma / Lehrbetrieb – vertikale Position");
  offset.addEventListener("input",()=>{updateLetterChrome(module,{letterRecipientOffsetYMm:Number(offset.value)});syncOffset();});
  reset.addEventListener("click",()=>{updateLetterChrome(module,{letterRecipientOffsetYMm:0});syncOffset();});card.append(value,offset,reset);syncOffset();
  for(const [key,label] of [["senderAlign","Meine Kontaktdaten"],["recipientAlign","Firma / Lehrbetrieb"],["dateAlign","Ort & Datum"]]){
    const row=document.createElement("div"),caption=document.createElement("strong");row.className="letter-layout-row";caption.textContent=label;row.append(caption);
    const buttons=[];const sync=()=>buttons.forEach(([v,b])=>b.setAttribute("aria-pressed",String((project.letter.design[key]??"left")===v)));
    for(const [v,name] of [["left","Links"],["right","Rechts"]]){const b=document.createElement("button");b.type="button";b.textContent=name;b.setAttribute("aria-label",label+" "+name);b.dataset.letterAlignment=key+":"+v;b.addEventListener("click",()=>{patchLetterDesign({[key]:v});sync();});buttons.push([v,b]);row.append(b);}card.append(row);sync();
  }
  for(const [role,label,defaultBold] of [["senderTypography","Eigene Anschrift",false],["recipientTypography","Empfängeranschrift",false],["subjectTypography","Betreff",true]]){
    const box=document.createElement("div"),title=document.createElement("strong"),note=document.createElement("small"),color=document.createElement("input"),auto=document.createElement("button"),reset=document.createElement("button");
    box.className="letter-context-type";box.dataset.letterRoleTypography=role;title.textContent=label;note.className="muted";note.textContent="Ohne eigene Auswahl bleibt die Vorlage erhalten.";color.type="color";color.setAttribute("aria-label",label+" Schriftfarbe");auto.type=reset.type="button";auto.textContent="Standardfarbe";reset.textContent="Vorlage";reset.className="design-reset";
    const row=document.createElement("div");row.className="cv-typography-color";row.append(color,auto);
    const buttons=[];const sync=()=>{const d=project.letter.design[role]??{};color.value=d.color??"#111111";auto.disabled=!d.color;reset.disabled=!Object.keys(d).length;for(const [key,b,fallback] of buttons)b.setAttribute("aria-pressed",String(d[key]??fallback));};
    color.addEventListener("input",()=>{patchLetterDesign({color:color.value},role);sync();});auto.addEventListener("click",()=>{patchLetterDesign({color:undefined},role);sync();});
    reset.addEventListener("click",()=>{patchLetterDesign({[role]:undefined});refreshLetterTypeControls();sync();});
    const formats=document.createElement("div");formats.className="letter-layout-format";
    for(const [key,txt,fallback] of [["bold","Fett",defaultBold],["italic","Kursiv",false],["underline","Unterstrichen",false]]){const b=document.createElement("button");b.type="button";b.textContent=txt;b.setAttribute("aria-label",label+" "+txt);b.addEventListener("click",()=>{patchLetterDesign({[key]:!(project.letter.design[role]?.[key]??fallback)},role);sync();});buttons.push([key,b,fallback]);formats.append(b);}
    box.append(title,note,row,formats,reset);card.append(box);sync();
    if(role==="senderTypography"&&module.modernAuthoredLetter(project)?.geometry.effectiveHeaderMode==="contact"){const help=document.createElement("small");help.className="muted";help.textContent="Deine Anschrift steht in der Kopfzeile. Dort kannst du die Darstellung ändern.";card.append(help);}
  }
  const title=document.createElement("strong");title.textContent="Trennlinien im Kopf";card.append(title);
  for(const [key,caption] of [["ruleAfterSender","Nach meinen Kontaktdaten"],["ruleAfterRecipient","Nach Firma / Lehrbetrieb"],["ruleAfterSubject","Nach Titel / Betreff"]]){
    const label=document.createElement("label"),box=document.createElement("input");box.type="checkbox";box.id="letter-layout-"+key;box.checked=project.letter.design[key]===true;label.className="cover-visibility";label.append(box,caption);box.addEventListener("change",()=>patchLetterDesign({[key]:box.checked}));card.append(label);
  }
}

// The shared Kopf- und Fusszeile panel keeps the exact portable Main chrome
// state. Scope changes are deliberate and backed up in dossier history.
function drawDossierChrome(panel,scope,module) {
  const card=designCard(panel,"Kopf- und Fusszeile",scope+"-dossier-chrome");
  card.parentElement.open=false;card.dataset.dossierChromeControls=scope;
  const state=()=>module.standaloneChromeState(project);
  const current=()=>{const s=state();return s.sync?s.shared:s[scope];};
  const change=(patch,historyReason)=>{
    saveLocal(module.patchStandaloneChrome(project,scope,patch),"Änderung im Browser gespeichert.",historyReason?{historyReason}:{});
    refreshPreview();refreshLetterTypeControls();
  };
  const syncLabel=document.createElement("label");syncLabel.className="chrome-sync-label";
  const sync=document.createElement("input");sync.type="checkbox";sync.id="dossier-chrome-sync-"+scope;sync.dataset.dossierChromeSync="";
  const syncText=document.createElement("span"),syncTitle=document.createElement("strong"),syncHint=document.createElement("small");
  syncTitle.textContent="Kopf- und Fusszeile gemeinsam gestalten";syncText.append(syncTitle,syncHint);syncLabel.append(sync,syncText);card.append(syncLabel);
  const block=document.createElement("div");block.className="chrome-option-block";card.append(block);
  const thisName=scope==="cv"?"Lebenslauf":"Motivationsschreiben",otherName=scope==="cv"?"Motivationsschreiben":"Lebenslauf";
  const syncStatus=()=>{sync.checked=state().sync;syncHint.textContent=sync.checked?`Änderungen gelten für ${thisName} und ${otherName}.`:`Nur ${thisName} wird geändert. Beim Aktivieren wird dessen Gestaltung übernommen.`;};
  function redraw(focus) {
    const scroll=panel.closest("[data-editor-form-scroll]"),top=scroll?.scrollTop??0;
    block.replaceChildren();syncStatus();
    const o=current();
    const select=(key,label,options,value,onChange,host=block)=>{
      const wrapper=document.createElement("label"),title=document.createElement("span"),input=document.createElement("select");
      wrapper.className="chrome-option-field";title.textContent=label;input.id=scope+"-chrome-"+key;input.setAttribute("aria-label",label);
      for(const [v,t] of options){const opt=document.createElement("option");opt.value=v;opt.textContent=t;input.append(opt);}
      input.value=value;input.addEventListener("change",()=>onChange(input.value,input.id));wrapper.append(title,input);host.append(wrapper);return input;
    };
    const check=(key,label,value,onChange,host=block)=>{
      const wrapper=document.createElement("label"),input=document.createElement("input");wrapper.className="cover-visibility";input.type="checkbox";input.id=scope+"-chrome-"+key;input.checked=!!value;input.setAttribute("aria-label",label);
      input.addEventListener("change",()=>onChange(input.checked,input.id));wrapper.append(input,document.createTextNode(label));host.append(wrapper);
    };
    const heading=document.createElement("strong");heading.textContent="Kopfzeile";block.append(heading);
    select("header-mode","Kopfzeile",[
      ["compact","Kompakte Kopfzeile"],["contact-stacked","Kontaktdaten in Zeilen"],["contact-inline","Kontaktdaten waagrecht"],["none","Keine Kopfzeile"]
    ],o.headerMode==="contact"?"contact-"+o.headerTextLayout:o.headerMode,(v,id)=>{
      change(v.startsWith("contact-")?{headerMode:"contact",headerTextLayout:v==="contact-inline"?"inline":"stacked",headerHeightMm:null,...(!o.headerInlineSeparator||o.headerInlineSeparator==="icons"?{headerInlineSeparator:"dot"}:{})}:{headerMode:v,headerHeightMm:null},"Vor Kopfzeilenwechsel");redraw(id);
    });
    const hint=document.createElement("small");hint.className="muted";hint.textContent="Kompakt zeigt nur das Farbband. Bei der Kopfzeile mit Kontaktdaten wählst du die sichtbaren Angaben.";block.append(hint);
    if(o.headerMode!=="none" || o.headerDifferentFirstPage){
      const continuation=document.createElement("div");continuation.className="chrome-option-subblock";block.append(continuation);
      check("different-first-page","Erste Seite anders",o.headerDifferentFirstPage,(v,id)=>{change({headerDifferentFirstPage:v},"Vor Kopfzeile auf Folgeseiten");redraw(id);},continuation);
      if(o.headerDifferentFirstPage){
        select("continuation-mode","Kopfzeile ab Seite 2",[["legacy","Automatisch wie bisher"],["compact","Kompakte Kopfzeile"],["contact","Kontaktdaten"],["none","Keine Kopfzeile"]],o.headerContinuationMode??"legacy",(v,id)=>{
          change({headerContinuationMode:v==="legacy"?undefined:v},"Vor Kopfzeile auf Folgeseiten");redraw(id);
        },continuation);
      }
      const note=document.createElement("small");note.className="muted";note.textContent=o.headerDifferentFirstPage?"Die Auswahl gilt nur für Seite 2 und folgende. Automatisch übernimmt die bisherige reduzierte Kontaktzeile.":"Alle Seiten haben dieselbe Kopfzeile. Deine Einstellung für Folgeseiten bleibt gespeichert.";continuation.append(note);
      if(o.headerDifferentFirstPage&&o.headerMode!=="contact"&&o.headerContinuationMode==="contact"){
        const warning=document.createElement("small");warning.className="muted";warning.textContent="Im PDF kann die Kopfzeile ab Seite 2 mehr Kontaktdaten zeigen. In Word muss dafür auch Seite 1 die Kontaktdaten in der Kopfzeile haben.";continuation.append(warning);
      }
    }
    const slider=(key,label,min,max,defaultValue,value,patch,unit="mm",host=block)=>{
      const row=document.createElement("label"),cap=document.createElement("span"),range=document.createElement("input"),reset=document.createElement("button");
      row.className="chrome-option-field";range.type="range";range.min=min;range.max=max;range.step=1;range.id=scope+"-chrome-"+key;range.setAttribute("aria-label",label);
      reset.type="button";reset.className="design-reset";reset.textContent="Standard";
      const update=()=>{const v=value();range.value=v??defaultValue;cap.textContent=label+": "+range.value+" "+unit;reset.disabled=v==null||(!key.endsWith("-height")&&v===defaultValue);};
      range.addEventListener("input",()=>{change(patch(Number(range.value)));update();});
      reset.addEventListener("click",()=>{change(patch(null));update();});row.append(cap,range,reset);host.append(row);update();
    };
    if(o.headerMode!=="none"||(o.headerDifferentFirstPage&&o.headerContinuationMode==="contact")){
      const isContact=o.headerMode==="contact"||o.headerContinuationMode==="contact";
      if(isContact)slider("header-content-offset","Inhalt der Kopfzeile verschieben",-12,12,0,()=>current().headerContentOffsetYMm,v=>({headerContentOffsetYMm:v??0}));
      const defaultHeight=o.headerMode==="contact"?(o.headerTextLayout==="inline"?26:32):4;
      const minimum=o.headerMode==="contact"?(o.headerTextLayout==="inline"?10:18):1;
      slider("header-height","Höhe der Kopfzeile",minimum,80,defaultHeight,()=>current().headerHeightMm,v=>({headerHeightMm:v}));
      slider("header-gap",scope==="cv"?"Abstand zum Seiteninhalt":"Abstand unter der Kopfzeile",0,40,12,()=>current().headerGapMm,v=>({headerGapMm:v??12}));
    }
    if(o.headerMode==="contact"||(o.headerDifferentFirstPage!==false&&o.headerContinuationMode==="contact")){
      const options=document.createElement("div");options.className="chrome-field-grid";block.append(options);
      for(const [key,label] of [["headerShowName","Name integrieren"],["headerShowAddress","Adresse integrieren"],["headerShowPhone","Telefon integrieren"],["headerShowEmail","E-Mail integrieren"]])
        check(key,label,o[key],(v)=>change({[key]:v}),options);
      if(scope==="cv"&&project.cv.design.template==="terracotta"){
        const templateHint=document.createElement("small");templateHint.className="muted";templateHint.textContent="Bei Terracotta stehen Adresse, Telefon und E-Mail wie in der Originalvorlage im Lebenslauf selbst. Die gemeinsame Auswahl gilt weiterhin für das Motivationsschreiben.";block.append(templateHint);
      }
      select("header-separator",o.headerTextLayout==="stacked"?"Trennung innerhalb der Kontaktzeilen":"Trennung der Angaben",[
        ["dot","Mittelpunkt ·"],["slash","Schrägstrich /"],["pipe","Senkrechter Strich |"],["space","Leerraum"]
      ],o.headerInlineSeparator==="icons"?"dot":o.headerInlineSeparator??"dot",v=>change({headerInlineSeparator:v}));
    }
    if(o.headerMode!=="none"){
      const surface=document.createElement("div");surface.className="chrome-option-subblock";block.append(surface);
      const custom=o.headerBackgroundColor!=null||o.headerGradientColor!=null;
      const colorField=(key,label,value,onChange,host)=>{
        const row=document.createElement("label"),input=document.createElement("input");row.className="cv-typography-color";
        row.append(document.createTextNode(label));input.type="color";input.id=scope+"-chrome-"+key;input.setAttribute("aria-label",label);input.value=value;
        input.addEventListener("input",()=>onChange(input.value));row.append(input);host.append(row);
      };
      select("header-background-mode","Hintergrund Kopfzeile",[["template","Wie Vorlage"],["custom","Eigene Farbe"]],custom?"custom":"template",(v,id)=>{
        change(v==="template"?{headerBackgroundColor:null,headerGradientColor:null}:{headerBackgroundColor:o.headerBackgroundColor??"#334155"});redraw(id);
      },surface);
      if(custom){
        colorField("header-color","Hintergrund Kopfzeile erste Farbe",o.headerBackgroundColor??"#334155",v=>change({headerBackgroundColor:v}),surface);
        check("header-gradient","Verlauf mit zweiter Farbe",!!o.headerGradientColor,(v,id)=>{change({headerGradientColor:v?"#ffffff":null});redraw(id);},surface);
        if(o.headerGradientColor)colorField("header-gradient-color","Hintergrund Kopfzeile zweite Farbe",o.headerGradientColor,v=>change({headerGradientColor:v}),surface);
      }
      const text=document.createElement("div");text.className="chrome-option-subblock";block.append(text);
      select("header-text-mode","Schriftfarbe Kopfzeile",[["automatic","Automatisch"],["custom","Eigene Farbe"]],o.headerTextColor?"custom":"automatic",(v,id)=>{
        change({headerTextColor:v==="custom"?o.headerTextColor??"#ffffff":null});redraw(id);
      },text);
      if(o.headerTextColor)colorField("header-text-color","Schriftfarbe Kopfzeile eigene Farbe",o.headerTextColor,v=>change({headerTextColor:v}),text);
      const line=document.createElement("label"),cap=document.createElement("span"),size=document.createElement("input"),reset=document.createElement("button"),note=document.createElement("small");
      line.className="chrome-option-field";size.type="range";size.min=6;size.max=30;size.step=.5;size.id=scope+"-chrome-header-font-size";size.setAttribute("aria-label","Schriftgrösse Kopfzeile");
      reset.type="button";reset.className="design-reset";reset.textContent="Wie Vorlage";note.className="muted";
      const update=()=>{const v=current().headerFontSizePt;size.value=v??14;cap.textContent="Schriftgrösse Kopfzeile: "+size.value+" pt";reset.disabled=v==null;note.textContent=v==null?"Automatisch passend zur Vorlage":"";};
      size.addEventListener("input",()=>{change({headerFontSizePt:Number(size.value)});update();});
      reset.addEventListener("click",()=>{change({headerFontSizePt:null});update();});line.append(cap,size,reset,note);block.append(line);update();
    }
    const footer=document.createElement("div");footer.className="chrome-option-subblock";block.append(footer);
    const footerHeading=document.createElement("strong");footerHeading.textContent="Fusszeile";footer.append(footerHeading);
    select("footer-mode","Fusszeile",[["compact","Kompakte Fusszeile"],["details","Fusszeile mit Angaben"],["none","Keine Fusszeile"]],o.footerMode,(v,id)=>{
      change({footerMode:v,footerHeightMm:null},"Vor Fusszeilenwechsel");redraw(id);
    },footer);
    const footerHint=document.createElement("small");footerHint.className="muted";footerHint.textContent="Kompakt zeigt nur das Farbband. Mit Angaben erscheint dein Name im Lebenslauf und die Beilagenliste auf der letzten Briefseite.";footer.append(footerHint);
    if(o.footerMode!=="none"){
      if(o.footerMode==="details"){
        slider("footer-content-offset","Inhalt der Fusszeile verschieben",-8,8,0,()=>current().footerContentOffsetYMm,v=>({footerContentOffsetYMm:v??0}),"mm",footer);
        select("footer-layout","Anordnung der Angaben",[["inline","Alle Angaben nebeneinander"],["stacked","Alle Angaben untereinander"]],o.footerTextLayout,v=>change({footerTextLayout:v}),footer);
      }
      slider("footer-height","Höhe der Fusszeile",o.footerMode==="details"?4:1,o.footerMode==="details"?40:18,o.footerMode==="details"?10:4,()=>current().footerHeightMm,v=>({footerHeightMm:v}),"mm",footer);
      const custom=o.footerBackgroundColor!=null||o.footerGradientColor!=null;
      const colorField=(key,label,value,onChange,host)=>{
        const row=document.createElement("label"),input=document.createElement("input");row.className="cv-typography-color";
        row.append(document.createTextNode(label));input.type="color";input.id=scope+"-chrome-"+key;input.setAttribute("aria-label",label);input.value=value;
        input.addEventListener("input",()=>onChange(input.value));row.append(input);host.append(row);
      };
      select("footer-background-mode","Hintergrund Fusszeile",[["template","Wie Vorlage"],["custom","Eigene Farbe"]],custom?"custom":"template",(v,id)=>{
        change(v==="template"?{footerBackgroundColor:null,footerGradientColor:null}:{footerBackgroundColor:o.footerBackgroundColor??"#64748b"});redraw(id);
      },footer);
      if(custom){
        colorField("footer-color","Hintergrund Fusszeile erste Farbe",o.footerBackgroundColor??"#64748b",v=>change({footerBackgroundColor:v}),footer);
        check("footer-gradient","Verlauf mit zweiter Farbe",!!o.footerGradientColor,(v,id)=>{change({footerGradientColor:v?"#ffffff":null});redraw(id);},footer);
        if(o.footerGradientColor)colorField("footer-gradient-color","Hintergrund Fusszeile zweite Farbe",o.footerGradientColor,v=>change({footerGradientColor:v}),footer);
      }
      select("footer-text-mode","Schriftfarbe Fusszeile",[["automatic","Automatisch"],["custom","Eigene Farbe"]],o.footerTextColor?"custom":"automatic",(v,id)=>{
        change({footerTextColor:v==="custom"?o.footerTextColor??"#ffffff":null});redraw(id);
      },footer);
      if(o.footerTextColor)colorField("footer-text-color","Schriftfarbe Fusszeile eigene Farbe",o.footerTextColor,v=>change({footerTextColor:v}),footer);
      const row=document.createElement("label"),title=document.createElement("span"),input=document.createElement("input"),reset=document.createElement("button");
      row.className="chrome-option-field";input.type="range";input.min=6;input.max=30;input.step=.5;input.id=scope+"-chrome-footer-font-size";input.setAttribute("aria-label","Schriftgrösse Fusszeile");
      reset.type="button";reset.className="design-reset";reset.textContent="Wie Vorlage";
      const update=()=>{const v=current().footerFontSizePt;input.value=v??(current().footerMode==="details"?8.5:6.5);title.textContent="Schriftgrösse Fusszeile: "+input.value+" pt";reset.disabled=v==null;};
      input.addEventListener("input",()=>{change({footerFontSizePt:Number(input.value)});update();});reset.addEventListener("click",()=>{change({footerFontSizePt:null});update();});row.append(title,input,reset);footer.append(row);update();
    }
    if(o.headerMode!=="none"||o.footerMode!=="none"||o.headerDifferentFirstPage){
      const shared=document.createElement("div");shared.className="chrome-option-subblock";block.append(shared);
      select("shared-font","Schrift in Kopf- und Fusszeile",[["template","Wie Vorlage"],...module.standaloneFontChoices],o.textFont??"template",v=>change({textFont:v==="template"?null:v}),shared);
      check("border-enabled","Rahmen aktiv",o.borderEnabled,(v,id)=>{change({borderEnabled:v,borderOverride:true});redraw(id);},shared);
      const lineHint=document.createElement("small");lineHint.className="muted";lineHint.textContent="Trennlinie unter der Kopfzeile und über der Fusszeile.";shared.append(lineHint);
      if(o.borderEnabled){
        const label=document.createElement("label"),color=document.createElement("input"),reset=document.createElement("button");
        label.className="cv-typography-color";label.append(document.createTextNode("Rahmenfarbe"));color.id=scope+"-chrome-border-color";color.type="color";color.value=o.borderColor??"#64748b";color.setAttribute("aria-label","Rahmenfarbe");
        color.addEventListener("input",()=>{change({borderColor:color.value,borderOverride:true});reset.disabled=false;});label.append(color);shared.append(label);
        reset.type="button";reset.className="design-reset";reset.textContent="Automatisch passend";reset.id=scope+"-chrome-border-color-reset";reset.disabled=!o.borderColor;reset.addEventListener("click",()=>{change({borderColor:null,borderOverride:true});redraw(reset.id);});shared.append(reset);
        const row=document.createElement("label"),caption=document.createElement("span"),range=document.createElement("input"),widthReset=document.createElement("button");
        row.className="chrome-option-field";range.type="range";range.min=.2;range.max=3;range.step=.1;range.id=scope+"-chrome-border-width";range.setAttribute("aria-label","Rahmendicke");
        widthReset.type="button";widthReset.className="design-reset";widthReset.textContent="Standard";
        const update=()=>{range.value=current().borderWidthMm;caption.textContent="Rahmendicke: "+Number(range.value).toFixed(1)+" mm";widthReset.disabled=Number(range.value)===.6;};
        range.addEventListener("input",()=>{change({borderWidthMm:Number(range.value),borderOverride:true});update();});widthReset.addEventListener("click",()=>{change({borderWidthMm:.6,borderOverride:true});update();});row.append(caption,range,widthReset);shared.append(row);update();
      }
    }
    // Only geometry and appearance synchronize: Main stores document-specific
    // content in the individual design even when the shared chrome is active.
    const docContent=()=>project[scope]?.design?.chromeContent??{};
    const patchContent=(patch,reason,input)=>{
      const d=project[scope];const next={...project,[scope]:{...d,design:{...d.design,chromeContent:{...docContent(),...patch}}}};saveLocal(input?updateTypographyValue(next,scope,input):next,"Änderung im Browser gespeichert.",reason?{historyReason:reason}:{});
      refreshPreview();refreshLetterTypeControls();
    };
    for(const [area,caption] of [["header","Inhalt der Kopfzeile"],["footer","Inhalt der Fusszeile"]]){
      const section=document.createElement("div"),title=document.createElement("strong");section.className="chrome-option-subblock";title.textContent=caption;section.append(title);block.append(section);
      for(const [kind,label] of [["Title","Titel anzeigen"],["Text","Eigener Text"]]){
        const key=area+kind,enabled=key+"Enabled",id=area+"-"+kind.toLowerCase();
        const content=docContent();
        check(id+"-enabled",label,content[enabled]===true,(v,focusId)=>{patchContent({[enabled]:v},"Vor Kopf-/Fusstext-Wechsel");redraw(focusId);},section);
        if(content[enabled]!==true)continue;
        const input=document.createElement(kind==="Title"?"input":"textarea");
        if(kind==="Title")input.type="text";else input.rows=2;
        input.id=scope+"-chrome-"+id;input.dataset.dossierFieldId=scope+"."+area+"."+kind.toLowerCase();input.setAttribute("aria-label",caption+": "+(kind==="Title"?"Titel":"Eigener Text"));input.maxLength=kind==="Title"?120:240;
        input.placeholder=kind==="Text"?(area==="header"?"z. B. Bewerbung als Informatiker/in EFZ":"z. B. Referenzen gerne auf Anfrage"):(scope==="cv"?project.cv.data.titel?.trim()||"Lebenslauf":"Motivationsschreiben");
        input.value=content[key]??"";input.addEventListener("input",()=>patchContent({[key]:input.value},undefined,input));section.append(input);
      }
    }
    const textHint=document.createElement("small");textHint.className="muted";textHint.textContent="Text gilt nur für dieses Dokument. Die Sync-Option synchronisiert weiterhin nur Darstellung und Geometrie.";block.append(textHint);
    if(scroll)scroll.scrollTop=top;
    if(focus)document.getElementById(focus)?.focus({preventScroll:true});
  }
  sync.addEventListener("change",()=>{
    saveLocal(module.setStandaloneChromeSync(project,scope,sync.checked),"Änderung im Browser gespeichert.",{historyReason:"Vor gemeinsamer Kopf- und Fusszeile"});
    refreshPreview();refreshLetterTypeControls();redraw(sync.id);
  });
  redraw();
}

function drawPageMargins(panel,scope,module){
  const card=designCard(panel,"Seitenränder & Abstände",scope+"-page-margins");
  card.parentElement.open=false;card.dataset.standalonePageMargins=scope;
  const summary=card.parentElement.querySelector("summary"),badge=document.createElement("small");badge.className="margin-state-badge";summary.append(badge);
  const grid=document.createElement("div");grid.className="margin-control-grid";card.append(grid);
  const inputs={};
  const save=(next,reason)=>{if(next===project)return;saveLocal(next,"Änderung im Browser gespeichert.",reason?{historyReason:reason}:{});refreshPreview();};
  const state=()=>module.standalonePageMarginSettings(project,scope);
  for(const [side,label] of [["top","Oben"],["right","Rechts"],["bottom","Unten"],["left","Links"]]){
    const field=document.createElement("label"),cap=document.createElement("span"),row=document.createElement("span"),value=document.createElement("input"),unit=document.createElement("small");
    field.className="margin-control-field";cap.textContent=label+(scope==="cv"&&side==="bottom"?" (fix)":"");
    row.className="margin-number-input";value.type="number";value.step=.5;value.id=scope+"-page-margin-"+side;value.setAttribute("aria-label","Seitenrand "+label+" in Millimetern");
    unit.textContent="mm";row.append(value,unit);field.append(cap,row);grid.append(field);inputs[side]=value;
    value.disabled=scope==="cv"&&side==="bottom";
    const commit=()=>{const current=state();if(!current)return;const num=Number(value.value),raw=value.value.trim();
      if(!raw||!Number.isFinite(num)||num===current.values[side]){value.value=current.values[side];return;}
      save(module.patchStandalonePageMargin(project,scope,side,num),"Vor Seitenrandänderung");card.syncMarginValues?.(true);
    };
    value.addEventListener("blur",commit);value.addEventListener("keydown",e=>{
      if(e.key==="Enter"){e.preventDefault();value.blur();}
      if(e.key==="Escape"){e.preventDefault();value.value=state()?.values[side]??"";value.blur();}
    });
  }
  const sketch=document.createElement("div"),paper=document.createElement("div"),body=document.createElement("div"),legend=document.createElement("small");
  sketch.className="margin-diagram";paper.className="margin-diagram-paper";body.className="margin-diagram-body";body.setAttribute("aria-hidden","true");paper.append(body);sketch.append(paper,legend);legend.textContent="Tatsächlicher Inhaltsbereich inklusive geschützter Kopf- und Fusszeile.";card.append(sketch);
  const note=document.createElement("small");note.className="muted";note.textContent=scope==="cv"?"Der untere CV-Seitenrand ist fest auf 1 mm gesetzt. Die Abstände der Kopf- und Fusszeile kannst du separat ändern.":"Der Standard unten ist 1 mm. Die Fusszeile behält ihren eigenen Abstand.";card.append(note);
  const reset=document.createElement("button");reset.type="button";reset.className="design-reset";reset.id=scope+"-page-margin-reset";reset.textContent="Vorlage wiederherstellen";
  reset.addEventListener("click",()=>{save(module.resetStandalonePageMargins(project,scope),"Vor Seitenrand-Reset");card.syncMarginValues?.(true);});card.append(reset);
  const cont=document.createElement("div");cont.className="chrome-option-subblock";card.append(cont);
  const rangeLabel=document.createElement("label"),range=document.createElement("input"),contHint=document.createElement("small"),contReset=document.createElement("button"),effective=document.createElement("small");
  range.id=scope+"-continuation-top";range.type="range";range.min=0;range.max=120;range.step=.5;range.setAttribute("aria-label","Oberer Rand ab Seite 2");rangeLabel.htmlFor=range.id;
  contHint.className=effective.className="muted";contHint.textContent="Abstand vom oberen Papierrand zum Inhalt ab Seite 2. Sichtbare Kopfzeilen und Vorlagenrahmen bleiben geschützt.";
  contReset.type="button";contReset.className="design-reset";contReset.id=scope+"-continuation-top-reset";
  range.addEventListener("input",()=>{save(module.patchStandaloneContinuationMargin(project,scope,Number(range.value)));card.syncMarginValues?.(true);});
  contReset.addEventListener("click",()=>{save(module.patchStandaloneContinuationMargin(project,scope,null),"Vor Folgeseitenrand-Reset");card.syncMarginValues?.(true);});
  cont.append(rangeLabel,range,contHint,effective,contReset);
  // Existing controls remain only once in their established cards.
  const jump=document.createElement("button");jump.type="button";jump.className="design-reset";
  jump.textContent=scope==="cv"?"Zusätzlicher Abstand nach der Kopfzeile":"Firma / Lehrbetrieb – vertikale Position";
  jump.addEventListener("click",()=>{const target=document.getElementById(scope==="cv"?"cv-chrome-header-gap":"letter-recipient-offset");if(!target)return;for(let p=target.parentElement;p&&p!==panel;p=p.parentElement)if(p.tagName==="DETAILS")p.open=true;target.focus({preventScroll:true});target.scrollIntoView({block:"nearest",behavior:"instant"});});cont.append(jump);
  card.syncMarginValues=(force=false)=>{
    const current=state();if(!current)return;
    badge.textContent=current.custom?"Eigene Werte":"Vorlage";
    for(const [side,input] of Object.entries(inputs)){
      input.min=current.minimums[side];input.max=current.minimums[side]>80?120:80;
      if(force||document.activeElement!==input)input.value=current.values[side];
    }
    reset.disabled=!current.custom;
    const g=current.geometry;
    Object.assign(body.style,{left:`${Math.max(0,g.left)/210*100}%`,right:`${Math.max(0,g.right)/210*100}%`,top:`${Math.max(0,g.top)/297*100}%`,bottom:`${Math.max(0,g.bottom)/297*100}%`});
    legend.textContent=`Inhaltsbereich: ${Math.round(g.left*10)/10} / ${Math.round(g.top*10)/10} mm (links / oben).`;
    const v=current.continuation??current.continuationDefault;range.value=v;rangeLabel.textContent="Oberer Rand ab Seite 2: "+Number(range.value).toFixed(Number(range.value)%1?1:0)+" mm";
    effective.textContent=Math.abs(current.effectiveTop-v)>.05?"Geschützter Inhaltsbeginn: "+Math.round(current.effectiveTop*10)/10+" mm":"";
    contReset.textContent=(current.continuation===null?"Standard aktiv: ":"Standard: ")+"gleicher Kopfzeilenabstand ("+Math.round(current.continuationDefault*10)/10+" mm)";
    contReset.disabled=current.continuation===null;
  };
  card.syncMarginValues(true);
}

function drawLetterDesign(panel) {
  const restoreScroll=captureDesignScroll(panel);
  const letter=project.letter;
  const pending=document.createElement("p");
  pending.textContent="Gestaltung wird geladen …";
  panel.replaceChildren(pending);
  originalRenderer().then(module=>{
    if (!panel.isConnected || panel.hidden || project.letter!==letter) return;
    panel.replaceChildren();
    drawTemplateChoices(panel,"letter",module.standaloneTemplateChoices,letter.design.template,id=>{
      saveLocal(module.switchStandaloneLetterTemplate(project,id),"Änderung im Browser gespeichert.");
      refreshPreview();
      drawLetterDesign(panel);
    });
    drawLetterMotif(panel);
    drawDossierChrome(panel,"letter",module);
    drawLetterLayout(panel,module);
    drawPageMargins(panel,"letter",module);
    drawPalette(panel,"letter",module);
    drawLetterDocumentColors(panel,module);
    drawTypography(panel,"letter",module,drawLetterDesign);
    drawFreeElementTools(panel,"letter",module);
    refreshLetterTypeControls();
    restoreScroll();
  }).catch(()=>{pending.textContent="Gestaltung konnte nicht geladen werden.";});
}

// Selection and Undo are transient editor state, never part of the portable dossier.
const freeSelections={cover:null,cv:null,letter:null},freeUndo={};
function clearFreeSelections(){for(const scope of ["cover","cv","letter"]){freeSelections[scope]=null;delete freeUndo[scope];}}
function syncCvFreeVisibility(){
  const check=document.querySelector("#cv-free-visibility");
  if(!check)return;
  check.parentElement.hidden=!project.cv?.elements?.length;
  check.checked=!!project.cv?.design?.useElements;
  check.disabled=!project.cv?.elements?.length;
}
function chooseFreeElement(scope,id){
  freeSelections[scope]=id;editorView.selectFreeElement?.(scope,id);
  const tools=document.querySelector("#"+scope+"-element-tools");
  if(id&&tools)tools.parentElement.open=true;
  tools?.refresh?.();
}
async function editFreeElement(scope,action){
  const original=project,revision=loadRevision,module=await originalRenderer();
  if(original!==project||revision!==loadRevision||!project?.[scope])return;
  try{
    const state=module.standaloneElementSettings(project,scope);
    if(action.type==="undo"){
      const saved=freeUndo[scope];if(!saved||saved.revision!==loadRevision||saved.action.template&&saved.action.template!==project.cover?.template)return;
      action=saved.action;delete freeUndo[scope];
    }else if(action.type==="remove"){
      const i=state.fields.findIndex(f=>f.id===action.id),field=state.fields[i];
      if(field){
        const allStyles=scope==="cover"?Object.fromEntries(Object.entries(project.cover.layout??{}).flatMap(([template,styles])=>styles[action.id]?[[template,styles[action.id]]]:[])):undefined;
        const style=scope==="cover"?project.cover.layout?.[project.cover.template]?.[action.id]:scope==="cv"?project.cv.elementStyles?.[action.id]:project.letter.design.freeElements?.styles?.[action.id];
        freeUndo[scope]={revision:loadRevision,action:{type:"restore",field:{...field},index:i,style,allStyles}};
      }else if(scope==="cover"&&state.blocks.some(b=>b.id===action.id)){
        freeUndo[scope]={revision:loadRevision,action:{type:"restore-stock",template:project.cover.template,id:action.id,style:project.cover.layout?.[project.cover.template]?.[action.id]}};
      }
    }
    const result=module.editStandaloneElement(project,scope,action);
    const historyReason=describeFreeElementHistory(state,module.standaloneElementSettings(result.project,scope),action,result.id);
    const message=action.type==="remove"?(state.fields.some(f=>f.id===action.id)?"Element gelöscht. Im Verlauf wiederherstellbar." :"Element ausgeblendet. Im Verlauf wiederherstellbar."):action.type==="add"?"Element hinzugefügt.":"Element im Browser gespeichert.";
    saveLocal(result.project,message,{historyReason});
    refreshPreview();chooseFreeElement(scope,result.id??null);if(scope==="cv")syncCvFreeVisibility();
  }catch(error){announce(error.message);}
}
function renderFillCopyButton(scope){
 const button=document.createElement("button");button.type="button";button.className="design-reset";button.id=scope+"-copy-cover-fill";button.dataset.coverCopyFill="";button.textContent="Freie Elemente vom Titelblatt";button.hidden=!project.cover?.customs?.length;
 button.addEventListener("click",async()=>{
  const revision=loadRevision,module=await originalRenderer();if(revision!==loadRevision||!button.isConnected)return;
  openCoverCopyDialog(scope,button,module.standaloneCoverCopyChoices(project),a=>void editFreeElement(scope,a),scope==="cv"&&!!project.cv.elements?.length&&!project.cv.design.useElements);
 });
 return button;
}
function drawFreeElementTools(panel,scope,module){
  const root=designCard(panel,"Eigene Elemente",scope+"-element-tools");
  root.parentElement.open=!!freeSelections[scope];
  mountFreeElementInspector(root,{scope,getState:()=>{const state=module.standaloneElementSettings(project,scope);return state?{...state,pageCount:preview.querySelectorAll('[data-document="'+scope+'"]').length,
      ...(scope==="cover"?{renderedTextSizes:Object.fromEntries((lastCoverModel?.blocks??[]).filter(b=>b.kind==="text").map(b=>[b.id,b.size]))}:{})}:null;},
    getSelected:()=>freeSelections[scope],choose:id=>chooseFreeElement(scope,id),action:a=>void editFreeElement(scope,a),
    draw:()=>{chooseFreeElement(scope,null);editorView.beginFreeDrawing?.(scope);},
    readImage:async(file,id)=>{const revision=loadRevision,task=readLocalPhoto(file);pendingPhotoReads.add(task);try{const value=await task;return revision===loadRevision&&project?.[scope]?value:null;}finally{pendingPhotoReads.delete(task);}},
    fontChoices:module.standaloneFontChoices,getUndo:()=>freeUndo[scope]?.revision===loadRevision&&(!freeUndo[scope]?.action.template||freeUndo[scope].action.template===project.cover?.template),announce,getCopyChoices:()=>module.standaloneCoverCopyChoices(project)});
}
function drawCoverDesign(panel) {
  const restoreScroll=captureDesignScroll(panel);
  const pending=document.createElement("p");
  pending.textContent="Gestaltung wird geladen …";
  panel.replaceChildren(pending);
  const cover=project.cover;
  const mount=(model,module)=>{
    if (!panel.isConnected || project.cover.template!==cover.template) return;
    const controls=model?.designControls;
    if (!controls) { pending.textContent="Gestaltung konnte nicht geladen werden."; return; }
    panel.replaceChildren();
    const hidden=model.blocks.filter(b=>b.style.hidden&&b.id!=="ortDatum");
    if(hidden.length){
      const card=designCard(panel,"Ausgeblendet","cover-hidden-elements");card.parentElement.open=true;
      for(const block of hidden){
        const button=document.createElement("button");button.type="button";button.textContent=block.label+" einblenden";button.dataset.coverShowBlock=block.id;button.className="design-reset";
        button.addEventListener("click",()=>{
          const active=project.cover,template=active.template,layout=active.layout??{},overrides=layout[template]??{};
          saveLocal({...project,cover:{...active,layout:{...layout,[template]:{...overrides,[block.id]:{...overrides[block.id],hidden:false}}}}},"Element eingeblendet.",{historyReason:"Vor dem Einblenden"});
          lastCoverModel=null;panel.dataset.restoreHiddenFocus="true";refreshPreview();drawCoverDesign(panel);
        });
        card.append(button);
      }
    }
    drawTemplateChoices(panel,"cover",controls.templates,cover.template,id=>{
      const current=project.cover,old=current.colors?.[current.template]??{},next={...current.colors?.[id]};
      for(const key of ["coverPaper","coverInk"]){if(old[key])next[key]=old[key];else delete next[key];}
      updateCover({template:id,colors:{...current.colors,[id]:next}});
      drawCoverDesign(panel);
    });
    function updateCover(patch) {
      saveLocal({...project,cover:{...project.cover,...patch}},"Änderung im Browser gespeichert.");
      refreshPreview();
    }
    drawPalette(panel,"cover",module);
    drawCoverDocumentColors(panel,module);
    drawTypography(panel,"cover",module,drawCoverDesign);
    drawFreeElementTools(panel,"cover",module);
    const metadata=designCard(panel,"PDF-Angaben","cover-pdf-meta");metadata.parentElement.open=false;
    const help=document.createElement("p");help.textContent="Leere Felder werden automatisch gefüllt. Die Angaben stehen in den Dokumentinformationen des PDF.";metadata.append(help);
    const auto=automaticCoverPdfMeta(project.cover.data);
    for(const [key,caption] of PDF_META_FIELDS){
      const label=document.createElement("label"),field=document.createElement("input");field.id="cover-pdf-meta-"+key;field.type="text";label.htmlFor=field.id;label.textContent=caption;
      field.value=project.cover.data.meta?.[key]??"";field.placeholder=auto[key];
      field.addEventListener("input",()=>{const cover=project.cover,data={...cover.data,meta:{...cover.data.meta,[key]:field.value}};saveLocal({...project,cover:{...cover,data}},"Änderung im Browser gespeichert.");});
      metadata.append(label,field);
    }
    restoreScroll();
    if(panel.dataset.restoreHiddenFocus){delete panel.dataset.restoreHiddenFocus;(panel.querySelector("[data-cover-show-block]")??panel.querySelector("[data-cover-template-grid] button[aria-pressed='true']"))?.focus({preventScroll:true});}
  };
  originalRenderer().then(module=>mount(lastCoverModel?.template===cover.template?lastCoverModel:module.modernAuthoredCover(cover),module))
    .catch(()=>{pending.textContent="Gestaltung konnte nicht geladen werden.";});
}

function updateTypographyValue(next,scope,el){
  const id=el.dataset.dossierFieldId;if(!id||!["cv","letter"].includes(scope))return next;
  const existing=Object.values(next.fieldTypography?.[scope]??{}).find(e=>e.fieldId===id);
  return existing?editFieldTypography(next,scope,{...existing,value:el.value},existing.style):next;
}
function render() {
  documents.replaceChildren();refreshLetterTransfer=()=>{};
  refreshPreview();
  download.disabled = project === null;
  if (!project) return;
  workArea.hidden=false;
  for (const [part,title,fields] of schemas) {
    if (!Object.hasOwn(project,part)) continue;
    const section = document.createElement("section");
    const heading = document.createElement("h2");
    heading.textContent = title;
    section.dataset.editorPart=part;
    section.append(heading);
    const grouped=part==="cover";
    const cvGrouped=part==="cv",letterGrouped=part==="letter";
    section.classList.toggle("editor-grouped-form",grouped||cvGrouped||letterGrouped);
    const groups={};
    if(cvGrouped){const warning=document.createElement("p");warning.id="cv-form-page-error";warning.className="letter-form-warning";warning.setAttribute("role","alert");warning.hidden=true;section.append(warning);const advice=document.createElement("p");advice.id="cv-form-layout-warnings";advice.className="letter-form-warning";advice.setAttribute("role","status");advice.hidden=true;section.append(advice);}
    if(letterGrouped){const warning=document.createElement("p");warning.id="letter-form-page-error";warning.className="letter-form-warning";warning.setAttribute("role","alert");warning.hidden=true;section.append(warning);}
    const cards=grouped ? [["application","Bewerbung"],["employer","Firma / Lehrbetrieb"],
      ["person","Persönliche Angaben"],["photo","Foto"],["attachments","Beilagen"]]
      : cvGrouped ? [["person","Persönliche Angaben"],["photo","Foto"]] : letterGrouped ? [["brief","Briefinhalt"],["person","Meine Kontaktdaten"],["employer","Firma / Lehrbetrieb"],["images","Bilder"],["attachments","Beilagen"]] : [];
    for (const [key,title] of cards) {
      const card=document.createElement("details");
      card.className="editor-form-card";
      card.dataset.editorSection="";
      card.open=key==="application" || (cvGrouped && key==="person") || (letterGrouped&&key==="brief");
      const summary=document.createElement("summary");
      if(grouped){const caption=document.createElement("span"),hint=document.createElement("small");caption.textContent=title;caption.className="cover-form-caption";hint.dataset.coverFormHint=key;hint.className="cover-form-hint";summary.append(caption,hint);}
      else if(letterGrouped||cvGrouped){const caption=document.createElement("span"),hint=document.createElement("small");caption.textContent=title;caption.className="cover-form-caption";if(cvGrouped)hint.dataset.cvFormHint=key;else hint.dataset.letterFormHint=key;hint.className="cover-form-hint";summary.append(caption,hint);}
      else summary.textContent=title;
      const body=document.createElement("div");
      body.dataset.editorSectionBody="";
      if (cvGrouped) body.dataset.cvFormGroup=key;
      if (letterGrouped) body.dataset.letterFormGroup=key;
      card.append(summary,body);
      groups[key]=body;
      section.append(card);
      if(letterGrouped&&key==="brief")section.append(renderLetterTransfer(),renderFillCopyButton("letter"));
    }
    if (grouped) {
      groups.application.append(renderCoverTransfer());
      groups.employer.append(coverVisibility("showBetriebOnCover", project.cover.data.showBetriebOnCover === true));
      groups.attachments.append(coverVisibility("showBeilagenOnCover", project.cover.data.showBeilagenOnCover !== false),
        renderCoverAttachments());
      const realign=document.createElement("button");realign.type="button";realign.className="design-reset";realign.id="cover-realign-footer";realign.textContent="Kontakt und Beilagen neu ausrichten";
      const note=document.createElement("p");note.className="editor-form-hint";note.textContent="Nur Position und Grösse dieser beiden Bereiche werden auf die Vorlage zurückgesetzt.";
      realign.addEventListener("click",async()=>{const active=project;try{const module=await originalRenderer();if(project!==active)return;saveLocal(module.realignStandaloneCoverFooter(project),"Kontakt und Beilagen passend zur Vorlage neu ausgerichtet.",{historyReason:"Vor dem Ausrichten von Kontakt und Beilagen"});lastCoverModel=null;refreshPreview();}catch(error){announce(error.message);}});
      groups.attachments.append(realign,note);
    }
    if(letterGrouped){
      if(hasNativePackage)groups.images.append(renderLetterImages());
      const notice=document.createElement("p");notice.id="letter-form-readiness";notice.className="letter-form-warning";notice.setAttribute("role","status");notice.hidden=true;groups.brief.append(notice);
      const label=document.createElement("label");label.className="cover-visibility";
      const check=document.createElement("input");check.type="checkbox";check.id="letter-showBeilagen";check.checked=project.letter.data.showBeilagen!==false;
      check.addEventListener("change",()=>{saveLocal(editLetterAttachments(project,{type:"visibility",value:check.checked}),"Änderung im Browser gespeichert.");refreshPreview();});
      label.append(check,"Im Motivationsschreiben anzeigen");groups.attachments.append(label,renderCoverAttachments("letter"));
    }
    // Keep the same inputs/IDs regardless of editor mode.
    const fieldHost=(key)=> cvGrouped ? groups.person : letterGrouped ? groups[key.startsWith("absender")?"person":key.startsWith("empfaenger")?"employer":"brief"] : !grouped ? section
      : groups[["lehrbetrieb","ansprechperson","betriebAdresse"].includes(key)?"employer":["kicker","beruf","eyebrow","lehrbeginn"].includes(key)?"application":"person"];
    const combinedLetter=part==="letter" && hasNativePackage;
    for (const [label,...path] of fields) {
      if(combinedLetter && ["anrede","gruss","unterschrift"].includes(path[0]))continue;
      const parent = path.slice(0,-1).reduce((obj,key) => obj?.[key], project[part].data);
      if (!parent || typeof parent !== "object" || Array.isArray(parent)) continue;
      const value = parent[path.at(-1)];
      if (value !== undefined && typeof value !== "string") continue;
      const isBody = part === "letter" && path[0] === "text";
      const field = document.createElement(isBody ? "textarea" : "input");
      field.id = [part,...path].join("-");
      const semantic=part==="cv"?(path[0]==="titel"?"cv.documentTitle":cvPersonFieldIds[path.at(-1)]):part==="letter"?letterFieldIds[path[0]]:null;
      if(semantic)field.dataset.dossierFieldId=semantic;
      if (part==="cover") field.placeholder=({beruf:"z. B. Kaufmann/-frau EFZ",kicker:"Bewerbung um eine Lehrstelle als",eyebrow:"Vorgabe der Vorlage",lehrbeginn:"August 2027",betriebAdresse:"Strasse, PLZ Ort"})[path[0]]??"";
      if(part==="cover"&&path[0]==="beruf"){
        const suggestions=document.createElement("datalist");suggestions.id="lehrberufe";field.setAttribute("list",suggestions.id);
        originalRenderer().then(module=>{if(suggestions.isConnected)for(const value of module.standaloneProfessionSuggestions){const option=document.createElement("option");option.value=value;suggestions.append(option);}}).catch(()=>{});
        fieldHost(path[0]).append(suggestions);
      }
      field.value = isBody && typeof parent.importedBody?.text === "string"
        ? parent.importedBody.text : value ?? "";
      const caption = document.createElement("label");
      caption.htmlFor = field.id;
      caption.textContent = label;
      if (cvGrouped) {
        const cell=document.createElement("div");
        cell.dataset.cvPersonalField=path.at(-1);
        cell.append(caption,field);
        if (path.at(-1)==="untertitel") field.placeholder="z. B. Schülerin, 3. Sekundarklasse";
        fieldHost(path[0]).append(cell);
      } else fieldHost(path[0]).append(caption,field);
      if (isBody && hasNativePackage) {
        const bodyLabel=combinedLetter?"Brieftext":label;
        caption.textContent=bodyLabel;
        const format=document.createElement("button");format.type="button";
        format.className="letter-format-start";format.textContent="Text formatieren";
        field.after(format);
        const mount=()=>{
          format.disabled=true;
          // Until the module is loaded, the formatted text remains untouched.
          originalRenderer().then(module=>{
            if(!field.isConnected || !project?.letter)return;
            const editor=createLetterEditor({module,project,label:bodyLabel,
              onEdit:html=>{
                if(!section.isConnected)return;
                const next=module.editStandaloneLetterBody(project,html);
                if(next!==project){saveLocal(next,"Änderung im Browser gespeichert.");refreshPreview();}
              },onError:announce});
            caption.removeAttribute("for");
            field.replaceWith(editor);format.remove();
          }).catch(()=>{format.disabled=false;announce("Textformatierung konnte nicht geladen werden.");});
        };
        format.addEventListener("click",mount);
        if(parent.richTextHtml || combinedLetter) {
          field.readOnly=true;
          mount();
          continue;
        }
      }
      field.addEventListener("input", () => {
        try { saveLocal(updateTypographyValue(setText(project,part,path,field.value),part,field),"Änderung im Browser gespeichert."); refreshPreview(); }
        catch (error) { announce(error.message); }
      });
    }
    if (part === "cover" || (part === "cv" && project.cv.data.person && typeof project.cv.data.person === "object" && !Array.isArray(project.cv.data.person))) {
      (grouped||cvGrouped?groups.photo:section).append(renderPhotoPicker(part));
    }
    if(cvGrouped){
      const options=document.createElement("details");options.className="cv-person-display editor-form-card";options.id="cv-person-display";
      const title=document.createElement("summary");title.textContent="Gestaltung";options.append(title);
      const label=document.createElement("label"),heading=document.createElement("input");
      heading.id="cv-contact-heading";label.htmlFor=heading.id;label.textContent="Überschrift über den Kontaktangaben";
      heading.placeholder="Kontakt";heading.value=project.cv.data.labels?.kontakt??"";
      heading.addEventListener("input",()=>{
        const cv=project.cv;saveLocal({...project,cv:{...cv,data:{...cv.data,labels:{...cv.data.labels,kontakt:heading.value}}}},"Änderung im Browser gespeichert.");refreshPreview();
      });
      options.append(label,heading);
      for(const [key,caption] of [["personalInfoColons","Doppelpunkte anzeigen"],["personalInfoAligned","Gemeinsamer Abstand"]]){
        const l=document.createElement("label"),c=document.createElement("input");l.className="cv-design-toggle";c.id="cv-person-"+key;c.type="checkbox";c.checked=project.cv.design[key]!==false;l.append(c,caption);options.append(l);
        if(key==="personalInfoAligned")l.hidden=!cvPersonalAlignmentSupported(project.cv);
        c.addEventListener("change",()=>{const cv=project.cv;saveLocal({...project,cv:{...cv,design:{...cv.design,[key]:c.checked}}},"Änderung im Browser gespeichert.");refreshPreview();});
      }
      groups.person.append(options,renderCvColumnToggle("kontakt","Persönliche Angaben"));
    }
    if(part==="cv"&&rawModernFreeSupported(project.cv,"person")){
      const box=document.createElement("div");box.className="cv-rubric-options";box.dataset.cvPersonFreeControls="true";
      const field=(label,values,current,change)=>{const l=document.createElement("label"),select=document.createElement("select");l.textContent=label;select.setAttribute("aria-label",label);
        for(const [v,t] of values){const o=document.createElement("option");o.value=String(v);o.textContent=t;select.append(o);}select.value=String(current);
        select.addEventListener("change",()=>change(select.value));l.append(select);return l;};
      const act=(action)=>{try{saveLocal(editCvRubric(project,"person",action),"Persönliche Angaben im Browser gespeichert.",{historyReason:"Vor Positionierung der persönlichen Angaben"});refreshPreview();if(action.type!=="freeBox")draw();}catch(e){announce(e.message);}};
      const draw=()=>{box.replaceChildren();const v=project.cv.data.sectionLayouts?.person??{};
        box.append(field("Positionierung",[["flow","Automatisch"],["free","Frei platzieren"]],v.positioning??"flow",value=>act({type:"positioning",value})));
        box.append(field("Seite",[[1,"Seite 1"],[2,"Seite 2"]],v.page??1,value=>act({type:"page",value:Number(value)})));
        box.append(field("Breite",[["full","Ganze Breite"],["half","Halbe Breite"]],v.width??"full",value=>act({type:"width",value})));
        if(v.positioning!=="free")return;
        const grid=document.createElement("div");grid.className="cv-rubric-free-fields";
        for(const [key,label,min,max] of [["x","Links (mm)",0,210],["y","Oben (mm)",0,297],["widthMm","Breite (mm)",20,190],["heightMm","Mindesthöhe (mm)",10,277]]){
          const l=document.createElement("label"),n=document.createElement("input");n.type="number";n.min=String(min);n.max=String(max);n.step="any";n.value=v[key]??"";n.dataset.rubricFreeField=key;l.textContent=label;l.append(n);grid.append(l);
          n.addEventListener("change",()=>{if(n.reportValidity())act({type:"freeBox",value:{[key]:n.value===""?null:Number(n.value)}});});
        }box.append(grid);
        const reset=document.createElement("button");reset.type="button";reset.textContent="Position & Grösse zurücksetzen";reset.addEventListener("click",()=>act({type:"resetFreeBox"}));box.append(reset);
      };draw();groups.person.append(box);
    }else if(part==="cv"&&project.cv.data.sectionLayouts?.person?.positioning==="free"){
      const reset=document.createElement("button");reset.type="button";reset.textContent="Persönliche Angaben automatisch platzieren";
      reset.addEventListener("click",()=>{
        const data=project.cv.data,person={...data.sectionLayouts.person,positioning:"flow",page:1,width:"full",packing:"rows"};
        saveLocal({...project,cv:{...project.cv,data:{...data,sectionLayouts:{...data.sectionLayouts,person}}}},"Persönliche Angaben im Dokumentfluss platziert.",{historyReason:"Vor automatischer Positionierung"});
        reset.remove();refreshPreview();
      });groups.person.append(reset);
    }
    if (part === "cv") section.append(renderCvTransfer(),renderFillCopyButton("cv"),renderCvRubrics());
    if (grouped) wrapDesignEditor(section,heading,part,drawCoverDesign);
    if (cvGrouped) wrapDesignEditor(section,heading,part,drawCvDesign);
    if (part==="letter") {wrapDesignEditor(section,heading,part,drawLetterDesign);mountLetterContextTypography(groups,section);}
    documents.append(section);
  }
  refreshCoverTransfer();syncCoverFormHints();syncLetterFormHints();syncCvFormHints();
}
function importFailure(error,bulk,fileName){
  const friendly=String(error.message??"Unbekannter Dateifehler")
    .replace("Die Datei enthält kein gültiges JSON.","Die Datei ist beschädigt.")
    .replace("Die Datei ist kein CVCC-Dossier im Format 1.","Diese Datei ist kein unterstütztes Bewerbungsdossier.")
    .replace("Das ZIP enthält keine Dossier-JSON-Dateien.","Die Datei enthält keine Bewerbungsdossiers.")
    .replace("Das ZIP ist beschädigt oder verwendet ein nicht unterstütztes Format.","Die Datei ist beschädigt oder kann nicht geöffnet werden.")
    .replace("Bitte JSON- oder ZIP-Dateien auswählen.","Bitte eine gespeicherte Dossierdatei auswählen.");
  const storageFailure=["AbortError","UnknownError","InvalidStateError","TransactionInactiveError"].includes(error.name);
  const detail=error.name==="QuotaExceededError"?"Der Browser-Speicher ist voll. Sichere deine Dossiers, bevor du Platz freigibst.":(fileName?"«"+fileName+"»: ":"")+(storageFailure?"Der Browser konnte die Datei nicht lokal speichern. Versuche es erneut oder wechsle den Browser.":friendly);
  const result=new Error(detail+" "+(bulk?"Keine der Dateien wurde importiert. ":"")+"Deine bestehenden Dossiers wurden nicht verändert.");
  result.importFailure=true;return result;
}
function showImportError(message){
  if(libraryDialog.open){
    libraryStatus.textContent="Dossier kann nicht geöffnet werden: "+message+" Wähle eine Datei, die du zuvor mit dieser App gesichert hast.";
    libraryStatus.dataset.error="true";
    return;
  }
  const dialog=document.querySelector("#import-error-dialog");
  dialog.querySelector("#import-error-detail").textContent=message;
  if(!dialog.open)dialog.showModal();
}
for(const id of ["import-error-close","import-error-x"])document.querySelector("#"+id).addEventListener("click",()=>document.querySelector("#import-error-dialog").close());
document.querySelector("#import-error-retry").addEventListener("click",()=>{
  document.querySelector("#import-error-dialog").close();input.click();
});
input.addEventListener("change", async () => {
  const files=[...input.files??[]];
  if(!files.length)return;
  // Validate every input before a single durable transaction. A malformed
  // file cannot replace or partially import a batch of existing dossiers.
  await transition(async()=>{
    const bulk=files.length>1||files.some(f=>/\.zip$/i.test(f.name));
    let items;
    try{
      // Single-file JSON retains the original lossless importer and its limits.
      items=bulk?await importDossierFiles(files):[{project:parseProject(await files[0].text())}];
      if(bulk&&!dossierStore)throw new Error("Mehrere Dossiers können in diesem Browser zurzeit nicht geöffnet werden.");
      for(const item of items){
        const next=item.project;
        if(hasNativePackage&&next.cover?.layout&&typeof next.cover.layout==="object"&&Object.keys(next.cover.layout).length){
          const renderer=await originalRenderer();item.project=renderer.migrateStandaloneCoverLayout(next);
        }
        parseProject(JSON.stringify(item.project));
      }
    }catch(error){throw importFailure(error,bulk,bulk?null:files[0].name);}
    const batch=bulk;
    const active=editorView.matchHash();
    if(batch){
      let imported;
      try{imported=await dossierStore.saveBatch(items);}catch(error){throw importFailure(error,true,null);}
      for(const record of imported)pdfAttachments.restoreSelection(record.id,record.project);
      activateStored(imported[0]);
      announce(imported.length+" Dossiers geöffnet.");
      await drawLibrary();
      if(!libraryDialog.open)libraryDialog.showModal();
      delete libraryStatus.dataset.error;
      libraryStatus.textContent=imported.length+" Dossiers hinzugefügt. Wähle ein Dossier zum Bearbeiten.";
    }else{
      const next=items[0].project;
      await createStored(next,"Dossier geöffnet.",active&&Object.hasOwn(next,active)?active:null,{importName:files[0].name});
      if(active&&!Object.hasOwn(next,active))editorView.show(null);
      if(libraryDialog.open)libraryDialog.close();
    }
  });
  if(newDialog.open)newDialog.close();
  input.value="";
});
function saveDownload(blob,filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(()=>URL.revokeObjectURL(url),2000);
}
async function saveProjectJson() {
  if(!project)return;
  // Capture the current dossier before asynchronous metadata lookup; closing
  // a dialog or editing another dossier cannot change the file being saved.
  const snapshot=withDossierTitle(project,activeTitle||(!dossierStore?readDossierTitle(project):"")),id=activeId;
  const filename=activeTitle?portableFileStem(activeTitle)+".json":"cvcc-dossier.json";
  const hashes=id?(await pdfAttachments.exportSelections([id])).get(id):portableAttachmentExclusions(new Set(readPortableAttachmentExclusions(snapshot)));
  saveDownload(new Blob([serializeProject(withPortableAttachmentExclusions(snapshot,hashes??[]))],{type:"application/json"}),filename);
}
download.addEventListener("click",saveProjectJson);
const historyPanel=document.querySelector("#editor-history");
const historyEntries=document.querySelector("#history-entries");
let historyRequest=0;
function historyNote(text){
  const note=document.createElement("p");note.textContent=text;return note;
}
async function drawHistory(){
  const request=++historyRequest,part=workArea.dataset.editorPart,id=activeId;
  if(!historyPanel.open)return;
  historyEntries.replaceChildren(historyNote("Verlauf wird geladen …"));
  if(!dossierStore||!id){historyEntries.replaceChildren(historyNote("Der Verlauf ist in diesem Browser nicht verfügbar."));return;}
  try{
    await flushDossier();
    const versions=await dossierStore.listHistory(id,part);
    if(request!==historyRequest||!historyPanel.open||activeId!==id||workArea.dataset.editorPart!==part)return;
    const heading=document.createElement("h2");heading.textContent="Verlauf ("+versions.length+"/30)";
    historyEntries.replaceChildren(heading,historyNote(versions.length?"Wähle eine Änderung, um zum Stand davor zurückzukehren. "+(part==="letter"?"Deine Bilder bleiben erhalten.":"Dein Foto bleibt erhalten."):"Es gibt noch keine früheren Stände."));
    for(const entry of versions){
      const button=document.createElement("button");button.type="button";button.dataset.historyVersion=entry.id;
      const label=document.createElement("span");label.textContent=entry.label;
      const time=document.createElement("small");time.textContent=new Date(entry.at).toLocaleString("de-CH",{dateStyle:"short",timeStyle:"medium"});
      button.setAttribute("aria-label",entry.label+" – "+time.textContent+": Stand vor dieser Änderung wiederherstellen");
      button.append(label,time);button.addEventListener("click",()=>restoreHistory(id,part,entry.id));
      historyEntries.append(button);
    }
  }catch(error){
    if(request===historyRequest&&historyPanel.open)historyEntries.replaceChildren(historyNote(error.message));
  }
}
historyPanel.addEventListener("toggle",()=>{
  if(historyPanel.open)void drawHistory();
  else{++historyRequest;historyEntries.replaceChildren();}
});
function formDetailsKey(el){if(el.dataset.rubricSettings)return "cv-rubric-settings:"+el.dataset.rubricSettings;if(el.dataset.cvRubric)return "cv-rubric:"+el.dataset.cvRubric;const summary=el.querySelector(":scope > summary");return (summary?.querySelector(".cover-form-caption")?.textContent??summary?.textContent)?.trim().replace(/\s*\(\d+\)$/,"");}
function currentFormState(part){
  const section=documents.querySelector(`[data-editor-part="${part}"]`);
  const scroll=document.querySelector("[data-editor-form-scroll]");
  const details=new Map([...section?.querySelectorAll("details")??[]].map(el=>[formDetailsKey(el),el.open]));
  const tab=section?.querySelector('[data-editor-area-tab][aria-selected="true"]')?.dataset.editorAreaTab;
  return {top:scroll.scrollTop,details,tab};
}
async function restoreFormAfterReplacement(part,previous){
  lastCoverModel=null;render();editorView.show(part);
  const section=documents.querySelector(`[data-editor-part="${part}"]`);
  if(previous.tab==="design"){
    section?.querySelector('[data-editor-area-tab="design"]')?.click();
    await originalRenderer();await Promise.resolve();
  }
  for(const el of section?.querySelectorAll("details")??[]){
    const key=formDetailsKey(el);
    if(previous.details.has(key))el.open=previous.details.get(key);
  }
  document.querySelector("[data-editor-form-scroll]").scrollTop=previous.top;
  updateEditorDownload();
}
async function restoreHistory(id,part,version){
  await transition(async()=>{
    const session=activeSession;
    if(!session||session.id!==id||part!==workArea.dataset.editorPart)throw new Error("Das Dossier wurde gewechselt.");
    const snapshot=await dossierStore.readHistory(id,part,version);
    const next=restoreDocumentHistory(project,part,snapshot);
    const previous=currentFormState(part);
    if(JSON.stringify(next)===JSON.stringify(project)){editorView.show(part);return;}
    session.revision=await dossierStore.save(id,next,session.revision,{historyReason:"Vor Wiederherstellung",requireHistoryPart:part});
    ++loadRevision;++saveSequence;project=next;setSaveState("saved");
    await restoreFormAfterReplacement(part,previous);
    announce("Früherer Stand wiederhergestellt. "+(part==="letter"?"Deine Bilder bleiben erhalten.":"Dein Foto bleibt erhalten."));
  });
}
const contentConfirm=document.querySelector("#editor-content-confirm");
const contentApply=document.querySelector("#editor-content-apply");
let contentChoice=null;
function confirmContent(mode){
  const part=workArea.dataset.editorPart;
  if(!project?.[part])return;
  if(!dossierStore||!activeSession){announce("Der Verlauf ist nicht verfügbar. Dein bisheriger Inhalt bleibt erhalten.");return;}
  const title={cover:"das Titelblatt",cv:"der Lebenslauf",letter:"das Motivationsschreiben"}[part];
  contentChoice={part,mode,id:activeId};
  document.querySelector("#editor-content-question").textContent=(mode==="demo"?"Beispieldaten übernehmen?":"Inhalt leeren?")+" Nur "+title+" wird geändert. Gestaltung, Fotos und andere Dokumente bleiben erhalten. Den bisherigen Stand findest du im Verlauf.";
  contentApply.textContent=mode==="demo"?"Übernehmen":"Leeren";
  contentApply.toggleAttribute("data-danger",mode==="clear");
  contentConfirm.hidden=false;
  contentConfirm.scrollIntoView({block:"nearest",inline:"nearest"});
}
document.querySelector("#editor-demo").addEventListener("click",()=>confirmContent("demo"));
document.querySelector("#editor-clear").addEventListener("click",()=>confirmContent("clear"));
document.querySelector("#editor-content-cancel").addEventListener("click",()=>{
  contentConfirm.hidden=true;
  document.querySelector(contentChoice?.mode==="clear"?"#editor-clear":"#editor-demo").focus({preventScroll:true});
  contentChoice=null;
});
contentApply.addEventListener("click",async()=>{
  if(contentConfirm.hidden||!contentChoice)return;
  const {part,mode,id}=contentChoice;
  contentApply.disabled=true;
  await transition(async()=>{
    if(!dossierStore||!activeSession||id!==activeId||part!==workArea.dataset.editorPart)throw new Error("Das Dossier wurde gewechselt.");
    const module=await originalRenderer(),session=activeSession;
    const next=module.replaceStandaloneContent(project,part,mode);
    const previous=currentFormState(part);
    if(JSON.stringify(next)===JSON.stringify(project)){editorView.show(part);announce("Der Dokumentinhalt ist bereits auf diesem Stand.");return;}
    session.revision=await dossierStore.save(id,next,session.revision,{historyReason:mode==="demo"?"Vor Beispieldaten":"Vor dem Leeren",requireHistoryPart:part});
    ++loadRevision;++saveSequence;project=next;setSaveState("saved");
    await restoreFormAfterReplacement(part,previous);
    announce(mode==="demo"?"Beispieldaten übernommen.":"Dokumentinhalt geleert.");
  });
  contentApply.disabled=false;contentConfirm.hidden=true;contentChoice=null;
  document.querySelector("#editor-menu").focus({preventScroll:true});
});
// Native dialogs already make the background inert. Complete the Tab loop
// inside the active dialog so the keyboard never disappears into browser chrome.
document.addEventListener("keydown",event=>{
  if(event.key!=="Tab"||event.defaultPrevented)return;
  const dialog=event.target.closest?.("dialog[open]");if(!dialog)return;
  const focusable=[...dialog.querySelectorAll("button,input,select,textarea,a[href],summary,[tabindex],[contenteditable=true]")]
    .filter(el=>el.tabIndex>=0&&!el.disabled&&!el.closest("[hidden],[inert]")&&el.getClientRects().length);
  if(!focusable.length)return;
  const first=focusable[0],last=focusable.at(-1),active=document.activeElement;
  if(event.shiftKey&&active===first){event.preventDefault();last.focus({preventScroll:true});}
  else if(!event.shiftKey&&active===last){event.preventDefault();first.focus({preventScroll:true});}
});
const newDialog=document.querySelector("#new-dossier-dialog");
let newDialogTrigger=null;
newDialog.addEventListener("close",()=>{
  const trigger=newDialogTrigger;newDialogTrigger=null;
  trigger?.focus({preventScroll:true});
});
async function startBlankProject(part="cover") {
  await transition(async()=>{
    const next=photoForNewDossier(project,createBlankModernProject());
    await createStored(next,"Leeres Modern-Dossier angelegt.",part);
  });
}
document.querySelector("#editor-menu-reset").addEventListener("click",async()=>{
  const part=workArea.dataset.editorPart,revision=loadRevision;
  if(!project || !part)return;
  try{
    const module=await originalRenderer();
    if(loadRevision!==revision||!project?.[part])return;
    const next=module.resetStandaloneDesign(project,part);
    saveLocal(next,"Gestaltung zurückgesetzt. Eingaben bleiben erhalten.");
    lastCoverModel=null;refreshPreview();
    const panel=document.querySelector("#"+part+"-panel-design");
    if(panel && !panel.hidden) ({cover:drawCoverDesign,cv:drawCvDesign,letter:drawLetterDesign})[part](panel);
  }catch(error){announce(error.message);}
});
async function promptNew(event) {
  const trigger=event?.currentTarget;
  await ready;
  if(project){
    newDialog.toggleAttribute("data-multiple",!!dossierStore);
    const photo=!!(project.cover?.data?.foto||project.cv?.data?.person?.foto);
    const photoNote=photo?" Dein Bewerbungsfoto wird übernommen.":"";
    document.querySelector("#new-dossier-description").textContent=dossierStore
      ?"Dein bisheriges Dossier bleibt gespeichert."+photoNote+" Alle anderen Angaben sind im neuen Dossier leer."
      :"Das neue Dossier ersetzt deinen bisherigen Entwurf."+photoNote+" Sichere ihn vorher, wenn du ihn behalten möchtest.";
    const save=document.querySelector("#new-dossier-save");save.hidden=!!dossierStore;
    const confirm=document.querySelector("#new-dossier-confirm");
    confirm.textContent=dossierStore?"Erstellen":"Ersetzen";
    confirm.toggleAttribute("data-danger",!dossierStore);
    confirm.toggleAttribute("data-primary",!!dossierStore);
    newDialogTrigger=trigger?.id==="new"?document.querySelector("#editor-menu"):trigger;
    newDialog.showModal();
  }else{
    if(libraryDialog.open)libraryDialog.close();
    await startBlankProject();
  }
}
for(const id of ["new","home-new","library-new"])document.querySelector("#"+id).addEventListener("click",promptNew);
document.querySelector("#new-dossier-save").addEventListener("click",saveProjectJson);
for(const id of ["new-dossier-cancel","new-dossier-close"])document.querySelector("#"+id).addEventListener("click",()=>newDialog.close());
document.querySelector("#new-dossier-confirm").addEventListener("click",async()=>{
  if(!newDialog.open)return;
  newDialogTrigger=null;
  newDialog.close();
  if(libraryDialog.open)libraryDialog.close();
  await startBlankProject();
});
const deleteDialog=document.querySelector("#delete-dossier-dialog");
let pendingDelete=null;
for(const id of ["delete-dossier-cancel","delete-dossier-close"])document.querySelector("#"+id).addEventListener("click",()=>deleteDialog.close());
deleteDialog.addEventListener("close",()=>{pendingDelete=null;});
document.querySelector("#delete-dossier-confirm").addEventListener("click",async()=>{
  const action=pendingDelete;pendingDelete=null;deleteDialog.close();
  if(action)await action();
});
function confirmDelete(title,action){
  pendingDelete=action;
  document.querySelector("#delete-dossier-description").textContent="«"+title+"» wird von diesem Gerät gelöscht. Andere Dossiers bleiben erhalten.";
  deleteDialog.showModal();
}
function makeLibraryButton(label,action){
  const button=document.createElement("button");button.type="button";button.textContent=label;
  button.addEventListener("click",action);return button;
}
function drawApplicationStatus(item,onChange){
  const row=document.createElement("div");row.className="library-application-status";
  const label=document.createElement("label");label.className="library-status-label";label.textContent="Status";
  const select=document.createElement("select");select.className="library-status-badge";
  select.setAttribute("aria-label","Bewerbungsstatus: "+item.title);label.append(select);row.append(label);
  let form=null;
  function sync(){
    select.replaceChildren();
    for(const [code,text] of APPLICATION_STATUS_OPTIONS){
      const option=document.createElement("option");option.value=code;option.textContent=text;select.append(option);
    }
    if(item.applicationStatus.code==="custom"){
      const current=document.createElement("option");current.value="custom";current.textContent=item.applicationStatus.label;select.append(current);
    }
    const custom=document.createElement("option");custom.value="custom-edit";custom.textContent=item.applicationStatus.code==="custom"?"Eigenen Status ändern …":"Eigener Status …";select.append(custom);
    select.value=item.applicationStatus.code;select.dataset.status=item.applicationStatus.code;
  }
  function closeForm(focus=false){form?.remove();form=null;sync();if(focus)select.focus({preventScroll:true});}
  async function commit(code,customLabel=""){
    select.disabled=true;
    const ok=await transition(async()=>{
      const session=activeSession?.id===item.id?activeSession:null;
      const result=await dossierStore.changeApplicationStatus(item.id,code,customLabel,session?.revision??item.revision);
      item.revision=result.revision;item.applicationStatus=result.applicationStatus;onChange();
      if(session&&activeSession===session){
        // The current editor remains untouched; subsequent saves/JSON export
        // use the same status and new revision as the durable record.
        session.revision=result.revision;project={...project,applicationStatus:result.stored};
      }
      delete libraryStatus.dataset.error;libraryStatus.textContent="Bewerbungsstatus gespeichert.";
    });
    select.disabled=false;
    if(ok)closeForm(!row.closest("[hidden]"));else sync();
    return ok;
  }
  select.addEventListener("change",async()=>{
    if(select.value!=="custom-edit"){await commit(select.value);return;}
    closeForm();
    form=document.createElement("div");form.className="library-custom-status";
    const field=document.createElement("input");field.type="text";field.maxLength=APPLICATION_STATUS_LABEL_LIMIT;
    field.placeholder="z.B. Schnuppertag vereinbart";field.value=item.applicationStatus.code==="custom"?item.applicationStatus.label:"";
    field.setAttribute("aria-label","Eigener Bewerbungsstatus: "+item.title);field.required=true;
    const fieldLabel=document.createElement("label");fieldLabel.textContent="Eigener Status";fieldLabel.append(field);
    const buttons=document.createElement("div");buttons.className="library-rename-actions";
    const cancel=makeLibraryButton("Abbrechen",()=>closeForm(true));
    const save=makeLibraryButton("Speichern",async()=>{
      field.value=field.value.trim();if(!field.reportValidity())return;
      save.disabled=cancel.disabled=true;
      const ok=await commit("custom",field.value);
      if(!ok){save.disabled=cancel.disabled=false;field.focus({preventScroll:true});}
    });
    save.dataset.primary="";buttons.append(cancel,save);form.append(fieldLabel,buttons);row.append(form);
    field.focus({preventScroll:true});
    field.addEventListener("keydown",event=>{if(event.key==="Enter"){event.preventDefault();save.click();}else if(event.key==="Escape"){event.stopPropagation();closeForm(true);}});
  });
  sync();return {element:row,cancel:()=>closeForm()};
}
const librarySearch=document.querySelector("#library-search"),librarySearchGroup=document.querySelector("#library-search-group"),librarySearchCount=document.querySelector("#library-search-count");
function focusLibraryPencil(id){document.querySelector('[data-dossier-id="'+CSS.escape(id)+'"] .library-pencil')?.focus({preventScroll:true});}
const searchText=value=>String(value??"").normalize("NFD").replace(/\p{Diacritic}/gu,"").toLocaleLowerCase("de-CH");
function filterLibrary(){
  const rows=[...document.querySelectorAll("#library-list .library-row")],query=searchText(librarySearch.value.trim());
  let matches=0;
  for(const row of rows){const match=!query||searchText(row.dataset.searchText).includes(query);row.hidden=!match;if(match)matches++;}
  librarySearchCount.textContent=query?matches+" von "+rows.length+" Dossiers":"";
  document.querySelector("#library-search-clear").disabled=!librarySearch.value;
  const empty=document.querySelector("#library-no-matches");if(empty)empty.hidden=!query||matches>0;
}
librarySearch.addEventListener("input",filterLibrary);
document.querySelector("#library-search-clear").addEventListener("click",()=>{librarySearch.value="";filterLibrary();librarySearch.focus();});
async function drawLibrary(){
  const host=document.querySelector("#library-list");
  const before=host.scrollTop;
  host.replaceChildren();
  const list=await dossierStore.list();
  librarySearchGroup.hidden=list.length<4&&!librarySearch.value;
  libraryDialog.toggleAttribute("data-many",!librarySearchGroup.hidden);
  document.querySelector("#library-count").textContent=list.length===1?"1 Dossier":list.length+" Dossiers";
  document.querySelector("#library-backup").disabled=!list.length;
  if(!list.length){const empty=document.createElement("p");empty.className="library-empty";empty.textContent="Noch keine Dossiers. Erstelle ein neues Dossier oder öffne eine gespeicherte Datei.";host.append(empty);}
  for(const item of list){
    const row=document.createElement("article");row.className="library-row";row.dataset.dossierId=item.id;
    const current=item.id===activeId;row.toggleAttribute("data-active",current);
    const title=document.createElement("strong");
    const identity=document.createElement("span");identity.className="library-identity";
    title.textContent=item.customTitle||item.company||item.job||item.title;
    identity.textContent=item.customTitle?(item.job||item.company?item.automaticTitle:""):(item.company&&item.job&&item.job!==item.company?item.job:"");
    identity.hidden=!identity.textContent;
    const info=document.createElement("small");
    info.textContent=(current?"Aktiv · ":"Zuletzt bearbeitet · ")+new Date(item.updated).toLocaleString("de-CH",{dateStyle:"short",timeStyle:"short"});
    const actions=document.createElement("div");actions.className="library-actions";
    const badge=document.createElement("span");badge.className="library-status-badge library-status-readonly";
    const syncBadge=()=>{badge.textContent=item.applicationStatus.label;badge.dataset.status=item.applicationStatus.code;row.dataset.searchText=[item.title,item.automaticTitle,item.applicationStatus.label].join(" ");if(librarySearch.value)filterLibrary();};
    syncBadge();
    const applicationStatus=drawApplicationStatus(item,syncBadge);
    const editPanel=document.createElement("div");editPanel.className="library-edit-panel";editPanel.id="library-edit-"+item.id;editPanel.hidden=true;
    const pencil=makeLibraryButton("",()=>toggleEdit(editPanel.hidden));
    pencil.className="library-pencil";
    pencil.innerHTML='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 4a2.8 2.8 0 0 1 4 4L8 20l-5 1 1-5z"/><path d="m13 7 4 4"/></svg>';
    pencil.setAttribute("aria-controls",editPanel.id);
    function toggleEdit(show){
      editPanel.hidden=!show;badge.hidden=show;
      pencil.setAttribute("aria-expanded",String(show));
      const description=(show?"Bearbeitung schliessen: ":"Dossier bearbeiten: ")+item.title;
      pencil.setAttribute("aria-label",description);pencil.title=description;
      if(!show){
        editPanel.querySelector(".library-rename")?.remove();
        actions.hidden=applicationStatus.element.hidden=false;
        applicationStatus.cancel();
      }
    }
    toggleEdit(false);
    const open=makeLibraryButton(current?"Weiterbearbeiten":"Öffnen",async()=>{
      if(current){libraryDialog.close();if(!editorView.matchHash())focusPart(["cover","cv","letter"].find(part=>Object.hasOwn(project,part)));return;}
      await transition(async()=>{
        const selected=await dossierStore.select(item.id,{validateEditor:true});
        if(!selected)throw new Error("Dieses Dossier wurde bereits gelöscht.");
        activateStored(selected);libraryDialog.close();announce("Gespeichertes Dossier geladen.");
        if(!editorView.matchHash())focusPart(["cover","cv","letter"].find(part=>Object.hasOwn(project,part)));
      });
    });
    open.className="library-open";open.setAttribute("aria-label",(current?"Weiterbearbeiten: ":"Öffnen: ")+item.title);
    const content=document.createElement("span");content.className="library-card-content";
    const metadata=document.createElement("span");metadata.className="library-card-meta";metadata.append(info,badge);
    content.append(title,identity,metadata);
    const indicator=document.createElement("span");indicator.setAttribute("aria-hidden","true");indicator.textContent="›";
    open.replaceChildren(content,indicator);
    actions.append(makeLibraryButton("Name ändern",()=>{
      if(row.querySelector(".library-rename"))return;
      const form=document.createElement("div");form.className="library-rename";
      const field=document.createElement("input");field.value=item.customTitle;field.placeholder=item.automaticTitle;
      field.maxLength=150;field.setAttribute("aria-label","Dossiername");
      const label=document.createElement("label");label.textContent="Dossiername";label.append(field);
      const buttons=document.createElement("div");buttons.className="library-rename-actions";
      const cancel=makeLibraryButton("Abbrechen",()=>{form.remove();actions.hidden=applicationStatus.element.hidden=false;pencil.focus({preventScroll:true});});
      const save=makeLibraryButton("Speichern",async()=>{
        await transition(async()=>{await dossierStore.rename(item.id,field.value);if(item.id===activeId)activeTitle=field.value.trim().slice(0,150);await drawLibrary();focusLibraryPencil(item.id);delete libraryStatus.dataset.error;libraryStatus.textContent="Dossiername gespeichert.";});
      });save.dataset.primary="";
      buttons.append(cancel,save);form.append(label,buttons);
      actions.hidden=applicationStatus.element.hidden=true;editPanel.append(form);field.focus({preventScroll:true});
      field.addEventListener("keydown",event=>{if(event.key==="Enter"){event.preventDefault();save.click();}else if(event.key==="Escape"){event.stopPropagation();cancel.click();}});
    }),makeLibraryButton("Kopie",async()=>{
      await transition(async()=>{
        const selected=await dossierStore.read(item.id);
        if(!selected)throw new Error("Dieses Dossier wurde bereits gelöscht.");
        parseProject(JSON.stringify(selected.project));
        await createStored(resetApplicationStatus(selected.project),"Dossier kopiert.",undefined,{title:item.title+" (Kopie)",copySelectionFrom:item.id});
        await drawLibrary();focusLibraryPencil(activeId);delete libraryStatus.dataset.error;libraryStatus.textContent="Dossier kopiert.";
      });
    }),makeLibraryButton("Löschen",()=>{
      confirmDelete(item.title,()=>transition(async()=>{
        await dossierStore.remove(item.id);pdfAttachments.forgetSelection(item.id);
        if(current){
          const remaining=await dossierStore.list();
          let next=null;
          for(const entry of remaining){
            try{next=await dossierStore.select(entry.id,{validateEditor:true});if(next)break;}catch{}
          }
          activateStored(next);
          if(!next){editorView.show(null);workArea.hidden=false;}
        }
        await drawLibrary();await updateLibraryCount();delete libraryStatus.dataset.error;libraryStatus.textContent="Dossier gelöscht.";
      }));
    }));
    const heading=document.createElement("div");heading.className="library-row-heading";heading.append(open,pencil);
    editPanel.append(applicationStatus.element,actions);
    row.append(heading,editPanel);host.append(row);
  }
  const noMatches=document.createElement("p");noMatches.id="library-no-matches";noMatches.hidden=true;noMatches.textContent="Keine passenden Dossiers gefunden.";host.append(noMatches);
  filterLibrary();host.scrollTop=before;
  await updateLibraryCount();
}
async function openLibrary(trigger) {
  await ready;
  if(!dossierStore||libraryDialog.open)return;
  librarySearch.value="";libraryStatus.textContent="";delete libraryStatus.dataset.error;
  try{await flushDossier();await drawLibrary();libraryDialog.showModal();}
  catch(error){announce(error.message);return;}
  libraryDialog.addEventListener("close",()=>(trigger.id==="editor-library"?document.querySelector("#editor-menu"):trigger).focus({preventScroll:true}),{once:true});
}
for(const id of ["home-library","editor-library"]){
  const trigger=document.querySelector("#"+id);trigger.addEventListener("click",()=>openLibrary(trigger));
}
document.querySelector("#library-close").addEventListener("click",()=>libraryDialog.close());
document.querySelector("#library-import").addEventListener("click",()=>input.click());
document.querySelector("#library-backup").addEventListener("click",async()=>{
  await transition(async()=>{
    const entries=await dossierStore.list();
    if(!entries.length){libraryStatus.textContent="Noch keine Dossiers zum Sichern.";return;}
    const items=[],selections=await pdfAttachments.exportSelections(entries.map(e=>e.id));
    for(const entry of entries){
      const record=await dossierStore.read(entry.id);
      if(!record)throw new Error("Ein Dossier wurde während der Sicherung geändert. Bitte erneut versuchen.");
      items.push({title:entry.title,project:withPortableAttachmentExclusions(withDossierTitle(record.project,record.title??""),selections.get(entry.id)??[])});
    }
    saveDownload(await exportDossierZip(items),"cvcc-dossiers-"+new Date().toISOString().slice(0,10)+".zip");
    delete libraryStatus.dataset.error;libraryStatus.textContent=items.length+" Dossiers gesichert. PDF-Beilagen kannst du separat unter «Meine Beilagen» sichern.";
  });
});
docx.addEventListener("click", () => {
  if (docx.disabled) return;
  try {
    const bytes = createModernTextDocx(project);
    saveDownload(new Blob([bytes],{type:DOCX_MIME}),"cvcc-modern-textentwurf.docx");
  } catch (error) { announce(error.message); }
});
const exportDialog=document.querySelector("#export-dialog");
const exportOptions=[...exportDialog.querySelectorAll("[data-export-format]")];
const exportClose=exportDialog.querySelector("#export-close");
const exportSubmit=exportDialog.querySelector("#export-submit");
const exportPrint=exportDialog.querySelector("#export-print");
const exportError=exportDialog.querySelector("#export-error");
const exportCheck=exportDialog.querySelector("#export-check-label");
const labels={pdf:["PDF herunterladen","PDF wird erstellt…"],docx:["DOCX herunterladen","DOCX wird erstellt…"]};
let exportFormat="pdf",exportChoice="pdf",exportScope="dossier",editorExportPart;
const formatForChoice=choice=>choice==="pdf-with-attachments"?"pdf":choice;
const wantsAttachments=()=>exportScope==="dossier"&&exportChoice==="pdf-with-attachments";
function selectExportChoice(choice){exportChoice=choice;exportFormat=formatForChoice(choice);if(wantsAttachments())exportDialog.querySelector("#pdf-attachments").open=true;}
const scopePanel=exportDialog.querySelector("#export-scope");
const scopePart=exportDialog.querySelector("#export-part"),scopeAll=exportDialog.querySelector("#export-all");
const exportSaveDraft=exportDialog.querySelector("#export-save-draft");
const docLabels=partLabels;
const busy=()=>pdfBusy||nativeBusy;
const exportItems=document.querySelector("#export-check-items"),draftNotice=document.querySelector("#export-advisory-text");
let exportGeneration=0,exportChecks=new Map();
const pdfAttachments=connectPdfAttachments(exportDialog.querySelector("#pdf-attachments"),()=>syncExportDialog(),storageKey,saveDownload);
function invalidateExportChecks(){
  exportGeneration++;exportChecks.clear();
}
function technicalReady(format,scope=exportScope){return !!exportAvailability[scope]?.[format];}
function canExport(format,scope=exportScope){return technicalReady(format,scope)&&contentAllows(scope);}
function checkKey(scope,format){return scope+":"+format;}
function checkFor(scope,format){return exportChecks.get(checkKey(scope,format));}
function isDraftScope(scope){
  const d=dossierReadiness;
  if(!d)return false;
  return scope==="dossier"?!d.complete:scope==="letter"?!d.letter.readyToSend:!d.content[scope];
}
function basicExportIssue(scope){
  if(!project)return "Öffne oder erstelle zuerst ein Dossier.";
  if(scope==="dossier"){
    const absent=Object.keys(docLabels).filter(k=>!project[k]).map(k=>docLabels[k]);
    if(absent.length)return "Dieses Dossier enthält nicht alle Dokumente. Öffne ein vorhandenes Dokument im Editor und lade es einzeln herunter.";
  }else if(!project[scope])return docLabels[scope]+" ist in diesem Dossier nicht vorhanden.";
  return "";
}
function currentLayoutIssue(scope){
  const includes=k=>scope==="dossier"||scope===k;
  if(includes("cv")&&!cvPagesNote.hidden)return cvPagesNote.textContent;
  const letterPagesNote=document.querySelector("#letter-pages-note");
  if(includes("letter")&&!letterPagesNote.hidden)return letterPagesNote.textContent;
  if(["cv","letter"].some(k=>includes(k)&&missingFreeElements[k]?.length))
    return "Ein eigenes Element ist einer nicht vorhandenen Seite zugeordnet. Korrigiere die Seitenzuordnung.";
  return "";
}
async function nativeExportBlob(selected,part,root=preview,compatibilityWarnings){
  const module=await originalRenderer();await document.fonts.ready;
  let source=selected;
  if(part){
    const blank=createBlankModernProject();
    source={...selected};
    for(const sibling of ["cover","cv","letter"])if(sibling!==part&&!technicalReady("docx",sibling))source[sibling]=blank[sibling];
  }
  return module.renderModernSidebarProbe(source,measureStudioCvRail(root.querySelector('[data-document="cv"][data-template="studio"]')),part,measureExplicitCvContinuation(root),part==="cover"||part==="cv"?undefined:await measureLetterColumns(root),part==="cover"||part==="cv"||(!module.needsStandaloneLetterRoleFlow(source)&&!module.needsStandalonePlainLetterWrap(source))?undefined:await measureLetterRoleFlow(root),part==="cover"||(!module.needsStandaloneContactHeaders(source)&&root.querySelectorAll('[data-document="cv"]').length<=2)?undefined:await measureContactHeaders(root),part==="cover"||!module.needsStandaloneFooters(source)?undefined:await measureDossierFooters(root),module.captureStandaloneFreeElements(root),compatibilityWarnings,part==="cover"||part==="letter"?undefined:await measureCvPracticeRubric(root));
}
// For the selected snapshot and scope, measure the actual PDF page jobs or
// prepare the actual editable Word document. No file is downloaded by a
// check. Stale results can never re-enable the download or be reused.
function ensureExportCheck(scope,format){
  const existing=checkFor(scope,format);if(existing)return existing.promise??Promise.resolve(existing);
  if(!canExport(format,scope))return Promise.resolve({state:"blocked",message:basicExportIssue(scope)||"Diese Vorlage ist für das gewählte Format nicht verfügbar."});
  const generation=exportGeneration,selected=project,part=scope==="dossier"?undefined:scope;
  const entry={state:"pending",message:"Layout wird geprüft…"};
  exportChecks.set(checkKey(scope,format),entry);
  const current=()=>generation===exportGeneration&&selected===project;
  entry.promise=(async()=>{
    try{
      await freePreviewReady;
      if(!current())return {state:"stale"};
      const issue=currentLayoutIssue(scope);
      if(issue)throw Object.assign(Error(issue),{code:"physical-overflow",userFacing:true});
      let result;
      if(format==="pdf"){
        const {inspectBrowserPdf}=await import("./browser-pdf.mjs");
        if(!current())return {state:"stale"};
        result=await inspectBrowserPdf(preview,part);
      }else{
        // A proven physical overflow of the shared authored page is unsafe
        // in both formats. PDF-only implementation limitations are not.
        if(technicalReady("pdf",scope)){
          const pdfCheck=await ensureExportCheck(scope,"pdf");
          if(!current())return {state:"stale"};
          if(pdfCheck.code==="physical-overflow")throw Object.assign(Error(pdfCheck.message),{code:pdfCheck.code});
        }
        // Try the exact native layout first. Word-only limitations are not
        // a reason to take away a normal editable download.
        try{result={blob:await nativeExportBlob(selected,part)};}
        catch(nativeError){
          if(!current())return {state:"stale"};
          const specific=/Bilddeckkraft|Hintergrundebene für freien Text|mehrzeilige freie Textpillen/.test(String(nativeError?.message??""));
          if(specific){
            const warnings=[];
            try{result={blob:await nativeExportBlob(selected,part,preview,warnings),warnings};}
            catch{/* Use the content-preserving flow below. */}
          }
          if(!current())return {state:"stale"};
          if(!result){
            const renderer=await originalRenderer();
            if(!current())return {state:"stale"};
            result={blob:await renderer.renderStandaloneFlowWord(preview,part,dossierPdfMeta(selected,part)),
              warnings:["Word übernimmt die Inhalte und Bilder in einem einfacheren Layout. Prüfe die Darstellung vor dem Versenden."]};
          }
        }
      }
      if(!current())return {state:"stale"};
      Object.assign(entry,{state:"ready",...(format==="pdf"?{counts:result.counts}:{blob:result.blob,warnings:result.warnings??[]}),
        message:format==="pdf"?"A4-Seiten geprüft.":"Bearbeitbare Word-Datei vorbereitet."});
    }catch(error){
      if(!current())return {state:"stale"};
      Object.assign(entry,{state:"blocked",message:exportFailureMessage(error,format,{trusted:error?.userFacing===true,otherReady:checked(scope,format==="pdf"?"docx":"pdf"),otherBlocked:checkFor(scope,format==="pdf"?"docx":"pdf")?.state==="blocked"}),code:error?.code});
    }finally{if(current()){if((entry.state==="blocked"||entry.warnings?.length)&&exportDialog.open&&scope===exportScope&&format===exportFormat)exportDialog.querySelector(".export-check").open=true;syncExportDialog();}}
    return entry;
  })();
  syncExportDialog();return entry.promise;
}
function prepareExportChecks(){
  if(!exportDialog.open||busy())return;
  if(canExport("pdf"))void ensureExportCheck(exportScope,"pdf");
  // Word preparation does real native model validation. Start it when the
  // user selects Word, not on every PDF dialog / phone edit.
  if(exportFormat==="docx"&&canExport("docx"))void ensureExportCheck(exportScope,"docx");
}
function checked(scope,format){return checkFor(scope,format)?.state==="ready";}
function canSubmit(format,scope=exportScope){
  return canExport(format,scope)&&checked(scope,format);
}
function optionStatus(choice){
  const format=formatForChoice(choice);
  if(!canExport(format))return basicExportIssue(exportScope)||"Diese Vorlage ist für dieses Format nicht verfügbar.";
  const c=checkFor(exportScope,format);
  if(c?.state==="blocked")return c.message;
  if(c?.state==="pending")return "Layout wird geprüft…";
  if(c?.state==="ready"){
    if(format!=="pdf")return c.warnings?.length?"Bereit · Gestaltung kann abweichen":"Bereit";
    const n=Object.values(c.counts).reduce((a,b)=>a+b,0),extra=choice==="pdf-with-attachments"?pdfAttachments.state().pages:0;return choice==="pdf-with-attachments"&&pdfAttachments.state().loading?"Beilagen werden geladen…": "Bereit · "+(n+extra)+" "+(n+extra===1?"Seite":"Seiten")+(extra?" inkl. Beilagen":choice==="pdf-with-attachments"?" · Keine Beilagen ausgewählt":"");
  }
  return "";
}
function renderExportCheck(){
  const rows=[];
  const add=(severity,text)=>rows.push({severity,text});
  const d=dossierReadiness;
  if(d){
    if(exportScope==="dossier")for(const k of Object.keys(docLabels))if(!project?.[k])add("blocked",docLabels[k]+": nicht vorhanden. Lade ein vorhandenes Dokument einzeln herunter.");else if(!d.content[k])add("advisory",docLabels[k]+": noch nicht ausgefüllt.");
    if((exportScope==="dossier"||exportScope==="letter")&&d.letter.started&&!d.letter.readyToSend)
      add("advisory","Motivationsschreiben noch nicht versandbereit: "+joinMissing(d.letter.missing)+" ergänzen.");
    if(exportScope!=="dossier"&&!d.content[exportScope])add(project?.[exportScope]?"advisory":"blocked",docLabels[exportScope]+": noch leer.");
    if((exportScope==="dossier"||exportScope==="cv")&&d.coverChanged)add("advisory","Titelblatt seit der letzten Übernahme in den Lebenslauf verändert.");
  }else add("pending","Vollständigkeit wird geprüft.");
  if(exportScope==="dossier"||exportScope==="cv")for(const message of cvLayoutWarnings)add("advisory",message);
  const layout=currentLayoutIssue(exportScope);if(layout)add("blocked",layout);
  if(wantsAttachments()){const state=pdfAttachments.state();if(state.count)add("ready",state.count+(state.count===1?" PDF-Beilage":" PDF-Beilagen")+" · "+state.pages+(state.pages===1?" Seite wird":" Seiten werden")+" angehängt.");}
  for(const [format,label] of [["pdf","PDF"],["docx","Word (DOCX)"]]){
    if(!contentAllows(exportScope))continue;
    if(!technicalReady(format,exportScope)){add("blocked",label+": Diese Vorlage ist für dieses Format nicht verfügbar.");continue;}
    const c=checkFor(exportScope,format);
    if(c?.state==="blocked")add("blocked",label+": "+c.message);
    else if(c?.state==="ready"){
      const counts=format==="pdf"?Object.entries(c.counts).filter(([,count])=>count).map(([part,count])=>docLabels[part]+": "+count+" "+(count===1?"Seite":"Seiten")):[];
      add("ready",label+": "+c.message+(counts.length?" "+counts.join(" · "):""));
      for(const text of new Set(c.warnings??[]))add("advisory",label+": "+text);
    }else add(c?.state==="pending"?"pending":"note",label+": "+(c?.state==="pending"?"Layout wird geprüft.":"Wird bei Auswahl geprüft."));
  }
  const fingerprint=JSON.stringify(rows);
  if(exportItems.dataset.rows!==fingerprint){
    exportItems.dataset.rows=fingerprint;
    exportItems.replaceChildren(...rows.map(({severity,text})=>{const li=document.createElement("li");li.dataset.severity=severity;li.textContent=text;return li;}));
  }
  const blocked=rows.filter(r=>r.severity==="blocked").length,advisory=rows.filter(r=>r.severity==="advisory").length;
  exportCheck.textContent=busy()?"Datei wird erstellt…":blocked?`Export prüfen · ${blocked} ${blocked===1?"Punkt":"Punkte"}`:advisory?`Export prüfen · ${advisory} ${advisory===1?"Hinweis":"Hinweise"}`:rows.some(r=>r.severity==="pending")?"Export wird geprüft…":rows.some(r=>r.severity==="note")?"Export prüfen":"Export geprüft";
}
function syncExportDialog() {
  if (!exportDialog.open) return;
  scopePart.disabled=busy()||!editorExportPart||!project?.[editorExportPart];
  scopeAll.disabled=busy()||!contentAllows("dossier");
  scopePart.setAttribute("aria-pressed",String(exportScope!=="dossier"));
  scopeAll.setAttribute("aria-pressed",String(exportScope==="dossier"));
  const focusedOption=exportOptions.find(option=>document.activeElement===option);
  exportOptions.forEach(option=>{
    const choice=option.dataset.exportFormat,format=formatForChoice(choice);
    option.hidden=choice==="pdf-with-attachments"&&exportScope!=="dossier";
    option.disabled=option.hidden||busy()||!canExport(format)||checkFor(exportScope,format)?.state==="blocked";
    option.setAttribute("aria-checked",String(choice===exportChoice));
    option.tabIndex=choice===exportChoice&&!option.disabled?0:-1;
    option.querySelector("[data-export-note]").textContent=
      (format==="pdf"?pdfBusy:nativeBusy)?"Wird erstellt…":optionStatus(choice);
  });
  if(!exportOptions.some(option=>option.tabIndex===0)){
    const first=exportOptions.find(option=>!option.disabled);if(first)first.tabIndex=0;
  }
  if(focusedOption?.disabled)(exportOptions.find(option=>!option.disabled)??exportClose).focus({preventScroll:true});
  draftNotice.hidden=!isDraftScope(exportScope)||!contentAllows(exportScope);
  draftNotice.textContent="Entwurf: Angaben fehlen noch. Fehlende Angaben verhindern den Download nicht.";
  const attachmentState=pdfAttachments.state(),includeAttachments=wantsAttachments()&&canExport("pdf");
  pdfAttachments.sync({available:includeAttachments,include:includeAttachments,busy:busy()});
  exportSubmit.disabled=busy()||!canSubmit(exportFormat)||(includeAttachments&&attachmentState.loading);
  exportSubmit.textContent=includeAttachments&&attachmentState.count&&!pdfBusy?"PDF mit Beilagen herunterladen":labels[exportFormat][(exportFormat==="pdf"?pdfBusy:nativeBusy)?1:0];
  exportClose.disabled=busy();
  exportPrint.disabled=busy()||!canSubmit("pdf");
  exportPrint.textContent=exportScope==="dossier"&&attachmentState.count?"Drucken ohne Beilagen":"Drucken";
  exportSaveDraft.disabled=busy()||!project;
  renderExportCheck();
}
let exportTrigger=homeDownload;
function openExport(trigger) {
  if(trigger.disabled||exportDialog.open)return;
  exportTrigger=trigger;
  editorExportPart=trigger===homeDownload?undefined:workArea.dataset.editorPart;
  scopePanel.hidden=!editorExportPart;
  scopePart.textContent=docLabels[editorExportPart]??"Dieses Dokument";
  // Keep the existing full-dossier default for a complete project. For an
  // imported single document, open directly on that document instead.
  exportScope=editorExportPart&&!dossierReadiness?.complete?editorExportPart:contentAllows("dossier")?"dossier":editorExportPart??Object.keys(docLabels).find(k=>contentAllows(k))??"dossier";
  selectExportChoice(canExport("pdf")||!canExport("docx")?"pdf":"docx");
  exportDialog.querySelector(".export-check").open=isDraftScope(exportScope)||!contentAllows(exportScope);
  exportError.hidden=true;
  exportError.textContent="";
  pdfAttachments.reset();
  exportDialog.showModal();
  syncExportDialog();prepareExportChecks();
  void pdfAttachments.begin(activeId);
}
homeDownload.addEventListener("click",()=>openExport(homeDownload));
function changeExportScope(scope){
  if(busy())return;
  if(!scope)return;
  exportScope=scope;selectExportChoice(canExport("pdf")||!canExport("docx")?"pdf":"docx");
  exportDialog.querySelector(".export-check").open=isDraftScope(exportScope)||!contentAllows(exportScope);
  exportError.hidden=true;exportError.textContent="";syncExportDialog();prepareExportChecks();
}
scopePart.addEventListener("click",()=>changeExportScope(editorExportPart));
scopeAll.addEventListener("click",()=>changeExportScope("dossier"));
exportSaveDraft.addEventListener("click",()=>{if(!busy()&&project){saveProjectJson();exportDialog.close();}});
for (const option of exportOptions) option.addEventListener("click",()=>{
  selectExportChoice(option.dataset.exportFormat);
  syncExportDialog();prepareExportChecks();
});
exportDialog.querySelector(".export-formats").addEventListener("keydown",event=>{
  if (!["ArrowDown","ArrowRight","ArrowUp","ArrowLeft","Home","End"].includes(event.key)) return;
  const available=exportOptions.filter(option=>!option.disabled);
  if (!available.length) return;
  event.preventDefault();
  const index=available.indexOf(document.activeElement);
  const direction=/Down|Right/.test(event.key)?1:-1;
  const next=event.key==="Home"?available[0]:event.key==="End"?available.at(-1)
    :available[(index+direction+available.length)%available.length];
  selectExportChoice(next.dataset.exportFormat);
  syncExportDialog();prepareExportChecks();
  next.focus({preventScroll:true});
});
exportClose.addEventListener("click",()=>{ if (!busy()) exportDialog.close(); });
exportDialog.addEventListener("cancel",event=>{ if (busy()) event.preventDefault(); });
exportDialog.addEventListener("close",()=>{pdfAttachments.reset();invalidateExportChecks();exportTrigger.focus({preventScroll:true});});
let backdropPress=false;
exportDialog.addEventListener("pointerdown",event=>{ backdropPress=event.target===exportDialog; });
exportDialog.addEventListener("click",event=>{
  if (event.target===exportDialog&&backdropPress&&!busy()) exportDialog.close();
  backdropPress=false;
});
async function printChecked(scope){
  const selected=project,result=await ensureExportCheck(scope,"pdf");
  if(selected!==project||result.state!=="ready"){if(result.message)announce(result.message);return;}
  if(exportDialog.open)exportDialog.close();
  requestPrint(scope==="dossier"?undefined:scope);
}
exportPrint.addEventListener("click",()=>{if(!exportPrint.disabled)void printChecked(exportScope);});
exportSubmit.addEventListener("click",()=>void runExport(exportFormat,true,exportScope,wantsAttachments()));
browserPdf.addEventListener("click",()=>void runExport("pdf",false,"dossier"));
nativeDocx.addEventListener("click",()=>void runExport("docx",false,"dossier"));
async function runExport(format,fromDialog,scope="dossier",includeAttachments=false) {
  if (busy()||!canExport(format,scope)||(fromDialog&&!canSubmit(format,scope))) return;
  const part=scope==="dossier"?undefined:scope;
  const selected=project;
  const revision=loadRevision;
  const pdf=format==="pdf";
  const append=includeAttachments?pdfAttachments.selection():[];
  if(includeAttachments&&pdfAttachments.state().loading)return;
  if (pdf) pdfBusy=true;
  else nativeBusy=true;
  browserPdf.disabled=nativeDocx.disabled=true;
  homeDownload.disabled=true;
  editorView.setDownloadEnabled(false);
  exportError.hidden=true;
  announce(pdf?"PDF wird im Browser erstellt …":"Word-Dossier wird im Browser erstellt …");
  syncExportDialog();
  let success=false;
  try {
    if(includeAttachments){
      try{if(!await pdfAttachments.verifySelection(append))return;}
      catch(error){throw Object.assign(error,{userFacing:true});}
    }
    const check=await ensureExportCheck(scope,format);
    if(selected!==project||revision!==loadRevision)return;
    if(check.state!=="ready")throw Object.assign(Error(check.message??"Die Exportansicht wurde geändert. Bitte erneut prüfen."),{userFacing:true});
    let blob;
    if(pdf){
      const {renderBrowserPdf}=await import("./browser-pdf.mjs");
      if(selected!==project||revision!==loadRevision)return;
      blob=await renderBrowserPdf(preview,part,dossierPdfMeta(selected,part));
      if(append.length&&selected===project&&revision===loadRevision){
        try{blob=await pdfAttachments.append(blob,append);}
        catch(error){throw Object.assign(Error(error.message),{userFacing:true});}
      }
    }else blob=check.blob;
    if (selected!==project||revision!==loadRevision) return;
    saveDownload(blob,part?docLabels[part].toLowerCase()+"."+format:dossierDownloadName(selected,format));
    announce(pdf?(append.length?"PDF mit "+append.length+(append.length===1?" Beilage":" Beilagen")+" erstellt.":"PDF erstellt. Text ist durchsuchbar und markierbar.")
      :"Word-Datei erstellt. Bitte prüfe die Darstellung vor dem Versenden.");
    success=true;
  } catch (error) {
    if (selected===project&&revision===loadRevision) {
      const message=exportFailureMessage(error,format,{trusted:error?.userFacing===true,otherReady:checked(scope,pdf?"docx":"pdf"),otherBlocked:checkFor(scope,pdf?"docx":"pdf")?.state==="blocked"});
      announce(message);
      if (fromDialog) {
        exportError.textContent=message;
        exportError.hidden=false;
      }
    }
  } finally {
    pdfBusy=nativeBusy=false;
    refreshPreview();
    if (success&&fromDialog&&exportDialog.open) exportDialog.close();
  }
}
// Page fit is an atomic action, not a repeatedly applied saved preference.
let cvFitBusy=false;
async function fitCv(mode){
  if(cvFitBusy||!project?.cv||workArea.dataset.editorPart!=="cv")return;
  const source=project,revision=loadRevision,buttons=[...document.querySelectorAll("[data-cv-fit]")];
  cvFitBusy=true;buttons.forEach(b=>b.disabled=true);
  announce("Lebenslauf wird auf A4-Seiten geprüft …");
  const stillCurrent=()=>project===source&&revision===loadRevision&&workArea.dataset.editorPart==="cv";
  let module;
  async function trial(candidate,target){
    const model=module.supportedAuthoredCv(candidate);if(!model)return null;
    const frame=createA4MeasureFrame();
    renderDocuments(frame,{cv:candidate.cv},undefined,model);
    document.body.append(frame);
    try{
      const page=frame.querySelector('[data-document="cv"]');
      if(!page?.dataset.cvContinuation)return null;
      const {a4Height}=await settleA4Frame(frame);
      if(!stillCurrent())return null;
      const sections={};let person=0;
      for(const story of page.querySelectorAll("[data-cv-story]"))for(const group of story.children){
        const height=group.getBoundingClientRect().height;
        if(group.dataset.cvSection)sections[group.dataset.cvSection]=(sections[group.dataset.cvSection]??0)+height;
        else person+=height;
      }
      sections.person=person;
      let pages;
      try{pages=Math.ceil(page.getBoundingClientRect().height)<=a4Height&&!hasExplicitCvPageBreak(page)?[page]:paginateModernCv(page,a4Height);}
      catch{return {sections,count:6,pass:false};}
      for(const [i,p] of pages.entries()){p.dataset.cvPagination="ready";p.dataset.cvPage=String(i+1);}
      if(target&&pages.length===target){
        // Main's auto fit reserves headroom for native font/flow differences.
        // Near-full custom one-page trials used to gain a second Writer page
        // (reference paragraph moved). Reserve 18 mm in the shared A4 story
        // rather than pretending model generation can measure Word pagination.
        if(target===1){
          const box=pages[0].getBoundingClientRect(),reserve=18*box.width/210;
          const bottom=Math.max(...[...pages[0].querySelectorAll(":scope > [data-cv-story]")].map(story=>story.getBoundingClientRect().bottom-box.top));
          if(bottom>a4Height-reserve)return {sections,count:pages.length,pass:false};
        }
        const free=module.standaloneInteriorFreeElements(candidate,"cv");
        for(const block of free?.blocks??[]){
          if(block.style.hidden||block.kind==="image"&&!block.src||block.kind==="text"&&!block.src&&!block.lines.some(line=>line.some(s=>s.t.trim())))continue;
          if(!pages[block.page-1])return {sections,count:pages.length,pass:false};
          paintAuthoredBlock(pages[block.page-1],free,block);
        }
        // Check the real PDF painter and actual editable Word model before
        // committing. Word's physical pagination is separately tested.
        try{
          const pdf=await import("./browser-pdf.mjs");
          await pdf.inspectBrowserPdf(frame,"cv");if(!stillCurrent())return null;
          await nativeExportBlob(candidate,"cv",frame);
        }catch{return {sections,count:pages.length,pass:false};}
        return {sections,count:pages.length,pass:true};
      }
      return {sections,count:pages.length,pass:false};
    }finally{frame.remove();}
  }
  try{
    module=await originalRenderer();
    let chosen=null,chosenCount=0;
    let baseline=await trial(source,mode==="auto"?1:mode==="two"?2:undefined);
    if(!stillCurrent())return;
    if((mode==="auto"||mode==="two")&&baseline?.pass){chosen=source;chosenCount=mode==="auto"?1:2;}
    if(mode==="one"||mode==="auto"&&!chosen){
      let candidates;
      try{candidates=module.standaloneCvPageFitCandidates(source,"one");}
      catch(e){if(mode==="one")throw e;candidates=[];}
      // Auto keeps existing readable type, then tries a balanced two-page
      // layout. Manual one-page follows Main's bounded 1% scale search.
      for(const candidate of mode==="auto"?candidates.slice(0,1):candidates){
        if(!stillCurrent())return;
        const result=await trial(candidate,1);
        if(result?.pass){chosen=candidate;chosenCount=1;break;}
      }
    }
    if(!chosen&&(mode==="two"||mode==="auto")){
      // Natural flow already has two physical pages: do not introduce an
      // explicit Sidebar break that could become an empty third page in Word.
      if(baseline?.count===2){const stable=await trial(source,2);if(stable?.pass){chosen=source;chosenCount=2;}}
      const candidates=chosen?[]:module.standaloneCvPageFitCandidates(source,"two",baseline?.sections);
      for(const candidate of candidates){
        if(!stillCurrent())return;
        const result=await trial(candidate,2);
        if(result?.pass){chosen=candidate;chosenCount=2;break;}
      }
    }
    if(!stillCurrent())return;
    if(!chosen){announce("Dieser Inhalt passt nicht vollständig und lesbar auf die gewählte Seitenzahl. Bitte kürzen oder anders verteilen. Deine Eingaben wurden nicht geändert.");return;}
    const scroll=documents.closest("[data-editor-form-scroll]"),top=scroll?.scrollTop??0,activeTab=documents.querySelector('[data-editor-part="cv"] [role="tab"][aria-selected="true"]')?.id;
    if(chosen!==source&&JSON.stringify(chosen.cv)!==JSON.stringify(source.cv)){
      saveLocal(chosen,"Lebenslauf auf "+chosenCount+" "+(chosenCount===1?"Seite":"Seiten")+" verteilt.",{historyReason:"Vor Seitenfit"});
      render();if(activeTab?.endsWith("design"))documents.querySelector("#cv-tab-design")?.click();
      if(scroll)scroll.scrollTop=top;
    }else announce("Der Lebenslauf passt bereits auf "+chosenCount+" "+(chosenCount===1?"Seite":"Seiten")+".");
  }catch(e){if(stillCurrent())announce(e.message);}
  finally{cvFitBusy=false;buttons.forEach(b=>b.disabled=false);}
}
document.querySelectorAll("[data-cv-fit]").forEach(b=>b.addEventListener("click",()=>void fitCv(b.dataset.cvFit)));

function focusPart(part) {
  const section=[...documents.children].find(el=>el.dataset.editorPart===part);
  if (!section) {
    announce("Dieser Dossierteil ist im geöffneten Zwischenstand nicht vorhanden.");
    status.scrollIntoView({block:"center"});
    return;
  }
  if (part==="cover") refreshCoverTransfer();
  if (part==="letter") refreshLetterTransfer();
  editorView.show(part);if(part==="cv"){const practice=section.querySelector('[data-cv-rubric="erfahrung"]');if(practice?.open)practice.sortExperienceIfNeeded?.();}updateEditorDownload();print.disabled=!(contentAllows("dossier")||contentAllows(part));
}
async function openPart(part) {
  await ready;
  if(transitioning)return;
  if(project)focusPart(part);
  else await startBlankProject(part);
}
for (const button of document.querySelectorAll("[data-open-part]"))
  button.addEventListener("click",()=>openPart(button.dataset.openPart));
const editorView=connectEditorView({preview,workArea,theme,onPart:openPart,
  onDownload:openExport,onImport:()=>input.click(),onCvPhotoPosition:async patch=>{
    const original=project,revision=loadRevision,module=await originalRenderer();
    if(original!==project||revision!==loadRevision||workArea.dataset.editorPart!=="cv")return;
    const next=module.patchStandaloneCvPhotoPlacement(project,{mode:"frei",...patch});if(next===project)return;
    saveLocal(next,"Fotoposition im Browser gespeichert.",{historyReason:"Vor Fotoposition"});refreshPreview();
  },onLetterImagePosition:async(id,patch)=>{
    const original=project,revision=loadRevision,module=await originalRenderer();
    if(original!==project||revision!==loadRevision||workArea.dataset.editorPart!=="letter")return;
    try{const next=module.editStandaloneLetterImage(project,{type:"geometry",id,patch});saveLocal(next,"Bildposition im Browser gespeichert.",{historyReason:"Vor Bildposition"});refreshPreview();document.querySelector("#letter-image-tools")?.syncLetterImageTools?.();}
    catch(error){announce(error.message);}
  },onCvRubricGeometry:(key,box)=>{
    try{saveLocal(editCvRubric(project,key,{type:"freeBox",value:box}),"Rubrikposition im Browser gespeichert.",{historyReason:"Vor Rubrikposition"});refreshPreview();
      if(key==="person")for(const input of documents.querySelectorAll('[data-cv-person-free-controls] [data-rubric-free-field]'))input.value=project.cv.data.sectionLayouts.person[input.dataset.rubricFreeField]??"";
      const card=[...documents.querySelectorAll("[data-cv-rubric]")].find(n=>n.dataset.cvRubric===key);
      for(const input of card?.querySelectorAll("[data-rubric-free-field]")??[])if(box[input.dataset.rubricFreeField]!=null)input.value=box[input.dataset.rubricFreeField];
    }catch(error){announce(error.message);}
  },onFreeElementSelect:chooseFreeElement,onFreeElementInspect:async(scope,id)=>{
    chooseFreeElement(scope,id);const section=documents.querySelector('[data-editor-part="'+scope+'"]'),tab=section?.querySelector('[data-editor-area-tab="design"]');
    if(tab?.getAttribute("aria-selected")!=="true")tab?.click();
    await originalRenderer();await Promise.resolve();
    const tools=document.querySelector("#"+scope+"-element-tools");if(!tools)return;tools.parentElement.open=true;tools.refresh?.();const inspector=tools.querySelector(".free-inspector-heading");(inspector??tools).scrollIntoView({block:"start",inline:"nearest"});inspector?.querySelector("button")?.focus({preventScroll:true});
  },onFreeElementRemove:(scope,id)=>{void editFreeElement(scope,{type:"remove",id});},onFreeElementGeometry:(scope,id,style)=>{void editFreeElement(scope,{type:"patch",id,style});},onFreeElementDraw:(scope,points,page)=>{void editFreeElement(scope,{type:"add",kind:"path",points,page});}});
connectHomeStack(document.querySelector("[data-dossier-sheet-stack]"),preview,openPart);
// Run recovery before exposing any potentially interrupted restore state.
ready=(async()=>{
  try{
    if(localStorage.getItem(transferMarkerKey(storageKey))){
      await (await import("./device-backup.mjs")).recoverDeviceRestore(storageKey);
      if(readDeviceGeneration(storageKey)!==deviceGeneration){location.reload();return;}
    }
  }catch(error){
    // Access to localStorage itself can be disabled while IndexedDB works.
    if(error.name!=="SecurityError"){
      showRecovery(error.message+" Öffne die App danach erneut.");
      setSaveState("unavailable");render();return;
    }
  }
  let legacy=null,legacyError=null,legacyRaw=null,hasMigrated=false;
  try{
    hasMigrated=localStorage.getItem(storageKey+":indexeddb")==="1";
    legacyRaw=localStorage.getItem(storageKey);
    if(legacyRaw!==null)legacy=parseStoredProject(legacyRaw);
  }catch(error){legacyError=error;}
  try{
    const candidate=await openDossierStore(storageKey);
    // A failed or corrupt legacy parse must never be silently marked migrated.
    const migrated=await candidate.isMigrated();
    if(legacyError&&!migrated)throw legacyError;
    if(!migrated)await candidate.migrate(legacy);
    const recovered=hasMigrated&&!migrated;
    dossierStore=candidate;
    const record=await candidate.readActive();
    try{
      // Keep the original legacy JSON as an untouched one-time safety copy.
      // No further project writes go to Local Storage in IndexedDB mode.
      localStorage.setItem(storageKey+":indexeddb","1");
    }catch{}
    if(record){
      try{
        parseProject(JSON.stringify(record.project));
        activeId=record.id;activeSession={id:record.id,revision:record.revision};project=record.project;activeTitle=record.title??readDossierTitle(project);pdfAttachments.ensureSelection(activeId,project);
        announce("Gespeichertes Dossier geladen.");
      }catch(error){
        // Do not replace or activate a damaged older record. Other dossiers
        // remain usable, and the original can be exported for recovery.
        showRecovery(error.message+" Sichere den alten Stand oder öffne ein anderes Dossier.",record.project);
      }
    }
    if(recovered&&recoveryPanel.hidden){
      const warning=legacy?"Die neuere Dossierablage fehlt. Eine ältere lokale Sicherung wurde wiederhergestellt. Öffne deine Sicherungsdatei, um weitere Dossiers wiederherzustellen.":"Die bisherige Dossierablage fehlt. Öffne eine Sicherungsdatei, um deine Dossiers wiederherzustellen.";
      const note=document.querySelector("#dossier-storage-note");note.hidden=false;note.textContent=warning;announce(warning);
    }
    setSaveState("saved");
    for(const id of ["home-library","editor-library"])document.querySelector("#"+id).disabled=false;
    await updateLibraryCount();
  }catch(error){
    // If the new storage previously existed, never masquerade an old
    // backup as the current dossier or overwrite it with stale edits.
    legacyMode=!dossierStore&&!hasMigrated&&!legacyError;
    if(legacyMode&&legacy){
      try{parseProject(JSON.stringify(legacy));project=legacy;activeTitle=readDossierTitle(legacy);}catch{legacyMode=false;showRecovery("Der ältere Entwurf ist beschädigt. Bestehende Daten wurden nicht verändert.",legacy);}
    }
    if(recoveryPanel.hidden){
      const warning=legacyMode?"Lokaler Mehrdossierspeicher nicht verfügbar. Der bisherige Entwurf bleibt erhalten.":"Der Dossierspeicher konnte nicht geöffnet werden. Bestehende Daten wurden nicht verändert.";
      if(legacyMode){recoveryNote.hidden=false;recoveryNote.textContent=warning;announce(warning);}
      else showRecovery(warning,legacyError&&!hasMigrated?legacyRaw:null);
    }
    if(dossierStore){
      for(const id of ["home-library","editor-library"])document.querySelector("#"+id).disabled=false;
      await updateLibraryCount();
    }
    setSaveState(legacyMode||dossierStore?"saved":"unavailable");
  }
  document.querySelector("#home-new").disabled=false;
  const beforeCoverMigration=project;
  if(hasNativePackage&&beforeCoverMigration?.cover?.layout&&typeof beforeCoverMigration.cover.layout==="object"&&Object.keys(beforeCoverMigration.cover.layout).length){
    const revision=loadRevision;
    originalRenderer().then(renderer=>{
      if(loadRevision!==revision||project!==beforeCoverMigration)return;
      const migrated=renderer.migrateStandaloneCoverLayout(project);
      if(migrated!==project){saveLocal(migrated,"Gespeichertes Dossier geladen.",{recordHistory:false});render();}
    }).catch(()=>{});
  }
  render();
})();
ready.then(()=>{
  const initial=editorView.matchHash();if(initial&&recoveryPanel.hidden)openPart(initial);
  const trigger=document.querySelector("#home-device-backup");
  trigger.disabled=!dossierStore||!recoveryPanel.hidden;
  try{const notice=sessionStorage.getItem(storageKey+":device-restore-notice");
    if(notice){sessionStorage.removeItem(storageKey+":device-restore-notice");announce(notice);}
  }catch{}
});
let deviceBackupView;
document.querySelector("#home-device-backup").addEventListener("click",async event=>{
  const trigger=event.currentTarget;
  try{
    await ready;await flushDossier();
    if(!dossierStore)throw Error("Der Browserspeicher ist nicht verfügbar. Sichere dein aktuelles Dossier einzeln.");
    if(!deviceBackupView){
      const {connectDeviceBackup}=await import("./device-backup-view.mjs");
      deviceBackupView=connectDeviceBackup(document.querySelector("#device-backup-dialog"),{storageKey,flush:flushDossier,
        checkStorage:()=>pdfAttachments.assertDeviceTransferReady(),saveDownload,onRestored:message=>{
          try{sessionStorage.setItem(storageKey+":device-restore-notice",message);}catch{}
          location.reload();
        }});
    }
    deviceBackupView.open(trigger);
  }catch(error){announce(error.message);}
});
window.addEventListener("storage",event=>{
  if(event.key===transferMarkerKey(storageKey)&&event.newValue)announce("In einem anderen Tab werden Browserdaten wiederhergestellt. Öffne die App danach neu.");
  if(event.key===transferGenerationKey(storageKey)&&event.newValue!==deviceGeneration)announce("Die Browserdaten wurden in einem anderen Tab wiederhergestellt. Öffne die App neu.");
});

mountFieldTypography({getProject:()=>project,save:saveLocal,refresh:refreshPreview,root:documents});
