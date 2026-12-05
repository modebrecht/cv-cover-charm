import { expect, type Page } from "@playwright/test";

export async function openEditorArea(page: Page, name: "Ausfüllen" | "Gestalten") {
  const tab = page.getByRole("tablist", { name: "Editorbereich" }).getByRole("tab", { name });
  await expect(tab).toBeVisible();
  if ((await tab.getAttribute("aria-selected")) !== "true") await tab.click();
  await expect(tab).toHaveAttribute("aria-selected", "true");
}
