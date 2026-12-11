import { expect, test } from "bun:test";
import { buildDossierDocModel } from "../../src/lib/docx-next/build-model";
import { composeSourceCompactBands } from "../../src/lib/docx-next/compact-chrome";
import { LEDGER } from "../../src/lib/docx-next/templates";
import { DEFAULT_DOSSIER_CHROME_STATE } from "../../src/lib/dossier-chrome";
import { coveFixture } from "../fixtures/docx-next/cove";

test("Ledger interiors share the masthead, without printing an empty default footer", () => {
  for (const kind of ["cv", "letter"] as const) {
    const policy = kind === "cv" ? LEDGER.cv.appClassicFlow!.chrome! : LEDGER.letter.appSourceFlow!.chrome!;
    const makePart = (footerBackgroundColor: string | null) => {
      const part = buildDossierDocModel(coveFixture())[kind];
      part.header = [];
      part.firstHeader = [];
      part.headerShapes = [];
      composeSourceCompactBands(part, {
        ...DEFAULT_DOSSIER_CHROME_STATE.shared,
        headerMode: "compact", footerMode: "compact", borderEnabled: false, footerBackgroundColor,
      }, {}, policy, { template: "ledger", colors: {} });
      return part;
    };
    const stock = makePart(null);
    const custom = makePart("#008060");
    expect(stock.headerShapes?.filter(shape => shape.id.startsWith(kind + ".compact.header"))).toHaveLength(2);
    expect(stock.headerShapes?.find(shape => shape.id.endsWith(".compact.footer"))?.opacity).toBe(0);
    expect(custom.headerShapes?.find(shape => shape.id.endsWith(".compact.footer"))).toMatchObject({
      opacity: 1, fill: { color: "008060" },
    });
    expect(stock.page).toEqual(custom.page);
  }
});
