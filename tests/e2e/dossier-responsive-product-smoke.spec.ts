import { expect, test, type Page } from "@playwright/test";
import { CV_SECTION_LABELS, DEMO_CV } from "../../src/components/cv/types";

const BASE_URL = "http://127.0.0.1:4173";

const cover = {
  version: 8,
  template: "modern",
  colors: { modern: { bg: "#ffffff", primary: "#24364b", accent: "#d6a47d" } },
  layout: { modern: {} },
  customs: [],
  fontScale: 1,
  font: "freundlich",
  data: {
    meta: { title: "", author: "", subject: "", keywords: "" },
    kicker: "Bewerbung um eine Lehrstelle als",
    eyebrow: "Bewerbung",
    beruf: "Informatiker/in EFZ",
    lehrbeginn: "August 2027",
    vorname: "Lea",
    nachname: "Müller",
    adresse: "Dorfstrasse 12",
    plzOrt: "4535 Hubersdorf",
    telefon: "+41 79 123 45 67",
    email: "lea.mueller@example.ch",
    geburtsdatum: "14.03.2010",
    lehrbetrieb: "Beispiel AG",
    ansprechperson: "Herr Thomas Weber",
    betriebAdresse: "Industriestrasse 8, 4500 Solothurn",
    showBetriebOnCover: true,
    showBeilagenOnCover: true,
    beilagen: ["Motivationsschreiben", "Lebenslauf", "Zeugnis"],
    ort: "Hubersdorf",
    datum: "02.09.2026",
    labelKontakt: "",
    labelEmpfaenger: "",
    foto: null,
  },
};

const cv = {
  version: 6,
  data: DEMO_CV,
  design: {
    template: "modern",
    colors: { bg: "#ffffff", primary: "#24364b", accent: "#d6a47d" },
    font: "freundlich",
    bgOpacity: 0.25,
    useElements: false,
  },
  elements: [],
  elementStyles: {},
  coverFingerprint: null,
};

const letter = {
  version: 1,
  data: {
    absenderName: "Lea Müller",
    absenderAdresse: "Dorfstrasse 12",
    absenderPlzOrt: "4535 Hubersdorf",
    absenderTelefon: "+41 79 123 45 67",
    absenderEmail: "lea.mueller@example.ch",
    empfaengerFirma: "Beispiel AG",
    empfaengerName: "Herr Thomas Weber",
    empfaengerAdresse: "Industriestrasse 8",
    empfaengerPlzOrt: "4500 Solothurn",
    ort: "Hubersdorf",
    datum: "02.09.2026",
    betreff: "Bewerbung um eine Lehrstelle als Informatiker/in EFZ",
    anrede: "Guten Tag Herr Weber",
    text: "Die Informatik begeistert mich, weil ich gerne logisch denke und technische Probleme Schritt für Schritt löse. Ich arbeite zuverlässig, lerne schnell und freue mich darauf, den Berufsalltag in Ihrem Unternehmen kennenzulernen.",
    richTextHtml: "",
    gruss: "Freundliche Grüsse",
    unterschrift: "Lea Müller",
    images: [],
    showBeilagen: true,
    beilagen: ["Lebenslauf", "Zeugnis"],
  },
  design: {
    template: "brief",
    colors: { bg: "#ffffff", primary: "#111111", accent: "#111111" },
    font: "freundlich",
    fontOverride: null,
    headerMode: "compact",
    footerMode: "compact",
  },
};

async function seed(page: Page) {
  await page.goto(BASE_URL, { waitUntil: "domcontentloaded" });
  await page.evaluate(
    ({ coverValue, cvValue, letterValue }) => {
      localStorage.clear();
      localStorage.setItem("titelblatt:v3", JSON.stringify(coverValue));
      localStorage.setItem("lebenslauf:v1", JSON.stringify(cvValue));
      localStorage.setItem("anschreiben:v1", JSON.stringify(letterValue));
    },
    { coverValue: cover, cvValue: cv, letterValue: letter },
  );
}

async function expectNoHorizontalAppScroll(page: Page, label: string) {
  const widths = await page.evaluate(() => ({
    viewport: window.innerWidth,
    document: document.documentElement.scrollWidth,
    body: document.body.scrollWidth,
  }));
  expect(widths.document, `${label}: document must not scroll horizontally`).toBeLessThanOrEqual(
    widths.viewport + 1,
  );
  expect(widths.body, `${label}: body must not scroll horizontally`).toBeLessThanOrEqual(
    widths.viewport + 1,
  );
}

async function expectInsideViewport(page: Page, selector: string, label: string) {
  const box = await page.locator(selector).first().boundingBox();
  expect(box, `${label}: expected visible box`).not.toBeNull();
  if (!box) return;
  const viewport = page.viewportSize();
  expect(viewport).not.toBeNull();
  if (!viewport) return;
  expect(box.x, `${label}: left edge`).toBeGreaterThanOrEqual(-1);
  expect(box.x + box.width, `${label}: right edge`).toBeLessThanOrEqual(viewport.width + 1);
}

const routes = [
  {
    path: "/titelblatt",
    name: "Titelblatt",
    preview: "main [data-cover-template]",
    mobileToggle: 'header button[aria-label="Formular"][aria-expanded]',
  },
  {
    path: "/lebenslauf",
    name: "Lebenslauf",
    preview: "main [data-cv-page]",
    mobileToggle: 'header button[aria-label="Formular"][aria-expanded]',
  },
  {
    path: "/anschreiben",
    name: "Motivationsschreiben",
    preview: "main [data-letter-page]",
    mobileToggle: 'header button[aria-label="Formular"][aria-expanded]',
  },
] as const;

const viewports = [
  { name: "mobile-360", width: 360, height: 780 },
  { name: "mobile-390", width: 390, height: 844 },
  { name: "tablet", width: 768, height: 1024 },
  { name: "desktop", width: 1280, height: 900 },
] as const;

test.describe("M9 responsive product smoke", () => {
  test.setTimeout(5 * 60_000);

  for (const viewport of viewports) {
    test(`${viewport.name}: all dossier editors remain usable without app-level horizontal clipping`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      await seed(page);

      for (const route of routes) {
        await page.goto(`${BASE_URL}${route.path}`, { waitUntil: "domcontentloaded" });
        const download = page.locator("button[data-editor-ready='true']").first();
        await expect(download, `${route.name}: editor ready`).toBeVisible({ timeout: 15_000 });
        await expectNoHorizontalAppScroll(page, `${viewport.name}/${route.name}`);

        if (viewport.width < 640) {
          const panel = page.locator("[data-editor-panel] aside");
          await expect(panel).toHaveAttribute("aria-hidden", "false");

          if (route.path === "/lebenslauf") {
            await expect(
              page.locator("[data-cv-content-editor]"),
              "Lebenslauf: content editor must stay visible on mobile",
            ).toBeVisible();
            await expect(
              page.locator('[data-editor-section-title="Persönliche Angaben"]'),
              "Lebenslauf: personal section must stay visible on mobile",
            ).toBeVisible();
            await expect(
              page.locator(`[data-editor-section-title="${CV_SECTION_LABELS.schule}"]`),
              "Lebenslauf: school section must stay visible on mobile",
            ).toBeVisible();
          }

          const toggle = page.locator(route.mobileToggle).first();
          await expect(toggle, `${route.name}: mobile form toggle`).toBeVisible();
          await toggle.click();
          await expect(panel).toHaveAttribute("aria-hidden", "true");
        }

        await expect(page.locator(route.preview).first(), `${route.name}: preview`).toBeVisible();
        await expectInsideViewport(page, route.preview, `${viewport.name}/${route.name}/preview`);

        await download.click();
        const menu = page.locator("[data-editor-download-menu]");
        await expect(menu, `${route.name}: download menu`).toBeVisible();
        await expect(menu.getByRole("menuitem")).toHaveText([
          "PDF",
          "DOCX",
          "Zwischenstand speichern",
          "Dossier PDF",
          "Dossier DOCX",
        ]);
        await expectInsideViewport(
          page,
          "[data-editor-download-menu]",
          `${viewport.name}/${route.name}/download-menu`,
        );
        // A modal Radix menu makes the trigger inert to locator.click(). Real
        // users can still dismiss it by pointing at that same screen position.
        const triggerBox = await download.boundingBox();
        expect(triggerBox).not.toBeNull();
        await page.mouse.click(
          triggerBox!.x + triggerBox!.width / 2,
          triggerBox!.y + triggerBox!.height / 2,
        );
        await expect(menu).toHaveCount(0);
        await expect(download).toHaveAttribute("aria-expanded", "false");
        const editToggle = page.getByRole("button", { name: "Menü", exact: true });
        await expectInsideViewport(page, 'button[aria-label="Menü"]', `${route.name}/menu-button`);
        await editToggle.click();
        const editMenu = page.locator("[data-editor-action-menu]");
        await expect(editMenu).toBeVisible();
        await expect(editMenu).toContainText("Dossier laden");
        await expect(editMenu).not.toContainText("Dossier speichern");
        await editToggle.click();
        await expect(editMenu).toHaveCount(0);
      }
    });
  }
});

test("all three forms can scroll to the bottom in a short mobile viewport", async ({ browser }) => {
  const context = await browser.newContext({
    viewport: { width: 393, height: 820 },
    isMobile: true,
    hasTouch: true,
  });
  try {
    const page = await context.newPage();
    await seed(page);
    for (const route of ["/titelblatt", "/anschreiben", "/lebenslauf"]) {
      await page.setViewportSize({ width: 393, height: 820 });
      await page.goto(`${BASE_URL}${route}`, { waitUntil: "domcontentloaded" });
      await expect(page.locator("button[data-editor-ready='true']").first()).toBeVisible();
      // Mimic browser bars returning while keeping the current form open.
      await page.setViewportSize({ width: 393, height: 560 });
      const form = page.locator("[data-editor-form-scroll]");
      await expect(form).toHaveAttribute("aria-hidden", "false");
      for (const name of ["Ausfüllen", "Gestalten"]) {
        await form.getByRole("tab", { name, exact: true }).click();
        const lastSection = form
          .getByRole("tabpanel", { name, exact: true })
          .locator("[data-editor-section-toggle]")
          .last();
        await lastSection.scrollIntoViewIfNeeded();
        await expect(lastSection).toBeInViewport({ ratio: 0.9 });
      }
      const dimensions = await form.evaluate((element) => {
        element.scrollTop = element.scrollHeight;
        return {
          formBottom: element.getBoundingClientRect().bottom,
          visibleBottom: window.visualViewport!.height + window.visualViewport!.offsetTop,
          lastBottom: element.lastElementChild!.getBoundingClientRect().bottom,
        };
      });
      expect(dimensions.formBottom, route).toBeLessThanOrEqual(dimensions.visibleBottom + 1);
      expect(dimensions.lastBottom, route).toBeLessThanOrEqual(dimensions.visibleBottom + 1);
    }
  } finally {
    await context.close();
  }
});

test("mobile overview link preserves drafts without extra navigation in the forms", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await seed(page);
  await page.goto(`${BASE_URL}/titelblatt`, { waitUntil: "domcontentloaded" });
  const form = page.locator("[data-editor-form-scroll]");
  await expect(form.locator("[data-editor-panel-toolbar]")).toHaveCount(0);
  const next = form.getByRole("navigation", { name: "Nächster Dossierteil" });
  await expect(next).toHaveCount(0);
  const overview = page.getByRole("link", { name: "Übersicht", exact: true });
  const toggle = page.getByRole("button", { name: "Formular", exact: true });
  await expect(toggle).toHaveText("");
  await expect(page.locator("button[data-editor-ready='true']").first()).toBeVisible();
  await expect(page.locator("header + div [data-editor-form-scroll]")).toHaveCount(1);
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await toggle.click();
  await expect(form).toHaveAttribute("aria-hidden", "true");
  await expect(page.locator("header + div [data-editor-form-scroll]")).toHaveCount(1);
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");

  await page.getByRole("combobox", { name: "Lehrberuf", exact: true }).fill("Mediamatikerin EFZ");
  await overview.click();
  await expect(page).toHaveURL(`${BASE_URL}/`);
  await page.getByRole("link", { name: "Lebenslauf", exact: true }).click();
  await expect(next).toHaveCount(0);
  await expect(page).toHaveURL(/\/lebenslauf$/);
  await expect(page.locator("header + div [data-editor-form-scroll]")).toHaveCount(1);
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await expect
    .poll(() => page.evaluate(() => JSON.parse(localStorage.getItem("titelblatt:v3")!).data.beruf))
    .toBe("Mediamatikerin EFZ");

  await overview.click();
  await expect(page).toHaveURL(`${BASE_URL}/`);
  await page.getByRole("link", { name: /^Motivationsschreiben/ }).click();
  await expect(next).toHaveCount(0);
  await expect(page).toHaveURL(/\/anschreiben$/);
  await expect(form.locator("[data-editor-panel-toolbar]")).toHaveCount(0);
  await expect(form.getByText(/Schreibe dein Motivationsschreiben hier/)).toHaveCount(0);
  await expect(page.locator("header + div [data-editor-form-scroll]")).toHaveCount(1);
  await expect(toggle).toHaveAttribute("aria-expanded", "true");

  await overview.click();
  await expect(page).toHaveURL(`${BASE_URL}/`);
  await expect(page.getByRole("heading", { name: "Bewerbungsdossier" })).toBeVisible();
});

test("mobile CV starts with personal information and keeps styling folded", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await page.goto(`${BASE_URL}/lebenslauf`, { waitUntil: "domcontentloaded" });
  await expect(page.locator("button[data-editor-ready='true']").first()).toBeVisible();
  const form = page.locator("[data-editor-form-scroll]");
  const firstName = form.getByRole("textbox", { name: "Vorname", exact: true });
  const lastName = form.getByRole("textbox", { name: "Nachname", exact: true });
  await expect(firstName).toBeInViewport();
  await expect(lastName).toBeInViewport();
  const design = form.locator("summary").filter({ hasText: /^Gestaltung$/ });
  const titleSize = form.getByRole("slider", { name: "Schriftgrösse Dokumenttitel" });
  const photo = form.locator("summary").filter({ hasText: /^Foto$/ });
  await expect(titleSize).toBeHidden();
  await expect(form.getByText("Foto hochladen", { exact: true })).toBeHidden();
  await firstName.fill("Lea");
  await lastName.fill("Müller");
  await expect(firstName).toHaveValue("Lea");
  await expect(lastName).toHaveValue("Müller");
  await design.click();
  await expect(titleSize).toBeVisible();
  await photo.click();
  await expect(form.getByText("Foto hochladen", { exact: true })).toBeVisible();
});

test("mobile letter starts with subject and body and keeps typography folded", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await page.goto(`${BASE_URL}/anschreiben`, { waitUntil: "domcontentloaded" });
  await expect(page.locator("button[data-editor-ready='true']").first()).toBeVisible();
  const form = page.locator("[data-editor-form-scroll]");
  const subject = form.getByRole("textbox", { name: "Titel / Betreff", exact: true });
  const body = form.getByRole("textbox", { name: "Brieftext", exact: true });
  const typeSettings = form.locator("[data-letter-context-font-sizes='brief']");
  await expect(subject).toBeInViewport();
  await expect(body).toBeInViewport();
  await expect(typeSettings).toBeHidden();
  await subject.fill("Bewerbung als Mediamatikerin EFZ");
  await body.fill("Guten Tag\n\nIch bewerbe mich für Ihre Lehrstelle.");
  await expect(subject).toHaveValue("Bewerbung als Mediamatikerin EFZ");
  await expect(body).toContainText("Ich bewerbe mich für Ihre Lehrstelle.");
  await form
    .locator("summary")
    .filter({ hasText: /^Typografie$/ })
    .click();
  await expect(typeSettings).toBeVisible();
});

for (const viewport of [
  { width: 390, height: 640 },
  { width: 1440, height: 900 },
]) {
  test(`Ausfüllen and Gestalten remain separate and usable at ${viewport.width}px`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    for (const [route, inputLabel, inputText] of [
      ["/titelblatt", "Lehrberuf", "Informatiker/in EFZ"],
      ["/lebenslauf", "Vorname", "Lea"],
      ["/anschreiben", "Titel / Betreff", "Bewerbung bei Beispiel AG"],
    ] as const) {
      await page.goto(`${BASE_URL}${route}`, { waitUntil: "domcontentloaded" });
      await expect(page.locator("button[data-editor-ready='true']").first()).toBeVisible();
      const form = page.locator("[data-editor-form-scroll]");
      const areas = form.getByRole("tablist", { name: "Editorbereich" });
      const fill = areas.getByRole("tab", { name: "Ausfüllen" });
      const design = areas.getByRole("tab", { name: "Gestalten" });
      const content = form.getByRole("tabpanel", { name: "Ausfüllen" });
      const decoration = form.getByRole("tabpanel", { name: "Gestalten" });
      const input = content.getByLabel(inputLabel, { exact: true });
      await expect(areas.getByRole("tab")).toHaveCount(2);
      await expect(page.locator("header").getByRole("tablist")).toHaveCount(0);
      await expect(fill).toHaveAttribute("aria-selected", "true");
      await expect(input).toBeInViewport();
      await expect(form.locator('[data-editor-section-title="Vorlage"]')).toBeHidden();
      await input.fill(inputText);
      await design.click();
      await expect(design).toHaveAttribute("aria-selected", "true");
      await expect(content).toBeHidden();
      const template = decoration.locator(
        '[data-editor-section-title="Vorlage"] button[data-editor-section-toggle]',
      );
      await expect(template).toBeVisible();
      await template.click();
      await expect(template).toHaveAttribute("aria-expanded", "true");
      await design.press("ArrowLeft");
      await expect(fill).toBeFocused();
      await expect(fill).toHaveAttribute("aria-selected", "true");
      await expect(input).toHaveValue(inputText);
      await expect(decoration).toBeHidden();
      if (viewport.width === 390) {
        const toggle = page.getByRole("button", { name: "Formular", exact: true });
        await toggle.click();
        await expect(areas).toBeHidden();
        await toggle.click();
        await expect(areas).toBeVisible();
        await expect(input).toHaveValue(inputText);
      }
    }
  });
}

test("desktop preview zoom reports the real fit and tracks the persisted panel width", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1360, height: 1300 });
  await seed(page);
  await page.goto(`${BASE_URL}/lebenslauf`, { waitUntil: "domcontentloaded" });
  const zoom = page.getByRole("combobox", { name: "Zoom der Vorschau" });
  const viewport = page.locator("[data-editor-preview-viewport]");
  const scale = viewport.locator("[data-editor-preview-scale]").first();
  const shownScale = async () => Number(await scale.getAttribute("data-editor-preview-scale"));
  const expectedScale = () =>
    viewport.evaluate((el) => {
      const style = getComputedStyle(el);
      const width = el.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
      const height =
        el.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom);
      return Math.floor(100 * Math.min(width / 794, height / 1123)) / 100;
    });
  const expectFit = async () => {
    await expect(zoom).toHaveValue("auto");
    await expect.poll(shownScale).toBe(await expectedScale());
    await expect(zoom.locator("option:checked")).toHaveText(
      `Auto · ${Math.round((await expectedScale()) * 100)} %`,
    );
  };

  await expectFit();
  const before = await shownScale();
  const handle = page.getByRole("separator", { name: "Formularbreite ändern" });
  const handleBox = await handle.boundingBox();
  expect(handleBox).not.toBeNull();
  const x = handleBox!.x + handleBox!.width / 2;
  const y = handleBox!.y + Math.min(240, handleBox!.height / 2);
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 460, y, { steps: 8 });
  await page.mouse.up();

  const stored = await page.evaluate(() =>
    Number(localStorage.getItem("bewerbungsdossier:editor-panel-width")),
  );
  expect(stored).toBeGreaterThan(700);
  await expectFit();
  expect(await shownScale()).toBeLessThan(before);

  for (const route of ["/titelblatt", "/anschreiben", "/lebenslauf"]) {
    await page.goto(`${BASE_URL}${route}`, { waitUntil: "domcontentloaded" });
    const panel = page.locator("[data-editor-panel]");
    await expect.poll(async () => Math.round((await panel.boundingBox())?.width ?? 0)).toBe(stored);
    await expectFit();
    await zoom.selectOption("1.75");
    await expect.poll(shownScale).toBe(1.75);
    await expect.poll(() => viewport.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true);
    await zoom.selectOption("auto");
    await expectFit();
  }

  await page.setViewportSize({ width: 2560, height: 2150 });
  await expect
    .poll(
      async () => (await shownScale()) === (await expectedScale()) && (await shownScale()) > 1.5,
    )
    .toBe(true);
  await expectFit();
});

test("mobile editor tabs share one row and field labels stay close to their fields", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await page.goto(`${BASE_URL}/lebenslauf`, { waitUntil: "domcontentloaded" });
  const fill = page.getByRole("tab", { name: "Ausfüllen" });
  const design = page.getByRole("tab", { name: "Gestalten" });
  await expect(fill).toBeVisible();
  const [left, right] = await Promise.all([fill.boundingBox(), design.boundingBox()]);
  expect(left).not.toBeNull();
  expect(right).not.toBeNull();
  expect(left!.y).toBe(right!.y);
  expect(right!.x).toBeGreaterThanOrEqual(left!.x + left!.width);
  expect(Math.abs(left!.width - right!.width)).toBeLessThanOrEqual(1);
  const rhythm = await page.getByLabel("Vorname", { exact: true }).evaluate((field) => {
    const label = field.closest("label")!;
    const caption = label.querySelector("span")!;
    const next = label.nextElementSibling!.querySelector("span")!;
    return {
      inside: field.getBoundingClientRect().top - caption.getBoundingClientRect().bottom,
      between: next.getBoundingClientRect().top - field.getBoundingClientRect().bottom,
    };
  });
  expect(rhythm.inside).toBeLessThanOrEqual(5);
  expect(rhythm.between).toBeGreaterThan(rhythm.inside);
});

test("dark mode uses charcoal surfaces without repainting the A4 preview", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await seed(page);
  await page.evaluate(() => localStorage.setItem("theme", "light"));
  await page.goto(`${BASE_URL}/lebenslauf`, { waitUntil: "domcontentloaded" });
  const theme = page.locator("[data-editor-theme-toggle]");
  const layoutColors = () =>
    page.evaluate(() => {
      const root = getComputedStyle(document.documentElement);
      const sample = document.createElement("canvas").getContext("2d")!;
      const read = (key: string) => {
        sample.clearRect(0, 0, 1, 1);
        sample.fillStyle = root.getPropertyValue(`--${key}`).trim();
        sample.fillRect(0, 0, 1, 1);
        return Array.from(sample.getImageData(0, 0, 1, 1).data.slice(0, 3));
      };
      const paper = document.querySelector("[data-editor-preview-viewport] [data-cv-page]")!;
      return {
        paper: getComputedStyle(paper).backgroundColor,
        bg: read("background"),
        card: read("card"),
        muted: read("muted"),
        text: read("foreground"),
        mutedText: read("muted-foreground"),
      };
    });
  const luminance = (rgb: number[]) =>
    rgb
      .map((value) => value / 255)
      .map((unit) => (unit <= 0.04045 ? unit / 12.92 : ((unit + 0.055) / 1.055) ** 2.4))
      .reduce((sum, unit, index) => sum + unit * [0.2126, 0.7152, 0.0722][index], 0);
  const contrast = (a: number[], b: number[]) => {
    const levels = [luminance(a), luminance(b)].sort((x, y) => y - x);
    return (levels[0] + 0.05) / (levels[1] + 0.05);
  };

  await expect(theme).toHaveAttribute("data-theme-mode", "light");
  const light = await layoutColors();
  await theme.click();
  await expect(theme).toHaveAttribute("data-theme-mode", "grey");
  const grey = await layoutColors();
  expect(grey.bg[0]).toBeGreaterThan(220);
  await theme.click();
  await expect(theme).toHaveAttribute("data-theme-mode", "dark");
  const dark = await layoutColors();
  expect(Math.min(...dark.bg)).toBeGreaterThan(25);
  expect(Math.max(...dark.bg)).toBeLessThan(55);
  expect(luminance(dark.card)).toBeGreaterThan(luminance(dark.bg));
  for (const surface of [dark.bg, dark.card, dark.muted]) {
    expect(contrast(dark.text, surface)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(dark.mutedText, surface)).toBeGreaterThanOrEqual(4.5);
  }
  expect(dark.paper).toBe(light.paper);
  expect(grey.paper).toBe(light.paper);
  await page.reload();
  await expect(theme).toHaveAttribute("data-theme-mode", "dark");
  expect((await layoutColors()).bg).toEqual(dark.bg);
  await theme.click();
  await expect(theme).toHaveAttribute("data-theme-mode", "light");
  expect((await layoutColors()).bg).toEqual(light.bg);
});

for (const device of [
  { name: "Handy", width: 390, height: 640, hasTouch: true, placement: "sheet" },
  { name: "Tablet hoch", width: 820, height: 1180, hasTouch: true, placement: "sheet" },
  { name: "Tablet quer", width: 1180, height: 820, hasTouch: true, placement: "sidebar" },
  { name: "Desktop", width: 1440, height: 900, hasTouch: false, placement: "sidebar" },
]) {
  test(`${device.name}: element tools leave the canvas full size and appear only on selection`, async ({
    browser,
  }) => {
    const page = await browser.newPage({
      viewport: { width: device.width, height: device.height },
      hasTouch: device.hasTouch,
    });
    await seed(page);
    for (const route of ["/titelblatt", "/lebenslauf", "/anschreiben"]) {
      await page.goto(BASE_URL + route);
      await expect(page.locator("button[data-editor-ready='true']").first()).toBeVisible();
      const preview = page.locator("[data-editor-preview-viewport]");
      const inspector = page.locator("[data-editor-element-inspector]");
      const toggle = page.getByRole("button", { name: "Formular", exact: true });
      await expect(inspector).toHaveCount(0);
      await expect(page.getByText(/Element antippen zum Anpassen/)).toHaveCount(0);
      await expect(preview.getByRole("button", { name: "+ Element" })).toHaveCount(0);
      if (device.width < 768) await toggle.click();
      const idleHeight = await preview.evaluate((node) => node.clientHeight);
      if (device.width < 768) await toggle.click();

      await page.getByRole("tab", { name: "Gestalten", exact: true }).click();
      await page.getByRole("button", { name: "+ Element", exact: true }).click();
      await page.getByRole("button", { name: /Textfeld/ }).click();

      await expect(inspector).toHaveAttribute("data-editor-element-inspector", device.placement);
      const textbox = inspector.getByRole("textbox", { name: /Eigenes Feld 1/ });
      await textbox.fill("Testelement");
      const element = preview.locator("[data-block-id]").filter({ hasText: "Testelement" });
      await expect(element).toHaveCount(1);
      await inspector.getByRole("button", { name: "Auswahl aufheben" }).click();
      await expect(inspector).toHaveCount(0);
      await expect.poll(() => preview.evaluate((node) => node.clientHeight)).toBe(idleHeight);

      if (device.hasTouch) await element.tap();
      else await element.click();
      await expect(inspector).toHaveAttribute("data-editor-element-inspector", device.placement);
      await expect(textbox).toHaveValue("Testelement");
      await expect.poll(() => preview.evaluate((node) => node.clientHeight)).toBe(idleHeight);
      await inspector.getByRole("button", { name: "Entfernen" }).click();
      await expect(element).toHaveCount(0);
      await expect(inspector).toHaveCount(0);
    }
    await page.close();
  });
}
