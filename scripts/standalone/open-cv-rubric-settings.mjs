// Exercise the visible disclosure, not a DOM mutation. Existing rubric tests
// intentionally need the advanced controls that are now collapsed by default.
export async function openCvRubricSettings(card){
 if(!await card.evaluate(e=>e.open))await card.locator(":scope > summary").click();
 const settings=card.locator(":scope > [data-rubric-settings]");
 if(!await settings.evaluate(e=>e.open))await settings.locator(":scope > summary").click();
}
