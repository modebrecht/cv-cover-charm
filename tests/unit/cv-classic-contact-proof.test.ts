import { expect, test } from "bun:test";
import { projectMeasuredClassicContactTracks } from "../../src/lib/docx-next/cv-native-baseline";
import type { InteriorTextMetrics } from "../../src/lib/docx-next/interior-metrics";
import type {
  DocumentPart,
  Paragraph,
  SectionBlock,
  TableBlock,
} from "../../src/lib/docx-next/model";

const actualPairs = [
  [
    ["address", "Rosenweg 18", 6.25],
    ["place", "4500 Solothurn", 7.16],
  ],
  [
    ["phone", "079 555 18 23", 6.49],
    ["email", "kontakt@beispiel.ch", 9.45],
  ],
  [
    ["geburtsdatum.label", "Geburtsdatum:", 7.13],
    ["geburtsdatum", "24.03.2011", 5.1],
  ],
] as const;

test("measured native contact columns include the colon in the fallback width check", () => {
  for (const tooLong of [false, true]) {
    const fields: NonNullable<
      NonNullable<InteriorTextMetrics["cvPageFlow"]>["classicMeasuredContactTrack"]
    >["fields"] = {};
    const rows = actualPairs.map((pair) => ({
      cells: pair.map(([key, text, advancePerPt]) => {
        const id = `cv.person.${key}`;
        fields[id] = { text, advancePerPt: tooLong && key.endsWith(".label") ? 7.8 : advancePerPt };
        const part: Paragraph = {
          id,
          kind: "paragraph",
          role: "body",
          align: "left",
          beforeMm: 0,
          afterMm: 0.6,
          lineHeight: 1,
          exactLineHeightPt: 16,
          runs: [
            { id: id + ".value", text, style: { font: "Arial", sizePt: 10.5, color: "111111" } },
          ],
        };
        return [part];
      }),
    }));
    const t: TableBlock = {
      id: "cv.person.contact",
      kind: "table",
      widthMm: 76.1,
      widths: [31.4, 44.7],
      decoration: { paddingXMm: 1.25, paddingYMm: 0, borderWidthMm: 0 },
      rows,
    };
    const section: SectionBlock = {
      id: "cv.section.person",
      kind: "section",
      placement: "main",
      startPage: 1,
      width: "full",
      blocks: [t],
    };
    const school: SectionBlock = { ...section, id: "cv.section.schule", blocks: [] };
    const name: Paragraph = { ...rows[0].cells[0][0], id: "cv.person.name", role: "heading" };
    const doc = {
      id: "cv",
      layout: { mode: "classic" },
      page: { widthMm: 210, heightMm: 297, margins: { left: 20, right: 20 } },
      blocks: [name, section, school],
    } as DocumentPart;
    const before = structuredClone(doc);
    projectMeasuredClassicContactTracks(doc, {
      pages: 1,
      fields: {},
      classicMeasuredContactTrack: { leftPt: 56.66, offsetPt: 77.52, fields },
    });
    if (tooLong) expect(doc).toEqual(before);
    else {
      expect(t.columnWidthsMm?.[0]).toBeCloseTo((1550 * 25.4) / 1440, 7);
      expect(t.columnWidthsMm?.[1]).toBeNull();
      expect(t.decoration?.paddingXMm).toBe(0);
      expect(t.rows).toEqual(rows);
      expect(t.rows[2].cells[0][0].runs[0].text).toBe("Geburtsdatum:");
    }
  }
});
