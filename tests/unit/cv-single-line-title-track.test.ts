import { expect, test } from "bun:test";
import { projectSingleLineTitleTracks } from "../../src/lib/docx-next/cv-layout-projection";
import type { DocumentPart, Paragraph, SectionBlock } from "../../src/lib/docx-next/model";

const id = "cv.entry.erfahrung:example";
function format() {
  const title: Paragraph = {
    kind: "paragraph",
    id: id + ".title",
    role: "body",
    align: "left",
    beforeMm: 0,
    afterMm: 1.2,
    exactLineHeightPt: 14,
    lineHeight: 1,
    keepLines: true,
    keepNext: false,
    runs: [{
      id: id + ".value",
      text: "Einblick: Bibliothek",
      style: { font: "Trebuchet MS", sizePt: 12, color: "111111", bold: true },
    }],
  };
  const practice: SectionBlock = {
    kind: "section", id: "cv.section.erfahrung", width: "full", startPage: 1, placement: "main",
    blocks: [{ kind: "entry", id, blocks: [{
      kind: "table", id: id + ".dateRail", widths: [1, 1],
      columnWidthsMm: [31, null],
      rows: [{ cells: [[], [title]] }],
    }] }],
  };
  const part = {
    id: "cv", layout: { mode: "classic" },
    page: { widthMm: 210, margins: { left: 20, right: 20 } }, blocks: [practice],
  } as DocumentPart;
  return { title, part };
}

test("measured one-line entry title can narrow or widen while preserving editability and paragraph pitch", () => {
  for (const [origin, pct] of [[60, 90], [90, 110]]) {
    const { title, part } = format();
    const old = structuredClone(title);
    projectSingleLineTitleTracks(part, { [title.id]: {
      text: title.runs[0].text,
      originToLastPt: origin,
      faces: [{ prefixPerPt: 6.1, fullPerPt: 6.4 }, { prefixPerPt: 6.5, fullPerPt: 6.8 }],
    } });
    expect(title.runs[0].style.horizontalScalePct).toBe(pct);
    delete title.runs[0].style.horizontalScalePct;
    expect(title).toEqual(old);
  }
});

test("keeps the old title where the two font measurements disagree on direction", () => {
  const { title, part } = format(), original = structuredClone(title);
  projectSingleLineTitleTracks(part, { [title.id]: {
    text: title.runs[0].text,
    originToLastPt: 78,
    faces: [{ prefixPerPt: 5, fullPerPt: 5.5 }, { prefixPerPt: 7.7, fullPerPt: 8.0 }],
  } });
  expect(title).toEqual(original);
});
