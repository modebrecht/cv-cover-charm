// Screen/controller for the separate "Gerätewechsel" tool.
import {captureDeviceSnapshot,createDeviceBackup,readDeviceBackup,restoreDeviceBackup,planDeviceRestore,snapshotSummary,snapshotSignature,hasDeviceData} from "./device-backup.mjs";

const dateName=()=>new Date().toISOString().slice(0,10);
const summaryText=s=>[
  s.dossiers===1?"1 Dossier":s.dossiers+" Dossiers",
  s.attachments===1?"1 PDF-Beilage":s.attachments+" PDF-Beilagen",
  s.photos===1?"1 Foto":s.photos+" Fotos",
  s.versions===1?"1 Verlaufsstand":s.versions+" Verlaufsstände"
].join(" · ");
export function connectDeviceBackup(dialog,{storageKey,flush,checkStorage,saveDownload,onRestored}){
  const $=id=>dialog.querySelector("#"+id);
  const close=$("device-backup-close"),save=$("device-backup-save"),open=$("device-backup-open"),input=$("device-backup-input"),status=$("device-backup-status"),
    base=$("device-backup-actions"),preview=$("device-backup-preview"),details=$("device-backup-details"),fileName=$("device-backup-name"),
    advice=$("device-backup-advice"),merge=$("device-backup-merge"),replace=$("device-backup-replace"),protect=$("device-backup-protect"),
    replaceConfirm=$("device-backup-replace-confirm"),replaceCancel=$("device-backup-replace-cancel"),confirmPanel=$("device-backup-confirm-panel"),
    other=$("device-backup-other");
  let trigger=null,working=false,imported=null,local=null;
  function report(text="",error=false){status.textContent=text;status.hidden=!text;status.toggleAttribute("data-error",error);}
  function busy(value){
    working=value;
    for(const b of dialog.querySelectorAll("button"))b.disabled=value;
    dialog.toggleAttribute("aria-busy",value);
  }
  function normal(){
    imported=local=null;preview.hidden=true;base.hidden=false;confirmPanel.hidden=true;report();
  }
  async function checkedSnapshot(){await flush();await checkStorage();return captureDeviceSnapshot(storageKey);}
  async function download(snapshot,name){
    const blob=await createDeviceBackup(snapshot);saveDownload(blob,name+"-"+dateName()+".zip");
  }
  async function run(action){
    if(working)return;
    busy(true);report();
    try{await action();}catch(error){report(error?.name==="SecurityError"?"Der Browser erlaubt keinen Zugriff auf die gespeicherten Daten. Prüfe die Browsereinstellungen und versuche es erneut.":error?.name==="QuotaExceededError"?"Der Browserspeicher ist voll. Sichere deine Dossiers und Beilagen getrennt.":error?.message??"Die Aktion konnte nicht ausgeführt werden.",true);}
    finally{busy(false);}
  }
  async function showFile(file){
    if(!file)return;
    normal();
    await run(async()=>{
      report("Sicherung wird geprüft …");
      imported=await readDeviceBackup(file,{inspectPdf:async file=>(await import("./pdf-merge.mjs")).inspectAttachment(file)});
      local=await checkedSnapshot();
      const s=snapshotSummary(imported),l=snapshotSummary(local),mergePlan=planDeviceRestore(local,imported,"merge");
      fileName.textContent=file.name;
      details.textContent=summaryText(s);
      const occupied=hasDeviceData(local);
      advice.textContent=occupied
        ? "Auf diesem Gerät: "+summaryText(l)+". Beim Zusammenführen bleiben bestehende Daten, Reihenfolge und Einstellungen erhalten. Neue Beilagen bleiben in den bisherigen Dossiers abgewählt. "+(mergePlan.conflicts?mergePlan.conflicts+" geänderte Dossiers werden als zusätzliche Kopien geöffnet. ":"")+(mergePlan.attachmentDuplicates?mergePlan.attachmentDuplicates+" gleiche Beilagen werden nicht doppelt gespeichert. ":"")
        : "Auf diesem Gerät sind noch keine Dossiers oder Beilagen gespeichert. Die Sicherung kann vollständig übernommen werden.";
      merge.textContent=occupied?"Zusammenführen":"Wiederherstellen";
      protect.hidden=replace.hidden=!occupied;
      base.hidden=true;preview.hidden=false;
      report();
      requestAnimationFrame(()=>merge.focus({preventScroll:true}));
    });
  }
  async function restore(mode){
    const original=local,source=imported;
    await run(async()=>{
      if(!original||!source)return;
      report("Wiederherstellung läuft …");
      await flush();await checkStorage();
      const result=await restoreDeviceBackup(storageKey,source,mode,snapshotSignature(original));
      report("Sicherung wiederhergestellt: "+summaryText(result)+".");
      onRestored("Sicherung wiederhergestellt: "+summaryText(result)+".");
    });
  }
  save.addEventListener("click",()=>run(async()=>{
    report("Sicherung wird erstellt …");
    const snapshot=await checkedSnapshot();
    await download(snapshot,"CVCC-Geraetesicherung");
    report("Sicherung erstellt: "+summaryText(snapshotSummary(snapshot))+". Bewahre die Datei sicher auf.");
  }));
  open.addEventListener("click",()=>input.click());
  other.addEventListener("click",()=>input.click());
  input.addEventListener("change",()=>{const file=input.files?.[0];input.value="";void showFile(file);});
  protect.addEventListener("click",()=>run(async()=>{
    const current=await checkedSnapshot();
    if(snapshotSignature(current)!==snapshotSignature(local))throw Error("Deine Browserdaten haben sich geändert. Öffne die Sicherung erneut.");
    await download(current,"CVCC-Bisherige-Daten");
    report("Die bisherigen Daten wurden als separate Sicherungsdatei heruntergeladen.");
  }));
  merge.addEventListener("click",()=>restore(hasDeviceData(local)?"merge":"replace"));
  replace.addEventListener("click",()=>{confirmPanel.hidden=false;replaceConfirm.focus({preventScroll:true});});
  replaceCancel.addEventListener("click",()=>{confirmPanel.hidden=true;replace.focus({preventScroll:true});});
  replaceConfirm.addEventListener("click",()=>restore("replace"));
  close.addEventListener("click",()=>{if(!working)dialog.close();});
  dialog.addEventListener("cancel",event=>{if(working)event.preventDefault();});
  dialog.addEventListener("close",()=>{normal();trigger?.focus({preventScroll:true});trigger=null;});
  return {open(button){if(dialog.open)return;trigger=button;normal();dialog.showModal();save.focus({preventScroll:true});}};
}
