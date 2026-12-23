// Runs in the actual app origin via Playwright, not a mocked storage API.
export async function readPersistedDossier() {
  const key="cvcc-standalone:v1:"+new URL("./",location.href).pathname;
  if(localStorage.getItem(key+":indexeddb")!=="1") {
    const raw=localStorage.getItem(key);return raw?JSON.parse(raw):null;
  }
  const {openDossierStore}=await import(new URL("./local-dossiers.mjs",location.href).href);
  const store=await openDossierStore(key);
  try{return (await store.readActive())?.project??null;}finally{store.close();}
}
export async function savedDossier(page) {
  await page.waitForFunction(()=>document.body.dataset.dossierSaveState==="saved");
  return page.evaluate(readPersistedDossier);
}
export async function waitForPersisted(page,predicate,timeout=15000){
  const end=Date.now()+timeout;
  do{
    const value=await page.evaluate(readPersistedDossier);
    if(predicate(value))return value;
    await page.waitForTimeout(100);
  }while(Date.now()<end);
  throw new Error("Persisted dossier did not satisfy expectation");
}
