import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { readZipEntries } from "../../src/lib/docx-next/zip";
import { importNativeDossier, waitForNativeEditorSaved } from "./support/native-docx-fixture";

test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
const keys = ["titelblatt:v3", "anschreiben:v1", "lebenslauf:v1"];

for (const layout of ["classic", "sidebar"] as const) {
  test(`Word download is never gated by mixed templates or a nonstandard ${layout} CV`, async ({
    page,
  }, info) => {
    await importNativeDossier(page, (p) => {
      p.cover.template = "neon";
      p.letter.design.template = "brief";
      p.cv.design.template = "cove";
      p.cv.portableState.layout = layout === "sidebar" ? "modern" : "classic";
      p.cv.data.sectionLayouts = {
        sprachen: { width: "half", page: 1, positioning: "flow", packing: "masonry" },
        hobbys: { width: "half", page: 1, positioning: "flow", packing: "masonry" },
        referenzen: { width: "full", page: 2, positioning: "flow", packing: "rows" },
      };
      const letter = p.letter.design as typeof p.letter.design & {
        freeElements?: {
          items: Array<{ id: string; kind: string; label: string; text: string; page: number }>;
          styles: Record<string, unknown>;
        };
      };
      letter.freeElements = {
        items: [
          {
            id: "custom-word-check",
            kind: "text",
            label: "Eigenes Element",
            text: "Ein persönlicher Zusatz.",
            page: 1,
          },
        ],
        styles: {},
      };
    });
    await page.goto("/lebenslauf");
    await waitForNativeEditorSaved(page);
    const stored = () =>
      page.evaluate((list) => list.map((key) => localStorage.getItem(key)), keys);
    const before = await stored();
    for (const [label, count] of [
      ["DOCX", 1],
      ["Dossier DOCX", 3],
    ] as const) {
      await page.getByRole("button", { name: "Download", exact: true }).click();
      const menu = page.locator("[data-editor-download-menu]");
      const item = menu.getByRole("menuitem", { name: label, exact: true });
      await expect(item).toBeEnabled();
      await expect(menu).not.toContainText(
        /Word-Download unterstützt|gemischte oder nicht unterstützte/,
      );
      const alert = menu.getByRole("alert");
      const [download] = await Promise.all([
        Promise.race([
          page.waitForEvent("download", { timeout: 45_000 }),
          alert.waitFor({ timeout: 45_000 }).then(async () => {
            throw new Error(`${label}: ${await alert.innerText()}`);
          }),
        ]),
        item.click(),
      ]);
      const path = info.outputPath(`${label.replace(" ", "-")}.docx`);
      await download.saveAs(path);
      const zip = readZipEntries(await readFile(path));
      const xml = new TextDecoder().decode(
        zip.find((entry) => entry.name === "word/document.xml")!.bytes,
      );
      expect((xml.match(/<w:sectPr>/g) ?? []).length).toBe(count);
      expect(xml).toContain('w:ascii="Trebuchet MS"');
      expect(xml).toContain("Müller");
      if (count === 3) {
        expect(xml).toContain("Bewerbung um eine Lehrstelle");
        expect(xml).toContain("Ein persönlicher Zusatz.");
      }
      expect(await stored()).toEqual(before);
    }
  });
}
