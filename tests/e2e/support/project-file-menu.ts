import { expect, type Page } from "@playwright/test";

export const projectFileMenu = (page: Page) =>
  page.getByRole("button", { name: "Zwischenstand", exact: true });

export async function showProjectSave(page: Page) {
  const trigger = projectFileMenu(page);
  if ((await trigger.getAttribute("aria-expanded")) !== "true") await trigger.click();
  return page.getByRole("menuitem", { name: "Datei speichern", exact: true });
}

export async function saveProjectFile(page: Page) {
  await (await showProjectSave(page)).click();
}

export async function expectProjectCanBeSaved(page: Page) {
  await expect(await showProjectSave(page)).toBeEnabled();
  await page.keyboard.press("Escape");
}
