import { expect, test, type Page } from "@playwright/test";
import { writeFile } from "node:fs/promises";
import { createCanvas } from "@napi-rs/canvas";
import { LEGACY_DEMO_CV } from "../fixtures/legacy-demo-dossier";
import { cvSectionOrder, type CvData, type CvDesign } from "../../src/components/cv/types";
import { BASE_URL, waitEditorReady } from "../e2e/support/dossier-gallery-shared";
import { documentRoots } from "./pagination-browser";
import { readDocxDocument, readPages, readTextPages, writer } from "./docx-writer";

function splitFixture() {
  const data = structuredClone(LEGACY_DEMO_CV);
  data.person.foto = "";
  data.sectionLayouts = Object.fromEntries(
    cvSectionOrder(data).map((key) => [
      key,
      { page: 1, width: "full", packing: "rows", positioning: "flow" },
    ]),
  );
  return data;
}

async function load(
  page: Page,
  data: CvData,
  layout = "modern",
  side = "left",
  extraStorage: Record<string, string> = {},
  design: Partial<CvDesign> = {},
) {
  await page.goto(`${BASE_URL}/fonts/Cabin-OFL.txt`);
  await page.evaluate(
    ({ data, layout, side, extraStorage, design }) => {
      localStorage.clear();
      localStorage.setItem(
        "lebenslauf:v1",
        JSON.stringify({
          version: 2,
          data,
          design: {
            template: "modern",
            colors: {},
            bgOpacity: 0.06,
            useElements: false,
            ...design,
          },
          elements: [],
        }),
      );
      localStorage.setItem("lebenslauf:layout:v1", layout);
      localStorage.setItem("lebenslauf:photo-place:v1", JSON.stringify({ mode: "auto" }));
      localStorage.setItem(
        "lebenslauf:info-position:v1",
        side === "right" ? "mirrored" : "standard",
      );
      for (const [key, value] of Object.entries(extraStorage)) localStorage.setItem(key, value);
    },
    { data, layout, side, extraStorage, design },
  );
  await page.goto(`${BASE_URL}/lebenslauf`);
  await waitEditorReady(page);
  await page.evaluate(() => document.fonts.ready);
  const root = page.locator(documentRoots("cv").web).first();
  await expect(root.locator("[data-cv-page]").first()).toBeVisible();
  // The editor normalizes legacy presentation defaults before its first
  // autosave. Compare fitting with that settled state, not the raw import.
  await expect.poll(async () => (await saved(page)).design.font).toBe("freundlich");
  return root;
}

async function autoFit(page: Page) {
  await page.getByRole("button", { name: "Menü", exact: true }).click();
  await page.locator('[data-cv-page-fit-mode-control="auto"]').click();
  await page.keyboard.press("Escape");
  await expect(page.locator('[data-cv-page-fit-mode="auto"]')).toHaveCount(0, { timeout: 30_000 });
  await expect(page.locator('[role="status"][title="Automatisch gespeichert"]')).toBeVisible();
}

async function saved(page: Page) {
  return page.evaluate(() => JSON.parse(localStorage.getItem("lebenslauf:v1")!));
}

function denseFixture(count: number) {
  const data = splitFixture();
  data.schule = data.schule.slice(0, 1);
  data.erfahrung = Array.from({ length: count }, (_, index) => ({
    ...data.erfahrung[0],
    id: `retained-experience-${index}`,
    titel: `Praxiserfahrung ${index + 1}`,
    beschreibung:
      "Zusammenarbeit und selbstständige Planung und Dokumentation von Aufgaben. ".repeat(2),
  }));
  for (const layout of Object.values(data.sectionLayouts!)) layout!.page = 1;
  return data;
}

const tasks = [
  "Ich habe eine Geräteübersicht erstellt und eine kurze Anleitung für neue Mitarbeitende geschrieben.",
  "Ich habe Bücher erfasst, Anfragen beantwortet und die Ausleihe am Schalter begleitet.",
  "Ich habe gemeinsam mit der Werkstattleitung Bremsen geprüft und die Resultate dokumentiert.",
  "Ich half bei der Vorbereitung eines Anlasses und habe den Raum anschliessend aufgeräumt.",
  "Ich habe Fotos für die Website zugeschnitten und die Bildbeschreibungen ergänzt.",
  "Ich recherchierte Adressen, prüfte die Liste mit dem Team und korrigierte fehlende Angaben.",
  "Ich habe ältere Dokumente geordnet und eine Übersicht für den nächsten Suchauftrag vorbereitet.",
];
const scenarios = [
  [1, 1, "one", 1],
  [2, 2, "one", 1],
  [3, 2, "one", 1],
  [4, 5, "one", 1],
  [5, 7, "one", 1],
  [6, 1, "two", 2],
  [7, 1, "two", 2],
  [8, 3, "two", 2],
  [9, 8, "two", 2],
  [10, 13, "two", 2],
  [11, 1, "auto", 1],
  [12, 7, "auto", 2],
  [13, 12, "auto", 2],
  [14, 3, "two", 2],
  [15, 10, "auto", 2],
  [16, 6, "two", 2],
  [17, 2, "auto", 2],
  [18, 26, "one", 4],
  [19, 39, "two", 5],
  [20, 2, "two", 3],
] as const;

const compact = (value: string) => value.replace(/\s+/g, "").toLowerCase();
for (const [id, count, mode, expected] of scenarios) {
  test(`Page parity ${String(id).padStart(2, "0")}`, async ({ page }, info) => {
    test.setTimeout(180_000);
    await page.setViewportSize(
      [1, 6, 19].includes(id) ? { width: 390, height: 844 } : { width: 1450, height: 1080 },
    );
    const data = denseFixture(count);
    const places = [
      "Informatikatelier",
      "Schulbibliothek",
      "Velowerkstatt",
      "Jugendtreff",
      "Mediathek",
      "Gemeindebüro",
      "Vereinsarchiv",
    ];
    data.erfahrung.forEach((entry, i) => {
      entry.titel = `Praxiseintrag ${String(i + 1).padStart(2, "0")}`;
      entry.ort = places[i % 7];
      entry.zeit = `${["Aug.", "Sept.", "Okt.", "Nov."][i % 4]} ${2026 - Math.floor(i / 4)}`;
      entry.beschreibung =
        tasks[i % 7] +
        ([5, 12].includes(id) || (id === 10 && i % 3 !== 0) || (id === 9 && i % 2 === 0)
          ? ""
          : " " + tasks[(i + 1) % 7]);
    });
    if (id === 2 || id === 8) {
      const canvas = createCanvas(90, 120);
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "#efddba";
      ctx.fillRect(0, 0, 90, 120);
      ctx.fillStyle = "#4365a2";
      ctx.fillRect(20, 40, 50, 70);
      data.person.foto = canvas.toDataURL("image/png");
    }
    if (id === 3) {
      data.person.vorname = "Lea Sophie";
      data.person.nachname = "Baumgartner-Müller";
      data.person.email = "lea.sophie.baumgartner.mueller@beispiel.ch";
    }
    if (id === 4) {
      data.sprachen[1].name = "Schweizerdeutsch";
      data.sprachen[1].niveau = "Schulkenntnisse, B2";
      data.sprachen[2].name = "Französisch";
    }
    if (id === 8) {
      data.customSections = [
        {
          id: "projects",
          title: "Schulprojekte",
          entries: [
            {
              id: "project1",
              zeit: "Mai 2026",
              titel: "Schulradio",
              ort: "Schulhaus",
              beschreibung: "Ich führte zwei Interviews.",
            },
          ],
        },
      ];
      data.sectionOrder = [
        ...cvSectionOrder(data).filter((key) => key !== "custom:projects"),
        "custom:projects",
      ];
      data.sectionLayouts!["custom:projects"] = {
        page: 1,
        width: "full",
        positioning: "flow",
        packing: "rows",
      };
    }
    if (id === 14) data.hobbys.push(tasks[0], tasks[1], tasks[3]);
    if (id === 17)
      data.sectionLayouts!.referenzen = {
        page: 2,
        width: "full",
        packing: "rows",
        positioning: "free",
        x: 24,
        y: 120,
        widthMm: 150,
        heightMm: 45,
      };
    if (id === 20)
      data.erfahrung[0].beschreibung = Array.from({ length: 42 }, (_, i) => tasks[i % 7]).join(" ");
    const root = await load(
      page,
      data,
      id === 16 ? "modern" : "classic",
      id === 16 ? "right" : "left",
      id === 7 ? { "lebenslauf:section-gap:v1": "8" } : {},
      id === 15 ? { template: "brief" } : {},
    );
    await expect.poll(async () => (await saved(page)).version).toBe(6);
    if (mode === "auto") await autoFit(page);
    else {
      await page.getByRole("button", { name: "Menü", exact: true }).click();
      await page.locator(`[data-cv-page-fit-mode-control="${mode}"]`).click();
      await page.keyboard.press("Escape");
      await expect(page.locator(`[data-cv-page-fit-mode="${mode}"]`)).toHaveCount(0, {
        timeout: 30_000,
      });
    }
    const sheets = root.locator("[data-cv-page]");
    const preview = await sheets.allTextContents();
    const beforeExport = await saved(page);

    const paths = { PDF: info.outputPath("cv.pdf"), DOCX: info.outputPath("cv.docx") };
    for (const format of ["PDF", "DOCX"] as const) {
      await page.getByRole("button", { name: "Download", exact: true }).click();
      const item = page.getByRole("menuitem", { name: format, exact: true });
      await expect(item).toBeEnabled({ timeout: 15000 });
      const [download] = await Promise.all([
        page.waitForEvent("download", { timeout: 20_000 }).catch(async (e) => {
          throw Error(
            (
              await page
                .locator("[role=status], [role=alert], [data-sonner-toast]")
                .allTextContents()
            ).join(" | "),
            { cause: e },
          );
        }),
        item.click(),
      ]);
      await download.saveAs(paths[format]);
    }
    const pdf = await readPages(paths.PDF);
    const target = info.outputPath("writer.pdf");
    await writer(paths.DOCX, target, "pdf");
    const word = await readPages(target);
    const reopenedDocx = info.outputPath("writer-resave.docx");
    const reopenedPdf = info.outputPath("writer-resave.pdf");
    await writer(paths.DOCX, reopenedDocx, "docx");
    await writer(reopenedDocx, reopenedPdf, "pdf");
    const reopened = await readPages(reopenedPdf);
    const tokens = [
      ...data.erfahrung.map((entry) => entry.titel),
      ...tasks,
      "Schulprojekte",
      "Hobbys",
      "Stärken",
      "Französisch",
      "Schweizerdeutsch",
      "Herr Thomas Weber",
    ];
    const membership = (pages: string[]) =>
      pages.map((text) => tokens.map((token) => compact(text).split(compact(token)).length - 1));
    await writeFile(
      info.outputPath("result.json"),
      JSON.stringify(
        {
          expected,
          preview: preview.length,
          pdf: pdf.length,
          word: word.length,
          reopened: reopened.length,
          memberships: [preview, pdf, word, reopened].map(membership),
          tokens,
        },
        null,
        2,
      ),
    );
    expect((await saved(page)).data.erfahrung).toEqual(beforeExport.data.erfahrung);
    expect(preview).toHaveLength(expected);
    expect(membership(pdf)).toEqual(membership(preview));
    expect(membership(word)).toEqual(membership(pdf));
    expect(membership(reopened)).toEqual(membership(pdf));
    const xml = await readDocxDocument(paths.DOCX);
    expect(xml).toContain('w:ascii="Trebuchet MS"');
    expect(xml).toContain("Praxiseintrag 01");
    if (id === 2 || id === 8) expect(xml).toContain("<pic:pic>");
    if (id === 4) {
      const writerLines = (await readTextPages(target)).flat().map((line) => line.str);
      expect(writerLines).toContain("Schweizerdeutsch");
    }
    if (id === 17) {
      expect(xml).toContain('w:tblCaption w:val="cv.positioned.references"');
      for (const output of [paths.PDF, target, reopenedPdf]) {
        const reference = (await readTextPages(output))[1].find((item) =>
          item.str.includes("Herr Thomas Weber"),
        );
        expect(reference).toBeDefined();
        expect(Math.abs((reference!.transform[4] * 25.4) / 72 - 24)).toBeLessThan(2);
        expect(Math.abs(297 - (reference!.transform[5] * 25.4) / 72 - 130)).toBeLessThan(4);
      }
    }
  });
}
