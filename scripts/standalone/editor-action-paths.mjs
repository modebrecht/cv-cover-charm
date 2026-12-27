// Real user-facing routes after the menu was consolidated.
export async function clickSaveDraft(page){
 await page.locator(await page.locator("#editor-download").isVisible()?"#editor-download":"#home-download").click();
 await page.locator("#export-save-draft").click();
 await page.locator("#export-dialog").waitFor({state:"hidden"});
}
export async function clickPrint(page){
 await page.locator(await page.locator("#editor-download").isVisible()?"#editor-download":"#home-download").click();
 const details=page.locator("#export-dialog .export-check");
 if(!await details.evaluate(e=>e.open))await details.locator(":scope > summary").click();
 await page.locator("#export-print").click();
 await page.locator("#export-dialog").waitFor({state:"hidden"});
}
export async function clickHomeLibrary(page){
 if(await page.locator("#editor-home").isVisible())await page.locator("#editor-home").click();
 await page.locator("#home-library").click();
}
export async function clickHomeNew(page){
 if(await page.locator("#editor-home").isVisible())await page.locator("#editor-home").click();
 await page.locator("#home-new").click();
}
