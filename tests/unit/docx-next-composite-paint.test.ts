import { describe, expect, test } from "bun:test";
import { buildDossierDocModel } from "../../src/lib/docx-next/build-model";
import {
  cssCapsuleContour,
  decorationAssetKey,
  validateDecoration,
} from "../../src/lib/docx-next/decoration";
import { compositePagePaint, ensureFirstHeader, nativeA4TopBandRasterLayers, nativeA4TwoToneBandRasterLayers } from "../../src/lib/docx-next/page-artwork";
import { renderDossierDocx } from "../../src/lib/docx-next/renderer";
import { readZipEntries } from "../../src/lib/docx-next/zip";
import { paintPng } from "../../src/lib/docx-next/artwork";
import { briefFixture } from "../fixtures/docx-next/brief";

/** A minimal generic composition, independent of candidate registry entries. */
function paintModel() {
  const model = buildDossierDocModel(briefFixture());
  for (const part of [model.cover, model.letter, model.cv]) {
    part.pagePaintComposition = "single-asset";
    part.paintOrder = "layer";
    part.artwork = [
      {
        kind: "decorative-artwork",
        id: `${part.id}.artwork.paper`,
        semanticText: false,
        fill: { color: "0D0B2B" },
        xMm: 0,
        yMm: 0,
        widthMm: 210,
        heightMm: 297,
        paintLayer: 0,
      },
    ];
    part.headerShapes =
      part.id === "cover"
        ? ["one", "two", "three"].map((name, index) => ({
            kind: "decorative-shape",
            id: `cover.decor-blob-${name}`,
            semanticText: false,
            shape: "circle",
            xMm: -45 + index * 50,
            yMm: -40 + index * 80,
            widthMm: 150,
            heightMm: 130,
            radiusMm: 0,
            opacity: 0.95,
            fill: { color: "7C3AED", endColor: "E11D8F" },
            stroke: { color: "000000", widthMm: 0 },
            clipToPage: true,
            repeat: "first",
          }))
        : [];
    if (part.id === "cover")
      part.headerShapes.push({
        kind: "decorative-shape",
        id: "cover.trenner",
        semanticText: false,
        shape: "line",
        xMm: 20,
        yMm: 236,
        widthMm: 170,
        heightMm: 0.4,
        radiusMm: 0,
        opacity: 0.6,
        fill: { color: "E11D8F" },
        stroke: { color: "000000", widthMm: 0 },
        repeat: "first",
      });
    ensureFirstHeader(part);
  }
  return model;
}

describe("opt-in nonsemantic composite page paint", () => {
  test("CSS capsule paint uses rounded-rectangle geometry with stroke inset", () => {
    expect(cssCapsuleContour(150, 130, 0)).toEqual({
      xMm: 0,
      yMm: 0,
      widthMm: 150,
      heightMm: 130,
      radiusMm: 65,
    });
    expect(cssCapsuleContour(40, 60, 0.6)).toEqual({
      xMm: 0.3,
      yMm: 0.3,
      widthMm: 39.4,
      heightMm: 59.4,
      radiusMm: 19.7,
    });
    expect(cssCapsuleContour(40, 40, 0)).toEqual({
      xMm: 0,
      yMm: 0,
      widthMm: 40,
      heightMm: 40,
      radiusMm: 20,
    });
  });

  test("keeps authored layer order, page clipping and first/continuation scopes", () => {
    const part = paintModel().cover;
    const first = compositePagePaint(part, true)!;
    const continuation = compositePagePaint(part, false)!;
    expect(first.layers!.map((layer) => layer.id)).toEqual([
      "cover.artwork.paper",
      "cover.decor-blob-one",
      "cover.decor-blob-two",
      "cover.decor-blob-three",
      "cover.trenner",
    ]);
    expect(first.layers![1]).toMatchObject({ xMm: -45, yMm: -40, opacity: 0.95 });
    expect(continuation.layers!.map((layer) => layer.id)).toEqual(["cover.artwork.paper"]);
    expect(first).toMatchObject({
      xMm: 0,
      yMm: 0,
      widthMm: 210,
      heightMm: 297,
      semanticText: false,
    });
    validateDecoration(first);
    validateDecoration(continuation);
  });
  test("an A4 CV top-band bleed is restricted to flat nonsemantic page paint", () => {
    const part = paintModel().cv;
    part.pagePaintCoverage = "native-grid";
    const band = {
      ...compositePagePaint(part, true)!.layers![0],
      id: "cv.compact.header",
      heightMm: 4,
      fill: { color: "1F2937" },
    };
    const other = { ...band, id: "cv.compact.footer", yMm: 293 };
    const input = [band, other];
    expect(nativeA4TopBandRasterLayers(part, input)).toEqual([
      { ...band, heightMm: 4.25 }, other,
    ]);
    expect(band.heightMm).toBe(4);
    const purple = { ...band, fill: { color: "432657" } };
    const stock = [purple, other];
    expect(nativeA4TopBandRasterLayers(part, stock)).toBe(stock);
    expect(nativeA4TopBandRasterLayers(part, stock, true)).toEqual([
      { ...purple, heightMm: 4.25 }, other,
    ]);
    const sidebar = { ...purple, id: "cv.artwork.header" };
    expect(nativeA4TopBandRasterLayers(part, [sidebar, other], true)).toEqual([
      { ...sidebar, heightMm: 4.25 }, other,
    ]);
    const sampledSidebar = { ...sidebar, heightMm: 3.96 };
    expect(nativeA4TopBandRasterLayers(part, [sampledSidebar, other], true)).toEqual([
      { ...sampledSidebar, heightMm: 4.25 }, other,
    ]);
    const shortSidebar = [{ ...sidebar, heightMm: 3.75 }, other];
    expect(nativeA4TopBandRasterLayers(part, shortSidebar, true)).toBe(shortSidebar);
    const ruled = [sidebar, { ...other, id: "cv.artwork.header-edge" }];
    expect(nativeA4TopBandRasterLayers(part, ruled, true)).toBe(ruled);
    const customInk = [{ ...purple, fill: {color:"432658"} }, other];
    expect(nativeA4TopBandRasterLayers(part, customInk, true)).toBe(customInk);

    expect(nativeA4TopBandRasterLayers({ ...part, id: "letter" }, input)).toBe(input);
    expect(nativeA4TopBandRasterLayers({ ...part, firstPageChromePaintOwner: "body" }, input)).toBe(input);
    const gradient = [{ ...band, fill: { color: "1F2937", endColor: "111111" } }, other];
    expect(nativeA4TopBandRasterLayers(part, gradient)).toBe(gradient);
    const edge = [band, { ...other, id: "cv.compact.header-edge" }];
    expect(nativeA4TopBandRasterLayers(part, edge)).toBe(edge);
    const custom = [{ ...band, heightMm: 5 }, other];
    expect(nativeA4TopBandRasterLayers(part, custom)).toBe(custom);
  });

  test("two-tone native band calibration does not move logical chrome", () => {
    const part = paintModel().cv;
    part.pagePaintCoverage = "native-grid";
    const head = {
      ...compositePagePaint(part, true)!.layers![0],
      id: "cv.compact.header", yMm: 0, heightMm: 3.4,
      fill: { color: "334155" },
    };
    const edge = {
      ...head, id: "cv.compact.header-edge", yMm: 3.4, heightMm: .6,
      fill: { color: "F43F5E" },
    };
    const input = [head, edge];
    expect(nativeA4TwoToneBandRasterLayers(part, input)).toEqual([
      { ...head, heightMm: 3.775 }, { ...edge, yMm: 3.775 },
    ]);
    expect(head.heightMm).toBe(3.4);
    expect(edge.yMm).toBe(3.4);
    expect(nativeA4TwoToneBandRasterLayers({ ...part, id: "letter" }, input)).toBe(input);
    const translucent = [head, { ...edge, opacity: .7 }];
    expect(nativeA4TwoToneBandRasterLayers(part, translucent)).toBe(translucent);
  });
  test("accepts the zero underlay while retaining native layer bounds", () => {
    const paint = compositePagePaint(paintModel().cover, true)!;
    for (const paintLayer of [0, 1, 2147483647]) {
      expect(() => validateDecoration({ ...paint, paintLayer })).not.toThrow();
    }
    for (const paintLayer of [
      -1,
      0.5,
      NaN,
      Infinity,
      -Infinity,
      2147483648,
      Number.MAX_SAFE_INTEGER,
    ]) {
      expect(() => validateDecoration({ ...paint, paintLayer })).toThrow("paint layer");
    }
    expect(() =>
      validateDecoration({ ...paint, layers: [{ ...paint.layers![0], paintLayer: -1 }] }),
    ).toThrow("paint layer");
  });
  test("asset reuse ignores identities, retaining relative geometry and paint order", () => {
    const paint = compositePagePaint(paintModel().cover, true)!;
    const renamed = {
      ...paint,
      id: "renamed",
      layers: paint.layers!.map((s) => ({ ...s, id: "renamed" })),
    };
    expect(decorationAssetKey(renamed)).toBe(decorationAssetKey(paint));
    expect(decorationAssetKey({ ...paint, layers: [...paint.layers!].reverse() })).not.toBe(
      decorationAssetKey(paint),
    );
    expect(
      decorationAssetKey({
        ...paint,
        layers: paint.layers!.map((s) => ({ ...s, xMm: s.xMm + 1 })),
      }),
    ).not.toBe(decorationAssetKey(paint));
  });
  test("rejects nested, excessive or semantic layers", () => {
    const paint = compositePagePaint(paintModel().cover, true)!;
    expect(() => validateDecoration({ ...paint, layers: [] })).toThrow("invalid composite");
    expect(() =>
      validateDecoration({ ...paint, layers: Array(257).fill(paint.layers![0]) }),
    ).toThrow("invalid composite");
    expect(() => validateDecoration({ ...paint, layers: [paint] })).toThrow("invalid composite");
    expect(() =>
      validateDecoration({
        ...paint,
        layers: [{ ...paint.layers![0], semanticText: true as false }],
      }),
    ).toThrow("invalid decoration");
  });
  test("uses one behind-text anchor per story and retains native semantic text", async () => {
    const model = paintModel();
    const before = structuredClone(model);
    const bytes = new Uint8Array(
      await (
        await renderDossierDocx(model, {
          rasterizeDecoration: async () => ({
            bytes: paintPng({ color: "123456" }),
            widthPx: 1,
            heightPx: 1,
            extension: "png",
            contentType: "image/png",
          }),
        })
      ).arrayBuffer(),
    );
    expect(model).toEqual(before);
    const entries = new Map(
      readZipEntries(bytes).map((p) => [p.name, new TextDecoder().decode(p.bytes)]),
    );
    for (const story of [
      "cover-header-first",
      "cover-header",
      "letter-header-first",
      "letter-header",
      "cv-header-first",
      "cv-header",
    ])
      expect(entries.get(`word/${story}.xml`)!.match(/behindDoc="1"/g)).toHaveLength(1);
    expect(entries.get("word/document.xml")).toContain("Lea Müller");
    expect(entries.get("word/document.xml")).toContain("cover.fullName");
    expect(entries.get("word/document.xml")).not.toContain("txbxContent");
  });
  test("a failed required composite never silently drops the page background", async () => {
    const model = paintModel();
    await expect(
      renderDossierDocx(model, {
        rasterizeDecoration: async () => {
          throw new Error("required page paint failed");
        },
        onDecorationFailure: () => {},
      }),
    ).rejects.toThrow("required page paint failed");
  });
  test("templates without the opt-in retain their existing package serialization", async () => {
    const model = buildDossierDocModel(briefFixture());
    expect(model.cover.pagePaintComposition).toBeUndefined();
    const before = new Uint8Array(await (await renderDossierDocx(model)).arrayBuffer());
    const copy = JSON.parse(JSON.stringify(model));
    const after = new Uint8Array(await (await renderDossierDocx(copy)).arrayBuffer());
    expect(after).toEqual(before);
  });
});
