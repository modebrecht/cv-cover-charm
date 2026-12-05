import { expect, test } from "bun:test";
import { buildDossierDocModel } from "../../src/lib/docx-next/build-model";
import { composeMeasuredClassicCvPages } from "../../src/lib/docx-next/cv-classic-page-flow";
import type { InteriorTextMetrics } from "../../src/lib/docx-next/interior-metrics";
import { walkBlocks } from "../../src/lib/docx-next/model";
import { briefFixture } from "../fixtures/docx-next/brief";

function sample() {
  const source = briefFixture("normal");
  source.cv.data.person.foto = "";
  source.cv.data.customSections = [];
  source.cv.data.schule = [
    {
      id: "school",
      zeit: "2024–2027",
      titel: "Sekundarschule",
      ort: "Solothurn",
      beschreibung: "Wahlfach Technik.",
    },
  ];
  source.cv.data.erfahrung = Array.from({ length: 10 }, (_, index) => ({
    id: `training-${index}`,
    titel: `Praxistag ${index + 1}`,
    zeit: "April 2026",
    ort: "Solothurn",
    beschreibung: "Im Team einen kleinen Auftrag ausgeführt.",
  }));
  const part = buildDossierDocModel(source, { cvContentComposition: "reading-rows" }).cv;
  part.page.margins.bottom = 5;
  const fields: NonNullable<InteriorTextMetrics["cvPageFlow"]>["fields"] = {};
  for (const block of walkBlocks(part.blocks)) {
    if (block.kind !== "paragraph") continue;
    const page = /^(cv\.section|cv\.entry)\.(sprachen|hobbys|staerken|referenzen)[.:]/.test(
      block.id,
    )
      ? 2
      : 1;
    for (const id of [block.id, ...block.runs.flatMap((run) => run.fieldId ?? [])])
      fields[id] = { page, linePt: 13 };
  }
  return { part, fields };
}

test("a proved dense classic opening spends less native space on emergency trimming", () => {
  const { part, fields } = sample();
  const before = structuredClone(part);
  composeMeasuredClassicCvPages(part, {
    pages: 2,
    fields,
    tightPages: [1],
    pageInkBottomMm: [289, 165],
  });
  composeMeasuredClassicCvPages(before, { pages: 2, fields, tightPages: [1] });
  const paragraph = (source: typeof part, id: string) => {
    const value = walkBlocks(source.blocks).find((block) => block.id === id);
    if (value?.kind !== "paragraph") throw Error("Missing paragraph " + id);
    return value;
  };
  expect(
    part.blocks.filter((block) => block.kind === "page-break").map((block) => block.id),
  ).toEqual(["cv.classic.page.2"]);
  expect(paragraph(part, "cv.entry.erfahrung:training-1.description").afterMm).toBeGreaterThan(
    paragraph(before, "cv.entry.erfahrung:training-1.description").afterMm,
  );
  expect(paragraph(part, "cv.person.name").afterMm).toBeGreaterThan(
    paragraph(before, "cv.person.name").afterMm,
  );
  expect(paragraph(part, "cv.section.sprachen.heading")).toEqual(
    paragraph(before, "cv.section.sprachen.heading"),
  );
  const text = (source: typeof part) =>
    walkBlocks(source.blocks).flatMap((block) =>
      block.kind === "paragraph" ? block.runs.map((run) => run.text) : [],
    );
  expect(text(part)).toEqual(text(before));
});

test("unmeasured or unsafe opening clearance retains the conservative trim", () => {
  const { part, fields } = sample();
  const old = structuredClone(part);
  composeMeasuredClassicCvPages(part, {
    pages: 2,
    fields,
    tightPages: [1],
    pageInkBottomMm: [291.8, 165],
  });
  composeMeasuredClassicCvPages(old, { pages: 2, fields, tightPages: [1] });
  expect(part).toEqual(old);
});
