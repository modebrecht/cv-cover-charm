import { expect, test, type Page } from "@playwright/test";
import { writeFile } from "node:fs/promises";
import { createCanvas } from "@napi-rs/canvas";
import { LEGACY_DEMO_CV } from "../fixtures/legacy-demo-dossier";
import { cvSectionOrder, type CvData, type CvDesign } from "../../src/components/cv/types";
import { BASE_URL, waitEditorReady } from "../e2e/support/dossier-gallery-shared";
import { documentRoots } from "./pagination-browser";
import { readDocxDocument, readPages, writer } from "./docx-writer";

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

// These are the same forty fixtures that surfaced the remaining export gaps.
const expectedPages = [
  1, 1, 1, 1, 1, 1, 1, 1, 1, 3, 2, 2, 2, 2, 2, 2, 2, 2, 4, 3, 1, 2, 1, 1, 2, 2, 2, 2, 1, 2, 1, 3, 2,
  2, 3, 2, 2, 2, 1, 2,
];
const cases: [number, string, number, string][] = [
  [1, "one", 0, "schools"],
  [2, "one", 1, "portrait-name"],
  [3, "one", 3, "languages"],
  [4, "one", 3, "schools"],
  [5, "one", 4, "labels"],
  [6, "one", 5, "sparse"],
  [7, "one", 5, "references"],
  [8, "one", 6, "lists"],
  [9, "one", 8, "mixed"],
  [10, "one", 22, "medium"],
  [11, "two", 2, "portrait-name"],
  [12, "two", 2, "gap10"],
  [13, "two", 5, "gap0"],
  [14, "two", 6, "custom"],
  [15, "two", 7, "references4"],
  [16, "two", 8, "schools3"],
  [17, "two", 9, "email"],
  [18, "two", 14, "mixed"],
  [19, "two", 31, "medium"],
  [20, "two", 3, "splitprose"],
  [21, "auto", 4, "languages6"],
  [22, "auto", 5, "custom2"],
  [23, "auto", 6, "order"],
  [24, "auto", 8, "small"],
  [25, "auto", 5, "large"],
  [26, "auto", 7, "half"],
  [27, "auto", 4, "freeRef"],
  [28, "auto", 11, "noRef"],
  [29, "auto", 7, "left"],
  [30, "auto", 8, "right"],
  [31, "none", 3, "masonry"],
  [32, "none", 16, "masonryDense"],
  [33, "none", 5, "masonryFree"],
  [34, "auto", 4, "briefPhoto"],
  [35, "two", 12, "briefLong"],
  [36, "two", 12, "serioes"],
  [37, "auto", 11, "citrus"],
  [38, "auto", 7, "neon"],
  [39, "one", 4, "studio3"],
  [40, "none", 15, "ledger"],
];
const titles = [
  "Schnupperlehre Informatik",
  "Einsatz in der Gemeindebibliothek",
  "Praxistag im Elektroatelier",
  "Mithilfe beim Quartierfest",
  "Berufserkundung in der Schreinerei",
  "Praktikum im Logistikzentrum",
  "Betreuung am Spielnachmittag",
  "Einsatz beim Schulgarten",
  "Einführung in die Druckerei",
  "Mithilfe in der Hauswartung",
  "Schnupperwoche im Labor",
  "Arbeitstag im Museum",
  "Einsatz im Fahrradservice",
  "Mitarbeit in der Jugendredaktion",
  "Praxis im Fotostudio",
  "Praktikum in der Medienwerkstatt",
  "Unterstützung im Kinobetrieb",
  "Werkstattwoche im Jugendprojekt",
  "Betreuung am Sportanlass",
  "Schnupperlehre Mediamatik",
  "Projekt in der Keramikwerkstatt",
  "Mitarbeit beim Vereinsarchiv",
  "Schnupperlehre in der Gärtnerei",
  "Einsatz im Servicebüro",
  "Einblick in die Lebensmittelproduktion",
  "Praxistag in der Metallwerkstatt",
  "Mitarbeit beim Kurssekretariat",
  "Betreuung am Ferienpass",
  "Praxistag in der Musikschule",
  "Einblick in die Textilwerkstatt",
  "Schnuppertage im Bauamt",
  "Mitarbeit in der Buchhandlung",
];
const sentences = [
  "Ich stellte Geräte für einen Kurs bereit und kontrollierte die Übersicht im Materiallager.",
  "Ich sammelte Rückmeldungen aus dem Team und fasste sie für die nächste Sitzung zusammen.",
  "Ich beschriftete Musterstücke und prüfte, ob sie zur bestellten Lieferung passten.",
  "Ich begleitete eine Fachperson bei der Beratung und notierte die nächsten Arbeitsschritte.",
  "Ich sortierte die Unterlagen, ergänzte fehlende Angaben und erstellte eine einfache Checkliste.",
  "Ich plante die Reihenfolge der Aufgaben und besprach die Resultate am Ende der Schicht.",
  "Ich bereitete den Arbeitsraum vor, kontrollierte das Werkzeug und räumte nach dem Kurs auf.",
  "Ich verglich verschiedene Entwürfe und präsentierte dem Team zwei machbare Varianten.",
  "Ich beantwortete einfache Anfragen und leitete fachliche Fragen an die zuständige Person weiter.",
  "Ich erfasste defekte Teile, bestellte Ersatz und dokumentierte die Reparatur für die nächste Schicht.",
  "Ich erklärte die Aufgaben einer neuen Gruppe und führte sie durch die ersten Arbeitsschritte.",
  "Ich bereitete Bilder und kurze Texte auf und überprüfte vor der Freigabe die Beschriftungen.",
];
const image = createCanvas(90, 120),
  ctx = image.getContext("2d");
ctx.fillStyle = "#efe3c8";
ctx.fillRect(0, 0, 90, 120);
ctx.fillStyle = "#29576d";
ctx.fillRect(14, 12, 62, 95);
ctx.fillStyle = "#e3b996";
ctx.fillRect(27, 27, 36, 34);
const norm = (s: string) =>
  s
    .normalize("NFKC")
    .toLocaleLowerCase("de-CH")
    .replace(/[\s\u00ad\u200b]+/g, "")
    .replace(/[‘’ʼ]/g, "'");
function fixture(n: number, count: number, feature: string) {
  const data = splitFixture();
  data.person = {
    ...data.person,
    vorname: "Nina",
    nachname: "Keller",
    email: "nina.keller@beispiel.ch",
    adresse: "Birkenweg 27",
    plzOrt: "4500 Solothurn",
    geburtsdatum: "16.08.2011",
    telefon: "078 321 45 67",
    foto: "",
  };
  data.schule = [
    {
      id: "schule-a",
      zeit: "2024–2027",
      titel: "Sekundarschule Brühl",
      ort: "Solothurn",
      beschreibung: "Schwerpunkt Gestaltung und Medien.",
    },
    ...(["schools", "schools3", "briefLong"].includes(feature)
      ? [
          {
            id: "schule-b",
            zeit: "2018–2024",
            titel: "Primarschule Eichholz",
            ort: "Derendingen",
            beschreibung: "Mitwirkung in der Schulbibliothek.",
          },
        ]
      : []),
    ...(["schools3", "briefLong"].includes(feature)
      ? [
          {
            id: "schule-c",
            zeit: "2017–2018",
            titel: "Vorbereitungskurs Sonnenrain",
            ort: "Biberist",
            beschreibung: "Erste Projektarbeit im Nachbarschaftstreff.",
          },
        ]
      : []),
  ];
  data.erfahrung = Array.from({ length: count }, (_, i) => {
    const size =
      feature === "medium"
        ? 2
        : ["mixed", "briefLong"].includes(feature)
          ? 1 + (i % 3 === 1 ? 2 : 0)
          : 1 + (i % 4 === 2 ? 1 : 0);
    return {
      id: "praxis-" + i,
      titel: titles[i],
      zeit:
        feature === "sparse" && i % 2 === 0
          ? ""
          : `${["März", "Juli", "Sept.", "Nov."][i % 4]} ${2026 - Math.floor(i / 6)}`,
      ort:
        feature === "sparse" && i % 3 === 0
          ? ""
          : [
              "Lernwerkstatt Aare",
              "Haus der Begegnung",
              "Werkraum bei der Schule",
              "Verein am Bahnhof",
            ][i % 4],
      beschreibung: Array.from(
        { length: size },
        (_, j) => sentences[(n + i + j * 3) % sentences.length],
      ).join(" "),
    };
  });
  if (feature === "splitprose")
    data.erfahrung[1].beschreibung = Array.from(
      { length: 73 },
      (_, i) => sentences[(i * 7) % sentences.length],
    ).join(" ");
  data.sprachen = [
    { id: "de", name: "Deutsch", niveau: "Muttersprache" },
    { id: "en", name: "Englisch", niveau: "Gute Kenntnisse" },
    { id: "fr", name: "Französisch", niveau: "Grundkenntnisse aus dem Wahlfach" },
  ];
  if (["languages", "languages6"].includes(feature))
    data.sprachen.push({
      id: "es",
      name: "Lateinamerikanisches Spanisch",
      niveau: "Mündliche Verständigung im Familienalltag",
    });
  if (feature === "languages6")
    data.sprachen.push(
      { id: "zh", name: "Mandarin", niveau: "Einfache Alltagsgespräche" },
      {
        id: "li",
        name: "Schweizerdeutsche Gebärdensprache",
        niveau: "Einführungskurs mit Teilnahmebestätigung",
      },
    );
  data.hobbys = [
    "Bouldern in der Kletterhalle",
    "Junge Fotografen im Verein",
    "Gruppenleitung beim Ferienpass",
  ];
  data.staerken = [
    "Sorgfältiger Umgang mit Geräten",
    "Verlässlich bei Gruppenaufgaben",
    "Ruhig bei schwierigen Fragen",
  ];
  if (feature === "lists") {
    data.hobbys.push(
      "Schnitt und Tonbearbeitung für das Schulradio",
      "Organisation der Materialausgabe im Jugendraum",
    );
    data.staerken.push("Neue Werkzeuge ausprobieren und verständlich erklären");
  }
  data.referenzen = [
    {
      id: "ref-a",
      name: "Frau Irene Moser",
      funktion: "Berufsbildnerin Lernwerkstatt",
      kontakt: "032 555 14 31",
    },
  ];
  if (["references", "references4"].includes(feature))
    data.referenzen.push({
      id: "ref-b",
      name: "Herr Florian Frei",
      funktion: "Kursleitung Werkraum",
      kontakt: "032 555 14 35",
    });
  if (feature === "references4")
    data.referenzen.push(
      {
        id: "ref-c",
        name: "Frau Anna Baumann",
        funktion: "Koordination Ferienpass",
        kontakt: "032 555 19 10",
      },
      {
        id: "ref-d",
        name: "Herr Mirko Jost",
        funktion: "Lehrperson Berufsorientierung",
        kontakt: "032 555 19 12",
      },
    );
  if (feature === "noRef") data.referenzen = [];
  if (["portrait-name", "left", "right", "briefPhoto"].includes(feature))
    data.person.foto = image.toDataURL("image/png");
  if (feature === "portrait-name") {
    data.person.vorname = "Nina Florentina";
    data.person.nachname = "Keller-Ammann";
    data.person.untertitel = "Schülerin der dritten Sekundarklasse";
  }
  if (feature === "email")
    data.person.email = "nina.florentina.keller-ammann@lernwerkstatt-solothurn.beispiel.ch";
  if (feature === "labels")
    data.labels = {
      ...data.labels,
      schule: "Schule, Wahlfächer und Projektunterricht",
      erfahrung: "Schnupperlehren und Mitarbeit in Betrieben",
    };
  if (["custom", "custom2", "neon"].includes(feature)) {
    data.customSections = [
      ...(data.customSections ?? []),
      {
        id: "berufsprojekte",
        title: "Berufswahlprojekte",
        entries: [
          {
            id: "radio",
            titel: "Interview mit einer Berufsfrau",
            zeit: "Frühling 2026",
            ort: "Schulradio",
            beschreibung: "Ich schnitt das Gespräch und stellte der Klasse die Berufswege vor.",
          },
        ],
      },
    ];
    if (feature === "custom2")
      data.customSections.push({
        id: "engagement",
        title: "Engagement in der Gemeinde",
        entries: [
          {
            id: "natur",
            titel: "Naturpfad im Quartier",
            zeit: "Sommer 2026",
            ort: "Gemeinde",
            beschreibung: "Ich stellte mit dem Team zwei Informationstafeln auf.",
          },
        ],
      });
    data.sectionOrder = cvSectionOrder(data);
  }
  if (feature === "order")
    data.sectionOrder = [
      "person",
      "schule",
      "sprachen",
      "erfahrung",
      "referenzen",
      "hobbys",
      "staerken",
      ...cvSectionOrder(data).filter((k) => k.startsWith("custom:")),
    ];
  if (["half", "masonry", "masonryDense", "masonryFree"].includes(feature))
    for (const k of ["sprachen", "hobbys", "staerken"] as const)
      data.sectionLayouts![k] = {
        page: 1,
        width: "half",
        packing: feature === "half" ? "rows" : "masonry",
        positioning: "flow",
      };
  if (["freeRef", "masonryFree"].includes(feature))
    data.sectionLayouts!.referenzen = {
      page: 2,
      width: "full",
      packing: "rows",
      positioning: "free",
      x: 34,
      y: 152,
      widthMm: 140,
      heightMm: 40,
    };
  if (feature === "masonryDense") {
    data.hobbys.push(...sentences);
    data.staerken.push(...sentences.slice().reverse());
  }
  return data;
}
for (const [n, mode, count, feature] of cases) {
  test(`Forty ${String(n).padStart(2, "0")} ${feature}`, async ({ page }, info) => {
    test.setTimeout(200_000);
    await page.setViewportSize(
      [1, 6, 11, 17, 19, 21, 27, 30, 34, 39].includes(n)
        ? { width: 390, height: 844 }
        : { width: 1440, height: 1040 },
    );
    const data = fixture(n, count, feature);
    const template = feature.startsWith("brief")
      ? "brief"
      : ["serioes", "citrus", "neon", "studio3", "ledger"].includes(feature)
        ? feature
        : "modern";
    const extra: Record<string, string> = {};
    if (["gap10", "gap0"].includes(feature)) extra["lebenslauf:section-gap:v1"] = feature.slice(3);
    if (feature === "briefPhoto")
      extra["lebenslauf:photo-place:v1"] = JSON.stringify({ mode: "right" });
    const design = {
      template,
      ...(feature === "small"
        ? { titleScale: 0.92, bodyScale: 0.88, headingScale: 0.9 }
        : feature === "large"
          ? { titleScale: 1.15, bodyScale: 1.16, headingScale: 1.12 }
          : {}),
    } as Partial<CvDesign>;
    const root = await load(
      page,
      data,
      ["left", "right"].includes(feature) ? "modern" : "classic",
      feature === "right" ? "right" : "left",
      extra,
      design,
    );
    if (mode !== "none") {
      await page.getByRole("button", { name: "Menü", exact: true }).click();
      await page.locator(`[data-cv-page-fit-mode-control="${mode}"]`).click();
      await page.keyboard.press("Escape");
      await expect(page.locator(`[data-cv-page-fit-mode="${mode}"]`)).toHaveCount(0, {
        timeout: 85000,
      });
    }
    await page.waitForTimeout(430);
    const preview = await root.locator("[data-cv-page]").allTextContents();
    const before = await saved(page);
    expect(before.design.template).toBe(template);
    const pdfPath = info.outputPath("app.pdf"),
      docxPath = info.outputPath("cv.docx");
    const download = async (format: string, path: string) => {
      await page.getByRole("button", { name: "Download", exact: true }).click();
      const item = page.getByRole("menuitem", { name: format, exact: true });
      if (await item.isDisabled()) return "blocked";
      const file = page.waitForEvent("download", { timeout: 15000 }).catch(() => null);
      await item.click();
      const d = await file;
      if (!d) return "error " + (await page.locator("[role=alert]").allTextContents()).join(" ");
      await d.saveAs(path);
      return "ok";
    };
    const pdfStatus = await download("PDF", pdfPath);
    expect(pdfStatus).toBe("ok");
    const pdf = await readPages(pdfPath);
    const status = await download("DOCX", docxPath);
    if (status !== "ok") {
      const reason = await page.evaluate(async () => {
        try {
          const i = "/src/lib/dossier-docx-next-export.ts";
          await (await import(/* @vite-ignore */ i)).createSavedDossierDocxNext("cv");
          return "direct OK";
        } catch (e) {
          return String(e);
        }
      });
      console.log("BLOCK", n, status, reason);
      await writeFile(
        info.outputPath("result.json"),
        JSON.stringify({
          n,
          pages: [preview.length, pdf.length, null, null],
          status,
          reason,
          design: before.design,
          layouts: before.data.sectionLayouts,
        }),
      );
      throw Error(`DOCX could not be downloaded: ${status} (${reason})`);
    }
    const w = info.outputPath("writer.pdf"),
      rs = info.outputPath("resave.docx"),
      r = info.outputPath("reopen.pdf");
    await writer(docxPath, w, "pdf");
    const word = await readPages(w);
    await writer(docxPath, rs, "docx");
    await writer(rs, r, "pdf");
    const reopen = await readPages(r);
    const marked = [
      ...data.schule.map((e) => e.titel),
      ...data.erfahrung.map((e) => e.titel),
      ...(data.customSections ?? [])
        .filter((s) => s.id !== "familie")
        .flatMap((s) => [s.title, ...s.entries.map((e) => e.titel)]),
      ...data.sprachen.map((e) => e.name),
      ...data.hobbys.filter((x) => !sentences.includes(x)),
      ...data.staerken.filter((x) => !sentences.includes(x)),
      ...data.referenzen.map((e) => e.name),
      ...sentences,
    ];
    const pages = [preview, pdf, word, reopen];
    const tokens = pages.map((p) =>
      p.map((t) => marked.map((m) => norm(t).split(norm(m)).length - 1)),
    );
    const differences = [1, 2, 3].map((k) =>
      marked.flatMap((m, i) =>
        JSON.stringify(tokens[0].map((p) => p[i])) === JSON.stringify(tokens[k].map((p) => p[i]))
          ? []
          : [{ m, a: tokens[0].map((p) => p[i]), b: tokens[k].map((p) => p[i]) }],
      ),
    );
    const out = {
      n,
      status,
      pages: pages.map((x) => x.length),
      differences,
      design: before.design,
      layouts: before.data.sectionLayouts,
    };
    await writeFile(info.outputPath("result.json"), JSON.stringify(out, null, 2));
    expect(out.pages).toEqual(Array(4).fill(expectedPages[n - 1]));
    expect(differences).toEqual([[], [], []]);
    expect(await readDocxDocument(docxPath)).toContain('w:ascii="Trebuchet MS"');
    expect((await saved(page)).data).toEqual(before.data);
  });
}
