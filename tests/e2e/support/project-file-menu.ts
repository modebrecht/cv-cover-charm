import { expect, type Page } from "@playwright/test";

const overview = (page: Page) => new URL(page.url()).pathname === "/";

async function useEditorProjectMenu(page: Page, action: "save" | "verify") {
  const returnTo = overview(page) ? page.url() : null;
  if (returnTo) {
    const route = await page.evaluate(() => {
      if (localStorage.getItem("titelblatt:v3")) return "/titelblatt";
      if (localStorage.getItem("lebenslauf:v1")) return "/lebenslauf";
      return "/anschreiben";
    });
    await page.goto(new URL(route, returnTo).toString(), { waitUntil: "domcontentloaded" });
  }
  const download = page.getByRole("button", { name: "Download", exact: true });
  await expect(download).toHaveAttribute("data-editor-ready", "true");
  if ((await download.getAttribute("aria-expanded")) !== "true") await download.click();
  const backup = page.getByRole("menuitem", { name: "Zwischenstand speichern", exact: true });
  await expect(backup).toBeEnabled();
  if (action === "save") await backup.click();
  else await page.keyboard.press("Escape");
  if (returnTo) await page.goto(returnTo, { waitUntil: "domcontentloaded" });
}

export async function saveProjectFile(page: Page) {
  await useEditorProjectMenu(page, "save");
}

export async function expectProjectCanBeSaved(page: Page) {
  await useEditorProjectMenu(page, "verify");
}
