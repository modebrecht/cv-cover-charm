import { expect, test, type Page } from "@playwright/test";
import { writeFile } from "node:fs/promises";
import { createCanvas } from "@napi-rs/canvas";
import { LEGACY_DEMO_CV } from "../fixtures/legacy-demo-dossier";
import { cvSectionOrder, type CvData, type CvDesign } from "../../src/components/cv/types";
import { BASE_URL, GALLERY_CASES, waitEditorReady } from "../e2e/support/dossier-gallery-shared";
import { defaultCvLayoutForTemplate } from "../../src/components/cv/layout";
import { documentRoots } from "./pagination-browser";
import { readDocxDocument, readTextPages, writer } from "./docx-writer";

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
  await expect.poll(async () => (await saved(page)).version).toBe(6);
  return root;
}

async function saved(page: Page) {
  return page.evaluate(() => JSON.parse(localStorage.getItem("lebenslauf:v1")!));
}

const training = [
  ["Medienatelier", "Bilddaten für einen Anlass vorbereitet und die Dateinamen vereinheitlicht."],
  [
    "Velowerkstatt",
    "Mit einer Lernenden Reifen geprüft, Licht eingestellt und Werkzeuge sortiert.",
  ],
  ["Blumenladen", "Schnittblumen vorbereitet und bei der Gestaltung der Auslage mitgeholfen."],
  [
    "Gemeindeverwaltung",
    "Unterlagen nach Ablageplan geordnet und den Schalterdienst kennengelernt.",
  ],
  ["Bäckerei", "Zutaten abgewogen und bei der Vorbereitung für den Morgenverkauf geholfen."],
  ["Lernwerkstatt", "Ein Modell gebaut, die Arbeitsschritte dokumentiert und im Team vorgestellt."],
  ["Tierpraxis", "Material vorbereitet und beobachtet, wie die Tiere untersucht werden."],
  ["Hotelrezeption", "Anfragen erfasst und eine Übersicht der Ankünfte für das Team erstellt."],
  [
    "Schulbibliothek",
    "Bücher erfasst, neue Medien etikettiert und einen Büchertisch eingerichtet.",
  ],
  ["Gärtnerei", "Jungpflanzen umgetopft und die Bewässerung der Beete kontrolliert."],
  ["Elektrofachgeschäft", "Geräte gekennzeichnet und bei einer Warenlieferung mitgearbeitet."],
  ["Kinderhort", "Ein Bewegungsangebot vorbereitet und die Gruppe beim Spielen begleitet."],
  ["Sportgeschäft", "Rückgaben sortiert und verschiedene Grössen mit dem Bestand abgeglichen."],
  [
    "Apotheke",
    "Beim Einräumen einer Lieferung zugeschaut und die Bestandskontrolle kennengelernt.",
  ],
  ["Möbelatelier", "Oberflächen geschliffen, Muster verglichen und Material für das Team geholt."],
] as const;
const photo = createCanvas(120, 160);
const context = photo.getContext("2d");
context.fillStyle = "#b8d2d8";
context.fillRect(0, 0, 120, 160);
context.fillStyle = "#35536d";
context.beginPath();
context.ellipse(60, 147, 48, 44, 0, 0, 2 * Math.PI);
context.fill();
context.fillStyle = "#c58f73";
context.beginPath();
context.ellipse(60, 69, 28, 35, 0, 0, 2 * Math.PI);
context.fill();
const templates = ["modern", "studio3", "modern", "neon", "serioes", "brief", "ledger"];
const cases = [
  ...GALLERY_CASES.map((item, i) => ({
    template: item.id,
    name: item.label,
    size: 2 + (i % 4),
    mode: "default",
    feature: ["porträt", "kurzkontakt", "sprachen", "ausbildung", "vereinsarbeit", "schulprojekt"][
      i % 6
    ],
  })),
  ...["one", "two", "auto"].flatMap((mode, m) =>
    templates.map((_, i) => ({
      template: templates[(i + m) % 7],
      name: "",
      size: (mode === "two" ? 8 : 4) + i,
      mode,
      feature: [
        "kompakt",
        "foto-links",
        "foto-rechts",
        "masonry",
        "rubrik",
        "dichte",
        "lange-absätze",
      ][i],
    })),
  ),
];
if (process.env.CV_QA_SIDEBAR_PHOTO_STRESS === "1") {
  cases.push(
    ...["neon", "modern"].flatMap((template) =>
      ["foto-links", "foto-rechts"].flatMap((feature) =>
        [3, 10, 23].map((size) => ({ template, name: "", size, mode: "auto", feature })),
      ),
    ),
  );
}
const norm = (s: string) =>
  s
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\s\u00ad\u200b]+/g, "");
for (const [i, entry] of cases.entries()) {
  const n = i + 1;
  test(`Visual60 ${String(n).padStart(2, "0")} ${entry.template} ${entry.mode} ${entry.feature}`, async ({
    page,
  }, info) => {
    test.setTimeout(180_000);
    await page.setViewportSize(n % 5 ? { width: 1440, height: 1040 } : { width: 390, height: 844 });
    const feature = entry.feature,
      isStress = entry.mode !== "default";
    const data = splitFixture();
    data.person = {
      ...data.person,
      vorname: ["Samira", "Noah", "Alina", "Yanik", "Selin", "Mika"][i % 6],
      nachname: [
        "Steiner",
        "Jost",
        "Gasser",
        "Bucher",
        "Wyss",
        "Meyer",
        "Roth",
        "Gloor",
        "Bär",
        "Kunz",
      ][i % 10],
      adresse: "Rosenweg 18",
      plzOrt: "4500 Solothurn",
      telefon: feature === "kurzkontakt" ? "" : "079 555 18 23",
      email:
        feature === "dichte"
          ? "bewerbung.schuelerprofil@beispiel-schulprojekt.ch"
          : "kontakt@beispiel.ch",
      geburtsdatum: "24.03.2011",
      foto: ["porträt", "foto-links", "foto-rechts"].includes(feature)
        ? photo.toDataURL("image/png")
        : "",
    };
    data.schule = [
      {
        id: "sek",
        zeit: "2024–2027",
        titel: "Sekundarschule Schützenmatt",
        ort: "Solothurn",
        beschreibung: "Wahlfach Technik und Gestaltung.",
      },
    ];
    if (feature === "ausbildung")
      data.schule.push({
        id: "prim",
        zeit: "2018–2024",
        titel: "Primarschule Eichrain",
        ort: "Zuchwil",
        beschreibung: "Mitwirkung im Klassenrat.",
      });
    data.erfahrung = Array.from({ length: entry.size }, (_, j) => {
      const [work, description] = training[(j + i * 3) % training.length];
      return {
        id: "arbeit-" + j,
        titel: (j % 3 === 1 ? "Praxistag: " : "Einblick: ") + work,
        zeit: `${["April", "Juni", "September", "Oktober"][j % 4]} ${2026 - Math.floor(j / 4)}`,
        ort: ["Solothurn", "Biberist", "Zuchwil", "Grenchen"][j % 4],
        beschreibung:
          feature === "lange-absätze" && j % 3 === 2
            ? [description, ...training.slice(0, 3).map((t) => t[1])].join(" ")
            : description,
      };
    });
    data.sprachen = [
      { id: "de", name: "Deutsch", niveau: "Muttersprache" },
      { id: "en", name: "Englisch", niveau: "Gut in Wort und Schrift" },
    ];
    if (["sprachen", "masonry", "dichte"].includes(feature))
      data.sprachen.push(
        { id: "it", name: "Italienisch", niveau: "Grundkenntnisse" },
        { id: "fr", name: "Französisch", niveau: "Einfache Gespräche im Alltag" },
      );
    data.hobbys =
      feature === "vereinsarbeit"
        ? ["Jugendriege", "Gitarre im Musikverein", "Mithilfe beim Dorfturnier"]
        : ["Schwimmen", "Zeichnen"];
    data.staerken = ["Pünktlich und zuverlässig", "Arbeite gern im Team"];
    data.referenzen =
      feature === "kompakt"
        ? []
        : [
            {
              id: "ref",
              name: "Robin Huber",
              funktion: "Lehrperson Berufswahl",
              kontakt: "Auf Anfrage",
            },
          ];
    data.customSections = [];
    if (["schulprojekt", "rubrik"].includes(feature)) {
      data.customSections = [
        {
          id: "umwelt",
          title: "Projekte",
          entries: [
            {
              id: "bach",
              zeit: "Mai 2026",
              titel: "Messprojekt am Bach",
              ort: "Solothurn",
              beschreibung: "Messwerte im Team gesammelt und in einer Grafik ausgewertet.",
            },
          ],
        },
      ];
      data.sectionOrder = cvSectionOrder(data);
    }
    if (feature === "masonry")
      for (const key of ["sprachen", "staerken", "hobbys"] as const)
        data.sectionLayouts![key] = {
          page: 1,
          width: "half",
          packing: "masonry",
          positioning: "flow",
        };
    const layout = feature.startsWith("foto-")
      ? "modern"
      : isStress
        ? "classic"
        : defaultCvLayoutForTemplate(
            entry.template as Parameters<typeof defaultCvLayoutForTemplate>[0],
          );
    const root = await load(page, data, layout, feature === "foto-rechts" ? "right" : "left", {}, {
      template: entry.template,
    } as Partial<CvDesign>);
    if (isStress) {
      await page.getByRole("button", { name: "Menü", exact: true }).click();
      await page.locator(`[data-cv-page-fit-mode-control="${entry.mode}"]`).click();
      await page.keyboard.press("Escape");
      await expect(page.locator(`[data-cv-page-fit-mode="${entry.mode}"]`)).toHaveCount(0, {
        timeout: 85000,
      });
    }
    await page.waitForTimeout(450);
    const before = await saved(page);
    expect(before.design.template).toBe(entry.template);
    const preview = await root.locator("[data-cv-page]").allTextContents();
    const anchors = [
      data.person.vorname + " " + data.person.nachname,
      ...data.schule.map((a) => a.titel),
      ...data.erfahrung.map((a) => a.titel),
      ...data.sprachen.map((a) => a.name),
      ...data.hobbys,
      ...data.staerken,
      ...data.referenzen.map((a) => a.name),
      ...data.customSections.flatMap((a) => a.entries.map((t) => t.titel)),
    ];
    await writeFile(
      info.outputPath("case.json"),
      JSON.stringify({
        n,
        ...entry,
        layout,
        preview: preview.length,
        anchors,
        expected: anchors.map((a) => preview.map((p) => norm(p).includes(norm(a)))),
      }),
    );
    const download = async (format: string, path: string) => {
      await page.getByRole("button", { name: "Download", exact: true }).click();
      const item = page.getByRole("menuitem", { name: format, exact: true });
      if (await item.isDisabled())
        throw Error(format + " disabled: " + (await item.getAttribute("title")));
      const pending = page.waitForEvent("download", { timeout: 55000 }).catch(() => null);
      await item.click();
      const file = await pending;
      if (!file)
        throw Error(
          format + " failed: " + (await page.locator("[role=alert]").allTextContents()).join(" "),
        );
      await file.saveAs(path);
    };
    const pdf = info.outputPath("app.pdf"),
      docx = info.outputPath("cv.docx");
    await download("PDF", pdf);
    try {
      await download("DOCX", docx);
    } catch (error) {
      const diagnostic = await page.evaluate(async () => {
        try {
          const module = "/src/lib/dossier-docx-next-export.ts";
          await (await import(/* @vite-ignore */ module)).createSavedDossierDocxNext("cv");
          return "direct export succeeded";
        } catch (e) {
          return String(e);
        }
      });
      await writeFile(
        info.outputPath("failure.json"),
        JSON.stringify({
          error: String(error),
          diagnostic,
          before: { design: before.design, layouts: before.data.sectionLayouts },
        }),
      );
      throw Error(`${error} (${diagnostic})`);
    }
    // Neon has a lowered card rail; Modern already starts at the story origin.
    // Both photos must remain independent, cropped native pictures.
    if ([42, 49, 55].includes(n)) {
      const xml = await readDocxDocument(docx);
      const pictures = [...xml.matchAll(/<wp:anchor\b[^>]*>[\s\S]*?<\/wp:anchor>/g)]
        .map(([anchor]) => anchor)
        .filter((anchor) => anchor.includes('name="cv.person.photo"'));
      expect(pictures).toHaveLength(1);
      expect(pictures[0]).toContain("<wp:wrapNone/>");
      expect(pictures[0]).toContain("<a:srcRect");
      expect(pictures[0]).toContain('<wp:positionH relativeFrom="margin">');
      const origin = n === 42 ? "paragraph" : "margin";
      expect(pictures[0]).toContain(`<wp:positionV relativeFrom="${origin}">`);
      if (n === 55) {
        const picture = xml.indexOf(pictures[0]);
        const firstTable = xml.indexOf("<w:tbl>");
        expect(firstTable).toBeGreaterThan(picture);
        const carrier = xml.slice(xml.lastIndexOf("<w:p>", picture), picture);
        expect(carrier).toContain('<w:spacing w:after="0" w:line="1" w:lineRule="exact"/>');
      }
    }
    const writerPdf = info.outputPath("writer.pdf");
    await writer(docx, writerPdf, "pdf");
    if (n > 60) {
      const pages = await readTextPages(writerPdf);
      expect(pages).toHaveLength(preview.length);
      expect(pages.every((sheet) => sheet.some((item) => item.str.trim()))).toBe(true);
      if (entry.template === "neon" && entry.feature === "foto-links") {
        const xml = await readDocxDocument(docx);
        const photo = xml
          .match(/<wp:anchor\b[^>]*>[\s\S]*?<\/wp:anchor>/g)
          ?.find((anchor) => anchor.includes('name="cv.person.photo"'));
        expect(photo).toContain(
          '<wp:positionV relativeFrom="' + (preview.length > 2 ? "paragraph" : "margin") + '">',
        );
      }
    }
    // Prevent reintroducing the two accidental breaks, while keeping the
    // full-page visual acceptance test separate.
    if (feature === "kurzkontakt" || [1, 2, 3, 34, 39, 42, 48, 49, 55].includes(n)) {
      const [app, word] = await Promise.all([readTextPages(pdf), readTextPages(writerPdf)]);
      const phrase =
        n === 1
          ? "Mit einer Lernenden Reifen geprüft, Licht eingestellt und Werkzeuge sortiert."
          : "September 2026";
      const sameLine = (sheet: (typeof app)[0], value: string) => {
        const lines = new Map<number, { x: number; text: string }[]>();
        for (const item of sheet) {
          const key = Math.round(item.transform[5] * 4);
          const row = lines.get(key) ?? [];
          row.push({ x: item.transform[4], text: item.str });
          lines.set(key, row);
        }
        return [...lines.values()].some((row) =>
          norm(
            row
              .sort((a, b) => a.x - b.x)
              .map((item) => item.text)
              .join(""),
          ).includes(norm(value)),
        );
      };
      const phrases = n === 49 ? [phrase, "September 2025"] : [phrase];
      if (feature === "kurzkontakt") {
        expect(sameLine(app[0], data.person.email), "Unpaired Web e-mail stays on one line").toBe(
          true,
        );
        expect(
          sameLine(word[0], data.person.email),
          "Unpaired DOCX e-mail uses the whole row",
        ).toBe(true);
      }
      if (n === 39) {
        for (const value of [data.person.telefon, "Geburtsdatum:"]) {
          expect(sameLine(app[0], value), "Paired Web contact should fit").toBe(true);
          expect(sameLine(word[0], value), "Paired Word contact retains the same line").toBe(true);
        }
      }
      for (const value of [1, 2, 3, 34, 42, 48, 49, 55].includes(n) ? phrases : []) {
        expect(sameLine(app[0], value), "Source has an intentional single line").toBe(true);
        expect(sameLine(word[0], value), "DOCX retains the source line break choice").toBe(true);
      }
    }
    // Check the two independent text tracks, not a flattened screenshot. The
    // separate visual acceptance script still applies the full-page 99% gate.
    if (n === 11 || n === 41) {
      const [app, word] = await Promise.all([readTextPages(pdf), readTextPages(writerPdf)]);
      expect([app.length, word.length]).toEqual([1, 1]);
      for (const label of ["Deutsch", data.person.vorname]) {
        const loc = (sheet: (typeof app)[0]) =>
          sheet.find((item) => item.str.trim().startsWith(label))?.transform;
        const a = loc(app[0]);
        const b = loc(word[0]);
        expect(a, label).toBeDefined();
        expect(b, label).toBeDefined();
        expect((Math.abs(a![4] - b![4]) * 25.4) / 72, label).toBeLessThan(1);
        expect((Math.abs(a![5] - b![5]) * 25.4) / 72, label).toBeLessThan(2.7);
      }
    }
    const xml = await readDocxDocument(docx);
    expect(xml).toContain('w:ascii="Trebuchet MS"');
    expect(xml).toContain("<w:t");
    expect((await saved(page)).data).toEqual(before.data);
  });
}
